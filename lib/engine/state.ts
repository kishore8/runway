import type { GameState } from './game-state.ts';
/*
 * The engine's shared state.
 *
 * The rules in core.ts work on one company at a time: every exported function first binds the company it was given
 * (`S`), the thing waiting for an answer (`M`) and a few flags, then runs. These used to be `let`s inside core.ts,
 * which meant no part of the engine could live in another file. They live here so that it can: any engine module
 * imports the names it reads, and they are always current (an imported `let` is a live view, not a copy).
 *
 * Only this file can assign them. To change one from another module, call its setter. Reading needs nothing special.
 */

/** What happened during this call, for the browser to show: toasts, sounds, redraw requests. */
export let EV: any = [];
/** True while predicting (the browser moving time forward): nothing is emitted and no dice are rolled. */
export let QUIET = false;
/** Which dice stream the running system draws from; empty is the shared stream. */
export let STREAM = '';
/** The country pack in force (money, taxes, filings); null is India. */
export let PK: any = null;
/** The country code in force. */
export let CTRY = 'in';
/** The corporate tax rate in force. */
export let TAXR = 0.25168;
/** The company being worked on: the whole save, as plain JSON. */
/* the typed parts of the game are checked wherever they are read or written (game-state.ts) */
export let S: GameState;
/** The one thing waiting for an answer (saved as `pending`): an event, a term sheet, a quiz. `M.k` is its kind. */
export let M: any = null;
/** Balance dial: how hard growth slows as the company gets bigger. */
export let SCALE_DRAG = 1.6;
/** The real time of the current call, for real-time decisions. */
export let NOWRT = 0;
/** The reason attached to the money movement being recorded. */
export let WHY = '';
export let TRAP: any = null;
/* the choice's own words, without the story's title */
export let TRQ = '';
export let TRME: any = null;
export let TRSC: any = null;
export let TRALT: any = null;
/** Balance dial: the monthly chance, in percent, of an outside shock. */
export let SHOCK_P = 16;
/** How many years a fund waits for its money before the board pushes for a sale. */
export let INV_YEARS = 6;
/** A switch for balance runs and tests: off, caution and lost bets cost nothing extra. */
export let NERVE_ON = true;
/** The founder's energy and the team's morale as two numbers (energy.ts), on since 2 January 2027. Off: one number for both, as before. */
export let ENERGY_ON = true;
export const setENERGY_ON = (v: boolean) => (ENERGY_ON = v);
/** The option being carried out, in words: whose morale it moves. */
export let DEED: [string, string] | null = null;
export const setDEED = (v: typeof DEED) => (DEED = v);
/** True only while the endMonth action lets a held month close. */
export let HOLD_GO = false;
/** Story arcs registered by the server (content.ts). */
export let STORY: any = [];
/** Their epilogue lines. */
export let STORY_EPI: any = [];
/** The real time of the action being applied. */
export let ACT_NOW = 0;

export const setEV = (v: typeof EV) => (EV = v);
export const setQUIET = (v: typeof QUIET) => (QUIET = v);
export const setSTREAM = (v: typeof STREAM) => (STREAM = v);
export const setPK = (v: typeof PK) => (PK = v);
export const setCTRY = (v: typeof CTRY) => (CTRY = v);
export const setTAXR = (v: typeof TAXR) => (TAXR = v);
export const setS = (v: typeof S) => (S = v);
export const setM = (v: typeof M) => (M = v);
export const setSCALE_DRAG = (v: typeof SCALE_DRAG) => (SCALE_DRAG = v);
export const setNOWRT = (v: typeof NOWRT) => (NOWRT = v);
export const setWHY = (v: typeof WHY) => (WHY = v);
export const setTRAP = (v: typeof TRAP) => (TRAP = v);
export const setTRQ = (v: typeof TRQ) => (TRQ = v);
export const setTRME = (v: typeof TRME) => (TRME = v);
export const setTRSC = (v: typeof TRSC) => (TRSC = v);
export const setTRALT = (v: typeof TRALT) => (TRALT = v);
export const setSHOCK_P = (v: typeof SHOCK_P) => (SHOCK_P = v);
export const setINV_YEARS = (v: typeof INV_YEARS) => (INV_YEARS = v);
export const setNERVE_ON = (v: typeof NERVE_ON) => (NERVE_ON = v);
export const setHOLD_GO = (v: typeof HOLD_GO) => (HOLD_GO = v);
export const setSTORY = (v: typeof STORY) => (STORY = v);
export const setSTORY_EPI = (v: typeof STORY_EPI) => (STORY_EPI = v);
export const setACT_NOW = (v: typeof ACT_NOW) => (ACT_NOW = v);
/** The options of the card being answered, kept while the choice is applied (the pop-up is already closed by then). */
export let CARDC: any[] | null = null;
export const setCARDC = (v: any[] | null) => {
  CARDC = v;
};
