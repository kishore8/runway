'use client';
import SiteHeader from '@/app/site-header';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { browserClient } from '@/lib/supabase/browser';

/** Account page: who you are signed in as, sign out, and delete your account. */
export default function Account() {
  const [email, setEmail] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    browserClient()
      .auth.getUser()
      .then(({ data }) => setEmail(data.user?.email || null));
  }, []);

  async function signOut() {
    await fetch('/auth/signout', { method: 'POST' });
    window.location.href = '/';
  }
  async function del() {
    setBusy(true);
    const r = await fetch('/api/account', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ confirm: typed }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) window.location.href = '/?deleted=1';
    else setMsg(j.error || 'Something went wrong. Try again.');
  }

  return (
    <>
      <SiteHeader />
      <main className="site">
      <div className="panel auth">
        <h1>Your account</h1>
        {email ? <p>Signed in as <b>{email}</b></p> : <p className="muted">Checking…</p>}
        <div className="row">
          <Link className="btn" href="/play">Back to the game</Link>
          <button className="btn alt" onClick={signOut}>Sign out</button>
        </div>
        <h2 style={{ marginTop: 24 }}>Delete account</h2>
        <p className="muted">
          This permanently deletes your account, your companies, gems, skins, missions, raids and season scores. It can&apos;t be undone.
        </p>
        <label htmlFor="confirm">Type DELETE to confirm</label>
        <input id="confirm" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
        <button className="btn alt" disabled={typed !== 'DELETE' || busy} onClick={del}>
          {busy ? 'Deleting…' : 'Delete my account'}
        </button>
        {msg && <p role="status">{msg}</p>}
      </div>
    </main>
      </>
  );
}
