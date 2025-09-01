import { Entity, Column, OneToMany } from "typeorm";
import { Base } from "./base/base";
import { GameScenario } from "./game_scenario.entity";


@Entity()
export class Category extends Base {
  @Column({ unique: true })
  keyword!: string;

  @Column()
  label!: string;

  @Column({ default: true })
  isActive!: boolean;

  @Column({ nullable: true })
  description?: string;

  @Column({ nullable: true })
  icon?: string;

  @Column({ default: 0 })
  displayOrder!: number;

  @OneToMany(() => GameScenario, scenario => scenario.category)
  scenarios!: GameScenario[];
}