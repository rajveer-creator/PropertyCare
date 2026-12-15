import { z } from 'zod';

export const uuidParamSchema = z.string().uuid('Invalid task ID format');

export const updateTaskStatusSchema = z
  .object({
    status: z.enum(['IN_PROGRESS', 'COMPLETED'], {
      errorMap: () => ({
        message: 'Status must be IN_PROGRESS or COMPLETED',
      }),
    }),
    notes: z
      .string()
      .trim()
      .max(2000, 'Work notes must be at most 2000 characters')
      .optional()
      .transform((val) => (val === '' ? undefined : val)),
  })
  .strict();
