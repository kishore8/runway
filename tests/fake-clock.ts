// For tests/real-year.test.ts only. With FAKE_NOW set (an ISO date), the real clock reads as that moment: `new Date()`
// and `Date.now()` are moved, and a date built from a given time is left alone. Loaded before anything else, so code
// that reads the clock once as it loads sees the pretended date too.
const at = process.env.FAKE_NOW ? Date.parse(process.env.FAKE_NOW) : NaN;
if (!Number.isNaN(at)) {
  const Real = Date,
    shift = at - Real.now();
  class Fake extends Real {
    constructor(...a: any[]) {
      if (a.length) super(...(a as [any]));
      else super(Real.now() + shift);
    }
    static now() {
      return Real.now() + shift;
    }
  }
  (globalThis as any).Date = Fake;
}
