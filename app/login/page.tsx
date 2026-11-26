'use client';
import { useState } from 'react';
import Link from 'next/link';
import { browserClient } from '@/lib/supabase/browser';

export default function Login() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const redirectTo = `${typeof window !== 'undefined' ? window.location.origin : process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`;

  async function emailLink(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await browserClient().auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo } });
    setBusy(false);
    setMsg(error ? error.message : 'Check your inbox for a sign-in link.');
  }
  async function google() {
    await browserClient().auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
  }

  return (
    <main className="site">
      <div className="panel auth">
        <h1>Sign in to play</h1>
        <p className="muted">Your company is saved to your account, so you can continue on any device.</p>
        <button className="btn" onClick={google}>
          Continue with Google
        </button>
        <form onSubmit={emailLink} className="auth" style={{ margin: 0 }}>
          <label htmlFor="email">Or get a sign-in link by email</label>
          <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          <button className="btn alt" disabled={busy}>
            {busy ? 'Sending…' : 'Email me a link'}
          </button>
        </form>
        {msg && <p role="status">{msg}</p>}
        <p className="muted">
          By signing in you agree to the <Link href="/terms">terms</Link> and <Link href="/privacy">privacy policy</Link>.
        </p>
      </div>
    </main>
  );
}
