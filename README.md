# 🍳 Sous — your AI cooking to‑do assistant

**Chosen vertical: cooking / personal meal planning.**
Tell Sous what you feel like eating — by **voice** or text — and it turns the conversation
into a structured cooking to‑do list for the day: two recipe variants per meal
(healthier 🥗 / tastier 😋), step‑by‑step checklists, calories & macros, a grouped grocery
list, ingredient substitutions, budget feasibility and a per‑recipe Q&A helper.

---

## Approach and logic

```
┌────────────┐   1. GET ephemeral token        ┌─────────────────────────┐
│  Browser   │ ──────────────────────────────▶ │  FastAPI  /api/realtime  │
│  (React)   │ ◀──────── ek_… token ────────── │  /token  (mints secret)  │
│            │                                  └─────────────────────────┘
│            │   2. WebRTC voice session (direct to OpenAI, ek_ token)
│            │ ───────────────▶  gpt-realtime-mini  ◀───────────────
│            │      live transcript (user + assistant) captured client-side
│            │
│            │   3. POST raw transcript          ┌──────────────────────────────┐
│            │ ────────────────────────────────▶ │ /api/preferences/structure   │
│            │                                   │  gpt-5.4-mini (structured)    │
│            │ ◀──── StructuredPreferences ───── └──────────────────────────────┘
│            │
│            │   4. POST preferences             ┌──────────────────────────────┐
│            │ ────────────────────────────────▶ │ /api/mealplan/generate        │
│            │                                   │  gpt-5.4-mini (structured) +  │
│            │                                   │  Python budget aggregation    │
│            │ ◀──────────── DayPlan ─────────── └──────────────────────────────┘
│            │
│            │   5. POST recipe + question       ┌──────────────────────────────┐
│            │ ────────────────────────────────▶ │ /api/recipe/qa  gpt-5.4-nano  │
│            │ ◀──────────── answer ──────────── └──────────────────────────────┘
└────────────┘
   state (all days' plans) persisted in localStorage
```

**Pipeline:** voice → structure → review → generate → Q&A.

| Stage | Model | Why |
|---|---|---|
| Voice intake | `gpt-realtime-mini` | lowest-latency speech-to-speech over WebRTC |
| Transcript → preferences | `gpt-5.4-mini` | strong extraction with strict structured outputs |
| Meal-plan generation | `gpt-5.4-mini` | recipe reasoning + structured outputs |
| Per-recipe Q&A | `gpt-5.4-nano` | cheapest model; recipe passed as grounding context |

All `gpt-5.4-*` calls run with `reasoning effort: low` for latency/cost.

**Deterministic Python layers (the model never does arithmetic):**
- `backend/app/budget.py` — grocery-list dedup, per-meal cost sums, budget feasibility
  (`feasible` / `tight` ≤ 110% / `over` with suggested cuts) and daily nutrition totals.
- **Allergy guard** (`backend/app/routers/mealplan.py`) — every generated ingredient and
  substitution is scanned against the allergy list in Python; on a hit the plan is
  regenerated once with a hardened prompt, and if it still fails, the unsafe meal is
  dropped rather than served.
- Editable **preference review** between structuring and generation, so the user can fix
  anything the model misheard before a plan is built.

**User-context smarts:** pantry items ("what I already have") are marked `on_hand` and
excluded from the budget; recipe steps render as a checkable **cooking to-do list**
(cook-mode); variant toggles live-update calories, grocery list and budget.

## How to run

Prerequisites: **Docker** (with compose) and an **OpenAI API key** with credit.

```bash
cp .env.example .env        # then put your OpenAI key in .env
docker compose up --build
```

Open **http://localhost:3000**. That's it — nginx serves the frontend and proxies
`/api/*` to the backend on the internal network.

## How the solution works (a session)

1. Pick the date you're planning for (plans are saved per day in localStorage).
2. Click **Start voice planning** — Sous greets you and asks, one topic at a time:
   which meals, what you feel like, servings, budget, pantry, cuisines, dislikes and
   (always) **allergies & dietary restrictions**. Live captions show both sides.
   Prefer typing? The text form does the same thing.
3. Press **Done** — the transcript is structured into preferences you can **review and
   edit** before generating.
4. The plan renders: each meal has a **Healthier/Tastier toggle**, a checkable cooking
   to-do list, per-serving nutrition, and an **Ask about this recipe** chat.
5. Below the meals: the calorie/macro tracker with an optional target ring, the budget
   verdict with per-meal estimates, the grouped + copyable grocery list, and all
   substitutions with reasons.

## Assumptions

- Ingredient cost estimates are **model approximations for guidance only**; currency
  defaults to **INR**.
- One OpenAI account/key is required; ephemeral Realtime tokens expire (10 min) and are
  re‑minted per session.
- No accounts/database by design — localStorage persistence keeps the repo tiny and the
  security surface minimal.

## Security notes

- The standard `OPENAI_API_KEY` **never reaches the browser** — the backend mints
  short‑lived `ek_…` client secrets (GA `/v1/realtime/client_secrets` flow) with a hashed
  safety identifier.
- Rate limiting (20/min/IP) on all model-backed endpoints; strict input validation
  (transcript ≤ 8000 chars, question ≤ 500 chars, bounded history).
- CORS restricted to the configured frontend origin; in Docker the API is same‑origin
  behind nginx (which also sets `nosniff`/`X-Frame-Options`/referrer hardening).
- Q&A answers render as **escaped plain text** (React, no `dangerouslySetInnerHTML`).
- Model failures map to clean JSON 502s — no stack traces or key material in responses.
- `.env` is git-ignored; `.env.example` ships placeholders only.

## Testing

```bash
make test          # backend + frontend
# or individually:
cd backend && python -m pytest      # 23 tests — OpenAI fully mocked, no network
cd frontend && npm test             # 16 tests — logic, components, jest-axe a11y
```

Backend coverage focuses on the deterministic logic (budget table-driven cases, grocery
dedup, nutrition sums, the allergy guard's regenerate-then-drop path) plus endpoint
validation and clean 502 error handling. Frontend covers calorie aggregation, the
variant toggle, grocery interactions, budget badge states and an axe accessibility
assertion on the full plan view.

## Accessibility

Semantic landmarks and heading hierarchy, keyboard-operable controls with visible focus
rings, `aria-live` captions/status for the voice session, labelled inputs everywhere,
a full text fallback so voice is never required, WCAG AA palette, and
`prefers-reduced-motion` support — verified in part by the jest-axe test.
