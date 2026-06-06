"""Per-recipe Q&A grounded in the recipe JSON, served by the cheapest model."""

from fastapi import APIRouter, HTTPException, Request

from ..config import MAX_QA_HISTORY, MAX_QUESTION_CHARS, QA_MODEL
from ..openai_client import generate_text
from ..prompts import RECIPE_QA_SYSTEM_PROMPT
from ..ratelimit import limiter
from ..schemas import QARequest, QAResponse

router = APIRouter(tags=["recipe"])


@router.post("/recipe/qa", response_model=QAResponse)
@limiter.limit("20/minute")
async def recipe_qa(request: Request, body: QARequest) -> QAResponse:
    question = body.question.strip()
    if not question:
        raise HTTPException(status_code=422, detail="Question is empty.")
    if len(question) > MAX_QUESTION_CHARS:
        raise HTTPException(status_code=422, detail="Question too long.")
    if len(body.history) > MAX_QA_HISTORY:
        raise HTTPException(status_code=422, detail="History too long.")

    messages = [
        {"role": "user", "content": f"RECIPE CONTEXT (JSON):\n{body.recipe.model_dump_json()}"},
        *[{"role": m.role, "content": m.content} for m in body.history],
        {"role": "user", "content": question},
    ]
    answer = generate_text(QA_MODEL, RECIPE_QA_SYSTEM_PROMPT, messages)
    return QAResponse(answer=answer)
