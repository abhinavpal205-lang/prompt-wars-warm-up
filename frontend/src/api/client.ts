// Typed fetch wrappers for the 4 backend endpoints.

import type {
  DayPlan,
  QAMessage,
  Recipe,
  StructuredPreferences,
  TokenResponse,
} from '../types';

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const detail = await res
      .json()
      .then((d: { detail?: string }) => d.detail)
      .catch(() => undefined);
    throw new Error(detail ?? `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export const fetchRealtimeToken = () =>
  post<TokenResponse>('/api/realtime/token', {});

export const structurePreferences = (transcript: string, date: string) =>
  post<StructuredPreferences>('/api/preferences/structure', { transcript, date });

export const generateMealPlan = (preferences: StructuredPreferences) =>
  post<DayPlan>('/api/mealplan/generate', preferences);

export const askRecipeQuestion = (recipe: Recipe, question: string, history: QAMessage[]) =>
  post<{ answer: string }>('/api/recipe/qa', { recipe, question, history });
