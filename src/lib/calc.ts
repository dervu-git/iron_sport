/** Чистые расчёты IRON.SPORT: покрыты тестами в tests/. */

export interface OneRepMaxResult {
  weight: number;
  reps: number;
  oneRM: number;
}

export function roundTo(value: number, step = 0.5): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value / step) * step;
}

/** Оценка одноповторного максимума по формуле Эпли. Для 1 повтора возвращает сам вес. */
export function oneRepMax(weight: number, reps: number): number {
  if (!Number.isFinite(weight) || weight <= 0) return 0;
  if (!Number.isFinite(reps) || reps < 1) return 0;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

export interface PercentRow {
  percent: number;
  weight: number;
  repsHint: string;
}

const REP_HINTS: Record<number, string> = {
  100: '1',
  95: '1–2',
  90: '3–4',
  85: '5–6',
  80: '7–8',
  75: '9–10',
  70: '11–12',
  65: '13–15',
  60: '15–18',
  55: '18–20',
  50: '20+',
};

export function percentTable(oneRM: number, step = 5): PercentRow[] {
  if (!Number.isFinite(oneRM) || oneRM <= 0) return [];
  const rows: PercentRow[] = [];
  for (let percent = 95; percent >= 50; percent -= step) {
    rows.push({
      percent,
      weight: Math.round(((oneRM * percent) / 100) * 2) / 2,
      repsHint: REP_HINTS[percent] ?? '—',
    });
  }
  return rows;
}

/* ---------- Калькулятор блинов ---------- */

export const PLATE_SIZES = [25, 20, 15, 10, 5, 2.5, 1.25, 0.5] as const;

export interface PlateResult {
  target: number;
  bar: number;
  perSideTarget: number;
  perSidePlates: number[];
  addedPerSide: number;
  total: number;
  remainder: number;
  achievable: boolean;
}

function toGrams(value: number): number {
  return Math.round(value * 100);
}

/**
 * Жадный подбор блинов на одну сторону с учётом доступного количества пар.
 * @param available количество пар каждого номинала на сторону (по умолчанию без ограничений)
 */
export function calculatePlates(
  target: number,
  bar = 20,
  available?: Partial<Record<number, number>>,
): PlateResult {
  const targetG = toGrams(Math.max(0, target));
  const barG = toGrams(Math.max(0, bar));
  const perSideG = Math.max(0, Math.floor((targetG - barG) / 2));
  const perSidePlates: number[] = [];
  let remaining = perSideG;

  for (const size of PLATE_SIZES) {
    const sizeG = toGrams(size);
    const maxCount = available && available[size] != null ? Math.max(0, Math.floor(available[size] ?? 0)) : Infinity;
    let count = Math.min(maxCount, Math.floor(remaining / sizeG));
    while (count > 0) {
      perSidePlates.push(size);
      remaining -= sizeG;
      count -= 1;
    }
  }

  const addedPerSideG = perSideG - remaining;
  const remainderG = Math.max(0, targetG - barG) - addedPerSideG * 2;
  const totalG = barG + addedPerSideG * 2;

  return {
    target: targetG / 100,
    bar: barG / 100,
    perSideTarget: perSideG / 100,
    perSidePlates,
    addedPerSide: addedPerSideG / 100,
    total: totalG / 100,
    remainder: remainderG / 100,
    achievable: remainderG === 0,
  };
}

/* ---------- КБЖУ ---------- */

export type Sex = 'male' | 'female';
export type ActivityKey = 'sedentary' | 'light' | 'moderate' | 'high' | 'athlete';
export type GoalKey = 'cut' | 'keep' | 'mass';

export const ACTIVITY_LEVELS: Record<ActivityKey, { label: string; factor: number; hint: string }> = {
  sedentary: { label: 'Минимальная', factor: 1.2, hint: 'Сидячая работа, без тренировок' },
  light: { label: 'Низкая', factor: 1.375, hint: '1–3 тренировки в неделю' },
  moderate: { label: 'Средняя', factor: 1.55, hint: '3–5 тренировок в неделю' },
  high: { label: 'Высокая', factor: 1.725, hint: '6–7 тренировок в неделю' },
  athlete: { label: 'Очень высокая', factor: 1.9, hint: 'Тяжёлый физический труд или 2 тренировки в день' },
};

export interface CalorieInput {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: ActivityKey;
  goal: GoalKey;
}

export interface CalorieResult {
  bmr: number;
  tdee: number;
  targetKcal: number;
  rangeLow: number;
  rangeHigh: number;
  protein: { low: number; high: number };
  fat: { low: number; high: number };
  carbs: { low: number; high: number };
  warnings: string[];
}

/** Формула Миффлина — Сан Жеора (1990). */
export function mifflinStJeor(sex: Sex, weightKg: number, heightCm: number, age: number): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex === 'male' ? base + 5 : base - 161;
}

export function validateCalorieInput(input: CalorieInput): string[] {
  const errors: string[] = [];
  if (!Number.isFinite(input.age) || input.age < 14 || input.age > 100) errors.push('Возраст должен быть от 14 до 100 лет.');
  if (!Number.isFinite(input.heightCm) || input.heightCm < 120 || input.heightCm > 230) errors.push('Рост должен быть от 120 до 230 см.');
  if (!Number.isFinite(input.weightKg) || input.weightKg < 35 || input.weightKg > 300) errors.push('Вес должен быть от 35 до 300 кг.');
  return errors;
}

export function calorieTarget(input: CalorieInput): CalorieResult {
  const bmr = mifflinStJeor(input.sex, input.weightKg, input.heightCm, input.age);
  const factor = ACTIVITY_LEVELS[input.activity]?.factor ?? 1.55;
  const tdee = bmr * factor;

  let targetKcal = tdee;
  let rangePct = 0.07;
  if (input.goal === 'cut') {
    targetKcal = tdee * 0.85;
    rangePct = 0.08;
  } else if (input.goal === 'mass') {
    targetKcal = tdee * 1.1;
    rangePct = 0.08;
  }

  const proteinLowPerKg = input.goal === 'cut' ? 1.8 : 1.6;
  const proteinHighPerKg = input.goal === 'cut' ? 2.4 : 2.2;
  const protein = { low: Math.round(input.weightKg * proteinLowPerKg), high: Math.round(input.weightKg * proteinHighPerKg) };

  const fatLowPerKg = 0.8;
  const fatHighPerKg = 1.0;
  const fat = { low: Math.round(input.weightKg * fatLowPerKg), high: Math.round(input.weightKg * fatHighPerKg) };

  const kcalLow = targetKcal * (1 - rangePct);
  const kcalHigh = targetKcal * (1 + rangePct);
  const carbs = {
    low: Math.max(0, Math.round((kcalLow - protein.high * 4 - fat.high * 9) / 4)),
    high: Math.max(0, Math.round((kcalHigh - protein.low * 4 - fat.low * 9) / 4)),
  };

  const warnings: string[] = [];
  const bmi = input.weightKg / (input.heightCm / 100) ** 2;
  if (bmi < 18.5) warnings.push('ИМТ ниже 18,5: дефицит калорий и ограничения в питании лучше обсуждать с врачом или диетологом.');
  if (input.goal === 'cut' && bmi < 20) warnings.push('При невысоком ИМТ агрессивная сушка не нужна и может навредить.');
  if (input.age < 18) warnings.push('Для подростков нормы рассчитываются с учётом роста и развития — нужна консультация врача.');

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    targetKcal: Math.round(targetKcal),
    rangeLow: Math.round(kcalLow),
    rangeHigh: Math.round(kcalHigh),
    protein,
    fat,
    carbs,
    warnings,
  };
}

/* ---------- Время ---------- */

export function formatTime(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
