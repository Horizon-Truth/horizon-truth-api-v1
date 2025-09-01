// controllers/guest.controller.ts
import { FastifyRequest, FastifyReply } from 'fastify';
import {
  BadRequestError,
} from '../config/errors';
import { CreateGuestSessionRequest } from '../types/game';
import { GuestService } from '../services/guest.service';

export class GuestController {
  private guestService: GuestService;

  constructor(guestService: GuestService) {
    this.guestService = guestService;
  }
  async createSession(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { sessionId, userId } = request.body as CreateGuestSessionRequest;

      if (!sessionId || !userId) {
        throw new BadRequestError('Session ID and User ID are required');
      }

      const sessionData = await this.guestService.createGuestSession(sessionId, userId);

      reply.status(201).send({
        success: true,
        data: sessionData,
        message: 'Guest session created successfully'
      });
    } catch (error: any) {
      reply.status(error.statusCode || 500).send({
        success: false,
        message: error.message
      });
    }
  }

  async validateSession(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { sessionId } = request.params as { sessionId: string };

      if (!sessionId) {
        throw new BadRequestError('Session ID is required');
      }

      const isValid = await this.guestService.validateGuestSession(sessionId);

      reply.send({
        success: true,
        data: { isValid },
        message: isValid ? 'Session is valid' : 'Session is invalid or expired'
      });
    } catch (error: any) {
      reply.status(error.statusCode || 500).send({
        success: false,
        message: error.message
      });
    }
  }

  async updateProgress(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { sessionId } = request.params as { sessionId: string };
      const progressData = request.body as any;

      if (!sessionId) {
        throw new BadRequestError('Session ID is required');
      }

      const result = await this.guestService.updateGuestProgress(sessionId, progressData);

      reply.send({
        success: true,
        data: result,
        message: 'Progress updated successfully'
      });
    } catch (error: any) {
      reply.status(error.statusCode || 500).send({
        success: false,
        message: error.message
      });
    }
  }

  async getProgress(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { sessionId } = request.params as { sessionId: string };

      if (!sessionId) {
        throw new BadRequestError('Session ID is required');
      }

      const progress = await this.guestService.getGuestProgress(sessionId);

      reply.send({
        success: true,
        data: progress,
        message: 'Progress retrieved successfully'
      });
    } catch (error: any) {
      reply.status(error.statusCode || 500).send({
        success: false,
        message: error.message
      });
    }
  }

  async deleteSession(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { sessionId } = request.params as { sessionId: string };

      if (!sessionId) {
        throw new BadRequestError('Session ID is required');
      }

      await this.guestService.deleteGuestSession(sessionId);

      reply.send({
        success: true,
        message: 'Guest session deleted successfully'
      });
    } catch (error: any) {
      reply.status(error.statusCode || 500).send({
        success: false,
        message: error.message
      });
    }
  }

  async cleanupSessions(request: FastifyRequest, reply: FastifyReply) {
    try {
      const deletedCount = await this.guestService.cleanupExpiredGuestSessions();

      reply.send({
        success: true,
        data: { deletedCount },
        message: `Cleaned up ${deletedCount} expired guest sessions`
      });
    } catch (error: any) {
      reply.status(error.statusCode || 500).send({
        success: false,
        message: error.message
      });
    }
  }
}
