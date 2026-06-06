// TS mirror of the backend Pydantic contract (backend/app/schemas.py).

export type MealSlot = 'breakfast' | 'lunch' | 'dinner';
export type Variant = 'healthier' | 'tastier';

export interface StructuredPreferences {
  date: string;
  servings: number;
  budget_amount: number | null;
  budget_currency: string;
  dietary_restrictions: string[];
  allergies: string[];
  cuisines: string[];
  meals_requested: MealSlot[];
  breakfast_wish: string | null;
  lunch_wish: string | null;
  dinner_wish: string | null;
  dislikes: string[];
  pantry: string[];
  notes: string | null;
}

export interface Ingredient {
  name: string;
  quantity: string;
  estimated_unit_cost: number;
  category: string;
  on_hand: boolean;
}

export interface NutritionInfo {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export interface Substitution {
  original_ingredient: string;
  substitute: string;
  reason: string;
}

export interface Recipe {
  title: string;
  variant: Variant;
  description: string;
  prep_time_minutes: number;
  cook_time_minutes: number;
  ingredients: Ingredient[];
  steps: string[];
  nutrition: NutritionInfo;
  substitutions: Substitution[];
  why_this_variant: string;
}

export interface Meal {
  slot: MealSlot;
  healthier: Recipe;
  tastier: Recipe;
}

export type BudgetStatus = 'feasible' | 'tight' | 'over' | 'no_budget_set';

export interface BudgetReport {
  currency: string;
  budget_amount: number | null;
  estimated_total: number;
  per_meal_estimates: Record<string, number>;
  status: BudgetStatus;
  message: string;
}

export interface DayPlan {
  date: string;
  servings: number;
  meals: Meal[];
  grocery_list: Ingredient[];
  budget: BudgetReport;
  daily_nutrition_totals: Record<string, number>;
  safety_notes: string[];
}

export interface TokenResponse {
  value: string;
  expires_at: number;
  model: string;
}

export interface QAMessage {
  role: 'user' | 'assistant';
  content: string;
}

export type VariantChoices = Partial<Record<MealSlot, Variant>>;
