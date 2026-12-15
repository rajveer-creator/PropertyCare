import { z } from 'zod';

export const uuidParamSchema = z.string().uuid('Invalid resource ID format');

export const createComplaintSchema = z
  .object({
    propertyId: z
      .string({ required_error: 'Property is required' })
      .uuid('Please select a valid property'),
    title: z
      .string({ required_error: 'Title is required' })
      .trim()
      .min(4, 'Title must be at least 4 characters')
      .max(200, 'Title must be at most 200 characters'),
    description: z
      .string({ required_error: 'Description is required' })
      .trim()
      .min(10, 'Please provide at least 10 characters describing the issue')
      .max(4000, 'Description is too long'),
    category: z
      .string({ required_error: 'Category is required' })
      .trim()
      .min(2, 'Category is required')
      .max(80, 'Category is too long'),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT'], {
      errorMap: () => ({ message: 'Priority must be LOW, MEDIUM, HIGH, or URGENT' }),
    }),
    imageUrl: z
      .string()
      .trim()
      .max(500, 'Image URL must be at most 500 characters')
      .refine(
        (val) => val === '' || /^https?:\/\/.+/i.test(val),
        'Image URL must start with http:// or https://'
      )
      .optional()
      .transform((val) => (val === '' ? undefined : val)),
  })
  .strict();

export const createFeedbackSchema = z
  .object({
    rating: z
      .number({
        required_error: 'Rating is required',
        invalid_type_error: 'Rating must be a number between 1 and 5',
      })
      .int('Rating must be a whole number')
      .min(1, 'Rating must be between 1 and 5')
      .max(5, 'Rating must be between 1 and 5'),
    comment: z
      .string()
      .trim()
      .max(1500, 'Comment must be at most 1500 characters')
      .optional()
      .transform((val) => (val === '' ? undefined : val)),
  })
  .strict();
