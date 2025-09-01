// routes/webPushRoutes.ts
import { FastifyInstance } from 'fastify';
import { WebPushService } from '../services/webPushService';

export async function webPushRoutes(fastify: FastifyInstance) {
  const webPushService = new WebPushService();

  fastify.post('/web-push/subscribe', async (request, reply) => {
    try {
      const userId = request.user!.id;
      const { subscription } = request.body as {
        subscription: {
          endpoint: string;
          keys: { p256dh: string; auth: string };
        };
      };

      const result = await webPushService.subscribeUser(userId, subscription);
      return { success: true, data: result };
    } catch (error: any) {
      return reply.status(400).send({ 
        success: false, 
        error: error.message 
      });
    }
  });

  fastify.post('/web-push/unsubscribe', async (request, reply) => {
    try {
      const userId = request.user!.id;
      const { endpoint } = request.body as { endpoint: string };

      await webPushService.unsubscribeUser(userId, endpoint);
      return { success: true };
    } catch (error: any) {
      return reply.status(400).send({ 
        success: false, 
        error: error.message 
      });
    }
  });

  fastify.get('/web-push/vapid-public-key', async (request, reply) => {
    try {
      const publicKey = await webPushService.getVapidPublicKey();
      return { publicKey };
    } catch (error: any) {
      return reply.status(500).send({ 
        success: false, 
        error: error.message 
      });
    }
  });

  fastify.get('/web-push/subscriptions', async (request, reply) => {
    try {
      const userId = request.user!.id;
      const subscriptions = await webPushService.getUserSubscriptions(userId);
      return { subscriptions };
    } catch (error: any) {
      return reply.status(500).send({ 
        success: false, 
        error: error.message 
      });
    }
  });
}