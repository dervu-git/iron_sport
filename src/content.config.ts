import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string().min(5),
    description: z.string().min(40).max(320),
    category: z.enum(['hormones', 'biomechanics', 'mfr', 'training', 'nutrition', 'recovery']),
    publishedAt: z.coerce.date(),
    updatedAt: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    keyPoints: z.array(z.string()).default([]),
    relatedExercises: z.array(z.string()).default([]),
    sources: z
      .array(
        z.object({
          title: z.string().min(3),
          url: z.string().url(),
        }),
      )
      .min(1),
  }),
});

const exercises = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/exercises' }),
  schema: z.object({
    slug: z.string().min(2),
    name: z.string().min(2),
    aliases: z.array(z.string()).default([]),
    muscleGroup: z.enum(['legs', 'chest', 'back', 'shoulders', 'arms', 'core']),
    secondaryMuscles: z.array(z.string()).default([]),
    equipment: z.enum(['barbell', 'dumbbells', 'bodyweight', 'machine', 'cables', 'kettlebell', 'bands']),
    level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    places: z.array(z.enum(['gym', 'home'])).min(1),
    pattern: z.enum([
      'squat',
      'hinge',
      'lunge',
      'legs_accessory',
      'horizontal_push',
      'vertical_push',
      'horizontal_pull',
      'vertical_pull',
      'arms',
      'core',
      'calves',
    ]),
    summary: z.string().min(20),
    steps: z.array(z.string().min(5)).min(3),
    cues: z.array(z.string().min(3)).min(2),
    mistakes: z.array(z.string().min(3)).min(2),
    safety: z.string().min(10),
    alternatives: z.array(z.string()).default([]),
    programming: z.string().min(5),
    sources: z
      .array(z.object({ title: z.string(), url: z.string().url() }))
      .default([]),
  }),
});

const recipes = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/recipes' }),
  schema: z.object({
    slug: z.string().min(2),
    title: z.string().min(3),
    summary: z.string().min(20),
    goal: z.enum(['mass', 'cut', 'keep']),
    meal: z.enum(['breakfast', 'lunch', 'dinner', 'snack']),
    servings: z.number().int().min(1).max(6),
    timeMinutes: z.number().int().min(5).max(240),
    kcal: z.number().int().min(50).max(2000),
    protein: z.number().min(0).max(150),
    fat: z.number().min(0).max(150),
    carbs: z.number().min(0).max(300),
    ingredients: z.array(z.object({ name: z.string().min(2), amount: z.string().min(1) })).min(3),
    steps: z.array(z.string().min(5)).min(3),
    tags: z.array(z.string()).default([]),
  }),
});

export const collections = { articles, exercises, recipes };
