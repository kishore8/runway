import { MARK_COLOR, MARK_PATH, MARK_VIEW } from '@/lib/brand-mark';

/* The Runway mark (two slanted bars) for pages written in React. The drawing itself lives in lib/brand-mark.ts. */
export default function BrandMark({ className = '' }: { className?: string }) {
  return (
    <svg
      className={`rw-mark${className ? ' ' + className : ''}`}
      viewBox={MARK_VIEW}
      aria-hidden="true"
      focusable="false"
    >
      <path d={MARK_PATH} fill={MARK_COLOR} />
    </svg>
  );
}
