import { Repository } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { GameScenario } from '../entities/game_scenario.entity';
import { Category } from '../entities/category.entity';
import {
  NotFoundError,
  BadRequestError,
} from '../config/errors';

class GameScenarioService {
  private gameScenarioRepository: Repository<GameScenario>;
  private categoryRepository: Repository<Category>;

  constructor() {
    this.gameScenarioRepository = AppDataSource.getRepository(GameScenario);
    this.categoryRepository = AppDataSource.getRepository(Category);
  }

  async createScenario(data: {
    title: string;
    icon: string;
    post: any;
    choices: any[];
    tip: string;
    feedback: any;
    difficultyLevel: number;
    categoryId: string;
  }): Promise<GameScenario> {
    // Verify category exists
    const category = await this.categoryRepository.findOne({ 
      where: { id: data.categoryId } 
    });
    
    if (!category) {
      throw new NotFoundError('Category not found');
    }

    const scenario = this.gameScenarioRepository.create({
      ...data,
      category
    });

    return await this.gameScenarioRepository.save(scenario);
  }

  async getScenarioById(id: string): Promise<GameScenario> {
    const scenario = await this.gameScenarioRepository.findOne({
      where: { id },
      relations: ['category']
    });

    if (!scenario) {
      throw new NotFoundError('Scenario not found');
    }

    return scenario;
  }

  async getScenarios(filters: {
    categoryId?: string;
    keyword?: string;
    difficultyLevel?: number;
    isActive?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{ data: GameScenario[]; meta: any }> {
    const {
      categoryId,
      keyword,
      difficultyLevel,
      isActive = true,
      page = 1,
      limit = 10,
    } = filters;

    const skip = (page - 1) * limit;

    const query = this.gameScenarioRepository
      .createQueryBuilder('scenario')
      .leftJoinAndSelect('scenario.category', 'category')
      .where('scenario.isActive = :isActive', { isActive })
      .skip(skip)
      .take(limit);

    if (categoryId) {
      query.andWhere('scenario.categoryId = :categoryId', { categoryId });
    }

    console.log("keyword:", keyword);
    if (keyword) {
      query.andWhere('category.keyword ILIKE :keyword', { keyword: `%${keyword}%` });
    }

    if (difficultyLevel) {
      query.andWhere('scenario.difficultyLevel = :difficultyLevel', { difficultyLevel });
    }

    const [scenarios, total] = await query.getManyAndCount();

    return {
      data: scenarios,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async updateScenario(id: string, data: Partial<GameScenario>): Promise<GameScenario> {
    const scenario = await this.gameScenarioRepository.findOne({ where: { id } });

    if (!scenario) {
      throw new NotFoundError('Scenario not found');
    }

    if (data.categoryId) {
      const category = await this.categoryRepository.findOne({ 
        where: { id: data.categoryId } 
      });
      
      if (!category) {
        throw new NotFoundError('Category not found');
      }
      
      scenario.category = category;
      delete data.categoryId;
    }

    Object.assign(scenario, data);
    return await this.gameScenarioRepository.save(scenario);
  }

  async deleteScenario(id: string): Promise<void> {
    const scenario = await this.gameScenarioRepository.findOne({ where: { id } });

    if (!scenario) {
      throw new NotFoundError('Scenario not found');
    }

    await this.gameScenarioRepository.remove(scenario);
  }

  async getScenariosByCategory(categoryId: string): Promise<GameScenario[]> {
    const category = await this.categoryRepository.findOne({ 
      where: { id: categoryId },
      relations: ['scenarios']
    });

    if (!category) {
      throw new NotFoundError('Category not found');
    }

    return category.scenarios.filter(scenario => scenario.isActive);
  }
}

export default new GameScenarioService();