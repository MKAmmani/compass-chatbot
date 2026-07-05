# AI Chatbot — Build Roadmap

Task list for implementing the architecture described in `frontend/system.md`
(Next.js frontend + Laravel AI SDK backend + Firebase Firestore).

## Purpose

A **problem-solving guide**: the user describes a problem they're facing, and the
AI guides them on how to approach it — asking clarifying questions, breaking the
problem into parts, and suggesting concrete next steps based on the user's inputs.
It guides rather than lectures; the specialization lives in the agent's
instructions (Phase 2), not in extra infrastructure.

**Current state:** both `frontend/` (create-next-app starter) and `backend/` (Laravel 13 skeleton) are untouched scaffolds. Work through the phases in order — each phase builds on the previous one.

---

## Phase 1 — Backend foundation (`backend/`)

- [x] Enable API routing: run `php artisan install:api` (creates `routes/api.php`, installs Sanctum; `HasApiTokens` added to User model)
- [x] Install the Laravel AI SDK: `composer require laravel/ai` (v0.8.1; config published to `config/ai.php`)
- [x] Add AI provider API keys to `.env` — OpenAI key added (2026-07-05); default provider set via `AI_PROVIDER`
- [x] Decide on storage: starting with SQLite/Eloquent (already migrated); Firestore deferred
  - [ ] Later, if needed: `composer require kreait/laravel-firebase` + service-account JSON
- [x] Configure CORS to allow the Next.js dev origin (`config/cors.php`, origin from `FRONTEND_URL` env)
- [x] Verify the backend boots: `/` returns 200, `/api/user` returns 401 (Sanctum guarding correctly)

## Phase 2 — Core chat API (`backend/`)

- [x] Create `ChatController` with `POST /api/chat` — accepts `{ conversation_id?, message }`; new conversations are pre-created and their ID returned in the `X-Conversation-Id` response header
- [x] Wire the endpoint to the AI provider through the Laravel AI SDK (`ProblemGuideAgent` in `app/Ai/Agents/`)
- [x] Stream the response back as Server-Sent Events (SSE) — via the SDK's `->stream()` responsable
- [x] Persist conversations/messages — using the SDK's built-in conversation store (`agent_conversations` + `agent_conversation_messages` tables, `RemembersConversations` trait)
- [x] Conversation endpoints:
  - [x] `GET /api/conversations` — list the user's conversations
  - [x] `GET /api/conversations/{id}` — fetch messages of a conversation
  - [x] ~~`POST /api/conversations`~~ not needed — `POST /api/chat` creates the conversation and returns its ID
  - [x] `DELETE /api/conversations/{id}` — delete a conversation
- [x] Write the agent instructions (system prompt) for the problem-solving guide (role, guiding style, scope steering, medical/legal/crisis safety)
- [x] Test the endpoints manually — validation (422), conversation list/show/delete (200/204), CORS headers, and streaming plumbing all verified with curl
- [x] Live end-to-end verified (2026-07-05): OpenAI tokens stream over SSE, user + assistant messages persisted, AI-relevant title stored, multi-turn memory confirmed (follow-up referenced the previous reply), agent follows its problem-solving instructions
- Note: endpoints currently run against a temporary demo user (`currentUser()` in `Controller.php`); Phase 4 replaces this with real auth

## Phase 3 — Chat UI (`frontend/`)

- [x] Create the chat page (`app/page.tsx` → `components/ChatApp.tsx`): message list, input box, send button, empty state with suggestion chips
- [x] API client module (`lib/api.ts`), base URL from `NEXT_PUBLIC_API_URL` (`.env.local`)
- [x] Consume the SSE stream (fetch + ReadableStream) so replies render token-by-token; reads `X-Conversation-Id` header; stop-generating button
- [x] AI typing animation while streaming (bouncing dots until first token)
- [x] Markdown rendering for AI responses (`react-markdown` + `remark-gfm`, styled code blocks/tables)
- [x] Auto-scroll to the newest message; loading and error states handled
- [x] Live end-to-end verified through the API (streaming, persistence, memory); browser walk-through is up to the user at http://localhost:3000
- Note: `next.config.ts` pins `turbopack.root` — a stray `package-lock.json` in the user home dir otherwise makes builds scan the whole home folder and run out of memory; production `next build` is tight on this 8 GB machine, dev server is fine

## Phase 4 — Authentication

- [x] Auth mechanism: Laravel Sanctum bearer tokens (`AuthController`: register/login/logout)
- [x] Backend: `/api/chat`, `/api/conversations*`, `/api/user` behind `auth:sanctum`; controllers use the authenticated user
- [x] Backend: rate limiting — 30 req/min on chat, 10 req/min on register/login
- [x] Frontend: login / register pages (`app/login`, `app/register`)
- [x] Frontend: token stored in localStorage, attached as `Authorization: Bearer` on all requests incl. the SSE stream
- [x] Frontend: route protection — chat redirects to `/login` without a token; any 401 clears the token and redirects; user chip + sign-out in the sidebar
- [x] Verified with curl: 401 without token, register → 201 + token, token grants access, bad login → 422, logout revokes the token (reuse → 401)

## Phase 5 — History & polish

- [x] Conversation history sidebar (list, switch, delete, inline rename via `PATCH /api/conversations/{id}`; collapsible on mobile)
- [x] Persist and restore conversations across sessions (backend store + sidebar reload)
- [x] Light/dark theme toggle (class-based, saved in localStorage, no flash on load)
- [x] File uploads — attach up to 4 files (images/PDF/text/CSV, 10 MB each) per message; sent as multipart, passed to the model via the SDK's `Image::fromUpload`/`Document::fromUpload`; chips UI in the composer
- [x] AI provider switching via `AI_PROVIDER` env var (no code changes; documented in DEPLOYMENT.md) — frontend selector deliberately skipped
- [x] Responsive/mobile layout pass (sidebar overlay, fluid widths, dvh heights)
- [x] Error handling polish (friendly messages for network drops, 401/422/429, provider stream errors; stop button; empty-placeholder cleanup)

## Phase 6 — Production readiness

- [x] Environment configs for production documented in `DEPLOYMENT.md` (API URLs, keys, CORS origin, config caching)
- [x] Backend tests (Pest): 18 passing — register/login/logout, auth guards, conversation list/show/rename/delete, cross-user isolation, chat validation + streaming with faked AI provider
- [x] Security review: validation on all inputs, ownership checks tested, rate limits, CORS locked, `.env` git-ignored both sides, bcrypt passwords; pre-launch items listed in DEPLOYMENT.md (APP_DEBUG off, HTTPS, spend limit, httpOnly cookie consideration)
- [x] Deployment guide written (`DEPLOYMENT.md`): nginx+php-fpm or Forge for Laravel (with SSE buffering config), Vercel or Node for Next.js; no queue worker needed
