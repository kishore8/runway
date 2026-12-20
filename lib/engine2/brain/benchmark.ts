// SaaS Capital, 2026 Growth Rate Benchmarks, Figure 2 (2025 annual growth).
// https://www.saas-capital.com/wp-content/uploads/2026/07/RB34WS1-2026-B2B-Benchmarking-Private-SaaS-Company-Growth-Rates.pdf
// Upper bounds in USD millions of ARR, then 25th, median and 75th percentile.
const bands = [
 [1,11,40,100],[3,11,25,48],[5,8,20,39],
 [10,10,19,35],[20,13,22,39],[Infinity,7,20,31]
]

type Company = {sector:string;country:string;listed?:unknown;phase:string;hist?:number[]}
export function growthBenchmark(s:Company, millionUSD:number) {
 const h=s.hist
 if(s.phase!=='hq'||s.sector!=='saas'||s.listed||s.country!=='in'||!h||h.length<13)return null
 const latest=h[h.length-1], prior=h[h.length-13]
 if(!Number.isFinite(millionUSD)||millionUSD<=0||!Number.isFinite(latest)||latest<=0||
    !Number.isFinite(prior)||prior<=0)return null
 const size=latest*12/millionUSD
 const i=bands.findIndex(([max])=>size<max)
 if(i<0)return null
 const [max,low,median,high]=bands[i]
 const growth=Math.round((latest/prior-1)*1000)/10
 if(!Number.isFinite(growth))return null
 const d=growth>=high?2:growth<low?-2:0
 const group=i===0?'under $1M':i===bands.length-1?'$20M+':'$'+bands[i-1][0]+'M–$'+max+'M'
 return {d,median,growth,note:`Annual recurring revenue growth of ${growth}% vs a ${median}% median for private B2B SaaS at ${group} ARR (SaaS Capital, 2026). ${d>0?'+2 for top-quartile growth':d<0?'−2 for growth below the lower quartile':'No confidence adjustment'}.`}
}
