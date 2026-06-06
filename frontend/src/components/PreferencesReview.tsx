import { useState } from 'react';
import type { MealSlot, StructuredPreferences } from '../types';

interface Props {
  preferences: StructuredPreferences;
  onConfirm: (prefs: StructuredPreferences) => void;
  busy: boolean;
}

const SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner'];

/** Editable review of what the model heard — the user can fix anything before generating. */
export default function PreferencesReview({ preferences, onConfirm, busy }: Props) {
  const [prefs, setPrefs] = useState(preferences);

  const setList = (key: 'allergies' | 'dietary_restrictions' | 'cuisines' | 'dislikes' | 'pantry') =>
    (value: string) =>
      setPrefs({ ...prefs, [key]: value.split(',').map((s) => s.trim()).filter(Boolean) });

  const toggleSlot = (slot: MealSlot) =>
    setPrefs({
      ...prefs,
      meals_requested: prefs.meals_requested.includes(slot)
        ? prefs.meals_requested.filter((s) => s !== slot)
        : [...prefs.meals_requested, slot],
    });

  return (
    <section aria-labelledby="review-heading" className="card">
      <h2 id="review-heading">Check what Sous heard</h2>
      <p className="muted">Fix anything that was misheard, then generate your plan.</p>

      <fieldset style={{ border: 'none', padding: 0 }}>
        <legend className="muted">Meals to plan</legend>
        <div className="row">
          {SLOTS.map((slot) => (
            <label key={slot} style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: 400 }}>
              <input
                type="checkbox"
                checked={prefs.meals_requested.includes(slot)}
                onChange={() => toggleSlot(slot)}
                style={{ width: 'auto' }}
              />
              {slot}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid-2" style={{ marginTop: 'var(--space-4)' }}>
        <div>
          <label htmlFor="rv-servings">Servings</label>
          <input
            id="rv-servings"
            type="number"
            min={1}
            value={prefs.servings}
            onChange={(e) => setPrefs({ ...prefs, servings: Math.max(1, Number(e.target.value) || 1) })}
          />
        </div>
        <div>
          <label htmlFor="rv-budget">Budget ({prefs.budget_currency})</label>
          <input
            id="rv-budget"
            type="number"
            min={0}
            value={prefs.budget_amount ?? ''}
            placeholder="No budget set"
            onChange={(e) =>
              setPrefs({ ...prefs, budget_amount: e.target.value === '' ? null : Number(e.target.value) })
            }
          />
        </div>
        <div>
          <label htmlFor="rv-allergies">Allergies (comma-separated) — safety critical</label>
          <input
            id="rv-allergies"
            value={prefs.allergies.join(', ')}
            onChange={(e) => setList('allergies')(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="rv-diet">Dietary restrictions</label>
          <input
            id="rv-diet"
            value={prefs.dietary_restrictions.join(', ')}
            onChange={(e) => setList('dietary_restrictions')(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="rv-cuisines">Cuisines</label>
          <input
            id="rv-cuisines"
            value={prefs.cuisines.join(', ')}
            onChange={(e) => setList('cuisines')(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="rv-dislikes">Dislikes</label>
          <input
            id="rv-dislikes"
            value={prefs.dislikes.join(', ')}
            onChange={(e) => setList('dislikes')(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="rv-pantry">Already at home (pantry)</label>
          <input
            id="rv-pantry"
            value={prefs.pantry.join(', ')}
            onChange={(e) => setList('pantry')(e.target.value)}
          />
        </div>
      </div>

      {SLOTS.filter((s) => prefs.meals_requested.includes(s)).map((slot) => {
        const key = `${slot}_wish` as 'breakfast_wish' | 'lunch_wish' | 'dinner_wish';
        return (
          <div key={slot} style={{ marginTop: 'var(--space-3)' }}>
            <label htmlFor={`rv-${slot}`}>What you feel like for {slot}</label>
            <input
              id={`rv-${slot}`}
              value={prefs[key] ?? ''}
              onChange={(e) => setPrefs({ ...prefs, [key]: e.target.value || null })}
            />
          </div>
        );
      })}

      <button
        className="primary"
        style={{ marginTop: 'var(--space-4)' }}
        disabled={busy || prefs.meals_requested.length === 0}
        onClick={() => onConfirm(prefs)}
      >
        {busy ? 'Generating your plan…' : 'Looks right — generate my plan'}
      </button>
    </section>
  );
}
