import { z } from 'zod';
import { FeedbackPriority, FeedbackStatus } from '../../entities/feedback-status.entity';

export const createFeedbackSchema = z.object({
  systemName: z.string().min(1, "System name is required").max(100),
  city: z.string().min(1, "City is required").max(50),
  phone: z.string()
    .min(1, "Phone number is required")
    .max(20, "Phone number too long")
    .regex(/^\+?[\d\s\-\(\)]+$/, "Invalid phone number format"),
  rating: z.number()
    .int()
    .min(1, "Rating must be at least 1")
    .max(5, "Rating must be at most 5"),
  comment: z.string()
    .min(1, "Comment is required")
    .max(1000, "Comment too long")
});

export const updateFeedbackSchema = z.object({
  status: z.nativeEnum(FeedbackStatus).optional(),
  priority: z.nativeEnum(FeedbackPriority).optional(),
  assignedTo: z.string().max(100).optional(),
  tags: z.array(z.string().max(50)).optional(),
  isArchived: z.boolean().optional()
});

export const addNoteSchema = z.object({
  content: z.string().min(1, "Note content is required").max(500)
});

export const bulkUpdateStatusSchema = z.object({
  ids: z.array(z.string().uuid()).min(1, "At least one ID is required"),
  status: z.nativeEnum(FeedbackStatus)
});

export type CreateFeedbackInput = z.infer<typeof createFeedbackSchema>;
export type UpdateFeedbackInput = z.infer<typeof updateFeedbackSchema>;
export type AddNoteInput = z.infer<typeof addNoteSchema>;
export type BulkUpdateStatusInput = z.infer<typeof bulkUpdateStatusSchema>;