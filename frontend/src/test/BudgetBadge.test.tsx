import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import BudgetBadge from '../components/BudgetBadge';
import { makeBudget } from './fixtures';

describe('BudgetBadge', () => {
  it.each([
    ['feasible', 'Within budget'],
    ['tight', 'Tight'],
    ['over', 'Over budget'],
    ['no_budget_set', 'No budget set'],
  ] as const)('shows the right label for %s', (status, label) => {
    render(<BudgetBadge report={makeBudget(status)} />);
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it('shows the explanation message and per-meal estimates', () => {
    render(<BudgetBadge report={makeBudget('feasible')} />);
    expect(screen.getByText(/fits your budget/)).toBeInTheDocument();
    expect(screen.getByText(/lunch/i)).toBeInTheDocument();
  });
});
