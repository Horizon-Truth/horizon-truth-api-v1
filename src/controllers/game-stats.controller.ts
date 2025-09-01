import { FastifyRequest, FastifyReply } from 'fastify';
import { ans } from '../config/constants';
import gameStatsService from '../services/game-stats.service';

class GameStatsController {
  async updateQuestionResult(
    request: FastifyRequest, 
    reply: FastifyReply
  ) {
    try {

      const { userId, categoryId, score, isCorrect, isGuest = false } = request.body as { 
        userId: string; 
        categoryId: string; 
        score: number; 
        isCorrect: boolean;
        isGuest: boolean;
      } ;
      await gameStatsService.updateQuestionResult(userId, categoryId, score, isCorrect);
      ans(reply, null, 'Question result updated successfully', 200);
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async completeScenario(
    request: FastifyRequest, 
    reply: FastifyReply
  ) {
    try {
      const { userId, categoryId, scenarioId } = request.body as  { 
        userId: string; 
        categoryId: string; 
        scenarioId: string;
      } ;
      await gameStatsService.completeScenario(userId, categoryId, scenarioId);
      ans(reply, null, 'Scenario completed successfully', 200);
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async getUserStats(
    request: FastifyRequest<{ 
      Params: { userId: string } 
    }>, 
    reply: FastifyReply
  ) {
    try {
      const userId = request.params.userId;
      const stats = await gameStatsService.getUserStatsWithCategories(userId);
      ans(reply, stats, 'User stats retrieved successfully', 200);
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async getCategoryLeaderboard(
    request: FastifyRequest<{ 
      Params: { category: string };
      Querystring: { limit?: number };
    }>, 
    reply: FastifyReply
  ) {
    try {
      const { category } = request.params;
      const limit = request.query.limit || 10;
      const leaderboard = await gameStatsService.getCategoryLeaderboard(category, limit);
      ans(reply, leaderboard, 'Category leaderboard retrieved successfully', 200);
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async getUserProgress(
    request: FastifyRequest<{ 
      Params: { userId: string } 
    }>, 
    reply: FastifyReply
  ) {
    try {
      const userId = request.params.userId;
      const progress = await gameStatsService.getUserGameProgress(userId);
      ans(reply, progress, 'User progress retrieved successfully', 200);
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async updateGameProgress(
    request: FastifyRequest<{ 
      Params: { userId: string };
      Body: any;
    }>, 
    reply: FastifyReply
  ) {
    try {
      const userId = request.params.userId;
      const progress = await gameStatsService.updateGameProgress(userId, request.body as any);
      ans(reply, progress, 'Game progress updated successfully', 200);
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }
}

export default new GameStatsController();