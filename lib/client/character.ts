// Cel coordinates are in founder.webp pixels. Keep all expression artwork in
// the same SVG as the background so cropping never moves the eyes off the face.
export type Mood = 'waiting' | 'joined' | 'solo'

export function founderMood(flag: unknown): Mood {
  return flag === 'cofounder' ? 'joined' : flag === 'declined' ? 'solo' : 'waiting'
}

export function portraitFrame(width: number, height: number, mobile: boolean) {
  const scale = Math.max(width / 1672, height * (mobile ? .68 : 1) / 941)
  return {width: 1672 * scale, height: 941 * scale,
    left: (width - 1672 * scale) * (mobile ? .72 : .70),
    top: mobile ? 0 : (height - 941 * scale) * .35}
}

export function portraitArt() {
  const streaks = Array.from({length: 104}, (_, i) =>
    'M' + (12 + i * 317 % 905) + ' ' + (i * 137 % 542) + 'l-2 ' + (13+i%22)).join('')
  return `<defs>
    <clipPath id="priya-shoulders"><path d="M914 594L927 499Q953 402 1018 409L994 383Q926 258 986 202L1036 117L1096 62L1140 19L1238 35L1300 125L1346 290L1316 389Q1444 350 1458 554L1472 606L1339 648L1063 650Z"/></clipPath>
    <clipPath id="priya-window"><path d="M0 0H930V510H797L765 567H0Z"/></clipPath>
    <image id="priya-cel" width="1672" height="941" xlink:href="/runway/founder.webp"/>
  </defs>
  <use xlink:href="#priya-cel"/>
  <g clip-path="url(#priya-window)" stroke="#b4e7ff" opacity=".44" stroke-width="1.6">
    <g data-layer="rain"><path d="${streaks}"/><path transform="translate(0 -542)" d="${streaks}"/></g>
  </g>
  <g data-layer="breath">
    <g clip-path="url(#priya-shoulders)"><use xlink:href="#priya-cel"/></g>
    <g data-layer="blink" fill="#da6d29">
      <path d="M1060 310Q1096 294 1129 325L1125 346L1084 350L1063 328Z M1159 319Q1165 276 1229 278L1223 306L1209 326L1167 328Z"/>
      <path fill="#b84c1d" d="M1067 324Q1089 308 1124 329Q1097 344 1067 324 M1166 315Q1195 288 1224 294Q1202 319 1166 315"/>
      <path fill="#1b0e10" d="M1063 320Q1085 336 1124 327Q1096 343 1077 331L1072 332L1075 329Z M1165 315Q1204 312 1227 289L1221 299L1225 299L1216 303Q1195 320 1165 315"/>
    </g>
    <g data-layer="joined">
      <path fill="#43131a" d="M1130 390Q1159 393 1199 373Q1168 422 1130 390"/>
      <path fill="#ffebcf" d="M1137 393Q1164 392 1191 379Q1168 401 1137 393"/>
      <path fill="#ffad68" d="M1158 404l12 -3q-4 5 -12 3"/>
    </g>
    <g data-layer="solo">
      <path fill="#da702b" d="M1129 386L1197 367L1203 385L1174 410L1145 407Z"/>
      <path fill="#50201a" d="M1136 397Q1157 382 1191 385Q1159 387 1136 397"/>
      <path fill="#b34c29" d="M1151 397l23 -5q-9 10 -23 5"/>
    </g>
  </g>
  <g fill="none" stroke-linecap="round" stroke="#ffe7cc" stroke-width="4">
    <path data-layer="steam" d="M1044 718q-13 -13 0 -32t-6 -36"/>
    <path data-layer="wisp" d="M1062 718q14 -22 0 -34t6 -29"/>
  </g>`
}

export function pose(t: number, mood: Mood) {
  const reacting = mood !== 'waiting'
  const beat = t % 5.8
  const blink = (reacting && t < .16) || (beat > 1.36 && beat < 1.5) || (beat > 4.7 && beat < 4.83)
  const steam = (phase: number) => {
    const f = phase % 1
    return {transform: 'translate('+ (8*Math.sin(6*f)) +' '+ (-56*f) +')', opacity: .39*Math.sin(Math.PI*f)}
  }
  const nod = reacting && t < .55 ? 5 * Math.sin(Math.PI*t/.55) : 0
  return {
    breath: {transform: 'translate(0 '+ (nod - 2.8*Math.sin(t*.85)**2) +')'},
    rain: {transform: 'translate(0 '+ (t*680%542) +')'},
    blink: {opacity: Number(blink)},
    joined: {opacity: Number(mood === 'joined' && t >= .08)},
    solo: {opacity: Number(mood === 'solo' && t >= .08)},
    steam: steam(t/2.2), wisp: steam(t/2.2+.47)
  }
}

const refresh = new WeakMap<SVGSVGElement, () => void>()

export function syncPortrait(host: HTMLElement, mood: Mood | null, reduced: boolean) {
  const stage = host.querySelector<SVGSVGElement>('.priya-stage')
  if (!mood) { stage?.remove(); if (stage) refresh.get(stage)?.(); return }
  if (stage?.dataset.mood === mood) return
  if (stage) { stage.dataset.mood = mood; refresh.get(stage)?.(); return }
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','0 0 1672 941')
  svg.setAttribute('aria-hidden','true')
  svg.classList.add('priya-stage')
  svg.dataset.mood = mood
  svg.innerHTML = portraitArt()
  host.prepend(svg)
  const resize = () => {
    /* phones use a top crop above the card; with the card lowered (body.see-city) the full-screen crop, same as the background */
    const frame = portraitFrame(host.clientWidth,host.clientHeight,matchMedia('(max-width: 760px)').matches&&!document.body.classList.contains('see-city'))
    for (const [key,value] of Object.entries(frame)) svg.style.setProperty(key,value+'px')
  }
  resize()
  host.addEventListener('runway:refit',resize)
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  const layers = Array.from(svg.querySelectorAll<SVGElement>('[data-layer]'))
  let start = performance.now(), last = -Infinity, current: Mood = mood
  function paint(now: number) {
    if (!svg.isConnected) { observer.disconnect(); return }
    const next = svg.dataset.mood as Mood
    if (current !== next) { current = next; start = now }
    if (reduced || now-last >= 39) {
      const frame = pose(reduced ? 1 : (now-start)/1000,current)
      for (const layer of layers) {
        const attrs = frame[layer.dataset.layer as keyof typeof frame]
        for (const [key,value] of Object.entries(attrs)) layer.setAttribute(key,String(value))
      }
      last = now
    }
    if (!reduced) requestAnimationFrame(paint)
  }
  paint(start)
  if (reduced) refresh.set(svg, () => paint(performance.now()))
}
