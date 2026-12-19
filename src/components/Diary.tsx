import { useEffect, useMemo, useState } from 'react';
import { MUSCLE_GROUPS, type MuscleGroup } from '../data/taxonomy';
import {
  readData,
  uid,
  workoutSetsCount,
  workoutVolume,
  writeData,
  type AppData,
  type Workout,
  type WorkoutExercise,
  type WorkoutSet,
} from '../lib/storage';
import { formatDateShort } from '../lib/format';
import Icon from './ui/Icon';

export interface DiaryExercise {
  slug: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: string;
}

interface DraftSet {
  id: string;
  weight: string;
  reps: string;
  rpe: string;
}

interface DraftExercise {
  id: string;
  exerciseSlug: string;
  name: string;
  sets: DraftSet[];
}

interface DraftWorkout {
  date: string;
  title: string;
  notes: string;
  programId: string | null;
  programDayId: string | null;
  exercises: DraftExercise[];
}

function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function emptyDraft(): DraftWorkout {
  return { date: localToday(), title: '', notes: '', programId: null, programDayId: null, exercises: [] };
}

function newSet(weight = '', reps = '', rpe = ''): DraftSet {
  return { id: uid('set'), weight, reps, rpe };
}

function firstNumber(text: string): string {
  const match = /\d+/.exec(text);
  return match ? match[0] : '';
}

function parseDraft(draft: DraftWorkout): Workout | null {
  const exercises: WorkoutExercise[] = [];
  for (const ex of draft.exercises) {
    const sets: WorkoutSet[] = [];
    for (const set of ex.sets) {
      const weight = Number(String(set.weight).replace(',', '.'));
      const reps = Number(set.reps);
      if (String(set.weight).trim() === '' || String(set.reps).trim() === '') continue;
      if (!Number.isFinite(weight) || !Number.isFinite(reps)) continue;
      if (weight < 0 || weight > 2000 || reps <= 0 || reps > 1000) continue;
      const rpeValue = set.rpe === '' ? null : Number(set.rpe);
      sets.push({
        id: uid('set'),
        weight: Math.round(weight * 100) / 100,
        reps: Math.round(reps),
        rpe: rpeValue != null && Number.isFinite(rpeValue) ? rpeValue : null,
      });
    }
    if (sets.length > 0) exercises.push({ id: uid('we'), exerciseSlug: ex.exerciseSlug, name: ex.name, sets });
  }
  if (exercises.length === 0) return null;
  return {
    id: uid('w'),
    date: draft.date,
    title: draft.title.trim() || 'Тренировка',
    programId: draft.programId,
    programDayId: draft.programDayId,
    notes: draft.notes.trim(),
    exercises,
    createdAt: new Date().toISOString(),
  };
}

function formatSet(set: WorkoutSet): string {
  return `${set.weight} кг × ${set.reps}${set.rpe != null ? ` @${set.rpe}` : ''}`;
}

export default function Diary({ catalog }: { catalog: DiaryExercise[] }) {
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<AppData | null>(null);
  const [draft, setDraft] = useState<DraftWorkout>(emptyDraft);
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [addSlug, setAddSlug] = useState('');
  const [programDayChoice, setProgramDayChoice] = useState('');

  useEffect(() => {
    const loaded = readData();
    setData(loaded);
    setReady(true);
  }, []);

  const persist = (next: AppData) => {
    writeData(next);
    setData(next);
  };

  const flash = (type: 'ok' | 'error', text: string) => {
    setMessage({ type, text });
    window.setTimeout(() => setMessage(null), 4000);
  };

  const bySlug = useMemo(() => new Map(catalog.map((item) => [item.slug, item])), [catalog]);

  const activeProgram = useMemo(
    () => (data?.activeProgramId ? data.programs.find((p) => p.id === data.activeProgramId) ?? null : null),
    [data],
  );

  const sortedWorkouts = useMemo(
    () => (data ? [...data.workouts].sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date))) : []),
    [data],
  );

  const groups = useMemo(() => {
    const map = new Map<MuscleGroup, DiaryExercise[]>();
    for (const item of catalog) {
      const list = map.get(item.muscleGroup) ?? [];
      list.push(item);
      map.set(item.muscleGroup, list);
    }
    return [...map.entries()];
  }, [catalog]);

  const mutateDraft = (fn: (d: DraftWorkout) => void) => setDraft((prev) => { const copy: DraftWorkout = JSON.parse(JSON.stringify(prev)); fn(copy); return copy; });

  const fillFromProgram = () => {
    if (!activeProgram || !programDayChoice) return;
    const day = activeProgram.days.find((d) => d.id === programDayChoice);
    if (!day) return;
    setDraft((prev) => ({
      ...prev,
      title: `${activeProgram.name} · ${day.name}`,
      programId: activeProgram.id,
      programDayId: day.id,
      exercises: day.exercises.map((ex) => ({
        id: uid('de'),
        exerciseSlug: ex.exerciseSlug,
        name: ex.name,
        sets: Array.from({ length: ex.sets }, () => newSet('', firstNumber(ex.reps))),
      })),
    }));
    flash('ok', `Упражнения дня «${day.name}» добавлены. Введите рабочие веса и повторы.`);
  };

  const addExercise = () => {
    const info = bySlug.get(addSlug);
    if (!info) return;
    mutateDraft((d) => {
      d.exercises.push({ id: uid('de'), exerciseSlug: info.slug, name: info.name, sets: [newSet()] });
    });
    setAddSlug('');
  };

  const save = () => {
    if (!data) return;
    const workout = parseDraft(draft);
    if (!workout) {
      flash('error', 'Добавьте хотя бы одно упражнение и заполните подход: вес (можно 0) и число повторений.');
      return;
    }
    persist({ ...data, workouts: [...data.workouts, workout] });
    setDraft(emptyDraft());
    setProgramDayChoice('');
    flash('ok', 'Тренировка сохранена в дневнике.');
  };

  const deleteWorkout = (id: string) => {
    if (!data) return;
    if (typeof window !== 'undefined' && !window.confirm('Удалить тренировку из дневника? Это действие нельзя отменить.')) return;
    persist({ ...data, workouts: data.workouts.filter((w) => w.id !== id) });
  };

  const repeatWorkout = (workout: Workout) => {
    setDraft({
      date: localToday(),
      title: workout.title,
      notes: '',
      programId: workout.programId,
      programDayId: workout.programDayId,
      exercises: workout.exercises.map((ex) => ({
        id: uid('de'),
        exerciseSlug: ex.exerciseSlug,
        name: ex.name,
        sets: ex.sets.map((set) => newSet(String(set.weight), String(set.reps), set.rpe != null ? String(set.rpe) : '')),
      })),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    flash('ok', 'Тренировка скопирована в форму. При необходимости измените веса и сохраните.');
  };

  if (!ready) return <div className="empty-state">Загружаем дневник…</div>;

  const draftValidSets = draft.exercises.reduce(
    (sum, ex) => sum + ex.sets.filter((s) => String(s.weight).trim() !== '' && String(s.reps).trim() !== '' && Number(s.reps) > 0).length,
    0,
  );

  return (
    <div className="diary">
      {message && (
        <div className={`toast ${message.type === 'error' ? 'toast--error' : 'toast--ok'}`} role="status">
          <Icon name={message.type === 'error' ? 'alert' : 'check'} size={16} />
          <span>{message.text}</span>
        </div>
      )}

      <div className="diary__layout">
        <section className="panel diary__editor" aria-labelledby="diary-new-title">
          <div className="diary__editor-head">
            <h2 id="diary-new-title" className="panel__title"><Icon name="plus" size={16} /> Новая тренировка</h2>
            <span className="chip chip--yellow">{draftValidSets} подходов заполнено</span>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="diary-date">Дата</label>
              <input id="diary-date" className="input" type="date" value={draft.date} max="2100-12-31" onChange={(e) => mutateDraft((d) => { d.date = e.target.value || localToday(); })} />
            </div>
            <div className="field" style={{ gridColumn: 'span 2' }}>
              <label htmlFor="diary-title">Название</label>
              <input id="diary-title" className="input" type="text" maxLength={80} placeholder="Например: Верх A" value={draft.title} onChange={(e) => mutateDraft((d) => { d.title = e.target.value; })} />
            </div>
          </div>

          {activeProgram ? (
            <div className="diary__program">
              <div className="field" style={{ flex: 1, minWidth: 200 }}>
                <label htmlFor="diary-program-day">Заполнить из активной программы «{activeProgram.name}»</label>
                <select id="diary-program-day" className="select" value={programDayChoice} onChange={(e) => setProgramDayChoice(e.target.value)}>
                  <option value="">Выберите день…</option>
                  {activeProgram.days.map((day) => <option key={day.id} value={day.id}>{day.name} ({day.exercises.length} упр.)</option>)}
                </select>
              </div>
              <button type="button" className="btn btn--ghost" onClick={fillFromProgram} disabled={!programDayChoice}>
                <Icon name="builder" size={16} /> Заполнить
              </button>
            </div>
          ) : (
            <p className="tool__note" style={{ margin: '12px 0 0' }}>
              Хотите готовый список упражнений? <a href="/program-builder/">Соберите программу и сделайте её активной</a> — дни появятся здесь.
            </p>
          )}

          {draft.exercises.length > 0 ? (
            <div className="diary-exercises">
              {draft.exercises.map((ex, exIndex) => (
                <article className="diary-ex" key={ex.id}>
                  <header className="diary-ex__head">
                    <div>
                      <h3>{ex.name}</h3>
                      <a className="mono-label" href={`/exercises/${ex.exerciseSlug}/`} target="_blank" rel="noopener noreferrer">техника →</a>
                    </div>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm btn--icon"
                      aria-label={`Убрать упражнение ${ex.name} из тренировки`}
                      onClick={() => mutateDraft((d) => { d.exercises.splice(exIndex, 1); })}
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  </header>

                  <div className="set-table" role="group" aria-label={`Подходы: ${ex.name}`}>
                    <div className="set-table__head" aria-hidden="true">
                      <span>Подход</span>
                      <span>Вес, кг</span>
                      <span>Повторы</span>
                      <span>RPE</span>
                      <span />
                    </div>
                    {ex.sets.map((set, setIndex) => (
                      <div className="set-table__row" key={set.id}>
                        <span className="set-table__num">{setIndex + 1}</span>
                        <input
                          className="input input--sm"
                          type="number"
                          inputMode="decimal"
                          min={0}
                          step={0.5}
                          placeholder="кг"
                          aria-label={`Подход ${setIndex + 1}, вес для ${ex.name}`}
                          value={set.weight}
                          onChange={(e) => mutateDraft((d) => { const target = d.exercises.find((x) => x.id === ex.id); if (target?.sets[setIndex]) target.sets[setIndex].weight = e.target.value; })}
                        />
                        <input
                          className="input input--sm"
                          type="number"
                          inputMode="numeric"
                          min={0}
                          step={1}
                          placeholder="повт."
                          aria-label={`Подход ${setIndex + 1}, повторы для ${ex.name}`}
                          value={set.reps}
                          onChange={(e) => mutateDraft((d) => { const target = d.exercises.find((x) => x.id === ex.id); if (target?.sets[setIndex]) target.sets[setIndex].reps = e.target.value; })}
                        />
                        <select
                          className="select select--sm"
                          aria-label={`Подход ${setIndex + 1}, RPE для ${ex.name}`}
                          value={set.rpe}
                          onChange={(e) => mutateDraft((d) => { const target = d.exercises.find((x) => x.id === ex.id); if (target?.sets[setIndex]) target.sets[setIndex].rpe = e.target.value; })}
                        >
                          <option value="">—</option>
                          {[10, 9.5, 9, 8.5, 8, 7.5, 7, 6.5, 6].map((rpe) => <option key={rpe} value={rpe}>{rpe}</option>)}
                        </select>
                        <button
                          type="button"
                          className="icon-btn icon-btn--sm"
                          aria-label={`Удалить подход ${setIndex + 1} упражнения ${ex.name}`}
                          onClick={() => mutateDraft((d) => { const target = d.exercises.find((x) => x.id === ex.id); if (target) target.sets.splice(setIndex, 1); })}
                        >
                          <Icon name="close" size={13} />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="btn-row" style={{ marginTop: 10 }}>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => mutateDraft((d) => {
                        const target = d.exercises.find((x) => x.id === ex.id);
                        if (!target) return;
                        const lastSet = target.sets[target.sets.length - 1];
                        target.sets.push(newSet(lastSet?.weight ?? '', lastSet?.reps ?? '', ''));
                      })}
                    >
                      <Icon name="plus" size={14} /> Подход
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => mutateDraft((d) => {
                        const index = d.exercises.findIndex((x) => x.id === ex.id);
                        if (index < 0) return;
                        const copy: DraftExercise = { id: uid('de'), exerciseSlug: ex.exerciseSlug, name: ex.name, sets: ex.sets.map((s) => newSet(s.weight, s.reps, s.rpe)) };
                        d.exercises.splice(index + 1, 0, copy);
                      })}
                    >
                      Дублировать упражнение
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state" style={{ marginTop: 18 }}>
              Пока пусто. Заполните список из активной программы или добавьте упражнения вручную.
            </div>
          )}

          <div className="add-exercise add-exercise--diary">
            <div className="field">
              <label htmlFor="diary-add-exercise">Добавить упражнение из каталога</label>
              <select id="diary-add-exercise" className="select" value={addSlug} onChange={(e) => setAddSlug(e.target.value)}>
                <option value="">Выберите упражнение…</option>
                {groups.map(([group, items]) => (
                  <optgroup key={group} label={MUSCLE_GROUPS[group]}>
                    {items.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
                  </optgroup>
                ))}
              </select>
            </div>
            <button type="button" className="btn" onClick={addExercise} disabled={!addSlug}><Icon name="plus" size={16} /> Добавить</button>
          </div>

          <div className="field" style={{ marginTop: 16 }}>
            <label htmlFor="diary-notes">Заметки о тренировке</label>
            <textarea id="diary-notes" className="textarea" rows={2} maxLength={1000} placeholder="Самочувствие, техника, что изменить в следующий раз…" value={draft.notes} onChange={(e) => mutateDraft((d) => { d.notes = e.target.value; })} />
          </div>

          <div className="btn-row" style={{ marginTop: 16 }}>
            <button type="button" className="btn btn--lg" onClick={save}><Icon name="save" size={16} /> Сохранить тренировку</button>
            <button type="button" className="btn btn--ghost btn--lg" onClick={() => { setDraft(emptyDraft()); setProgramDayChoice(''); }}><Icon name="reset" size={16} /> Очистить форму</button>
          </div>
        </section>

        <aside className="diary__history" aria-labelledby="diary-history-title">
          <div className="panel">
            <div className="diary__editor-head">
              <h2 id="diary-history-title" className="panel__title"><Icon name="log" size={16} /> История</h2>
              <span className="chip">{sortedWorkouts.length} записей</span>
            </div>

            {sortedWorkouts.length === 0 ? (
              <p className="panel__text">Тренировок пока нет. Первая запись появится здесь после сохранения.</p>
            ) : (
              <ul className="workout-list">
                {sortedWorkouts.map((workout) => (
                  <li key={workout.id} className="workout-item">
                    <div className="workout-item__head">
                      <div>
                        <span className="mono-label">{formatDateShort(new Date(`${workout.date}T00:00:00`))}</span>
                        <h3>{workout.title}</h3>
                      </div>
                      <div className="workout-item__stats">
                        <span className="chip chip--yellow">{Math.round(workoutVolume(workout)).toLocaleString('ru-RU')} кг</span>
                        <span className="chip">{workoutSetsCount(workout)} подх.</span>
                      </div>
                    </div>
                    <ul className="workout-item__exercises">
                      {workout.exercises.map((ex) => (
                        <li key={ex.id}>
                          <strong>{ex.name}</strong>
                          <span>{ex.sets.map((set) => formatSet(set)).join(' · ')}</span>
                        </li>
                      ))}
                    </ul>
                    {workout.notes && <p className="workout-item__notes">{workout.notes}</p>}
                    <div className="btn-row">
                      <button type="button" className="btn btn--ghost btn--sm" onClick={() => repeatWorkout(workout)}><Icon name="swap" size={14} /> Повторить</button>
                      <button type="button" className="btn btn--ghost btn--sm btn--icon" onClick={() => deleteWorkout(workout.id)} aria-label={`Удалить тренировку ${workout.title} от ${workout.date}`}><Icon name="trash" size={14} /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
