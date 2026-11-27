'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { browserClient } from '@/lib/supabase/browser';

/*
 * Sign-in: Google (when NEXT_PUBLIC_GOOGLE_LOGIN=1 and the Google provider is set up in Supabase)
 * and a one-tap email link. When NEXT_PUBLIC_TURNSTILE_SITE_KEY is set, the email form asks for a
 * free Cloudflare Turnstile check first, and Supabase verifies the token (Auth → Attack Protection),
 * so nobody can use the form to spam sign-in emails.
 */
const GOOGLE = process.env.NEXT_PUBLIC_GOOGLE_LOGIN === '1';
const TURNSTILE = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';

declare global {
  interface Window {
    turnstile?: { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id?: string) => void };
  }
}

export default function Login() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const [token, setToken] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | undefined>(undefined);

  // explain why the player came back here (expired or broken sign-in link)
  useEffect(() => {
    const e = new URLSearchParams(window.location.search).get('e');
    if (e === 'expired') setMsg('That sign-in link has expired or was already used. Ask for a new one.');
    else if (e === 'link') setMsg('Sign-in did not finish. Please try again.');
  }, []);
  useEffect(() => {
    if (!wait) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);
  // load the Turnstile check only when it is configured
  useEffect(() => {
    if (!TURNSTILE || !box.current) return;
    const draw = () => {
      if (!window.turnstile || !box.current || widget.current) return;
      widget.current = window.turnstile.render(box.current, { sitekey: TURNSTILE, theme: 'dark', callback: (t: string) => setToken(t), 'expired-callback': () => setToken('') });
    };
    if (window.turnstile) return draw();
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true;
    s.onload = draw;
    document.head.appendChild(s);
  }, []);

  const redirectTo = `${typeof window !== 'undefined' ? window.location.origin : process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`;

  async function google() {
    setBusy(true);
    const { error } = await browserClient().auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
    if (error) {
      setBusy(false);
      setMsg(/not enabled|provider/i.test(error.message) ? 'Google sign-in is not switched on yet. Use the email link for now.' : 'Could not start Google sign-in. Try again, or use the email link.');
    }
  }

  async function emailLink(e: React.FormEvent) {
    e.preventDefault();
    if (TURNSTILE && !token) return setMsg('Please finish the quick check first.');
    setBusy(true);
    const { error } = await browserClient().auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo, ...(TURNSTILE ? { captchaToken: token } : {}) } });
    setBusy(false);
    if (TURNSTILE) {
      window.turnstile?.reset(widget.current);
      setToken('');
    }
    // one email a minute from this screen; Supabase also limits emails per hour on its side
    setWait(60);
    setMsg(
      error
        ? /rate|limit|seconds/i.test(error.message)
          ? 'Too many sign-in emails right now. Wait a minute and try again.'
          : /captcha/i.test(error.message)
            ? 'The quick check failed. Please try it again.'
            : 'Could not send the email. Check the address and try again.'
        : 'Check your inbox for a sign-in link. It works once and expires in an hour.',
    );
  }

  return (
    <main className="site">
      <div className="panel auth">
        <h1>Sign in to play</h1>
        <p className="muted">Your company is saved to your account, so you can continue on any device.</p>
        {GOOGLE && (
          <>
            <button className="btn" onClick={google} disabled={busy}>
              Continue with Google
            </button>
            <p className="muted" style={{ textAlign: 'center', margin: 0 }}>
              or get a sign-in link by email
            </p>
          </>
        )}
        <form onSubmit={emailLink} className="auth" style={{ margin: 0 }}>
          <label htmlFor="email">Your email</label>
          <input id="email" type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          {TURNSTILE && <div ref={box} />}
          <button className={GOOGLE ? 'btn alt' : 'btn'} disabled={busy || wait > 0}>
            {busy ? 'Sending…' : wait > 0 ? `Send again in ${wait}s` : 'Email me a link'}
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
