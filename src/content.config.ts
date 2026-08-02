import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const contentDate = z
  .union([z.string(), z.number()])
  .transform((value, ctx) => {
    const raw = String(value);
    if (!/^\d{4}(-\d{2}(-\d{2})?)?$/.test(raw)) {
      ctx.addIssue({
        code: "custom",
        message: "Use YYYY, YYYY-MM, or YYYY-MM-DD",
      });
      return z.NEVER;
    }
    return raw;
  });

const work = defineCollection({
  loader: glob({ base: "./src/content/work", pattern: "**/*.{md,mdx}" }),
  schema: z.object({
    company: z.string(),
    role: z.string(),
    description: z.string(),
    stack: z.array(z.string()),
    url: z.url().optional(),
    start: contentDate,
    end: contentDate.optional(),
  }),
});

const projects = defineCollection({
  loader: glob({ base: "./src/content/projects", pattern: "**/*.{md,mdx}" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      stack: z.array(z.string()),
      image: image(),
      url: z.url().optional(),
      date: contentDate,
    }),
});

const posts = defineCollection({
  loader: glob({ base: "./src/content/posts", pattern: "**/*.{md,mdx}" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      date: contentDate,
      tags: z.array(z.string()).default([]),
      thumbnail: z.object({
        src: image(),
        alt: z.string(),
      }),
    }),
});

export const collections = { work, projects, posts };
