import { describe, expect, it } from 'vitest';
import { chosenRecipe, dailyTotals, mealNutrition, targetProgress } from '../lib/calories';
import { makeMeal } from './fixtures';

describe('calories lib', () => {
  it('defaults to the healthier variant', () => {
    const meal = makeMeal();
    expect(chosenRecipe(meal, {}).variant).toBe('healthier');
    expect(mealNutrition(meal, {}).calories).toBe(320);
  });

  it('respects an explicit tastier choice', () => {
    const meal = makeMeal();
    expect(mealNutrition(meal, { lunch: 'tastier' }).calories).toBe(450);
  });

  it('sums daily totals across mixed variant choices', () => {
    const meals = [makeMeal('lunch'), makeMeal('dinner')];
    const totals = dailyTotals(meals, { dinner: 'tastier' });
    expect(totals.calories).toBe(320 + 450);
    expect(totals.protein_g).toBe(18 + 16);
    expect(totals.carbs_g).toBe(45 + 48);
    expect(totals.fat_g).toBe(8 + 18);
  });

  it('returns zero totals for no meals', () => {
    expect(dailyTotals([], {})).toEqual({ calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 });
  });

  it('computes clamped target progress', () => {
    expect(targetProgress(1000, 2000)).toBe(50);
    expect(targetProgress(3000, 2000)).toBe(100); // clamped
    expect(targetProgress(500, null)).toBe(0);
    expect(targetProgress(500, 0)).toBe(0);
  });
});
