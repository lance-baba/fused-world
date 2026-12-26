import test from 'node:test'
import assert from 'node:assert/strict'
import {start,observe,step} from '../experiments/basin-001/world.js'
import {record,replay,cue} from '../experiments/basin-001/replay.js'
test('player projection and hidden plot',()=>{
 const w=start(42)
 assert.deepEqual(observe(w),observe(start(19)))
 assert.deepEqual(Object.keys(observe(w)).sort(),['plots','site','tick','water','wood'])
 observe(w).plots.push('ridge')
 assert.throws(()=>step(w,'ridge'))
 assert.throws(()=>step(w,'grant'))
 assert.throws(()=>step({...w,build:'old'},'wait'))
})
test('100 seeds, 2 players, 200 ticks, every saved checkpoint',()=>{
 for(let seed=1;seed<=100;seed++)for(const style of ['quick','curious']){
  const a=record(seed,style,200)
  assert.deepEqual(a,record(seed,style,200))
  for(const s of a.snapshots){
    const b=replay(JSON.parse(JSON.stringify(s)),a.inputs)
    assert.deepEqual(b.state,a.state)
    assert.deepEqual(b.events,a.events.filter(e=>e.tick>s.tick))
  }
 }
})
test('two choices share the weather and lead to different outcomes',()=>{
 const a=record(42,'quick',60), b=record(42,'curious',60)
 const water=r=>r.events.filter(e=>e.type==='water').map(e=>[e.tick,e.detail])
 assert.deepEqual(water(a),water(b))
 assert.equal(a.state.site,null);assert.equal(b.state.site,'ridge')
 assert.throws(()=>step(a.state,'bank'))
})
test('sample presentation at 30 and 60 fps, at 10 ticks/s',()=>{
 const a=record(42,'quick',60)
 for(const fps of [30,60]){
  for(let f=0;f<=fps*6;f++){
   const tick=Math.floor(f*10/fps)
   const sample=replay(a.snapshots[Math.floor(tick/20)],a.inputs,tick)
   sample.state.site='camera'
  }
  assert.deepEqual(a,record(42,'quick',60))
 }
})
test('no fabricated or future evidence',()=>{
 const {events}=record(42,'quick',60)
 const e=events.find(e=>e.type==='flood')
 assert.throws(()=>cue(events,[e.id],e.tick-1))
 assert.throws(()=>cue(events,['fake'],60))
 assert.deepEqual(cue(events,[e.id],e.tick).facts,[e])
})
