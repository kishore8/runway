'use client';
// A rewarded ad: watch a short ad, the next month comes 30 minutes sooner. Only when ads are switched on.
import { useEffect, useState } from 'react';
import type { Ctl } from './Game';
import { call } from './client';
import { ADS_ENABLED } from '@/lib/ads-config';
import { initAds, adsOn, rewarded, type AdsMode } from '@/lib/client/ads';

let inited = false;
export function AdButton({ ctl }: { ctl: Ctl }) {
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  useEffect(() => {
    if (!ADS_ENABLED || inited) return;
    inited = true;
    initAds(((process.env.NEXT_PUBLIC_ADS_MODE as AdsMode) || 'off'), process.env.NEXT_PUBLIC_ADSENSE_CLIENT);
  }, []);
  if (!ADS_ENABLED || !adsOn() || ctl.v.months.ok) return null;
  const go = async () => {
    setBusy(true); setMsg('');
    const t = await call('/api/v2/ads/ticket', { kind: 'skip' });
    if (t.error) { setBusy(false); setMsg(t.error); return; }
    const ok = await rewarded('skip');
    if (!ok) { setBusy(false); setMsg('The ad did not finish, so no reward this time.'); return; }
    const r = await call('/api/v2/ads/redeem', { ticket: t.ticket }, ctl.slot);
    setBusy(false);
    if (r.error) setMsg(r.error); else { setMsg('The next month is 30 minutes closer.'); ctl.refresh(); }
  };
  return (
    <div className="pair">
      <button disabled={busy} onClick={go}>{busy ? 'Playing the ad…' : 'Watch a short ad: 30 min sooner'}</button>
      {msg && <span className="fine" role="status">{msg}</span>}
    </div>
  );
}
