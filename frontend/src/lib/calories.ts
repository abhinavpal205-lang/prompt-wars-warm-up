// Pure nutrition aggregation — unit tested, no model arithmetic.

import type { Meal, NutritionInfo, VariantChoices } from '../types';

export function chosenRecipe(meal: Meal, choices: VariantChoices) {
  return choices[meal.slot] === 'tastier' ? meal.tastier : meal.healthier;
}

export function mealNutrition(meal: Meal, choices: VariantChoices): NutritionInfo {
  return chosenRecipe(meal, choices).nutrition;
}

export function dailyTotals(meals: Meal[], choices: VariantChoices): NutritionInfo {
  return meals.reduce<NutritionInfo>(
    (acc, meal) => {
      const n = mealNutrition(meal, choices);
      return {
        calories: acc.calories + n.calories,
        protein_g: acc.protein_g + n.protein_g,
        carbs_g: acc.carbs_g + n.carbs_g,
        fat_g: acc.fat_g + n.fat_g,
      };
    },
    { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 },
  );
}

/** 0–100, clamped, for the calorie-target progress ring. */
export function targetProgress(calories: number, target: number | null): number {
  if (!target || target <= 0) return 0;
  return Math.min(100, Math.round((calories / target) * 100));
}
