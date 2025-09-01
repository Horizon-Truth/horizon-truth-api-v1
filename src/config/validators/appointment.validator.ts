// src/validators/patient.validator.ts
import { z } from 'zod';

export const createPatientSchema = z.object({
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(10),
  dateOfBirth: z.string().datetime(),
  address: z.string().optional(),
});

export const updatePatientSchema = createPatientSchema.partial();