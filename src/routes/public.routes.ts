// routes/account.route.ts (or similar)
import { FastifyInstance } from 'fastify';
import userController from '../controllers/user.controller';
import { validateMiddleware } from '../middlewares/validation';
import { CreateUserSchema, LoginSchema } from '../config/schemas/user.schema';

export default async function publicRoutes(fastify: FastifyInstance) {
  fastify.post('/login',
    { preHandler: validateMiddleware(LoginSchema) },
    async (request: any, reply) => {
      return userController.login(request, reply);
    });

  fastify.post('/register',
    { preHandler: validateMiddleware(CreateUserSchema) },
    async (request: any, reply) => {
      return userController.register(request, reply);
    });

  fastify.get('/users', async (request: any, reply) => {
    return userController.getUsers(request, reply);
  });
}