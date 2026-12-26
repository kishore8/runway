import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/game/admin';
import { allShocks } from '@/lib/game/shocks';
import { listOf } from '@/lib/game/desk-door';
import { sendNews, stopNews } from '@/lib/game/send-news';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'not found' }, { status: 404 });
  try {
    return NextResponse.json({ shocks: await allShocks() });
  } catch {
    return NextResponse.json({ error: 'Could not read the market news. Have migrations 032 and 033 run?' }, { status: 503 });
  }
}

/** Send market news, or stop news that is running. Once the desk has its own emails, sending happens there and only there. */
export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'not found' }, { status: 404 });
  const b: any = await req.json().catch(() => null);
  if (b?.op !== 'stop' && listOf(process.env.MARKET_EMAILS).length) return NextResponse.json({ error: 'Sending has moved to the desk, at /desk, which has its own sign-in. You can still stop news from here.' }, { status: 403 });
  const r = b?.op === 'stop' ? await stopNews(b) : await sendNews(b, admin.id);
  return NextResponse.json(r.body, { status: r.status });
}
