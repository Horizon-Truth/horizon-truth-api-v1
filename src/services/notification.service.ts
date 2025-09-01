
import * as webpush from 'web-push';
import { EntityNotFoundError } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { Notification } from '../entities/notification.entity';
import { User } from '../entities/user.entity';
import { PushSubscription } from '../entities/pushSubscription.entity';

export class NotificationService {
  private notificationRepository = AppDataSource.getRepository(Notification);
  private userRepository = AppDataSource.getRepository(User);
  private pushSubscriptionRepository = AppDataSource.getRepository(PushSubscription);

  private vapidKeys = {
    publicKey: process.env.VAPID_PUBLIC_KEY!,
    privateKey: process.env.VAPID_PRIVATE_KEY!
  };

  constructor() {
    if (!this.vapidKeys.publicKey || !this.vapidKeys.privateKey) {
      throw new Error('VAPID keys are not configured. Please set VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY environment variables.');
    }

    webpush.setVapidDetails(
      `mailto:${process.env.EMAIL_FROM || 'notifications@example.com'}`,
      this.vapidKeys.publicKey,
      this.vapidKeys.privateKey
    );
  }

  async createNotification(
    userId: string,
    title: string,
    body: string,
    type?: string,
    data?: Record<string, any>
  ): Promise<Notification> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new EntityNotFoundError(User, userId);
    }

    const notification = this.notificationRepository.create({
      userId,
      title,
      body,
      type,
      data,
      isRead: false
    });

    return await this.notificationRepository.save(notification);
  }

  async getUserNotifications(
    userId: string,
    options: {
      page?: number;
      limit?: number;
      unreadOnly?: boolean;
      type?: string;
    } = {}
  ) {
    const {
      page = 1,
      limit = 20,
      unreadOnly = false,
      type
    } = options;

    const skip = (page - 1) * limit;

    const where: any = { userId };
    if (unreadOnly) {
      where.isRead = false;
    }
    if (type) {
      where.type = type;
    }

    const [notifications, total] = await this.notificationRepository.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip,
      take: limit
    });

    return {
      notifications,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        unreadCount: unreadOnly ? total : await this.getUnreadCount(userId)
      }
    };
  }

  async markAsRead(notificationId: string, userId: string): Promise<Notification> {
    const notification = await this.notificationRepository.findOne({
      where: { id: notificationId, userId }
    });

    if (!notification) {
      throw new EntityNotFoundError(Notification, notificationId);
    }

    notification.isRead = true;
    return await this.notificationRepository.save(notification);
  }

  async markAllAsRead(userId: string): Promise<{ updated: number }> {
    const result = await this.notificationRepository.update(
      { userId, isRead: false },
      { isRead: true }
    );

    return { updated: result.affected || 0 };
  }

  async getUnreadCount(userId: string): Promise<number> {
    return await this.notificationRepository.count({
      where: { userId, isRead: false }
    });
  }

  async deleteNotification(notificationId: string, userId: string): Promise<boolean> {
    const result = await this.notificationRepository.delete({
      id: notificationId,
      userId
    });

    return result.affected !== null && result.affected! > 0;
  }

  async sendPushNotification(
    userId: string,
    title: string,
    body: string,
    data?: Record<string, any>
  ) {
    try {
      // Get user notification preferences
      const user = await this.userRepository.findOne({
        where: { id: userId },
        select: ['id', 'notificationPreferences', 'pushSubscriptions']
      });

      if (!user) {
        throw new EntityNotFoundError(User, userId);
      }

      // Check if user has push notifications enabled
      if (!user.notificationPreferences?.pushNotifications) {
        return { sent: 0, skipped: true, reason: 'Push notifications disabled by user' };
      }

      // Get active push subscriptions
      const subscriptions = await this.pushSubscriptionRepository.find({
        where: { userId, isActive: true }
      });

      if (subscriptions.length === 0) {
        return { sent: 0, skipped: true, reason: 'No active push subscriptions' };
      }

      // Create notification record
      const notification = await this.createNotification(
        userId,
        title,
        body,
        data?.type || 'system',
        data
      );

      // Send push notifications
      const results = await Promise.allSettled(
        subscriptions.map(async (subscription:PushSubscription) => {
          try {
            const payload = JSON.stringify({
              title,
              body,
              icon: '/icon-192x192.png',
              badge: '/badge-72x72.png',
              data: {
                ...data,
                notificationId: notification.id,
                click_action: data?.url || '/notifications'
              }
            });

            await webpush.sendNotification(
              {
                endpoint: subscription.endpoint,
                keys: subscription.keys
              },
              payload
            );

            return { success: true, subscriptionId: subscription.id };
          } catch (error: any) {
            // Deactivate subscription if it's invalid
            if (error.statusCode === 410) {
              subscription.isActive = false;
              await this.pushSubscriptionRepository.save(subscription);
            }
            return {
              success: false,
              subscriptionId: subscription.id,
              error: error.message
            };
          }
        })
      );

      const successful = results.filter(r => r.status === 'fulfilled' && r.value.success);
      const failed = results.filter(r => r.status === 'rejected' || !r.value.success);

      return {
        sent: successful.length,
        failed: failed.length,
        notificationId: notification.id,
        totalSubscriptions: subscriptions.length
      };
    } catch (error) {
      console.error('Failed to send push notification:', error);
      throw error;
    }
  }

  async sendEmailNotification(
    userId: string,
    subject: string,
    template: string,
    data?: Record<string, any>
  ) {
    // This would integrate with your email service
    // For now, it's a placeholder implementation
    console.log('Email notification would be sent:', {
      userId,
      subject,
      template,
      data
    });

    return { success: true, method: 'email' };
  }

  async sendAppointmentNotification(
    appointment: any,
    action: 'created' | 'updated' | 'canceled' | 'reminder'
  ) {
    const formattedDate = new Date(appointment.date).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const timeSlotDisplay = appointment.timeSlot === 'morning' ? 'morning (9AM-12PM)' : 'afternoon (1PM-5PM)';
    const specialityName = appointment.speciality.name;

    const messages = {
      created: {
        title: 'Appointment Scheduled',
        patient: `Your appointment for ${specialityName} has been scheduled for ${formattedDate} in the ${timeSlotDisplay}`,
        physician: appointment.physician ?
          `New appointment scheduled with ${appointment.patient.user.fullName}` :
          `New appointment scheduled for ${specialityName}`
      },
      updated: {
        title: 'Appointment Updated',
        patient: `Your appointment for ${specialityName} has been updated to ${formattedDate} in the ${timeSlotDisplay}`,
        physician: appointment.physician ?
          `Appointment with ${appointment.patient.user.fullName} updated` :
          `Appointment for ${specialityName} updated`
      },
      canceled: {
        title: 'Appointment Canceled',
        patient: `Your appointment for ${specialityName} on ${formattedDate} has been canceled`,
        physician: appointment.physician ?
          `Appointment with ${appointment.patient.user.fullName} canceled` :
          `Appointment for ${specialityName} canceled`
      },
      reminder: {
        title: 'Appointment Reminder',
        patient: `Reminder: ${specialityName} appointment tomorrow in the ${timeSlotDisplay}`,
        physician: appointment.physician ?
          `Reminder: Appointment with ${appointment.patient.user.fullName} tomorrow` :
          `Reminder: ${specialityName} appointment tomorrow`
      },
    };

    const message = messages[action];
    const notificationData = {
      type: 'appointment',
      appointmentId: appointment.id,
      action,
      url: `/appointments/${appointment.id}`
    };

    const results = [];

    // Send to patient
    if (appointment.patient?.user?.id) {
      const patientResult = await this.sendPushNotification(
        appointment.patient.user.id,
        message.title,
        message.patient,
        notificationData
      );
      results.push({ recipient: 'patient', ...patientResult });

      // Also send email if enabled
      if (appointment.patient.user.notificationPreferences?.emailNotifications) {
        await this.sendEmailNotification(
          appointment.patient.user.id,
          message.title,
          'appointment-notification',
          { ...notificationData, message: message.patient }
        );
      }
    }

    // Send to physician if assigned
    if (appointment.physician?.user?.id) {
      const physicianResult = await this.sendPushNotification(
        appointment.physician.user.id,
        message.title,
        message.physician,
        notificationData
      );
      results.push({ recipient: 'physician', ...physicianResult });

      // Also send email if enabled
      if (appointment.physician.user.notificationPreferences?.emailNotifications) {
        await this.sendEmailNotification(
          appointment.physician.user.id,
          message.title,
          'appointment-notification',
          { ...notificationData, message: message.physician }
        );
      }
    }

    return results;
  }
}