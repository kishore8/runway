# Pink Slip to IPO

A 3D web game about building an Indian startup, from a layoff to a listing on the NSE and BSE.

You play a founder who gets laid off at 9:02 am. You pick a business (quick commerce, UPI, SaaS, edtech, food delivery, razors, chips, skincare, coffee, footwear), a home city and a founding year, then grow the company through an 11-chapter story. Along the way you learn how India actually works for founders: DSC, SPICe+, GST, FSSAI, trademarks, EPF and ESI, monthly P&L, income tax and dilution.

**Stack:** Next.js (App Router, TypeScript) · Supabase (Postgres, Auth, Row Level Security) · three.js · Anthropic API (Claude as game master) · deploys on Vercel.

---

## How it works

```
Browser (three.js world + UI)        Next.js server (Vercel)                 Supabase
─────────────────────────────        ───────────────────────                 ────────
sends intents only  ───────────────▶ /api/game/action  ── engine.act() ───▶ games (state JSON, versioned)
  {type:'build', t:'shield', i:7}    /api/game         ── engine.advance()   game_actions (append-only log)
                                     /api/game/move    ── Claude judges ──▶ ai_usage (daily budget)
predicts time locally ◀───────────── returns public state + events          scores (hall of fame)
(no randomness, no authority)        Anthropic API (server key only)        profiles, event_library
```

- **The server is the source of truth.** The game engine (`lib/engine/core.ts`) runs on the server. The browser only sends intents ("build a Legal Cell on plot 7") and renders what comes back, so players can't edit their cash or fake the leaderboard.
- **Time is calculated lazily.** Each request advances the campus clock by the time that has passed (capped at 10 minutes offline). This works on serverless hosting with no always-on game server.
- **Randomness is seeded on the server.** The seed never leaves the server (`publicState()` strips it), so risky choices can't be predicted.
- **The browser predicts the passage of time** between syncs using the engine's `predict` mode (no randomness, no raids), then reconciles with the server every 15 seconds.
- **Claude only runs on the server**, under a per-player daily budget. Its output goes through a fixed schema (zod) and the engine clamps every effect to safe limits.
- **Optimistic locking:** every save checks `version`, so two open tabs can't overwrite each other.

## Project structure

```
app/
  page.tsx                 landing page
  login/                   Google + email magic-link sign-in
  play/                    the game (mounts lib/client/game-ui.ts)
  leaderboard/             public hall of fame
  privacy/, terms/         TEMPLATES: review before launch
  api/game/route.ts        GET current game (advanced to now) · POST new game
  api/game/action/route.ts POST one action
  api/game/move/route.ts   POST "make your own move" (Claude judges)
  api/leaderboard/route.ts GET top scores
  auth/callback, signout   Supabase auth helpers
lib/
  engine/core.ts           game rules, content, story campaign (shared by server and browser)
  client/game-ui.ts        3D world, HUD, modals, story scenes
  ai/gm.ts                 Claude game master: prompts, schema validation, daily budget
  game/store.ts            load/save, action log, leaderboard, daily streak
  supabase/                server, admin and browser clients
supabase/migrations/001_init.sql   tables, indexes, Row Level Security
tests/engine.test.ts       plays whole games through the engine API
```

## Run it locally

1. **Node 22.6+** is required (`node --version`).
2. `npm install`
3. **Create a Supabase project** at supabase.com (the free tier is fine).
   - SQL editor → paste and run `supabase/migrations/001_init.sql`.
   - Authentication → Providers: email is on by default. To enable Google, add an OAuth client from Google Cloud Console.
   - Authentication → URL configuration: add `http://localhost:3000/auth/callback` (and your production URL later) as redirect URLs.
4. **Get an Anthropic API key** at console.anthropic.com (optional: without it the game uses scripted events and hides "make your own move").
5. `cp .env.example .env.local` and fill in the values.
6. `npm run dev` → open http://localhost:3000

Run the engine tests any time with `npm test`.

## Deploy (Vercel)

1. Import the GitHub repo in Vercel.
2. Add every variable from `.env.example` in Project Settings → Environment Variables. `SUPABASE_SERVICE_ROLE_KEY` and `ANTHROPIC_API_KEY` must **not** use the `NEXT_PUBLIC_` prefix.
3. Set `NEXT_PUBLIC_SITE_URL` to your domain, and add `https://YOUR-DOMAIN/auth/callback` to Supabase redirect URLs.
4. Deploy. Vercel runs `npm run build`.

## Launch checklist

**Security**
- [ ] Service role and Anthropic keys only in server env vars; rotate them if they ever leak.
- [ ] RLS is on for every table (the migration does this). Check in Supabase → Table editor that no table shows "RLS disabled".
- [ ] Add rate limiting on `/api/game/*` (for example Upstash Redis or Vercel's firewall), around 5 actions per second per user.
- [ ] Add a Content Security Policy header in `next.config.ts` once your final domains are known.
- [ ] Turn on Supabase email rate limits and CAPTCHA for sign-ups.
- [ ] Set `AI_DAILY_LIMIT` and a monthly spend limit in the Anthropic console.
- [ ] Error monitoring (Sentry) and uptime checks.

**Legal (India)**
- [ ] Replace the privacy and terms templates with lawyer-reviewed versions: DPDP Act 2023 notice, consent, grievance officer, account deletion.
- [ ] Parental consent flow if under-18s may play.
- [ ] Remove real brand names ("Like Zepto, Blinkit", "Like Zoho"…) in `SECTORS` before a commercial launch, or get permission.
- [ ] Re-check the Playbook facts (GST rates, FSSAI limits, DPIIT rules, tax rates). They were checked in November 2026 and change often.

**Product**
- [ ] Analytics (PostHog or similar): chapter completion, drop-off month, AI moves used.
- [ ] Social share card for endings.
- [ ] An Open Graph image and favicon in `/public`.

## Cost control

Claude is the main running cost. The game already:
- uses a fast model (`ANTHROPIC_MODEL`) and short prompts;
- calls Claude only for some monthly events (about 60% after month 3) and for typed moves;
- enforces `AI_DAILY_LIMIT` per player through `ai_usage`, falling back to scripted events.

Next step: generate events in bulk into `event_library` (approved by you or an automatic balance check) and reuse them across players, keeping live calls for typed moves only.

## Roadmap

- Category markets shared by all players (crowded sectors get expensive), updated by a scheduled job
- Nightly content pipeline into `event_library` with automatic validation
- Async raids against other players' campuses; leagues by city and sector
- Hindi and Telugu translations
- A classroom edition for colleges and incubators (teacher dashboard, cohorts)

## Notes for contributors

`lib/engine/core.ts` was ported from the single-file prototype and is loosely typed (`// @ts-nocheck`). The exported API at the bottom of the file is typed. Splitting it into typed modules (data, finance, compliance, story) is a good first refactor; `npm test` will catch regressions.
