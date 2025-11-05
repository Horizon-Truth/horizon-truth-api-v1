import { Entity, Column } from "typeorm";
import { Base } from "./base/base";

export enum FeedbackStatus {
  NEW = 'new',
  REVIEWED = 'reviewed',
  ACKNOWLEDGED = 'acknowledged',
  RESOLVED = 'resolved',
  CLOSED = 'closed'
}

export enum FeedbackPriority {
  LOW = 1,
  MEDIUM = 2,
  HIGH = 3,
  URGENT = 4,
  CRITICAL = 5
}

@Entity()
export class Feedback extends Base {
  @Column()
  systemName!: string;

  @Column()
  city!: string;

  @Column()
  phone!: string;

  @Column({ type: 'int' })
  rating!: number; // 1-5

  @Column('text')
  comment!: string;

  @Column({
    type: "enum",
    enum: FeedbackStatus,
    default: FeedbackStatus.NEW
  })
  status!: FeedbackStatus;

  @Column({
    type: "enum",
    enum: FeedbackPriority,
    default: FeedbackPriority.MEDIUM
  })
  priority!: FeedbackPriority;

  @Column({ nullable: true })
  assignedTo?: string;

  @Column({ type: 'json', nullable: true })
  tags?: string[];

  @Column({ type: 'json', nullable: true })
  notes?: Array<{
    content: string;
    createdAt: Date;
    createdBy: string;
  }>;

  @Column({ type: 'timestamp', default: () => "CURRENT_TIMESTAMP" })
  lastActivityAt!: Date;

  @Column({ default: false })
  isArchived!: boolean;

  @Column({ nullable: true })
  userAgent?: string;

  @Column({ nullable: true })
  ipAddress?: string;
}