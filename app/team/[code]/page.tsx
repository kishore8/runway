'use client';
import SiteHeader from '@/app/site-header';
import SiteFooter from '@/app/site-footer';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

/*
 * Invite link to co-found a company: runwaygame.app/team/ABC234.
 * Saves the code on this device and opens the game; after sign-in the game asks which role to take.
 */
export default function TeamInvite() {
  const params = useParams<{ code: string }>();
  const code = String(params?.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const valid = /^[A-HJ-NP-Z2-9]{6}$/.test(code);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!valid) return;
    try {
      localStorage.setItem('runway_team', code);
    } catch {
      /* private browsing: the player can still type the code in the game */
    }
    setSaved(true);
    const t = setTimeout(() => location.assign('/play'), 1200);
    return () => clearTimeout(t);
  }, [code, valid]);

  return (
    <>
      <SiteHeader />
      <main className="site">
        <div className="panel auth">
          {valid ? (
            <>
              <h1>You&apos;re invited to co-found a company</h1>
              <p className="muted">
                Code <b>{code}</b>. Pick your role (CTO or COO) and run the company together with your friend. {saved ? 'Opening the game…' : ''}
              </p>
              <Link className="btn" href="/play">
                Open the game
              </Link>
            </>
          ) : (
            <>
              <h1>That invite link doesn&apos;t work</h1>
              <p className="muted">Company codes are 6 letters and numbers. Ask your friend to send the link again, or type the code in the game under Compete.</p>
              <Link className="btn" href="/play">
                Open the game
              </Link>
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
