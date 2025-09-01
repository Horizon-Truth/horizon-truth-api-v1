// services/subscription.service.ts
import { Repository } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { NewsletterSubscription } from '../entities/subscription.entity';
import { BadRequestError } from '../config/errors';

export interface SubscribeData {
  email: string;
  source?: string;
}

export class SubscriptionService {
  private subscriptionRepository: Repository<NewsletterSubscription>;

  constructor() {
    this.subscriptionRepository = AppDataSource.getRepository(NewsletterSubscription);
  }

  async subscribe(subscribeData: SubscribeData): Promise<NewsletterSubscription> {
    const { email, source } = subscribeData;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new BadRequestError('Please provide a valid email address');
    }

    const existingSubscription = await this.subscriptionRepository.findOne({
      where: { email, isActive: true },
    });

    if (existingSubscription) {
      throw new BadRequestError('This email is already subscribed to our newsletter');
    }

    const inactiveSubscription = await this.subscriptionRepository.findOne({
      where: { email, isActive: false },
    });

    if (inactiveSubscription) {
      inactiveSubscription.isActive = true;
      inactiveSubscription.unsubscribedAt = undefined;
      inactiveSubscription.source = source;
      return await this.subscriptionRepository.save(inactiveSubscription);
    }

    // Create new subscription
    const subscription = this.subscriptionRepository.create({
      email,
      source: source || 'website',
      isActive: true,
    });

    return await this.subscriptionRepository.save(subscription);
  }

  async unsubscribe(email: string): Promise<void> {
    const subscription = await this.subscriptionRepository.findOne({
      where: { email, isActive: true },
    });

    if (!subscription) {
      throw new BadRequestError('Email is not subscribed to our newsletter');
    }

    subscription.isActive = false;
    subscription.unsubscribedAt = new Date();
    await this.subscriptionRepository.save(subscription);
  }

  async getAllSubscriptions(): Promise<NewsletterSubscription[]> {
    return await this.subscriptionRepository.find({
      where: { isActive: true },
      order: { subscribedAt: 'DESC' },
    });
  }

  async getSubscriptionStats(): Promise<{
    total: number;
    active: number;
    inactive: number;
  }> {
    const [activeCount, inactiveCount] = await Promise.all([
      this.subscriptionRepository.count({ where: { isActive: true } }),
      this.subscriptionRepository.count({ where: { isActive: false } }),
    ]);

    return {
      total: activeCount + inactiveCount,
      active: activeCount,
      inactive: inactiveCount,
    };
  }
}

export default new SubscriptionService();