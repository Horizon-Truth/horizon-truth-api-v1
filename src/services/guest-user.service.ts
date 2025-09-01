// guest-user.service.ts
import { MoreThan, Repository } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { User } from '../entities/user.entity';
import { NotFoundError } from '../config/errors';

class GuestUserService {
  private userRepository: Repository<User>;

  constructor() {
    this.userRepository = AppDataSource.getRepository(User);
  }

  async createGuestUser(sessionId: string): Promise<User> {
    // Create a guest user with expiration (e.g., 24 hours)
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

    const guestUser = this.userRepository.create({
      isGuest: true,
      guestSessionId: sessionId,
      guestExpiresAt: expiresAt,
      // Set default values for other required fields
      fullName: `Guest_${sessionId.substring(0, 8)}`,
      email: `guest_${sessionId}@temp.com`, // Temporary email
      profilePicture: 'default-guest-avatar.png'
    });

    return await this.userRepository.save(guestUser);
  }

  async getGuestUserBySessionId(sessionId: string): Promise<User | null> {
    return await this.userRepository.findOne({
      where: { 
        isGuest: true, 
        guestSessionId: sessionId,
        guestExpiresAt: MoreThan(new Date()) // Not expired
      }
    });
  }

  async cleanupExpiredGuests(): Promise<void> {
    await this.userRepository
      .createQueryBuilder()
      .delete()
      .from(User)
      .where('isGuest = :isGuest', { isGuest: true })
      .andWhere('guestExpiresAt < :now', { now: new Date() })
      .execute();
  }

  async convertGuestToRegistered(guestUserId: string, userData: any): Promise<User> {
    const guestUser = await this.userRepository.findOne({
      where: { id: guestUserId, isGuest: true }
    });

    if (!guestUser) {
      throw new NotFoundError('Guest user not found');
    }

    // Update guest user to registered user
    Object.assign(guestUser, {
      isGuest: false,
      guestSessionId: null,
      guestExpiresAt: null,
      ...userData
    });

    return await this.userRepository.save(guestUser);
  }
}

export default new GuestUserService();