'use client';

import { useEffect, useRef, useState } from 'react';
import { syncPortrait } from '@/lib/client/character';

export default function FounderScene() {
  const [paused, setPaused] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (paused || !el || !window.ResizeObserver || !window.IntersectionObserver) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    const clear = () => syncPortrait(el, null, true);
    const update = () => {
      clear();
      if (visible && !document.hidden && !motion.matches) syncPortrait(el, 'waiting', false);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(el);
    motion.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', update);
      clear();
    };
  }, [paused]);
  return (
    <>
      <div ref={ref} className="founder-scene" aria-hidden="true" />
      <button type="button" className="scene-toggle" onClick={() => setPaused(!paused)}
        aria-label={paused ? 'Play scene animation' : 'Pause scene animation'}>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
          <path d={paused ? 'M4 2L16 9L4 16Z' : 'M4 3H7V15H4ZM11 3H14V15H11Z'} />
        </svg>
      </button>
    </>
  );
}
