'use client';
import { useEffect, useRef, useState } from 'react';
import { browserClient } from '@/lib/supabase/browser';
import { ADS_ENABLED } from '@/lib/ads-config';
import BrandMark from '../brand-mark';

type News = { id: number; city: string; sector: string; kind: string; text: string; created_at: string };

/** Live headlines from every player's company, pushed by Supabase Realtime. */
function subscribeNews(cb: (n: News) => void) {
  const sb = browserClient();
  const ch = sb
    .channel('news-feed')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'news' }, (p) => cb(p.new as News))
    .subscribe();
  return () => {
    sb.removeChannel(ch);
  };
}

/** The game screen. The game UI is a framework-free module mounted into this div. */
export default function Play() {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    import('@/lib/client/game-ui').then(({ mountGame }) => {
      if (!cancelled && ref.current)
        cleanup = mountGame(ref.current, {
          adsMode: ADS_ENABLED ? (process.env.NEXT_PUBLIC_ADS_MODE as 'off' | 'demo' | 'test' | 'live') || 'off' : 'off',
          adClient: process.env.NEXT_PUBLIC_ADSENSE_CLIENT,
          subscribeNews,
        });
      setReady(true);
    }).catch(() => {
      // the game chunk failed to download (flaky network, or a deploy mid-session): say so instead of loading forever
      if (!cancelled) setFailed(true);
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);
  // A light loading screen while the 3D game (three.js and the engine) downloads, so phones on slow
  // networks see the game starting instead of a blank page.
  return (
    <>
      {!ready && (
        <div className="boot" role="status" aria-live="polite">
          <b>
            <BrandMark />
            Runway
          </b>
          {failed ? (
            <>
              <span>Couldn't load the game. Check your connection and try again.</span>
              <button type="button" className="btn" onClick={() => location.reload()}>Reload</button>
            </>
          ) : (
            <>
              <div className="boot-bar"><i /></div>
              <span>Building your city…</span>
            </>
          )}
        </div>
      )}
      <div ref={ref} />
    </>
  );
}
