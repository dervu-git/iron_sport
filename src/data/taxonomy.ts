export const SITE = {
  name: 'IRON.SPORT',
  title: 'IRON.SPORT — бодибилдинг, биомеханика и тренировки без мифов',
  description:
    'База знаний о гормонах, биомеханике и миофасциальном релизе, библиотека упражнений с анимациями и видео, конструктор программ, дневник и калькуляторы.',
  url: 'https://sport.h1n.ru',
  locale: 'ru_RU',
} as const;

export type ArticleCategory =
  | 'hormones'
  | 'biomechanics'
  | 'mfr'
  | 'training'
  | 'nutrition'
  | 'recovery';

export type HubSlug = 'hormones' | 'biomechanics' | 'mfr' | 'articles';
export type Accent = 'red' | 'yellow' | 'blue';

export interface CategoryMeta {
  label: string;
  hub: HubSlug;
  accent: Accent;
  index: string;
}

export const CATEGORY_META: Record<ArticleCategory, CategoryMeta> = {
  hormones: { label: 'Гормоны', hub: 'hormones', accent: 'blue', index: '01' },
  biomechanics: { label: 'Биомеханика', hub: 'biomechanics', accent: 'yellow', index: '02' },
  mfr: { label: 'МФР', hub: 'mfr', accent: 'red', index: '03' },
  training: { label: 'Тренировки', hub: 'articles', accent: 'red', index: '04' },
  nutrition: { label: 'Питание', hub: 'articles', accent: 'yellow', index: '05' },
  recovery: { label: 'Восстановление', hub: 'articles', accent: 'blue', index: '06' },
};

export interface HubMeta {
  slug: HubSlug;
  title: string;
  navTitle: string;
  eyebrow: string;
  description: string;
  lead: string;
  accent: Accent;
  categories: ArticleCategory[];
  note?: string;
}

export const HUBS: Record<HubSlug, HubMeta> = {
  hormones: {
    slug: 'hormones',
    title: 'Гормоны',
    navTitle: 'Гормоны',
    eyebrow: 'Эндокринология тренировок',
    description:
      'Как силовая нагрузка, сон, питание и стресс меняют работу эндокринной системы. Учебные материалы с опорой на исследования — без «бустеров», дозировок и обещаний.',
    lead: 'Гормоны — не рычаги, которые можно дёргать по расписанию. Здесь о том, что действительно меняется от тренировок и образа жизни, а что остаётся маркетингом.',
    accent: 'blue',
    categories: ['hormones'],
    note: 'Материалы раздела носят образовательный характер и не являются медицинской консультацией, диагностикой или назначением лечения.',
  },
  biomechanics: {
    slug: 'biomechanics',
    title: 'Биомеханика',
    navTitle: 'Биомеханика',
    eyebrow: 'Механика движения',
    description:
      'Рычаги, моменты сил, кривая «длина–напряжение» и разбор ключевых упражнений. Чтобы понимать, почему техника работает именно так, а не заучивать «правильные углы».',
    lead: 'Тело — это система рычагов. Чем лучше ты понимаешь, где возникает момент силы и как его меняет амплитуда, тем осознаннее выбираешь упражнения и технику.',
    accent: 'yellow',
    categories: ['biomechanics'],
  },
  mfr: {
    slug: 'mfr',
    title: 'Миофасциальный релиз',
    navTitle: 'МФР',
    eyebrow: 'Восстановление и подвижность',
    description:
      'Что наука знает о роллах, мячах и массажных пистолетах, как встроить МФР в тренировочную неделю и где перестать давить на себя.',
    lead: 'МФР — инструмент для подвижности и самочувствия, а не «разбивание фасции» и не замена разминке. Здесь — практические протоколы и честные границы метода.',
    accent: 'red',
    categories: ['mfr'],
    note: 'При острой боли, травме, беременности, проблемах с сосудами и после операций сначала обсуди процедуры с врачом.',
  },
  articles: {
    slug: 'articles',
    title: 'Статьи',
    navTitle: 'Статьи',
    eyebrow: 'База знаний',
    description:
      'Тренировки, питание и восстановление без воды: прогрессия нагрузки, объём, RIR, белок, креатин, сушка и сон.',
    lead: 'Прикладные материалы, которые помогают принимать решения в зале и на кухне.',
    accent: 'red',
    categories: ['training', 'nutrition', 'recovery'],
  },
};

export const HUB_ORDER: HubSlug[] = ['hormones', 'biomechanics', 'mfr', 'articles'];

export function hubForCategory(category: ArticleCategory): HubSlug {
  return CATEGORY_META[category].hub;
}

export function articleUrl(category: ArticleCategory, slug: string): string {
  return `/${hubForCategory(category)}/${slug}/`;
}

/* ---------- Упражнения ---------- */

export type MuscleGroup = 'legs' | 'chest' | 'back' | 'shoulders' | 'arms' | 'core';
export type Equipment =
  | 'barbell'
  | 'dumbbells'
  | 'bodyweight'
  | 'machine'
  | 'cables'
  | 'kettlebell'
  | 'bands';
export type Place = 'gym' | 'home';
export type ExerciseLevel = 1 | 2 | 3;
export type ExercisePattern =
  | 'squat'
  | 'hinge'
  | 'lunge'
  | 'legs_accessory'
  | 'horizontal_push'
  | 'vertical_push'
  | 'horizontal_pull'
  | 'vertical_pull'
  | 'arms'
  | 'core'
  | 'calves';

export const MUSCLE_GROUPS: Record<MuscleGroup, string> = {
  legs: 'Ноги',
  chest: 'Грудь',
  back: 'Спина',
  shoulders: 'Плечи',
  arms: 'Руки',
  core: 'Пресс',
};

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  barbell: 'Штанга',
  dumbbells: 'Гантели',
  bodyweight: 'Своё тело',
  machine: 'Тренажёр',
  cables: 'Блок',
  kettlebell: 'Гиря',
  bands: 'Резинки',
};

export const PLACE_LABELS: Record<Place, string> = {
  gym: 'Зал',
  home: 'Дом',
};

export const LEVEL_LABELS: Record<ExerciseLevel, string> = {
  1: 'Новичок',
  2: 'Средний',
  3: 'Продвинутый',
};

export const PATTERN_LABELS: Record<ExercisePattern, string> = {
  squat: 'Приседание',
  hinge: 'Наклон / тазобедренный сгиб',
  lunge: 'Выпад',
  legs_accessory: 'Изоляция ног',
  horizontal_push: 'Горизонтальный жим',
  vertical_push: 'Вертикальный жим',
  horizontal_pull: 'Горизонтальная тяга',
  vertical_pull: 'Вертикальная тяга',
  arms: 'Руки',
  core: 'Кор',
  calves: 'Икры',
};

export interface Source {
  title: string;
  url: string;
}

export interface Exercise {
  slug: string;
  name: string;
  aliases: string[];
  muscleGroup: MuscleGroup;
  secondaryMuscles: string[];
  equipment: Equipment;
  level: ExerciseLevel;
  places: Place[];
  pattern: ExercisePattern;
  summary: string;
  steps: string[];
  cues: string[];
  mistakes: string[];
  safety: string;
  alternatives: string[];
  programming: string;
  sources?: Source[];
}

export type AnimationId =
  | 'squat'
  | 'hinge'
  | 'lunge'
  | 'hip_thrust'
  | 'calf_raise'
  | 'horizontal_push'
  | 'pushup'
  | 'horizontal_pull'
  | 'vertical_pull'
  | 'vertical_push'
  | 'lateral_raise'
  | 'curl'
  | 'triceps'
  | 'plank'
  | 'crunch'
  | 'leg_raise';

export type ExerciseMedia =
  | { type: 'animation'; animationId: AnimationId; variant?: string; caption: string }
  | { type: 'youtube'; youtubeId: string; title: string; channel: string; url: string };

/* ---------- Рецепты ---------- */

export type RecipeGoal = 'mass' | 'cut' | 'keep';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface RecipeIngredient {
  name: string;
  amount: string;
}

export interface Recipe {
  slug: string;
  title: string;
  summary: string;
  goal: RecipeGoal;
  meal: MealType;
  servings: number;
  timeMinutes: number;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  ingredients: RecipeIngredient[];
  steps: string[];
  tags: string[];
}

export const GOAL_LABELS: Record<RecipeGoal, string> = {
  mass: 'Масса',
  cut: 'Сушка',
  keep: 'Поддержание',
};

export const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'Завтрак',
  lunch: 'Обед',
  dinner: 'Ужин',
  snack: 'Перекус',
};

/* ---------- Навигация ---------- */

export interface NavItem {
  label: string;
  href: string;
  icon?: string;
}

export interface NavGroup {
  title: string | null;
  items: NavItem[];
}

export const NAV: NavGroup[] = [
  { title: null, items: [{ label: 'Главная', href: '/', icon: 'home' }] },
  {
    title: 'Знания',
    items: [
      { label: 'Гормоны', href: '/hormones/', icon: 'pulse' },
      { label: 'Биомеханика', href: '/biomechanics/', icon: 'lever' },
      { label: 'МФР', href: '/mfr/', icon: 'roller' },
      { label: 'Статьи', href: '/articles/', icon: 'article' },
    ],
  },
  {
    title: 'Тренировки',
    items: [
      { label: 'Конструктор программ', href: '/program-builder/', icon: 'builder' },
      { label: 'Упражнения', href: '/exercises/', icon: 'dumbbell' },
      { label: 'Дневник', href: '/diary/', icon: 'log' },
      { label: 'Инструменты', href: '/tools/', icon: 'tools' },
    ],
  },
  {
    title: 'Питание',
    items: [
      { label: 'Калькулятор КБЖУ', href: '/tools/calorie-calculator/', icon: 'calculator' },
      { label: 'Рецепты', href: '/recipes/', icon: 'meal' },
    ],
  },
  {
    title: null,
    items: [{ label: 'Мой прогресс', href: '/progress/', icon: 'progress' }],
  },
];
