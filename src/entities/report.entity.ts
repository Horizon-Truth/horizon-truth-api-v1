import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';
import { Category } from './category.entity';

export enum ReportStatus {
  PENDING = 'pending',
  UNDER_REVIEW = 'under_review',
  RESOLVED = 'resolved',
  REJECTED = 'rejected',
  AI_ANALYZING = 'ai_analyzing', // New status
  AI_REVIEWED = 'ai_reviewed',   // New status
}

export enum AISeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

export enum ReportCategory {
  FALSE_INFORMATION = 'false_information',
  MISLEADING_CONTENT = 'misleading_content',
  MANIPULATED_MEDIA = 'manipulated_media',
  HARMFUL_ADVICE = 'harmful_advice',
  OTHER = 'other',
}

@Entity('reports')
export class Report {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  url?: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({ type: 'text', nullable: true })
  evidence?: string;

  @Column({
    type: 'enum',
    enum: ReportCategory,
    array: true,
    default: [ReportCategory.OTHER],
  })
  categories!: ReportCategory[];

  @ManyToOne(() => Category, category => category.scenarios)
  @JoinColumn({ name: 'categoryId' })
  category!: Category;

  @Column()
  categoryId!: string;

  @Column({ type: 'text', array: true, nullable: true })
  screenshotPaths?: string[];

  @Column({
    type: 'enum',
    enum: ReportStatus,
    default: ReportStatus.PENDING,
  })
  status?: ReportStatus;

  @Column({ type: 'boolean', default: false })
  aiAnalysisEnabled!: boolean;

  @Column({ type: 'timestamp', nullable: true })
  aiAnalyzedAt?: Date;

  @Column({ type: 'jsonb', nullable: true })
  aiAnalysis?: {
    severity: AISeverity;
    confidence: number; // 0-100
    categories: string[];
    summary: string;
    riskFactors: string[];
    recommendations: string[];
    processedAt: Date;
  };

  @Column({ type: 'text', nullable: true })
  aiAnalysisRaw?: string; // Raw Gemini response

  @Column({ type: 'text', nullable: true })
  reviewerNotes?: string;

  @Column({ type: 'uuid', nullable: true })
  reviewedById?: string;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'reviewedById' })
  reviewedBy?: User;

  @Column({ type: 'timestamp', nullable: true })
  reviewedAt?: Date;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}