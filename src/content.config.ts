import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** Case studies. One file per project; the file name is its id and its #anchor. */
const projects = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      order: z.number(),
      title: z.string(),
      state: z.string(),
      /** Colour of its diagram, the same as its scene in the tour. */
      accent: z.string().regex(/^#[0-9a-f]{6}$/),
      summary: z.string(),
      tech: z.array(z.string()),
      sections: z.array(z.object({ heading: z.string(), text: z.string() })).default([]),
      /** The lead project only: why it exists, and its features with a picture each. */
      pitch: z.string().optional(),
      features: z
        .array(
          z.object({
            heading: z.string(),
            text: z.string(),
            image: image(),
            alt: z.string(),
            /** Part of the picture to zoom in on: x and y in percent, then how much. */ focus: z
              .tuple([z.number(), z.number(), z.number()])
              .default([50, 50, 1]),
          }),
        )
        .default([]),
      /** Where the project stands today. Keep it honest: no invented metrics. */
      result: z.string(),
      links: z.array(z.object({ label: z.string(), href: z.url() })).default([]),
      image: z.object({ src: image(), alt: z.string() }).optional(),
    }),
});

/** Jobs and education, newest first by `order`. */
const roles = defineCollection({
  loader: file('src/content/roles.yaml'),
  schema: z.object({
    order: z.number(),
    kind: z.enum(['work', 'education']),
    title: z.string(),
    dates: z.string(),
    note: z.string().optional(),
    highlights: z.array(z.string()).default([]),
    stack: z.array(z.object({ label: z.string(), items: z.string() })).default([]),
  }),
});

/** What is being worked on right now. */
const bench = defineCollection({
  loader: file('src/content/bench.yaml'),
  schema: z.object({ order: z.number(), title: z.string(), text: z.string(), tools: z.string() }),
});

const skills = defineCollection({
  loader: file('src/content/skills.yaml'),
  schema: z.object({
    order: z.number(),
    title: z.string(),
    summary: z.string(),
    /** Colour of its keys. */
    colour: z.string().regex(/^#[0-9a-f]{6}$/),
    tools: z.array(z.string()),
  }),
});

/** Which tools each piece of work uses. Feeds the sentence under the skills map. */
const usage = defineCollection({
  loader: file('src/content/usage.yaml'),
  schema: z.object({ order: z.number(), where: z.string(), tools: z.array(z.string()) }),
});

export const collections = { projects, roles, bench, skills, usage };
