import { FastifyRequest, FastifyReply } from 'fastify';
import { ans } from '../config/constants';
import userGameProgressService from '../services/user-game-progress.service';

class UserGameProgressController {
  async createProgress(
    request: FastifyRequest, 
    reply: FastifyReply
  ) {
    try {
        const body = request.body as { 
        userId: string;
        scenarioId: string;
        categoryId: string;
        score: number;
        currentState?: any;
      };
      const progress = await userGameProgressService.createProgress(body);
      ans(reply, progress, 'Progress created successfully', 201);
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async getProgress(
    request: FastifyRequest<{ 
      Params: { id: string } 
    }>, 
    reply: FastifyReply
  ) {
    try {
      const id = request.params.id;
      const progress = await userGameProgressService.getProgressById(id);
      ans(reply, progress, 'Progress retrieved successfully');
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async getUserProgress(
    request: FastifyRequest<{ 
      Params: { userId: string };
      Querystring: { 
        categoryId?: number;
        page?: number;
        limit?: number;
      } 
    }>, 
    reply: FastifyReply
  ) {
    try {
      const userId = request.params.userId;
      const progress = await userGameProgressService.getUserProgress(userId, request.query);
      ans(reply, progress, 'User progress retrieved successfully');
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async updateProgress(
    request: FastifyRequest<{ 
      Params: { id: string };
    }>, 
    reply: FastifyReply
  ) {
    try {
      const id = request.params.id;
      const body = request.body as Partial<{
        userId: number;
        scenarioId: number;
        categoryId: number;
        score: number;
        currentState: any;
        scenarioHistory: any[];
        totalPlayTime: number;
        streakDays: number;
      }>;
      const progress = await userGameProgressService.updateProgress(id, body);
      ans(reply, progress, 'Progress updated successfully');
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async deleteProgress(
    request: FastifyRequest<{ 
      Params: { id: string } 
    }>, 
    reply: FastifyReply
  ) {
    try {
      const id = request.params.id;
      await userGameProgressService.deleteProgress(id);
      ans(reply, null, 'Progress deleted successfully', 204);
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async getProgressSummary(
    request: FastifyRequest<{ 
      Params: { userId: string } 
    }>, 
    reply: FastifyReply
  ) {
    try {
      const userId = request.params.userId;
      const summary = await userGameProgressService.getUserProgressSummary(userId);
      ans(reply, summary, 'Progress summary retrieved successfully');
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async getAllCategories(
    request: FastifyRequest, 
    reply: FastifyReply
  ) {
    try {
      const categories = await userGameProgressService.getAllCategories();
      ans(reply, categories, 'Categories retrieved successfully');
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    } 
  }
}

export default new UserGameProgressController();