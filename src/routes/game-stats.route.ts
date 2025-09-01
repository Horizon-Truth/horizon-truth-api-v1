import { FastifyInstance } from 'fastify';
import { authenticate } from '../plugins/auth.plugin';
import gameStatsController from '../controllers/game-stats.controller';
import gameStatsService from '../services/game-stats.service';
import { ensureGuestSession } from '../plugins/guest-session.plugin';

export default async function gameStatsRoutes(fastify: FastifyInstance) {
    fastify.post('/game/stats/question-result',
        { preValidation: [ensureGuestSession] },
        async (request, reply) => {
            return gameStatsController.updateQuestionResult(request, reply);
        });

    fastify.post('/game/stats/complete-scenario',
        { preValidation: [authenticate] },
        async (request, reply) => {
            return gameStatsController.completeScenario(request, reply);
        });

    fastify.get('/game/stats/user/:userId',
        { preValidation: [authenticate] },
        async (request: any, reply) => {
            return gameStatsController.getUserStats(request, reply);
        });

    fastify.get('/game/stats/leaderboard/:category',
        async (request: any, reply) => {
            return gameStatsController.getCategoryLeaderboard(request, reply);
        });

    fastify.get('/game/stats/progress/:userId',
        { preValidation: [authenticate] },
        async (request: any, reply) => {
            return gameStatsController.getUserProgress(request, reply);
        });

    fastify.post('/game/stats/progress/:userId',
        { preValidation: [authenticate] },
        async (request: any, reply) => {
            return gameStatsController.updateGameProgress(request, reply);
        });

    fastify.get('/game/stats/leaderboard',
        async (request: any, reply) => {
            try {
                const limit = request.query.limit || 10;
                const leaderboard = await gameStatsService.getOverallLeaderboard(limit);
                reply.send({
                    success: true,
                    data: leaderboard,
                    message: 'Overall leaderboard retrieved successfully'
                });
            } catch (error: any) {
                reply.status(error.statusCode || 500).send({
                    success: false,
                    message: error.message
                });
            }
        });
}