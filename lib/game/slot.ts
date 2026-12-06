// Which of the player's companies a request is about: their own ('main'), their season-run company
// ('season') or a company they run with friends ('team'). Sent by the client as the x-runway-slot header.
export type Slot = 'main' | 'season' | 'team';
export const SLOTS: Slot[] = ['main', 'season', 'team'];
export function slotOf(req: Request): Slot {
  const v = (req.headers.get('x-runway-slot') || new URL(req.url).searchParams.get('slot') || '').toLowerCase();
  return v === 'season' || v === 'team' ? v : 'main';
}
