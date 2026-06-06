import { useEffect, useState } from 'react';
import { generateMealPlan, structurePreferences } from './api/client';
import DaySelector from './components/DaySelector';
import MealPlanView from './components/MealPlanView';
import PreferencesReview from './components/PreferencesReview';
import TextIntakeFallback from './components/TextIntakeFallback';
import VoiceIntake from './components/VoiceIntake';
import { loadCalorieTarget, loadDay, saveCalorieTarget, saveDay } from './lib/storage';
import type { DayPlan, MealSlot, StructuredPreferences, Variant, VariantChoices } from './types';

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

type Stage = 'intake' | 'review' | 'plan';

export default function App() {
  const [date, setDate] = useState(today());
  const [stage, setStage] = useState<Stage>('intake');
  const [prefs, setPrefs] = useState<StructuredPreferences | null>(null);
  const [plan, setPlan] = useState<DayPlan | null>(null);
  const [choices, setChoices] = useState<VariantChoices>({});
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [calorieTarget, setCalorieTarget] = useState<number | null>(loadCalorieTarget());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Plans persist per date — switching dates restores any saved plan.
  useEffect(() => {
    const stored = loadDay(date);
    if (stored) {
      setPlan(stored.plan);
      setChoices(stored.choices);
      setChecked(new Set(stored.checkedGroceries));
      setStage('plan');
    } else {
      setPlan(null);
      setChoices({});
      setChecked(new Set());
      setStage('intake');
    }
    setError(null);
  }, [date]);

  const persist = (nextPlan: DayPlan, nextChoices: VariantChoices, nextChecked: Set<string>) =>
    saveDay(date, { plan: nextPlan, choices: nextChoices, checkedGroceries: [...nextChecked] });

  const handleTranscript = async (transcript: string) => {
    setBusy(true);
    setError(null);
    try {
      setPrefs(await structurePreferences(transcript, date));
      setStage('review');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not understand the conversation.');
    } finally {
      setBusy(false);
    }
  };

  const handleGenerate = async (confirmed: StructuredPreferences) => {
    setBusy(true);
    setError(null);
    try {
      const newPlan = await generateMealPlan({ ...confirmed, date });
      setPlan(newPlan);
      setChoices({});
      setChecked(new Set());
      setStage('plan');
      persist(newPlan, {}, new Set());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not generate a plan.');
    } finally {
      setBusy(false);
    }
  };

  const handleChoice = (slot: MealSlot, variant: Variant) => {
    if (!plan) return;
    const next = { ...choices, [slot]: variant };
    setChoices(next);
    persist(plan, next, checked);
  };

  const handleToggleGrocery = (name: string) => {
    if (!plan) return;
    const next = new Set(checked);
    if (next.has(name)) next.delete(name);
    else next.add(name);
    setChecked(next);
    persist(plan, choices, next);
  };

  const handleTarget = (target: number | null) => {
    setCalorieTarget(target);
    saveCalorieTarget(target);
  };

  return (
    <>
      <header style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
        <div style={{ maxWidth: 960, margin: '0 auto', padding: 'var(--space-4)' }} className="row">
          <h1 style={{ margin: 0, fontSize: 'var(--fs-xl)' }}>
            🍳 Sous <span className="muted" style={{ fontWeight: 400 }}>— your cooking to-do assistant</span>
          </h1>
        </div>
      </header>
      <main>
        <div className="card">
          <DaySelector date={date} onChange={setDate} />
        </div>

        {error && (
          <p role="alert" className="card" style={{ color: 'var(--danger)' }}>
            {error}
          </p>
        )}

        {stage === 'intake' && (
          <div className="card">
            <VoiceIntake onTranscriptReady={handleTranscript} />
            <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: 'var(--space-5) 0' }} />
            <TextIntakeFallback onSubmit={handleTranscript} busy={busy} />
            {busy && (
              <p role="status" aria-live="polite">
                Understanding your preferences…
              </p>
            )}
          </div>
        )}

        {stage === 'review' && prefs && (
          <PreferencesReview preferences={prefs} onConfirm={handleGenerate} busy={busy} />
        )}

        {stage === 'plan' && plan && (
          <>
            <button onClick={() => setStage('intake')} style={{ marginBottom: 'var(--space-4)' }}>
              ← Plan this day again
            </button>
            <MealPlanView
              plan={plan}
              choices={choices}
              onChoiceChange={handleChoice}
              checkedGroceries={checked}
              onToggleGrocery={handleToggleGrocery}
              calorieTarget={calorieTarget}
              onTargetChange={handleTarget}
            />
          </>
        )}
      </main>
    </>
  );
}
