import { useMemo, useState } from 'react';
import {
  EQUIPMENT_LABELS,
  LEVEL_LABELS,
  MUSCLE_GROUPS,
  PATTERN_LABELS,
  PLACE_LABELS,
  type Equipment,
  type ExerciseLevel,
  type ExercisePattern,
  type MuscleGroup,
  type Place,
} from '../data/taxonomy';
import Icon from './ui/Icon';

export interface CatalogExercise {
  slug: string;
  name: string;
  aliases: string[];
  muscleGroup: MuscleGroup;
  equipment: Equipment;
  level: ExerciseLevel;
  places: Place[];
  pattern: ExercisePattern;
  summary: string;
}

const GROUPS = Object.entries(MUSCLE_GROUPS) as [MuscleGroup, string][];
const EQUIPMENT = Object.entries(EQUIPMENT_LABELS) as [Equipment, string][];
const PLACES = Object.entries(PLACE_LABELS) as [Place, string][];

export default function ExerciseCatalog({ exercises }: { exercises: CatalogExercise[] }) {
  const [group, setGroup] = useState<MuscleGroup | 'all'>('all');
  const [equipment, setEquipment] = useState<Equipment | 'all'>('all');
  const [place, setPlace] = useState<Place | 'all'>('all');
  const [level, setLevel] = useState<ExerciseLevel | 0>(0);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (group !== 'all' && ex.muscleGroup !== group) return false;
      if (equipment !== 'all' && ex.equipment !== equipment) return false;
      if (place !== 'all' && !ex.places.includes(place)) return false;
      if (level && ex.level !== level) return false;
      if (q) {
        const hay = `${ex.name} ${ex.aliases.join(' ')} ${ex.summary}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [exercises, group, equipment, place, level, query]);

  const hasFilters = group !== 'all' || equipment !== 'all' || place !== 'all' || level !== 0 || query.trim() !== '';

  const countByGroup = useMemo(() => {
    const map = new Map<string, number>();
    for (const ex of exercises) map.set(ex.muscleGroup, (map.get(ex.muscleGroup) ?? 0) + 1);
    return map;
  }, [exercises]);

  return (
    <div className="catalog">
      <div className="catalog__filters">
        <div className="field catalog__search">
          <label htmlFor="ex-search">Поиск упражнения</label>
          <input
            id="ex-search"
            className="input"
            type="search"
            placeholder="Например: присед, тяга, бицепс…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
          />
        </div>

        <div className="filter-group" role="group" aria-label="Группа мышц">
          <span className="filter-group__label">Группа мышц</span>
          <div className="chip-row">
            <button type="button" className="filter-btn" aria-pressed={group === 'all'} onClick={() => setGroup('all')}>
              Все <span className="filter-btn__count">{exercises.length}</span>
            </button>
            {GROUPS.map(([key, label]) => (
              <button key={key} type="button" className="filter-btn" aria-pressed={group === key} onClick={() => setGroup(key)}>
                {label} <span className="filter-btn__count">{countByGroup.get(key) ?? 0}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="catalog__selects">
          <div className="field">
            <label htmlFor="ex-equipment">Инвентарь</label>
            <select id="ex-equipment" className="select" value={equipment} onChange={(e) => setEquipment(e.target.value as Equipment | 'all')}>
              <option value="all">Любой</option>
              {EQUIPMENT.map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="ex-place">Место</label>
            <select id="ex-place" className="select" value={place} onChange={(e) => setPlace(e.target.value as Place | 'all')}>
              <option value="all">Везде</option>
              {PLACES.map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="ex-level">Уровень</label>
            <select id="ex-level" className="select" value={level} onChange={(e) => setLevel(Number(e.target.value) as ExerciseLevel | 0)}>
              <option value={0}>Любой</option>
              <option value={1}>{LEVEL_LABELS[1]}</option>
              <option value={2}>{LEVEL_LABELS[2]}</option>
              <option value={3}>{LEVEL_LABELS[3]}</option>
            </select>
          </div>
        </div>
      </div>

      <div className="catalog__bar">
        <span className="catalog__found" aria-live="polite">
          Найдено: <b>{filtered.length}</b> из {exercises.length}
        </span>
        {hasFilters && (
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => {
              setGroup('all');
              setEquipment('all');
              setPlace('all');
              setLevel(0);
              setQuery('');
            }}
          >
            <Icon name="reset" size={14} /> Сбросить фильтры
          </button>
        )}
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid--wide">
          {filtered.map((ex) => {
            return (
              <a className="exercise-card" href={`/exercises/${ex.slug}/`} key={ex.slug}>
                <div className="exercise-card__top">
                  <span className="exercise-card__group">{MUSCLE_GROUPS[ex.muscleGroup]}</span>
                  <span className="exercise-card__level" title={`Уровень: ${LEVEL_LABELS[ex.level]}`}>
                    {[1, 2, 3].map((n) => (
                      <i key={n} className={n <= ex.level ? 'is-on' : ''} />
                    ))}
                  </span>
                </div>
                <h3 className="exercise-card__name">{ex.name}</h3>
                <p className="exercise-card__summary">{ex.summary}</p>
                <div className="exercise-card__meta">
                  <span><Icon name="dumbbell" size={13} /> {EQUIPMENT_LABELS[ex.equipment]}</span>
                  <span>{ex.places.map((p) => PLACE_LABELS[p]).join(' / ')}</span>
                </div>
                <div className="exercise-card__foot">
                  <span>{PATTERN_LABELS[ex.pattern]}</span>
                  <span className="exercise-card__arrow" aria-hidden="true">→</span>
                </div>
              </a>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          По выбранным фильтрам ничего нет. Сбросьте часть условий или измените запрос.
        </div>
      )}
    </div>
  );
}
