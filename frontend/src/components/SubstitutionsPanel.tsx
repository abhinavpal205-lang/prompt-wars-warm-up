import { chosenRecipe } from '../lib/calories';
import type { Meal, VariantChoices } from '../types';

interface Props {
  meals: Meal[];
  choices: VariantChoices;
}

export default function SubstitutionsPanel({ meals, choices }: Props) {
  const entries = meals.flatMap((meal) => {
    const recipe = chosenRecipe(meal, choices);
    return recipe.substitutions.map((sub) => ({ slot: meal.slot, title: recipe.title, sub }));
  });

  if (entries.length === 0) return null;

  return (
    <section className="card" aria-labelledby="subs-heading">
      <h2 id="subs-heading">Substitutions</h2>
      <ul>
        {entries.map(({ slot, title, sub }, i) => (
          <li key={i}>
            <strong style={{ textTransform: 'capitalize' }}>{slot}</strong> ({title}): swap{' '}
            {sub.original_ingredient} → {sub.substitute}{' '}
            <span className="muted">({sub.reason})</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
