// A short chronological cut of the player's own company journal.
import type {Moment} from '../engine/milestone-memory.ts'
export type Page={scene?:Moment;city?:string;company?:string;level?:number;id:string;mi:number;title:string;name:string;line:string;who:string;own:number;users:number;cash:number}
export function highlights(pages:Page[]){
 const valid=pages.filter(p=>p&&typeof p.id==='string'&&p.title&&p.line&&Number.isFinite(p.mi))
 if(valid.length<2)return []
 const chosen=new Set<Page>([valid[0],valid[valid.length-1]])
 const latest=[...valid].reverse()
 const listing=latest.find(p=>p.id==='ipo')
 if(listing)chosen.add(listing)
 const funded=latest.find(p=>p.scene?.kind==='round')
 if(funded)chosen.add(funded)
 const angel=valid.find(p=>p.scene?.kind==='angel')
 if(angel)chosen.add(angel)
 for(const pattern of [/^broadcast-/,/^home-/,/^(handover-|partner-|rescue-|left-|mentor-|first-launch)/,/^ipo$|^stage-/,/^(campus|branch|five)/]){
  const page=latest.find(p=>pattern.test(p.id))
  if(page)chosen.add(page)
 }
 return valid.filter(p=>chosen.has(p)).sort((a,b)=>a.mi-b.mi)
}

export function memoryFacts(p:Page,money:(amount:number)=>string){
 const scene=p.scene
 if(!scene)return []
 const facts:string[]=[]
 const add=(label:string,value?:number)=>{
  if(typeof value==='number'&&Number.isFinite(value))facts.push(label+' '+money(value))
 }
 if(scene.kind==='acq'){
  add('Sale price',scene.amount)
  add('Your payout',scene.payout)
 }else if(scene.kind==='angel'||scene.kind==='round'){
  add('Raised',scene.amount)
  if(Number.isFinite(scene.stake))facts.push('Investor stake '+scene.stake+'%')
 }else if(scene.kind==='ipo')add('Market cap',scene.amount)
 else if(scene.kind==='broke'&&p.cash<0)add('Shortfall',-p.cash)
 return facts
}

export function cue(p:Page){
 const k=p.scene?.kind
 if(k==='acq')return p.scene?.payout===0?'lightsOut':'handover'
 if(k==='ipo')return 'openingBell'
 if(k==='angel'||k==='round')return 'wired'
 if(k==='broke'||k==='burnout'||k==='ousted')return 'lightsOut'
 return ''
}

// Foreground silhouettes in the memory viewer only. The city illustration stays behind them.
export function streetScene(night:boolean,celebrate:boolean){
 const people=[0,1,2].map((i)=>{
  const jacket=['#d98954','#86b9cb','#b3a1cb'][i]
  return `<g transform="translate(${93+i*22} ${i===1?2:0})">
   <g class="rw-commuter" style="animation-delay:-${i*1.7}s">
    <path d="M-2 28L-4 40M2 28L5 40" stroke="#10172b" stroke-width="4" stroke-linecap="round"/>
    <path d="M-6 29L-5 19Q-1 14 5 19L6 29Z" fill="${jacket}"/>
    <circle cy="13" r="4.5" fill="#26334a"/>
    <path d="M-4 13Q-3 8 2 9" fill="none" stroke="#f9c992"/>
    <path class="${celebrate?'rw-salute':''}" d="M4 20L9 ${celebrate?14:26}" stroke="${jacket}" stroke-width="3" stroke-linecap="round"/>
    ${night?'<path d="M7 26V4" stroke="#ddc398"/><path d="M-6 7Q7 -6 20 7Z" fill="#e3ac5b"/>':''}
   </g></g>`
 }).join('')
 return `<svg class="rw-last-mile" viewBox="0 0 440 62" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <path d="M0 40H440V62H0Z" fill="#08172a"/><path d="M0 42H440M0 58H440" stroke="#63889c" opacity=".6"/>
  <path d="M62 42V6H153V42M57 5H158" stroke="#162439" fill="none" stroke-width="4"/>
  <path d="M66 8H150" stroke="#ffd891" stroke-width="2"/>
  ${people}
  <g class="rw-city-bus">
   <path d="M242 49V22Q242 16 248 16H335Q342 16 343 23L347 39V49Z" fill="#396580"/>
   <path d="M243 39H346" stroke="#f4a553" stroke-width="4"/>
   ${Array.from({length:6},(_,i)=>`<rect x="${247+i*14}" y="21" width="11" height="12" rx="1" fill="${i%3===1?'#cc9e6d':'#ffe3a2'}"/>`).join('')}
   <path d="M331 21H339L342 33H331Z" fill="#bddbe2"/><path d="M341 44H347" stroke="#ffe49a" stroke-width="3"/>
   <circle cx="262" cy="49" r="6" fill="#090d19"/><circle cx="326" cy="49" r="6" fill="#090d19"/>
   <path d="M347 43L400 56H348Z" fill="#ffdb88" opacity=".23"/>
  </g></svg>`
}
