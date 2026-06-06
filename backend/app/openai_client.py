"""Single shared OpenAI client + thin helpers around the Responses API."""

import logging
from functools import lru_cache
from typing import TypeVar

from openai import OpenAI
from pydantic import BaseModel

from .config import REASONING_EFFORT, get_settings

logger = logging.getLogger("sous")

T = TypeVar("T", bound=BaseModel)


class UpstreamAIError(Exception):
    """Raised when an OpenAI call fails; mapped to HTTP 502 by routers."""


@lru_cache
def get_client() -> OpenAI:
    return OpenAI(api_key=get_settings().openai_api_key)


def parse_structured(model: str, instructions: str, input_text: str, schema: type[T]) -> T:
    """Responses API call with structured outputs bound to a Pydantic schema."""
    try:
        response = get_client().responses.parse(
            model=model,
            instructions=instructions,
            input=input_text,
            text_format=schema,
            reasoning={"effort": REASONING_EFFORT},
        )
    except Exception as exc:  # never leak stack traces or keys to clients
        logger.exception("OpenAI structured call failed (model=%s)", model)
        raise UpstreamAIError(str(type(exc).__name__)) from exc
    if response.output_parsed is None:
        raise UpstreamAIError("empty structured response")
    return response.output_parsed


def generate_text(model: str, instructions: str, input_messages: list[dict]) -> str:
    """Plain-text Responses API call (used for recipe Q&A)."""
    try:
        response = get_client().responses.create(
            model=model,
            instructions=instructions,
            input=input_messages,
            reasoning={"effort": REASONING_EFFORT},
        )
    except Exception as exc:
        logger.exception("OpenAI text call failed (model=%s)", model)
        raise UpstreamAIError(str(type(exc).__name__)) from exc
    return response.output_text
