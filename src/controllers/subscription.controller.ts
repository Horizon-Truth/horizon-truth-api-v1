// controllers/subscription-controller.ts
import { FastifyRequest, FastifyReply } from 'fastify';
import { ans } from '../config/constants';
import subscriptionService from '../services/subscription.service';

class SubscriptionController {
  async subscribe(
    request: FastifyRequest,
    reply: FastifyReply
  ) {
    try {
      const body = request.body as {
        email: string;
        source?: string;
      };

      const subscription = await subscriptionService.subscribe(body);
      ans(reply, subscription, 'Successfully subscribed to newsletter', 201);
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async unsubscribe(
    request: FastifyRequest,
    reply: FastifyReply
  ) {
    try {
      const { email } = request.body as { email: string };;
      await subscriptionService.unsubscribe(email);
      ans(reply, null, 'Successfully unsubscribed from newsletter', 200);
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async getSubscriptions(
    request: FastifyRequest,
    reply: FastifyReply
  ) {
    try {
      const subscriptions = await subscriptionService.getAllSubscriptions();
      ans(reply, subscriptions, 'Subscriptions retrieved successfully');
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }

  async getSubscriptionStats(
    request: FastifyRequest,
    reply: FastifyReply
  ) {
    try {
      const stats = await subscriptionService.getSubscriptionStats();
      ans(reply, stats, 'Subscription statistics retrieved successfully');
    } catch (error: any) {
      ans(reply, null, error.message, error.statusCode || 500, false);
    }
  }
}

export default new SubscriptionController();