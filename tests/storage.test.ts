import { describe, expect, it } from 'vitest';
import {
  DATA_VERSION,
  STORAGE_KEY,
  defaultData,
  estimateOneRM,
  exportData,
  parseImport,
  personalRecords,
  startOfWeekISO,
  todayISO,
  uid,
  validateData,
  weeklySummaries,
  workoutSetsCount,
  workoutVolume,
  type AppData,
  type Workout,
} from '../src/lib/storage';
import { PRESCRIPTIONS, TEMPLATES, prescribe } from '../src/lib/templates';

function sampleSet(weight: number, reps: number, rpe: number | null = null) {
  return { id: uid('set'), weight, reps, rpe };
}

function sampleWorkout(date: string, title = 'Верх A'): Workout {
  return {
    id: uid('w'),
    date,
    title,
    programId: null,
    programDayId: null,
    notes: 'тестовая заметка',
    createdAt: `${date}T10:00:00.000Z`,
    exercises: [
      {
        id: uid('we'),
        exerciseSlug: 'bench-press',
        name: 'Жим штанги лёжа',
        sets: [sampleSet(80, 8), sampleSet(85, 5, 8.5)],
      },
      {
        id: uid('we'),
        exerciseSlug: 'pull-ups',
        name: 'Подтягивания',
        sets: [sampleSet(0, 10), sampleSet(10, 6)],
      },
    ],
  };
}

function sampleData(): AppData {
  const data = defaultData();
  data.programs.push({
    id: 'prog_1',
    name: 'Тестовая программа',
    goal: 'mass',
    daysPerWeek: 1,
    level: 'beginner',
    createdAt: '2026-12-18T00:00:00.000Z',
    updatedAt: '2026-12-18T00:00:00.000Z',
    days: [
      {
        id: 'day_1',
        name: 'День 1',
        exercises: [
          { id: 'pe_1', exerciseSlug: 'barbell-squat', name: 'Присед со штангой', sets: 3, reps: '6–10', restSec: 150 },
        ],
      },
    ],
  });
  data.activeProgramId = 'prog_1';
  data.workouts.push(sampleWorkout('2026-12-18'));
  data.bodyWeights.push({ id: 'bw_1', date: '2026-12-18', weightKg: 82.4 });
  return data;
}

describe('локальное хранилище', () => {
  it('ключ и версия зафиксированы', () => {
    expect(STORAGE_KEY).toBe('ironsport:data:v1');
    expect(DATA_VERSION).toBe(1);
    expect(defaultData().version).toBe(1);
  });

  it('экспорт и импорт корректных данных проходят без ошибок', () => {
    const data = sampleData();
    const result = parseImport(exportData(data));
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.data).toEqual(data);
  });

  it('отклоняет битый JSON', () => {
    const result = parseImport('{ not json');
    expect(result.ok).toBe(false);
    expect(result.errors[0]).toMatch(/корректным JSON/);
  });

  it('отклоняет чужую версию данных', () => {
    const result = validateData({ ...defaultData(), version: 2 });
    expect(result.ok).toBe(false);
    expect(result.errors[0]).toMatch(/версия/i);
  });

  it('отклоняет данные, где не тот тип полей', () => {
    const data = sampleData() as unknown as Record<string, unknown>;
    data.workouts = 'много';
    const result = validateData(data);
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/workouts/);
  });

  it('ловит некорректную дату тренировки', () => {
    const data = sampleData();
    data.workouts[0].date = '18.12.2026';
    const result = validateData(data);
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/ГГГГ-ММ-ДД/);
  });

  it('ловит отрицательный вес в подходе', () => {
    const data = sampleData();
    data.workouts[0].exercises[0].sets[0].weight = -10;
    const result = validateData(data);
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/вес/i);
  });

  it('ловит RPE вне диапазона', () => {
    const data = sampleData();
    data.workouts[0].exercises[0].sets[0].rpe = 12;
    const result = validateData(data);
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/RPE/);
  });

  it('ловит активную программу, которой нет', () => {
    const data = sampleData();
    data.activeProgramId = 'prog_missing';
    const result = validateData(data);
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/activeProgramId/);
  });

  it('ловит повторяющиеся id', () => {
    const data = sampleData();
    data.workouts.push({ ...data.workouts[0] });
    const result = validateData(data);
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/повторяющийся id/i);
  });

  it('ловит ссылку тренировки на несуществующую программу', () => {
    const data = sampleData();
    data.workouts[0].programId = 'nope';
    const result = validateData(data);
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/несуществующую программу/);
  });

  it('ограничивает длину названий и отсутствие id', () => {
    const data = sampleData();
    data.programs[0].id = '';
    (data.programs[0] as unknown as Record<string, unknown>).name = 'x';
    const result = validateData(data);
    expect(result.ok).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(2);
  });

  it('подставляет настройки по умолчанию, если их нет', () => {
    const data = sampleData() as unknown as Record<string, unknown>;
    delete data.settings;
    const result = validateData(data);
    expect(result.ok).toBe(true);
    expect(result.data?.settings).toEqual({ defaultRestSec: 90, soundEnabled: true, vibrationEnabled: true });
  });

  it('принимает пустые данные', () => {
    const result = validateData(JSON.parse(exportData(defaultData())));
    expect(result.ok).toBe(true);
    expect(result.data?.programs).toEqual([]);
  });

  it('не падает на не-объекте', () => {
    expect(validateData(null).ok).toBe(false);
    expect(validateData([]).ok).toBe(false);
    expect(validateData('строка').ok).toBe(false);
  });
});

describe('метрики тренировок', () => {
  it('считает объём и подходы', () => {
    const workout = sampleWorkout('2026-12-18');
    expect(workoutVolume(workout)).toBe(80 * 8 + 85 * 5 + 0 * 10 + 10 * 6);
    expect(workoutSetsCount(workout)).toBe(4);
  });

  it('оценивает 1ПМ', () => {
    expect(estimateOneRM(100, 1)).toBe(100);
    expect(estimateOneRM(100, 5)).toBeCloseTo(116.67, 1);
    expect(estimateOneRM(0, 5)).toBe(0);
    expect(estimateOneRM(100, 0)).toBe(0);
  });

  it('находит личные рекорды по оценке 1ПМ', () => {
    const w1 = sampleWorkout('2026-12-10');
    const w2 = sampleWorkout('2026-12-17');
    w2.exercises[0].sets.push(sampleSet(90, 5));
    w2.exercises[1].sets.push(sampleSet(25, 5));
    const records = personalRecords([w1, w2]);
    const bench = records.find((r) => r.exerciseSlug === 'bench-press');
    const pullups = records.find((r) => r.exerciseSlug === 'pull-ups');
    expect(bench?.weight).toBe(90);
    expect(bench?.reps).toBe(5);
    expect(bench?.oneRM).toBe(105);
    expect(bench?.date).toBe('2026-12-17');
    expect(pullups?.weight).toBe(25);
    // Подходы с нулевым весом не считаются рекордом
    expect(pullups?.reps).toBe(5);
  });

  it('игнорирует подходы без веса или повторений в рекордах', () => {
    const workout = sampleWorkout('2026-12-18');
    workout.exercises = [{ id: 'x', exerciseSlug: 'push-ups', name: 'Отжимания', sets: [sampleSet(0, 20)] }];
    expect(personalRecords([workout])).toEqual([]);
  });

  it('группирует объём по неделям (понедельник — начало)', () => {
    expect(startOfWeekISO(new Date(2026, 11, 16))).toBe('2026-12-14'); // среда → понедельник
    expect(startOfWeekISO(new Date(2026, 11, 20))).toBe('2026-12-14'); // воскресенье → тот же понедельник
    expect(startOfWeekISO(new Date(2026, 11, 21))).toBe('2026-12-21'); // следующий понедельник

    const now = new Date(2026, 11, 23);
    const workouts = [sampleWorkout('2026-12-21'), sampleWorkout('2026-12-22'), sampleWorkout('2026-12-14'), sampleWorkout('2026-11-01')];
    const weeks = weeklySummaries(workouts, 4, now);
    expect(weeks.length).toBe(4);
    const last = weeks[weeks.length - 1];
    expect(last.weekStart).toBe('2026-12-21');
    expect(last.workouts).toBe(2);
    expect(last.volume).toBe(workoutVolume(workouts[0]) * 2);
    expect(weeks[weeks.length - 2].workouts).toBe(1);
    expect(weeks.reduce((sum, w) => sum + w.workouts, 0)).toBe(3);
  });

  it('todayISO возвращает локальную дату в формате ГГГГ-ММ-ДД', () => {
    expect(todayISO(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('шаблоны программ', () => {
  it('новичкам снижает число подходов на один, но не ниже двух', () => {
    const beginner = prescribe('mass', 'main', 'beginner');
    const intermediate = prescribe('mass', 'main', 'intermediate');
    expect(intermediate.sets).toBe(PRESCRIPTIONS.mass.main.sets);
    expect(beginner.sets).toBe(intermediate.sets - 1);
    expect(beginner.reps).toBe(intermediate.reps);
    expect(prescribe('mass', 'accessory', 'beginner').sets).toBeGreaterThanOrEqual(2);
  });

  it('во всех шаблонах есть дни, упражнения и корректные типы', () => {
    expect(TEMPLATES.length).toBe(3);
    for (const template of TEMPLATES) {
      expect(template.days.length).toBe(template.daysPerWeek);
      for (const day of template.days) {
        expect(day.exercises.length).toBeGreaterThanOrEqual(4);
        for (const exercise of day.exercises) {
          expect(['main', 'accessory']).toContain(exercise.kind);
          expect(exercise.slug).toMatch(/^[a-z0-9-]+$/);
        }
      }
    }
  });
});
