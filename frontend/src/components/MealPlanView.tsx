import type { DayPlan, MealSlot, Variant, VariantChoices } from '../types';
import BudgetBadge from './BudgetBadge';
import CalorieTracker from './CalorieTracker';
import GroceryList from './GroceryList';
import RecipeCard from './RecipeCard';
import SubstitutionsPanel from './SubstitutionsPanel';

interface Props {
  plan: DayPlan;
  choices: VariantChoices;
  onChoiceChange: (slot: MealSlot, variant: Variant) => void;
  checkedGroceries: Set<string>;
  onToggleGrocery: (name: string) => void;
  calorieTarget: number | null;
  onTargetChange: (target: number | null) => void;
}

export default function MealPlanView({
  plan,
  choices,
  onChoiceChange,
  checkedGroceries,
  onToggleGrocery,
  calorieTarget,
  onTargetChange,
}: Props) {
  return (
    <section aria-labelledby="plan-heading">
      <h2 id="plan-heading">
        Your plan for {plan.date} <span className="muted">({plan.servings} serving{plan.servings > 1 ? 's' : ''})</span>
      </h2>

      {plan.safety_notes.map((note, i) => (
        <p key={i} role="alert" className="card" style={{ color: 'var(--danger)' }}>
          {note}
        </p>
      ))}

      {plan.meals.map((meal) => (
        <RecipeCard
          key={meal.slot}
          meal={meal}
          variant={choices[meal.slot] ?? 'healthier'}
          onVariantChange={(v) => onChoiceChange(meal.slot, v)}
        />
      ))}

      <CalorieTracker
        meals={plan.meals}
        choices={choices}
        target={calorieTarget}
        onTargetChange={onTargetChange}
      />
      <BudgetBadge report={plan.budget} />
      <GroceryList
        items={plan.grocery_list}
        currency={plan.budget.currency}
        checked={checkedGroceries}
        onToggle={onToggleGrocery}
      />
      <SubstitutionsPanel meals={plan.meals} choices={choices} />
    </section>
  );
}
