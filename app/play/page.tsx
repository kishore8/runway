'use client';
import { useEffect, useRef } from 'react';

/** The game screen. The game UI is a framework-free module mounted into this div. */
export default function Play() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    import('@/lib/client/game-ui').then(({ mountGame }) => {
      if (!cancelled && ref.current) cleanup = mountGame(ref.current);
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);
  return <div ref={ref} />;
}
