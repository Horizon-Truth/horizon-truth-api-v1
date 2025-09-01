// src/repositories/passwordResetToken.repository.ts
import { Repository } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { PasswordResetToken } from '../entities/password_reset_token.entity';

class PasswordResetTokenRepository {
  private repository: Repository<PasswordResetToken>;

  constructor() {
    this.repository = AppDataSource.getRepository(PasswordResetToken);
  }

  async create(token: string, expiresAt: Date, userId: string): Promise<PasswordResetToken> {
    const resetToken = this.repository.create({
      token,
      expiresAt,
      user: { id: userId }
    });
    return await this.repository.save(resetToken);
  }

  async findByToken(token: string): Promise<PasswordResetToken | null> {
    return await this.repository.findOne({
      where: { token },
      relations: ['user']
    });
  }

  async findByUserId(userId: string): Promise<PasswordResetToken | null> {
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

export default new PasswordResetTokenRepository();