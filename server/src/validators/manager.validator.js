import { z } from 'zod';

export const uuidParamSchema = z.string().uuid('Invalid resource ID format');

export const assignComplaintSchema = z
  .object({
    workerId: z
      .string({ required_error: 'Worker is required' })
      .uuid('Please select a valid maintenance worker'),
    dueDate: z
      .string()
      .trim()
      .optional()
      .transform((val) => (val === '' ? undefined : val))
      .refine(
        (val) => val === undefined || !Number.isNaN(Date.parse(val)),
        'Please provide a valid due date'
      ),
    notes: z
      .string()
      .trim()
      .max(2000, 'Notes must be at most 2000 characters')
      .optional()
      .transform((val) => (val === '' ? undefined : val)),
    reassign: z.boolean().optional().default(false),
  })
  .strict();
