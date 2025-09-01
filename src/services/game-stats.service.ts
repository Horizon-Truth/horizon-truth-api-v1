import { Repository } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { UserGameStats } from '../entities/user_game_stats.entity';
import { UserGameProgress } from '../entities/user_game_progress.entity';
import { Category } from '../entities/category.entity';
import { User } from '../entities/user.entity';
import {
    NotFoundError,
    BadRequestError,
} from '../config/errors';
import { TemporaryStorageService } from './temporary-storage.service';

class GameStatsService {
    private userGameStatsRepository: Repository<UserGameStats>;
    private userGameProgressRepository: Repository<UserGameProgress>;
    private categoryRepository: Repository<Category>;
    private userRepository: Repository<User>;

    constructor() {
        this.userGameStatsRepository = AppDataSource.getRepository(UserGameStats);
        this.userGameProgressRepository = AppDataSource.getRepository(UserGameProgress);
        this.categoryRepository = AppDataSource.getRepository(Category);
        this.userRepository = AppDataSource.getRepository(User);
    }

    // game-stats.service.ts
    async updateQuestionResult(
        userId: string,
        categoryId: string,
        score: number,
        isCorrect: boolean,
        isGuest: boolean = false,
        request?: any // Pass Fastify request object
    ): Promise<void> {
        if (isGuest && request) {
            // For guests, store progress in temporary storage
            await request.server.temporaryStorage.updateGuestProgress(userId, {
                categoryId,
                score,
                isCorrect
            });
            return;
        }

        // Original logic for registered users
        const category = await this.categoryRepository.findOne({ where: { id: categoryId } });
        if (!category) {
            throw new NotFoundError('Category not found');
        }

        // Get or create user stats
        let userStats = await this.userGameStatsRepository.findOne({ where: { userId } });
        if (!userStats) {
            const user = await this.userRepository.findOne({ where: { id: userId } });
            if (!user) {
                throw new NotFoundError('User not found');
            }

            userStats = this.userGameStatsRepository.create({
                user,
                categoryStats: {}
            });
        }

        // Update stats (existing logic)
        userStats.totalQuestionsAnswered += 1;
        userStats.totalScore += score;

        if (isCorrect) {
            userStats.correctAnswers += 1;
        } else {
            userStats.incorrectAnswers += 1;
        }

        userStats.overallAccuracy = userStats.correctAnswers / userStats.totalQuestionsAnswered;
        userStats.updateCategoryStats(category.keyword, score, isCorrect);

        await this.userGameStatsRepository.save(userStats);
    }

    async completeScenario(
        userId: string,
        categoryId: string,
        scenarioId: string
    ): Promise<void> {
        // Get category keyword
        const category = await this.categoryRepository.findOne({ where: { id: categoryId } });
        if (!category) {
            throw new NotFoundError('Category not found');
        }

        // Get user stats
        let userStats = await this.userGameStatsRepository.findOne({ where: { id: userId } });
        if (!userStats) {
            const user = await this.userRepository.findOne({ where: { id: userId } });
            if (!user) {
                throw new NotFoundError('User not found');
            }

            userStats = this.userGameStatsRepository.create({
                user,
                categoryStats: {}
            });
        }

        // Update scenario completion
        userStats.completeScenarioInCategory(category.keyword);

        await this.userGameStatsRepository.save(userStats);
    }



    async getUserStatsWithCategories(userId: string): Promise<any> {
        const userStats = await this.userGameStatsRepository.findOne({ where: { userId } });
        const categories = await this.categoryRepository.find({ where: { isActive: true } });


        type CategoryStats = {
            [key: string]: {
                completed: number;
                score: number;
                accuracy: number;
                questionsAnswered: number;
                correctAnswers: number;
                label?: string;
                icon?: string;
            };
        };

        if (!userStats) {

            const emptyStats = {
                totalScore: 0,
                totalScenariosCompleted: 0,
                totalQuestionsAnswered: 0,
                correctAnswers: 0,
                incorrectAnswers: 0,
                overallAccuracy: 0,
                currentStreak: 0,
                longestStreak: 0,
                categoryStats: {} as CategoryStats
            };


            categories.forEach(category => {
                emptyStats.categoryStats[category.keyword] = {
                    completed: 0,
                    score: 0,
                    accuracy: 0,
                    questionsAnswered: 0,
                    correctAnswers: 0,
                    label: category.label,
                    icon: category.icon
                };
            });

            return emptyStats;
        }

        const populatedCategoryStats: CategoryStats = {};

        categories.forEach(category => {
            if (userStats.categoryStats && userStats.categoryStats[category.keyword]) {
                populatedCategoryStats[category.keyword] = {
                    ...userStats.categoryStats[category.keyword],
                    label: category.label,
                    icon: category.icon
                };
            } else {
                populatedCategoryStats[category.keyword] = {
                    completed: 0,
                    score: 0,
                    accuracy: 0,
                    questionsAnswered: 0,
                    correctAnswers: 0,
                    label: category.label,
                    icon: category.icon
                };
            }
        });

        return {
            ...userStats,
            categoryStats: populatedCategoryStats
        };
    }

    // Get leaderboard by category
    async getCategoryLeaderboard(categoryKeyword: string, limit: number = 10): Promise<any[]> {
        // Verify category exists
        const category = await this.categoryRepository.findOne({
            where: { keyword: categoryKeyword, isActive: true }
        });

        if (!category) {
            throw new NotFoundError('Category not found');
        }

        const userStats = await this.userGameStatsRepository.find({
            relations: ['user']
        });

        return userStats
            .filter(stats => stats.categoryStats && stats.categoryStats[categoryKeyword] && stats.categoryStats[categoryKeyword].completed > 0)
            .map(stats => ({
                userId: stats.userId,
                userName: stats.user.fullName,
                userProfile: stats.user.profilePicture,
                score: stats.categoryStats[categoryKeyword].score,
                accuracy: stats.categoryStats[categoryKeyword].accuracy,
                completed: stats.categoryStats[categoryKeyword].completed
            }))
            .sort((a, b) => b.score - a.score || b.accuracy - a.accuracy)
            .slice(0, limit);
    }


    async getUserGameProgress(userId: string): Promise<UserGameProgress[]> {
        const user = await this.userRepository.findOne({
            where: { id: userId },
            relations: ['gameProgress', 'gameProgress.scenario', 'gameProgress.category']
        });

        if (!user) {
            throw new NotFoundError('User not found');
        }

        return user.gameProgress || [];
    }

    // Update game progress
    async updateGameProgress(userId: string, progressData: Partial<UserGameProgress>): Promise<UserGameProgress> {
        const user = await this.userRepository.findOne({ where: { id: userId } });

        if (!user) {
            throw new NotFoundError('User not found');
        }

        const gameProgress = this.userGameProgressRepository.create({
            user,
            ...progressData
        });

        return await this.userGameProgressRepository.save(gameProgress);
    }

    // Get overall leaderboard
    async getOverallLeaderboard(limit: number = 10): Promise<any[]> {
        const userStats = await this.userGameStatsRepository.find({
            relations: ['user'],
            order: { totalScore: 'DESC' }
        });

        return userStats
            .filter(stats => stats.totalScore > 0)
            .map(stats => ({
                userId: stats.userId,
                userName: stats.user.fullName,
                userProfile: stats.user.profilePicture,
                totalScore: stats.totalScore,
                overallAccuracy: stats.overallAccuracy,
                scenariosCompleted: stats.totalScenariosCompleted
            }))
            .slice(0, limit);
    }
}

export default new GameStatsService();