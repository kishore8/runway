type Move = 'cut' | 'hold'
type Sample = { mi: number; move: Move }
type Rival = { n: string; fr?: string; priceReplies?: Sample[] }
type Choice = { l: string; t: string; lev?: {price:number}; fx?: Record<string,number> }
type Prompt = { title:string; from?:string; exp?:number; text: string; c: Choice[]; priceRival?: string }

// Retain at most two different months. A change of strategy breaks the pattern immediately.
function recent(r: Rival, mi: number) {
 return (r.priceReplies || []).filter(x => x.mi <= mi && mi - x.mi <= 30)
}

export function rememberPrice(r: Rival | undefined, mi: number, prompt: Prompt, choice: Choice) {
 if (!r || r.fr || !prompt.priceRival || r.n !== prompt.priceRival) return
 const history = recent(r, mi).filter(x => x.mi !== mi)
 const move: Move = choice.lev ? 'cut' : 'hold'
 r.priceReplies = [...history.slice(-1), {mi, move}]
}

// Adapt an existing price decision without scheduling events or using a random draw.
export function priceResponse(r: Rival, mi: number, price: number, prompt: Prompt): Prompt {
 const choices = prompt.c.filter(c => !c.lev || c.lev.price < price)
 const canCut = choices.length === prompt.c.length
 const base = {...prompt, c: choices}
 if (choices.length===1) choices.push({l:'Show buyers the difference · −2 morale',fx:{morale:-2,hype:3},t:'The team puts in extra hours to show what customers get for their money.'})
 if (r.fr || !canCut || !choices.some(c=>c.lev)) return base
 const result = {...base, priceRival:r.n}
 const [a,b] = recent(r,mi)
 if (!a || !b || a.move !== b.move) return result
 const cuts = a.move === 'cut'
 const reason = cuts
  ? 'You lowered prices on the last two offers. Now they’re advertising a price guarantee to make a third cut less attractive.'
  : 'You held prices on the last two offers. Now they’re offering switching help to customers who stayed with you.'
 const alternative: Choice = cuts
  ? {l:'Keep your price and run a live comparison · −3 morale',fx:{morale:-3,hype:3},t:'The team works late to show buyers what the price includes. Word spreads.'}
  : {l:'Call customers before they switch · −3 morale',fx:{morale:-3,usersPct:2},t:'Your team works through the call list. Customers bring friends along.'}
 return {...result,text:prompt.text+' '+reason,c:[...choices,alternative]}
}
