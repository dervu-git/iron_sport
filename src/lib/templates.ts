import type { ProgramGoal } from './storage';

export type ExerciseKind = 'main' | 'accessory';

export interface TemplateExercise {
  slug: string;
  homeSlug?: string;
  kind: ExerciseKind;
}

export interface TemplateDay {
  name: string;
  exercises: TemplateExercise[];
}

export interface ProgramTemplate {
  id: 'fullbody-3' | 'upper-lower-4' | 'ppl-3';
  name: string;
  summary: string;
  daysPerWeek: number;
  recommendedGoal: ProgramGoal;
  recommendedLevel: 'beginner' | 'intermediate' | 'advanced';
  days: TemplateDay[];
}

export const TEMPLATES: ProgramTemplate[] = [
  {
    id: 'fullbody-3',
    name: 'Фулбоди · 3 дня',
    summary: 'Каждая тренировка — всё тело. Оптимально для новичков и при плотном графике.',
    daysPerWeek: 3,
    recommendedGoal: 'mass',
    recommendedLevel: 'beginner',
    days: [
      {
        name: 'Всё тело A',
        exercises: [
          { slug: 'barbell-squat', homeSlug: 'goblet-squat', kind: 'main' },
          { slug: 'bench-press', homeSlug: 'push-ups', kind: 'main' },
          { slug: 'bent-over-row', homeSlug: 'one-arm-dumbbell-row', kind: 'main' },
          { slug: 'lateral-raise', kind: 'accessory' },
          { slug: 'plank', kind: 'accessory' },
        ],
      },
      {
        name: 'Всё тело B',
        exercises: [
          { slug: 'romanian-deadlift', homeSlug: 'dumbbell-rdl', kind: 'main' },
          { slug: 'overhead-press', homeSlug: 'seated-dumbbell-press', kind: 'main' },
          { slug: 'lat-pulldown', homeSlug: 'pull-ups', kind: 'main' },
          { slug: 'hammer-curl', kind: 'accessory' },
          { slug: 'crunch', kind: 'accessory' },
        ],
      },
      {
        name: 'Всё тело C',
        exercises: [
          { slug: 'leg-press', homeSlug: 'bulgarian-split-squat', kind: 'main' },
          { slug: 'incline-dumbbell-press', kind: 'main' },
          { slug: 'seated-cable-row', homeSlug: 'one-arm-dumbbell-row', kind: 'main' },
          { slug: 'cable-triceps-pushdown', homeSlug: 'overhead-dumbbell-triceps-extension', kind: 'accessory' },
          { slug: 'standing-calf-raise', kind: 'accessory' },
        ],
      },
    ],
  },
  {
    id: 'upper-lower-4',
    name: 'Верх / Низ · 4 дня',
    summary: 'Две тренировки верха и две низа в неделю. Баланс объёма и восстановления для среднего уровня.',
    daysPerWeek: 4,
    recommendedGoal: 'mass',
    recommendedLevel: 'intermediate',
    days: [
      {
        name: 'Верх A',
        exercises: [
          { slug: 'bench-press', homeSlug: 'incline-dumbbell-press', kind: 'main' },
          { slug: 'bent-over-row', homeSlug: 'one-arm-dumbbell-row', kind: 'main' },
          { slug: 'seated-dumbbell-press', kind: 'main' },
          { slug: 'lat-pulldown', homeSlug: 'pull-ups', kind: 'accessory' },
          { slug: 'barbell-curl', homeSlug: 'hammer-curl', kind: 'accessory' },
        ],
      },
      {
        name: 'Низ A',
        exercises: [
          { slug: 'barbell-squat', homeSlug: 'goblet-squat', kind: 'main' },
          { slug: 'romanian-deadlift', homeSlug: 'dumbbell-rdl', kind: 'main' },
          { slug: 'leg-press', homeSlug: 'bulgarian-split-squat', kind: 'accessory' },
          { slug: 'lying-leg-curl', homeSlug: 'glute-bridge', kind: 'accessory' },
          { slug: 'standing-calf-raise', kind: 'accessory' },
        ],
      },
      {
        name: 'Верх B',
        exercises: [
          { slug: 'overhead-press', homeSlug: 'pike-push-up', kind: 'main' },
          { slug: 'pull-ups', kind: 'main' },
          { slug: 'incline-dumbbell-press', kind: 'main' },
          { slug: 'seated-cable-row', homeSlug: 'one-arm-dumbbell-row', kind: 'accessory' },
          { slug: 'cable-triceps-pushdown', homeSlug: 'overhead-dumbbell-triceps-extension', kind: 'accessory' },
        ],
      },
      {
        name: 'Низ B',
        exercises: [
          { slug: 'conventional-deadlift', homeSlug: 'romanian-deadlift', kind: 'main' },
          { slug: 'bulgarian-split-squat', kind: 'accessory' },
          { slug: 'leg-extension', homeSlug: 'lunges', kind: 'accessory' },
          { slug: 'glute-bridge', kind: 'accessory' },
          { slug: 'crunch', kind: 'accessory' },
        ],
      },
    ],
  },
  {
    id: 'ppl-3',
    name: 'Push / Pull / Legs · 3 дня',
    summary: 'Жимовые, тяговые и ножные дни. Классическая схема для тех, кто уже адаптировался к нагрузке.',
    daysPerWeek: 3,
    recommendedGoal: 'strength',
    recommendedLevel: 'intermediate',
    days: [
      {
        name: 'Push · Жимовые',
        exercises: [
          { slug: 'bench-press', homeSlug: 'push-ups', kind: 'main' },
          { slug: 'overhead-press', homeSlug: 'seated-dumbbell-press', kind: 'main' },
          { slug: 'incline-dumbbell-press', kind: 'accessory' },
          { slug: 'lateral-raise', kind: 'accessory' },
          { slug: 'cable-triceps-pushdown', homeSlug: 'overhead-dumbbell-triceps-extension', kind: 'accessory' },
        ],
      },
      {
        name: 'Pull · Тяговые',
        exercises: [
          { slug: 'conventional-deadlift', homeSlug: 'romanian-deadlift', kind: 'main' },
          { slug: 'pull-ups', kind: 'main' },
          { slug: 'bent-over-row', homeSlug: 'one-arm-dumbbell-row', kind: 'main' },
          { slug: 'face-pull', homeSlug: 'rear-delt-fly', kind: 'accessory' },
          { slug: 'barbell-curl', homeSlug: 'hammer-curl', kind: 'accessory' },
        ],
      },
      {
        name: 'Legs · Ноги',
        exercises: [
          { slug: 'barbell-squat', homeSlug: 'goblet-squat', kind: 'main' },
          { slug: 'romanian-deadlift', homeSlug: 'dumbbell-rdl', kind: 'main' },
          { slug: 'leg-press', homeSlug: 'bulgarian-split-squat', kind: 'accessory' },
          { slug: 'lying-leg-curl', homeSlug: 'glute-bridge', kind: 'accessory' },
          { slug: 'standing-calf-raise', kind: 'accessory' },
        ],
      },
    ],
  },
];

export interface Prescription {
  sets: number;
  reps: string;
  restSec: number;
}

export const PRESCRIPTIONS: Record<ProgramGoal, Record<ExerciseKind, Prescription>> = {
  mass: {
    main: { sets: 4, reps: '6–10', restSec: 150 },
    accessory: { sets: 3, reps: '10–15', restSec: 75 },
  },
  strength: {
    main: { sets: 5, reps: '3–6', restSec: 210 },
    accessory: { sets: 3, reps: '6–10', restSec: 90 },
  },
  cut: {
    main: { sets: 3, reps: '6–10', restSec: 120 },
    accessory: { sets: 3, reps: '10–15', restSec: 60 },
  },
  keep: {
    main: { sets: 3, reps: '6–10', restSec: 120 },
    accessory: { sets: 3, reps: '10–15', restSec: 75 },
  },
};

export const PROGRAM_LEVEL_LABELS: Record<'beginner' | 'intermediate' | 'advanced', string> = {
  beginner: 'Новичок (до 6 месяцев)',
  intermediate: 'Средний (6–24 месяца)',
  advanced: 'Продвинутый (2+ года)',
};

export function prescribe(goal: ProgramGoal, kind: ExerciseKind, level: 'beginner' | 'intermediate' | 'advanced'): Prescription {
  const base = PRESCRIPTIONS[goal][kind];
  return {
    sets: level === 'beginner' ? Math.max(2, base.sets - 1) : base.sets,
    reps: base.reps,
    restSec: base.restSec,
  };
}

export function findTemplate(id: string): ProgramTemplate | undefined {
  return TEMPLATES.find((template) => template.id === id);
}
