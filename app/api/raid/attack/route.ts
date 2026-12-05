import { NextResponse } from 'next/server';

/* Raids between players were removed from the game. */
export const dynamic = 'force-dynamic';
export async function POST() {
  return NextResponse.json({ error: 'raids are gone' }, { status: 404 });
}
