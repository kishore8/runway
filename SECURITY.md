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
