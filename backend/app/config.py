"""Application settings. All model names live here so they are trivial to swap."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict

# --- OpenAI model constants (single source of truth) ---
REALTIME_MODEL = "gpt-realtime-mini"
STRUCTURE_MODEL = "gpt-5.4-mini"
MEALPLAN_MODEL = "gpt-5.4-mini"
QA_MODEL = "gpt-5.4-nano"
REASONING_EFFORT = "low"

OPENAI_REALTIME_SECRETS_URL = "https://api.openai.com/v1/realtime/client_secrets"

# --- Input validation limits ---
MAX_TRANSCRIPT_CHARS = 8000
MAX_QUESTION_CHARS = 500
MAX_QA_HISTORY = 20


class Settings(BaseSettings):
    openai_api_key: str = ""
    frontend_origin: str = "http://localhost:3000"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


@lru_cache
def get_settings() -> Settings:
    return Settings()
