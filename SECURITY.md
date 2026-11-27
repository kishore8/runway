# Runway: security notes and launch checklist

## What the code does

**Sign-in**
- Players sign in with Google or an email link (Supabase Auth).
- `/play` and `/account` need a signed-in player. The middleware sends everyone else to `/login`.
- The callback after sign-in always goes to a fixed page (`/play`). It never follows a URL taken from the request, so nobody can use it to bounce players to another website.
- Expired or reused sign-in links come back to `/login` with a clear message.
- The login screen allows one email a minute. Supabase also limits emails per hour on its side.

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
   - Set **Site URL** to the production address, for example `https://runwaygame.in`.
   - Add `https://<your-domain>/**` to **Redirect URLs**.
   - Keep `http://localhost:3000/**` only if you still develop against this project. Better: use a separate dev project.
2. **Auth → Emails → SMTP:** connect your own email sender, such as Resend, Brevo or Amazon SES. Supabase's built-in sender only sends a few emails an hour and is meant for testing.
3. **Auth → Attack Protection:** turn on CAPTCHA with Cloudflare Turnstile, which is free. Then pass the token from the login page (ask Claude to wire it).
4. **Auth → Rate Limits:** keep email sign-ins at about 30 an hour per project to start.
5. **Auth → Providers → Google:** use your own Google OAuth client, with the production domain as an authorised origin and redirect.
6. **API keys:** your service role key was pasted into a Terminal window while setting up. Before launch, rotate it to be safe:
   - Supabase: Project Settings → API keys.
   - Update `.env.local` and the Vercel environment variables with the new key.
7. **Database → Extensions:** turn on `pg_cron`, then schedule the clean-up jobs shown in migrations 003 and 004.
8. **Database:** run `004_security.sql`. (Already done on the current project on 26 Nov 2026.)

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
- **Sign-in:** "Continue with Google" is back behind `NEXT_PUBLIC_GOOGLE_LOGIN=1`, and the email form can ask for a Cloudflare Turnstile check (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`) so nobody can spam sign-in emails through the form. The Content Security Policy allows Turnstile.

### Checked and fine
- Every `POST`/`DELETE` route checks the session, the request's origin, its shape (zod) and a per-player rate limit.
- Row level security is on for every table. Writes happen only on the server, and every database function is closed to the public roles.
- The server strips the seed before sending a game to the browser. Game logic runs on the server, and the browser only sends small actions.
- AI output is schema-checked and every effect is clamped. Player text is treated as data.
- The cron secret is compared in constant time. The account deletion route requires typing DELETE.
- Secrets are not in the repo (`.env*` is ignored), and server-only files import `server-only`.
- TypeScript compiles with no errors. 66 engine tests pass.

### Still to do before inviting the public
1. **Run migration 006** in the Supabase SQL editor.
2. **Custom email sender (required).** Supabase's built-in sender sends 2 emails an hour and only to your own team. Connect Resend (free for 3,000 emails a month, at most 100 a day; Pro is $20/month for 50,000): Auth → Emails → SMTP Settings. Then raise Auth → Rate Limits → emails per hour (start at 100).
3. **Google sign-in:** create an OAuth client in Google Cloud Console (Web application). Authorised JavaScript origin: your site. Authorised redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`. Paste the client ID and secret in Supabase → Auth → Providers → Google, then set `NEXT_PUBLIC_GOOGLE_LOGIN=1` in Vercel. Make sure Auth → URL Configuration lists `https://<your-site>/auth/callback` in Redirect URLs.
4. **Turnstile:** create a free widget in Cloudflare, put the site key in `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and the secret in Supabase → Auth → Attack Protection.
5. **Supabase Pro ($25/month)** before real players: free projects pause after a week with no traffic, and have no daily backups and a 500 MB database.
6. **Rotate the service role key** (it was pasted in Terminal during setup) and update Vercel.
7. **Error monitoring:** add Sentry (free tier) or at least turn on Vercel log drains, so you hear about crashes before players do.
8. **Same region for app and database:** Vercel runs in `hnd1` (Tokyo). If Supabase is in Mumbai, switch Vercel to `bom1` in `vercel.json`; every request makes several database calls.
9. **Privacy policy:** it mentions India's DPDP Act only. Players in the UK need UK GDPR wording, and US players in California need CCPA wording. Have someone review it before you open other countries.
10. **Payments:** keep `PAYMENTS_ENABLED=false` until the Razorpay webhook is built and tested.
