import { Entity, Column, ManyToOne, JoinColumn } from "typeorm";
import { Base } from "./base/base";
import { User } from "./user.entity";
import { GameScenario } from "./game_scenario.entity";
import { Category } from "./category.entity";

@Entity()
export class UserGameProgress extends Base {
  @ManyToOne(() => User, user => user.gameProgress)
  @JoinColumn({ name: 'userId' })
  user!: User;

  @Column()
  userId!: string;

  @ManyToOne(() => GameScenario, scenario => scenario.userProgress)
  @JoinColumn({ name: 'scenarioId' })
  scenario!: GameScenario;

  @Column()
  scenarioId!: string;

  @ManyToOne(() => Category, category => category.scenarios)
  @JoinColumn({ name: 'categoryId' })
  category!: Category;

  @Column()
  categoryId!: string;

  @Column({ default: 0 })
  score!: number;

  @Column({ default: 0 })
  completedScenarios!: number;

  @Column({ default: 0 })
  questionsAnswered!: number;

  @Column({ type: 'simple-json', nullable: true })
  currentState?: {
    scenarioType: string;
    questionIndex: number;
    selectedScenario: {
      id: number;
      type: string;
    };
  };

  @Column({ type: 'simple-json', nullable: true })
  scenarioHistory?: Array<{
    scenarioId: number;
    scenarioType: string;
    score: number;
    accuracy: number;
    completedAt: Date;
    timeSpent: number; // in seconds
    questions: Array<{
      questionId: number;
      isCorrect: boolean;
      timestamp: Date;
      selectedChoiceId: number;
    }>;
  }>;

  @Column({ type: 'timestamp', default: () => "CURRENT_TIMESTAMP" })
  lastPlayed!: Date;

  @Column({ default: 0 })
  totalPlayTime!: number; // in seconds

  @Column({ default: 0 })
  streakDays!: number;

  @Column({ type: 'date', nullable: true })
  lastPlayDate?: Date;
}