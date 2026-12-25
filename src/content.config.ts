import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import { isExternalArticleUrl } from './lib/linked-post.mjs';

// Frontmatter mirrors what Pika exports (title, date, slug, tags) plus the few
// features actually used on the live blog: drafts, password-protected entries.
const shared = {
  title: z.string(),
  subtitle: z.string().optional(),
  // One sentence copied exactly from the text, repeated large partway through a long post.
  pullQuote: z.string().optional(),
  // Publish datetime (UTC or with offset). Pages may omit it.
  date: z.coerce.date().optional(),
  updated: z.coerce.date().optional(),
  tags: z.array(z.string()).default([]),
  draft: z.boolean().default(false),
  // Hidden from lists, feed, sitemap, search. Still reachable by URL.
  unlisted: z.boolean().default(false),
  // Encrypted at build time with SITE_PASSWORD (see src/lib/protect.ts).
  protected: z.boolean().default(false),
  // Old URL paths that should 301 to this entry (Pika "aliases" equivalent).
  aliases: z.array(z.string()).default([]),
  description: z.string().optional(),
  // Optional explicit social preview image (path or URL).
  image: z.string().optional(),
  // Optional smaller card image, including original podcast episode thumbnails.
  thumbnail: z.string().optional(),
  // Optional episode links; the Podcast page falls back to the show pages.
  spotify: z.string().url().optional(),
  apple: z.string().url().optional(),
  youtube: z.string().url().optional(),
  // Frontend-only thumbnail framing; original images and article figures stay intact.
  thumbnailCrop: z.object({
    x: z.number().min(0).max(100).default(50),
    y: z.number().min(0).max(100).default(50),
    zoom: z.number().min(1).max(3).default(1),
  }).optional(),
  // Public artwork credit; collection IDs, local paths and private notes stay outside Git.
  artwork: z.object({
    title: z.string(),
    artist: z.string(),
    year: z.string().optional(),
    source: z.string().url().optional(),
    alt: z.string(),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    thumbnail: z.string().optional(),
  }).optional(),
};

export const collections = {
  posts: defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/posts' }),
    schema: z.object({ ...shared, date: z.coerce.date(),
      externalUrl: z.string().refine(v=>!v||isExternalArticleUrl(v), 'Use a complete HTTPS article URL').optional(),
      // Pinned posts are listed under the Blog's "Pinned" tab, newest first. The main list stays in date order.
      pinned: z.boolean().default(false),
      readingMinutes: z.number().int().positive().optional(),
    }),
  }),
  pages: defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/pages' }),
    schema: z.object(shared),
  }),
};
