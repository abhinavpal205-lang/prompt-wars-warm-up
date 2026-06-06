"""The data contract. Every model is strict (extra='forbid') so OpenAI
structured outputs validate exactly against these shapes."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

MealSlot = Literal["breakfast", "lunch", "dinner"]


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class StructuredPreferences(StrictModel):
    date: str = Field(description="YYYY-MM-DD")
    servings: int = Field(ge=1, default=1)
    budget_amount: float | None = None
    budget_currency: str = "INR"
    dietary_restrictions: list[str] = Field(default_factory=list)
    allergies: list[str] = Field(default_factory=list)  # SAFETY-CRITICAL
    cuisines: list[str] = Field(default_factory=list)
    meals_requested: list[MealSlot] = Field(default_factory=list)
    breakfast_wish: str | None = None
    lunch_wish: str | None = None
    dinner_wish: str | None = None
    dislikes: list[str] = Field(default_factory=list)
    pantry: list[str] = Field(default_factory=list)  # already-owned ingredients
    notes: str | None = None


class Ingredient(StrictModel):
    name: str
    quantity: str  # human-readable, e.g. "200 g"
    estimated_unit_cost: float  # in the plan's currency, model's best estimate
    category: str  # produce / dairy / grains / spices / protein / other
    on_hand: bool = False  # already in the user's pantry → excluded from budget


class NutritionInfo(StrictModel):
    calories: int
    protein_g: int
    carbs_g: int
    fat_g: int


class Substitution(StrictModel):
    original_ingredient: str
    substitute: str
    reason: str  # allergy / dietary / budget / availability


class Recipe(StrictModel):
    title: str
    variant: Literal["healthier", "tastier"]
    description: str
    prep_time_minutes: int
    cook_time_minutes: int
    ingredients: list[Ingredient]
    steps: list[str]
    nutrition: NutritionInfo  # per serving
    substitutions: list[Substitution]
    why_this_variant: str


class Meal(StrictModel):
    slot: MealSlot
    healthier: Recipe
    tastier: Recipe


class MealPlanDraft(StrictModel):
    """What the LLM generates. Budget/nutrition aggregation happens in Python."""

    meals: list[Meal]


class BudgetReport(StrictModel):
    currency: str
    budget_amount: float | None
    estimated_total: float  # computed in Python, not by the model
    per_meal_estimates: dict[str, float]
    status: Literal["feasible", "tight", "over", "no_budget_set"]
    message: str


class DayPlan(StrictModel):
    date: str
    servings: int
    meals: list[Meal]
    grocery_list: list[Ingredient]  # de-duplicated union across chosen recipes
    budget: BudgetReport
    daily_nutrition_totals: dict[str, int]
    safety_notes: list[str] = Field(default_factory=list)  # e.g. dropped recipes


# --- Request bodies ---


class TokenRequest(StrictModel):
    session_hint: dict | None = None


class TokenResponse(StrictModel):
    value: str
    expires_at: int
    model: str


class StructureRequest(StrictModel):
    transcript: str
    date: str


class QAMessage(StrictModel):
    role: Literal["user", "assistant"]
    content: str


class QARequest(StrictModel):
    recipe: Recipe
    question: str
    history: list[QAMessage] = Field(default_factory=list)


class QAResponse(StrictModel):
    answer: str
