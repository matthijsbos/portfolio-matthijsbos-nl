import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const mediaItemSchema = z.object({
  file: z.string(),
  type: z.enum(['image', 'video']).default('image'),
  caption: z.string().optional(),
  captured: z.string().optional(),
});

const posts = defineCollection({
  loader: glob({ pattern: '**/index.md', base: './src/content/posts' }),
  schema: z.object({
    date: z.union([z.string(), z.date()]),
    location: z.string().optional(),
    tags: z.array(z.string()).default([]),
    note: z.string().optional(),
    links: z
      .array(
        z.object({
          label: z.string(),
          url: z.string().url(),
        })
      ).optional()
  }),
});

export const collections = { posts };