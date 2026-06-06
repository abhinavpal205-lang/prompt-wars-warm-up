from app.openai_client import UpstreamAIError
from app.schemas import StructuredPreferences


def test_structure_returns_valid_preferences(client, mock_structured, sample_preferences):
    mock_structured["value"] = sample_preferences
    res = client.post(
        "/api/preferences/structure",
        json={"transcript": "I want lentils for lunch, 2 servings, peanut allergy.", "date": "2026-06-06"},
    )
    assert res.status_code == 200
    parsed = StructuredPreferences.model_validate(res.json())
    assert parsed.date == "2026-06-06"
    assert parsed.allergies == ["peanuts"]
    assert parsed.meals_requested == ["lunch"]


def test_structure_rejects_empty_transcript(client, mock_structured):
    res = client.post("/api/preferences/structure", json={"transcript": "   ", "date": "2026-06-06"})
    assert res.status_code == 422


def test_structure_rejects_overlong_transcript(client, mock_structured):
    res = client.post(
        "/api/preferences/structure", json={"transcript": "x" * 9001, "date": "2026-06-06"}
    )
    assert res.status_code == 422


def test_structure_clean_error_on_openai_failure(client, mock_structured):
    mock_structured["value"] = UpstreamAIError("boom")
    res = client.post(
        "/api/preferences/structure", json={"transcript": "lunch please", "date": "2026-06-06"}
    )
    assert res.status_code == 502
    assert "Upstream" in res.json()["detail"]
    assert "boom" not in res.text  # no internal details leak
