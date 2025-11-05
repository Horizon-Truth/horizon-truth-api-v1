import { FastifyInstance } from 'fastify';
import { errorMiddleware } from "../middlewares/error.middleware";
import { authenticate } from '../plugins/auth.plugin';
import publicRoutes from './public.routes';
import userRoutes from './user.routes';
import { seedRoutes } from './seed.route';
import { webPushRoutes } from './webPushRoutes';
import { notificationRoutes } from './notification.route';
import gameStatsRoutes from './game-stats.route';
import gameRoutes from './game.route';
import guestRoutes from './guest.route';
import reportRoutes from './report.route';
import contactRoutes from './contact-us.route';
import subscriptionRoutes from './subscription.route';
import feedbackRoutes from './feedback.route';



// main.routes.ts
export async function mainRoutes(fastify: FastifyInstance) {

  await fastify.register(publicRoutes);
  await fastify.register(seedRoutes);
  await fastify.register(gameStatsRoutes);
  await fastify.register(gameRoutes);
  await fastify.register(guestRoutes);
  await fastify.register(reportRoutes);
  await fastify.register(contactRoutes);
  await fastify.register(subscriptionRoutes);
  await fastify.register(feedbackRoutes);

  await fastify.register(async (privateRoutes) => {
    privateRoutes.addHook('preHandler', authenticate);

    await privateRoutes.register(userRoutes);
    await privateRoutes.register(webPushRoutes);
    await privateRoutes.register(notificationRoutes);
  });

  fastify.setErrorHandler(errorMiddleware);
}