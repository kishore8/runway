// The city shows what the company needs: every "Right now" need has a place on the campus,
// on the building that does that job when there is one, otherwise on the HQ.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { work } from '../lib/engine/campus.ts';
import { play } from './sim.ts';

/** Company states along one bot game where the campus has needs. */
function campusStates() {
  const out: any[] = [];
  play(4242, 'diligent', 'skincare', 'Bengaluru', 2026, 'in', undefined, { maxMi: 34, onStep: (s: any) => {
    if (s.phase !== 'hq' || s.pending || out.length >= 40) return;
    E.bindView(s);
    if ((E.needs() || []).length) out.push(JSON.parse(JSON.stringify(s)));
  } } as any);
  return out;
}

test('every pressing need has a building to stand on, and it is the right one', () => {
  const states = campusStates();
  assert.ok(states.length > 5, 'the bot game has months with needs');
  let onOwn = 0, onHq = 0;
  for (const s of states) {
    E.bindView(s);
    const needs: any[] = E.needs().slice(0, 2), spots = E.needSpots();
    assert.equal(spots.length, needs.length, 'one spot per need, the two most pressing only');
    spots.forEach((sp, n) => {
      assert.equal(sp.t, needs[n].t); assert.equal(sp.why, needs[n].why);
      const b = s.b.find((x: any) => x.i === sp.i);
      assert.ok(b && b.lvl > 0, 'the spot is a finished building on the campus');
      if (sp.k === 'b' && sp.here) {
        assert.equal(b.t, sp.t, 'a building need sits on that kind of building when the company has one');
        assert.ok(sp.here, 'and says so, so the sheet can point at its own upgrade');
        assert.ok(s.b.filter((x: any) => x.t === sp.t && x.lvl > 0 && x.lvl < E.maxL(x.t,E.cityOf(x.i))).every((x: any) => x.lvl >= b.lvl), 'the least developed one');
        onOwn++;
      } else if (b.t === 'hq') { assert.equal(sp.here, false); onHq++; }
    });
  }
  assert.ok(onOwn + onHq > 0);
});

test('outside the campus there is nothing to show', () => {
  const { state } = E.newGame({ name: 'A', co: 'B', city: 'Pune', sector: 'saas', year: 2026, seed: 11, now: 1_800_000_000_000 });
  E.bindView(state);
  assert.deepEqual(E.needSpots(), []);
});

test('health campus clears paid upgrades through queue, work, reload and completion',()=>{
 const now=1_800_000_000_000
 const s:any=E.newGame({name:'A',co:'Clinic',city:'Bengaluru',sector:'health',year:2026,seed:13,now,demo:true}).state
 s.pending=null
 s.users=100000
 s.cash=1e9
 s.builders=1
 E.bindView(s)
 const t=E.needs().find(x=>x.k==='b'&&x.why.includes('capacity'))!.t
 s.b=s.b.filter((b:any)=>b.t==='hq')
 const i=s.b[0].i===1?2:1
 s.b.push({i,t,lvl:1,up:0})
 function spot(state:any){
   E.bindView(state)
   return E.needSpots().find(x=>x.t===t)
 }
 assert.equal(spot(s)?.i,i)
 for(const queued of [false,true]){
   const copy=JSON.parse(JSON.stringify(s))
   if(queued)copy.b[0].up=copy.clock+10
   const result=E.act(copy,{type:'upgrade',i,on:true},now)
   assert.ok(!result.error,result.error)
   const saved=JSON.parse(JSON.stringify(result.state))
   const b=saved.b.find((x:any)=>x.i===i)
   assert.ok(queued?b.queued:b.up)
   assert.equal(spot(saved),undefined)
   work(saved,10000,()=>{})
   assert.equal(b.lvl,2)
   E.bindView(saved)
   saved.users=E.cap()+100
   assert.equal(spot(saved),undefined)
   saved.clock+=120
   assert.ok(spot(saved),JSON.stringify([saved.users,E.cap(),saved.clock,b,E.needs()]))
   b.lvl=7
   saved.users=1e8
   assert.equal(spot(saved)?.here,false,'never point to a capped upgrade')
   saved.users=1
   assert.equal(spot(saved),undefined)
 }
})

/* "Build: X" on a need opens the build menu on the plot this picks, so it must be a plot that building can go on. */
test('a needed building is sent to a free plot where it may be built, the city on screen first', async () => {
  const { site } = await import('../lib/engine/need-site.ts');
  const free: any = { Pune: 7, Surat: 904, Kochi: -1 };
  assert.deepEqual(site(['Pune', 'Surat'], () => true, (c) => free[c]), { i: 7, c: 'Pune' });
  assert.deepEqual(site(['Surat', 'Pune'], () => true, (c) => free[c]), { i: 904, c: 'Surat' });
  assert.deepEqual(site(['Pune', 'Surat'], (c) => c === 'Surat', (c) => free[c]), { i: 904, c: 'Surat' }, 'skips a city that is at its limit');
  assert.deepEqual(site(['Kochi'], () => true, (c) => free[c]), { i: -1, c: 'Kochi', stuck: 'land' });
  assert.deepEqual(site(['Kochi', 'Pune'], () => false, (c) => free[c]), { i: -1, c: 'Kochi', stuck: 'limit' });

  let built = 0, stuck = 0;
  for (const s of campusStates()) {
    E.bindView(s);
    for (const sp of E.needSpots().filter((x) => x.k === 'b' && !x.here)) {
      const at: any = E.buildSite(sp.t, s.city);
      if (at.i < 0) { stuck++; assert.ok(['land', 'limit'].includes(at.stuck)); continue; }
      assert.ok(!s.b.some((b: any) => b.i === at.i), 'the plot is empty');
      assert.equal(E.cityOf(at.i), at.c);
      const copy = JSON.parse(JSON.stringify(s)); copy.cash = 1e9; copy.pending = null;
      const r: any = E.act(copy, { type: 'build', i: at.i, t: sp.t }, 1_800_000_000_000);
      assert.ok(!r.error, 'it can be built there: ' + r.error);
      built++;
    }
  }
  assert.ok(built > 0, "the bot game has needs that ask for a new building");
  console.log(`needed buildings sent to a plot: ${built}, nowhere to go: ${stuck}`);
});

test('the advice says "one more level" only when a level is what you would buy', () => {
  for (const s of campusStates()) {
    E.bindView(s);
    for (const n of E.needs().filter((x: any) => x.k === 'b' && / leave every month/.test(x.why))) {
      const up = s.b.some((b: any) => b.t === n.t && b.lvl > 0 && !b.up && b.lvl < E.maxL(b.t, E.cityOf(b.i)));
      assert.equal(/One more level/.test(n.why), up, n.why);
    }
  }
});
