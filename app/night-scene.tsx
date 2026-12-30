'use client';

import { useEffect, useRef, useState } from 'react';

export function NightScene({ scene }: { scene: 'late' | 'garage' | 'team' | 'growth' | 'hq' }) {
  const sound = useRef<AudioContext | null>(null);
  const [playing, setPlaying] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    const stop = () => {
      const current = sound.current;
      sound.current = null;
      if (current) void current.close().catch(() => {});
      setPlaying(false);
    };
    const hide = () => { if (document.hidden) stop(); };
    document.addEventListener('visibilitychange', hide);
    return () => { document.removeEventListener('visibilitychange', hide); stop(); };
  }, []);

  async function toggle() {
    try {
      if (sound.current) {
        const current = sound.current;
        sound.current = null;
        setPlaying(false);
        await current.close();
        return;
      }
      const ctx = new AudioContext();
      sound.current = ctx;
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
      const channel = buffer.getChannelData(0);
      for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1;
      const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), volume = ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      filter.frequency.value = 950;
      volume.gain.value = 0.065;
      source.connect(filter).connect(volume).connect(ctx.destination);
      source.start();
      await ctx.resume();
      if (sound.current === ctx) setPlaying(true);
    } catch {
      setUnavailable(true);
      void sound.current?.close().catch(() => {});
      sound.current = null;
    }
  }
  return <>
    <div className="night-art" aria-hidden="true" style={{ backgroundImage: 'url(/runway/night-' + scene + '.webp)' }} />
    {!unavailable && <button type="button" className="night-audio" aria-pressed={playing} aria-label="Rain sound" onClick={() => void toggle()}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 9h4l5-4v14l-5-4H3z" /><path d={playing ? 'M16 9q3 3 0 6M19 6q6 6 0 12' : 'M16 10l5 5m0-5-5 5'} />
      </svg>
    </button>}
  </>;
}

export const Logo = () => (
  <svg viewBox="0 0 425 96" aria-hidden="true" fill="currentColor">
    <g transform="translate(18 3) skewX(-10)" fillRule="evenodd">
      <path d="M0 90V0H43Q58 0 58 16V41Q58 52 47 55L61 90H38L26 58H22V90ZM22 18V41H33Q37 41 37 37V22Q37 18 33 18Z" />
      <path d="M66 0H88V68Q88 73 93 73H98Q103 73 103 68V0H125V71Q125 90 107 90H84Q66 90 66 71Z" />
      <path d="M134 90V0H155L176 48V0H196V90H175L154 42V90Z" />
      <path d="M202 0H224L230 56L240 0H258L268 56L274 0H296L281 90H258L249 46L240 90H217Z" />
      <path d="M288 90L308 0H337L357 90H334L332 75H312L310 90ZM315 57H329L322 19Z" />
      <path d="M343 0H367L378 34L389 0H412L389 56V90H367V56Z" />
    </g>
  </svg>
);
