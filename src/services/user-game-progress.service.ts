import { Repository } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { UserGameProgress } from '../entities/user_game_progress.entity';
import { User } from '../entities/user.entity';
import { GameScenario } from '../entities/game_scenario.entity';
import { Category } from '../entities/category.entity';
import {
  NotFoundError,
  BadRequestError,
} from '../config/errors';

class UserGameProgressService {
  private userGameProgressRepository: Repository<UserGameProgress>;
  private userRepository: Repository<User>;
  private gameScenarioRepository: Repository<GameScenario>;
  private categoryRepository: Repository<Category>;

  constructor() {
    this.userGameProgressRepository = AppDataSource.getRepository(UserGameProgress);
    this.userRepository = AppDataSource.getRepository(User);
    this.gameScenarioRepository = AppDataSource.getRepository(GameScenario);
    this.categoryRepository = AppDataSource.getRepository(Category);
  }

  async createProgress(data: {
    userId: string;
    scenarioId: string;
    categoryId: string;
    score: number;
    currentState?: any;
  }): Promise<UserGameProgress> {
    // Verify user exists
    const user = await this.userRepository.findOne({ where: { id: data.userId } });
    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Verify scenario exists
    const scenario = await this.gameScenarioRepository.findOne({ where: { id: data.scenarioId } });
    if (!scenario) {
      throw new NotFoundError('Scenario not found');
    }

    // Verify category exists
    const category = await this.categoryRepository.findOne({ where: { id: data.categoryId } });
    if (!category) {
      throw new NotFoundError('Category not found');
    }

    const progress = this.userGameProgressRepository.create({
      ...data,
      user,
      scenario,
      category,
      lastPlayed: new Date()
    });

    return await this.userGameProgressRepository.save(progress);
  }

  async getProgressById(id: string): Promise<UserGameProgress> {
    const progress = await this.userGameProgressRepository.findOne({
      where: { id },
      relations: ['user', 'scenario', 'category']
    });

    if (!progress) {
      throw new NotFoundError('Progress record not found');
    }

    return progress;
  }

  async getUserProgress(userId: string, filters: {
    categoryId?: number;
    page?: number;
    limit?: number;
  }): Promise<{ data: UserGameProgress[]; meta: any }> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundError('User not found');
    }

    const { categoryId, page = 1, limit = 10 } = filters;
    const skip = (page - 1) * limit;

    const query = this.userGameProgressRepository
      .createQueryBuilder('progress')
      .leftJoinAndSelect('progress.scenario', 'scenario')
      .leftJoinAndSelect('progress.category', 'category')
      .where('progress.userId = :userId', { userId })
      .orderBy('progress.lastPlayed', 'DESC')
      .skip(skip)
      .take(limit);

    if (categoryId) {
      query.andWhere('progress.categoryId = :categoryId', { categoryId });
    }

    const [progressRecords, total] = await query.getManyAndCount();

    return {
      data: progressRecords,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async updateProgress(id: string, data: any): Promise<UserGameProgress> {
    const progress = await this.userGameProgressRepository.findOne({ where: { id } });

    if (!progress) {
      throw new NotFoundError('Progress record not found');
    }

    if (data.scenarioId) {
      const scenario = await this.gameScenarioRepository.findOne({ where: { id: data.scenarioId } });
      if (!scenario) {
        throw new NotFoundError('Scenario not found');
      }
      progress.scenario = scenario;
    }

    if (data.categoryId) {
      const category = await this.categoryRepository.findOne({ where: { id: data.categoryId } });
      if (!category) {
        throw new NotFoundError('Category not found');
      }
      progress.category = category;
    }

    Object.assign(progress, data);
    progress.lastPlayed = new Date();

    return await this.userGameProgressRepository.save(progress);
  }

  async deleteProgress(id: string): Promise<void> {
    const progress = await this.userGameProgressRepository.findOne({ where: { id } });

    if (!progress) {
      throw new NotFoundError('Progress record not found');
    }

    await this.userGameProgressRepository.remove(progress);
  }

  async getAllCategories(): Promise<Category[]> {
    return await this.categoryRepository.find({ relations: ['scenarios'] });
  } 

  async getUserProgressSummary(userId: string): Promise<any> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundError('User not found');
    }

    const progress = await this.userGameProgressRepository
      .createQueryBuilder('progress')
      .select('COUNT(progress.id)', 'totalScenarios')
      .addSelect('SUM(progress.score)', 'totalScore')
      .addSelect('AVG(progress.score)', 'averageScore')
      .addSelect('MAX(progress.score)', 'highScore')
      .where('progress.userId = :userId', { userId })
      .getRawOne();

    const categoryStats = await this.userGameProgressRepository
      .createQueryBuilder('progress')
      .select('category.keyword', 'category')
      .addSelect('COUNT(progress.id)', 'count')
      .addSelect('SUM(progress.score)', 'totalScore')
      .leftJoin('progress.category', 'category')
      .where('progress.userId = :userId', { userId })
      .groupBy('category.keyword')
      .getRawMany();

    return {
      totalScenarios: parseInt(progress.totalScenarios) || 0,
      totalScore: parseInt(progress.totalScore) || 0,
      averageScore: parseFloat(progress.averageScore) || 0,
      highScore: parseInt(progress.highScore) || 0,
      categoryStats: categoryStats.reduce((acc, stat) => {
        acc[stat.category] = {
          count: parseInt(stat.count),
          totalScore: parseInt(stat.totalScore)
        };
        return acc;
      }, {})
    };
  }
}

export default new UserGameProgressService();