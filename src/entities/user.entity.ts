import {
  Entity,
  Column,
  OneToMany,
  OneToOne,
} from "typeorm";
import { Base } from "./base/base";
import { TwoFactorAuthentication } from "./two_factor.entity";
import { Notification } from "./notification.entity";
import { PushSubscription } from "./pushSubscription.entity";
import { UserGameProgress } from "./user_game_progress.entity";
import { UserGameStats } from "./user_game_stats.entity";


export enum UserStatus {
  Pending = "pending",
  Rejected = "rejected",
  Verified = "verified",
}

export enum UserAccountStatus {
  Active = "active",
  Suspended = "suspended",
  Banned = "banned",
  Deactivated = "deactivated",
}

export enum UserRole {
  EXPERT = 'expert',
  USER = 'user',
  ADMIN = 'admin',
  SUPERADMIN = 'superadmin'
}

@Entity()
export class User extends Base {
  @Column({default: 'Anonymous'})
  fullName?: string;

  @Column({ unique: true })
  email!: string;

  @Column({ unique: true, nullable: true })
  phone?: string;

  @Column({ nullable: true })
  password?: string;

  @Column({ nullable: true })
  deviceToken?: string;

  @Column({
    type: "enum",
    enum: UserAccountStatus,
    default: UserAccountStatus.Active,
  })
  accountStatus!: UserAccountStatus;

  @Column({
    type: "enum",
    enum: UserStatus,
    default: UserStatus.Pending,
  })
  status!: UserStatus;

  @Column({ default: false })
  isVerified!: boolean;

  @Column({ nullable: true })
  profilePicture?: string;

  @Column({ nullable: true })
  addressLine1?: string;

  @Column({ nullable: true })
  addressLine2?: string;

  @Column({ nullable: true })
  city?: string;

  @Column({ nullable: true })
  state?: string;

  @Column({ nullable: true })
  postalCode?: string;

  @Column({ nullable: true })
  country?: string;

  @Column({ nullable: true })
  lastLoginAt?: Date;

  @Column({ nullable: true })
  emailVerificationToken?: string;

  @Column({ nullable: true })
  emailVerificationTokenExpiry?: Date;

  @Column({ default: false })
  emailVerified?: boolean;

  @Column({ default: false })
  isTwoFactorEnabled?: boolean;

  @Column({ nullable: true })
  twoFactorSecret?: string;

  @Column({ nullable: true })
  referralCode?: string;

  @Column({ nullable: true })
  referredBy?: number;

  @Column({ nullable: true })
  passwordResetToken?: string;

  @Column({ type: 'date', nullable: true })
  dateOfBirth?: Date;

  @Column({ nullable: true, type: "timestamp" })
  passwordResetTokenExpiry?: Date;

  @Column({
    type: "enum",
    enum: UserRole,
    default: UserRole.USER
  })
  role!: UserRole;
  
  @Column({
    type: 'simple-json',
    nullable: true,
    default: {
      appointmentReminders: true,
      newMessages: true,
      systemNotifications: true,
      emailNotifications: true,
      pushNotifications: true
    }
  })

  notificationPreferences!: {
    appointmentReminders: boolean;
    newMessages: boolean;
    systemNotifications: boolean;
    emailNotifications: boolean;
    pushNotifications: boolean;
  };

  @Column({ default: true })
  isActive!: boolean;

  @OneToMany(() => TwoFactorAuthentication, (tfa) => tfa.user)
  twoFactorCodes?: TwoFactorAuthentication[];

  @OneToMany(() => PushSubscription, subscription => subscription.user)
  pushSubscriptions!: PushSubscription[];

  @OneToMany(() => Notification, notification => notification.user)
  notifications!: Notification[];

  @OneToMany(() => UserGameProgress, progress => progress.user)
  gameProgress!: UserGameProgress[];

  @OneToOne(() => UserGameStats, stats => stats.user)
  gameStats!: UserGameStats;

  @Column({ type: 'simple-json', nullable: true })
  gamePreferences?: {
    soundEnabled: boolean;
    musicEnabled: boolean;
    difficulty: 'easy' | 'medium' | 'hard';
    notifications: boolean;
  };

  @Column({ default: false })
  isGuest!: boolean;

  @Column({ nullable: true })
  guestSessionId?: string;

  @Column({ type: 'timestamp', nullable: true })
  guestExpiresAt?: Date;
}