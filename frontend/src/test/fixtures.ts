import type { BudgetReport, DayPlan, Ingredient, Meal, Recipe, Variant } from '../types';

export function makeRecipe(variant: Variant, overrides: Partial<Recipe> = {}): Recipe {
  return {
    title: 'Dal Tadka',
    variant,
    description: 'Comforting lentils.',
    prep_time_minutes: 10,
    cook_time_minutes: 25,
    ingredients: [
      { name: 'toor dal', quantity: '200 g', estimated_unit_cost: 40, category: 'grains', on_hand: false },
      { name: 'tomato', quantity: '2', estimated_unit_cost: 20, category: 'produce', on_hand: false },
    ],
    steps: ['Rinse dal.', 'Pressure-cook.', 'Temper spices.'],
    nutrition:
      variant === 'healthier'
        ? { calories: 320, protein_g: 18, carbs_g: 45, fat_g: 8 }
        : { calories: 450, protein_g: 16, carbs_g: 48, fat_g: 18 },
    substitutions: [{ original_ingredient: 'ghee', substitute: 'oil', reason: 'budget' }],
    why_this_variant: `The ${variant} take.`,
    ...overrides,
  };
}

export function makeMeal(slot: Meal['slot'] = 'lunch'): Meal {
  return { slot, healthier: makeRecipe('healthier'), tastier: makeRecipe('tastier') };
}

export function makeBudget(status: BudgetReport['status'] = 'feasible'): BudgetReport {
  return {
    currency: 'INR',
    budget_amount: status === 'no_budget_set' ? null : 500,
    estimated_total: 60,
    per_meal_estimates: { lunch: 60 },
    status,
    message: 'Estimated total 60.00 INR fits your budget of 500.00 INR.',
  };
}

export const groceryItems: Ingredient[] = [
  { name: 'toor dal', quantity: '200 g', estimated_unit_cost: 40, category: 'grains', on_hand: false },
  { name: 'tomato', quantity: '2', estimated_unit_cost: 20, category: 'produce', on_hand: true },
];

export function makePlan(): DayPlan {
  return {
    date: '2026-06-06',
    servings: 2,
    meals: [makeMeal()],
    grocery_list: groceryItems,
    budget: makeBudget(),
    daily_nutrition_totals: { calories: 320, protein_g: 18, carbs_g: 45, fat_g: 8 },
    safety_notes: [],
  };
}
