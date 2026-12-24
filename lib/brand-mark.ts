/* ================================================================================================================
   THE RUNWAY MARK
   Two slanted bars: the threshold stripes painted at the start of a runway, and the sign on the company campus in
   the artwork. This is the one drawing of it. The app icon (app/icon.svg), the site header, the game's top bar, the
   start screen and the loading screens all use this path, so the logo is the same everywhere.

   To change the logo, change MARK_PATH here and paste the same path into app/icon.svg (a test checks they match).
   ================================================================================================================ */
export const MARK_VIEW = '0 0 64 64';
export const MARK_PATH = 'M4 52h14L38 12H24zM26 52h14L60 12H46z';
export const MARK_COLOR = '#ffb020';

/** The mark as an HTML string, for the screens the game draws as text. Size follows the text around it. */
export const markSVG = (cls = '') =>
  `<svg class="rw-mark${cls ? ' ' + cls : ''}" viewBox="${MARK_VIEW}" aria-hidden="true" focusable="false"><path d="${MARK_PATH}" fill="${MARK_COLOR}"/></svg>`;
