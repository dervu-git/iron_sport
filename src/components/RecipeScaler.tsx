import { useMemo, useState } from 'react';
import Icon from './ui/Icon';

export interface ScaledRecipe {
  title: string;
  servings: number;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  ingredients: { name: string; amount: string }[];
  steps: string[];
}

function scaleAmount(amount: string, factor: number): string {
  if (factor === 1) return amount;
  return amount.replace(/(\d+(?:[.,]\d+)?)/g, (match) => {
    const value = parseFloat(match.replace(',', '.')) * factor;
    const rounded = Math.round(value * 10) / 10;
    return String(rounded).replace('.', ',');
  });
}

export default function RecipeScaler({ recipe }: { recipe: ScaledRecipe }) {
  const [servings, setServings] = useState(recipe.servings);
  const factor = servings / recipe.servings;

  const totals = useMemo(
    () => ({
      kcal: Math.round(recipe.kcal * servings),
      protein: Math.round(recipe.protein * servings),
      fat: Math.round(recipe.fat * servings),
      carbs: Math.round(recipe.carbs * servings),
    }),
    [recipe, servings],
  );

  const change = (delta: number) => setServings((s) => Math.min(12, Math.max(1, s + delta)));

  return (
    <div className="recipe-scaler">
      <div className="recipe-scaler__head">
        <div>
          <p className="mono-label" style={{ marginBottom: 4 }}>Порции</p>
          <div className="stepper" role="group" aria-label="Количество порций">
            <button type="button" className="stepper__btn" onClick={() => change(-1)} aria-label="Уменьшить количество порций" disabled={servings <= 1}>
              <Icon name="minus" size={16} />
            </button>
            <output className="stepper__value" aria-live="polite">{servings}</output>
            <button type="button" className="stepper__btn" onClick={() => change(1)} aria-label="Увеличить количество порций" disabled={servings >= 12}>
              <Icon name="plus" size={16} />
            </button>
          </div>
        </div>
        <div className="recipe-scaler__totals">
          <div><b>{totals.kcal}</b><span>ккал всего</span></div>
          <div><b>{totals.protein}</b><span>г белка</span></div>
          <div><b>{totals.fat}</b><span>г жиров</span></div>
          <div><b>{totals.carbs}</b><span>г углеводов</span></div>
        </div>
      </div>

      <h2 className="recipe-scaler__h">Ингредиенты <span className="mono-label">на {servings} {servings === 1 ? 'порцию' : servings < 5 ? 'порции' : 'порций'}</span></h2>
      <ul className="ingredient-list">
        {recipe.ingredients.map((ingredient) => (
          <li key={ingredient.name}>
            <span>{ingredient.name}</span>
            <b>{scaleAmount(ingredient.amount, factor)}</b>
          </li>
        ))}
      </ul>

      <h2 className="recipe-scaler__h">Приготовление</h2>
      <ol className="step-list">
        {recipe.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </div>
  );
}
