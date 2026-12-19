import { describe, expect, it } from 'vitest';
import {
  ACTIVITY_LEVELS,
  calorieTarget,
  calculatePlates,
  formatTime,
  mifflinStJeor,
  oneRepMax,
  percentTable,
  validateCalorieInput,
} from '../src/lib/calc';

describe('Калькулятор 1ПМ', () => {
  it('для одного повторения возвращает рабочий вес', () => {
    expect(oneRepMax(120, 1)).toBe(120);
  });

  it('считает по формуле Эпли для 5 повторений', () => {
    expect(oneRepMax(100, 5)).toBeCloseTo(116.6667, 3);
  });

  it('возвращает 0 при некорректных данных', () => {
    expect(oneRepMax(0, 5)).toBe(0);
    expect(oneRepMax(-50, 5)).toBe(0);
    expect(oneRepMax(100, 0)).toBe(0);
    expect(oneRepMax(Number.NaN, 5)).toBe(0);
  });

  it('строит таблицу процентов от 1ПМ', () => {
    const table = percentTable(100, 5);
    expect(table.length).toBe(10);
    expect(table[0]).toEqual({ percent: 95, weight: 95, repsHint: '1–2' });
    expect(table[table.length - 1].percent).toBe(50);
    expect(table[table.length - 1].weight).toBe(50);
  });

  it('возвращает пустую таблицу для нулевого 1ПМ', () => {
    expect(percentTable(0)).toEqual([]);
  });
});

describe('Калькулятор блинов', () => {
  it('собирает 100 кг на грифе 20 кг', () => {
    const result = calculatePlates(100, 20);
    expect(result.perSidePlates).toEqual([25, 15]);
    expect(result.total).toBe(100);
    expect(result.achievable).toBe(true);
    expect(result.remainder).toBe(0);
  });

  it('поддерживает дробные веса (62,5 кг)', () => {
    const result = calculatePlates(62.5, 20);
    expect(result.perSidePlates).toEqual([20, 1.25]);
    expect(result.total).toBe(62.5);
    expect(result.achievable).toBe(true);
  });

  it('работает без блинов, если цель равна весу грифа', () => {
    const result = calculatePlates(20, 20);
    expect(result.perSidePlates).toEqual([]);
    expect(result.total).toBe(20);
    expect(result.achievable).toBe(true);
  });

  it('учитывает нехватку блинов и возвращает остаток', () => {
    const result = calculatePlates(140, 20, { 25: 1, 20: 1, 15: 1, 10: 1, 5: 1, 2.5: 1, 1.25: 1 });
    expect(result.perSidePlates).toEqual([25, 20, 15]);
    expect(result.total).toBe(140);
    expect(result.achievable).toBe(true);

    const short = calculatePlates(140, 20, { 25: 0, 20: 1, 15: 1, 10: 1, 5: 1, 2.5: 1, 1.25: 0, 0.5: 0 });
    expect(short.perSidePlates).toEqual([20, 15, 10, 5, 2.5]);
    expect(short.addedPerSide).toBe(52.5);
    expect(short.total).toBe(125);
    expect(short.remainder).toBe(15);
    expect(short.achievable).toBe(false);
  });

  it('не уходит в минус, если цель легче грифа', () => {
    const result = calculatePlates(10, 20);
    expect(result.perSidePlates).toEqual([]);
    expect(result.perSideTarget).toBe(0);
  });

  it('корректно обрабатывает шаг 1,25 и 0,5', () => {
    expect(calculatePlates(41, 20).perSidePlates).toEqual([10, 0.5]);
    expect(calculatePlates(47.5, 20).perSidePlates).toEqual([10, 2.5, 1.25]);
    expect(calculatePlates(47.5, 20).achievable).toBe(true);
    expect(calculatePlates(47.4, 20).achievable).toBe(false);
  });

  it('не накапливает ошибки плавающей точки', () => {
    for (const target of [21.25, 33.75, 61.25, 101.25, 142.5, 187.75]) {
      const result = calculatePlates(target, 20);
      if (result.achievable) expect(result.total).toBeCloseTo(target, 6);
    }
  });
});

describe('КБЖУ', () => {
  it('считает BMR по Миффлину — Сан Жеору', () => {
    expect(mifflinStJeor('male', 80, 180, 30)).toBe(1780);
    expect(mifflinStJeor('female', 80, 180, 30)).toBe(1614);
  });

  it('умножает расход на коэффициент активности', () => {
    const result = calorieTarget({ sex: 'male', age: 30, heightCm: 180, weightKg: 80, activity: 'moderate', goal: 'keep' });
    expect(result.bmr).toBe(1780);
    expect(result.tdee).toBe(Math.round(1780 * ACTIVITY_LEVELS.moderate.factor));
    expect(result.targetKcal).toBe(result.tdee);
  });

  it('снижает калории на сушке и повышает на массе', () => {
    const base = { sex: 'male' as const, age: 30, heightCm: 180, weightKg: 80, activity: 'moderate' as const };
    const keep = calorieTarget({ ...base, goal: 'keep' });
    const cut = calorieTarget({ ...base, goal: 'cut' });
    const mass = calorieTarget({ ...base, goal: 'mass' });
    expect(cut.targetKcal).toBeLessThan(keep.targetKcal);
    expect(mass.targetKcal).toBeGreaterThan(keep.targetKcal);
    expect(cut.targetKcal).toBe(Math.round(keep.tdee * 0.85));
    expect(mass.targetKcal).toBe(Math.round(keep.tdee * 1.1));
  });

  it('выдаёт диапазоны БЖУ и согласованные углеводы', () => {
    const result = calorieTarget({ sex: 'female', age: 28, heightCm: 165, weightKg: 60, activity: 'light', goal: 'cut' });
    expect(result.protein.low).toBe(Math.round(60 * 1.8));
    expect(result.protein.high).toBe(Math.round(60 * 2.4));
    expect(result.fat.low).toBe(48);
    expect(result.fat.high).toBe(60);
    expect(result.carbs.low).toBeGreaterThan(0);
    expect(result.carbs.high).toBeGreaterThanOrEqual(result.carbs.low);
    const kcalFromHighCarbs = result.protein.low * 4 + result.fat.low * 9 + result.carbs.high * 4;
    expect(kcalFromHighCarbs).toBeGreaterThan(result.rangeLow * 0.95);
    expect(kcalFromHighCarbs).toBeLessThanOrEqual(result.rangeHigh * 1.05);
  });

  it('предупреждает о низком ИМТ на сушке', () => {
    const result = calorieTarget({ sex: 'female', age: 25, heightCm: 170, weightKg: 52, activity: 'light', goal: 'cut' });
    expect(result.warnings.join(' ')).toMatch(/ИМТ ниже 18,5/);
    expect(result.warnings.join(' ')).toMatch(/агрессивная сушка/i);
  });

  it('валидирует границы полей', () => {
    expect(validateCalorieInput({ sex: 'male', age: 30, heightCm: 180, weightKg: 80, activity: 'keep' as never, goal: 'keep' })).toEqual([]);
    expect(validateCalorieInput({ sex: 'male', age: 10, heightCm: 180, weightKg: 80, activity: 'moderate', goal: 'keep' }).length).toBe(1);
    expect(validateCalorieInput({ sex: 'male', age: 30, heightCm: 260, weightKg: 80, activity: 'moderate', goal: 'keep' }).length).toBe(1);
    expect(validateCalorieInput({ sex: 'male', age: 30, heightCm: 180, weightKg: 10, activity: 'moderate', goal: 'keep' }).length).toBe(1);
  });

  it('форматирует время', () => {
    expect(formatTime(0)).toBe('00:00');
    expect(formatTime(90)).toBe('01:30');
    expect(formatTime(3599.9)).toBe('59:59');
    expect(formatTime(-5)).toBe('00:00');
  });
});
