import { useEffect, useMemo, useRef, useState } from 'react';
import {
  PROGRAM_GOAL_LABELS,
  defaultData,
  exportData,
  parseImport,
  personalRecords,
  readData,
  startOfWeekISO,
  todayISO,
  uid,
  weeklySummaries,
  workoutSetsCount,
  workoutVolume,
  writeData,
  type AppData,
  type BodyWeightEntry,
} from '../lib/storage';
import { formatDateShort } from '../lib/format';
import Icon from './ui/Icon';

function localToday(): string {
  const d = new Date();
  return todayISO(d);
}

function formatShortDate(iso: string): string {
  const date = new Date(`${iso}T00:00:00`);
  return Number.isNaN(date.getTime()) ? iso : formatDateShort(date);
}

export default function ProgressDashboard() {
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<AppData | null>(null);
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [weightDate, setWeightDate] = useState(localToday());
  const [weightValue, setWeightValue] = useState('');
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setData(readData());
    setReady(true);
  }, []);

  const persist = (next: AppData) => {
    writeData(next);
    setData(next);
  };

  const flash = (type: 'ok' | 'error', text: string) => {
    setMessage({ type, text });
    window.setTimeout(() => setMessage(null), 5000);
  };

  const workouts = data?.workouts ?? [];
  const stats = useMemo(() => {
    const totalVolume = workouts.reduce((sum, w) => sum + workoutVolume(w), 0);
    const totalSets = workouts.reduce((sum, w) => sum + workoutSetsCount(w), 0);
    const weekStart = startOfWeekISO(new Date());
    const thisWeek = workouts.filter((w) => w.date >= weekStart);
    return {
      total: workouts.length,
      totalVolume,
      totalSets,
      weekWorkouts: thisWeek.length,
      weekVolume: thisWeek.reduce((sum, w) => sum + workoutVolume(w), 0),
    };
  }, [workouts]);

  const records = useMemo(() => personalRecords(workouts).slice(0, 10), [workouts]);
  const weeks = useMemo(() => weeklySummaries(workouts, 8), [workouts]);
  const maxWeekVolume = Math.max(1, ...weeks.map((week) => week.volume));

  const activeProgram = useMemo(
    () => (data?.activeProgramId ? data.programs.find((p) => p.id === data.activeProgramId) ?? null : null),
    [data],
  );

  const sortedWeights = useMemo(
    () => (data ? [...data.bodyWeights].sort((a, b) => b.date.localeCompare(a.date)) : []),
    [data],
  );

  const weightDelta = useMemo(() => {
    if (sortedWeights.length < 2) return null;
    const latest = sortedWeights[0];
    const monthAgo = new Date();
    monthAgo.setDate(monthAgo.getDate() - 30);
    const refDate = todayISO(monthAgo);
    const older = sortedWeights.find((entry) => entry.date <= refDate) ?? sortedWeights[sortedWeights.length - 1];
    return { diff: Math.round((latest.weightKg - older.weightKg) * 10) / 10, from: older };
  }, [sortedWeights]);

  const downloadExport = () => {
    if (!data) return;
    const blob = new Blob([exportData(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `iron-sport-backup-${localToday()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    flash('ok', 'Файл с данными сформирован и скачан. Храните его в надёжном месте.');
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setImportErrors([]);
    if (file.size > 5 * 1024 * 1024) {
      setImportErrors(['Файл больше 5 МБ — это не похоже на экспорт IRON.SPORT.']);
      return;
    }
    const text = await file.text();
    const result = parseImport(text);
    if (!result.ok || !result.data) {
      setImportErrors(result.errors.length ? result.errors : ['Не удалось прочитать файл.']);
      return;
    }
    if (typeof window !== 'undefined' && !window.confirm(`Заменить текущие данные? В файле: программ — ${result.data.programs.length}, тренировок — ${result.data.workouts.length}, замеров веса — ${result.data.bodyWeights.length}.`)) {
      return;
    }
    persist(result.data);
    flash('ok', 'Данные импортированы и сохранены в браузере.');
  };

  const clearAll = () => {
    if (typeof window !== 'undefined' && !window.confirm('Удалить все программы, тренировки и замеры веса из этого браузера? Сначала скачайте резервную копию — отменить удаление будет нельзя.')) return;
    persist(defaultData());
    flash('ok', 'Все локальные данные удалены.');
  };

  const addWeight = () => {
    if (!data) return;
    const value = Number(String(weightValue).replace(',', '.'));
    if (!Number.isFinite(value) || value < 25 || value > 400) {
      flash('error', 'Введите вес от 25 до 400 кг.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(weightDate)) {
      flash('error', 'Укажите дату замера.');
      return;
    }
    const entry: BodyWeightEntry = { id: uid('bw'), date: weightDate, weightKg: Math.round(value * 10) / 10 };
    const existing = data.bodyWeights.find((item) => item.date === entry.date);
    const bodyWeights = existing
      ? data.bodyWeights.map((item) => (item.date === entry.date ? { ...item, weightKg: entry.weightKg } : item))
      : [...data.bodyWeights, entry];
    persist({ ...data, bodyWeights });
    setWeightValue('');
    flash('ok', existing ? `Вес за ${formatShortDate(entry.date)} обновлён.` : `Вес за ${formatShortDate(entry.date)} добавлен.`);
  };

  const deleteWeight = (id: string) => {
    if (!data) return;
    persist({ ...data, bodyWeights: data.bodyWeights.filter((item) => item.id !== id) });
  };

  if (!ready || !data) return <div className="empty-state">Загружаем ваш прогресс…</div>;

  const hasAnyData = data.programs.length > 0 || data.workouts.length > 0 || data.bodyWeights.length > 0;

  return (
    <div className="progress">
      {message && (
        <div className={`toast ${message.type === 'error' ? 'toast--error' : 'toast--ok'}`} role="status">
          <Icon name={message.type === 'error' ? 'alert' : 'check'} size={16} />
          <span>{message.text}</span>
        </div>
      )}

      <div className="callout callout--blue" style={{ marginBottom: 22 }}>
        <div className="callout__title"><Icon name="shield" size={14} /> Данные только у вас</div>
        <p>
          Программы, дневник и замеры хранятся в локальном хранилище этого браузера. Мы не собираем
          почту, не используем аккаунты и аналитику. Чтобы перенести данные на другое устройство или
          не потерять их при очистке браузера, скачайте резервную копию в JSON.
        </p>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-card__label">Тренировок всего</span>
          <b>{stats.total}</b>
          <span className="stat-card__hint">за 8 недель: {weeks.reduce((sum, w) => sum + w.workouts, 0)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">На этой неделе</span>
          <b>{stats.weekWorkouts}</b>
          <span className="stat-card__hint">объём {Math.round(stats.weekVolume).toLocaleString('ru-RU')} кг</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">Общий объём</span>
          <b>{Math.round(stats.totalVolume).toLocaleString('ru-RU')}<small> кг</small></b>
          <span className="stat-card__hint">{stats.totalSets} подходов</span>
        </div>
        <div className="stat-card stat-card--yellow">
          <span className="stat-card__label">Текущий вес</span>
          <b>{sortedWeights[0] ? `${sortedWeights[0].weightKg}` : '—'}<small> кг</small></b>
          <span className="stat-card__hint">
            {weightDelta ? `${weightDelta.diff > 0 ? '+' : ''}${weightDelta.diff} кг к ${formatShortDate(weightDelta.from.date)}` : 'добавьте замеры для динамики'}
          </span>
        </div>
      </div>

      <div className="progress__grid">
        <div className="progress__main">
          <section className="panel" aria-labelledby="pr-title">
            <div className="panel__head">
              <h2 id="pr-title" className="panel__title"><Icon name="trophy" size={16} /> Личные рекорды</h2>
              <span className="mono-label">по расчётному 1ПМ</span>
            </div>
            {records.length > 0 ? (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Упражнение</th>
                      <th scope="col">Лучший подход</th>
                      <th scope="col">1ПМ (оценка)</th>
                      <th scope="col">Дата</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((record) => (
                      <tr key={record.exerciseSlug}>
                        <th scope="row"><a href={`/exercises/${record.exerciseSlug}/`}>{record.name}</a></th>
                        <td>{record.weight} кг × {record.reps}</td>
                        <td><b>{record.oneRM}</b></td>
                        <td>{formatShortDate(record.date)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">
                Рекорды появятся, когда вы запишете первые подходы в <a href="/diary/">дневнике</a>.
              </div>
            )}
            <p className="tool__note">1ПМ оценивается по формуле Эпли (вес × (1 + повторы / 30)); для 1 повторения равен весу. Это ориентир, а не точный максимум.</p>
          </section>

          <section className="panel" aria-labelledby="chart-title">
            <div className="panel__head">
              <h2 id="chart-title" className="panel__title"><Icon name="progress" size={16} /> Объём по неделям</h2>
              <span className="mono-label">последние 8 недель · кг</span>
            </div>
            <div className="bars" role="img" aria-label={`Столбчатая диаграмма объёма тренировок по неделям: ${weeks.map((w) => `${formatShortDate(w.weekStart)} — ${Math.round(w.volume)} кг, тренировок ${w.workouts}`).join('; ')}`}>
              {weeks.map((week) => {
                const height = Math.round((week.volume / maxWeekVolume) * 100);
                return (
                  <div className="bars__col" key={week.weekStart}>
                    <span className="bars__value">{week.volume > 0 ? Math.round(week.volume).toLocaleString('ru-RU') : ''}</span>
                    <div className="bars__track">
                      <div className={`bars__bar${week.workouts === 0 ? ' is-empty' : ''}`} style={{ height: `${week.workouts === 0 ? 2 : Math.max(4, height)}%` }} />
                    </div>
                    <span className="bars__label">{formatShortDate(week.weekStart).slice(0, 5)}</span>
                    <span className="bars__count">{week.workouts > 0 ? `${week.workouts} тр.` : '—'}</span>
                  </div>
                );
              })}
            </div>
            <p className="tool__note">Объём = сумма веса × повторений по всем записанным подходам. Для упражнений с весом тела указан введённый вами вес.</p>
          </section>
        </div>

        <div className="progress__side">
          <section className="panel" aria-labelledby="prog-title">
            <div className="panel__head">
              <h2 id="prog-title" className="panel__title"><Icon name="builder" size={16} /> Активная программа</h2>
            </div>
            {activeProgram ? (
              <>
                <h3 style={{ marginBottom: 4 }}>{activeProgram.name}</h3>
                <p className="mono-label" style={{ marginBottom: 12 }}>
                  {PROGRAM_GOAL_LABELS[activeProgram.goal]} · {activeProgram.days.length} дн. в неделю
                </p>
                <ul className="mini-plan">
                  {activeProgram.days.map((day) => (
                    <li key={day.id}>
                      <strong>{day.name}</strong>
                      <span>{day.exercises.map((ex) => `${ex.name} ${ex.sets}×${ex.reps}`).join(' · ') || 'нет упражнений'}</span>
                    </li>
                  ))}
                </ul>
                <div className="btn-row" style={{ marginTop: 14 }}>
                  <a className="btn btn--sm" href="/diary/"><Icon name="log" size={14} /> Записать тренировку</a>
                  <a className="btn btn--ghost btn--sm" href="/program-builder/">Изменить</a>
                </div>
              </>
            ) : (
              <>
                <p className="panel__text">Активная программа не выбрана. Соберите её в конструкторе — тогда дневник сможет подставлять упражнения по дням.</p>
                <a className="btn btn--sm" href="/program-builder/"><Icon name="builder" size={14} /> В конструктор</a>
              </>
            )}
          </section>

          <section className="panel" aria-labelledby="weight-title">
            <div className="panel__head">
              <h2 id="weight-title" className="panel__title"><Icon name="target" size={16} /> Вес тела</h2>
            </div>
            <div className="weight-form">
              <div className="field">
                <label htmlFor="weight-date">Дата</label>
                <input id="weight-date" className="input" type="date" value={weightDate} onChange={(e) => setWeightDate(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="weight-value">Вес, кг</label>
                <input id="weight-value" className="input" type="number" inputMode="decimal" min={25} max={400} step={0.1} placeholder="например, 82,4" value={weightValue} onChange={(e) => setWeightValue(e.target.value)} />
              </div>
              <button type="button" className="btn" onClick={addWeight}><Icon name="plus" size={16} /> Записать</button>
            </div>
            <p className="tool__note">Взвешивайтесь в одинаковых условиях (утром, натощак) и смотрите на среднее за неделю, а не на отдельные колебания.</p>
            {sortedWeights.length > 0 ? (
              <div className="table-wrap">
                <table className="data-table data-table--compact">
                  <thead>
                    <tr><th scope="col">Дата</th><th scope="col">Вес, кг</th><th scope="col"><span className="visually-hidden">Удалить</span></th></tr>
                  </thead>
                  <tbody>
                    {sortedWeights.slice(0, 12).map((entry) => (
                      <tr key={entry.id}>
                        <td>{formatShortDate(entry.date)}</td>
                        <td><b>{entry.weightKg}</b></td>
                        <td style={{ textAlign: 'right' }}>
                          <button type="button" className="icon-btn icon-btn--sm" onClick={() => deleteWeight(entry.id)} aria-label={`Удалить замер веса за ${formatShortDate(entry.date)}`}><Icon name="trash" size={13} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="panel__text">Замеров пока нет.</p>
            )}
          </section>

          <section className="panel" aria-labelledby="backup-title">
            <div className="panel__head">
              <h2 id="backup-title" className="panel__title"><Icon name="download" size={16} /> Резервная копия</h2>
            </div>
            <p className="panel__text">
              Скачайте JSON-файл со всеми программами, тренировками и замерами. Его можно импортировать
              на другом устройстве или после очистки браузера.
            </p>
            <div className="btn-row">
              <button type="button" className="btn" onClick={downloadExport}><Icon name="download" size={16} /> Скачать JSON</button>
              <button type="button" className="btn btn--ghost" onClick={() => fileRef.current?.click()}><Icon name="upload" size={16} /> Импорт из файла</button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="visually-hidden"
                tabIndex={-1}
                aria-label="Выбрать файл резервной копии для импорта"
                onChange={(e) => {
                  void handleFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </div>
            <p className="tool__note">Импорт заменяет текущие данные в этом браузере. Перед загрузкой новая копия проверит структуру файла и покажет ошибки, если он повреждён.</p>
            {importErrors.length > 0 && (
              <div className="form-error" role="alert">
                <strong>Импорт не выполнен:</strong>
                <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                  {importErrors.map((error) => <li key={error}>{error}</li>)}
                </ul>
              </div>
            )}
            {hasAnyData && (
              <button type="button" className="btn btn--ghost btn--sm" style={{ marginTop: 12 }} onClick={clearAll}>
                <Icon name="trash" size={14} /> Удалить все локальные данные
              </button>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
