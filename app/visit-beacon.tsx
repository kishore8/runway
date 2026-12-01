'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/** Phone, tablet or desktop, from screen size and touch. No browser string is sent. */
function deviceType(): 'phone' | 'tablet' | 'desktop' {
  const w = Math.min(window.screen?.width || window.innerWidth, window.screen?.height || window.innerHeight);
  const touch = navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches;
  if (touch && w < 600) return 'phone';
  if (touch && w < 1100) return 'tablet';
  return 'desktop';
}

/**
 * Counts this browser session once for the funnel on /admin/health. The id is random and kept in
 * sessionStorage, so it ends when the tab closes and never links one visit to the next.
 */
export default function VisitBeacon() {
  const path = usePathname() || '/';
  // once per session on the site, and once more when the game opens (signed in by then, so the
  // funnel can tell which device new players use)
  const play = path.startsWith('/play');
  useEffect(() => {
    try {
      const key = play ? 'rw-visit-play' : 'rw-visit';
      if (sessionStorage.getItem(key)) return;
      const s = sessionStorage.getItem('rw-sid') || Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
      sessionStorage.setItem('rw-sid', s);
      sessionStorage.setItem(key, '1');
      void fetch('/api/ops/visit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ s: s.slice(0, 24), dev: deviceType(), w: Math.round(window.innerWidth), path: location.pathname.slice(0, 60) }),
        keepalive: true,
      }).catch(() => undefined);
    } catch {
      /* private mode or storage blocked: skip */
    }
  }, [play]);
  return null;
}
