// node --experimental-strip-types scripts/brain-train.ts rows.json
// node --experimental-strip-types --import ./tests/setup.ts scripts/brain-train.ts --sim 10
import {readFileSync} from 'node:fs'
import {launchTime} from '../lib/engine2/train/launch.ts'
import {trainCohort} from '../lib/engine2/train/cohort.ts'

async function simulate(n:number){
 if(!Number.isSafeInteger(n)||n<1)throw new Error('Expected a positive game count')
 const E=await import('../lib/engine/core.ts')
 const {play}=await import('../tests/sim.ts')
 const sectors=E.SECTORS.filter((s:any)=>!s.hidden)
 const styles=['diligent','lazy','risky'] as const
 const rows=[]
 for(let i=0;i<n;i++){
  const {state}=play(7000+i,styles[i%3],sectors[i%sectors.length].id,E.CITIES[i%6],2026,'in')
  if(state.phase!=='over')continue
  for(const sample of state.bsm||[])rows.push({...sample,game:'sim-'+i,country:'in',won:E.endWin(state)})
 }
 return rows
}

async function main(){
 const [path,count]=process.argv.slice(2)
 if(!path)throw new Error('Supply rows.json or --sim N')
 const simulated=path==='--sim'
 const launch=launchTime(process.env.RUNWAY_PUBLIC_LAUNCH_AT)
 if(!simulated && launch===null)throw new Error('Set RUNWAY_PUBLIC_LAUNCH_AT to the public release time, including timezone')
 const rows=simulated?await simulate(Number(count??30)):JSON.parse(readFileSync(path,'utf8'))
 const report=trainCohort(rows,simulated?'simulation':launch!)
 // Synthetic results are diagnostics only. Never ship a new model automatically.
 console.log(JSON.stringify({...report,source:simulated?'simulation':'export',learned:simulated?{}:report.learned},null,2))
}
if(process.argv[1]?.endsWith('brain-train.ts'))main().catch(e=>{console.error(e.message);process.exitCode=1})
