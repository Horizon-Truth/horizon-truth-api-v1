import { Repository } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { User, UserStatus, UserAccountStatus, UserRole } from '../entities/user.entity';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import {
  NotFoundError,
  UnauthorizedError,
  BadRequestError,
} from '../config/errors';
import { TwoFactorAuthentication } from '../entities/two_factor.entity';
import { z } from 'zod';
import { CreateUserSchema, UpdateUserSchema } from '../config/schemas/user.schema';
import * as crypto from 'crypto';
import { PasswordResetToken } from '../entities/password_reset_token.entity';
import { EmailVerificationToken } from '../entities/email_verification_token.entity';
import { UserGameProgress } from '../entities/user_game_progress.entity';
import { UserGameStats } from '../entities/user_game_stats.entity';

class UserService {
  private userRepository: Repository<User>;
  private passwordResetTokenRepository: Repository<PasswordResetToken>;
  private emailVerificationTokenRepository: Repository<EmailVerificationToken>;
  private userGameProgressRepository: Repository<UserGameProgress>;
  private userGameStatsRepository: Repository<UserGameStats>;

  constructor() {
    this.userRepository = AppDataSource.getRepository(User);
    this.passwordResetTokenRepository = AppDataSource.getRepository(PasswordResetToken);
    this.emailVerificationTokenRepository = AppDataSource.getRepository(EmailVerificationToken);
    this.userGameProgressRepository = AppDataSource.getRepository(UserGameProgress);
    this.userGameStatsRepository = AppDataSource.getRepository(UserGameStats);
  }

  async login(email: string, password: string): Promise<{ token: string; user: any }> {
    const user = await this.userRepository.findOne({
      where: { email },
      relations: ['gameStats'],
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    if (!user.password) {
      throw new UnauthorizedError('Please set your password first');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid credentials');
    }

    if (user.accountStatus !== UserAccountStatus.Active) {
      throw new UnauthorizedError(`Account is ${user.accountStatus}`);
    }

    // Update last login
    user.lastLoginAt = new Date();
    await this.userRepository.save(user);

    const userResponse = {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      profilePicture: user.profilePicture,
      accountStatus: user.accountStatus,
      status: user.status,
      role: user.role,
      isVerified: user.isVerified,
      dateOfBirth: user.dateOfBirth,
      isTwoFactorEnabled: user.isTwoFactorEnabled,
      notificationPreferences: user.notificationPreferences,
      gamePreferences: user.gamePreferences,
      gameStats: user.gameStats
    };

    const token = jwt.sign(
      {
        id: user.id,
        role: user.role,
        fullName: user.fullName,
        status: user.status,
      },
      process.env.JWT_SECRET as string | undefined || 'secret',
      { expiresIn: '1d' },
    );

    return { token, user: userResponse };
  }

  async createUser(data: z.infer<typeof CreateUserSchema>): Promise<User> {
    // Check for existing user with same email or phone
    const existingUser = await this.userRepository.findOne({
      where: [
        { email: data.email },
        { phone: data.phone }
      ],
    });

    if (existingUser) {
      throw new BadRequestError('User with this email or phone already exists');
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    return await AppDataSource.transaction(async (transactionalEntityManager) => {
      // Create the base user
      const user = this.userRepository.create({
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        password: hashedPassword,
        status: UserStatus.Pending,
        isVerified: false,
        accountStatus: UserAccountStatus.Active,
        profilePicture: data.profilePicture,
        dateOfBirth: data.dateOfBirth,
        isTwoFactorEnabled: data.isTwoFactorEnabled || false,
        role: data.role,
        addressLine1: data.addressLine1,
        addressLine2: data.addressLine2,
        city: data.city,
        state: data.state,
        postalCode: data.postalCode,
        country: data.country,
        notificationPreferences: data.notificationPreferences,
        gamePreferences: data.gamePreferences
      });

      const savedUser = await transactionalEntityManager.save(user);

      // Create default game stats for the user
      const gameStats = this.userGameStatsRepository.create({
        user: savedUser,
        totalScore: 0,
        totalScenariosCompleted: 0,
        totalQuestionsAnswered: 0,
        correctAnswers: 0,
        incorrectAnswers: 0,
        overallAccuracy: 0,
        currentStreak: 0,
        longestStreak: 0
      });
      await transactionalEntityManager.save(UserGameStats, gameStats);

      return savedUser;
    });
  }

  async updateUser(id: string, data: z.infer<typeof UpdateUserSchema>): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: ['gameStats'],
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Update base user fields
    if (data.fullName) user.fullName = data.fullName;
    if (data.email) user.email = data.email;
    if (data.phone) user.phone = data.phone;
    if (data.profilePicture) user.profilePicture = data.profilePicture;
    if (data.dateOfBirth) user.dateOfBirth = data.dateOfBirth ? new Date(data.dateOfBirth) : undefined;
    if (data.isTwoFactorEnabled !== undefined) user.isTwoFactorEnabled = data.isTwoFactorEnabled;
    if (data.addressLine1 !== undefined) user.addressLine1 = data.addressLine1;
    if (data.addressLine2 !== undefined) user.addressLine2 = data.addressLine2;
    if (data.city !== undefined) user.city = data.city;
    if (data.state !== undefined) user.state = data.state;
    if (data.postalCode !== undefined) user.postalCode = data.postalCode;
    if (data.country !== undefined) user.country = data.country;
    // if (data.notificationPreferences) user.notificationPreferences = data.notificationPreferences;
    // if (data.gamePreferences) user.gamePreferences = data.gamePreferences;

    if (data.password) {
      user.password = await bcrypt.hash(data.password, 10);
    }

    if (data.status) {
      user.status = data.status;
      user.isVerified = data.status === UserStatus.Verified;
    }

    if (data.accountStatus) {
      user.accountStatus = data.accountStatus;
    }

    return await this.userRepository.save(user);
  }

  async getProfile(id: string): Promise<any> {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: ['gameStats', 'gameProgress'],
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    const { password, ...userWithoutPassword } = user;

    return userWithoutPassword;
  }

  async getUsers(filters: {
    role?: UserRole;
    status?: UserStatus;
    accountStatus?: UserAccountStatus;
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<{ data: any[]; meta: any }> {
    const {
      role,
      status,
      accountStatus,
      page = 1,
      limit = 10,
      search,
    } = filters;

    const skip = (page - 1) * limit;

    const query = this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.gameStats', 'gameStats')
      .skip(skip)
      .take(limit);

    if (role) {
      query.andWhere('user.role = :role', { role });
    }

    if (status) {
      query.andWhere('user.status = :status', { status });
    }

    if (accountStatus) {
      query.andWhere('user.accountStatus = :accountStatus', { accountStatus });
    }

    if (search) {
      query.andWhere(
        '(user.fullName LIKE :search OR user.email LIKE :search OR user.phone LIKE :search)',
        { search: `%${search}%` }
      );
    }

    const [users, total] = await query.getManyAndCount();

    const sanitizedUsers = users.map(user => {
      const { password, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });

    return {
      data: sanitizedUsers,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getUserById(id: string): Promise<any> {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: ['gameStats', 'gameProgress'],
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    const { password, ...userWithoutPassword } = user;

    return userWithoutPassword;
  }

  async deleteUser(id: string): Promise<void> {
    return await AppDataSource.transaction(async (transactionalEntityManager) => {
      const user = await transactionalEntityManager.findOne(User, {
        where: { id },
        relations: ['gameStats', 'gameProgress', 'twoFactorCodes'],
      });

      if (!user) {
        throw new NotFoundError('User not found');
      }

      // Delete game stats
      if (user.gameStats) {
        await transactionalEntityManager.remove(UserGameStats, user.gameStats);
      }

      // Delete game progress
      if (user.gameProgress && user.gameProgress.length > 0) {
        await transactionalEntityManager.remove(UserGameProgress, user.gameProgress);
      }

      // Delete two factor codes
      if (user.twoFactorCodes && user.twoFactorCodes.length > 0) {
        await transactionalEntityManager.remove(TwoFactorAuthentication, user.twoFactorCodes);
      }

      await transactionalEntityManager.remove(User, user);
    });
  }

  async verifyUser(id: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    user.status = UserStatus.Verified;
    user.isVerified = true;

    return await this.userRepository.save(user);
  }

  async updateAccountStatus(id: string, status: UserAccountStatus): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id } });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    user.accountStatus = status;
    return await this.userRepository.save(user);
  }

  async initiatePasswordReset(email: string): Promise<void> {
    const user = await this.userRepository.findOne({ where: { email } });

    if (!user) {
      // Don't reveal whether the email exists for security reasons
      return;
    }

    // Delete any existing reset tokens for this user
    await this.passwordResetTokenRepository.delete({ user: { id: user.id } });

    // Create a new reset token
    const token = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + 3600000); // 1 hour from now

    const resetToken = this.passwordResetTokenRepository.create({
      token: hashedToken,
      expiresAt,
      user,
    });

    await this.passwordResetTokenRepository.save(resetToken);

    // Send email with the token
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${token}&userId=${user.id}`;
    await sendEmail({
      to: user.email,
      subject: 'Password Reset Request',
      html: `
      <p>You requested a password reset. Please click the link below to reset your password:</p>
      <a href="${resetUrl}">${resetUrl}</a>
      <p>This link will expire in 1 hour.</p>
      <p>If you didn't request this, please ignore this email.</p>
    `,
    });
  }

  async resetPassword(userId: string, token: string, newPassword: string): Promise<void> {
    // Hash the token to compare with stored hash
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const resetToken = await this.passwordResetTokenRepository.findOne({
      where: { token: hashedToken, user: { id: userId } },
      relations: ['user'],
    });

    if (!resetToken) {
      throw new BadRequestError('Invalid or expired password reset token');
    }

    if (resetToken.expiresAt < new Date()) {
      await this.passwordResetTokenRepository.remove(resetToken);
      throw new BadRequestError('Password reset token has expired');
    }

    // Update user's password
    const user = resetToken.user;
    user.password = await bcrypt.hash(newPassword, 10);
    await this.userRepository.save(user);

    // Delete the used token
    await this.passwordResetTokenRepository.remove(resetToken);
  }

  async sendVerificationEmail(userId: string): Promise<void> {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    if (user.isVerified) {
      throw new BadRequestError('Email is already verified');
    }

    // Delete any existing verification tokens for this user
    await this.emailVerificationTokenRepository.delete({ user: { id: user.id } });

    // Create a new verification token
    const token = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + 86400000); // 24 hours from now

    const verificationToken = this.emailVerificationTokenRepository.create({
      token: hashedToken,
      expiresAt,
      user,
    });

    await this.emailVerificationTokenRepository.save(verificationToken);

    // Send email with the token
    const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${token}&userId=${user.id}`;
    await sendEmail({
      to: user.email,
      subject: 'Verify Your Email',
      html: `
        <p>Please click the link below to verify your email address:</p>
        <a href="${verificationUrl}">${verificationUrl}</a>
        <p>This link will expire in 24 hours.</p>
      `,
    });
  }

  async verifyEmail(userId: string, token: string): Promise<User> {
    // Hash the token to compare with stored hash
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const verificationToken = await this.emailVerificationTokenRepository.findOne({
      where: { token: hashedToken, user: { id: userId } },
      relations: ['user'],
    });

    if (!verificationToken) {
      throw new BadRequestError('Invalid or expired verification token');
    }

    if (verificationToken.expiresAt < new Date()) {
      await this.emailVerificationTokenRepository.remove(verificationToken);
      throw new BadRequestError('Verification token has expired');
    }

    // Mark user as verified
    const user = verificationToken.user;
    user.isVerified = true;
    user.status = UserStatus.Verified;

    // Delete the used token
    await this.emailVerificationTokenRepository.remove(verificationToken);

    return await this.userRepository.save(user);
  }

  async checkPasswordResetToken(userId: string, token: string): Promise<boolean> {
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const resetToken = await this.passwordResetTokenRepository.findOne({
      where: { token: hashedToken, user: { id: userId } },
    });

    if (!resetToken) {
      return false;
    }

    if (resetToken.expiresAt < new Date()) {
      await this.passwordResetTokenRepository.remove(resetToken);
      return false;
    }

    return true;
  }

  // New methods for game-related functionality
  async updateGameStats(userId: string, statsData: Partial<UserGameStats>): Promise<UserGameStats> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['gameStats'],
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    if (!user.gameStats) {
      // Create new game stats if they don't exist
      const gameStats = this.userGameStatsRepository.create({
        user,
        ...statsData
      });
      return await this.userGameStatsRepository.save(gameStats);
    }

    // Update existing game stats
    Object.assign(user.gameStats, statsData);
    return await this.userGameStatsRepository.save(user.gameStats);
  }

  async getUserGameProgress(userId: string): Promise<UserGameProgress[]> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['gameProgress'],
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return user.gameProgress || [];
  }

  async updateGameProgress(userId: string, progressData: Partial<UserGameProgress>): Promise<UserGameProgress> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    const gameProgress = this.userGameProgressRepository.create({
      user,
      ...progressData
    });

    return await this.userGameProgressRepository.save(gameProgress);
  }
}

export default new UserService();

function sendEmail(arg0: { to: string; subject: string; html: string; }) {
  throw new Error('Function not implemented.');
}
