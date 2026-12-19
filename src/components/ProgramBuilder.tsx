import { useEffect, useMemo, useState } from 'react';
import {
  MUSCLE_GROUPS,
  type MuscleGroup,
} from '../data/taxonomy';
import {
  PROGRAM_GOAL_LABELS,
  exportData,
  parseImport,
  readData,
  todayISO,
  uid,
  writeData,
  type AppData,
  type Program,
  type ProgramDay,
  type ProgramExercise,
  type ProgramGoal,
} from '../lib/storage';
import {
  PROGRAM_LEVEL_LABELS,
  TEMPLATES,
  findTemplate,
  prescribe,
  type ExerciseKind,
} from '../lib/templates';
import Icon from './ui/Icon';

export interface BuilderExercise {
  slug: string;
  name: string;
  muscleGroup: MuscleGroup;
  places: string[];
}

type Level = Program['level'];
type PlaceChoice = 'gym' | 'home';

const REST_OPTIONS = [30, 45, 60, 75, 90, 120, 150, 180, 240, 300];
const GOAL_ENTRIES = Object.entries(PROGRAM_GOAL_LABELS) as [ProgramGoal, string][];

function cloneProgram(program: Program): Program {
  return JSON.parse(JSON.stringify(program)) as Program;
}

function buildFromTemplate(templateId: string, goal: ProgramGoal, level: Level, place: PlaceChoice, name: string): Program {
  const template = findTemplate(templateId) ?? TEMPLATES[0];
  const lookup = (slug: string) => catalogCache.find((item) => item.slug === slug);
  const days: ProgramDay[] = template.days.map((day) => ({
    id: uid('day'),
    name: day.name,
    exercises: day.exercises
      .map((item) => {
        const slug = place === 'home' && item.homeSlug ? item.homeSlug : item.slug;
        const info = lookup(slug);
        if (!info) return null;
        const plan = prescribe(goal, item.kind, level);
        const exercise: ProgramExercise = {
          id: uid('pe'),
          exerciseSlug: slug,
          name: info.name,
          sets: plan.sets,
          reps: plan.reps,
          restSec: place === 'home' ? Math.min(plan.restSec, 120) : plan.restSec,
        };
        return exercise;
      })
      .filter((item): item is ProgramExercise => Boolean(item)),
  }));
  const now = new Date().toISOString();
  return {
    id: uid('prog'),
    name: name.trim() || `${template.name} · ${PROGRAM_GOAL_LABELS[goal]}`,
    goal,
    daysPerWeek: days.length,
    level,
    createdAt: now,
    updatedAt: now,
    days,
  };
}

/** Заполняется при монтировании, чтобы buildFromTemplate видел каталог. */
let catalogCache: BuilderExercise[] = [];

export default function ProgramBuilder({ catalog }: { catalog: BuilderExercise[] }) {
  catalogCache = catalog;

  const [ready, setReady] = useState(false);
  const [data, setData] = useState<AppData | null>(null);
  const [draft, setDraft] = useState<Program | null>(null);
  const [isExisting, setIsExisting] = useState(false);
  const [templateId, setTemplateId] = useState<string>(TEMPLATES[0].id);
  const [goal, setGoal] = useState<ProgramGoal>('mass');
  const [level, setLevel] = useState<Level>('beginner');
  const [place, setPlace] = useState<PlaceChoice>('gym');
  const [name, setName] = useState('');
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [importText, setImportText] = useState('');
  const [showImport, setShowImport] = useState(false);

  useEffect(() => {
    const loaded = readData();
    setData(loaded);
    setReady(true);
    if (loaded.programs.length === 0) {
      const initial = buildFromTemplate(TEMPLATES[0].id, 'mass', 'beginner', 'gym', 'Моя первая программа');
      setDraft(initial);
      setName(initial.name);
      setIsExisting(false);
    }
  }, []);

  const bySlug = useMemo(() => new Map(catalog.map((item) => [item.slug, item])), [catalog]);

  const activeProgram = useMemo(
    () => (data?.activeProgramId ? data.programs.find((p) => p.id === data.activeProgramId) ?? null : null),
    [data],
  );

  const persist = (next: AppData) => {
    writeData(next);
    setData(next);
  };

  const flash = (type: 'ok' | 'error', text: string) => {
    setMessage({ type, text });
    window.setTimeout(() => setMessage(null), 4000);
  };

  const startNew = () => {
    const template = findTemplate(templateId) ?? TEMPLATES[0];
    setGoal(template.recommendedGoal);
    setLevel(template.recommendedLevel);
  };

  const createFromTemplate = () => {
    const template = findTemplate(templateId) ?? TEMPLATES[0];
    const draftProgram = buildFromTemplate(template.id, goal, level, place, name || `${template.name}`);
    setDraft(draftProgram);
    setName(draftProgram.name);
    setIsExisting(false);
    flash('ok', 'Шаблон собран. Отредактируйте упражнения и сохраните программу.');
  };

  const openProgram = (program: Program) => {
    setDraft(cloneProgram(program));
    setName(program.name);
    setGoal(program.goal);
    setLevel(program.level);
    setIsExisting(true);
    setMessage(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const saveDraft = (activate = false) => {
    if (!data || !draft) return;
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      flash('error', 'Дайте программе название — хотя бы 2 символа.');
      return;
    }
    const days = draft.days
      .map((day) => ({ ...day, name: day.name.trim() || 'Тренировочный день', exercises: day.exercises.filter((ex) => ex.exerciseSlug) }))
      .filter((day) => day.exercises.length > 0);
    if (days.length === 0) {
      flash('error', 'В программе нет ни одного упражнения. Добавьте хотя бы одно.');
      return;
    }
    const now = new Date().toISOString();
    const saved: Program = {
      ...draft,
      name: trimmed,
      goal,
      level,
      daysPerWeek: days.length,
      days,
      updatedAt: now,
    };
    const exists = data.programs.some((p) => p.id === saved.id);
    const programs = exists ? data.programs.map((p) => (p.id === saved.id ? saved : p)) : [...data.programs, saved];
    const next: AppData = {
      ...data,
      programs,
      activeProgramId: activate ? saved.id : data.activeProgramId && programs.some((p) => p.id === data.activeProgramId) ? data.activeProgramId : null,
    };
    persist(next);
    setDraft(saved);
    setName(saved.name);
    setIsExisting(true);
    flash('ok', activate ? 'Программа сохранена и назначена активной.' : 'Программа сохранена в браузере.');
  };

  const deleteProgram = (id: string) => {
    if (!data) return;
    if (typeof window !== 'undefined' && !window.confirm('Удалить программу? Дневник и записи тренировок останутся.')) return;
    const programs = data.programs.filter((p) => p.id !== id);
    persist({ ...data, programs, activeProgramId: data.activeProgramId === id ? null : data.activeProgramId });
    if (draft?.id === id) {
      setDraft(null);
      setIsExisting(false);
    }
  };

  const setActive = (id: string) => {
    if (!data) return;
    persist({ ...data, activeProgramId: id });
    flash('ok', 'Активная программа обновлена — она появится в дневнике.');
  };

  const importProgram = () => {
    if (!data) return;
    const result = parseImport(importText);
    if (!result.ok || !result.data) {
      flash('error', result.errors[0] ?? 'Не удалось прочитать файл.');
      return;
    }
    persist(result.data);
    setImportText('');
    setShowImport(false);
    flash('ok', `Данные загружены: программ — ${result.data.programs.length}, тренировок — ${result.data.workouts.length}.`);
  };

  const updateDraft = (mutator: (program: Program) => void) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const copy = cloneProgram(prev);
      mutator(copy);
      return copy;
    });
  };

  if (!ready) {
    return <div className="empty-state">Загружаем конструктор…</div>;
  }

  return (
    <div className="builder">
      {message && (
        <div className={`toast ${message.type === 'error' ? 'toast--error' : 'toast--ok'}`} role="status">
          <Icon name={message.type === 'error' ? 'alert' : 'check'} size={16} />
          <span>{message.text}</span>
        </div>
      )}

      <div className="builder__layout">
        <aside className="builder__side">
          <div className="panel">
            <h2 className="panel__title"><Icon name="save" size={16} /> Мои программы</h2>
            {data && data.programs.length > 0 ? (
              <ul className="program-list">
                {data.programs.map((program) => (
                  <li key={program.id} className={draft?.id === program.id ? 'is-open' : ''}>
                    <div className="program-list__main">
                      <strong>{program.name}</strong>
                      <span className="mono-label">
                        {PROGRAM_GOAL_LABELS[program.goal]} · {program.days.length} дн.
                        {data.activeProgramId === program.id ? ' · активная' : ''}
                      </span>
                    </div>
                    <div className="program-list__actions">
                      <button type="button" className="btn btn--ghost btn--sm" onClick={() => openProgram(program)}>Открыть</button>
                      {data.activeProgramId !== program.id && (
                        <button type="button" className="btn btn--ghost btn--sm" onClick={() => setActive(program.id)}>Активная</button>
                      )}
                      <button type="button" className="btn btn--ghost btn--sm btn--icon" onClick={() => deleteProgram(program.id)} aria-label={`Удалить программу ${program.name}`}>
                        <Icon name="trash" size={14} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="panel__text">Сохранённых программ пока нет. Соберите первую из шаблона справа.</p>
            )}
            {draft && (
              <button
                type="button"
                className="btn btn--ghost btn--sm btn--block"
                style={{ marginTop: 12 }}
                onClick={() => {
                  setDraft(null);
                  setIsExisting(false);
                }}
              >
                <Icon name="plus" size={14} /> Черновик с нуля
              </button>
            )}
          </div>

          {activeProgram && (
            <div className="panel">
              <h2 className="panel__title"><Icon name="target" size={16} /> Активная программа</h2>
              <p className="panel__text"><strong>{activeProgram.name}</strong></p>
              <p className="panel__text">
                {activeProgram.days.length} тренировочных дней, {activeProgram.days.reduce((sum, d) => sum + d.exercises.length, 0)} упражнений.
                Откройте дневник и выберите день программы, чтобы записать подходы.
              </p>
              <a className="btn btn--sm" href="/diary/"><Icon name="log" size={14} /> В дневник</a>
            </div>
          )}

          <div className="panel">
            <h2 className="panel__title"><Icon name="upload" size={16} /> Импорт данных</h2>
            <p className="panel__text">Вставьте JSON, экспортированный из раздела «Мой прогресс», чтобы восстановить программы и дневник.</p>
            {!showImport ? (
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setShowImport(true)}>Вставить JSON</button>
            ) : (
              <>
                <textarea
                  className="textarea"
                  rows={4}
                  placeholder="Вставьте содержимое JSON-файла"
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  aria-label="JSON для импорта"
                />
                <div className="btn-row" style={{ marginTop: 8 }}>
                  <button type="button" className="btn btn--sm" onClick={importProgram} disabled={!importText.trim()}>Загрузить</button>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => setShowImport(false)}>Отмена</button>
                </div>
              </>
            )}
          </div>
        </aside>

        <div className="builder__main">
          {!draft ? (
            <div className="panel builder__start">
              <p className="eyebrow eyebrow--red">Новая программа</p>
              <h2>Соберите программу за пару минут</h2>
              <p className="panel__text">
                Выберите шаблон, цель и уровень. Конструктор расставит упражнения, подходы, повторения
                и отдых — всё можно изменить вручную. Данные сохраняются только в вашем браузере.
              </p>
              <TemplatePicker
                catalog={catalog}
                templateId={templateId}
                setTemplateId={setTemplateId}
                goal={goal}
                setGoal={setGoal}
                level={level}
                setLevel={setLevel}
                place={place}
                setPlace={setPlace}
                name={name}
                setName={setName}
              />
              <div className="btn-row" style={{ marginTop: 20 }}>
                <button type="button" className="btn btn--lg" onClick={createFromTemplate}><Icon name="builder" size={16} /> Собрать по шаблону</button>
                <button type="button" className="btn btn--ghost btn--lg" onClick={() => {
                  const now = new Date().toISOString();
                  setDraft({ id: uid('prog'), name: 'Своя программа', goal, daysPerWeek: 1, level, createdAt: now, updatedAt: now, days: [{ id: uid('day'), name: 'День 1', exercises: [] }] });
                  setName('Своя программа');
                  setIsExisting(false);
                }}>Пустая программа</button>
              </div>
            </div>
          ) : (
            <>
              <div className="panel">
                <div className="builder__head">
                  <div style={{ flex: 1, minWidth: 220 }}>
                    <label className="field__label" htmlFor="program-name">Название программы</label>
                    <input
                      id="program-name"
                      className="input input--lg"
                      type="text"
                      maxLength={80}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Например: Фулбоди · весна"
                    />
                  </div>
                  <div className="builder__head-actions">
                    <button type="button" className="btn" onClick={() => saveDraft(false)}><Icon name="save" size={16} /> Сохранить</button>
                    <button type="button" className="btn btn--yellow" onClick={() => saveDraft(true)}><Icon name="target" size={16} /> Сохранить и сделать активной</button>
                  </div>
                </div>

                <div className="builder__meta">
                  <div className="field">
                    <label htmlFor="program-goal">Цель</label>
                    <select id="program-goal" className="select" value={goal} onChange={(e) => setGoal(e.target.value as ProgramGoal)}>
                      {GOAL_ENTRIES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="program-level">Уровень</label>
                    <select id="program-level" className="select" value={level} onChange={(e) => setLevel(e.target.value as Level)}>
                      {(Object.entries(PROGRAM_LEVEL_LABELS) as [Level, string][]).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="program-place">Место</label>
                    <select id="program-place" className="select" value={place} onChange={(e) => setPlace(e.target.value as PlaceChoice)}>
                      <option value="gym">Зал</option>
                      <option value="home">Дом</option>
                    </select>
                  </div>
                  <div className="builder__meta-note">
                    <span className="mono-label">В программе</span>
                    <strong>{draft.days.length} дн. · {draft.days.reduce((sum, d) => sum + d.exercises.length, 0)} упр. · {draft.days.reduce((sum, d) => sum + d.exercises.reduce((s, ex) => s + ex.sets, 0), 0)} подходов</strong>
                  </div>
                </div>
                <p className="tool__note" style={{ marginBottom: 0 }}>
                  Цель и уровень влияют на рекомендации шаблона. Чтобы пересчитать подходы и повторения у текущих упражнений, нажмите «Применить рекомендации».
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    style={{ marginLeft: 10 }}
                    onClick={() => {
                      const template = findTemplate(templateId) ?? TEMPLATES[0];
                      updateDraft((program) => {
                        program.days.forEach((day) => {
                          const tDay = template.days.find((d) => d.name === day.name);
                          day.exercises.forEach((ex) => {
                            const tEx = tDay?.exercises.find((t) => t.slug === ex.exerciseSlug || t.homeSlug === ex.exerciseSlug);
                            const plan = prescribe(goal, tEx?.kind ?? 'accessory', level);
                            ex.sets = plan.sets;
                            ex.reps = plan.reps;
                            ex.restSec = plan.restSec;
                          });
                        });
                      });
                      flash('ok', 'Рекомендации по подходам, повторениям и отдыху применены.');
                    }}
                  >
                    Применить рекомендации
                  </button>
                </p>
              </div>

              {draft.days.map((day, dayIndex) => (
                <DayEditor
                  key={day.id}
                  day={day}
                  dayIndex={dayIndex}
                  catalog={catalog}
                  bySlug={bySlug}
                  place={place}
                  updateDraft={updateDraft}
                  goal={goal}
                  level={level}
                />
              ))}

              <div className="btn-row" style={{ marginTop: 16 }}>
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => updateDraft((program) => { program.days.push({ id: uid('day'), name: `День ${program.days.length + 1}`, exercises: [] }); })}
                >
                  <Icon name="plus" size={16} /> Добавить тренировочный день
                </button>
                {isExisting && (
                  <button type="button" className="btn btn--ghost" onClick={() => { const original = data?.programs.find((p) => p.id === draft.id); if (original) { setDraft(cloneProgram(original)); setName(original.name); setGoal(original.goal); setLevel(original.level); flash('ok', 'Изменения отменены.'); } }}>
                    <Icon name="reset" size={16} /> Отменить изменения
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

interface TemplatePickerProps {
  catalog: BuilderExercise[];
  templateId: string;
  setTemplateId: (value: string) => void;
  goal: ProgramGoal;
  setGoal: (value: ProgramGoal) => void;
  level: Level;
  setLevel: (value: Level) => void;
  place: PlaceChoice;
  setPlace: (value: PlaceChoice) => void;
  name: string;
  setName: (value: string) => void;
}

function TemplatePicker({ templateId, setTemplateId, goal, setGoal, level, setLevel, place, setPlace, name, setName }: TemplatePickerProps) {
  const selected = findTemplate(templateId) ?? TEMPLATES[0];
  return (
    <div className="template-picker">
      <div className="grid grid--3">
        {TEMPLATES.map((template) => (
          <button
            key={template.id}
            type="button"
            className="template-card"
            aria-pressed={templateId === template.id}
            onClick={() => setTemplateId(template.id)}
          >
            <span className="template-card__days">{template.daysPerWeek} дня</span>
            <strong>{template.name}</strong>
            <span>{template.summary}</span>
          </button>
        ))}
      </div>
      <div className="form-grid" style={{ marginTop: 18 }}>
        <div className="field">
          <label htmlFor="tpl-goal">Цель</label>
          <select id="tpl-goal" className="select" value={goal} onChange={(e) => setGoal(e.target.value as ProgramGoal)}>
            {GOAL_ENTRIES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="tpl-level">Уровень</label>
          <select id="tpl-level" className="select" value={level} onChange={(e) => setLevel(e.target.value as Level)}>
            {(Object.entries(PROGRAM_LEVEL_LABELS) as [Level, string][]).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="tpl-place">Где занимаетесь</label>
          <select id="tpl-place" className="select" value={place} onChange={(e) => setPlace(e.target.value as PlaceChoice)}>
            <option value="gym">Зал</option>
            <option value="home">Дом</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="tpl-name">Название (необязательно)</label>
          <input id="tpl-name" className="input" type="text" maxLength={80} value={name} placeholder={selected.name} onChange={(e) => setName(e.target.value)} />
        </div>
      </div>
      <p className="tool__note" style={{ marginBottom: 0 }}>
        Шаблон «{selected.name}»: {selected.days.map((d) => d.name).join(' · ')}.
      </p>
    </div>
  );
}

interface DayEditorProps {
  day: ProgramDay;
  dayIndex: number;
  catalog: BuilderExercise[];
  bySlug: Map<string, BuilderExercise>;
  place: PlaceChoice;
  goal: ProgramGoal;
  level: Level;
  updateDraft: (mutator: (program: Program) => void) => void;
}

function DayEditor({ day, dayIndex, catalog, bySlug, place, goal, level, updateDraft }: DayEditorProps) {
  const totalSets = day.exercises.reduce((sum, ex) => sum + ex.sets, 0);

  const mutateDay = (fn: (d: ProgramDay) => void) => updateDraft((program) => { const target = program.days.find((d) => d.id === day.id); if (target) fn(target); });

  const move = (exIndex: number, delta: number) => mutateDay((d) => {
    const next = exIndex + delta;
    if (next < 0 || next >= d.exercises.length) return;
    const [item] = d.exercises.splice(exIndex, 1);
    d.exercises.splice(next, 0, item);
  });

  return (
    <section className="panel day-editor" aria-label={`Тренировочный день ${dayIndex + 1}`}>
      <div className="day-editor__head">
        <div className="day-editor__title">
          <span className="day-editor__num">{String(dayIndex + 1).padStart(2, '0')}</span>
          <div style={{ flex: 1, minWidth: 200 }}>
            <label className="field__label" htmlFor={`day-name-${day.id}`}>Название дня</label>
            <input
              id={`day-name-${day.id}`}
              className="input"
              type="text"
              maxLength={80}
              value={day.name}
              onChange={(e) => mutateDay((d) => { d.name = e.target.value; })}
            />
          </div>
        </div>
        <div className="day-editor__tools">
          <span className="chip">{day.exercises.length} упр.</span>
          <span className="chip chip--yellow">{totalSets} подходов</span>
          <button type="button" className="btn btn--ghost btn--sm btn--icon" aria-label="Дублировать день" title="Дублировать день" onClick={() => {
            updateDraft((program) => {
              const index = program.days.findIndex((d) => d.id === day.id);
              if (index < 0) return;
              const copy: ProgramDay = {
                id: uid('day'),
                name: `${day.name} (копия)`,
                exercises: day.exercises.map((ex) => ({ ...ex, id: uid('pe') })),
              };
              program.days.splice(index + 1, 0, copy);
            });
          }}>
            <Icon name="plus" size={14} />
          </button>
          <button type="button" className="btn btn--ghost btn--sm btn--icon" aria-label="Удалить день" title="Удалить день" onClick={() => updateDraft((program) => { program.days = program.days.filter((d) => d.id !== day.id); })}>
            <Icon name="trash" size={14} />
          </button>
        </div>
      </div>

      {day.exercises.length > 0 ? (
        <ul className="ex-rows">
          {day.exercises.map((ex, exIndex) => {
            const info = bySlug.get(ex.exerciseSlug);
            const kind: ExerciseKind = prescribe(goal, 'main', level).sets === ex.sets && prescribe(goal, 'main', level).reps === ex.reps && prescribe(goal, 'main', level).restSec === ex.restSec ? 'main' : 'accessory';
            return (
              <li className="ex-row" key={ex.id}>
                <div className="ex-row__name">
                  <a href={`/exercises/${ex.exerciseSlug}/`} target="_blank" rel="noopener noreferrer">{ex.name}</a>
                  <span className="mono-label">
                    {info ? MUSCLE_GROUPS[info.muscleGroup] : 'Упражнение'} · {kind === 'main' ? 'базовое' : 'вспомогательное'}
                  </span>
                </div>
                <div className="ex-row__field">
                  <label htmlFor={`sets-${ex.id}`}>Подходы</label>
                  <div className="stepper stepper--sm">
                    <button type="button" className="stepper__btn" aria-label={`Уменьшить подходы для ${ex.name}`} onClick={() => mutateDay((d) => { const target = d.exercises.find((x) => x.id === ex.id); if (target) target.sets = Math.max(1, target.sets - 1); })}><Icon name="minus" size={13} /></button>
                    <output className="stepper__value" id={`sets-${ex.id}`}>{ex.sets}</output>
                    <button type="button" className="stepper__btn" aria-label={`Увеличить подходы для ${ex.name}`} onClick={() => mutateDay((d) => { const target = d.exercises.find((x) => x.id === ex.id); if (target) target.sets = Math.min(12, target.sets + 1); })}><Icon name="plus" size={13} /></button>
                  </div>
                </div>
                <div className="ex-row__field">
                  <label htmlFor={`reps-${ex.id}`}>Повторы</label>
                  <input
                    id={`reps-${ex.id}`}
                    className="input input--sm"
                    type="text"
                    maxLength={20}
                    value={ex.reps}
                    onChange={(e) => mutateDay((d) => { const target = d.exercises.find((x) => x.id === ex.id); if (target) target.reps = e.target.value; })}
                  />
                </div>
                <div className="ex-row__field">
                  <label htmlFor={`rest-${ex.id}`}>Отдых</label>
                  <select
                    id={`rest-${ex.id}`}
                    className="select select--sm"
                    value={ex.restSec}
                    onChange={(e) => mutateDay((d) => { const target = d.exercises.find((x) => x.id === ex.id); if (target) target.restSec = Number(e.target.value); })}
                  >
                    {REST_OPTIONS.map((sec) => <option key={sec} value={sec}>{sec} с</option>)}
                    {!REST_OPTIONS.includes(ex.restSec) && <option value={ex.restSec}>{ex.restSec} с</option>}
                  </select>
                </div>
                <div className="ex-row__actions">
                  <button type="button" className="icon-btn icon-btn--sm" aria-label={`Переместить ${ex.name} выше`} disabled={exIndex === 0} onClick={() => move(exIndex, -1)}>↑</button>
                  <button type="button" className="icon-btn icon-btn--sm" aria-label={`Переместить ${ex.name} ниже`} disabled={exIndex === day.exercises.length - 1} onClick={() => move(exIndex, 1)}>↓</button>
                  <button type="button" className="icon-btn icon-btn--sm" aria-label={`Удалить ${ex.name} из дня`} onClick={() => mutateDay((d) => { d.exercises = d.exercises.filter((x) => x.id !== ex.id); })}><Icon name="trash" size={13} /></button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="panel__text" style={{ margin: '4px 0 14px' }}>В этом дне пока нет упражнений. Добавьте из каталога ниже.</p>
      )}

      <AddExercise
        catalog={catalog}
        place={place}
        onAdd={(slug, kind) => {
          const info = bySlug.get(slug);
          if (!info) return;
          const plan = prescribe(goal, kind, level);
          mutateDay((d) => {
            d.exercises.push({ id: uid('pe'), exerciseSlug: slug, name: info.name, sets: plan.sets, reps: plan.reps, restSec: plan.restSec });
          });
        }}
      />
    </section>
  );
}

function AddExercise({ catalog, place, onAdd }: { catalog: BuilderExercise[]; place: PlaceChoice; onAdd: (slug: string, kind: ExerciseKind) => void }) {
  const [slug, setSlug] = useState('');
  const [kind, setKind] = useState<ExerciseKind>('accessory');

  const available = useMemo(() => catalog.filter((item) => place === 'gym' || item.places.includes('home')), [catalog, place]);
  const groups = useMemo(() => {
    const map = new Map<MuscleGroup, BuilderExercise[]>();
    for (const item of available) {
      const list = map.get(item.muscleGroup) ?? [];
      list.push(item);
      map.set(item.muscleGroup, list);
    }
    return [...map.entries()];
  }, [available]);

  return (
    <div className="add-exercise">
      <div className="field">
        <label htmlFor="add-exercise-slug">Добавить упражнение</label>
        <select id="add-exercise-slug" className="select" value={slug} onChange={(e) => setSlug(e.target.value)}>
          <option value="">Выберите из каталога…</option>
          {groups.map(([group, items]) => (
            <optgroup key={group} label={MUSCLE_GROUPS[group]}>
              {items.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
            </optgroup>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="add-exercise-kind">Тип</label>
        <select id="add-exercise-kind" className="select" value={kind} onChange={(e) => setKind(e.target.value as ExerciseKind)}>
          <option value="main">Базовое (тяжёлое)</option>
          <option value="accessory">Вспомогательное (изоляция)</option>
        </select>
      </div>
      <button
        type="button"
        className="btn"
        disabled={!slug}
        onClick={() => { if (slug) { onAdd(slug, kind); setSlug(''); } }}
      >
        <Icon name="plus" size={16} /> Добавить
      </button>
    </div>
  );
}
