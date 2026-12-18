// A bounded, per-company record. Read only settled results, never guesses or button taps.
type Source='board'|'team'|'customers'|'investor'
type Result={source:Source,month:number,detail:string,met:boolean,weight:number}
type Metric='profit'|'growth'|'expand'|'cfo'|'alternative'
export type Snapshot={revenue:number,burn:number,cities:number,finance:number}
type Plan={metric:Metric,goal:number,months:number,base:Snapshot}
type Review=Plan & {start:number,due:number,previous?:Snapshot,checked?:number}
type State={mi:number,proof?:Result[],review?:Review}
type Money=(n:number)=>string

export function remember(s:State,source:Source,detail:string,met:boolean){
  const weight=source==='board'||source==='investor'?3:2
  s.proof=[...(s.proof||[]),{source,month:s.mi,detail,met,weight}].slice(-24)
}

export function record(s:State){
  const recent=(s.proof||[]).filter(r=>s.mi>=r.month&&s.mi-r.month<36)
  // A frequently occurring staff choice cannot drown out every other signal.
  const totals={team:0,board:0,customers:0,investor:0}
  const rows=recent.map(r=>{
    const age=s.mi-r.month
    const value=(r.met?1:-1)*(age<12?r.weight:age<24?2:1)
    totals[r.source]+=value
    return {...r,value,age}
  })
  const score=Object.values(totals).reduce((n,x)=>n+Math.max(-4,Math.min(4,x)),0)
  return {score:Math.max(-8,Math.min(8,score)),rows:rows.reverse()}
}

// Targets are frozen when the invitation arrives. A counterproposal is an
// alternative measurable commitment, so refusing a request can earn trust.
export function proposal(s:State,metric:Metric,base:Snapshot):Plan{
  const last=record(s).rows.filter(r=>r.source==='board').slice(0,2)
  const stretch=last.length===2&&last.every(r=>r.met)
  const recovery=last.length>0&&!last[0].met
  const growth=stretch?20:recovery?10:15
  const months=metric==='expand'?12:metric==='cfo'?3:6
  const goal=metric==='profit'?Math.floor(base.burn*.8):
    metric==='growth'?Math.max(1,Math.ceil(base.revenue*(100+growth)/100)):
    metric==='expand'?base.cities+1:metric==='cfo'?1:
    base.burn>0?Math.floor(base.burn*.9):0
  return {metric,base,goal,months}
}

export function goalText(p:Plan,money:Money){
  switch(p.metric){
    case 'profit':return 'Monthly net burn at or below '+money(p.goal)
    case 'growth':return 'Monthly revenue of at least '+money(p.goal)
    case 'expand':return p.goal+' operating cities'
    case 'cfo':return 'At least one finance hire on payroll'
    case 'alternative':return (p.goal===0?'Break even or better':'Monthly net burn at or below '+money(p.goal))+' with monthly revenue of at least '+money(Math.max(1,p.base.revenue))
  }
}

export function evidence(p:Plan,x:Snapshot,money:Money){
  const burn=x.burn>0?money(x.burn)+' net burn':money(-x.burn)+' surplus'
  switch(p.metric){
    case 'profit':return {met:x.burn<=p.goal,text:burn}
    case 'growth':return {met:x.revenue>=p.goal,text:money(x.revenue)+' revenue'}
    case 'expand':return {met:x.cities>=p.goal,text:x.cities+' operating '+(x.cities===1?'city':'cities')}
    case 'cfo':return {met:x.finance>=1,text:x.finance+' in finance'}
    case 'alternative':return {met:x.burn<=p.goal&&x.revenue>=Math.max(1,p.base.revenue),text:burn+' and '+money(x.revenue)+' revenue'}
  }
}

export function commit(s:State,plan:Plan){
  if(!s.review)s.review={...plan,start:s.mi,due:s.mi+plan.months}
}

export function check(s:State,x:Snapshot,money:Money){
  const p=s.review
  if(!p||s.mi<=p.start||p.checked===s.mi)return
  if(s.mi<p.due){p.previous=x;p.checked=s.mi;return}
  // Both final months must meet the target. Last-minute budget tricks cannot
  // erase the previous month, and earlier misses can still be recovered.
  const previous=p.previous&&p.checked===p.due-1?evidence(p,p.previous,money):null
  const now=evidence(p,x,money)
  const met=!!previous?.met&&now.met
  const detail=goalText(p,money)+'. Last two months · '+(previous?.text||'no report')+', then '+now.text+'.'
  delete s.review
  remember(s,'board',detail,met)
  return {met,detail,counter:p.metric==='alternative'}
}

// Bring a relevant earlier outcome into the next meeting in place of a generic prompt.
export function question(s:State,metric:Metric){
  const rows=record(s).rows
  const last=(source:Source)=>rows.find(r=>r.source===source)
  const board=last('board'),client=last('customers'),staff=last('team'),investor=last('investor')
  if(board&&!board.met)return '“We missed our last target. What will you change this time?” '
  if(client&&!client.met&&(metric==='growth'||metric==='expand'))
    return '“We fell short with customers last time. Can the team handle more demand?” '
  if(staff&&!staff.met&&(metric==='profit'||metric==='cfo'))
    return '“The team remembers a broken promise. How will you protect them this time?” '
  if(investor&&!investor.met)return '“We missed the revenue plan we raised money on. Which number can you stand behind now?” '
  if(metric==='growth'&&rows.filter(r=>r.source==='board').slice(0,2).filter(r=>r.met).length===2)
    return '“You met the last two targets. Can we aim for 20% growth?” '
  return ''
}
