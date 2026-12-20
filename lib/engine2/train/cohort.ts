import {launchTime} from './launch.ts'
import {VECTOR_KEYS} from '../brain/features.ts'
import {VERSION} from '../brain/weights.v1.ts'

// Predeclare the comparisons. Do not mine the holdout for a convenient feature.
const signals={media:'h_craft',rival:'h_market',support:'h_reply'} as const
type Kind=keyof typeof signals
type Row={game:string;mi:number;wv:number;country:string;v:number[];kind:Kind;won:boolean}
type Coefficients=Record<string,number>
const hq=VECTOR_KEYS.indexOf('hq'), month=VECTOR_KEYS.indexOf('mi')
function valid(x:any):x is Row{
 return x?.country==='in' && x.wv===VERSION && typeof x.game==='string' && x.game.trim().length>0 &&
  typeof x.won==='boolean' && Number.isSafeInteger(x.mi) && x.mi>=0 &&
  typeof x.kind==='string' && Object.hasOwn(signals,x.kind) &&
  Array.isArray(x.v) && x.v.length===VECTOR_KEYS.length && x.v.every(Number.isFinite) &&
  x.v[hq]===1 && x.v[month]===x.mi
}
// Same game always lands on the same side for every kind, regardless of export order.
export function heldOut(game:string){
 let hash=0
 for(const ch of game)hash=(Math.imul(31,hash)+ch.charCodeAt(0))>>>0
 return hash%5===0
}
const sigmoid=(z:number)=>1/(1+Math.exp(-z))
const mean=(a:number[])=>a.reduce((s,x)=>s+x,0)/a.length

function estimate(rows:Row[],key:string){
 const i=VECTOR_KEYS.indexOf(key)
 const train=rows.filter(r=>!heldOut(r.game)), test=rows.filter(r=>heldOut(r.game))
 const wins=(a:Row[])=>a.filter(r=>r.won).length
 const info={training:train.length,validation:test.length,wins:wins(train),validationWins:wins(test)}
 if(train.length<160||test.length<40||Math.min(info.wins,train.length-info.wins)<10||
    Math.min(info.validationWins,test.length-info.validationWins)<4)return {...info,status:'insufficient games'}
 const mu=mean(train.map(r=>r.v[i]))
 const sd=Math.sqrt(mean(train.map(r=>(r.v[i]-mu)**2)))
 if(sd<0.05)return {...info,status:'too little variation'}
 const base=info.wins/train.length
 let b=Math.log(base/(1-base)),w=0
 const z=(r:Row)=>(r.v[i]-mu)/sd
 for(let step=0;step<300;step++){
  let dw=0,db=0
  for(const r of train){
   const x=z(r),error=sigmoid(b+w*x)-Number(r.won)
   db+=error;dw+=error*x
  }
  b-=0.15*db/train.length
  w-=0.15*(dw/train.length+0.05*w)
 }
 // Compare predictive accuracy against the training win rate on separate games.
 const loss=(predict:(r:Row)=>number)=>mean(test.map(r=>(predict(r)-Number(r.won))**2))
 const baseline=loss(()=>base), score=loss(r=>sigmoid(b+w*z(r)))
 const metrics={...info,baseline,score}
 if(Math.abs(w)<0.15||score>=baseline*0.98)return {...metrics,status:'no reliable lift'}
 // Shrink the association. A correlation does not prove the event caused a win.
 const slope=Math.max(-0.1,Math.min(0.1,w*0.25))/sd
 return {...metrics,status:'review',candidate:{[key]:slope,_center:-mu*slope}}
}

export function trainCohort(input:unknown,launch:number|'simulation'){
 if(launch!=='simulation'&&!Number.isFinite(launch))throw new Error('Missing release date')
 if(!Array.isArray(input))throw new Error('Expected a JSON array of brain_samples rows')
 const games=new Map<string,Map<Kind,Row>>()
 const excluded=new Set<string>()
 let skipped=0
 for(const r of input){
  if(launch!=='simulation'&&(launchTime(r?.created_at)??-Infinity)<launch){skipped++;continue}
  if(!valid(r)){skipped++;continue}
  const x=r.v[VECTOR_KEYS.indexOf(signals[r.kind])]
  if(x<0||x>1){skipped++;continue}
  const group=games.get(r.game)??new Map<Kind,Row>()
  const prior=group.get(r.kind)
  if([...group.values()].some(row=>row.won!==r.won))excluded.add(r.game)
  // Use the earliest exposure so long games and repeated inserts do not dominate.
  if(!prior||r.mi<prior.mi||(r.mi===prior.mi&&x<prior.v[VECTOR_KEYS.indexOf(signals[r.kind])]))group.set(r.kind,r)
  games.set(r.game,group)
 }
 for(const game of excluded)games.delete(game)
 const learned:Record<string,Coefficients>={}
 const metrics:Record<string,unknown>={}
 for(const kind of Object.keys(signals) as Kind[]){
  const rows=[...games.values()].map(g=>g.get(kind)).filter((r):r is Row=>!!r)
   .sort((a,b)=>a.game<b.game?-1:a.game>b.game?1:0)
  const {candidate,...report}=estimate(rows,signals[kind]) as ReturnType<typeof estimate>&{candidate?:Coefficients}
  metrics[kind]=report
  if(candidate&&launch!=='simulation')learned[kind]=candidate
 }
 return {version:VERSION,games:games.size,skipped,conflicts:excluded.size,metrics,learned}
}
