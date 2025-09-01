import { z } from 'zod';

export const CreateFarmSchema = z.object({
  name: z.string().min(1, 'Farm name is required'),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().optional(),
  totalArea: z.number().positive().optional(),
  soilType: z.string().optional(),
  wheatVariety: z.string().optional(),
  plantingDate: z.date().optional(),
});

export const UpdateFarmSchema = CreateFarmSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export type CreateFarmInput = z.infer<typeof CreateFarmSchema>;
export type UpdateFarmInput = z.infer<typeof UpdateFarmSchema>;