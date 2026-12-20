// A negotiated stake is a game outcome. Only narrate what the engine applied.
export function partnerResult(name:string,joined:boolean,before:number,after:number,coffee:boolean){
 if(!joined)return `${name} turns down the offer. You keep ${after}% and run the company solo.`
 const share=Math.round((before-after)*10)/10
 const shift=coffee?'“I’ll take the morning roast. You go meet the buyers.”':'“Send me the late calls tonight.”'
 return `${name} joins for ${share}%. You keep ${after}%. ${shift}`
}

// Keep a complete sentence even if the next one exceeds the display budget.
export function moveText(value:unknown,limit:number){
 const text=String(value??'').replace(/\s+/g,' ').trim()
 if(text.length<=limit)return text
 const head=text.slice(0,limit)
 const ends=[...head.matchAll(/[.!?。！？][”’"']?(?=\s)/gu)]
 const last=ends[ends.length-1]
 if(last)return head.slice(0,last.index!+last[0].length)
 const words=head.slice(0,-1).replace(/\s+\S*$/u,'')
 return words.length<limit-1?words+'…':'…'
}
