"""Shared fixtures. The OpenAI client is fully mocked — tests never hit the network."""

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.ratelimit import limiter
from app.schemas import (
    Ingredient,
    Meal,
    MealPlanDraft,
    NutritionInfo,
    Recipe,
    StructuredPreferences,
    Substitution,
)


@pytest.fixture(autouse=True)
def disable_rate_limit():
    limiter.enabled = False
    yield
    limiter.enabled = True


@pytest.fixture
def client():
    return TestClient(app, raise_server_exceptions=False)


def make_recipe(variant: str, title: str = "Dal Tadka", ingredients: list[Ingredient] | None = None) -> Recipe:
    return Recipe(
        title=title,
        variant=variant,
        description="Comforting lentils.",
        prep_time_minutes=10,
        cook_time_minutes=25,
        ingredients=ingredients
        or [
            Ingredient(name="toor dal", quantity="200 g", estimated_unit_cost=40.0, category="grains"),
            Ingredient(name="tomato", quantity="2", estimated_unit_cost=20.0, category="produce"),
        ],
        steps=["Rinse dal.", "Pressure-cook.", "Temper spices.", "Combine and simmer."],
        nutrition=NutritionInfo(calories=320, protein_g=18, carbs_g=45, fat_g=8),
        substitutions=[
            Substitution(original_ingredient="ghee", substitute="vegetable oil", reason="budget"),
        ],
        why_this_variant=f"The {variant} take on the dish.",
    )


def make_meal(slot: str = "lunch", ingredients: list[Ingredient] | None = None) -> Meal:
    return Meal(
        slot=slot,
        healthier=make_recipe("healthier", ingredients=ingredients),
        tastier=make_recipe("tastier", ingredients=ingredients),
    )


@pytest.fixture
def sample_preferences() -> StructuredPreferences:
    return StructuredPreferences(
        date="2026-06-06",
        servings=2,
        budget_amount=500.0,
        budget_currency="INR",
        dietary_restrictions=["vegetarian"],
        allergies=["peanuts"],
        cuisines=["indian"],
        meals_requested=["lunch"],
        lunch_wish="something with lentils",
        dislikes=["okra"],
    )


@pytest.fixture
def sample_draft() -> MealPlanDraft:
    return MealPlanDraft(meals=[make_meal()])


@pytest.fixture
def mock_structured(monkeypatch):
    """Patch parse_structured everywhere it was imported; returns a setter."""

    holder = {"value": None, "calls": []}

    def fake_parse(model, instructions, input_text, schema):
        holder["calls"].append({"model": model, "instructions": instructions})
        value = holder["value"]
        if isinstance(value, Exception):
            raise value
        if isinstance(value, list):  # sequence of responses for retry tests
            return value.pop(0)
        return value

    monkeypatch.setattr("app.routers.preferences.parse_structured", fake_parse)
    monkeypatch.setattr("app.routers.mealplan.parse_structured", fake_parse)
    return holder
