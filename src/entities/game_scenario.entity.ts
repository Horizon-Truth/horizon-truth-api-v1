import { Entity, Column, OneToMany, ManyToOne, JoinColumn } from "typeorm";
import { Base } from "./base/base";
import { UserGameProgress } from "./user_game_progress.entity";
import { Category } from "./category.entity";

@Entity()
export class GameScenario extends Base {
  @Column()
  title!: string;

  @Column()
  icon!: string;

  @Column({ type: 'simple-json' })
  post!: {
    title: string;
    source: string;
    time: string;
    content: string;
    likes: string;
    shares: string;
    comments: string;
  };

  @Column({ type: 'simple-json' })
  choices!: {
    id: number;
    icon: string;
    color: string;
    title: string;
    description: string;
    isCorrect: boolean;
  }[];

  @Column()
  tip!: string;

  @Column({ type: 'simple-json' })
  feedback!: {
    correct: string;
    incorrect: string;
  };

  @Column({ default: 1 })
  difficultyLevel!: number;

  @Column({ default: true })
  isActive!: boolean;

  @OneToMany(() => UserGameProgress, progress => progress.scenario)
  userProgress!: UserGameProgress[];

  @ManyToOne(() => Category, category => category.scenarios)
  @JoinColumn({ name: 'categoryId' })
  category!: Category;

  @Column()
  categoryId!: string;
}