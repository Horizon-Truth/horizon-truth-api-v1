// src/repositories/emailVerificationToken.repository.ts
import { Repository } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { EmailVerificationToken } from '../entities/email_verification_token.entity';

class EmailVerificationTokenRepository {
  private repository: Repository<EmailVerificationToken>;

  constructor() {
    this.repository = AppDataSource.getRepository(EmailVerificationToken);
  }

  async create(token: string, expiresAt: Date, userId: string): Promise<EmailVerificationToken> {
    const verificationToken = this.repository.create({
      token,
      expiresAt,
      user: { id: userId }
    });
    return await this.repository.save(verificationToken);
  }

  async findByToken(token: string): Promise<EmailVerificationToken | null> {
    return await this.repository.findOne({
      where: { token },
      relations: ['user']
    });
  }

  async findByUserId(userId: string): Promise<EmailVerificationToken | null> {
    return await this.repository.findOne({
      where: { user: { id: userId } },
      relations: ['user']
    });
  }

  async deleteByUserId(userId: string): Promise<void> {
    await this.repository.delete({ user: { id: userId } });
  }

  async delete(token: string): Promise<void> {
    await this.repository.delete({ token });
  }
}

export default new EmailVerificationTokenRepository();