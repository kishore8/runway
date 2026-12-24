/* ---------- copying a company before changing it ---------- */
/*
 * Every action, every refresh and every one-second guess in the browser starts by copying the whole company, so the
 * copy it was given is never changed. That copy used to be made by writing the state out as JSON text and reading it
 * back: about 190 KB of text for a listed company in year ten, built and parsed on every tap. It was half of all the
 * time the engine spent on a ten-year game.
 *
 * cloneState walks the object instead. The result is the same, value for value, as JSON.parse(JSON.stringify(x)):
 *   - a number that is not finite (NaN, Infinity) becomes null, and -0 becomes 0
 *   - undefined, functions and symbols are dropped from objects and become null inside arrays
 *   - holes in arrays become null
 *   - anything that is not a plain object or an array (a Date, a Map, a class instance) goes through JSON itself
 * tests/clone.test.ts holds it to that on awkward values and on whole companies.
 */
const viaJson = (v: any) => JSON.parse(JSON.stringify(v));
const PLAIN = Object.prototype;

function copy(v: any): any {
  if (v === null) return null;
  const t = typeof v;
  if (t === 'string' || t === 'boolean') return v;
  if (t === 'number') return v === v && v !== Infinity && v !== -Infinity ? v + 0 : null;
  if (t !== 'object') return undefined; // undefined, a function, a symbol: the caller drops it or writes null
  if (Array.isArray(v)) {
    const out: any[] = [];
    for (let i = 0; i < v.length; i++) {
      const c = copy(v[i]);
      out.push(c === undefined ? null : c);
    }
    return out;
  }
  const proto = Object.getPrototypeOf(v);
  if ((proto !== PLAIN && proto !== null) || typeof v.toJSON === 'function') {
    // JSON decides what these turn into; a value it leaves out altogether comes back as undefined
    const text = JSON.stringify(v);
    return text === undefined ? undefined : JSON.parse(text);
  }
  const out: any = {};
  const keys = Object.keys(v);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const c = copy(v[k]);
    if (c === undefined) continue;
    // a key named __proto__ must stay an ordinary key, as it does when JSON is read
    if (k === '__proto__') Object.defineProperty(out, k, { value: c, writable: true, enumerable: true, configurable: true });
    else out[k] = c;
  }
  return out;
}

/** A deep copy of a saved company: the same result as JSON.parse(JSON.stringify(state)), without the text in between. */
export function cloneState<T>(state: T): T {
  // only objects take the fast path; anything else behaves exactly as before, errors included
  if (state === null || typeof state !== 'object') return viaJson(state);
  const out = copy(state);
  return out === undefined ? viaJson(state) : out;
}
