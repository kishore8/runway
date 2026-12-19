import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { Action } from '../lib/game/action-schema.ts';

const now=1800000000000;
function start(demo=true,alumni:any[]=[]){
 const s:any=E.newGame({name:'Asha',co:'Daybreak',city:'Bengaluru',sector:'saas',year:2026,seed:13,now,country:'in',origin:'student',demo,alumni} as any).state;
 if(demo)s.pending=null;
 return s;
}
function move(s:any,a:any){
 const r=E.act(s,Action.parse(a),now);
 assert.ok(!r.error,r.error);
 return r.state as any;
}

test('CFO orders require a CFO, lower spending only and allow opting out',()=>{
 const s=start();
 s.staff.cfo=0;
 const rule={type:'financeRule',p:12};
 assert.ok(E.act(s,rule,now).error);
 s.staff.cfo=1;
 s.cash=100000;
 s.lev={price:1,disc:0,budget:100000000,mix:[40,30,30]};
 assert.ok(E.act(s,{...rule,p:7},now).error);
 const a=move(s,rule);
 assert.equal(a.financeFloor,12);
 assert.ok(a.lev.budget<s.lev.budget);
 assert.equal(a.cash,s.cash);
 const b=move(a,{...rule,p:0});
 assert.equal(b.financeFloor,0);
 assert.equal(b.lev.budget,a.lev.budget);
});

test('HQ unlocks reflect the current level and sector restrictions',()=>{
 const s=start();
 const hq=s.b.find((b:any)=>b.t==='hq');
 hq.lvl=1;
 E.bindView(s);
 const sites=E.upcomingSites();
 assert.ok(sites.length>0);
 for(const x of sites)assert.ok(E.bOK(x.t)&&x.left===x.need-1);
 hq.lvl=10;
 assert.deepEqual(E.upcomingSites(),[]);
});

test('queued builds and mentoring finish once while away with no payroll months',()=>{
 const s=start();
 s.builders=1;
 s.b.push({i:901,t:'lab',lvl:0,up:s.clock+100},{i:902,t:'lab',lvl:0,queued:1,duration:60});
 s.ppl=[{id:'p1',n:'Mira',role:'eng',mi:s.mi,xp:1,trust:55,tr:'loyal'}];
 s.campus={cool:{},jobs:[{id:'academy',at:s.clock+40,pid:'p1',title:'Mentor a teammate'}]};
 const later=now+4*3600e3;
 const a:any=E.advance(s,later).state;
 assert.equal(a.mi,s.mi);
 assert.equal(a.clock,s.clock);
 assert.equal(a.ppl[0].xp,7);
 assert.ok(a.returnReport.items.includes('Mentor a teammate finished'));
 assert.ok(a.returnReport.items.includes('2 buildings finished'));
 const b:any=E.advance(a,later).state;
 assert.equal(b.ppl[0].xp,7);
 assert.equal(b.returnReport.at,later);
});

test('a returning first hire carries experience and leaves the alumni queue',()=>{
 let s=start(false,[{role:'eng',n:'Mira',co:'First Light',tr:'loyal',xp:17}]);
 for(const a of [{type:'dismiss'},{type:'workplace',i:0},{type:'doors'}])s=move(s,a);
 E.bindView(s);
 s=move(s,{type:'firstOrder',i:0,t:String(E.firstOrderInfo()!.price)});
 s=move(s,{type:'choose',i:1});
 s.cash=5000000;
 E.bindView(s);
 assert.equal(E.firstHireInfo()!.choices[2].n,'Mira');
 s=move(s,{type:'firstHire',i:2,t:'1',on:false});
 const p=s.ppl.find((x:any)=>x.id===s.firstHireId);
 assert.equal(p.from,'First Light');
 assert.equal(p.xp,17);
 assert.equal(s.alumni.length,0);
});
