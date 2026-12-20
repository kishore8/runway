# Runway

*Got laid off on Monday. How long is your Runway?*

A 3D web game about building an Indian startup, from a layoff to a listing on the NSE and BSE.

You play a founder who gets laid off at 9:02 am. You pick a business (quick commerce, UPI, SaaS, edtech, food delivery, razors, chips, skincare, coffee, footwear), a home city and a founding year, then grow the company through an 11-chapter story. Along the way you learn how India actually works for founders: DSC, SPICe+, GST, FSSAI, trademarks, EPF and ESI, monthly P&L, income tax and dilution.

**Stack:** Next.js (App Router, TypeScript) · Supabase (Postgres, Auth, Row Level Security, Realtime) · three.js · Anthropic API (AI game master) · Google H5 Games Ads · deploys on Vercel.

---

## How it works

```
Browser (three.js world + UI)        Next.js server (Vercel)                 Supabase
─────────────────────────────        ───────────────────────                 ────────
sends intents only  ───────────────▶ /api/game/action  ── engine.act() ───▶ games (state JSON, versioned)
  {type:'build', t:'shield', i:7}    /api/game         ── engine.advance()   game_actions (append-only log)
                                     /api/game/move    ── AI judges ──────▶ ai_usage (daily budget)
predicts time locally ◀───────────── returns public state + events          scores (hall of fame)
(no randomness, no authority)        Anthropic API (server key only)        profiles (gems, skins, streak)
                                     /api/me, /api/missions/claim ────────▶ daily_missions, daily_usage
rewarded ad ──ticket──▶ /api/ads/ticket ─ /api/ads/redeem ───────────────▶ ad_tickets (single use, capped)
live ticker ◀── Supabase Realtime ◀────── news rows written on big moments ─ news
                                     city_market() ─ crowding for the AI ─▶ games (by city and sector)
```

- **The server is the source of truth.** The game engine (`lib/engine/core.ts`) runs on the server. The browser only sends intents ("build a Legal Cell on plot 7") and renders what comes back, so players can't edit their cash or fake the leaderboard.
- **Time is calculated lazily.** Each request advances the campus clock by the time that has passed (capped at 10 minutes offline). This works on serverless hosting with no always-on game server.
- **Randomness is seeded on the server.** The seed never leaves the server (`publicState()` strips it), so risky choices can't be predicted.
- **The browser predicts the passage of time** between syncs using the engine's `predict` mode (no randomness, no raids), then reconciles with the server every 15 seconds.
- **Claude only runs on the server**, under a per-player daily budget. Its output goes through a fixed schema (zod) and the engine clamps every effect to safe limits.
- **Optimistic locking:** every save checks `version`, so two open tabs can't overwrite each other.

## Cities, land and the AI game master

- **Every city is its own map.** The home city starts with a 6×6 campus inside a 10×10 map; the outer rings are sold in parcels (tap a *For sale* sign). Launching a new city from the Railway Station opens a branch map there with its own office (4×4 to start), its own land and its own landmark. Switch maps with the city tabs or the India map.
- Branch offices can't outgrow the main HQ, and set the building limits in their city. Rivals raid any city you're live in, and each city defends with its own Legal Cells.
- **City markets are shared by all players.** `city_market()` counts the other live companies in your city and sector. Crowded markets grow slower and their rivals hit harder, and the AI game master is told how crowded your market is.
- **The AI adapts to the player.** It sees how often you take risky options, how many Wildcards you have played, how many runs you've finished and your best result, then tempts cautious founders and makes risk-takers pay for old gambles.

## Endless play

- **Life after IPO.** Listing no longer ends the run. You get a share price that moves with the market and your hype, quarterly results every 3 game months against the growth you promised (3%, 6% or 10%), public-company events (activist investors, short-sellers, SEBI, index inclusion), buybacks, and two more story chapters. Two bad quarters with the price far below the IPO price and a stake under 26% gets you voted out. Retire whenever you like to lock in the result.
- **Serial founder.** Every finished company earns reputation (`profiles.rep`). Founder levels 2–8 unlock perks: more starting cash, all 16 home cities, more hype, cheaper hiring, a second builder, better pitches.
- **Weekly seasons.** Points from months, raids, rounds, city launches and quarterly beats go on a per-city board each IST week. The top 10 per city get gems automatically the next time they open the game.
- **Live events from real news.** Every Monday at 7:00 IST a Vercel Cron job (`/api/cron/live-event`, protected by `CRON_SECRET`) asks the AI game master to find one real Indian startup or policy story from the past week and turn it into an event that every player with an Indian company gets once. Companies in other countries do not get it: the news is India's.
- **Raids on real players.** From the Rival HQ, raid founders near your trophy count. Losses are applied when the defender next opens the game (capped at 10% of their cash), they see who did it, and they have 24 hours for revenge. Nobody can be raided twice within 10 minutes.

## Retention

- **Daily stand-up streak** (cash bonus that grows for 7 days, tracked in India time).
- **Daily missions** (3 a day on the campus, from `MISSIONS` in `lib/game/liveops.ts`), paid in gems.
- **Wildcards:** a few free typed moves a day (`FREE_WILDCARDS_PER_DAY`), more from ads or gems. A failed AI call refunds the Wildcard.
- **Live news ticker** of other players' rounds, city launches, unicorns and IPOs, pushed with Supabase Realtime.
- **City leagues** (biggest live companies per city) and the all-time hall of fame.
- Campus skins as long-term goals; 16 badges; an 11-chapter story.

## Making money

Phase 1 is ads only. Phase 2 adds gem packs once the game has steady players.

**Ads (now).** The game uses Google's H5 Games Ads, the Ad Placement API (`adBreak()` / `adConfig()`), which serves rewarded ads and interstitials in web games. Placements:
- Rewarded: +1 Wildcard (5 a day), a 5-minute campus boost (4 a day), +3 gems (3 a day).
- Interstitial: every 4th "Next month" in the garage. Google applies its own frequency limits on top.

Web rewarded ads can't be verified by your server, so the game protects rewards itself: the browser gets a single-use ticket before the ad (`/api/ads/ticket`), can redeem it no sooner than 10 seconds later (`/api/ads/redeem`), and every reward has a daily cap in `daily_usage`.

Set `NEXT_PUBLIC_ADS_MODE`:
- `demo` (default): a fake 10-second ad, so you can test the reward loop without an ad account.
- `test`: real Google tags in test mode. Needs `NEXT_PUBLIC_ADSENSE_CLIENT`.
- `live`: real ads, after your AdSense account and site are approved for H5 games. Add `public/ads.txt` with the line AdSense gives you.
- `off`: no ads; reward buttons are hidden.

**Gem packs (later).** `/api/payments/order` and the `purchases` table are in place behind `PAYMENTS_ENABLED=false`. To turn it on: create Razorpay orders on the server, open Razorpay Checkout in the browser, and credit gems only from a signature-verified `payment.captured` webhook. Gems buy campus skins and Wildcards; nothing sold for money should make the leaderboard pay-to-win.

## Project structure

```
app/
  page.tsx                 landing page
  login/                   Email magic-link sign-in
  play/                    the game (mounts lib/client/game-ui.ts)
  leaderboard/             public hall of fame
  privacy/, terms/         TEMPLATES: review before launch
  api/game/route.ts        GET current game (advanced to now) · POST new game
  api/game/action/route.ts POST one action
  api/game/move/route.ts   POST a Wildcard (the AI judges a typed move)
  api/leaderboard/route.ts GET top scores
  api/league/city          GET live league for one city
  api/me                   GET wallet, Wildcards, ad caps, missions, skins
  api/missions/claim       POST claim a finished mission
  api/ads/ticket, redeem   rewarded ads with server-side caps
  api/shop                 POST buy or equip a skin, buy a Wildcard
  api/news                 GET latest headlines (Realtime pushes new ones)
  api/payments/order       gem packs, off until PAYMENTS_ENABLED=true
  auth/callback, signout   Supabase auth helpers
lib/
  engine/core.ts           game rules, content, story campaign (shared by server and browser)
  client/game-ui.ts        3D world, city maps, HUD, modals, story scenes, shop, missions
  client/ads.ts            H5 Games Ads wrapper (rewarded + interstitial, demo mode)
  ai/gm.ts                 AI game master: prompts, schema validation, daily budget
  game/store.ts            load/save, action log, leaderboard, daily streak
  game/liveops.ts          Wildcards, missions, ads, gems, skins, news, city markets
  http/rate.ts             per-instance rate limiter
  supabase/                server, admin and browser clients
supabase/migrations/001_init.sql   tables, indexes, Row Level Security
supabase/migrations/002_live_ops.sql wallet, missions, ads, purchases, news (Realtime), city markets
tests/engine.test.ts       plays whole games through the engine API
```

## Run it locally

1. **Node 22.6+** is required (`node --version`).
2. `npm install`
3. **Create a Supabase project** at supabase.com (the free tier is fine).
   - SQL editor → paste and run `supabase/migrations/001_init.sql`, then `002_live_ops.sql`, then `003_endless.sql`.
   - Database → Publications: check that `supabase_realtime` includes the `news` table (the migration tries to add it).
   - Authentication → Providers: email is on by default. To enable Google, add an OAuth client from Google Cloud Console.
   - Authentication → URL configuration: add `http://localhost:3000/auth/callback` (and your production URL later) as redirect URLs.
4. **Get an Anthropic API key** at console.anthropic.com (optional: without it the game uses scripted events and hides Wildcards).
5. `cp .env.example .env.local` and fill in the values.
6. `npm run dev` → open http://localhost:3000

Run the engine tests any time with `npm test`.

## Deploy (Vercel)

1. Import the GitHub repo in Vercel.
2. Add every variable from `.env.example` in Project Settings → Environment Variables. `SUPABASE_SERVICE_ROLE_KEY` and `ANTHROPIC_API_KEY` must **not** use the `NEXT_PUBLIC_` prefix.
3. Set `NEXT_PUBLIC_SITE_URL` to your domain, and add `https://YOUR-DOMAIN/auth/callback` to Supabase redirect URLs.
4. Deploy. Vercel runs `npm run build`.

## Launch checklist

How the live system holds up under load and failure, what gives way first, and the decisions still open: [docs/system-design.md](docs/system-design.md).

**Security**
- [ ] Service role and Anthropic keys only in server env vars; rotate them if they ever leak.
- [ ] RLS is on for every table (the migration does this). Check in Supabase → Table editor that no table shows "RLS disabled".
- [ ] The built-in rate limiter (`lib/http/rate.ts`) is per server instance. For a big launch add a shared one (Vercel Firewall rules or Upstash Ratelimit).
- [ ] Add a Content Security Policy header in `next.config.ts` once your final domains are known.
- [ ] Turn on Supabase email rate limits and CAPTCHA for sign-ups.
- [ ] Set `AI_DAILY_LIMIT` and a monthly spend limit in the Anthropic console.
- [ ] Error monitoring (Sentry) and uptime checks.

**Legal (India)**
- [ ] Replace the privacy and terms templates with lawyer-reviewed versions: DPDP Act 2023 notice, consent, grievance officer, account deletion.
- [ ] Parental consent flow if under-18s may play.
- [ ] Remove real brand names ("Like Zepto, Blinkit", "Like Zoho"…) in `SECTORS` before a commercial launch, or get permission.
- [ ] Re-check the Playbook facts (GST rates, FSSAI limits, DPIIT rules, tax rates). They were checked in November 2026 and change often.

**Ads**
- [ ] Apply for AdSense and the H5 Games Ads program; test with `NEXT_PUBLIC_ADS_MODE=test` before `live`.
- [ ] Add `public/ads.txt`, and mention ads and cookies in the privacy policy.
- [ ] If you serve users in the EEA or UK, use a Google-certified consent management platform.
- [ ] Schedule the cleanup jobs at the bottom of `002_live_ops.sql` (pg_cron) to trim old news and ad tickets.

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

- Nightly content pipeline into `event_library` with automatic validation
- Async raids against other players' campuses
- Gem packs through Razorpay; seasonal skins and limited-time city events
- Hindi and Telugu translations
- A classroom edition for colleges and incubators (teacher dashboard, cohorts)

## Notes for contributors

`lib/engine/core.ts` was ported from the single-file prototype and is loosely typed (`// @ts-nocheck`). The exported API at the bottom of the file is typed. Splitting it into typed modules (data, finance, compliance, story) is a good first refactor; `npm test` will catch regressions.
