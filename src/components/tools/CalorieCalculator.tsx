import { useMemo, useState } from 'react';
import {
  ACTIVITY_LEVELS,
  calorieTarget,
  validateCalorieInput,
  type ActivityKey,
  type CalorieInput,
  type GoalKey,
  type Sex,
} from '../../lib/calc';

const GOALS: { key: GoalKey; label: string; hint: string }[] = [
  { key: 'cut', label: 'Снижение жира', hint: '−15% от расхода' },
  { key: 'keep', label: 'Поддержание', hint: 'около расхода' },
  { key: 'mass', label: 'Набор мышечной массы', hint: '+10% от расхода' },
];

/** Черновик формы: числовые поля хранятся строками, чтобы их можно было полностью стереть. */
interface Draft {
  sex: Sex;
  age: string;
  heightCm: string;
  weightKg: string;
  activity: ActivityKey;
  goal: GoalKey;
}

function parseNumber(raw: string): number {
  if (raw.trim() === '') return Number.NaN;
  return Number(raw.replace(',', '.'));
}

function toInput(draft: Draft): CalorieInput {
  return {
    sex: draft.sex,
    age: parseNumber(draft.age),
    heightCm: parseNumber(draft.heightCm),
    weightKg: parseNumber(draft.weightKg),
    activity: draft.activity,
    goal: draft.goal,
  };
}

export default function CalorieCalculator() {
  const [draft, setDraft] = useState<Draft>({
    sex: 'male',
    age: '30',
    heightCm: '180',
    weightKg: '80',
    activity: 'moderate',
    goal: 'keep',
  });

  const { errors, result } = useMemo(() => {
    const input = toInput(draft);
    const list = validateCalorieInput(input);
    return { errors: list, result: list.length ? null : calorieTarget(input) };
  }, [draft]);

  const update = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="tool">
      <div className="tool__panel">
        <h2 className="tool__h">Параметры</h2>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="calc-sex">Пол</label>
            <select id="calc-sex" className="select" value={draft.sex} onChange={(e) => update('sex', e.target.value as Sex)}>
              <option value="male">Мужской</option>
              <option value="female">Женский</option>
            </select>
            <span className="field__hint">Нужен для формулы Миффлина — Сан Жеора.</span>
          </div>
          <div className="field">
            <label htmlFor="calc-age">Возраст, лет</label>
            <input
              id="calc-age"
              className="input"
              type="number"
              inputMode="numeric"
              min={14}
              max={100}
              placeholder="например, 30"
              value={draft.age}
              aria-invalid={draft.age.trim() === '' ? 'true' : undefined}
              onChange={(e) => update('age', e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="calc-height">Рост, см</label>
            <input
              id="calc-height"
              className="input"
              type="number"
              inputMode="numeric"
              min={120}
              max={230}
              placeholder="например, 180"
              value={draft.heightCm}
              aria-invalid={draft.heightCm.trim() === '' ? 'true' : undefined}
              onChange={(e) => update('heightCm', e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="calc-weight">Вес, кг</label>
            <input
              id="calc-weight"
              className="input"
              type="number"
              inputMode="decimal"
              min={35}
              max={300}
              step={0.1}
              placeholder="например, 80"
              value={draft.weightKg}
              aria-invalid={draft.weightKg.trim() === '' ? 'true' : undefined}
              onChange={(e) => update('weightKg', e.target.value)}
            />
          </div>
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="calc-activity">Уровень активности</label>
            <select id="calc-activity" className="select" value={draft.activity} onChange={(e) => update('activity', e.target.value as ActivityKey)}>
              {(Object.entries(ACTIVITY_LEVELS) as [ActivityKey, (typeof ACTIVITY_LEVELS)[ActivityKey]][]).map(([key, level]) => (
                <option key={key} value={key}>{level.label} (×{level.factor}) — {level.hint}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="filter-group" role="group" aria-label="Цель">
          <span className="filter-group__label">Цель</span>
          <div className="chip-row">
            {GOALS.map((goal) => (
              <button key={goal.key} type="button" className="filter-btn" aria-pressed={draft.goal === goal.key} onClick={() => update('goal', goal.key)}>
                {goal.label} <span className="filter-btn__count">{goal.hint}</span>
              </button>
            ))}
          </div>
        </div>

        {errors.length > 0 && (
          <div className="form-error" role="alert">
            {errors.map((error) => <div key={error}>{error}</div>)}
          </div>
        )}
      </div>

      <div className="tool__panel" aria-live="polite">
        <h2 className="tool__h">Результат</h2>
        {result ? (
          <>
            <div className="macro-grid macro-grid--results">
              <div className="macro macro--kcal">
                <b>{result.targetKcal.toLocaleString('ru-RU')}</b>
                <span>ккал в день — ориентир</span>
              </div>
              <div className="macro macro--p">
                <b>{result.protein.low}–{result.protein.high}</b>
                <span>г белка в день</span>
              </div>
              <div className="macro macro--f">
                <b>{result.fat.low}–{result.fat.high}</b>
                <span>г жиров в день</span>
              </div>
              <div className="macro macro--c">
                <b>{result.carbs.low}–{result.carbs.high}</b>
                <span>г углеводов в день</span>
              </div>
            </div>

            <dl className="result-details">
              <div><dt>Базовый обмен (BMR)</dt><dd>{result.bmr.toLocaleString('ru-RU')} ккал</dd></div>
              <div><dt>Суточный расход (TDEE)</dt><dd>{result.tdee.toLocaleString('ru-RU')} ккал</dd></div>
              <div><dt>Рабочий диапазон калорий</dt><dd>{result.rangeLow.toLocaleString('ru-RU')}–{result.rangeHigh.toLocaleString('ru-RU')} ккал</dd></div>
              <div><dt>Белок</dt><dd>{draft.goal === 'cut' ? '1,8–2,4' : '1,6–2,2'} г/кг массы тела</dd></div>
              <div><dt>Жиры</dt><dd>0,8–1,0 г/кг массы тела</dd></div>
            </dl>

            {result.warnings.length > 0 && (
              <div className="callout callout--yellow" style={{ marginTop: 16 }}>
                <div className="callout__title">Обратите внимание</div>
                {result.warnings.map((warning) => <p key={warning}>{warning}</p>)}
              </div>
            )}

            <p className="tool__note">
              Расчёт по формуле Миффлина — Сан Жеора — отправная точка, а не истина. Следите за
              средним весом за 2–3 недели и корректируйте калории на ±100–200 ккал, если динамика
              не совпадает с целью. Углеводы добираются до калорийности после белка и жиров.
            </p>
          </>
        ) : (
          <div className="empty-state">Исправьте параметры, чтобы увидеть расчёт.</div>
        )}

        <div className="callout callout--blue" style={{ marginTop: 18 }}>
          <div className="callout__title">Границы применимости</div>
          <p>
            Калькулятор не учитывает беременность и лактацию, заболевания, приём лекарств и
            расстройства пищевого поведения. Формула может переоценивать расход при высоком
            содержании жира. Если у вас есть медицинские состояния или вы чувствуете, что
            контроль питания выходит из-под контроля, обратитесь к врачу или диетологу.
          </p>
        </div>
      </div>
    </div>
  );
}
