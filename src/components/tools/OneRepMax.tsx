import { useMemo, useState } from 'react';
import { oneRepMax, percentTable } from '../../lib/calc';

export default function OneRepMax() {
  // Вес храним строкой, чтобы поле можно было полностью стереть и ввести значение заново.
  const [weightText, setWeightText] = useState('100');
  const [reps, setReps] = useState(5);

  const weight = weightText.trim() === '' ? Number.NaN : Number(weightText.replace(',', '.'));
  const valid = Number.isFinite(weight) && weight > 0 && weight <= 600 && reps >= 1 && reps <= 10;
  const result = useMemo(() => (valid ? oneRepMax(weight, reps) : 0), [weight, reps, valid]);
  const table = useMemo(() => (valid ? percentTable(result, 5) : []), [result, valid]);

  return (
    <div className="tool">
      <div className="tool__panel">
        <h2 className="tool__h">Ваш подход</h2>
        <div className="form-grid form-grid--2">
          <div className="field">
            <label htmlFor="orm-weight">Вес снаряда, кг</label>
            <input
              id="orm-weight"
              className="input"
              type="number"
              inputMode="decimal"
              min={0}
              max={600}
              step={0.5}
              placeholder="например, 100"
              value={weightText}
              aria-invalid={!Number.isFinite(weight) || weight <= 0 ? 'true' : undefined}
              onChange={(e) => setWeightText(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="orm-reps">Повторений в подходе: {reps}</label>
            <input
              id="orm-reps"
              type="range"
              min={1}
              max={10}
              step={1}
              value={reps}
              onChange={(e) => setReps(Number(e.target.value))}
              className="range"
            />
            <div className="range__ticks" aria-hidden="true">
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <span key={n} className={n === reps ? 'is-on' : ''}>{n}</span>
              ))}
            </div>
          </div>
        </div>

        {!valid && (
          <p className="form-error" role="alert">
            Введите вес от 0,5 до 600 кг и число повторений от 1 до 10.
          </p>
        )}

        <div className="result-box" aria-live="polite">
          <div className="result-box__label">Расчётный одноповторный максимум (1ПМ)</div>
          <div className="result-box__value">
            {valid ? (Math.round(result * 10) / 10).toLocaleString('ru-RU') : '—'}
            <span> кг</span>
          </div>
          <p className="result-box__hint">
            Формула Эпли: вес × (1 + повторения / 30). Для 1 повторения результат равен рабочему весу.
          </p>
        </div>

        <div className="callout callout--yellow" style={{ marginTop: 18 }}>
          <div className="callout__title">Погрешность</div>
          <p>
            Формулы дают лишь оценку. Чем больше повторений (особенно больше 10) и чем меньше опыт,
            тем выше ошибка. Не проверяйте 1ПМ «на спор» без страховки и разминки; для тренировок
            используйте рабочие веса из таблицы ниже с запасом.
          </p>
        </div>
      </div>

      <div className="tool__panel">
        <h2 className="tool__h">Рабочие веса от расчётного 1ПМ</h2>
        {table.length > 0 ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">% от 1ПМ</th>
                  <th scope="col">Вес, кг</th>
                  <th scope="col">Ориентир повторов</th>
                </tr>
              </thead>
              <tbody>
                {table.map((row) => (
                  <tr key={row.percent}>
                    <th scope="row">{row.percent}%</th>
                    <td><b>{row.weight.toLocaleString('ru-RU')}</b></td>
                    <td>{row.repsHint}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">Введите корректные данные, чтобы увидеть таблицу.</div>
        )}
        <p className="tool__note">
          Таблица — ориентир для планирования. Проценты и число повторов индивидуальны: у разных
          людей и упражнений зависимость «вес — повторения» отличается.
        </p>
      </div>
    </div>
  );
}
