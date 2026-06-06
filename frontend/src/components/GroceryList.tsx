import { useMemo, useState } from 'react';
import type { Ingredient } from '../types';

interface Props {
  items: Ingredient[];
  currency: string;
  checked: Set<string>;
  onToggle: (name: string) => void;
}

export default function GroceryList({ items, currency, checked, onToggle }: Props) {
  const [copied, setCopied] = useState(false);

  const grouped = useMemo(() => {
    const byCategory = new Map<string, Ingredient[]>();
    for (const item of items) {
      const list = byCategory.get(item.category) ?? [];
      list.push(item);
      byCategory.set(item.category, list);
    }
    return [...byCategory.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [items]);

  const copyList = async () => {
    const text = grouped
      .map(
        ([category, list]) =>
          `${category.toUpperCase()}\n` +
          list
            .map((i) => `  [${checked.has(i.name) ? 'x' : ' '}] ${i.quantity} ${i.name}${i.on_hand ? ' (at home)' : ''}`)
            .join('\n'),
      )
      .join('\n');
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="card" aria-labelledby="grocery-heading">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2 id="grocery-heading" style={{ margin: 0 }}>
          Grocery list
        </h2>
        <button onClick={copyList}>Copy list</button>
      </div>
      <span role="status" aria-live="polite" className="muted">
        {copied ? 'Copied to clipboard!' : ''}
      </span>
      {grouped.map(([category, list]) => (
        <div key={category}>
          <h3 style={{ textTransform: 'capitalize', marginBottom: 'var(--space-1)' }}>{category}</h3>
          <ul style={{ listStyle: 'none', paddingLeft: 0, marginTop: 0 }}>
            {list.map((item) => (
              <li key={item.name}>
                <label style={{ display: 'flex', gap: 8, fontWeight: 400, alignItems: 'baseline' }}>
                  <input
                    type="checkbox"
                    checked={checked.has(item.name)}
                    onChange={() => onToggle(item.name)}
                    style={{ width: 'auto' }}
                  />
                  <span style={{ textDecoration: checked.has(item.name) ? 'line-through' : 'none' }}>
                    {item.quantity} {item.name} — ~{item.estimated_unit_cost.toFixed(0)} {currency}
                    {item.on_hand && <span className="muted"> (already at home)</span>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
