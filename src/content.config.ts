import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const localeContent = z.object({
  title: z.string(),
  category: z.string(),
  summary: z.string(),
  whyItWorks: z.string(),
  workflowSteps: z.array(z.string()).min(3).max(5),
  promptTemplate: z.string(),
  connectorsAndRoutines: z.string(),
  // Optional. Absent or empty renders no step-by-step setup on the case page.
  setupSteps: z
    .array(
      z.object({
        title: z.string(),
        detail: z.string().optional(),
      })
    )
    .optional(),
  // Optional. Absent or empty renders no checklist on the case page.
  acceptanceChecklist: z.array(z.string()).optional(),
});

const cases = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/cases' }),
  schema: z.object({
    slug: z.string(),
    publishedAt: z.string(),
    order: z.number(),
    tags: z.array(z.string()),
    connectors: z.array(z.string()),
    // Optional editorial estimates. Not claims from the source post.
    // Absent fields render no tag and do not fail the build.
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
    setupMinutes: z.number().int().positive().optional(),
    // Optional homepage "Start here" placement. A case appears only when both
    // are set: a positive rank (ascending) and a non-empty EN + ZH blurb.
    // Absent or incomplete fields omit that case and do not fail the build.
    // When no case qualifies, the homepage section is not rendered.
    startHereRank: z.number().int().positive().optional(),
    startHereBlurb: z
      .object({
        en: z.string().min(1),
        zh: z.string().min(1),
      })
      .optional(),
    en: localeContent,
    zh: localeContent,
    source: z.object({
      authorHandle: z.string(),
      authorName: z.string(),
      postUrl: z.string().url(),
      postedAt: z.string(),
      excerpt: z.string(),
    }),
    relatedPosts: z
      .array(
        z.object({
          url: z.string().url(),
          label: z.object({
            en: z.string(),
            zh: z.string(),
          }),
        })
      )
      .optional(),
    // Optional author-published evidence. Absent or empty renders no images
    // on the case page or on homepage / Start here cards, and does not fail
    // the build. Not a decorative cover, logo, mascot, or site-test result.
    figures: z
      .array(
        z.object({
          // On-site path, e.g. /cases/x-bookmarks-folders/source-plan-first-chat.jpg
          src: z
            .string()
            .min(1)
            .refine(
              (value) => value.startsWith('/') && !value.startsWith('//') && !value.includes('://'),
              { message: 'Figure src must be an on-site path' }
            ),
          alt: z.object({
            en: z.string().min(1),
            zh: z.string().min(1),
          }),
          caption: z.object({
            en: z.string().min(1),
            zh: z.string().min(1),
          }),
          // Optional. true marks the homepage and Start here thumbnail.
          // If none are marked, the first figure is used.
          card: z.boolean().optional(),
        })
      )
      .optional(),
  }),
});

export const collections = { cases };
