import { useState } from 'react';

interface Props {
  onSubmit: (text: string) => void;
  busy: boolean;
}

export default function TextIntakeFallback({ onSubmit, busy }: Props) {
  const [text, setText] = useState('');

  return (
    <section aria-labelledby="text-heading">
      <h2 id="text-heading">Or type your plan</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) onSubmit(text);
        }}
      >
        <label htmlFor="intake-text">
          Describe your day: meals you want, what you feel like, servings, budget, pantry items,
          allergies and dietary restrictions
        </label>
        <textarea
          id="intake-text"
          rows={4}
          maxLength={8000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. Lunch and dinner for 2, around ₹600. Something paneer-y for dinner. I have rice and onions. No peanuts — allergy."
        />
        <button className="primary" type="submit" disabled={busy || !text.trim()} style={{ marginTop: 'var(--space-3)' }}>
          {busy ? 'Working…' : 'Build my plan from text'}
        </button>
      </form>
    </section>
  );
}
