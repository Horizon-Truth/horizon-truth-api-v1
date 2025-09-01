// routes/subscription-routes.ts
import { FastifyInstance } from 'fastify';
import { authenticate } from '../plugins/auth.plugin';
import subscriptionController from '../controllers/subscription.controller';

export default async function subscriptionRoutes(fastify: FastifyInstance) {
  // Public routes
  fastify.post('/newsletter/subscribe', 
    async (request, reply) => {
      return subscriptionController.subscribe(request, reply);
    });

  fastify.post('/newsletter/unsubscribe',
    async (request, reply) => {
      return subscriptionController.unsubscribe(request, reply);
    });

  // Admin routes (protected)
  fastify.get('/newsletter/subscriptions',
    { preValidation: [authenticate] },
    async (request, reply) => {
      return subscriptionController.getSubscriptions(request, reply);
    });

  fastify.get('/newsletter/stats',
    { preValidation: [authenticate] },
    async (request, reply) => {
      return subscriptionController.getSubscriptionStats(request, reply);
    });
}