import fastifyRedis from '@fastify/redis';
import { FastifyInstance } from 'fastify';
import {
  NotFoundError,
  BadRequestError,
} from '../config/errors';

export interface GuestProgressData {
  userId: string;
  categoryId: string;
  score: number;
  isCorrect: boolean;
  timestamp: Date;
  scenarioId?: string;
  questionId?: string;
}

export interface GuestSessionData {
  userId: string;
  sessionId: string;
  createdAt: Date;
  expiresAt: Date;
  progress: GuestProgressData[];
  currentState?: any;
}

export class TemporaryStorageService {
  private redis: any; // Use a more generic type for Redis client
  private readonly SESSION_PREFIX = 'guest:session:';
  private readonly USER_PREFIX = 'guest:user:';
  private readonly SESSION_TTL = 24 * 60 * 60; // 24 hours in seconds
  private readonly PROGRESS_TTL = 7 * 24 * 60 * 60; // 7 days in seconds

  constructor(fastify?: FastifyInstance) {
    if (fastify && fastify.redis) {
      this.redis = fastify.redis;
    } else {
      console.warn('Redis not configured. Guest data will be stored in memory (not recommended for production).');
      // Fallback to in-memory storage (for development only)
      this.setupMemoryStorage();
    }
  }

  // Fallback in-memory storage for development
  private memoryStorage = new Map<string, { data: any; expiresAt: number }>();
  private setupMemoryStorage() {
    // Clean up expired memory entries every hour
    setInterval(() => {
      const now = Date.now();
      for (const [key, value] of this.memoryStorage.entries()) {
        if (value.expiresAt <= now) {
          this.memoryStorage.delete(key);
        }
      }
    }, 60 * 60 * 1000);
  }

  private async memoryGet(key: string): Promise<any> {
    const entry = this.memoryStorage.get(key);
    if (!entry) return null;
    
    if (entry.expiresAt <= Date.now()) {
      this.memoryStorage.delete(key);
      return null;
    }
    
    return entry.data;
  }

  private async memorySet(key: string, data: any, ttl: number): Promise<void> {
    this.memoryStorage.set(key, {
      data,
      expiresAt: Date.now() + (ttl * 1000)
    });
  }

  private async memoryDel(key: string): Promise<void> {
    this.memoryStorage.delete(key);
  }

  // Session management
  async createGuestSession(sessionId: string, userId: string): Promise<void> {
    const sessionData: GuestSessionData = {
      userId,
      sessionId,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + this.SESSION_TTL * 1000),
      progress: []
    };

    const sessionKey = `${this.SESSION_PREFIX}${sessionId}`;
    const userKey = `${this.USER_PREFIX}${userId}`;

    if (this.redis) {
      await this.redis.setex(sessionKey, this.SESSION_TTL, JSON.stringify(sessionData));
      await this.redis.setex(userKey, this.SESSION_TTL, sessionId);
    } else {
      await this.memorySet(sessionKey, sessionData, this.SESSION_TTL);
      await this.memorySet(userKey, sessionId, this.SESSION_TTL);
    }
  }

  async getGuestSession(sessionId: string): Promise<GuestSessionData | null> {
    const sessionKey = `${this.SESSION_PREFIX}${sessionId}`;
    
    let sessionData: string | null;
    if (this.redis) {
      sessionData = await this.redis.get(sessionKey);
    } else {
      sessionData = await this.memoryGet(sessionKey);
    }

    if (!sessionData) return null;

    try {
      return JSON.parse(sessionData);
    } catch (error) {
      throw new BadRequestError('Invalid session data format');
    }
  }

  async getSessionByUserId(userId: string): Promise<string | null> {
    const userKey = `${this.USER_PREFIX}${userId}`;
    
    if (this.redis) {
      return await this.redis.get(userKey);
    } else {
      return await this.memoryGet(userKey);
    }
  }

  async deleteGuestSession(sessionId: string): Promise<void> {
    const sessionKey = `${this.SESSION_PREFIX}${sessionId}`;
    
    // Get session to find userId for cleanup
    const session = await this.getGuestSession(sessionId);
    
    if (this.redis) {
      await this.redis.del(sessionKey);
      if (session) {
        const userKey = `${this.USER_PREFIX}${session.userId}`;
        await this.redis.del(userKey);
      }
    } else {
      await this.memoryDel(sessionKey);
      if (session) {
        const userKey = `${this.USER_PREFIX}${session.userId}`;
        await this.memoryDel(userKey);
      }
    }
  }

  // Progress management
  async updateGuestProgress(
    userId: string, 
    progressData: Omit<GuestProgressData, 'userId' | 'timestamp'>
  ): Promise<GuestProgressData> {
    const sessionId = await this.getSessionByUserId(userId);
    if (!sessionId) {
      throw new NotFoundError('Guest session not found');
    }

    const session = await this.getGuestSession(sessionId);
    if (!session) {
      throw new NotFoundError('Guest session not found');
    }

    const fullProgressData: GuestProgressData = {
      ...progressData,
      userId,
      timestamp: new Date()
    };

    session.progress.push(fullProgressData);

    // Update session with new progress
    const sessionKey = `${this.SESSION_PREFIX}${sessionId}`;
    if (this.redis) {
      await this.redis.setex(sessionKey, this.SESSION_TTL, JSON.stringify(session));
    } else {
      await this.memorySet(sessionKey, session, this.SESSION_TTL);
    }

    return fullProgressData;
  }

  async getGuestProgress(userId: string): Promise<GuestProgressData[]> {
    const sessionId = await this.getSessionByUserId(userId);
    if (!sessionId) {
      return [];
    }

    const session = await this.getGuestSession(sessionId);
    if (!session) {
      return [];
    }

    return session.progress;
  }

  async updateGuestCurrentState(userId: string, currentState: any): Promise<void> {
    const sessionId = await this.getSessionByUserId(userId);
    if (!sessionId) {
      throw new NotFoundError('Guest session not found');
    }

    const session = await this.getGuestSession(sessionId);
    if (!session) {
      throw new NotFoundError('Guest session not found');
    }

    session.currentState = currentState;

    const sessionKey = `${this.SESSION_PREFIX}${sessionId}`;
    if (this.redis) {
      await this.redis.setex(sessionKey, this.SESSION_TTL, JSON.stringify(session));
    } else {
      await this.memorySet(sessionKey, session, this.SESSION_TTL);
    }
  }

  async getGuestCurrentState(userId: string): Promise<any> {
    const sessionId = await this.getSessionByUserId(userId);
    if (!sessionId) {
      return null;
    }

    const session = await this.getGuestSession(sessionId);
    if (!session) {
      return null;
    }

    return session.currentState;
  }

  // Transfer guest data to registered user
  async transferGuestData(guestUserId: string, registeredUserId: string): Promise<void> {
    const progressData = await this.getGuestProgress(guestUserId);
    const currentState = await this.getGuestCurrentState(guestUserId);
    
    // Here you would transfer the data to the registered user's permanent storage
    // This would involve calling your existing services
    
    // Example: Transfer progress to permanent storage
    for (const progress of progressData) {
      // Use your existing game stats service to record the progress
      // await gameStatsService.updateQuestionResult(
      //   registeredUserId,
      //   progress.categoryId,
      //   progress.score,
      //   progress.isCorrect
      // );
    }
    
    // Example: Transfer current state
    if (currentState) {
      // await userGameProgressService.updateProgress(registeredUserId, {
      //   currentState
      // });
    }
    
    // Clean up guest session after transfer
    const sessionId = await this.getSessionByUserId(guestUserId);
    if (sessionId) {
      await this.deleteGuestSession(sessionId);
    }
  }

  // Cleanup expired sessions (to be called periodically)
  async cleanupExpiredSessions(): Promise<number> {
    if (!this.redis) {
      // Memory storage cleanup is handled automatically
      return 0;
    }

    // For Redis, we rely on TTL expiration, but we can also scan for expired sessions
    // This is more complex with Redis and might not be needed if TTL is working properly
    console.log('Redis TTL handles expiration automatically');
    return 0;
  }
}

// Plugin registration for Fastify
export default async function temporaryStoragePlugin(fastify: FastifyInstance) {
  // Register Redis if configured
  if (process.env.REDIS_URL) {
    await fastify.register(fastifyRedis, {
      url: process.env.REDIS_URL
    });
  }

  const temporaryStorageService = new TemporaryStorageService(fastify);
  
  // Add the service to Fastify instance
  fastify.decorate('temporaryStorage', temporaryStorageService);
  
  // Set up periodic cleanup (every 6 hours)
  setInterval(() => {
    temporaryStorageService.cleanupExpiredSessions();
  }, 6 * 60 * 60 * 1000);
}

// Type declaration for Fastify
declare module 'fastify' {
  interface FastifyInstance {
    temporaryStorage: TemporaryStorageService;
  }
}