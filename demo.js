import {record,cue} from './experiments/basin-001/replay.js'
for(const style of ['quick','curious']){
 const run=record(42,style,60)
 const key=run.events.filter(e=>e.type!=='water')
 console.log(JSON.stringify({style,firstActions:run.inputs.slice(0,3),site:run.state.site,story:cue(run.events,key.map(e=>e.id),60)}))
}
