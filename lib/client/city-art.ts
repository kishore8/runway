// Vector skyline for the GPU-free view. All coordinates are in the same 1440 × 820 frame.
const moods = [
 ['#608ab9','#ffc694','#f9e3bb','#ffedc5','#9e8c96','#68677e','#414d69','#233550','#182844','#c8e2ee'],
 ['#292954','#c37583','#ffb276','#ffdf93','#945779','#5b4168','#3a355b','#252948','#131e37','#ffc972'],
 ['#080f28','#284876','#6a6796','#fff1d3','#445284','#333d69','#24345a','#152543','#0b1630','#ffce86']
]
const rect=(x:number,y:number,w:number,h:number,c:string,r=0)=>
 '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'
const repeat=(n:number,f:(i:number)=>string)=>Array.from({length:n},(_,i)=>f(i)).join('')

function icon(city:string,ink:string,light:string){
 const block=(x:number,y:number,w:number,h:number)=>rect(x,y,w,h,ink)
 const dome=(x:number,y:number,r:number)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${ink}"/>`+block(x-1,y-r-14,2,16)
 const columns=(n:number,y:number,h:number,dx=15)=>repeat(n,i=>rect((i-(n-1)/2)*dx-2,y,4,h,light,2))
 switch(city){
  case 'Bengaluru':
   return dome(0,-125,25)+block(-28,-124,56,35)+block(-45,-100,90,100)+block(-138,-61,276,61)+
    [-120,-65,65,120].map(x=>dome(x,-76,13)+block(x-15,-75,30,75)).join('')+
    rect(-140,-62,280,3,light)+columns(19,-49,36)+columns(8,-86,30,10)+block(-50,-96,100,5)
  case 'Hyderabad':
   return [-66,66].map(x=>block(x-9,-145,18,147)+dome(x,-149,12)+[-126,-99,-71].map(y=>block(x-15,y,30,6)).join('')).join('')+
    '<path d="M-62 0V-92H62V0H38Q38-53 0-65Q-38-53-38 0Z" fill="'+ink+'"/>'+columns(9,-85,13,12)
  case 'Mumbai':case 'Delhi NCR':
   return '<path fill="'+ink+'" d="M-90 0V-91H90V0H32V-29A32 32 0 0 0-32-29V0Z"/>'+
    [-76,76].map(x=>block(x-12,-113,24,113)+(city==='Mumbai'?dome(x,-113,11):'')).join('')+block(-53,-106,106,16)+columns(9,-82,10,11)
  case 'London':
   return block(-22,-145,44,146)+block(-26,-151,52,47)+'<path fill="'+ink+'" d="M-24-151L0-226L24-151Z"/><circle cy="-127" r="17" fill="'+light+'"/><path stroke="'+ink+'" stroke-width="3" d="M0-141V-127L10-121"/>'+block(22,-60,111,60)+columns(4,-94,86,9)
  case 'Dubai':case 'Dubai Marina':case 'New York':
   return repeat(7,i=>block(-48+i*7,-56-i*30,96-i*14,57+i*30))+block(-2,-285,4,80)+columns(3,-140,125,9)
  case 'Marina Bay':case 'Singapore':
   return [-80,0,80].map(x=>block(x-22,-142,44,142)+rect(x+11,-135,3,124,light)).join('')+
    '<path fill="'+ink+'" d="M-143-157H145Q137-129 95-136H-106Z"/>'
  case 'San Francisco':case 'Kolkata':
   return [-110,110].map(x=>block(x-6,-136,12,136)).join('')+block(-200,-30,400,9)+
    '<path fill="none" stroke="'+ink+'" stroke-width="5" d="M-215-28L-110-130Q0 31 110-130L215-28"/>'+
    repeat(19,i=>block(i*11-99,-50-(i-9)**2*.8,2,24+(i-9)**2*.8))
  default:return block(-32,-130,64,130)+block(-9,-164,18,34)+columns(5,-120,95,11)+block(-85,-68,49,68)
 }
}

/* Props from the founder's decisions (a leased store, a campaign billboard, a partner's flag, a new crew),
   drawn as small lit silhouettes so the skyline answers what you chose. Shared with the painted campus. */
export function propSVG(k:string,ink:string,glass:string,accent:string){
 switch(k){
  case 'shop':return `<rect x="-28" y="-34" width="56" height="34" fill="${ink}"/><path d="M-32-34H32L27-44H-27Z" fill="${accent}"/><path d="M-27-44h9l-4 10h-9zM-9-44h9l-4 10h-9zM9-44h9l-4 10h-9z" fill="#fff4dd" opacity=".55"/><rect x="-21" y="-27" width="24" height="16" fill="${glass}"/><rect x="8" y="-27" width="12" height="27" fill="#ffcf7a"/><ellipse cx="0" cy="2" rx="40" ry="5" fill="#ffcf7a" opacity=".22"/>`
  case 'board':return `<ellipse cx="0" cy="-73" rx="54" ry="28" fill="${glass}" opacity=".14"/><rect x="-26" y="-58" width="3" height="58" fill="${ink}"/><rect x="23" y="-58" width="3" height="58" fill="${ink}"/><rect x="-38" y="-92" width="76" height="38" rx="2" fill="${ink}"/><rect x="-34" y="-88" width="68" height="30" fill="${glass}"/><rect x="-34" y="-66" width="68" height="8" fill="${accent}"/><rect x="-28" y="-83" width="38" height="5" rx="2" fill="${ink}" opacity=".6"/>`
  case 'flag':return `<rect x="-1.5" y="-70" width="3" height="70" fill="${ink}"/><path d="M1.5-70H32L26-61L32-52H1.5Z" fill="${accent}"/><ellipse cx="0" cy="1" rx="12" ry="3" fill="${ink}"/>`
  default:return `<g transform="scale(1.5)">`+[-14,0,14].map((x,i)=>`<g transform="translate(${x} 0)"><rect x="-3" y="-17" width="6" height="17" rx="2" fill="${ink}"/><circle cy="-21" r="4" fill="${ink}"/><path d="M-11-24Q0-36 11-24Z" fill="${['#ff8a3d',accent,'#3ddc84'][i]}"/><rect x="-.5" y="-24" width="1" height="8" fill="${ink}"/></g>`).join('')+'</g>'
 }
}
export function cityArt(city:string,mood:number,level:number,failed=false,props:string[]=[]){
 const [top,mid,haze,sun,far,back,wall,front,ink,glass]=moods[mood]||moods[0]
 let seed=Array.from(city).reduce((n,c)=>n*31+c.charCodeAt(0)>>>0,7)
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const accent=city==='Bengaluru'?'#ad8aef':city==='London'?'#e76752':city==='Hyderabad'?'#ed9560':'#f5b451'
 const tower=(x:number,y:number,w:number,h:number,c:string,detail:boolean)=>{
  const floor=y-h
  return rect(x,floor,w,h,c)+rect(x+w*.14,floor-8,w*.58,10,c)+rect(x+w*.76,floor,w*.24,h,'#0b173533')+
   (detail?repeat(Math.floor((h-5)/16),j=>repeat(Math.floor((w-10)/13),i=>{const on=rand()>.7&&!failed,r=rect(x+7+i*13,floor+9+j*16,8,5,on?glass:'#8290b333');if(on)lit.push(r);return r})):'')
 }
 const lit:string[]=[]
 const height=110+Math.min(level,6)*28
 /* far rows sit in monsoon haze, like the painted scenes */
 const skyline=repeat(3,row=>`<g${row<2?` filter="url(#rw-haze${row})"`:''}>`+repeat(34,i=>{
  const x=i*47-40,w=30+rand()*60,h=30+rand()*(row===0?157:112)
  if(x>730&&x<1030&&row>0)return ''
  return tower(x,362+row*36,w,h,[far,back,wall][row],row===2)
 })+'</g>')
 const train=repeat(4,i=>rect(i*102,0,100,24,'#d2d9ec',5)+rect(i*102,17,100,6,accent)+repeat(7,j=>rect(5+i*102+j*13,5,10,8,ink,2)))
 const trees=repeat(52,i=>{
  const x=i*29,h=rand()*40+20
  return rect(x,553-h,4,h,front)+'<circle cx="'+x+'" cy="'+(551-h)+'" r="'+(13+rand()*19)+'" fill="'+(i%3?front:wall)+'"/>'
 })
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 820" preserveAspectRatio="xMidYMid slice" aria-hidden="true" class="city-art">
 <defs>
 <linearGradient id="rw-sky" x2="0" y2="1"><stop stop-color="${top}"/><stop offset=".33" stop-color="${mid}"/><stop offset=".51" stop-color="${haze}"/><stop offset="1" stop-color="${ink}"/></linearGradient>
 <linearGradient id="rw-lake" x2="0" y2="1"><stop stop-color="${wall}"/><stop offset="1" stop-color="${ink}"/></linearGradient>
 <filter id="rw-haze0"><feGaussianBlur stdDeviation="2.2"/></filter><filter id="rw-haze1"><feGaussianBlur stdDeviation="1"/></filter>
 <filter id="rw-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
 <filter id="rw-grain"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .09"/></feComponentTransfer></filter>
 <radialGradient id="rw-vig" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#020814" stop-opacity=".55"/></radialGradient>
 </defs>
 ${rect(0,0,1440,820,'url(#rw-sky)')}
 <circle cx="769" cy="227" r="105" fill="${sun}" opacity=".13"/><circle cx="769" cy="227" r="68" fill="${sun}"/>
 ${repeat(16,i=>rect(rand()*1350,80+rand()*184,60+rand()*250,1+rand()*4,'#fff1e238',3))}
 ${skyline}
 <g transform="translate(896 436)">${icon(city,front,glass)}</g>
 ${rect(0,433,1440,10,front)}${repeat(16,i=>rect(i*96,484,12,70,front))}
 <g transform="translate(260 453)"><g class="rw-train">${train}</g></g>
 ${rect(0,477,1440,12,ink)}${rect(0,479,1440,2,accent)}${trees}
 ${rect(0,543,1440,277,'url(#rw-lake)')}
 ${repeat(180,i=>rect(rand()*1440,549+rand()*258,rand()*50+4,1+rand()*2,i%4?'#bacada27':'#f8b97455',1))}
 ${tower(1060,606,134,height,front,true)}${rect(1056,606-height,142,5,accent)}
 ${tower(1194,606,85,115,ink,true)}${tower(1300,606,152,182,ink,true)}
 ${rect(955,604,500,16,ink)}${repeat(7,i=>rect(960+i*80,614,6,38,ink))}
 <path fill="${ink}" d="M0 679L225 647L560 737L920 785L1440 711V820H0Z"/>
 <g filter="url(#rw-glow)" opacity=".9">${lit.join('')}</g>
 <g class="rw-props">${props.slice(-8).map((k,i)=>{const x=[90,190,300,400,500,610,720,820][i],y=x<225?679-x*32/225:647+(x-225)*90/335;return `<g transform="translate(${x} ${Math.round(y)+2}) scale(1.15)">${propSVG(k,ink,glass,accent)}</g>`}).join('')}</g>
 <g class="rw-rain" opacity="${mood===0?.18:.32}" stroke="#b4e7ff" stroke-width="1.3">${repeat(110,()=>{const x=rand()*1600-80,y=rand()*820;return `<path d="M${x.toFixed(0)} ${y.toFixed(0)}l-9 26"/>`})}</g>
 <rect width="1440" height="820" fill="url(#rw-vig)"/>
 <rect width="1440" height="820" filter="url(#rw-grain)" opacity=".9"/>
 </svg>`
}
