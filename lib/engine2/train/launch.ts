// Both the export tool and the server use the same explicit launch instant.
export function launchTime(value?:string) {
 if(!value || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(value))return null
 const t=Date.parse(value)
 return Number.isFinite(t)?t:null
}

export function publicRun(started:unknown,launch:string|undefined) {
 const after=launchTime(launch)
 return after!==null && typeof started==='number' && Number.isFinite(started) && started>=after
}
