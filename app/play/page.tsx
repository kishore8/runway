'use client';
import { useEffect, useRef } from 'react';
import { browserClient } from '@/lib/supabase/browser';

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
  useEffect(() => {
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    import('@/lib/client/game-ui').then(({ mountGame }) => {
      if (!cancelled && ref.current)
        cleanup = mountGame(ref.current, {
          adsMode: (process.env.NEXT_PUBLIC_ADS_MODE as 'off' | 'demo' | 'test' | 'live') || 'off',
          adClient: process.env.NEXT_PUBLIC_ADSENSE_CLIENT,
          subscribeNews,
        });
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);
  return <div ref={ref} />;
}
