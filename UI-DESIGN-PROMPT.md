# UI Design Prompt — "Compass" AI Problem-Solving Chatbot

Paste the prompt below into your UI design tool. It asks for pure HTML + Tailwind CSS.

---

Design a modern, polished web app UI called **Compass** — an AI chatbot that guides
people through problems they describe. Output **pure HTML with Tailwind CSS classes
only** (no JavaScript frameworks, no external CSS). Every page must support **light
and dark mode** (use Tailwind `dark:` variants) and be **fully responsive**
(mobile-first; the sidebar collapses behind a hamburger menu below 768px).

## Brand & style

- Personality: calm, trustworthy, encouraging — a wise guide, not a corporate tool.
- Accent: indigo-to-violet gradient (`from-indigo-500 to-violet-600`) for primary
  buttons, the logo mark, and user message bubbles.
- Neutrals: zinc scale — near-white `#fafafa` background in light mode, deep
  `#0c0c10` in dark mode; cards/surfaces one step lighter/darker than the page.
- Logo: a compass glyph inside a rounded-xl gradient square.
- Typography: a clean geometric sans (Geist/Inter look), generous line-height,
  15px base for chat text.
- Shape language: soft — rounded-2xl/3xl cards and bubbles, subtle borders,
  low-opacity colored shadows under gradient elements. No harsh drop shadows.

## Page 1 — Chat (main screen)

Two-column layout:

**Left sidebar (272px, full height):** logo + "Compass" wordmark at top; a
prominent gradient "New chat" button; a scrollable conversation list (truncated
one-line titles; active item highlighted with a soft indigo background; a small
trash icon appears on hover); footer with a light/dark theme toggle row.

**Main column:** slim header showing the current conversation title; a scrollable
message area (max-width ~48rem, centered) containing:
- User messages: right-aligned gradient bubbles, white text, rounded-2xl with a
  small bottom-right notch.
- Assistant messages: left-aligned, no bubble — a small gradient avatar chip next
  to rendered rich text (show headings, a bulleted list, and a code block example).
- A typing indicator variant: three small pulsing dots next to the avatar.
- An error state variant: a centered, red-tinted rounded pill with an error message.

**Composer (bottom):** a floating rounded-3xl card with a borderless multiline
text input ("Describe the problem you're facing…") and a circular gradient send
button bottom-right; below it a tiny muted hint line: "Enter to send ·
Shift+Enter for a new line". When streaming, the send button becomes a stop
button (square icon, dark).

**Empty state (same page, no messages yet):** centered hero — the gradient logo
mark, headline "What problem can I help you untangle?", a one-line subtitle, and
three clickable example-problem pill chips (e.g. "I keep procrastinating on an
important project").

## Page 2 — Login

Centered card (max-w-sm) on a subtle radial-gradient background: logo + wordmark,
"Welcome back" heading, email + password fields (rounded-xl, focus ring in
indigo), a full-width gradient "Sign in" button, muted "Forgot password?" link,
and a footer line "New here? Create an account". Include error styling for an
invalid-credentials state on one field.

## Page 3 — Register

Same card style as login: name, email, password, confirm-password fields,
gradient "Create account" button, footer "Already have an account? Sign in".
Include inline field-validation error styling on one field as an example.

## Page 4 — Simple 404

Centered: logo mark, large "404", line "This page drifted off course.", and a
gradient button "Back to Compass".

## Deliverables

One self-contained HTML file per page (4 files), Tailwind via CDN is acceptable,
all states/variants shown, semantic HTML (nav/main/aside/form/button), accessible
labels on icon-only buttons, and consistent spacing throughout.

---

## Note on how to use the output

The live app is already implemented in React/Next.js under `frontend/components/`
(`ChatApp.tsx`, `Sidebar.tsx`, `Messages.tsx`, `Composer.tsx`, `ThemeToggle.tsx`).
To adopt a design generated from this prompt, port its Tailwind classes into those
components rather than replacing them — the state, streaming, and API logic live
in the components and must be preserved.
