import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import GroceryList from '../components/GroceryList';
import { groceryItems } from './fixtures';

describe('GroceryList', () => {
  it('renders items grouped by category with costs', () => {
    render(<GroceryList items={groceryItems} currency="INR" checked={new Set()} onToggle={() => {}} />);
    expect(screen.getByRole('heading', { name: /grains/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /produce/i })).toBeInTheDocument();
    expect(screen.getByText(/toor dal/)).toBeInTheDocument();
    expect(screen.getByText(/already at home/)).toBeInTheDocument();
  });

  it('toggles items via checkbox', () => {
    const onToggle = vi.fn();
    render(<GroceryList items={groceryItems} currency="INR" checked={new Set()} onToggle={onToggle} />);
    fireEvent.click(screen.getByRole('checkbox', { name: /toor dal/i }));
    expect(onToggle).toHaveBeenCalledWith('toor dal');
  });

  it('shows checked items as checked', () => {
    render(
      <GroceryList items={groceryItems} currency="INR" checked={new Set(['toor dal'])} onToggle={() => {}} />,
    );
    expect(screen.getByRole('checkbox', { name: /toor dal/i })).toBeChecked();
  });
});
