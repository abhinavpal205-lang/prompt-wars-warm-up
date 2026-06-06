// localStorage persistence of plans, keyed by date. No backend state.

import type { DayPlan, VariantChoices } from '../types';

const PLANS_KEY = 'sous.plans.v1';
const TARGET_KEY = 'sous.calorieTarget.v1';

interface StoredDay {
  plan: DayPlan;
  choices: VariantChoices;
  checkedGroceries: string[];
}

type PlanStore = Record<string, StoredDay>;

function readStore(): PlanStore {
  try {
    return JSON.parse(localStorage.getItem(PLANS_KEY) ?? '{}') as PlanStore;
  } catch {
    return {};
  }
}

export function loadDay(date: string): StoredDay | null {
  return readStore()[date] ?? null;
}

export function saveDay(date: string, day: StoredDay): void {
  const store = readStore();
  store[date] = day;
  localStorage.setItem(PLANS_KEY, JSON.stringify(store));
}

export function loadCalorieTarget(): number | null {
  const raw = localStorage.getItem(TARGET_KEY);
  const n = raw ? Number(raw) : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function saveCalorieTarget(target: number | null): void {
  if (target && target > 0) localStorage.setItem(TARGET_KEY, String(target));
  else localStorage.removeItem(TARGET_KEY);
}
