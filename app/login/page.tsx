'use client';
import { NightScene, Logo } from '../night-scene';
import '../home-experience.css';
import '../night-menu.css';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { browserClient } from '@/lib/supabase/browser';
import { afterLogin, loginCookie } from '@/lib/after-login';
import BrandMark from '../brand-mark';

/*
 * Sign-in is Google only (Supabase Auth → Providers → Google). No emails are sent, so there is no
 * email limit to hit and no sign-in form for bots to abuse.
 */
export default function Login() {
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [adult, setAdult] = useState(false);

  // explain why the player came back here (cancelled or failed sign-in)
  useEffect(() => {
    const e = new URLSearchParams(window.location.search).get('e');
    if (e === 'expired') setMsg('That sign-in took too long or was already used. Please try again.');
    else if (e === 'link') setMsg('Sign-in did not finish. Please try again.');
  }, []);

  // Guest play (Supabase anonymous sign-in): try the game first, save it to Google later.
  async function guest() {
    if (!adult) {
      setMsg('Please confirm you are 18 or older and agree to the terms.');
      return;
    }
    setBusy(true);
    setMsg('');
    const { error } = await browserClient().auth.signInAnonymously();
    if (error) {
      setBusy(false);
      setMsg(/disabled|not enabled|anonymous/i.test(error.message) ? 'Guest play is not switched on yet. Please continue with Google.' : 'Could not start a guest game. Please try again.');
      return;
    }
    window.location.href = afterLogin(window.location.search, document.cookie);
  }

  async function google() {
    if (!adult) {
      setMsg('Please confirm you are 18 or older and agree to the terms.');
      return;
    }
    setBusy(true);
    setMsg('');
    // remember where to return in a short cookie, so the allowed redirect address stays the same
    document.cookie = loginCookie(afterLogin(window.location.search, document.cookie));
    const redirectTo = `${window.location.origin}/auth/callback`;
    const { error } = await browserClient().auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
    if (error) {
      setBusy(false);
      setMsg(/not enabled|provider/i.test(error.message) ? 'Google sign-in is not switched on yet. Please try again later.' : 'Could not start Google sign-in. Please try again.');
    }
  }

  return (
    <main className="night-menu" aria-labelledby="night-title">
      <NightScene scene="garage" />
      <section className="night-panel st">
        <div className="night-logo" role="img" aria-label="Runway"><Logo /></div>
        <p className="night-place"><BrandMark /> Founder simulator</p>
        <h1 id="night-title">Enter the game</h1>
        <p>Sign in to play across devices.</p>
        <label className="st-ok">
          <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} />
          <span>
            I am 18 or older and I agree to the <Link href="/terms">terms</Link> and <Link href="/privacy">privacy policy</Link>.
          </span>
        </label>
        <button className="st-btn st-primary" onClick={google} disabled={busy || !adult} aria-disabled={busy || !adult}>
          <span className="st-g"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48">
            <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17z" />
            <path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z" />
            <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
          </svg></span>
          {busy ? 'Opening Google…' : 'Continue with Google'}
        </button>
        <button className="st-btn st-quiet" onClick={guest} disabled={busy || !adult} aria-disabled={busy || !adult}>
          Play as a guest
        </button>
        <small>Guest saves expire after 30 days of inactivity.</small>
        {msg && <p role="alert" className="st-error">{msg}</p>}
      </section>
      <nav aria-label="Runway"><Link href="/">Home</Link><Link href="/about">About</Link><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link></nav>
    </main>
  );
}
