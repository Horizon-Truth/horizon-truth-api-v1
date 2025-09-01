import { FastifyRequest, FastifyReply } from 'fastify';
import { NotificationService } from '../services/notification.service';
import { ans } from '../config/constants';

export class NotificationController {
  constructor(private notificationService: NotificationService) {}

  async getNotifications(request: FastifyRequest, reply: FastifyReply) {
    try {
        console.log("Fetching notifications");
      const userId = request.user!.id;
      const query = request.query as {
        page?: string;
        limit?: string;
        unreadOnly?: string;
        type?: string;
      };

      const options = {
        page: query.page ? parseInt(query.page) : 1,
        limit: query.limit ? parseInt(query.limit) : 20,
        unreadOnly: query.unreadOnly ? query.unreadOnly === 'true' : false,
        type: query.type
      };

      const result = await this.notificationService.getUserNotifications(userId, options);
      return ans(reply, result);
    } catch (error: any) {
      return ans(reply, null, error.message, 500, false);
    }
  }

  async markAsRead(request: FastifyRequest, reply: FastifyReply) {
    try {
      const userId = request.user!.id;
      const { id } = request.params as { id: string };

      const notification = await this.notificationService.markAsRead(id, userId);
      return ans(reply, notification, 'Notification marked as read');
    } catch (error: any) {
      return ans(reply, null, error.message, 404, false);
    }
  }

  async markAllAsRead(request: FastifyRequest, reply: FastifyReply) {
    try {
      const userId = request.user!.id;
      const result = await this.notificationService.markAllAsRead(userId);
      return ans(reply, result, `${result.updated} notifications marked as read`);
    } catch (error: any) {
      return ans(reply, null, error.message, 500, false);
    }
  }

  async getUnreadCount(request: FastifyRequest, reply: FastifyReply) {
    try {
      const userId = request.user!.id;
      const count = await this.notificationService.getUnreadCount(userId);
      return ans(reply, { count });
    } catch (error: any) {
      return ans(reply, null, error.message, 500, false);
    }
  }

  async deleteNotification(request: FastifyRequest, reply: FastifyReply) {
    try {
      const userId = request.user!.id;
      const { id } = request.params as { id: string };

      const success = await this.notificationService.deleteNotification(id, userId);
      if (success) {
        return ans(reply, null, 'Notification deleted successfully');
      } else {
        return ans(reply, null, 'Notification not found', 404, false);
      }
    } catch (error: any) {
      return ans(reply, null, error.message, 500, false);
    }
  }

  async sendTestNotification(request: FastifyRequest, reply: FastifyReply) {
    try {
      const userId = request.user!.id;
      const { title, body, type, data } = request.body as any;

      const result = await this.notificationService.sendPushNotification(
        userId,
        title || 'Test Notification',
        body || 'This is a test notification',
        { type, ...data }
      );

      return ans(reply, result, 'Test notification sent');
    } catch (error: any) {
      return ans(reply, null, error.message, 500, false);
    }
  }

  async updateNotificationPreferences(request: FastifyRequest, reply: FastifyReply) {
    try {
      const userId = request.user!.id;
      const preferences = request.body as any;

      // This would be implemented in a UserService
      // For now, it's a placeholder
      return ans(reply, { preferences }, 'Notification preferences updated');
    } catch (error: any) {
      return ans(reply, null, error.message, 500, false);
    }
  }
}