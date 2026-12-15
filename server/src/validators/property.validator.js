import { z } from 'zod';

export const uuidParamSchema = z.string().uuid('Invalid resource ID format');

export const createPropertySchema = z
  .object({
    name: z
      .string({ required_error: 'Property name is required' })
      .trim()
      .min(2, 'Property name must be at least 2 characters')
      .max(150, 'Property name must be at most 150 characters'),
    address: z
      .string({ required_error: 'Address is required' })
      .trim()
      .min(5, 'Address must be at least 5 characters')
      .max(300, 'Address must be at most 300 characters'),
    description: z
      .string()
      .trim()
      .max(2000, 'Description is too long')
      .optional()
      .transform((val) => (val === '' ? undefined : val)),
  })
  .strict();

export const updatePropertySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Property name must be at least 2 characters')
      .max(150, 'Property name must be at most 150 characters')
      .optional(),
    address: z
      .string()
      .trim()
      .min(5, 'Address must be at least 5 characters')
      .max(300, 'Address must be at most 300 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .max(2000, 'Description is too long')
      .nullable()
      .optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.name !== undefined ||
      data.address !== undefined ||
      data.description !== undefined,
    { message: 'At least one field must be provided to update' }
  );

export const addPropertyMemberSchema = z
  .object({
    email: z
      .string({ required_error: 'Tenant email is required' })
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address'),
  })
  .strict();
