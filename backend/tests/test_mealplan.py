from app.openai_client import UpstreamAIError
from app.schemas import DayPlan, Ingredient, MealPlanDraft

from .conftest import make_meal


def test_mealplan_two_variants_per_requested_meal(client, mock_structured, sample_preferences, sample_draft):
    mock_structured["value"] = sample_draft
    res = client.post("/api/mealplan/generate", json=sample_preferences.model_dump())
    assert res.status_code == 200
    plan = DayPlan.model_validate(res.json())
    assert len(plan.meals) == 1
    meal = plan.meals[0]
    assert meal.healthier.variant == "healthier"
    assert meal.tastier.variant == "tastier"
    assert plan.budget.status == "feasible"  # 60 <= 500
    assert plan.daily_nutrition_totals["calories"] == 320


def test_mealplan_rejects_empty_meal_request(client, mock_structured, sample_preferences):
    prefs = sample_preferences.model_copy(update={"meals_requested": []})
    res = client.post("/api/mealplan/generate", json=prefs.model_dump())
    assert res.status_code == 422


def _unsafe_meal():
    return make_meal(
        ingredients=[
            Ingredient(name="Peanut butter", quantity="50 g", estimated_unit_cost=30.0, category="other")
        ]
    )


def test_allergy_guard_regenerates_then_succeeds(client, mock_structured, sample_preferences, sample_draft):
    unsafe = MealPlanDraft(meals=[_unsafe_meal()])
    mock_structured["value"] = [unsafe, sample_draft]  # first unsafe, retry safe
    res = client.post("/api/mealplan/generate", json=sample_preferences.model_dump())
    assert res.status_code == 200
    assert len(mock_structured["calls"]) == 2
    assert "FAILED A SAFETY CHECK" in mock_structured["calls"][1]["instructions"]
    plan = DayPlan.model_validate(res.json())
    assert all("peanut" not in i.name.lower() for i in plan.grocery_list)


def test_allergy_guard_drops_unsafe_recipe_after_retry(client, mock_structured, sample_preferences):
    unsafe = MealPlanDraft(meals=[_unsafe_meal()])
    mock_structured["value"] = [unsafe, MealPlanDraft(meals=[_unsafe_meal()])]
    res = client.post("/api/mealplan/generate", json=sample_preferences.model_dump())
    # the only meal was unsafe twice → clear error, never unsafe content
    assert res.status_code == 502


def test_mealplan_clean_error_on_openai_failure(client, mock_structured, sample_preferences):
    mock_structured["value"] = UpstreamAIError("boom")
    res = client.post("/api/mealplan/generate", json=sample_preferences.model_dump())
    assert res.status_code == 502
