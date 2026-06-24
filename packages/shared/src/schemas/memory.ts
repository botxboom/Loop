import { z } from 'zod';

export const ContentType = z.enum([
  'screenshot',
  'bookmark',
  'pdf',
  'note',
  'link',
  'document',
  'email',
  'image',
]);

export const MemoryStatus = z.enum(['pending', 'processing', 'completed', 'failed']);

export const IntentCategory = z.enum([
  'job',
  'recipe',
  'learning',
  'travel',
  'shopping',
  'health',
  'finance',
  'social',
  'work',
  'personal',
  'other',
]);

export const IntentType = z.enum([
  'apply',
  'cook',
  'learn',
  'visit',
  'buy',
  'read',
  'watch',
  'reference',
  'track',
  'share',
  'other',
]);

export const Priority = z.enum(['low', 'medium', 'high']);

export const ExtractedData = z.object({
  category: IntentCategory,
  intent: IntentType,
  priority: Priority.optional(),
  summary: z.string().optional(),
  tags: z.array(z.string()).optional(),
  entities: z.record(z.array(z.string())).optional(),
});

export const CreateMemoryInput = z.object({
  content_type: ContentType,
  title: z.string().optional(),
  source_url: z.string().url().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const UpdateMemoryInput = z.object({
  title: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
  is_archived: z.boolean().optional(),
});

export const Memory = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  content_type: ContentType,
  status: MemoryStatus,
  title: z.string().nullable(),
  source_url: z.string().url().nullable(),
  file_path: z.string().nullable(),
  thumbnail_path: z.string().nullable(),
  raw_text: z.string().nullable(),
  extracted_data: ExtractedData.nullable(),
  metadata: z.record(z.unknown()).nullable(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  accessed_at: z.string().datetime().nullable(),
  is_archived: z.boolean(),
});

export const SearchQuery = z.object({
  q: z.string().min(1),
  category: IntentCategory.optional(),
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

export type ContentType = z.infer<typeof ContentType>;
export type MemoryStatus = z.infer<typeof MemoryStatus>;
export type IntentCategory = z.infer<typeof IntentCategory>;
export type IntentType = z.infer<typeof IntentType>;
export type Priority = z.infer<typeof Priority>;
export type ExtractedData = z.infer<typeof ExtractedData>;
export type CreateMemoryInput = z.infer<typeof CreateMemoryInput>;
export type UpdateMemoryInput = z.infer<typeof UpdateMemoryInput>;
export type Memory = z.infer<typeof Memory>;
export type SearchQuery = z.infer<typeof SearchQuery>;
