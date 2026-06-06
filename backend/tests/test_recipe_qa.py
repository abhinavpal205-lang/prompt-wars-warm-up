import pytest

from app.openai_client import UpstreamAIError

from .conftest import make_recipe


@pytest.fixture
def mock_qa(monkeypatch):
    holder = {"value": "Simmer until the dal is fully soft, about 20 minutes."}

    def fake_generate(model, instructions, input_messages):
        if isinstance(holder["value"], Exception):
            raise holder["value"]
        holder["last_messages"] = input_messages
        return holder["value"]

    monkeypatch.setattr("app.routers.recipe.generate_text", fake_generate)
    return holder


def _payload(question: str = "How do I know it's done?"):
    return {"recipe": make_recipe("healthier").model_dump(), "question": question, "history": []}


def test_qa_returns_answer_grounded_in_recipe(client, mock_qa):
    res = client.post("/api/recipe/qa", json=_payload())
    assert res.status_code == 200
    assert "Simmer" in res.json()["answer"]
    assert "Dal Tadka" in mock_qa["last_messages"][0]["content"]  # recipe passed as context


def test_qa_rejects_overlong_question(client, mock_qa):
    res = client.post("/api/recipe/qa", json=_payload("x" * 501))
    assert res.status_code == 422


def test_qa_rejects_empty_question(client, mock_qa):
    res = client.post("/api/recipe/qa", json=_payload("  "))
    assert res.status_code == 422


def test_qa_clean_error_on_openai_failure(client, mock_qa):
    mock_qa["value"] = UpstreamAIError("boom")
    res = client.post("/api/recipe/qa", json=_payload())
    assert res.status_code == 502
