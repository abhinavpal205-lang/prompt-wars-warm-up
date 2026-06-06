"""Preferences → DayPlan. The LLM drafts recipes; Python owns the math and the
allergy safety guard."""

import logging

from fastapi import APIRouter, HTTPException, Request

from .. import budget as budget_lib
from ..config import MEALPLAN_MODEL
from ..openai_client import parse_structured
from ..prompts import MEALPLAN_HARDENED_SUFFIX, MEALPLAN_SYSTEM_PROMPT
from ..ratelimit import limiter
from ..schemas import DayPlan, Meal, MealPlanDraft, Recipe, StructuredPreferences

logger = logging.getLogger("sous")

router = APIRouter(tags=["mealplan"])


def _normalize_terms(terms: list[str]) -> list[str]:
    """'allergic to peanuts' / 'no shellfish' → 'peanut', 'shellfish'."""
    cleaned = []
    for term in terms:
        t = term.lower().strip()
        for prefix in ("allergic to ", "allergy to ", "no ", "avoid "):
            if t.startswith(prefix):
                t = t[len(prefix):]
        t = t.rstrip("s") if len(t) > 3 else t  # naive singular for matching
        if t:
            cleaned.append(t)
    return cleaned


def _recipe_allergen_hits(recipe: Recipe, allergens: list[str]) -> list[str]:
    hits = []
    names = [i.name.lower() for i in recipe.ingredients] + [
        s.substitute.lower() for s in recipe.substitutions
    ]
    for allergen in allergens:
        if any(allergen in name for name in names):
            hits.append(allergen)
    return hits


def check_allergens(meals: list[Meal], allergies: list[str]) -> dict[str, list[str]]:
    """Map of '<slot>/<variant>' → matched allergens, for every unsafe recipe."""
    allergens = _normalize_terms(allergies)
    if not allergens:
        return {}
    violations: dict[str, list[str]] = {}
    for meal in meals:
        for variant in ("healthier", "tastier"):
            recipe: Recipe = getattr(meal, variant)
            hits = _recipe_allergen_hits(recipe, allergens)
            if hits:
                violations[f"{meal.slot}/{variant}"] = hits
    return violations


def _generate_draft(preferences: StructuredPreferences, hardened: bool) -> MealPlanDraft:
    instructions = MEALPLAN_SYSTEM_PROMPT + ("\n" + MEALPLAN_HARDENED_SUFFIX if hardened else "")
    return parse_structured(
        model=MEALPLAN_MODEL,
        instructions=instructions,
        input_text=preferences.model_dump_json(),
        schema=MealPlanDraft,
    )


@router.post("/mealplan/generate", response_model=DayPlan)
@limiter.limit("20/minute")
async def generate_mealplan(request: Request, body: StructuredPreferences) -> DayPlan:
    if not body.meals_requested:
        raise HTTPException(status_code=422, detail="No meals requested.")

    draft = _generate_draft(body, hardened=False)
    safety_notes: list[str] = []

    # Post-generation allergy guard: never trust the model with safety.
    violations = check_allergens(draft.meals, body.allergies)
    if violations:
        logger.warning("Allergy guard tripped (%s); regenerating once", list(violations))
        draft = _generate_draft(body, hardened=True)
        violations = check_allergens(draft.meals, body.allergies)
        if violations:
            # Drop unsafe recipes' meals rather than serving unsafe content.
            unsafe_slots = {key.split("/")[0] for key in violations}
            draft.meals = [m for m in draft.meals if m.slot not in unsafe_slots]
            safety_notes.append(
                "Removed for safety (could not guarantee allergen-free): "
                + ", ".join(sorted(unsafe_slots))
            )
            if not draft.meals:
                raise HTTPException(
                    status_code=502,
                    detail="Could not generate an allergen-safe plan. Please retry.",
                )

    # Deterministic aggregation — grocery list, budget, nutrition (defaults to healthier).
    grocery = budget_lib.build_grocery_list(draft.meals)
    report = budget_lib.compute_budget_report(
        draft.meals, grocery, body.budget_amount, body.budget_currency
    )
    totals = budget_lib.daily_nutrition_totals(draft.meals)

    return DayPlan(
        date=body.date,
        servings=body.servings,
        meals=draft.meals,
        grocery_list=grocery,
        budget=report,
        daily_nutrition_totals=totals,
        safety_notes=safety_notes,
    )
