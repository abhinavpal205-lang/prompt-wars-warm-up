"""Mints short-lived Realtime client secrets. The standard OPENAI_API_KEY
never reaches the browser — only the ephemeral ek_… value does."""

import hashlib
import uuid

import httpx
from fastapi import APIRouter, Request

from ..config import OPENAI_REALTIME_SECRETS_URL, REALTIME_MODEL, get_settings
from ..openai_client import UpstreamAIError
from ..prompts import VOICE_INTAKE_INSTRUCTIONS
from ..ratelimit import limiter
from ..schemas import TokenRequest, TokenResponse

router = APIRouter(tags=["realtime"])


@router.post("/realtime/token", response_model=TokenResponse)
@limiter.limit("20/minute")
async def mint_realtime_token(request: Request, body: TokenRequest | None = None) -> TokenResponse:
    settings = get_settings()
    # Hashed per-session identifier (no PII leaves the server unhashed).
    session_seed = f"{request.client.host if request.client else 'unknown'}:{uuid.uuid4()}"
    safety_identifier = hashlib.sha256(session_seed.encode()).hexdigest()

    payload = {
        "session": {
            "type": "realtime",
            "model": REALTIME_MODEL,
            "instructions": VOICE_INTAKE_INSTRUCTIONS,
            "audio": {"output": {"voice": "marin"}},
        },
        "expires_after": {"anchor": "created_at", "seconds": 600},
    }

    try:
        async with httpx.AsyncClient(timeout=15) as client:
            response = await client.post(
                OPENAI_REALTIME_SECRETS_URL,
                json=payload,
                headers={
                    "Authorization": f"Bearer {settings.openai_api_key}",
                    "OpenAI-Safety-Identifier": safety_identifier,
                },
            )
            response.raise_for_status()
            data = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise UpstreamAIError("realtime token mint failed") from exc

    return TokenResponse(
        value=data["value"],
        expires_at=data.get("expires_at", 0),
        model=REALTIME_MODEL,
    )
