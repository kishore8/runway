'use client';
// Shown when a page throws while rendering, instead of a blank screen or the framework's default page.
import BrandMark from './brand-mark';
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="boot" role="alert">
      <b>
        <BrandMark />
        Runway
      </b>
      <span>Something went wrong on this page. Your game is saved.</span>
      <div style={{ display: 'flex', gap: 10 }}>
        <button type="button" className="btn" onClick={() => reset()}>Try again</button>
        <button type="button" className="btn alt" onClick={() => location.assign('/')}>Home</button>
      </div>
    </div>
  );
}
