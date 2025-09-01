// services/webPushService.ts
import webpush from 'web-push';
import { AppDataSource } from '../config/data-source';
import { Notification } from '../entities/notification.entity';

import { EntityNotFoundError } from 'typeorm';
import { PushSubscription } from '../entities/pushSubscription.entity';
import { User } from '../entities/user.entity';

export class WebPushService {
  private vapidKeys = {
    publicKey: process.env.VAPID_PUBLIC_KEY!,
    privateKey: process.env.VAPID_PRIVATE_KEY!
  };

  private subscriptionRepository = AppDataSource.getRepository(PushSubscription);
  private notificationRepository = AppDataSource.getRepository(Notification);
  private userRepository = AppDataSource.getRepository(User);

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

  async subscribeUser(userId: string, subscriptionData: {
    endpoint: string;
    keys: { p256dh: string; auth: string };
  }) {
    try {
      // Check if user exists
      const user = await this.userRepository.findOne({ where: { id: userId } });
      if (!user) {
        throw new EntityNotFoundError(User, userId);
      }

      // Check if subscription already exists
      const existingSubscription = await this.subscriptionRepository.findOne({
        where: {
          userId,
          endpoint: subscriptionData.endpoint
        }
      });

      if (existingSubscription) {
        // Update existing subscription
        existingSubscription.keys = subscriptionData.keys;
        existingSubscription.isActive = true;
        return await this.subscriptionRepository.save(existingSubscription);
      }

      // Create new subscription
      const subscription = this.subscriptionRepository.create({
        userId,
        endpoint: subscriptionData.endpoint,
        keys: subscriptionData.keys
      });

      return await this.subscriptionRepository.save(subscription);
    } catch (error) {
      console.error('Failed to subscribe user:', error);
      throw error;
    }
  }

  async unsubscribeUser(userId: string, endpoint: string) {
    try {
      const subscription = await this.subscriptionRepository.findOne({
        where: { userId, endpoint }
      });

      if (subscription) {
        subscription.isActive = false;
        await this.subscriptionRepository.save(subscription);
      }

      return true;
    } catch (error) {
      console.error('Failed to unsubscribe user:', error);
      throw error;
    }
  }

  async sendNotification(
    userId: string,
    title: string,
    body: string,
    data?: Record<string, any>, 
    appointment?: any
  ) {
    try {
      // Get all active subscriptions for the user
      const subscriptions = await this.subscriptionRepository.find({
        where: { userId, isActive: true }
      });

      if (subscriptions.length === 0) {
        return { sent: 0, failed: 0 };
      }

      // Create notification record
      const notification = this.notificationRepository.create({
        userId,
        title,
        body,
        data,
        type: data?.type || 'system', 
      });
      await this.notificationRepository.save(notification);

      // Send push notifications
      const results = await Promise.allSettled(
        subscriptions.map(async (subscription) => {
          try {
            const payload = JSON.stringify(notification);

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
              await this.subscriptionRepository.save(subscription);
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
        notificationId: notification.id
      };
    } catch (error) {
      console.error('Failed to send notification:', error);
      throw error;
    }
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
    const data = {
      type: 'appointment',
      appointmentId: appointment.id,
      action,
      url: `/appointments/${appointment.id}`
    };

    try {
      const results = [];

      // Send to patient
      if (appointment.patient?.user?.id) {
        const result = await this.sendNotification(
          appointment.patient.user.id,
          message.title,
          message.patient,
          data, 
          appointment
        );
        results.push({ recipient: 'patient', ...result });
      }

      // Send to physician if assigned
      if (appointment.physician?.user?.id) {
        const result = await this.sendNotification(
          appointment.physician.user.id,
          message.title,
          message.physician,
          data
        );
        results.push({ recipient: 'physician', ...result });
      }

      return results;
    } catch (error) {
      console.error('Failed to send web push notification:', error);
      throw error;
    }
  }

  async getVapidPublicKey() {
    return this.vapidKeys.publicKey;
  }

  async getUserSubscriptions(userId: string) {
    return this.subscriptionRepository.find({
      where: { userId, isActive: true },
      order: { createdAt: 'DESC' }
    });
  }
}