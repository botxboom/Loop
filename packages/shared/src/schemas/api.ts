import { z } from 'zod';

export const ApiResponse = <T extends z.ZodTypeAny>(data: T) =>
  z.object({
    success: z.boolean(),
    data: data.optional(),
    error: z.string().optional(),
  });

export const PaginatedResponse = <T extends z.ZodTypeAny>(item: T) =>
  z.object({
    items: z.array(item),
    total: z.number().int(),
    offset: z.number().int(),
    limit: z.number().int(),
  });

export const UploadResponse = z.object({
  id: z.string().uuid(),
  status: z.enum(['pending', 'processing']),
  upload_url: z.string().url(),
});
