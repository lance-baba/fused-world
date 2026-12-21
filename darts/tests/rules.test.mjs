import test from 'node:test';
import assert from 'node:assert/strict';
import {hit,TAU,radii,scores,defaultConfig,totals,rank,trajectory,valid,omega} from '../rules.js';

test('every option at a range of clockwise angles, across the zero seam',()=>{
 for(let n=2;n<=12;n++)for(let j=0;j<n;j++)for(let p=-7;p<8;p+=.121)for(let f of [-.4999,0,.4999]){
  const a=p+TAU*(j+f)/n;
  assert.equal(hit(.57*Math.sin(a),.57*Math.cos(a),p,n).slot,j);
 }
});
test('all 20 numbers, doubles, triples, bulls and misses',()=>{
 for(let j=0;j<20;j++){
   const a=j*TAU/20+.6;
   for(const [r,m] of [[.27,1],[.39,3],[.58,1],[.78,2]])assert.equal(hit(r*Math.sin(a),r*Math.cos(a),.6,8).score,scores[j]*m)
 }
 assert.equal(hit(0,0,0,8).score,50);assert.equal(hit(.06,0,0,8).score,25);
 assert.equal(hit(0,radii.out,0,8).score,40);assert.equal(hit(0,.806,0,8),null)
});
test('contact is calculated after flight, not when aiming',()=>{
 const a=-.36,x=Math.sin(a)*.5,y=Math.cos(a)*.5;
 assert.equal(hit(x,y,0,8).slot,0);
 assert.equal(hit(x,y,omega(1)*.32,8).slot,7);
 const start=[.2,-.16,8],target=[x,y];
 assert.deepEqual(trajectory(start,target,0,.3),start);
 assert.ok(trajectory(start,target,.5,.3)[1]>(y+start[1])/2);
 trajectory(start,target,1,.3).forEach((v,i)=>assert.ok(Math.abs(v-(target[i]||0))<1e-12))
});
test('round-robin score totals, closest tie break, config bounds',()=>{
 const list=[20,19,1,10,11,20].map((score,i)=>({score,dist:1-i*.05}));
 const ranks=totals(defaultConfig,list).sort(rank);
 assert.deepEqual(ranks.map(r=>r.points),[30,30,21]);assert.equal(ranks[0].i,1);
 assert.ok(valid(defaultConfig));assert.ok(!valid({...defaultConfig,options:['one']}));
 assert.ok(!valid({...defaultConfig,count:4}));
});

import {decision} from '../rules.js';
test('show the winning hit even when the final throw is different',()=>{
 const shots=[{score:20,dist:.3},{score:60,dist:.4},{score:9,dist:.6}];
 const d=decision(defaultConfig,shots);
 assert.equal(d.winner.i,1);assert.equal(d.best,shots[1]);
 const solo={...defaultConfig,count:1,rounds:3};
 assert.equal(decision(solo,shots).best,shots[1]);
})

import {orbit,seedMotion,sway,viewSize,spin,matchRings,wrap} from '../rules.js';

test('random sight always in scoring zone with forward motion and full coverage',()=>{
 for(const v of [0,.25,.53,.71,.94]){
  const seed=seedMotion(()=>v),slots=new Set();
  let prev;
  for(let i=0;i<600;i++){
   const [x,y]=orbit(i/60,seed),angle=Math.atan2(x,y);
   const shot=hit(x,y,i*.32/60,12,'random');
   assert.ok(shot&&shot.dist>.23);
   slots.add(shot.slot);
   if(i)assert.ok(wrap(angle-prev)>.6&&wrap(angle-prev)<3.1);
   prev=angle;
  }
  assert.equal(slots.size,12)
 }
});
test('standard board measures and angular projection from oche',()=>{
 const c={...defaultConfig,style:'match'};
 assert.equal(spin(c),0);assert.equal(spin({...c,matchSpeed:2}),omega(2));
 for(const [mm,points] of [[6,50],[7,25],[16,20],[100,60],[108,20],[162,40],[170,40],[171,null]])
  assert.equal(hit(0,mm/225.5,0,8,c.style)?.score??null,points);
 assert.ok(matchRings.out<radii.out);
 for(const cm of [25,35,60]){
   const v=viewSize(1440,900,{cm,px:100});
   assert.ok(!v.limited&&Math.abs(v.diameter*3/100/cm-451/2370)<1e-8)
 }
 assert.equal(viewSize(320,600,{cm:110,px:220}).limited,true)
});
test('tremor continuous and fatigue grows over a long hold',()=>{
 const seed=seedMotion(()=>.33);
 let early=0,late=0,prev;
 for(let i=0;i<600;i++){
  const p=sway(i/60,seed),r=Math.hypot(...p);
  assert.ok(r<.182);
  if(i<120)early+=r;
  if(i>=480)late+=r;
  if(prev)assert.ok(Math.hypot(p[0]-prev[0],p[1]-prev[1])<.03);
  prev=p
 }
 assert.ok(late>1.6*early)
})

import {distance,oche,scoreLabel,framing,closeDuration,closeProgress} from '../rules.js';
test('angular speed is ten times the v0.2.0 orbit for each phase, board spin stays unchanged',()=>{
 const seed=[.2,1.5,2.1,3.4,4.1,5.8], [,b,c,,,f]=seed;
 const old=t=>t*(TAU*1.72+.8*Math.sin(f))+1.05*Math.sin(t*3.8+b)+.29*Math.sin(t*7+c);
 for(let i=1;i<=600;i++){
  const start=(i-1)/60,end=i/60;
  const angle=t=>Math.atan2(...orbit(t,seed));
  assert.ok(Math.abs(wrap(angle(end)-angle(start))-10*(old(end)-old(start)))<1e-10);
 }
 assert.equal(spin(defaultConfig),.32)
});
test('only the fixed target gets the longer throw and corrected projection',()=>{
 const c={...defaultConfig,style:'match'};
 assert.equal(distance(c),3);assert.equal(distance({...c,range:oche}),oche);
 assert.equal(distance({...c,matchSpeed:0}),oche);assert.equal(distance(defaultConfig),oche);
 assert.ok(!valid({...c,range:0}));
 for(const cal of [null,{px:100,cm:35}]){
   const d=metres=>viewSize(393,852,cal,metres).diameter;
   assert.ok(Math.abs(d(3)/d(oche)-.79)<1e-10)
 }
});
test('impact close-up targets actual scoring point and pulls back on time',()=>{
 for(const kind of ['random','match']){
  for(const [r,name] of [[0,'红心'],[.045,'绿心'],[.22,'20 区 · 单倍'],[kind==='match'?.455:.38,'20 区 · 三倍'],[kind==='match'?.74:.79,'20 区 · 双倍']]){
   assert.equal(scoreLabel(hit(0,r,0,8,kind),kind),name)
  }
 }
 for(const half of [1.6,3,4.25]){
  const frame=t=>framing(half,{to:[-.43,.5],focus:closeProgress(t)});
  assert.equal(frame(0).zoom,1);assert.deepEqual(frame(closeDuration),frame(0));
  assert.ok(frame(.27).zoom>2);
  assert.equal(frame(.27).x,-.43);assert.equal(frame(.27).y,.5);
  assert.deepEqual(frame(.3),frame(1.4))
 }
});
