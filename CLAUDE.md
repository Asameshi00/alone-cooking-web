# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

cooking-web is a two-part app: leftover ingredients go in, recipe/video suggestions come out. Backend is FastAPI (`cooking-web-backend`), frontend is React + TypeScript built with Vite (`cooking-web-frontend`). Recipes come from the Rakuten Recipe API, cooking videos from the YouTube Data API v3.

## Commands

Run all commands below from the repo root via `make`, or `cd` into the relevant directory and run the underlying command directly.

```bash
make install          # install both frontend and backend deps
make run-frontend      # cd cooking-web-frontend && npm start        (Vite dev server, port 3000)
make run-backend       # cd cooking-web-backend && uv run uvicorn app.main:app --reload --port 8000
make build             # cd cooking-web-frontend && npm run build
make test              # cd cooking-web-frontend && npm test        (Vitest)
make lint              # lints both frontend (eslint) and backend (ruff)
make lint-frontend     # cd cooking-web-frontend && npm run lint
make lint-backend      # cd cooking-web-backend && uv run ruff check app
```

The Makefile must work on both macOS (Apple's GNU Make 3.81) and Windows (ezwinports GNU Make 4.4). When editing it:

- Write recipes in POSIX `sh`. On Windows the Makefile points `SHELL` at Git for Windows' `bin/sh.exe` (found via `git --exec-path`, can be overridden with `GIT_ROOT=`), so recipes don't run under `cmd.exe` even when make is started from PowerShell.
- Print Japanese text with `$(info ...)`, never `@echo "日本語"`: Windows make passes command lines in the system code page (CP932), so UTF-8 Japanese in a recipe gets garbled. `$(info)` is expanded before the target's commands run, so use it only as a target's first line; split a target into sub-targets if it needs a heading in the middle (see `lint`).
- Avoid features newer than Make 3.81 outside the Windows-only `ifeq` block.
- `.gitattributes` keeps `Makefile` at LF; CRLF breaks recipe line continuations.

Backend-specific (no test files exist yet, but `pytest` and the `test/` tree — mirroring `app/{api,core,db,schemas,services}` — are already set up):

```bash
cd cooking-web-backend
uv sync                                    # install deps
uv run uvicorn app.main:app --reload --port 8000
uv run ruff check app
uv run pytest                              # run backend tests
uv run pytest test/api/test_board.py -k some_case   # run a single test, once tests exist
```

Frontend (Vite + Vitest; tests run in jsdom with `globals: true`, setup in `src/setupTests.ts`):

```bash
cd cooking-web-frontend
npm test                       # Vitest (watch mode in a terminal, single run in CI/non-TTY)
npm test -- run Searcher       # run once, only test files whose path matches "Searcher"
npm run typecheck              # tsc --noEmit (Vite itself does not type-check; `npm run build` runs this first)
npm run lint                   # ESLint 10 flat config (eslint.config.js), incl. react-hooks v7 rules
```

TypeScript is pinned to `~5.9` because `typescript-eslint` does not support TypeScript 6.1+/7 yet — don't bump it past that without checking. Vitest 5 / jsdom need Node 22.12+ (the frontend Dockerfile uses `node:24`).

Docker Compose (Postgres instead of the backend's default SQLite) is available at the repo root: `docker-compose.yml` spins up `db` (Postgres 16), `backend`, `frontend`, and `pgadmin`.

## Environment variables

Backend reads `.env` in `cooking-web-backend/` (via `pydantic-settings`):

```
RAKUTEN_APP_ID=...
RAKUTEN_AFFILIATE_ID=...
YOUTUBE_API_KEY=...
DATABASE_URL=sqlite+aiosqlite:///./app.db      # optional, defaults to local SQLite
ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173   # optional
APP_ENV=dev                                    # optional
```

Frontend reads `VITE_API_BASE_URL` (defaults to `http://localhost:8000/api/v1`), set in `cooking-web-frontend/.env`. Only `VITE_`-prefixed variables reach the browser; read the API URL through `src/constants/api.ts` (`API_BASE_URL`) rather than `import.meta.env` directly, and declare new variables in `src/vite-env.d.ts`.

**Note:** `ALLOWED_ORIGINS` defaults to Vite's default port (5173), but `vite.config.ts` pins the dev server to port 3000 (kept from the CRA days) — CORS will reject requests unless `ALLOWED_ORIGINS` includes `http://localhost:3000`.

## Backend architecture (`cooking-web-backend`)

Layered: `app/api` (FastAPI routers, controller layer) → `app/services` (business logic, external API calls) → `app/models` (SQLAlchemy 2.0 async ORM) / `app/db` (session + init). `app/schemas` holds Pydantic request/response models, kept separate from ORM models.

- All endpoints are mounted under `api_prefix` (`/api/v1`) in `app/main.py`, which also wires CORS and runs `init_db()` on startup (creates tables and seeds a demo user with email `demo@example.com`).
- There is no auth layer yet — endpoints take `user_id` as a plain query/body param, resolved against the seeded demo user.
- The core domain flow is **inventory → board → search**, implemented across `app/api/inventory.py` and `app/api/board.py`:
  1. `POST /api/v1/inventory` — add an ingredient to a user's inventory (persisted, `InventoryItem` model). Adding a name the user already has (case-insensitive) returns the existing row; responses include a display `icon` derived from the name, not stored.
  2. `POST /api/v1/board/ingredients` — given `inventory_ids`, resolve them to ingredient name strings (`BoardService.fetch_ingredient_names`).
  3. `POST /api/v1/board/search` — given ingredient name strings directly (no DB lookup), fan out per-ingredient to `RakutenRecipeService` and `YouTubeRecipeService` concurrently via `asyncio.gather` (`BoardService.search_recipes_from_board`), returning recipes + videos grouped by ingredient.
- `RakutenRecipeService` maps an ingredient name to a Rakuten recipe category by fuzzy-matching against a cached category dataframe (`CategoryList` API, cached at class level on first fetch), then queries `CategoryRanking` for that category.
- Favorites (`app/api/favorites.py`) are a separate simple CRUD keyed by `user_id`.
- See `cooking-web-backend/README.md` for the full endpoint table and a mermaid diagram of the inventory→board→search flow.

## Frontend architecture (`cooking-web-frontend`)

React 19 + TypeScript on Vite 8 (entry: root `index.html` → `src/index.tsx`; static files in `public/`), Tailwind 3 via `postcss.config.js`, `react-router-dom` for routing (`src/routes/AppRoutes.tsx`, rendered from `src/index.tsx`).

- **Inventory is persisted, the board is not.** The ingredient gallery (`InventoryList`) is backed by `/api/v1/inventory` through `useInventory` (fetched when `App.tsx` mounts, added via `IngredientForm`), so it survives navigation and reloads. `boardIngredients` (the subset dragged onto the `CuttingBoard`) is plain `useState` in `App.tsx` and is lost when leaving `/`. The frontend doesn't call `/api/v1/board/ingredients`; it sends ingredient names straight to `/api/v1/board/search`.
- Drag-and-drop from the ingredient gallery (`InventoryList`) onto the `CuttingBoard` uses the native HTML5 DnD API (`draggable`, `dataTransfer`), not a library.
- Search flow: `Searcher` calls `useBoardSearch` (POSTs `boardIngredients` names to `/api/v1/board/search`), then on success navigates to `/result` via `react-router-dom`, passing results through router `state` (not a global store) — read back with `useLocation().state` in `features/pages/Result.tsx`. There is currently no fallback for a page refresh on `/result` (state is lost; the page shows an empty-results message).
- Hooks under `src/hooks` follow one pattern: wrap a `fetch` to `${API_BASE_URL}/...` (from `src/constants/api.ts`), expose `{ data, loading, error, fetchX }`, and convert the backend's snake_case JSON into camelCase types (see `useBoardSearch.tsx` and its `BoardSearchResultRaw` → `IngredientSearchResult` mapping in `types/recipe.ts`).
- `useAiSuggestion.tsx` and `useYoutube.tsx`/`useGemini.tsx` are leftover/unused — the AI-suggestion feature and a standalone YouTube hook were removed from the UI but the hook files (and `types/ai.ts`) weren't deleted.
- `src/features/CookingReducer.tsx` (a `useReducer`-style reducer over `State`/`Action` in `types/ingredient.ts`) is also dead code — not wired into `App.tsx`, which manages state with plain `useState` instead.
- `src/stores` and `src/schemas` directories exist but are currently empty.
