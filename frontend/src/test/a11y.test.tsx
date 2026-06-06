import { render } from '@testing-library/react';
import { axe } from 'jest-axe';
import { describe, expect, it } from 'vitest';
import MealPlanView from '../components/MealPlanView';
import { makePlan } from './fixtures';

describe('accessibility', () => {
  it('MealPlanView (recipe cards, tracker, grocery, budget) has no axe violations', async () => {
    const { container } = render(
      <main>
        <MealPlanView
          plan={makePlan()}
          choices={{}}
          onChoiceChange={() => {}}
          checkedGroceries={new Set()}
          onToggleGrocery={() => {}}
          calorieTarget={2000}
          onTargetChange={() => {}}
        />
      </main>,
    );
    const results = await axe(container);
    expect(results.violations).toEqual([]);
  });
});
