# Runway: security notes and launch checklist

## What the code does

**Sign-in**
- Players sign in with Google only (Supabase Auth). The game sends no sign-in emails.
- `/play` and `/account` need a signed-in player. The middleware sends everyone else to `/login`.
- The callback after sign-in always goes to a fixed page (`/play`). It never follows a URL taken from the request, so nobody can use it to bounce players to another website.
- A cancelled or failed Google sign-in comes back to `/login` with a clear message.

**Only this site can change things**
- The middleware rejects any POST, PUT, PATCH or DELETE to `/api/*` or `/auth/*` whose `Origin` isn't this site.
- Session cookies are also `SameSite=Lax`.

**The server decides what happens**
- The game engine runs on the server. The browser only sends small actions; their shape is checked with zod, and the engine checks what they mean.
- Players can only read their own rows (Row Level Security, select-only).
- Every write goes through the server, using the service role.
- Functions that change data are `security definer`, with `execute` taken away from `anon` and `authenticated`.

**Rate limits** (`lib/http/rate.ts`)
- A fast local count runs first, then a shared Postgres count (`rate_hit`, migration 004). Limits hold across all Vercel instances.
- Every API route has a limit: per player when signed in, per IP for public boards.

**Economy and player-vs-player**
- **Skins:** buying one is a single database step (`buy_skin`), so two quick taps can't charge twice or lose a skin.
- **Ad rewards:**
  - Each ad needs a ticket from the server, and only one ticket can be open at a time.
  - A minimum watch time is enforced.
  - Each ticket can be redeemed once and expires.
  - Each reward has a daily cap.
- **Raids:**
  - You can't raid the same founder again within 12 hours.
  - A campus gets a shield after 3 raids in 6 hours.
  - Revenge works once, only within 24 hours, and only against the founder who raided you.
  - Losses are capped at 10% of cash per visit.
- **AI Wildcards:** player text is capped at 200 characters. The model's answer is checked against a schema, and the engine clamps every effect, so a "make me rich" prompt can't break the economy. AI calls also have a daily cap per player.

**Weekly news job**
- `/api/cron/live-event` needs `CRON_SECRET`, at least 24 characters.
- The secret is compared in constant time, so an attacker can't guess it by timing the responses.

**Account deletion** (`/account`)
- Deletes the user, and every table cascades.
- Players must type DELETE to confirm, and only requests from this site are accepted.
- This is required by India's DPDP Act and Google Play's account deletion policy.

**Browser security headers**
- A Content Security Policy that lists only this site, Supabase, Google Fonts and Google ad hosts. The page can't be embedded in other sites.
- HSTS (always use HTTPS), `nosniff`, a strict referrer policy and a permissions policy.

**Secrets**
- Only the Supabase URL and anon key are public (`NEXT_PUBLIC_*`).
- The service role key, `ANTHROPIC_API_KEY` and `CRON_SECRET` stay on the server. Files that use them import `server-only`, so the build fails if one ever reaches the browser.

## Before launch: things to set up by hand

### Supabase (Dashboard)
1. **Auth → URL Configuration**
   - Set **Site URL** to the production address, `https://runwaygame.app`.
   - Add `https://<your-domain>/**` to **Redirect URLs**.
   - Keep `http://localhost:3000/**` only if you still develop against this project. Better: use a separate dev project.
2. **Auth → Providers:** Google on, Email off. Sign-in is Google only, so no email sender is needed.
3. **Auth → Providers → Google:** use your own Google OAuth client, with the production domain as an authorised origin and redirect (steps in the audit section below).
4. **API keys:** your service role key was pasted into a Terminal window while setting up. Before launch, rotate it to be safe:
   - Supabase: Project Settings → API keys.
   - Update `.env.local` and the Vercel environment variables with the new key.
5. **Database → Extensions:** turn on `pg_cron`, then schedule the clean-up jobs shown in migrations 003 and 004.
6. **Database:** run `004_security.sql` and `006_hide_game_state.sql`. (004 done 26 Nov 2026; 006 done 27 Nov 2026.)

### Vercel
- Set the environment variables listed in the README. Use a long random `CRON_SECRET`, for example `openssl rand -hex 32`.
- Turn on **Deployment Protection** for preview deployments.
- Optionally add Vercel Firewall rate-limit rules on `/api/*` as an extra layer.

### Payments (when you switch them on)
- Create orders on the server only.
- Verify the payment provider's webhook signature.
- Grant gems once per payment ID, using a unique key in the `purchases` table.
- Never trust an amount sent by the browser.

## Audit, 27 November 2026

### Fixed in this audit
- **Saved games were readable from the browser.** Players could read their own `games` row with the public key, and it holds the random seed, so a technical player could predict risky choices. Migration `006_hide_game_state.sql` removes that read rule (and the one on `game_actions`). The app never reads those tables from the browser.
- **City check could read the wrong country.** `/api/game` (new game) now reads the city's position before waiting on the database. The engine's country tables are shared by every request on a server, so another player's request could switch them during the wait.
- **Package versions were not locked.** `package-lock.json` is now in the repo, and `package.json` asks for at least the patched Next.js 15.5.29 and React 19.3.1.
- **No overall AI budget.** `AI_GLOBAL_DAILY` (default 5,000 calls a day, all players together) caps the Anthropic bill on a viral day, on top of the per-player limit.
- **Sign-in is Google only.** The email-link form is gone, so there is no email limit to hit and no form for bots to spam.

### Checked and fine
- Every `POST`/`DELETE` route checks the session, the request's origin, its shape (zod) and a per-player rate limit.
- Row level security is on for every table. Writes happen only on the server, and every database function is closed to the public roles.
- The server strips the seed before sending a game to the browser. Game logic runs on the server, and the browser only sends small actions.
- AI output is schema-checked and every effect is clamped. Player text is treated as data.
- The cron secret is compared in constant time. The account deletion route requires typing DELETE.
- Secrets are not in the repo (`.env*` is ignored), and server-only files import `server-only`.
- TypeScript compiles with no errors. 66 engine tests pass.

### Still to do before inviting the public
1. ~~Run migration 006~~ — done 27 Nov 2026.
2. **Google sign-in (required before you push, or nobody can sign in):**
   - Google Cloud Console → APIs & Services → OAuth consent screen: app name "Runway", your support email, scopes `email`, `profile`, `openid`. Then **Publish app** so anyone can sign in, not just test users.
   - Credentials → Create credentials → OAuth client ID → Web application. Authorised JavaScript origins: `https://runwaygame.app`, `https://www.runwaygame.app` (and `http://localhost:3000` for testing). Authorised redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`.
   - Supabase → Auth → Providers → Google: turn it on and paste the client ID and secret.
   - Supabase → Auth → URL Configuration: Site URL `https://runwaygame.app`, and Redirect URLs `https://runwaygame.app/**` (plus `http://localhost:3000/**` while you develop).
3. **Turn off email sign-in** in Supabase → Auth → Providers → Email, so the old email-link route cannot be used directly.
4. **Supabase Pro ($25/month)** before real players: free projects pause after a week with no traffic, and have no daily backups and a 500 MB database.
5. ~~Rotate the service role key~~ — done 27 Nov 2026: separate secret keys for production (`prodnov27`, Vercel only) and local development (`localdev`); the old `default` key is deleted and the legacy JWT keys are disabled.
6. **Error monitoring:** add Sentry (free tier) or at least turn on Vercel log drains, so you hear about crashes before players do.
7. **Same region for app and database:** Vercel runs in `hnd1` (Tokyo). If Supabase is in Mumbai, switch Vercel to `bom1` in `vercel.json`; every request makes several database calls.
8. **Privacy policy:** it mentions India's DPDP Act only. Players in the UK need UK GDPR wording, and US players in California need CCPA wording. Have someone review it before you open other countries.
9. **Payments:** keep `PAYMENTS_ENABLED=false` until the Razorpay webhook is built and tested.

## Audit, 29 November 2026

### Fixed in this audit
- **Leaderboards exposed player ids.** With the public key, anyone could read `user_id` from `scores` and `season_scores`, and `user_id` and `game_id` from `company_ranks`. These are internal ids, not emails or passwords, but they let someone link one player's rows across tables. Migration `011_lock_columns.sql` grants read access to the display columns only.
- **Second lock on writes.** Row level security already blocked browser writes. Migration 011 also removes `insert`, `update` and `delete` rights from `anon` and `authenticated` on every table, now and in future. It also removes all read rights on the server-only tables (`games`, `game_actions`, `ad_tickets`, `rate_hits`, `ops_events`).
- **Automatic checks.**
  - `scripts/ci/db-check.sql` now fails CI if any public table has row level security off, if any table is writable with the public key, or if player ids are readable. It was tested by running it against the database before migration 011, where it caught the leak.
  - CI now runs `npm audit --omit=dev --audit-level=high`.
  - `.github/dependabot.yml` opens weekly pull requests for library updates.

### Checked and fine
- No secrets anywhere in git history (only the `sk-ant-...` placeholder in `.env.example`).
- Every name another player typed (leaderboards, raids, news ticker, AI answers) is HTML-escaped before display.
- The middleware matcher covers every API route, so the forwarded user-id header can't be forged.
- The ops error endpoint, the AI endpoint and the ad and payment routes are all rate limited and size-capped.
- `/admin/health` returns 404 for anyone not in `ADMIN_EMAILS`. It shows totals only, not players' data.

### Run by hand
- Migration 011: Supabase SQL editor, or the `migrate` GitHub workflow once its secrets are added.
- Still open from the list above: email sign-in off (3), Supabase Pro (4), privacy policy wording (8).
- Two-factor sign-in on GitHub, Vercel, Supabase, Google Cloud and the Anthropic console. Set a monthly spend limit on the Anthropic API key.

### Payments (built 29 Nov 2026, off until `PAYMENTS_ENABLED=true`)
- Prices live on the server (`lib/payments/packs.ts`). The browser only names a pack.
- The server creates the Razorpay order and records it. Gems are credited by `credit_purchase` (migration 013) exactly once, only if the amount matches the order. Triggers:
  - `/api/payments/verify`, after the Checkout signature (HMAC with the key secret) is checked;
  - the signed webhook, `/api/payments/webhook`, whichever arrives first.
- The webhook is the only route allowed without an `Origin` header. It is authenticated by its HMAC signature over the raw body.
- Refunds (`refund.processed`) take the pack's gems back, never below zero.
- Purchase records survive account deletion, unlinked from the account (8-year tax retention).
- Tests: `tests/payments.test.ts` (signatures, prices) and `db-check.sql` (exactly-once crediting, wrong amount, refunds, retention).

## Audit, 24 December 2026

### Fixed in this audit
- **A typed move could end its own quotes in the AI judge's prompt.** The prompt puts the founder's move between three quote marks. The old clean-up replaced three in a row with one, once, so five in a row came out as three: the end mark. Whatever followed read as the game's own instructions. `fenceMove` in `lib/ai/fence.ts` now leaves no two quote marks in a row (not even with invisible characters between them) and none at the ends, and keeps the move to one line.
- **A name could end the story's quotes.** The story a move answers sits between single quote marks, and stories carry names players typed: this company's, and a league friend's name and company when they are your rival ("…'s … cuts prices"). Quote marks inside the story now become apostrophes. An adviser question can no longer close its `<question>` tag either.
- **The AI could return effects no prompt offers.** The engine limits how far each effect moves, but it accepted two the judge is never offered (`opsPct`, `budgetPct`). One judged move returning `opsPct: -20` cut running costs by a fifth from then on. The answer's schema in `lib/ai/gm.ts` now keeps only the names the prompt lists. `tests/ai-fence.test.ts` fails if the list and the prompt drift apart.

### Checked and fine
- Every route under `app/api` either needs a signed-in player (rate limit per player) or is a public read or report (rate limit per address). The exceptions have their own lock and no rate limit: the two cron routes (secret), the payment webhook (signature) and the admin route (admin only). Both admin pages return 404 to anyone not in `ADMIN_EMAILS`.
- Player-typed and AI-written text is escaped on its way into the page (`esc` in `lib/client/game-ui.ts`); toasts and the coach line are set as text.
- No secret is read in a file the browser loads. Every table has row level security on, and the code reads and writes through the server only, as the migrations assume.
- `npm audit --omit=dev --audit-level=high` on `main`: 0 vulnerabilities.

### Still open
1. **Guests are treated as signed-in players.** The middleware hands routes the player's id and email but not whether they are a guest, so `/api/me` always answers `guest: false`. The start screen tells a guest "Signed in with Google" and offers "Sign out" (which loses a guest company), the in-game "save to Google" prompts never show, and the guest check in `/api/payments/order` never fires.
2. **A team vote sends co-founders' account ids to the browser** (`state.vote.by`, `.yes`, `.no`). The screen needs only the counts.
3. **The sign-in check is a network call on every request** (`auth.getUser()` in `middleware.ts`).
4. **The Content Security Policy allows inline scripts**, so it would not stop a script that got past the escaping.
5. **Most routes read the whole request body before checking it.** Only `/api/game/action`, `/api/india` and the payment webhook set their own size limit; the rest rely on the platform's.

## The Market's desk (`/desk`), 26 December 2026

The desk can change every player's game, so it has a door of its own. All of this is decided on the server, on every call (`lib/game/desk-door.ts`).

- **Its own sign-in.** A separate cookie (`rw-desk`, not readable by page scripts) and a separate list (`MARKET_EMAILS`). Being signed in to the game, or being in `ADMIN_EMAILS`, opens nothing here.
- **An email that never plays.** An account with any company, running or finished, is refused.
- **A second step.** Every session needs a code from an authenticator app, and again after 4 hours. Five codes in five minutes, then it waits.
- **A log nobody can change.** Each change writes a line in `market_log` before it happens. The table refuses updates, deletes and truncation, from the service role too.
- **Limits in code, not on the screen.** Size and length are capped, an event needs both winners and losers, at least 5 companies on the losing side, and one runs at a time.
- Once `MARKET_EMAILS` is set, `/admin/market` can stop news but no longer send it.

To set it up: make a Google account used only for this, put its email in `MARKET_EMAILS` in Vercel, check that app authenticator (TOTP) is on in Supabase under Authentication, Multi-Factor, then open `/desk` yourself straight away. Until the authenticator app is set up, that Google account alone is enough to set one up.
