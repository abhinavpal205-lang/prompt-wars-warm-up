import pytest

from app.budget import (
    build_grocery_list,
    compute_budget_report,
    daily_nutrition_totals,
)
from app.schemas import Ingredient

from .conftest import make_meal


@pytest.mark.parametrize(
    ("budget", "expected_status"),
    [
        (None, "no_budget_set"),
        (1000.0, "feasible"),  # total 120 well under budget
        (120.0, "feasible"),   # boundary: total == budget
        (115.0, "tight"),      # 115 < 120 ≤ 115 * 1.1 = 126.5
        (109.0, "over"),       # 120 > 109 * 1.1 = 119.9
    ],
)
def test_budget_status_table(budget, expected_status):
    meals = [make_meal("lunch"), make_meal("dinner")]  # 60 + 60 = 120
    grocery = build_grocery_list(meals)
    report = compute_budget_report(meals, grocery, budget, "INR")
    assert report.status == expected_status
    assert report.estimated_total == 120.0


def test_over_budget_message_suggests_cuts():
    meals = [make_meal("lunch")]
    grocery = build_grocery_list(meals)
    report = compute_budget_report(meals, grocery, 10.0, "INR")
    assert report.status == "over"
    assert "swap ghee for vegetable oil" in report.message


def test_grocery_list_dedupes_and_sums_costs():
    meals = [make_meal("lunch"), make_meal("dinner")]  # identical ingredients
    grocery = build_grocery_list(meals)
    names = [i.name for i in grocery]
    assert len(names) == len(set(n.lower() for n in names)) == 2
    dal = next(i for i in grocery if i.name == "toor dal")
    assert dal.estimated_unit_cost == 80.0  # 40 + 40
    assert "+" in dal.quantity


def test_on_hand_ingredients_excluded_from_total():
    meals = [make_meal("lunch")]
    meals[0].healthier.ingredients[0].on_hand = True  # dal (40) already owned
    grocery = build_grocery_list(meals)
    report = compute_budget_report(meals, grocery, None, "INR")
    assert report.estimated_total == 20.0


def test_daily_nutrition_totals_sum_chosen_variant():
    meals = [make_meal("lunch"), make_meal("dinner")]
    totals = daily_nutrition_totals(meals)
    assert totals == {"calories": 640, "protein_g": 36, "carbs_g": 90, "fat_g": 16}


def test_variant_choice_changes_aggregation():
    meals = [make_meal("lunch")]
    meals[0].tastier.ingredients = [
        Ingredient(name="paneer", quantity="200 g", estimated_unit_cost=90.0, category="dairy")
    ]
    grocery = build_grocery_list(meals, variants={"lunch": "tastier"})
    assert [i.name for i in grocery] == ["paneer"]
