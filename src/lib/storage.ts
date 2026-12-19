/**
 * Локальное хранилище IRON.SPORT (localStorage).
 * Все данные остаются в браузере пользователя. Формат версионирован,
 * экспорт/импорт — JSON. Аккаунтов, сети и аналитики нет.
 */

export const STORAGE_KEY = 'ironsport:data:v1';
export const DATA_VERSION = 1 as const;

export type ProgramGoal = 'mass' | 'strength' | 'cut' | 'keep';

export const PROGRAM_GOAL_LABELS: Record<ProgramGoal, string> = {
  mass: 'Набор массы',
  strength: 'Сила',
  cut: 'Сушка / рекомпозиция',
  keep: 'Поддержание / здоровье',
};

export interface ProgramExercise {
  id: string;
  exerciseSlug: string;
  name: string;
  sets: number;
  reps: string;
  restSec: number;
  note?: string;
}

export interface ProgramDay {
  id: string;
  name: string;
  exercises: ProgramExercise[];
}

export interface Program {
  id: string;
  name: string;
  goal: ProgramGoal;
  daysPerWeek: number;
  level: 'beginner' | 'intermediate' | 'advanced';
  createdAt: string;
  updatedAt: string;
  days: ProgramDay[];
}

export interface WorkoutSet {
  id: string;
  weight: number;
  reps: number;
  rpe: number | null;
}

export interface WorkoutExercise {
  id: string;
  exerciseSlug: string;
  name: string;
  sets: WorkoutSet[];
}

export interface Workout {
  id: string;
  date: string;
  title: string;
  programId: string | null;
  programDayId: string | null;
  notes: string;
  exercises: WorkoutExercise[];
  createdAt: string;
}

export interface BodyWeightEntry {
  id: string;
  date: string;
  weightKg: number;
}

export interface AppSettings {
  defaultRestSec: number;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
}

export interface AppData {
  version: typeof DATA_VERSION;
  programs: Program[];
  activeProgramId: string | null;
  workouts: Workout[];
  bodyWeights: BodyWeightEntry[];
  settings: AppSettings;
}

export function uid(prefix = 'id'): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}${random}`;
}

export function defaultSettings(): AppSettings {
  return { defaultRestSec: 90, soundEnabled: true, vibrationEnabled: true };
}

export function defaultData(): AppData {
  return {
    version: DATA_VERSION,
    programs: [],
    activeProgramId: null,
    workouts: [],
    bodyWeights: [],
    settings: defaultSettings(),
  };
}

export function todayISO(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/* ---------- Валидация импорта ---------- */

const LIMITS = {
  maxPrograms: 50,
  maxDays: 14,
  maxExercisesPerDay: 40,
  maxSets: 30,
  maxWorkouts: 20000,
  maxBodyWeights: 5000,
  maxText: 4000,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isString(value: unknown, max = LIMITS.maxText): value is string {
  return typeof value === 'string' && value.length <= max;
}

function isIsoDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

export interface ImportResult {
  ok: boolean;
  data?: AppData;
  errors: string[];
}

/** Строгая проверка импортируемого JSON. Возвращает ошибки на русском. */
export function parseImport(raw: string): ImportResult {
  const errors: string[] = [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, errors: ['Файл не является корректным JSON.'] };
  }
  const result = validateData(parsed);
  return result.ok ? result : { ok: false, errors: result.errors };
}

export function validateData(input: unknown): ImportResult {
  const errors: string[] = [];
  if (!isRecord(input)) return { ok: false, errors: ['Ожидался объект с данными IRON.SPORT.'] };
  if (input.version !== DATA_VERSION) {
    return { ok: false, errors: [`Неподдерживаемая версия данных: ${String(input.version ?? '')}. Ожидается версия ${DATA_VERSION}.`] };
  }

  const fail = (message: string) => {
    if (errors.length < 20) errors.push(message);
  };

  const rawPrograms = Array.isArray(input.programs) ? input.programs : (fail('Поле programs должно быть массивом.'), []);
  if (rawPrograms.length > LIMITS.maxPrograms) fail(`Слишком много программ (максимум ${LIMITS.maxPrograms}).`);
  const programs: Program[] = [];
  const programIds = new Set<string>();
  const exerciseIds = new Set<string>();

  rawPrograms.forEach((raw, pi) => {
    const where = `Программа №${pi + 1}`;
    if (!isRecord(raw)) return fail(`${where}: ожидался объект.`);
    if (!isString(raw.id, 80) || !raw.id) return fail(`${where}: отсутствует id.`);
    if (programIds.has(raw.id)) return fail(`${where}: повторяющийся id программы.`);
    programIds.add(raw.id);
    if (!isString(raw.name, 120) || raw.name.trim().length < 2) return fail(`${where}: некорректное название.`);
    if (!['mass', 'strength', 'cut', 'keep'].includes(String(raw.goal))) return fail(`${where}: неизвестная цель.`);
    if (!isFiniteNumber(raw.daysPerWeek) || raw.daysPerWeek < 1 || raw.daysPerWeek > 7) return fail(`${where}: daysPerWeek должен быть от 1 до 7.`);
    if (!['beginner', 'intermediate', 'advanced'].includes(String(raw.level))) return fail(`${where}: неизвестный уровень.`);
    if (!isRecord(raw) || !isString(raw.createdAt, 40)) return fail(`${where}: некорректная дата создания.`);
    const rawDays = Array.isArray(raw.days) ? raw.days : (fail(`${where}: дни должны быть массивом.`), []);
    if (rawDays.length > LIMITS.maxDays) fail(`${where}: слишком много дней.`);

    const days: ProgramDay[] = [];
    const dayIds = new Set<string>();
    rawDays.forEach((rawDay, di) => {
      const dWhere = `${where}, день №${di + 1}`;
      if (!isRecord(rawDay)) return fail(`${dWhere}: ожидался объект.`);
      if (!isString(rawDay.id, 80) || !rawDay.id || dayIds.has(rawDay.id)) return fail(`${dWhere}: некорректный или повторяющийся id.`);
      dayIds.add(rawDay.id as string);
      if (!isString(rawDay.name, 120)) return fail(`${dWhere}: некорректное название дня.`);
      const rawExercises = Array.isArray(rawDay.exercises) ? rawDay.exercises : (fail(`${dWhere}: exercises должен быть массивом.`), []);
      if (rawExercises.length > LIMITS.maxExercisesPerDay) fail(`${dWhere}: слишком много упражнений.`);
      const exercises: ProgramExercise[] = [];
      const localIds = new Set<string>();
      rawExercises.forEach((rawEx, ei) => {
        const eWhere = `${dWhere}, упражнение №${ei + 1}`;
        if (!isRecord(rawEx)) return fail(`${eWhere}: ожидался объект.`);
        if (!isString(rawEx.id, 80) || !rawEx.id || localIds.has(rawEx.id)) return fail(`${eWhere}: некорректный или повторяющийся id.`);
        localIds.add(rawEx.id as string);
        if (exerciseIds.has(rawEx.id as string)) return fail(`${eWhere}: повторяющийся id упражнения.`);
        exerciseIds.add(rawEx.id as string);
        if (!isString(rawEx.exerciseSlug, 80) || !/^[a-z0-9-]+$/.test(rawEx.exerciseSlug)) return fail(`${eWhere}: некорректный слаг упражнения.`);
        if (!isString(rawEx.name, 160) || !rawEx.name.trim()) return fail(`${eWhere}: отсутствует название упражнения.`);
        if (!isFiniteNumber(rawEx.sets) || rawEx.sets < 1 || rawEx.sets > LIMITS.maxSets) return fail(`${eWhere}: число подходов должно быть от 1 до ${LIMITS.maxSets}.`);
        if (!isString(rawEx.reps, 40) || !rawEx.reps.trim()) return fail(`${eWhere}: некорректные повторения.`);
        if (!isFiniteNumber(rawEx.restSec) || rawEx.restSec < 0 || rawEx.restSec > 1800) return fail(`${eWhere}: отдых должен быть от 0 до 1800 секунд.`);
        exercises.push({
          id: rawEx.id,
          exerciseSlug: rawEx.exerciseSlug,
          name: rawEx.name,
          sets: Math.round(rawEx.sets),
          reps: rawEx.reps,
          restSec: Math.round(rawEx.restSec),
        });
      });
      days.push({ id: rawDay.id as string, name: rawDay.name as string, exercises });
    });

    programs.push({
      id: raw.id as string,
      name: raw.name as string,
      goal: raw.goal as ProgramGoal,
      daysPerWeek: Math.round(raw.daysPerWeek as number),
      level: raw.level as Program['level'],
      createdAt: raw.createdAt as string,
      updatedAt: isString(raw.updatedAt, 40) ? (raw.updatedAt as string) : (raw.createdAt as string),
      days,
    });
  });

  let activeProgramId: string | null = null;
  if (input.activeProgramId != null) {
    if (!isString(input.activeProgramId, 80) || !programIds.has(input.activeProgramId)) {
      fail('activeProgramId ссылается на несуществующую программу.');
    } else {
      activeProgramId = input.activeProgramId;
    }
  }

  const rawWorkouts = Array.isArray(input.workouts) ? input.workouts : (fail('Поле workouts должно быть массивом.'), []);
  if (rawWorkouts.length > LIMITS.maxWorkouts) fail('Слишком много тренировок в дневнике.');
  const workouts: Workout[] = [];
  const workoutIds = new Set<string>();
  const setIds = new Set<string>();

  rawWorkouts.forEach((raw, wi) => {
    const where = `Тренировка №${wi + 1}`;
    if (!isRecord(raw)) return fail(`${where}: ожидался объект.`);
    if (!isString(raw.id, 80) || !raw.id || workoutIds.has(raw.id)) return fail(`${where}: некорректный или повторяющийся id.`);
    workoutIds.add(raw.id as string);
    if (!isIsoDate(raw.date)) return fail(`${where}: дата должна быть в формате ГГГГ-ММ-ДД.`);
    if (!isString(raw.title, 160)) return fail(`${where}: некорректный заголовок.`);
    const programId = raw.programId == null ? null : isString(raw.programId, 80) && programIds.has(raw.programId) ? raw.programId : (fail(`${where}: ссылка на несуществующую программу.`), null);
    const programDayId = raw.programDayId == null ? null : isString(raw.programDayId, 80) ? raw.programDayId : null;
    if (!isString(raw.notes, LIMITS.maxText)) return fail(`${where}: слишком длинные заметки.`);
    const rawExercises = Array.isArray(raw.exercises) ? raw.exercises : (fail(`${where}: exercises должен быть массивом.`), []);
    if (rawExercises.length > LIMITS.maxExercisesPerDay) fail(`${where}: слишком много упражнений.`);
    const exercises: WorkoutExercise[] = [];
    const localIds = new Set<string>();
    rawExercises.forEach((rawEx, ei) => {
      const eWhere = `${where}, упражнение №${ei + 1}`;
      if (!isRecord(rawEx)) return fail(`${eWhere}: ожидался объект.`);
      if (!isString(rawEx.id, 80) || !rawEx.id || localIds.has(rawEx.id)) return fail(`${eWhere}: некорректный или повторяющийся id.`);
      localIds.add(rawEx.id as string);
      if (!isString(rawEx.exerciseSlug, 80) || !/^[a-z0-9-]+$/.test(rawEx.exerciseSlug)) return fail(`${eWhere}: некорректный слаг упражнения.`);
      if (!isString(rawEx.name, 160)) return fail(`${eWhere}: отсутствует название упражнения.`);
      const rawSets = Array.isArray(rawEx.sets) ? rawEx.sets : (fail(`${eWhere}: sets должен быть массивом.`), []);
      if (rawSets.length > LIMITS.maxSets) fail(`${eWhere}: слишком много подходов.`);
      const sets: WorkoutSet[] = [];
      rawSets.forEach((rawSet, si) => {
        const sWhere = `${eWhere}, подход №${si + 1}`;
        if (!isRecord(rawSet)) return fail(`${sWhere}: ожидался объект.`);
        if (!isString(rawSet.id, 80) || !rawSet.id || setIds.has(rawSet.id)) return fail(`${sWhere}: некорректный или повторяющийся id.`);
        setIds.add(rawSet.id as string);
        if (!isFiniteNumber(rawSet.weight) || rawSet.weight < 0 || rawSet.weight > 2000) return fail(`${sWhere}: вес должен быть от 0 до 2000 кг.`);
        if (!isFiniteNumber(rawSet.reps) || rawSet.reps < 0 || rawSet.reps > 1000) return fail(`${sWhere}: число повторений должно быть от 0 до 1000.`);
        if (rawSet.rpe != null && (!isFiniteNumber(rawSet.rpe) || rawSet.rpe < 1 || rawSet.rpe > 10)) return fail(`${sWhere}: RPE должен быть от 1 до 10.`);
        sets.push({ id: rawSet.id, weight: rawSet.weight, reps: Math.round(rawSet.reps), rpe: rawSet.rpe == null ? null : (rawSet.rpe as number) });
      });
      exercises.push({ id: rawEx.id, exerciseSlug: rawEx.exerciseSlug, name: rawEx.name, sets });
    });
    workouts.push({
      id: raw.id as string,
      date: raw.date as string,
      title: raw.title as string,
      programId,
      programDayId,
      notes: raw.notes as string,
      exercises,
      createdAt: isString(raw.createdAt, 40) ? (raw.createdAt as string) : new Date().toISOString(),
    });
  });

  const rawWeights = Array.isArray(input.bodyWeights) ? input.bodyWeights : (fail('Поле bodyWeights должно быть массивом.'), []);
  if (rawWeights.length > LIMITS.maxBodyWeights) fail('Слишком много записей веса тела.');
  const bodyWeights: BodyWeightEntry[] = [];
  const weightIds = new Set<string>();
  rawWeights.forEach((raw, i) => {
    const where = `Замер веса №${i + 1}`;
    if (!isRecord(raw)) return fail(`${where}: ожидался объект.`);
    if (!isString(raw.id, 80) || !raw.id || weightIds.has(raw.id)) return fail(`${where}: некорректный или повторяющийся id.`);
    weightIds.add(raw.id as string);
    if (!isIsoDate(raw.date)) return fail(`${where}: дата должна быть в формате ГГГГ-ММ-ДД.`);
    if (!isFiniteNumber(raw.weightKg) || raw.weightKg < 25 || raw.weightKg > 400) return fail(`${where}: вес должен быть от 25 до 400 кг.`);
    bodyWeights.push({ id: raw.id, date: raw.date, weightKg: raw.weightKg });
  });

  const rawSettings = isRecord(input.settings) ? input.settings : {};
  const settings: AppSettings = {
    defaultRestSec: isFiniteNumber(rawSettings.defaultRestSec) && rawSettings.defaultRestSec >= 0 && rawSettings.defaultRestSec <= 1800 ? Math.round(rawSettings.defaultRestSec) : 90,
    soundEnabled: typeof rawSettings.soundEnabled === 'boolean' ? rawSettings.soundEnabled : true,
    vibrationEnabled: typeof rawSettings.vibrationEnabled === 'boolean' ? rawSettings.vibrationEnabled : true,
  };

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    errors: [],
    data: { version: DATA_VERSION, programs, activeProgramId, workouts, bodyWeights, settings },
  };
}

/* ---------- Чтение / запись ---------- */

export function readData(): AppData {
  if (typeof localStorage === 'undefined') return defaultData();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultData();
    const result = validateData(JSON.parse(raw));
    return result.ok && result.data ? result.data : defaultData();
  } catch {
    return defaultData();
  }
}

export function writeData(data: AppData): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Хранилище переполнено или недоступно — молча игнорируем, данные остаются в памяти до перезагрузки.
  }
}

export function exportData(data: AppData): string {
  return JSON.stringify(data, null, 2);
}

export function updateData(mutator: (draft: AppData) => void): AppData {
  const next = readData();
  mutator(next);
  writeData(next);
  return next;
}

/* ---------- Производные метрики ---------- */

export function setVolume(set: WorkoutSet): number {
  return set.weight * set.reps;
}

export function workoutVolume(workout: Workout): number {
  return workout.exercises.reduce((total, exercise) => total + exercise.sets.reduce((sum, set) => sum + setVolume(set), 0), 0);
}

export function workoutSetsCount(workout: Workout): number {
  return workout.exercises.reduce((total, exercise) => total + exercise.sets.length, 0);
}

export function estimateOneRM(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  return reps === 1 ? weight : weight * (1 + reps / 30);
}

export interface PersonalRecord {
  exerciseSlug: string;
  name: string;
  weight: number;
  reps: number;
  oneRM: number;
  date: string;
}

export function personalRecords(workouts: Workout[]): PersonalRecord[] {
  const best = new Map<string, PersonalRecord>();
  for (const workout of workouts) {
    for (const exercise of workout.exercises) {
      for (const set of exercise.sets) {
        if (set.reps <= 0 || set.weight <= 0) continue;
        const oneRM = estimateOneRM(set.weight, set.reps);
        const current = best.get(exercise.exerciseSlug);
        if (!current || oneRM > current.oneRM) {
          best.set(exercise.exerciseSlug, {
            exerciseSlug: exercise.exerciseSlug,
            name: exercise.name,
            weight: set.weight,
            reps: set.reps,
            oneRM: Math.round(oneRM * 10) / 10,
            date: workout.date,
          });
        }
      }
    }
  }
  return [...best.values()].sort((a, b) => b.oneRM - a.oneRM);
}

export interface WeeklySummary {
  weekStart: string;
  workouts: number;
  volume: number;
  sets: number;
}

export function startOfWeekISO(date: Date): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = (d.getDay() + 6) % 7; // понедельник = 0
  d.setDate(d.getDate() - day);
  return todayISO(d);
}

export function weeklySummaries(workouts: Workout[], weeks = 8, now = new Date()): WeeklySummary[] {
  const result: WeeklySummary[] = [];
  for (let i = weeks - 1; i >= 0; i -= 1) {
    const ref = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    ref.setDate(ref.getDate() - i * 7);
    const start = startOfWeekISO(ref);
    const startDate = new Date(`${start}T00:00:00`);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 7);
    const inWeek = workouts.filter((w) => {
      const d = new Date(`${w.date}T00:00:00`);
      return d >= startDate && d < endDate;
    });
    result.push({
      weekStart: start,
      workouts: inWeek.length,
      volume: inWeek.reduce((sum, w) => sum + workoutVolume(w), 0),
      sets: inWeek.reduce((sum, w) => sum + workoutSetsCount(w), 0),
    });
  }
  return result;
}
