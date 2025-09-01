import { FastifyInstance } from 'fastify';
import { NotificationController } from '../controllers/notification.controller';
import { NotificationService } from '../services/notification.service';

export async function notificationRoutes(fastify: FastifyInstance) {
  const notificationService = new NotificationService();
  const notificationController = new NotificationController(notificationService);

  console.log("Notification routes loaded");

  fastify.get('/notifications', notificationController.getNotifications.bind(notificationController));

  fastify.put('/notifications/:id/read', notificationController.markAsRead.bind(notificationController));

  fastify.put('/notifications/read-all', notificationController.markAllAsRead.bind(notificationController));

  fastify.get('/notifications/unread-count', notificationController.getUnreadCount.bind(notificationController));

  fastify.delete('/notifications/:id', notificationController.deleteNotification.bind(notificationController));

  fastify.post('/notifications/test', notificationController.sendTestNotification.bind(notificationController));

  fastify.put('/notifications/preferences', notificationController.updateNotificationPreferences.bind(notificationController));
}