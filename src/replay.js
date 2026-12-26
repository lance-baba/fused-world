import {start,observe,step} from './world.js'
import {choose} from './player.js'
export function record(seed,style,count) {
  let state=start(seed)
  const inputs=[],events=[],snapshots=[state]
  for(let i=0;i<count;i++) {
    const action=choose(observe(state),style)
    const result=step(state,action)
    state=result.state
    inputs.push(action);events.push(...result.events)
    if(state.tick%20===0)snapshots.push(state)
  }
  return {inputs,events,snapshots,state}
}
export function replay(snapshot,inputs,end=inputs.length) {
  if(!Number.isInteger(end)||end<snapshot.tick||end>inputs.length)throw Error('invalid tick')
  let state=structuredClone(snapshot)
  const events=[]
  for(const action of inputs.slice(state.tick,end)){
    const result=step(state,action)
    state=result.state;events.push(...result.events)
  }
  return {state,events}
}
// In this fixture all emitted events are visible. Only observations up to
// the cut can be used for a first-person commentary cue.
export function cue(events,ids,cut) {
  const facts=ids.map(id=>events.find(e=>e.id===id && e.tick<=cut))
  if(!ids.length||facts.some(e=>!e))throw Error('unsupported cue')
  return structuredClone({cut,facts})
}
