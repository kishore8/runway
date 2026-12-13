/*
 * Ads for the browser game.
 *
 * Uses Google's H5 Games Ads (the Ad Placement API: adBreak / adConfig), which supports
 * rewarded ads and interstitials for web games. It needs an AdSense account approved for H5 games.
 *
 * Modes (NEXT_PUBLIC_ADS_MODE):
 *   off   no ads, reward buttons hidden
 *   demo  a fake 10-second "ad" overlay, for development and the first soft launch
 *   test  real Google ad tags in test mode (data-adbreak-test="on"), no real ads or money
 *   live  real ads
 *
 * Rewards are never trusted from the browser alone: the server issues a ticket before the ad,
 * and only redeems it after a minimum watch time, once, within a daily cap.
 */
export type AdsMode = 'off' | 'demo' | 'test' | 'live';

/* Google's H5 Games Ads globals (set up in initAds) */
declare global {
  interface Window { adsbygoogle: any[]; adBreak: (o: any) => void; adConfig: (o: any) => void }
}

let MODE: AdsMode = 'off';
let ready = false;

export function initAds(mode: AdsMode, client?: string) {
  MODE = mode || 'off';
  if ((MODE === 'test' || MODE === 'live') && !client) MODE = 'off';
  if (MODE !== 'test' && MODE !== 'live') return;
  if (document.getElementById('adsbygoogle-js')) return;
  const s = document.createElement('script');
  s.id = 'adsbygoogle-js';
  s.async = true;
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client as string)}`;
  s.crossOrigin = 'anonymous';
  s.setAttribute('data-ad-client', client as string);
  if (MODE === 'test') s.setAttribute('data-adbreak-test', 'on');
  s.setAttribute('data-ad-frequency-hint', '120s');
  document.head.appendChild(s);
  window.adsbygoogle = window.adsbygoogle || [];
  window.adBreak = window.adConfig = function (o: any) {
    window.adsbygoogle.push(o);
  };
  window.adConfig({ preloadAdBreaks: 'on', sound: 'on', onReady: () => (ready = true) });
}

export const adsOn = () => MODE !== 'off';

function demoAd(): Promise<boolean> {
  return new Promise((res) => {
    const d = document.createElement('div');
    d.className = 'adov';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', 'Sponsored message');
    let n = 10;
    d.innerHTML = `<div class="adbox"><span class="muted">Sponsored · demo ad</span><h2>Your ad here</h2><p>In production this is a rewarded video from Google H5 Games Ads.</p><p class="lil" id="adn">${n}s</p><button class="btn alt" id="adskip">Skip (no reward)</button></div>`;
    document.body.appendChild(d);
    const done = (ok: boolean) => {
      clearInterval(iv);
      d.remove();
      res(ok);
    };
    const iv = setInterval(() => {
      n--;
      const el = d.querySelector('#adn');
      if (el) el.textContent = n > 0 ? n + 's' : 'Reward unlocked';
      if (n <= 0) setTimeout(() => done(true), 600);
    }, 1000);
    d.querySelector('#adskip')!.addEventListener('click', () => done(false));
  });
}

/** Shows a rewarded ad. Resolves true only if the player watched it to the end. */
export function rewarded(name: string): Promise<boolean> {
  if (MODE === 'off') return Promise.resolve(false);
  if (MODE === 'demo') return demoAd();
  return new Promise((res) => {
    let viewed = false;
    window.adBreak({
      type: 'reward',
      name,
      beforeAd: () => {},
      afterAd: () => {},
      beforeReward: (showAdFn: any) => showAdFn(),
      adViewed: () => (viewed = true),
      adDismissed: () => (viewed = false),
      adBreakDone: () => res(viewed),
    });
  });
}

/** An interstitial at a natural break. Google decides frequency; the game never waits on it. */
export function interstitial(name: string) {
  if (MODE !== 'test' && MODE !== 'live') return;
  try {
    window.adBreak({ type: 'next', name });
  } catch (e) {
    /* ignore */
  }
}
