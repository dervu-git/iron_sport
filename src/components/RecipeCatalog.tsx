import { useMemo, useState } from 'react';
import { GOAL_LABELS, MEAL_LABELS, type MealType, type RecipeGoal } from '../data/taxonomy';
import Icon from './ui/Icon';

export interface CatalogRecipe {
  slug: string;
  title: string;
  summary: string;
  goal: RecipeGoal;
  meal: MealType;
  servings: number;
  timeMinutes: number;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  tags: string[];
}

const GOALS = Object.entries(GOAL_LABELS) as [RecipeGoal, string][];
const MEALS = Object.entries(MEAL_LABELS) as [MealType, string][];

export default function RecipeCatalog({ recipes }: { recipes: CatalogRecipe[] }) {
  const [goal, setGoal] = useState<RecipeGoal | 'all'>('all');
  const [meal, setMeal] = useState<MealType | 'all'>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'default' | 'kcal-asc' | 'kcal-desc' | 'protein' | 'time'>('default');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = recipes.filter((recipe) => {
      if (goal !== 'all' && recipe.goal !== goal) return false;
      if (meal !== 'all' && recipe.meal !== meal) return false;
      if (q) {
        const hay = `${recipe.title} ${recipe.summary} ${recipe.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (sort === 'kcal-asc') return a.kcal - b.kcal;
      if (sort === 'kcal-desc') return b.kcal - a.kcal;
      if (sort === 'protein') return b.protein - a.protein;
      if (sort === 'time') return a.timeMinutes - b.timeMinutes;
      return 0;
    });
  }, [recipes, goal, meal, query, sort]);

  return (
    <div className="catalog">
      <div className="catalog__filters">
        <div className="catalog__search-row">
          <div className="field catalog__search">
            <label htmlFor="recipe-search">Поиск по рецептам</label>
            <input
              id="recipe-search"
              className="input"
              type="search"
              placeholder="Курица, творог, завтрак…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoComplete="off"
            />
          </div>
          <div className="field">
            <label htmlFor="recipe-sort">Сортировка</label>
            <select id="recipe-sort" className="select" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
              <option value="default">По умолчанию</option>
              <option value="kcal-asc">Сначала менее калорийные</option>
              <option value="kcal-desc">Сначала более калорийные</option>
              <option value="protein">Больше белка</option>
              <option value="time">Быстрее готовить</option>
            </select>
          </div>
        </div>

        <div className="filter-group" role="group" aria-label="Цель">
          <span className="filter-group__label">Цель</span>
          <div className="chip-row">
            <button type="button" className="filter-btn" aria-pressed={goal === 'all'} onClick={() => setGoal('all')}>Все</button>
            {GOALS.map(([key, label]) => (
              <button key={key} type="button" className="filter-btn" aria-pressed={goal === key} onClick={() => setGoal(key)}>{label}</button>
            ))}
          </div>
        </div>

        <div className="filter-group" role="group" aria-label="Приём пищи">
          <span className="filter-group__label">Приём пищи</span>
          <div className="chip-row">
            <button type="button" className="filter-btn" aria-pressed={meal === 'all'} onClick={() => setMeal('all')}>Любой</button>
            {MEALS.map(([key, label]) => (
              <button key={key} type="button" className="filter-btn" aria-pressed={meal === key} onClick={() => setMeal(key)}>{label}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="catalog__bar">
        <span className="catalog__found" aria-live="polite">Найдено: <b>{filtered.length}</b> из {recipes.length}</span>
        <span className="mono-label">КБЖУ указаны на одну порцию</span>
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid--wide">
          {filtered.map((recipe) => (
            <a className="recipe-card" href={`/recipes/${recipe.slug}/`} key={recipe.slug}>
              <div className="recipe-card__meta">
                <span className="chip chip--yellow">{recipe.kcal} ккал</span>
                <span className="chip">{GOAL_LABELS[recipe.goal]}</span>
                <span className="chip">{MEAL_LABELS[recipe.meal]}</span>
              </div>
              <h3>{recipe.title}</h3>
              <p>{recipe.summary}</p>
              <div className="recipe-card__macros">
                <span><b>{recipe.protein}</b> Б</span>
                <span><b>{recipe.fat}</b> Ж</span>
                <span><b>{recipe.carbs}</b> У</span>
              </div>
              <div className="recipe-card__foot">
                <span><Icon name="clock" size={13} /> {recipe.timeMinutes} мин</span>
                <span>{recipe.servings} {recipe.servings === 1 ? 'порция' : recipe.servings < 5 ? 'порции' : 'порций'}</span>
              </div>
            </a>
          ))}
        </div>
      ) : (
        <div className="empty-state">Ничего не найдено. Измените фильтры или поисковый запрос.</div>
      )}
    </div>
  );
}
