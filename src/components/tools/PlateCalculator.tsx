import { useMemo, useState } from 'react';
import { calculatePlates, PLATE_SIZES } from '../../lib/calc';
import Icon from '../ui/Icon';

const BAR_OPTIONS = [10, 15, 20, 25];

/** Цвета блинов по номиналу — визуальные, не брендовые. */
const PLATE_COLORS: Record<number, string> = {
  25: 'var(--red)',
  20: 'var(--blue)',
  15: 'var(--yellow)',
  10: '#3ecf8e',
  5: '#f2f2ef',
  2.5: '#a0a3a8',
  1.25: '#747881',
  0.5: '#3c3f48',
};

export default function PlateCalculator() {
  const [targetText, setTargetText] = useState('100');
  const [bar, setBar] = useState(20);
  const [customBar, setCustomBar] = useState(false);
  const [barText, setBarText] = useState('20');
  const [counts, setCounts] = useState<Record<number, number>>({ 25: 2, 20: 2, 15: 1, 10: 2, 5: 2, 2.5: 2, 1.25: 2, 0.5: 0 });

  const parseNum = (raw: string) => (raw.trim() === '' ? Number.NaN : Number(raw.replace(',', '.')));
  const target = parseNum(targetText);
  const activeBar = customBar ? parseNum(barText) : bar;
  const validTarget = Number.isFinite(target) && target > 0 && target <= 1000;
  const validBar = Number.isFinite(activeBar) && activeBar >= 0 && activeBar <= 100;
  const result = useMemo(
    () => (validTarget && validBar ? calculatePlates(target, activeBar, counts) : null),
    [target, activeBar, counts, validTarget, validBar],
  );

  const changeCount = (size: number, delta: number) =>
    setCounts((prev) => ({ ...prev, [size]: Math.min(6, Math.max(0, (prev[size] ?? 0) + delta)) }));

  return (
    <div className="tool">
      <div className="tool__panel">
        <h2 className="tool__h">Целевой вес и гриф</h2>
        <div className="form-grid form-grid--2">
          <div className="field">
            <label htmlFor="plate-target">Нужный общий вес, кг</label>
            <input
              id="plate-target"
              className="input"
              type="number"
              inputMode="decimal"
              min={0}
              max={1000}
              step={0.5}
              placeholder="например, 100"
              value={targetText}
              aria-invalid={!validTarget ? 'true' : undefined}
              onChange={(e) => setTargetText(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="plate-bar">Вес грифа</label>
            <div className="inline-row">
              <select
                id="plate-bar"
                className="select"
                value={customBar ? 'custom' : bar}
                onChange={(e) => {
                  if (e.target.value === 'custom') {
                    setCustomBar(true);
                    setBarText(String(bar));
                  } else {
                    setCustomBar(false);
                    setBar(Number(e.target.value));
                  }
                }}
              >
                {BAR_OPTIONS.map((option) => (
                  <option key={option} value={option}>{option} кг{option === 20 ? ' (стандарт)' : ''}</option>
                ))}
                <option value="custom">Другой</option>
              </select>
              {customBar && (
                <input
                  className="input"
                  type="number"
                  min={0}
                  max={100}
                  step={0.5}
                  placeholder="например, 20"
                  value={barText}
                  aria-label="Свой вес грифа, кг"
                  aria-invalid={!validBar ? 'true' : undefined}
                  onChange={(e) => setBarText(e.target.value)}
                />
              )}
            </div>
          </div>
        </div>

        <div className="quick-row">
          <span className="mono-label">Быстро:</span>
          {[40, 60, 80, 100, 120, 140, 160].map((value) => (
            <button key={value} type="button" className="filter-btn" onClick={() => { setTargetText(String(value)); setCustomBar(false); setBar(20); }}>{value} кг</button>
          ))}
        </div>

        {!validTarget && <p className="form-error" role="alert">Введите целевой вес от 0,5 до 1000 кг.</p>}
        {!validBar && <p className="form-error" role="alert">Введите вес грифа от 0 до 100 кг.</p>}

        <div className="result-box" aria-live="polite">
          <div className="result-box__label">На каждую сторону</div>
          <div className="result-box__value">
            {result ? (result.perSidePlates.length > 0 ? result.perSidePlates.join(' + ') : 'без блинов') : '—'}
            {result && result.perSidePlates.length > 0 && <span> кг</span>}
          </div>
          {result && (
            <p className="result-box__hint">
              Итого на штанге: <b>{result.total.toLocaleString('ru-RU')} кг</b> (гриф {result.bar} кг + {result.addedPerSide.toLocaleString('ru-RU')} кг × 2).
              {!result.achievable && (
                <span className="result-box__warn">
                  {' '}Ближе всего — {result.total.toLocaleString('ru-RU')} кг: не хватает {result.remainder.toLocaleString('ru-RU')} кг. Добавьте пару блинов или измените вес.
                </span>
              )}
            </p>
          )}
        </div>

        {result && result.perSidePlates.length > 0 && (
          <div className="bar-visual" aria-hidden="true">
            <div className="bar-visual__bar" />
            <div className="bar-visual__side">
              {[...result.perSidePlates].reverse().map((size, i) => (
                <span
                  key={`${size}-${i}`}
                  className="bar-visual__plate"
                  style={{ background: PLATE_COLORS[size] ?? '#888', height: `${30 + Math.sqrt(size) * 9}px` }}
                  title={`${size} кг`}
                />
              ))}
            </div>
            <div className="bar-visual__center">{result.total} кг</div>
            <div className="bar-visual__side">
              {[...result.perSidePlates].reverse().map((size, i) => (
                <span
                  key={`${size}-${i}`}
                  className="bar-visual__plate"
                  style={{ background: PLATE_COLORS[size] ?? '#888', height: `${30 + Math.sqrt(size) * 9}px` }}
                  title={`${size} кг`}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="tool__panel">
        <h2 className="tool__h">Какие пары блинов есть в зале</h2>
        <p className="tool__note" style={{ marginTop: 0 }}>
          Укажите, сколько пар каждого номинала доступно (считаем на одну сторону). Калькулятор подберёт
          блины от тяжёлых к лёгким.
        </p>
        <ul className="plate-list">
          {PLATE_SIZES.map((size) => (
            <li key={size}>
              <span className="plate-list__chip" style={{ background: PLATE_COLORS[size] ?? '#888' }}>{size}</span>
              <span className="plate-list__name">{size} кг</span>
              <div className="stepper stepper--sm" role="group" aria-label={`Пары блинов ${size} кг`}>
                <button type="button" className="stepper__btn" onClick={() => changeCount(size, -1)} aria-label={`Убрать пару ${size} кг`}><Icon name="minus" size={14} /></button>
                <output className="stepper__value">{counts[size] ?? 0}</output>
                <button type="button" className="stepper__btn" onClick={() => changeCount(size, 1)} aria-label={`Добавить пару ${size} кг`}><Icon name="plus" size={14} /></button>
              </div>
            </li>
          ))}
        </ul>
        <p className="tool__note">
          Вес округляется до шага 0,5 кг. Не забудьте про замки, если они есть, и про то, что грифы
          в разных залах могут отличаться (женский олимпийский — 15 кг, стандартный — 20 кг).
        </p>
      </div>
    </div>
  );
}
