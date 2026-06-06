"""Deterministic budget + nutrition aggregation. The LLM never does arithmetic
here — feasibility, totals and the grocery list are pure Python."""

from collections import defaultdict

from .schemas import BudgetReport, Ingredient, Meal, Substitution

TIGHT_MARGIN = 1.1  # budget < total <= budget * 1.1 → "tight"

Variant = str  # "healthier" | "tastier"


def _chosen(meal: Meal, variants: dict[str, Variant]):
    return meal.tastier if variants.get(meal.slot) == "tastier" else meal.healthier


def build_grocery_list(meals: list[Meal], variants: dict[str, Variant] | None = None) -> list[Ingredient]:
    """De-duplicated union of ingredients across the chosen variant of each meal.

    Duplicates (same normalized name) merge: quantities join with ' + ', costs sum,
    and the item counts as on_hand only if every occurrence is on hand.
    """
    variants = variants or {}
    merged: dict[str, Ingredient] = {}
    for meal in meals:
        for ing in _chosen(meal, variants).ingredients:
            key = ing.name.strip().lower()
            if key in merged:
                existing = merged[key]
                existing.quantity = f"{existing.quantity} + {ing.quantity}"
                existing.estimated_unit_cost = round(existing.estimated_unit_cost + ing.estimated_unit_cost, 2)
                existing.on_hand = existing.on_hand and ing.on_hand
            else:
                merged[key] = ing.model_copy()
    return list(merged.values())


def per_meal_costs(meals: list[Meal], variants: dict[str, Variant] | None = None) -> dict[str, float]:
    variants = variants or {}
    return {
        meal.slot: round(
            sum(i.estimated_unit_cost for i in _chosen(meal, variants).ingredients if not i.on_hand), 2
        )
        for meal in meals
    }


def _budget_substitution_hints(meals: list[Meal], variants: dict[str, Variant] | None = None) -> list[Substitution]:
    variants = variants or {}
    hints: list[Substitution] = []
    for meal in meals:
        for sub in _chosen(meal, variants).substitutions:
            if sub.reason.strip().lower() == "budget":
                hints.append(sub)
    return hints


def compute_budget_report(
    meals: list[Meal],
    grocery_list: list[Ingredient],
    budget_amount: float | None,
    currency: str,
    variants: dict[str, Variant] | None = None,
) -> BudgetReport:
    total = round(sum(i.estimated_unit_cost for i in grocery_list if not i.on_hand), 2)
    per_meal = per_meal_costs(meals, variants)

    if budget_amount is None:
        status, message = "no_budget_set", (
            f"No budget was set. Estimated grocery cost is {total:.2f} {currency}."
        )
    elif total <= budget_amount:
        status, message = "feasible", (
            f"Estimated total {total:.2f} {currency} fits your budget of "
            f"{budget_amount:.2f} {currency}."
        )
    elif total <= budget_amount * TIGHT_MARGIN:
        status, message = "tight", (
            f"Estimated total {total:.2f} {currency} slightly exceeds your budget of "
            f"{budget_amount:.2f} {currency} (within 10%). Small swaps would close the gap."
        )
    else:
        cuts = _budget_substitution_hints(meals, variants)
        cut_text = (
            " Suggested cuts: " + "; ".join(f"swap {s.original_ingredient} for {s.substitute}" for s in cuts[:4])
            if cuts
            else " Consider cheaper proteins, seasonal produce, or dropping one meal's tastier extras."
        )
        status, message = "over", (
            f"Estimated total {total:.2f} {currency} exceeds your budget of "
            f"{budget_amount:.2f} {currency} by more than 10%.{cut_text}"
        )

    return BudgetReport(
        currency=currency,
        budget_amount=budget_amount,
        estimated_total=total,
        per_meal_estimates=per_meal,
        status=status,
        message=message,
    )


def daily_nutrition_totals(meals: list[Meal], variants: dict[str, Variant] | None = None) -> dict[str, int]:
    totals: dict[str, int] = defaultdict(int)
    for meal in meals:
        nutrition = _chosen(meal, variants or {}).nutrition
        totals["calories"] += nutrition.calories
        totals["protein_g"] += nutrition.protein_g
        totals["carbs_g"] += nutrition.carbs_g
        totals["fat_g"] += nutrition.fat_g
    return dict(totals)
