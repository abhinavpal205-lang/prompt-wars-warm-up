import { useId, useState } from 'react';
import { askRecipeQuestion } from '../api/client';
import type { QAMessage, Recipe } from '../types';

/** Per-recipe chat. Answers render as plain text only — never raw HTML. */
export default function RecipeQA({ recipe }: { recipe: Recipe }) {
  const [history, setHistory] = useState<QAMessage[]>([]);
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputId = useId();

  const ask = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    if (!q || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { answer } = await askRecipeQuestion(recipe, q, history);
      setHistory([...history, { role: 'user', content: q }, { role: 'assistant', content: answer }]);
      setQuestion('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not get an answer.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <details>
      <summary>Ask about this recipe</summary>
      <div aria-live="polite">
        {history.map((m, i) => (
          // Plain text interpolation: React escapes content (no dangerouslySetInnerHTML).
          <p key={i} style={{ margin: '6px 0' }}>
            <strong>{m.role === 'user' ? 'You' : 'Sous'}:</strong> {m.content}
          </p>
        ))}
      </div>
      {error && (
        <p role="alert" style={{ color: 'var(--danger)' }}>
          {error}
        </p>
      )}
      <form onSubmit={ask} className="row" style={{ marginTop: 'var(--space-2)' }}>
        <label htmlFor={inputId} className="muted" style={{ position: 'absolute', left: -9999 }}>
          Question about {recipe.title}
        </label>
        <input
          id={inputId}
          value={question}
          maxLength={500}
          placeholder="e.g. Can I make this ahead?"
          onChange={(e) => setQuestion(e.target.value)}
          style={{ flex: 1, minWidth: 200 }}
        />
        <button type="submit" disabled={busy || !question.trim()}>
          {busy ? 'Thinking…' : 'Ask'}
        </button>
      </form>
    </details>
  );
}
