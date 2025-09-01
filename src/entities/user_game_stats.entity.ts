import { Entity, Column, OneToOne, JoinColumn, BeforeUpdate, BeforeInsert } from "typeorm";
import { Base } from "./base/base";
import { User } from "./user.entity";

@Entity()
export class UserGameStats extends Base {
    @OneToOne(() => User, user => user.gameStats)
    @JoinColumn({ name: 'userId' })
    user!: User;

    @Column()
    userId!: string;

    @Column({ default: 0 })
    totalScore!: number;

    @Column({ default: 0 })
    totalScenariosCompleted!: number;

    @Column({ default: 0 })
    totalQuestionsAnswered!: number;

    @Column({ default: 0 })
    correctAnswers!: number;

    @Column({ default: 0 })
    incorrectAnswers!: number;

    @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
    overallAccuracy!: number;

    // Dynamic category stats - stored as JSON with category keywords as keys
    @Column({ type: 'simple-json', default: {} })
    categoryStats!: Record<string, {
        completed: number;
        score: number;
        accuracy: number;
        questionsAnswered: number;
        correctAnswers: number;
    }>;

    @Column({ type: 'simple-json', nullable: true })
    difficultyStats?: {
        easy: {
            completed: number;
            score: number;
            accuracy: number;
        };
        medium: {
            completed: number;
            score: number;
            accuracy: number;
        };
        hard: {
            completed: number;
            score: number;
            accuracy: number;
        };
    };

    @Column({ default: 0 })
    currentStreak!: number;

    @Column({ default: 0 })
    longestStreak!: number;

    @Column({ type: 'date', nullable: true })
    lastPlayed?: Date;

    @Column({ type: 'simple-json', nullable: true })
    achievements?: Array<{
        id: string;
        name: string;
        description: string;
        unlockedAt: Date;
        icon: string;
    }>;

    updateCategoryStats(categoryKeyword: string, score: number, isCorrect: boolean): void {
        if (!this.categoryStats[categoryKeyword]) {
            this.categoryStats[categoryKeyword] = {
                completed: 0,
                score: 0,
                accuracy: 0,
                questionsAnswered: 0,
                correctAnswers: 0
            };
        }

        const category = this.categoryStats[categoryKeyword];
        category.questionsAnswered += 1;
        category.score += score;

        if (isCorrect) {
            category.correctAnswers += 1;
        }

        category.accuracy = category.correctAnswers / category.questionsAnswered;
    }

    completeScenarioInCategory(categoryKeyword: string): void {
        if (!this.categoryStats[categoryKeyword]) {
            this.categoryStats[categoryKeyword] = {
                completed: 0,
                score: 0,
                accuracy: 0,
                questionsAnswered: 0,
                correctAnswers: 0
            };
        }

        this.categoryStats[categoryKeyword].completed += 1;
        this.totalScenariosCompleted += 1;
    }

    @BeforeInsert()
    @BeforeUpdate()
    updateOverallAccuracy(): void {
        if (this.totalQuestionsAnswered > 0) {
            this.overallAccuracy = this.correctAnswers / this.totalQuestionsAnswered;
        } else {
            this.overallAccuracy = 0;
        }
    }
}