import { solveLegIK, type FrontPose, type SidePose } from '../lib/animation';

/* ==========================================================================
   IRON.SPORT — данные анимаций упражнений
   Каждая анимация — отдельный конфиг: позы, инвентарь, подписи фаз, мышцы.
   Рендер — src/components/AnimationScene.tsx, математика — src/lib/animation.ts,
   автокадрирование — src/lib/framing.ts.

   ПРОЕКЦИЯ ИНВЕНТАРЯ (важно!):
   - вид сбоку: штанга — ОДИН блин (торец ближнего блина) в точке хвата;
     гантель — ОДНА видимая голова (гранёный торец) в кисти; перекладина и
     рукоять блока — торцом;
   - вид спереди: гантель — одна голова торцом к зрителю; перекладина — балка.
   ========================================================================== */

export type MuscleKey =
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'core'
  | 'chest'
  | 'lats'
  | 'upperBack'
  | 'lowerBack'
  | 'frontDelts'
  | 'sideDelts'
  | 'rearDelts'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'traps';

export const MUSCLE_LABELS: Record<MuscleKey, string> = {
  quads: 'Квадрицепсы',
  hamstrings: 'Бицепсы бёдер',
  glutes: 'Ягодичные',
  calves: 'Икры',
  core: 'Мышцы кора',
  chest: 'Грудные',
  lats: 'Широчайшие',
  upperBack: 'Верх спины',
  lowerBack: 'Разгибатели спины',
  frontDelts: 'Передние дельты',
  sideDelts: 'Средние дельты',
  rearDelts: 'Задние дельты',
  biceps: 'Бицепсы',
  triceps: 'Трицепсы',
  forearms: 'Предплечья',
  traps: 'Трапеции',
};

export interface Phase {
  /** Короткое название фазы: «Опускание», «Подъём». */
  title: string;
  /** Подсказка по дыханию/акценту. */
  cue: string;
}

export type SideProp =
  | { type: 'bench'; x: number; y: number; width: number }
  | { type: 'pullupBar'; x1: number; x2: number; y: number }
  | { type: 'cableTower'; x: number; top: number; pulleyY: number; pulleyX?: number }
  | { type: 'latTower'; top: number; pulleyY: number }
  | { type: 'latSide'; top: number; pulleyX: number; pulleyY: number; columnX: number };

export type SideEquipment =
  | { kind: 'barbell'; anchor: 'back' | 'hands' }
  | { kind: 'dumbbell' }
  /** Рукоять блока/широкой тяги, видимая торцом. */
  | { kind: 'cableHandle' }
  /** Перекладина, видимая торцом (вис сбоку). */
  | { kind: 'barEnd' }
  | { kind: 'none' };

export type FrontEquipment = { kind: 'dumbbells' } | { kind: 'none' };

export interface Guide {
  type: 'v' | 'h';
  /** Координата линии: x для вертикальной, y для горизонтальной. */
  at: number;
  from: number;
  to: number;
  label?: string;
  /** Где подписать вертикальную линию: сверху (по умолчанию) или у пола. */
  labelAt?: 'top' | 'bottom';
}

interface BaseConfig {
  slug: string;
  title: string;
  /** Текстовое описание для скринридеров. */
  description: string;
  muscles: MuscleKey[];
  /** Фазы: [переход frames[0] → frames[1], возврат frames[1] → frames[0]]. */
  phases: [Phase, Phase];
  /** Длительности фаз в миллисекундах. */
  durations: [number, number];
  /** Пауза в крайних точках, мс. */
  hold?: number;
  guides?: Guide[];
  /** Ручное кадрирование (по умолчанию — автокадрирование из src/lib/framing.ts). */
  viewBox?: { x: number; y: number; w: number; h: number };
}

export interface SideConfig extends BaseConfig {
  view: 'side';
  frames: [SidePose, SidePose];
  equipment: SideEquipment;
  props?: SideProp[];
  /** Голова рисуется поверх руки (когда рука проходит через неё на виде сбоку). */
  armBehindHead?: boolean;
  /**
   * Фиксировать ли стопы ИК при интерполяции (по умолчанию да).
   * Для виса и подъёма ног в висе стопы в воздухе — IK не нужна, ноги идут по дуге.
   */
  pinFeet?: boolean;
}

export interface FrontConfig extends BaseConfig {
  view: 'front';
  frames: [FrontPose, FrontPose];
  stance?: 'stand' | 'sit';
  equipment: FrontEquipment;
  props?: SideProp[];
}

export type AnimationConfig = SideConfig | FrontConfig;

/** Углы ноги (бедро, голень) из положения таза и целевого положения стопы. */
function legs(hipX: number, hipY: number, ankleX: number, ankleY: number): { thigh: number; shin: number } {
  const r = solveLegIK({ x: hipX, y: hipY }, { x: ankleX, y: ankleY });
  return { thigh: Math.round(r.thigh * 10) / 10, shin: Math.round(r.shin * 10) / 10 };
}

/** Задняя нога: таз смещён на 2 px назад (как в solveSide). */
function rearLeg(hipX: number, hipY: number, ankleX: number, ankleY: number): { rearThigh: number; rearShin: number } {
  const r = solveLegIK({ x: hipX - 2, y: hipY }, { x: ankleX, y: ankleY });
  return { rearThigh: Math.round(r.thigh * 10) / 10, rearShin: Math.round(r.shin * 10) / 10 };
}

export const ANIMATIONS: Record<string, AnimationConfig> = {
  /* ------------------------------------------------------------------ НОГИ */

  'barbell-squat': {
    slug: 'barbell-squat',
    title: 'Присед со штангой',
    description: 'Анимация техники приседа со штангой: таз опускается вниз и назад, штанга движется вертикально над серединой стопы.',
    view: 'side',
    muscles: ['quads', 'glutes', 'core'],
    frames: [
      { hipX: 257, hipY: 189, torso: 3, upper: -48, fore: 170, ...legs(257, 189, 244, 291) },
      { hipX: 230.3, hipY: 225, torso: 40, upper: -55, fore: 170, ...legs(230.3, 225, 244, 291) },
    ],
    phases: [
      { title: 'Опускание', cue: 'Вдох · таз вниз и назад' },
      { title: 'Подъём', cue: 'Выдох · колени по линии носков' },
    ],
    durations: [1650, 1450],
    hold: 520,
    equipment: { kind: 'barbell', anchor: 'back' },
    guides: [{ type: 'v', at: 252, from: 98, to: 298, label: 'центр стопы', labelAt: 'bottom' }],
  },

  'goblet-squat': {
    slug: 'goblet-squat',
    title: 'Гоблет-присед',
    description: 'Анимация гоблет-приседа: гантель удерживается у груди, корпус вертикальнее, таз опускается между стопами.',
    view: 'side',
    muscles: ['quads', 'glutes', 'core'],
    frames: [
      { hipX: 234, hipY: 189, torso: 5, thigh: 4, shin: -2, upper: -10, fore: 123 },
      { hipX: 200, hipY: 225, torso: 42, thigh: 70, shin: -15, upper: 15, fore: 140 },
    ],
    phases: [
      { title: 'Опускание', cue: 'Вдох · гантель у груди' },
      { title: 'Подъём', cue: 'Выдох · корпус вертикально' },
    ],
    durations: [1650, 1450],
    hold: 520,
    equipment: { kind: 'dumbbell' },
  },

  lunges: {
    slug: 'lunges',
    title: 'Выпады',
    description: 'Анимация выпада с гантелями: шаг вперёд, оба колена сгибаются, вес распределяется на переднюю ногу.',
    view: 'side',
    muscles: ['quads', 'glutes', 'hamstrings'],
    frames: [
      { hipX: 236, hipY: 189, torso: 3, upper: 4, fore: -4, ...legs(236, 189, 236, 291) },
      {
        hipX: 222,
        hipY: 226,
        torso: 9,
        upper: 4,
        fore: -4,
        ...legs(222, 226, 260, 291),
        ...rearLeg(222, 226, 172, 284),
        rearHeelLift: 8,
      },
    ],
    phases: [
      { title: 'Шаг и опускание', cue: 'Вдох · шаг вперёд, вес на переднюю ногу' },
      { title: 'Подъём', cue: 'Выдох · толчок передней стопой' },
    ],
    durations: [1750, 1550],
    hold: 550,
    equipment: { kind: 'dumbbell' },
  },

  'romanian-deadlift': {
    slug: 'romanian-deadlift',
    title: 'Румынская тяга',
    description: 'Анимация румынской тяги со штангой: таз уходит назад, спина остаётся нейтральной, гриф скользит вдоль ног.',
    view: 'side',
    muscles: ['hamstrings', 'glutes', 'lowerBack'],
    frames: [
      { hipX: 248, hipY: 189, torso: 4, upper: 2, fore: -2, ...legs(248, 189, 248, 291) },
      { hipX: 206, hipY: 204, torso: 72, upper: 0, fore: 0, ...legs(206, 204, 248, 291) },
    ],
    phases: [
      { title: 'Опускание', cue: 'Вдох · таз назад, спина нейтральная' },
      { title: 'Подъём', cue: 'Выдох · разгибание таза, гриф вдоль ног' },
    ],
    durations: [1850, 1550],
    hold: 550,
    equipment: { kind: 'barbell', anchor: 'hands' },
  },

  'dumbbell-rdl': {
    slug: 'dumbbell-rdl',
    title: 'Румынская тяга с гантелями',
    description: 'Анимация румынской тяги с гантелями: наклон через таз, гантели скользят вдоль бёдер, спина нейтральная.',
    view: 'side',
    muscles: ['hamstrings', 'glutes', 'lowerBack', 'core'],
    frames: [
      { hipX: 248, hipY: 189, torso: 4, upper: 2, fore: -2, ...legs(248, 189, 248, 291) },
      { hipX: 206, hipY: 204, torso: 72, upper: 0, fore: 0, ...legs(206, 204, 248, 291) },
    ],
    phases: [
      { title: 'Опускание', cue: 'Вдох · таз назад, гантели у ног' },
      { title: 'Подъём', cue: 'Выдох · ягодичные и задняя поверхность бедра' },
    ],
    durations: [1850, 1550],
    hold: 550,
    equipment: { kind: 'dumbbell' },
  },

  'conventional-deadlift': {
    slug: 'conventional-deadlift',
    title: 'Классическая становая тяга',
    description: 'Анимация становой тяги: штанга снимается с пола за счёт ног и разгибания таза, спина сохраняет нейтральное положение.',
    view: 'side',
    muscles: ['glutes', 'hamstrings', 'lowerBack', 'quads'],
    frames: [
      { hipX: 198, hipY: 232.5, torso: 65, upper: 0, fore: 0, ...legs(198, 232.5, 234, 291) },
      { hipX: 234, hipY: 189, torso: 4, upper: 2, fore: -2, ...legs(234, 189, 234, 291) },
    ],
    phases: [
      { title: 'Подъём', cue: 'Выдох · ноги отталкиваются, спина нейтральна' },
      { title: 'Опускание', cue: 'Вдох · таз назад, гриф скользит по ногам' },
    ],
    durations: [1950, 1750],
    hold: 600,
    equipment: { kind: 'barbell', anchor: 'hands' },
  },

  'standing-calf-raise': {
    slug: 'standing-calf-raise',
    title: 'Подъём на носки стоя',
    description: 'Анимация подъёма на носки стоя: пятки поднимаются максимально высоко, пауза в верхней точке, затем медленное опускание до растяжения икр.',
    view: 'side',
    muscles: ['calves'],
    frames: [
      { hipX: 236, hipY: 189, torso: 3, upper: 6, fore: -4, ...legs(236, 189, 236, 291) },
      { hipX: 238, hipY: 176, torso: 2, upper: 6, fore: -4, heelLift: 13.5, ...legs(238, 176, 238, 278) },
    ],
    phases: [
      { title: 'Подъём на носки', cue: 'Выдох · полная амплитуда, пауза сверху' },
      { title: 'Опускание', cue: 'Вдох · пятки медленно вниз' },
    ],
    durations: [1100, 1600],
    hold: 600,
    equipment: { kind: 'dumbbell' },
  },

  'glute-bridge': {
    slug: 'glute-bridge',
    title: 'Ягодичный мостик',
    description: 'Анимация ягодичного мостика: лёжа на спине с согнутыми ногами таз поднимается вверх за счёт ягодичных, рёбра не раскрываются.',
    view: 'side',
    muscles: ['glutes', 'hamstrings', 'core'],
    frames: [
      { hipX: 262, hipY: 286, torso: -90, upper: 80, fore: 95, head: 0, ...legs(262, 286, 322, 291) },
      { hipX: 251.5, hipY: 252.7, torso: -125, upper: 80, fore: 95, head: 34, ...legs(251.5, 252.7, 322, 291) },
    ],
    phases: [
      { title: 'Подъём таза', cue: 'Выдох · ягодичные, рёбра не раскрываются' },
      { title: 'Опускание', cue: 'Вдох · таз на пол, без прогиба' },
    ],
    durations: [1450, 1550],
    hold: 540,
    equipment: { kind: 'none' },
  },

  /* ------------------------------------------------------------------ ГРУДЬ */

  'bench-press': {
    slug: 'bench-press',
    title: 'Жим штанги лёжа',
    description: 'Анимация жима штанги лёжа: лопатки сведены, гриф опускается к середине груди и выжимается вверх по небольшой дуге.',
    view: 'side',
    muscles: ['chest', 'triceps', 'frontDelts'],
    frames: [
      { hipX: 292, hipY: 226, torso: -90, thigh: 62, shin: -36, upper: 168, fore: 178 },
      { hipX: 292, hipY: 226, torso: -90, thigh: 62, shin: -36, upper: 59.5, fore: 208 },
    ],
    phases: [
      { title: 'Опускание', cue: 'Вдох · гриф к середине груди' },
      { title: 'Подъём', cue: 'Выдох · лопатки сведены' },
    ],
    durations: [1650, 1400],
    hold: 520,
    equipment: { kind: 'barbell', anchor: 'hands' },
    props: [{ type: 'bench', x: 262, y: 240, width: 176 }],
    guides: [{ type: 'v', at: 240, from: 96, to: 236, label: 'над плечом' }],
  },

  'push-ups': {
    slug: 'push-ups',
    title: 'Отжимания',
    description: 'Анимация отжиманий: корпус и ноги образуют одну линию, локти уходят назад, грудь опускается к полу.',
    view: 'side',
    muscles: ['chest', 'triceps', 'frontDelts', 'core'],
    frames: [
      { hipX: 247.2, hipY: 249.1, torso: 65.5, thigh: -65.5, shin: -65.5, upper: 0, fore: 0 },
      { hipX: 253.6, hipY: 267, torso: 75.9, thigh: -76.3, shin: -76.3, upper: -62.9, fore: 39.8 },
    ],
    phases: [
      { title: 'Опускание', cue: 'Вдох · корпус одной линией, локти назад' },
      { title: 'Подъём', cue: 'Выдох · лопатки от пола' },
    ],
    durations: [1550, 1350],
    hold: 520,
    equipment: { kind: 'none' },
  },

  /* ------------------------------------------------------------------ СПИНА */

  'pull-ups': {
    slug: 'pull-ups',
    title: 'Подтягивания',
    description: 'Анимация подтягиваний: из виса руки сгибаются, локти идут вниз, подбородок поднимается выше перекладины.',
    view: 'front',
    stance: 'stand',
    muscles: ['lats', 'biceps', 'upperBack'],
    frames: [
      { hipX: 240, hipY: 170, handX: 34, handY: 54, kneeOut: 1 },
      { hipX: 240, hipY: 116, handX: 35, handY: 54, kneeOut: 1 },
    ],
    phases: [
      { title: 'Подъём', cue: 'Выдох · локти вниз, лопатки к корпусу' },
      { title: 'Опускание', cue: 'Вдох · полная амплитуда без рывков' },
    ],
    durations: [1550, 1650],
    hold: 560,
    equipment: { kind: 'none' },
    props: [{ type: 'pullupBar', x1: 92, x2: 388, y: 54 }],
  },

  'lat-pulldown': {
    slug: 'lat-pulldown',
    title: 'Тяга верхнего блока',
    description: 'Анимация тяги верхнего блока: сидя на тренажёре, гриф опускается к верху груди за счёт сведения лопаток и опускания локтей, корпус слегка отклоняется назад.',
    view: 'side',
    muscles: ['lats', 'biceps', 'upperBack'],
    frames: [
      { hipX: 226, hipY: 236, torso: -4, thigh: 85, shin: 5, upper: 150, fore: 160 },
      { hipX: 226, hipY: 236, torso: -12, thigh: 85, shin: 5, upper: 34, fore: 174 },
    ],
    phases: [
      { title: 'Тяга', cue: 'Выдох · локти вниз, лопатки к корпусу' },
      { title: 'Возврат', cue: 'Вдох · полная амплитуда, без раскачки' },
    ],
    durations: [1650, 1650],
    hold: 560,
    equipment: { kind: 'cableHandle' },
    props: [
      { type: 'latSide', top: 14, pulleyX: 244, pulleyY: 32, columnX: 408 },
      { type: 'bench', x: 214, y: 248, width: 86 },
    ],
  },

  'bent-over-row': {
    slug: 'bent-over-row',
    title: 'Тяга штанги в наклоне',
    description: 'Анимация тяги штанги в наклоне: корпус наклонён через таз и неподвижен, гриф поднимается к поясу за счёт локтей и сведения лопаток.',
    view: 'side',
    muscles: ['lats', 'upperBack', 'biceps'],
    frames: [
      { hipX: 226, hipY: 202, torso: 50, upper: 0, fore: 0, ...legs(226, 202, 236, 291) },
      { hipX: 226, hipY: 202, torso: 50, upper: -46.7, fore: 33.8, ...legs(226, 202, 236, 291) },
    ],
    phases: [
      { title: 'Тяга', cue: 'Выдох · гриф к поясу, лопатки сводятся' },
      { title: 'Опускание', cue: 'Вдох · корпус неподвижен' },
    ],
    durations: [1400, 1550],
    hold: 540,
    equipment: { kind: 'barbell', anchor: 'hands' },
  },

  'hanging-leg-raise': {
    slug: 'hanging-leg-raise',
    title: 'Подъём ног в висе',
    description: 'Анимация подъёма ног в висе на перекладине: корпус неподвижен, прямые ноги поднимаются до горизонтали за счёт мышц живота, без раскачки.',
    view: 'side',
    muscles: ['core'],
    frames: [
      { hipX: 240, hipY: 176, torso: 0, thigh: 2, shin: 2, upper: 170, fore: 175, footMode: 'air' },
      { hipX: 240, hipY: 176, torso: 0, thigh: 88, shin: 94, upper: 170, fore: 175, footMode: 'air' },
    ],
    phases: [
      { title: 'Подъём ног', cue: 'Выдох · таз подкручен, без раскачки' },
      { title: 'Опускание', cue: 'Вдох · медленно, корпус неподвижен' },
    ],
    durations: [1950, 2050],
    hold: 560,
    equipment: { kind: 'barEnd' },
    pinFeet: false,
  },

  /* ------------------------------------------------------------------ ПЛЕЧИ */

  'overhead-press': {
    slug: 'overhead-press',
    title: 'Жим штанги стоя',
    description: 'Анимация жима штанги стоя: гриф поднимается от плеч вверх над серединой стопы, корпус остаётся жёстким.',
    view: 'side',
    muscles: ['frontDelts', 'sideDelts', 'triceps', 'core'],
    frames: [
      { hipX: 234, hipY: 189, torso: 2, upper: 15, fore: 168, ...legs(234, 189, 234, 291) },
      { hipX: 234, hipY: 189, torso: 1, upper: 170, fore: 184, ...legs(234, 189, 234, 291) },
    ],
    phases: [
      { title: 'Жим вверх', cue: 'Выдох · гриф над серединой стопы' },
      { title: 'Опускание', cue: 'Вдох · гриф к плечам, корпус жёсткий' },
    ],
    durations: [1550, 1750],
    hold: 560,
    equipment: { kind: 'barbell', anchor: 'hands' },
    guides: [{ type: 'v', at: 244, from: 44, to: 298, label: 'над стопой', labelAt: 'bottom' }],
  },

  'lateral-raise': {
    slug: 'lateral-raise',
    title: 'Подъёмы гантелей в стороны',
    description: 'Анимация подъёмов гантелей в стороны: руки поднимаются через стороны до уровня плеч, локти чуть согнуты, плечи опущены.',
    view: 'front',
    stance: 'stand',
    muscles: ['sideDelts', 'traps'],
    frames: [
      { hipX: 240, hipY: 190, handX: 25, handY: 205.5, kneeOut: 2 },
      { hipX: 240, hipY: 190, handX: 88, handY: 137, kneeOut: 2 },
    ],
    phases: [
      { title: 'Подъём', cue: 'Выдох · локти ведут, плечи опущены' },
      { title: 'Опускание', cue: 'Вдох · под контролем, без рывков' },
    ],
    durations: [1550, 1650],
    hold: 520,
    equipment: { kind: 'dumbbells' },
  },

  /* ------------------------------------------------------------------ РУКИ */

  'barbell-curl': {
    slug: 'barbell-curl',
    title: 'Подъём штанги на бицепс',
    description: 'Анимация подъёма штанги на бицепс: локти остаются у корпуса, гриф поднимается по дуге к плечам и опускается до полного разгибания.',
    view: 'side',
    muscles: ['biceps', 'forearms'],
    frames: [
      { hipX: 236, hipY: 189, torso: 3, upper: 8, fore: 8, ...legs(236, 189, 236, 291) },
      { hipX: 236, hipY: 189, torso: 3, upper: 6, fore: 150, ...legs(236, 189, 236, 291) },
    ],
    phases: [
      { title: 'Подъём', cue: 'Выдох · локти на месте, без раскачки' },
      { title: 'Опускание', cue: 'Вдох · медленно, до полного разгибания' },
    ],
    durations: [1400, 1650],
    hold: 500,
    equipment: { kind: 'barbell', anchor: 'hands' },
  },

  'hammer-curl': {
    slug: 'hammer-curl',
    title: 'Молотковые сгибания с гантелями',
    description: 'Анимация молотковых сгибаний: гантели удерживаются нейтральным хватом, локти прижаты к корпусу, подъём идёт по дуге к плечам.',
    view: 'side',
    muscles: ['biceps', 'forearms'],
    frames: [
      { hipX: 236, hipY: 189, torso: 3, upper: 8, fore: 8, ...legs(236, 189, 236, 291) },
      { hipX: 236, hipY: 189, torso: 3, upper: 6, fore: 150, ...legs(236, 189, 236, 291) },
    ],
    phases: [
      { title: 'Подъём', cue: 'Выдох · нейтральный хват, локти на месте' },
      { title: 'Опускание', cue: 'Вдох · контроль на опускании' },
    ],
    durations: [1400, 1650],
    hold: 500,
    equipment: { kind: 'dumbbell' },
  },

  'cable-triceps-pushdown': {
    slug: 'cable-triceps-pushdown',
    title: 'Разгибания на трицепс на блоке',
    description: 'Анимация разгибаний на трицепс на блоке: локти прижаты к корпусу, рукоять опускается вниз до полного разгибания предплечий и возвращается под контролем.',
    view: 'side',
    muscles: ['triceps', 'forearms'],
    frames: [
      { hipX: 270, hipY: 189, torso: 6, upper: 10, fore: 126, ...legs(270, 189, 270, 291) },
      { hipX: 270, hipY: 189, torso: 6, upper: 14, fore: 6, ...legs(270, 189, 270, 291) },
    ],
    phases: [
      { title: 'Разгибание', cue: 'Выдох · локти прижаты, до полного разгибания' },
      { title: 'Возврат', cue: 'Вдох · контроль, без раскачки' },
    ],
    durations: [1350, 1600],
    hold: 500,
    equipment: { kind: 'cableHandle' },
    props: [{ type: 'cableTower', x: 338, top: 16, pulleyX: 294, pulleyY: 36 }],
  },

  /* ------------------------------------------------------------------ КОР */

  plank: {
    slug: 'plank',
    title: 'Планка',
    description: 'Анимация планки на предплечьях: корпус и ноги образуют одну линию от макушки до пяток, поясница не провисает, дыхание ровное.',
    view: 'side',
    muscles: ['core', 'glutes', 'frontDelts'],
    frames: [
      { hipX: 261.25, hipY: 270, torso: 78.1, upper: 0, fore: 90, ...legs(261.25, 270, 161.4, 291) },
      { hipX: 261.44, hipY: 270.86, torso: 77.2, upper: 0, fore: 90, ...legs(261.44, 270.86, 161.4, 291) },
    ],
    phases: [
      { title: 'Удержание', cue: 'Дыхание ровное · поясница не провисает' },
      { title: 'Контроль', cue: 'Таз чуть подкручен · рёбра сведены' },
    ],
    durations: [2400, 2400],
    hold: 200,
    equipment: { kind: 'none' },
  },

  crunch: {
    slug: 'crunch',
    title: 'Скручивания',
    description: 'Анимация скручиваний: лёжа на спине с согнутыми ногами лопатки отрываются от пола за счёт скручивания корпуса, поясница остаётся прижатой.',
    view: 'side',
    muscles: ['core'],
    frames: [
      { hipX: 280, hipY: 286, torso: -90, upper: -79.3, fore: 133.4, ...legs(280, 286, 330, 291) },
      { hipX: 280, hipY: 286, torso: -50, upper: -79.3, fore: 133.4, ...legs(280, 286, 330, 291) },
    ],
    phases: [
      { title: 'Скручивание', cue: 'Выдох · лопатки от пола, поясница прижата' },
      { title: 'Опускание', cue: 'Вдох · медленно, без рывка руками' },
    ],
    durations: [1400, 1550],
    hold: 520,
    equipment: { kind: 'none' },
  },
};
