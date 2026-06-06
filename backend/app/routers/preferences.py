"""Transcript → StructuredPreferences via gpt-5.4-mini structured outputs."""

from fastapi import APIRouter, HTTPException, Request

from ..config import MAX_TRANSCRIPT_CHARS, STRUCTURE_MODEL
from ..openai_client import parse_structured
from ..prompts import STRUCTURE_SYSTEM_PROMPT
from ..ratelimit import limiter
from ..schemas import StructuredPreferences, StructureRequest

router = APIRouter(tags=["preferences"])


@router.post("/preferences/structure", response_model=StructuredPreferences)
@limiter.limit("20/minute")
async def structure_preferences(request: Request, body: StructureRequest) -> StructuredPreferences:
    transcript = " ".join(body.transcript.split())  # strip/normalize whitespace
    if not transcript:
        raise HTTPException(status_code=422, detail="Transcript is empty.")
    if len(transcript) > MAX_TRANSCRIPT_CHARS:
        raise HTTPException(status_code=422, detail="Transcript too long.")

    preferences = parse_structured(
        model=STRUCTURE_MODEL,
        instructions=STRUCTURE_SYSTEM_PROMPT,
        input_text=f"Planning date: {body.date}\n\nTranscript:\n{transcript}",
        schema=StructuredPreferences,
    )
    preferences.date = body.date  # the request date is authoritative
    return preferences
