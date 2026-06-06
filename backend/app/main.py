"""FastAPI app: CORS, rate limiting, routers, healthcheck."""

import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from .config import get_settings
from .openai_client import UpstreamAIError
from .ratelimit import limiter
from .routers import mealplan, preferences, realtime, recipe

logging.basicConfig(level=logging.INFO)

app = FastAPI(title="Sous API", version="1.0.0", docs_url=None, redoc_url=None)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[get_settings().frontend_origin],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.exception_handler(UpstreamAIError)
async def upstream_error_handler(_: Request, __: UpstreamAIError) -> JSONResponse:
    # Clean JSON error — never leak stack traces or keys.
    return JSONResponse(status_code=502, content={"detail": "Upstream AI service error. Please retry."})


@app.get("/healthz")
async def healthz() -> dict:
    return {"status": "ok"}


app.include_router(realtime.router, prefix="/api")
app.include_router(preferences.router, prefix="/api")
app.include_router(mealplan.router, prefix="/api")
app.include_router(recipe.router, prefix="/api")
