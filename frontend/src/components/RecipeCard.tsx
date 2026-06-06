import { useId, useState } from 'react';
import type { Meal, Variant } from '../types';
import { chosenRecipe } from '../lib/calories';
import RecipeQA from './RecipeQA';

interface Props {
  meal: Meal;
  variant: Variant;
  onVariantChange: (variant: Variant) => void;
}

export default function RecipeCard({ meal, variant, onVariantChange }: Props) {
  const recipe = chosenRecipe(meal, { [meal.slot]: variant });
  const [doneSteps, setDoneSteps] = useState<Set<number>>(new Set());
  const headingId = useId();

  const toggleStep = (i: number) => {
    const next = new Set(doneSteps);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setDoneSteps(next);
  };

  return (
    <article className={`card variant-${variant}`} aria-labelledby={headingId}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h3 id={headingId} style={{ margin: 0, textTransform: 'capitalize' }}>
          {meal.slot}: {recipe.title}
        </h3>
        <div role="group" aria-label={`Choose ${meal.slot} recipe variant`}>
          {(['healthier', 'tastier'] as const).map((v) => (
            <button
              key={v}
              aria-pressed={variant === v}
              className={variant === v ? 'primary' : ''}
              onClick={() => onVariantChange(v)}
              style={{ marginLeft: 4 }}
            >
              {v === 'healthier' ? '🥗 Healthier' : '😋 Tastier'}
            </button>
          ))}
        </div>
      </div>

      <p>{recipe.description}</p>
      <p className="muted">
        {recipe.why_this_variant} · Prep {recipe.prep_time_minutes} min · Cook{' '}
        {recipe.cook_time_minutes} min
      </p>
      <p className="muted" data-testid={`nutrition-${meal.slot}`}>
        Per serving: {recipe.nutrition.calories} kcal · {recipe.nutrition.protein_g} g protein ·{' '}
        {recipe.nutrition.carbs_g} g carbs · {recipe.nutrition.fat_g} g fat
      </p>

      <h4>Ingredients</h4>
      <ul>
        {recipe.ingredients.map((ing) => (
          <li key={ing.name}>
            {ing.quantity} {ing.name}
            {ing.on_hand && <span className="muted"> (already at home)</span>}
          </li>
        ))}
      </ul>

      <h4>Cooking to-do list</h4>
      <ol style={{ listStyle: 'none', paddingLeft: 0 }}>
        {recipe.steps.map((step, i) => (
          <li key={i} style={{ marginBottom: 4 }}>
            <label style={{ display: 'flex', gap: 8, fontWeight: 400, alignItems: 'baseline' }}>
              <input
                type="checkbox"
                checked={doneSteps.has(i)}
                onChange={() => toggleStep(i)}
                style={{ width: 'auto' }}
              />
              <span style={{ textDecoration: doneSteps.has(i) ? 'line-through' : 'none' }}>
                {i + 1}. {step}
              </span>
            </label>
          </li>
        ))}
      </ol>

      <RecipeQA recipe={recipe} />
    </article>
  );
}
