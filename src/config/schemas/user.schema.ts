import { z } from "zod";
import { UserAccountStatus, UserRole, UserStatus } from "../../entities/user.entity";

export const CreateUserSchema = z.object({
  fullName: z.string(),
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().min(8),
  role: z.nativeEnum(UserRole),
  dateOfBirth: z.string().optional(),
  profilePicture: z.string().optional(),
  isTwoFactorEnabled: z.boolean().optional(),
  
  // Address fields
  addressLine1: z.string().optional(),
  addressLine2: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  postalCode: z.string().optional(),
  country: z.string().optional(),
  
  // Notification preferences
  notificationPreferences: z.object({
    appointmentReminders: z.boolean().optional(),
    newMessages: z.boolean().optional(),
    systemNotifications: z.boolean().optional(),
    emailNotifications: z.boolean().optional(),
    pushNotifications: z.boolean().optional(),
  }).optional(),
  
  // Game preferences
  gamePreferences: z.object({
    soundEnabled: z.boolean().optional(),
    musicEnabled: z.boolean().optional(),
    difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
    notifications: z.boolean().optional(),
  }).optional(),

  // Referral fields
  referralCode: z.string().optional(),
  referredBy: z.number().optional(),
});

export const UpdateUserSchema = z.object({
  fullName: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  password: z.string().min(8).optional(),
  profilePicture: z.string().optional(),
  dateOfBirth: z.string().optional(),
  status: z.nativeEnum(UserStatus).optional(),
  accountStatus: z.nativeEnum(UserAccountStatus).optional(),
  isTwoFactorEnabled: z.boolean().optional(),
  
  // Address fields
  addressLine1: z.string().optional(),
  addressLine2: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  postalCode: z.string().optional(),
  country: z.string().optional(),
  
  notificationPreferences: z.object({
    appointmentReminders: z.boolean().optional(),
    newMessages: z.boolean().optional(),
    systemNotifications: z.boolean().optional(),
    emailNotifications: z.boolean().optional(),
    pushNotifications: z.boolean().optional(),
  }).optional(),
  
  gamePreferences: z.object({
    soundEnabled: z.boolean().optional(),
    musicEnabled: z.boolean().optional(),
    difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
    notifications: z.boolean().optional(),
  }).optional(),

  referralCode: z.string().optional(),
});

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const UpdateGameStatsSchema = z.object({
  totalScore: z.number().optional(),
  totalScenariosCompleted: z.number().optional(),
  totalQuestionsAnswered: z.number().optional(),
  correctAnswers: z.number().optional(),
  incorrectAnswers: z.number().optional(),
  overallAccuracy: z.number().optional(),
  currentStreak: z.number().optional(),
  longestStreak: z.number().optional(),
  categoryStats: z.object({
    social: z.object({
      completed: z.number().optional(),
      score: z.number().optional(),
      accuracy: z.number().optional(),
    }).optional(),
    health: z.object({
      completed: z.number().optional(),
      score: z.number().optional(),
      accuracy: z.number().optional(),
    }).optional(),
  }).optional(),
  difficultyStats: z.object({
    easy: z.object({
      completed: z.number().optional(),
      score: z.number().optional(),
      accuracy: z.number().optional(),
    }).optional(),
    medium: z.object({
      completed: z.number().optional(),
      score: z.number().optional(),
      accuracy: z.number().optional(),
    }).optional(),
    hard: z.object({
      completed: z.number().optional(),
      score: z.number().optional(),
      accuracy: z.number().optional(),
    }).optional(),
  }).optional(),
  achievements: z.array(z.object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
    unlockedAt: z.string().datetime(),
    icon: z.string(),
  })).optional(),
});

export const UpdateGameProgressSchema = z.object({
  scenarioId: z.number().optional(),
  score: z.number().optional(),
  completedScenarios: z.number().optional(),
  questionsAnswered: z.number().optional(),
  currentState: z.object({
    scenarioType: z.string().optional(),
    questionIndex: z.number().optional(),
    selectedScenario: z.object({
      id: z.number().optional(),
      type: z.string().optional(),
    }).optional(),
  }).optional(),
  scenarioHistory: z.array(z.object({
    scenarioId: z.number(),
    scenarioType: z.string(),
    score: z.number(),
    accuracy: z.number(),
    completedAt: z.string().datetime(),
    timeSpent: z.number(),
    questions: z.array(z.object({
      questionId: z.number(),
      isCorrect: z.boolean(),
      timestamp: z.string().datetime(),
      selectedChoiceId: z.number(),
    })),
  })).optional(),
  totalPlayTime: z.number().optional(),
  streakDays: z.number().optional(),
});