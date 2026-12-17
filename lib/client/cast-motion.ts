export function expression(id:string,text:string){
 if(/\b(lost|leaving|quit|fired|cuts?|layoffs?|unpaid|risk|sorry|broke|worried|burnout|missed|bad news|failed|angry|can't)\b/i.test(text))return 'concern'
 if(/\b(won|thanks?|congratulations|proud|great|celebrate|excited|love|well done|deal signed)\b/i.test(text))return 'smile'
 if(text.includes('?'))return 'ask'
 return id==='kabir'?'challenge':'listen'
}

// Draw the eyes and moving mouth separately so the glasses stay still.
export function expressionArt(id:string,text:string){
 const mood=expression(id,text),rival=mood==='challenge',sad=mood==='concern'
 const mouth=mood==='smile'?'M25 39Q32 42 39 39Q33 49 25 39':sad?'M27 42Q32 39 37 42':rival?'M27 41Q34 42 38 39':'M28 41Q32 42 36 41'
 const brows=sad?'M21 29L29 26M35 26L43 29':mood==='ask'?'M21 27Q25 23 29 26M35 28L43 27':
  rival?'M21 26L29 29M35 29L43 26':'M21 28Q24 26 29 28M35 28Q40 26 43 28'
 return `<g class="cast-expression" data-expression="${mood}">
  <path d="${brows}" fill="none" stroke="#261821" stroke-width="1.8" stroke-linecap="round"/>
  <g class="cast-eyes">${[26,38].map(x=>`<g transform="translate(${x} 33)">
    <path fill="#fff1d9" stroke="#291828" stroke-width=".85" d="M-4 0Q0 -4.6 4 0Q0 3 -4 0"/>
    <circle cx="${id==='you'?.55:-.45}" cy="-.35" r="1.9" fill="#211824"/>
    <circle cx=".2" cy="-1" r=".62" fill="#fff"/>
  </g>`).join('')}</g>
  <path fill="#54231f" opacity=".42" d="M32 32L29.9 37.6L33.6 38Z"/>
  <path class="cast-mouth" d="${mouth}" fill="${mood==='smile'?'#fff4e0':'none'}" stroke="#53212b" stroke-linecap="round" stroke-width="1.25"/>
 </g>`
}
