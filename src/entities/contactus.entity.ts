import { Entity, Column } from "typeorm";
import { Base } from "./base/base";

export enum ContactSubject {
  GENERAL = 'general',
  SUPPORT = 'support',
  PARTNERSHIP = 'partnership',
  MEDIA = 'media',
  EDUCATION = 'education',
  REPORT = 'report',
  OTHER = 'other'
}

export enum ContactStatus {
  NEW = 'new',
  IN_PROGRESS = 'in_progress',
  RESOLVED = 'resolved',
  CLOSED = 'closed'
}

@Entity()
export class Contact extends Base {
  @Column()
  firstName!: string;

  @Column()
  lastName!: string;

  @Column()
  email!: string;

  @Column({ nullable: true })
  phone?: string;

  @Column({
    type: "enum",
    enum: ContactSubject,
    default: ContactSubject.GENERAL
  })
  subject!: ContactSubject;

  @Column('text')
  message!: string;

  @Column({ default: false })
  consent!: boolean;

  @Column({
    type: "enum",
    enum: ContactStatus,
    default: ContactStatus.NEW
  })
  status!: ContactStatus;

  @Column({ nullable: true })
  assignedTo?: string;

  @Column({ nullable: true })
  priority?: number; // 1-5, with 5 being highest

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
}