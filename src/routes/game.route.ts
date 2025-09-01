import { FastifyInstance } from 'fastify';
import { authenticate } from '../plugins/auth.plugin';
import gameScenarioController from '../controllers/game-scenario.controller';
import userGameProgressController from '../controllers/user-game-progress.controller';

export default async function gameRoutes(fastify: FastifyInstance) {
  // Game Scenario Routes
  fastify.post('/game/scenarios',
    { preValidation: [authenticate] },
    async (request, reply) => {
      return gameScenarioController.createScenario(request, reply);
    });
    

  fastify.get('/game/scenarios',
    async (request: any, reply) => {
      return gameScenarioController.getScenarios(request, reply);
    });

  fastify.get('/game/scenarios/:id',
    async (request: any, reply) => {
      return gameScenarioController.getScenario(request, reply);
    });

  fastify.put('/game/scenarios/:id',
    { preValidation: [authenticate] },
    async (request: any, reply) => {
      return gameScenarioController.updateScenario(request, reply);
    }); 

  fastify.delete('/game/scenarios/:id',
    { preValidation: [authenticate] },
    async (request: any, reply) => {
      return gameScenarioController.deleteScenario(request, reply);
    });

  fastify.get('/game/scenarios/category/:categoryId',
    async (request: any, reply) => {
      return gameScenarioController.getScenariosByCategory(request, reply);
    });

  // User Game Progress Routes
  fastify.post('/game/progress',
    { preValidation: [authenticate] },
    async (request, reply) => {
      return userGameProgressController.createProgress(request, reply);
    });

  fastify.get('/game/progress/:id',
    { preValidation: [authenticate] },
    async (request: any, reply) => {
      return userGameProgressController.getProgress(request, reply);
    });

  fastify.get('/game/progress/user/:userId',
    { preValidation: [authenticate] },
    async (request: any, reply) => {
      return userGameProgressController.getUserProgress(request, reply);
    });

  fastify.put('/game/progress/:id',
    { preValidation: [authenticate] },
    async (request: any, reply) => {
      return userGameProgressController.updateProgress(request, reply);
    });

  fastify.delete('/game/progress/:id',
    { preValidation: [authenticate] },
    async (request: any, reply) => {
      return userGameProgressController.deleteProgress(request, reply);
    });

  fastify.get('/game/progress/summary/:userId',
    { preValidation: [authenticate] },
    async (request: any, reply) => {
      return userGameProgressController.getProgressSummary(request, reply);
    });

  fastify.get('/categories',
    async (request: any, reply) => {
      return userGameProgressController.getAllCategories(request, reply);
    });
}