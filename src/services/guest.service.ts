import { Repository } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { User, UserRole } from '../entities/user.entity';
import { GuestSessionData, GuestProgressData } from '../types/game';
import { TemporaryStorageService } from './temporary-storage.service';
import {
  NotFoundError,
  BadRequestError,
} from '../config/errors';

export class GuestService {
  private userRepository: Repository<User>;
  private temporaryStorage: TemporaryStorageService;

  constructor(temporaryStorage: TemporaryStorageService) {
    this.userRepository = AppDataSource.getRepository(User);
    this.temporaryStorage = temporaryStorage;
  }

  async createGuestSession(sessionId: string, userId: string): Promise<GuestSessionData> {
    // Validate session ID format
    if (!sessionId || sessionId.length < 10) {
      throw new BadRequestError('Invalid session ID format');
    }

    // Check if user already exists (should not happen for guests)
    const existingUser = await this.userRepository.findOne({ 
      where: { id: userId } 
    });

    if (existingUser && !existingUser.isGuest) {
      throw new BadRequestError('User already exists as registered user');
    }

    // Create guest user if it doesn't exist
    let guestUser = existingUser;
    if (!existingUser) {
      guestUser = this.userRepository.create({
        id: userId,
        isGuest: true,
        guestSessionId: sessionId,
        guestExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
        fullName: `Guest_${sessionId.substring(0, 8)}`,
        email: `guest_${sessionId}@temp.com`,
        phone: `guest_${sessionId}`,
        profilePicture: 'default-guest-avatar.png',
        role: UserRole.USER // or whatever your user role enum is
      });

      await this.userRepository.save(guestUser);
    }

    // Create session in temporary storage
    const sessionData: GuestSessionData = {
      userId,
      sessionId,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      progress: []
    };

    await this.temporaryStorage.createGuestSession(sessionId, userId);

    return sessionData;
  }

  async validateGuestSession(sessionId: string): Promise<boolean> {
    if (!sessionId) {
      return false;
    }

    try {
      const sessionData = await this.temporaryStorage.getGuestSession(sessionId);
      if (!sessionData) {
        return false;
      }

      // Check if session is expired
      if (new Date() > new Date(sessionData.expiresAt)) {
        await this.temporaryStorage.deleteGuestSession(sessionId);
        return false;
      }

      return true;
    } catch (error) {
      return false;
    }
  }

  async getGuestUserBySessionId(sessionId: string): Promise<User | null> {
    return await this.userRepository.findOne({
      where: { 
        guestSessionId: sessionId,
        isGuest: true
      }
    });
  }

  async updateGuestProgress(
    sessionId: string,
    progressData: Omit<GuestProgressData, 'userId' | 'timestamp'>
  ): Promise<GuestProgressData> {
    // Validate session first
    const isValid = await this.validateGuestSession(sessionId);
    if (!isValid) {
      throw new NotFoundError('Guest session not found or expired');
    }

    const sessionData = await this.temporaryStorage.getGuestSession(sessionId);
    if (!sessionData) {
      throw new NotFoundError('Guest session not found');
    }

    return await this.temporaryStorage.updateGuestProgress(
      sessionData.userId,
      progressData
    );
  }

  async getGuestProgress(sessionId: string): Promise<GuestProgressData[]> {
    // Validate session first
    const isValid = await this.validateGuestSession(sessionId);
    if (!isValid) {
      throw new NotFoundError('Guest session not found or expired');
    }

    const sessionData = await this.temporaryStorage.getGuestSession(sessionId);
    if (!sessionData) {
      return [];
    }

    return await this.temporaryStorage.getGuestProgress(sessionData.userId);
  }

  async deleteGuestSession(sessionId: string): Promise<void> {
    const sessionData = await this.temporaryStorage.getGuestSession(sessionId);
    
    if (sessionData) {
      // Delete guest user from database
      await this.userRepository.delete({ 
        id: sessionData.userId, 
        isGuest: true 
      });
    }

    // Delete from temporary storage
    await this.temporaryStorage.deleteGuestSession(sessionId);
  }

  async cleanupExpiredGuestSessions(): Promise<number> {
    const expiredSessions = await this.userRepository
      .createQueryBuilder('user')
      .where('user.isGuest = :isGuest', { isGuest: true })
      .andWhere('user.guestExpiresAt < :now', { now: new Date() })
      .getMany();

    let deletedCount = 0;

    for (const guestUser of expiredSessions) {
      if (guestUser.guestSessionId) {
        await this.temporaryStorage.deleteGuestSession(guestUser.guestSessionId);
      }
      await this.userRepository.remove(guestUser);
      deletedCount++;
    }

    return deletedCount;
  }
}
