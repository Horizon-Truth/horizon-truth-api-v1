import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";
import { User } from "./user.entity";


@Entity()
export class TwoFactorAuthentication {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @ManyToOne(() => User, (user) => user.twoFactorCodes, { onDelete: "CASCADE" })
  user!: User;

  @Column()
  code!: string;

  @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
  expiresAt!: Date;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
