import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import RecipeCard from '../components/RecipeCard';
import { makeMeal } from './fixtures';

describe('RecipeCard', () => {
  it('shows the healthier nutrition by default and switches on toggle', () => {
    const meal = makeMeal();
    const onVariantChange = vi.fn();
    const { rerender } = render(
      <RecipeCard meal={meal} variant="healthier" onVariantChange={onVariantChange} />,
    );
    expect(screen.getByTestId('nutrition-lunch')).toHaveTextContent('320 kcal');

    fireEvent.click(screen.getByRole('button', { name: /tastier/i }));
    expect(onVariantChange).toHaveBeenCalledWith('tastier');

    rerender(<RecipeCard meal={meal} variant="tastier" onVariantChange={onVariantChange} />);
    expect(screen.getByTestId('nutrition-lunch')).toHaveTextContent('450 kcal');
    expect(screen.getByRole('button', { name: /tastier/i })).toHaveAttribute('aria-pressed', 'true');
  });

  it('renders steps as a checkable cooking to-do list', () => {
    render(<RecipeCard meal={makeMeal()} variant="healthier" onVariantChange={() => {}} />);
    const step = screen.getByRole('checkbox', { name: /rinse dal/i });
    fireEvent.click(step);
    expect(step).toBeChecked();
  });
});
