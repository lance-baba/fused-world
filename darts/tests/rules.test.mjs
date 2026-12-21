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
