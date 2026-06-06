import { dailyTotals, mealNutrition, targetProgress } from '../lib/calories';
import type { Meal, VariantChoices } from '../types';

interface Props {
  meals: Meal[];
  choices: VariantChoices;
  target: number | null;
  onTargetChange: (target: number | null) => void;
}

export default function CalorieTracker({ meals, choices, target, onTargetChange }: Props) {
  const totals = dailyTotals(meals, choices);
  const progress = targetProgress(totals.calories, target);

  return (
    <section className="card" aria-labelledby="tracker-heading">
      <h2 id="tracker-heading">Calories &amp; macros</h2>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <caption className="muted" style={{ textAlign: 'left' }}>
          Per-meal nutrition (chosen variant, per serving)
        </caption>
        <thead>
          <tr>
            <th scope="col" style={{ textAlign: 'left' }}>Meal</th>
            <th scope="col">kcal</th>
            <th scope="col">Protein</th>
            <th scope="col">Carbs</th>
            <th scope="col">Fat</th>
          </tr>
        </thead>
        <tbody>
          {meals.map((meal) => {
            const n = mealNutrition(meal, choices);
            return (
              <tr key={meal.slot}>
                <th scope="row" style={{ textAlign: 'left', textTransform: 'capitalize' }}>
                  {meal.slot}
                </th>
                <td align="center">{n.calories}</td>
                <td align="center">{n.protein_g} g</td>
                <td align="center">{n.carbs_g} g</td>
                <td align="center">{n.fat_g} g</td>
              </tr>
            );
          })}
          <tr style={{ fontWeight: 700, borderTop: '2px solid var(--border)' }}>
            <th scope="row" style={{ textAlign: 'left' }}>Daily total</th>
            <td align="center">{totals.calories}</td>
            <td align="center">{totals.protein_g} g</td>
            <td align="center">{totals.carbs_g} g</td>
            <td align="center">{totals.fat_g} g</td>
          </tr>
        </tbody>
      </table>

      <div className="row" style={{ marginTop: 'var(--space-4)' }}>
        <div>
          <label htmlFor="cal-target">Daily calorie target (optional)</label>
          <input
            id="cal-target"
            type="number"
            min={0}
            value={target ?? ''}
            placeholder="e.g. 2000"
            onChange={(e) => onTargetChange(e.target.value === '' ? null : Number(e.target.value))}
            style={{ width: 160 }}
          />
        </div>
        {target ? (
          <div
            role="meter"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Calorie target progress: ${progress}%`}
            style={{
              width: 72,
              height: 72,
              borderRadius: '50%',
              display: 'grid',
              placeItems: 'center',
              fontWeight: 700,
              background: `conic-gradient(var(--accent) ${progress * 3.6}deg, var(--border) 0deg)`,
            }}
          >
            <span
              style={{
                background: 'var(--surface)',
                borderRadius: '50%',
                width: 54,
                height: 54,
                display: 'grid',
                placeItems: 'center',
                fontSize: 'var(--fs-s)',
              }}
            >
              {progress}%
            </span>
          </div>
        ) : null}
      </div>
    </section>
  );
}
