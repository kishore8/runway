import { NextResponse } from 'next/server';
import { z } from 'zod';
import { desk } from '@/lib/game/desk-auth';
import { newsIdeas } from '@/lib/ai/desk-news';
import { check, note, overview, send, sendTest, takeBack, trades } from '@/lib/game/market-desk';
import { sendNews, stopNews } from '@/lib/game/send-news';
import { limited, ipOf } from '@/lib/http/rate';

export const dynamic = 'force-dynamic';
// reading the news takes up to 50 seconds; everything else here is quick
export const maxDuration = 60;

const Draft = z.object({
  kind: z.enum(['twist', 'boss']), title: z.string().trim().max(70), body: z.string().trim().max(300),
  up: z.array(z.string().max(20)).max(40), down: z.array(z.string().max(20)).max(40),
  pct: z.number().int(), months: z.number().int(), warn: z.number().int(),
  turf: z.enum(['attack', 'price', 'service', 'product', 'name']).nullish(),
  aim: z.enum(['all', 'top']).optional(), loans: z.number().int().min(-3).max(3).optional(), source: z.string().max(410).nullish(),
}).strict();
const Body = z.discriminatedUnion('op', [
  z.object({ op: z.literal('signin') }),
  z.object({ op: z.literal('signout') }),
  z.object({ op: z.literal('setup') }),
  z.object({ op: z.literal('code'), factor: z.string().uuid(), code: z.string().regex(/^\d{6}$/) }),
  z.object({ op: z.literal('news-ideas') }),
  z.object({ op: z.literal('preview'), draft: Draft }),
  z.object({ op: z.literal('send'), draft: Draft }),
  z.object({ op: z.literal('test'), draft: Draft }),
  z.object({ op: z.literal('back'), id: z.string().uuid() }),
  z.object({ op: z.literal('news'), body: z.unknown() }),
]);
const no = (error: string, status: number) => NextResponse.json({ error }, { status });
const NO_STORE = { headers: { 'cache-control': 'no-store' } };

export async function GET() {
  const d = await desk();
  if (d.step !== 'open') return NextResponse.json({ step: d.step, why: d.why, factor: d.factor }, NO_STORE);
  try {
    return NextResponse.json({ step: 'open', email: d.user!.email, ...(await overview()) }, NO_STORE);
  } catch (e: any) {
    return no(e.message, 503);
  }
}

export async function POST(req: Request) {
  if (await limited('desk:' + ipOf(req), 60, 60_000)) return no('Too many tries. Wait a minute.', 429);
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return no('Check the form.', 400);
  const b = p.data, d = await desk();
  if (d.step === 'closed') return no('not found', 404);
  if (b.op === 'signout') {
    await d.sb.auth.signOut({ scope: 'local' });
    return NextResponse.json({ ok: true });
  }
  if (b.op === 'signin') {
    const origin = process.env.NEXT_PUBLIC_SITE_URL && process.env.VERCEL_ENV === 'production' ? new URL(process.env.NEXT_PUBLIC_SITE_URL).origin : new URL(req.url).origin;
    const { data, error } = await d.sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${origin}/desk/callback`, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } } });
    return error || !data.url ? no('Google sign-in did not start. Try again.', 503) : NextResponse.json({ url: data.url });
  }
  if (b.op === 'setup') {
    /* only for an account with no app yet: a second one can never be added from here */
    if (d.step !== 'setup') return no('Not now.', 403);
    const { data: old } = await d.sb.auth.mfa.listFactors();
    for (const f of old?.all || []) if (f.status === 'unverified') await d.sb.auth.mfa.unenroll({ factorId: f.id });
    const { data, error } = await d.sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Runway desk' });
    return error ? no('Could not start. Is the authenticator app switched on in Supabase, under Authentication, Multi-Factor?', 503) : NextResponse.json({ factor: data.id, qr: data.totp.qr_code, secret: data.totp.secret }, NO_STORE);
  }
  if (b.op === 'code') {
    if (d.step !== 'setup' && d.step !== 'code') return no('Not now.', 403);
    if (await limited('desk-code:' + d.user!.id, 5, 5 * 60_000)) return no('Too many codes. Wait five minutes.', 429);
    const { error } = await d.sb.auth.mfa.challengeAndVerify({ factorId: b.factor, code: b.code });
    if (error) return no('That code did not work. Try the next one the app shows.', 403);
    await note(d.user!.email, d.step === 'setup' ? 'second step set up' : 'opened').catch(() => {});
    return NextResponse.json({ ok: true });
  }

  /* everything below reads or changes the game: nothing gets past this line without the list, the clean account and a fresh code */
  if (d.step !== 'open') return no('Sign in to the desk again.', 403);
  try {
    if (b.op === 'news-ideas') {
      if (await limited('desk-news', 12, 3600_000)) return no('That is a lot of news for one hour. Try again later.', 429);
      const today = new Intl.DateTimeFormat('en-IN', { dateStyle: 'long', timeZone: 'Asia/Kolkata' }).format(new Date());
      return NextResponse.json({ ideas: await newsIdeas(today, trades()) });
    }
    if (b.op === 'preview') return NextResponse.json(await check({ ...b.draft, turf: b.draft.turf || null }));
    if (b.op === 'send') {
      const r = await send({ ...b.draft, turf: b.draft.turf || null }, d.user!);
      return 'wrong' in r ? no(r.wrong!.join(' '), 400) : NextResponse.json({ ok: true, ...(await overview()) });
    }
    if (b.op === 'test') {
      const r = await sendTest({ ...b.draft, turf: b.draft.turf || null }, d.user!);
      return 'wrong' in r ? no(r.wrong!.join(' '), 400) : NextResponse.json({ ok: true, to: r.to, ...(await overview()) });
    }
    if (b.op === 'back') {
      await takeBack(b.id, d.user!);
      return NextResponse.json({ ok: true, ...(await overview()) });
    }
    /* a scenario of the owner's own: the older tool, behind this lock */
    const x: any = b.body, stop = x?.op === 'stop';
    await note(d.user!.email, stop ? 'scenario stopped' : 'scenario sent', stop ? { id: String(x.id) } : { title: String(x?.title || '').slice(0, 80) });
    const r = stop ? await stopNews(x) : await sendNews(x, d.user!.id);
    return NextResponse.json(r.body, { status: r.status });
  } catch (e: any) {
    return no(e.message || 'That did not work. Try again.', 503);
  }
}
