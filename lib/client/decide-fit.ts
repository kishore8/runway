/*
 * Every option on screen the moment a decision opens, and every option complete where it stands: nothing to open, nothing to
 * scroll to, one tap to choose.
 *
 * Desktop: the story on the left, the options on the right; if they are still too tall, the options go side by side.
 * Phone: an option is its name, one line for chance and price, and one each for what it gives and takes. When the screen is
 * short the story gives way ("Read it all" brings it back), never the options.
 *
 * The markup is `.decide > .dc-story + .dc-pick > .choices`; the styles are in app/decide.css. Nothing here knows the game.
 */
const small = () => innerWidth <= 760 || innerHeight <= 480;
/* the card whose story the player asked to read in full, kept over a redraw */
let whole = '';

/** After a draw or a resize: the roomiest layout that shows every option. */
export function fit(box: HTMLElement | null) {
  const d = box?.querySelector<HTMLElement>('.decide'), list = d?.querySelector<HTMLElement>('.dc-pick>.choices');
  if (!box || !d || !list) return;
  /* measured from the top of the card, so it does not matter where the player has scrolled to */
  const over = () => list.getBoundingClientRect().bottom + box.scrollTop - box.getBoundingClientRect().top > box.clientHeight - 2;
  d.classList.remove('cut', 'tiny', 'flat', 'dense', 'two');
  d.classList.toggle('rowed', small());
  const steps = !small() ? ['dense', ...(list.children.length > 2 ? ['two'] : [])] : whole === d.dataset.card ? ['flat'] : ['cut', 'tiny', 'flat'];
  for (const c of steps) if (over()) d.classList.add(c);
}
/** True when the click was on "Read it all". */
export function readAll(target: Element): boolean {
  const d = target.closest?.('.dc-more')?.closest<HTMLElement>('.decide');
  if (!d) return false;
  whole = d.dataset.card || '';
  fit(d.closest<HTMLElement>('#sheet,#below'));
  return true;
}
