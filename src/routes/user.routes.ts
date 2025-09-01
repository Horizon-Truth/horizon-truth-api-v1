import { FastifyInstance } from 'fastify';
import userController from '../controllers/user.controller';
import { authenticate } from '../plugins/auth.plugin';

export default async function userRoutes(fastify: FastifyInstance) {
  fastify.get('/users/me',
    async (request, reply) => {
      return userController.getProfile(request, reply);
    });

  fastify.post('/users/forgot-password',
    async (request: any, reply) => {
      return userController.initiatePasswordReset(request, reply);
    });

  fastify.post('/users/reset-password',
    async (request: any, reply) => {
      return userController.resetPassword(request, reply);
    });

  fastify.get('/users/check-reset-token',
    async (request: any, reply) => {
      return userController.checkResetToken(request, reply);
    });

  fastify.post('/users/send-verification-email',
    { preValidation: [authenticate] },
    async (request, reply) => {
      return userController.sendVerificationEmail(request, reply);
    });

  fastify.get('/users/verify-email',
    { preValidation: [authenticate] },
    async (request: any, reply) => {
      return userController.verifyEmail(request, reply);
    });
}