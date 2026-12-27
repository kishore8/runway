/*
 * Server-side story content. Importing this file registers the story arcs (stories.ts), the
 * personal scenes (heart.ts) and the HQ events (events.ts, crises.ts) with the engine. The server (lib/game/store.ts) and the tests import
 * it; the browser doesn't, which keeps about 100 KB of story text out of the game download.
 * The browser never needs it: story scenes reach it already written, inside the game state.
 */
import { registerContent, registerEvents } from './core.ts';
import { H_MORE } from './events.ts';
import { CRISES } from './crises.ts';
import { H_EXTRA } from './events-more.ts';
import { storyArcs, storyEpilogue } from './stories.ts';
import { scaleArcs } from './scale-stories.ts';
import { lateArcs } from './late-stories.ts';
import { storyHeart, heartEpilogue } from './heart.ts';

registerContent((G: any) => ({
  arcs: [...storyArcs(G), ...storyHeart(G), ...scaleArcs(G), ...lateArcs(G)],
  epilogues: [(f: any, end: string) => storyEpilogue(f, end), (f: any) => heartEpilogue(f)],
}));

// the browser never draws an HQ event: it gets the one that happened inside the game state
registerEvents([...H_MORE, ...CRISES, ...H_EXTRA]);

export {};
