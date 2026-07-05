# Compass — AI Problem-Solving Guide

A full-stack AI chatbot that helps people figure out how to approach the problems
they describe — asking clarifying questions, breaking problems down, and suggesting
concrete next steps.

Built with **Next.js 16**, **Laravel 13 + Laravel AI SDK**, and **Sanctum** auth.
Works with OpenAI, Anthropic, Gemini, and any other provider the Laravel AI SDK
supports — switchable via one env var.

## Features

- Token-by-token streamed replies (SSE) with markdown rendering
- Conversation history: create, switch, rename, delete — per authenticated user
- File attachments (images, PDF, text) the AI actually reads
- Login/register with rate limiting and per-user data isolation
- Light/dark theme, responsive mobile layout
- 18 backend tests (Pest) with a faked AI provider

## Structure

| Path | What it is |
|---|---|
| `frontend/` | Next.js app (chat UI, auth pages) |
| `backend/` | Laravel API (agent, chat streaming, conversations, auth) |
| `DEPLOYMENT.md` | Production deployment guide |
| `TODO.md` | Build roadmap (all phases complete) |

## Local development

**Backend** (needs PHP 8.3+, Composer):

```bash
cd backend
composer install
cp .env.example .env        # then add your OPENAI_API_KEY
php artisan key:generate
php artisan migrate
php artisan serve           # http://localhost:8000
```

**Frontend** (needs Node 20+):

```bash
cd frontend
npm install
echo NEXT_PUBLIC_API_URL=http://localhost:8000 > .env.local
npm run dev                 # http://localhost:3000
```

Register an account in the UI and start chatting.

## The agent

The chatbot's entire personality lives in
`backend/app/Ai/Agents/ProblemGuideAgent.php` — edit the instructions there to
change how it behaves. No training involved: it's a pre-trained model shaped by
instructions.
