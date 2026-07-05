# Compass — Deployment Guide

How to take the chatbot from local development to production.

## Architecture recap

- `frontend/` — Next.js 16 app (talks to the backend via `NEXT_PUBLIC_API_URL`)
- `backend/` — Laravel 13 API + Laravel AI SDK (SQLite by default; any Laravel-supported DB works)

The two deploy independently and can live on different hosts.

---

## Backend (Laravel)

Any PHP 8.3+ host works (VPS with nginx + php-fpm, Laravel Forge, shared hosting with SSH, etc.).

### Steps

1. Clone the repo, then inside `backend/`:
   ```
   composer install --no-dev --optimize-autoloader
   cp .env.example .env
   php artisan key:generate
   ```
2. Edit `.env` for production:
   ```
   APP_ENV=production
   APP_DEBUG=false            # critical: never true in production
   APP_URL=https://api.yourdomain.com
   FRONTEND_URL=https://yourdomain.com   # the exact origin CORS will allow
   AI_PROVIDER=openai
   OPENAI_API_KEY=sk-...
   ```
3. Database — SQLite works for small deployments (`touch database/database.sqlite`);
   for anything serious set the `DB_*` vars to MySQL/PostgreSQL. Then:
   ```
   php artisan migrate --force
   ```
4. Cache config and routes:
   ```
   php artisan config:cache && php artisan route:cache
   ```
5. Serve `public/` through nginx + php-fpm (standard Laravel setup).

### SSE streaming — important

Response buffering breaks token-by-token streaming. In the nginx location block
for the API add:

```nginx
proxy_buffering off;
fastcgi_buffering off;
```

(The app already sends `X-Accel-Buffering: no`, which nginx respects, but explicit
config is safer.)

### Not needed (yet)

- **Queue worker** — nothing is queued; chat streams synchronously.
- **Scheduler** — no scheduled jobs.

---

## Frontend (Next.js)

### Option A — Vercel (easiest)

1. Import the repo, set the project root to `frontend/`.
2. Set env var `NEXT_PUBLIC_API_URL=https://api.yourdomain.com`.
3. Deploy.

### Option B — self-hosted Node

```
cd frontend
NEXT_PUBLIC_API_URL=https://api.yourdomain.com npm run build
npm start   # serves on :3000; put nginx in front
```

Note: `npm run build` needs ~2 GB of free RAM.

---

## Security checklist

Already in place:
- [x] All chat/conversation routes behind Sanctum token auth
- [x] Per-user ownership checks on every conversation operation (verified by tests)
- [x] Rate limiting: 30 chat req/min per user, 10 auth attempts/min
- [x] Input validation on every endpoint (message length, file types/sizes, title length)
- [x] CORS locked to the single `FRONTEND_URL` origin
- [x] `.env` files git-ignored in both projects; no secrets in the repo
- [x] Password hashing (bcrypt), minimum 8 characters

Before going live:
- [ ] `APP_DEBUG=false` (leaks stack traces + env details otherwise)
- [ ] HTTPS on both frontend and backend (tokens travel in headers)
- [ ] Set a spending limit on your OpenAI account (dashboard → limits)
- [ ] Consider moving the auth token from localStorage to an httpOnly cookie
      (Sanctum SPA mode) if the frontend and backend share a top-level domain
- [ ] Database backups if using SQLite (it's a single file: `database/database.sqlite`)
- [ ] Run `php artisan test` in CI before each deploy (18 tests cover auth,
      conversations, ownership, and chat streaming with a faked AI provider)

---

## Switching AI providers

No code changes needed — edit `backend/.env`:

```
AI_PROVIDER=anthropic          # or gemini, deepseek, groq, ...
ANTHROPIC_API_KEY=sk-ant-...
```

Provider config lives in `backend/config/ai.php`; the agent's default model comes
from the provider. Remember `php artisan config:cache` again after changing it.
