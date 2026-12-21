import test from 'node:test';
import assert from 'node:assert/strict';
import {armPose,windup,riseTime,response,audience} from '../motion.js';
import {sequence,period,beat} from '../score.js';

test('the same release pose follows a tap, short drag or held aim',()=>{
 const launch=armPose(1,.19,0);
 for(const time of [0,.05,.18,.32,1.6]){
   const w=windup(time);
   assert.ok(Math.abs(w.duration-(.19+Math.max(0,riseTime-time)))<1e-10);
   const last=armPose(time+w.duration,.19,-1);
   assert.equal(last.frame,-1);
   assert.deepEqual({...last,frame:0},launch)
 }
 assert.equal(armPose(0,0,-1).y,0);
 assert.ok(armPose(.32,0,-1).y<-32);
 assert.deepEqual([0,.05,.1,.16].map(t=>armPose(1,.19,t).frame),[0,1,2,3]);
 assert.equal(armPose(1,.19,.32).opacity,0)
});
test('different acting beats for misses, ordinary hits, applause and cheers',()=>{
 for(const [s,label,claps] of [[null,'miss',0],[{score:6,mult:1},'nod',0],[{score:18,mult:1},'applause',2],[{score:60,mult:3},'cheer',4]]){
   assert.equal(response(s),label);
   const frames=Array.from({length:130},(_,i)=>audience(label,i/60));
   assert.equal(frames.filter((f,i)=>f.right===4&&frames[i-1].right!==4).length,claps);
   assert.deepEqual(frames.at(-1),{left:0,right:0,end:true});
   for(const side of ['left','right'])assert.ok(new Set(frames.map(f=>f[side])).size>1)
 }
});
test('complete 32-bar score fits the loop, with a bridge and stereo percussion',()=>{
 const events=sequence();
 assert.equal(period,32*4*beat);
 assert.equal(events.length,897);
 assert.ok(events.every((e,i)=>e.time>=0&&e.time<period&&e.duration>0&&(!i||e.time>=events[i-1].time)));
 assert.deepEqual([...new Set(events.map(e=>e.voice))].sort(),['bass','brush','keys','kick','ride','vibes']);
 const bridge=events.filter(e=>e.time>=period*.5&&e.time<period*.75);
 assert.ok(bridge.some(e=>e.voice==='keys')&&!bridge.some(e=>e.voice==='vibes'))
})
