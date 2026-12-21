// Time in seconds. The target is latched before the forearm starts moving.
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>(x=clamp(x),x*x*(3-2*x));
export const riseTime=.32;
export function windup(held){
 const remaining=Math.max(0,riseTime-held);
 return {remaining,duration:remaining+.19,elapsed:0}
}
export function armPose(held,cast,flight,aim=[0,0]){
 const rise=ease(held/riseTime);
 const pull=ease(cast/.095),snap=ease((cast-.095)/.095);
 const extend=ease(flight/.115),drop=ease((flight-.104)/.22);
 const frame=flight<0?-1:flight<.039?0:flight<.081?1:flight<.136?2:3;
 const [x,y]=aim;
 return {
   frame,
   // Rotation about the wrist, with a short backswing and deceleration after release.
   x:rise*(-4+6*x)+pull*7-snap*14-extend*4+drop*8,
   y:rise*(-38-9*y)-pull*5-snap*15+extend*3+drop*56,
   roll:rise*5+pull*6-snap*13-extend*5-drop*12,
   scale:1+rise*.09+pull*.045-snap*.145-extend*.05,
   opacity:1-ease((flight-.166)/.15)
 }
}
export function response(shot){
 if(!shot)return 'miss';
 if(shot.score>=40||shot.score===25||shot.mult===3)return 'cheer';
 return shot.score>=15||shot.mult===2?'applause':'nod'
}
// The two spectators have different anticipation and recovery beats. Frame 4
// of the right-hand sequence is the instant the palms meet.
const clips={
 miss:[[1,1,0],[1,5,5,5,1,0]],
 nod:[[1,2,5,5,5,1,0],[1,2,2,1,0]],
 applause:[[1,2,5,5,5,2,1,0],[2,3,4,3,4,3,1,0]],
 cheer:[[2,3,4,4,3,4,4,3,5,2,1,0],[2,3,4,3,4,3,4,3,4,3,2,1,0]]
};
export function audience(kind,t){
 const [left,right]=clips[kind],beat=.124;
 const i=Math.max(0,Math.floor(t/beat)),j=Math.max(0,Math.floor((t-.062)/beat));
 return {left:left[i]||0,right:right[j]||0,end:i>=left.length&&j>=right.length}
}
export function actors(root,cue){
 const hand=root.querySelector('#hand'),people=[root.querySelector('#left'),root.querySelector('#right')];
 let kind=null,elapsed=0,previous=0;
 const offsets=[[0,21,21,8,18,14],[0,-24,-9,-10,0,-12]];
 function pose(side,f){
   const el=people[side];
   if(el.dataset.pose===String(f))return;
   el.dataset.pose=f;el.style.backgroundPosition=(f%3)*50+'% '+(f>2?100:0)+'%';
   el.style.marginLeft='calc(var(--actor) * '+offsets[side][f]/512+')'
 }
 function reset(){
   kind=null;previous=0;delete root.dataset.reaction;pose(0,0);pose(1,0)
 }
 function watch(t){
   pose(0,t>.11?1:0);pose(1,t>.21?1:0)
 }
 function react(shot){
   elapsed=0;kind=response(shot);root.dataset.reaction=kind;
   previous=1;pose(0,1);pose(1,1);
   if(kind==='cheer')cue('bravo')
 }
 function tick(dt){
   if(!kind)return;
   elapsed+=dt;
   const {left,right,end}=audience(kind,elapsed);
   pose(0,left);pose(1,right);
   if(right===4&&previous!==4)cue('clap');
   previous=right;
   if(end)reset()
 }
 function move(p){
   hand.dataset.frame=p.frame;
   hand.style.transform='translate3d('+p.x+'%,'+p.y+'%,0) rotate('+p.roll+'deg) scale('+p.scale+')';
   hand.style.opacity=p.opacity;
   if(p.frame>=0)hand.querySelector('.open').style.backgroundPosition=(p.frame%2)*100+'% '+(p.frame>=2?100:0)+'%'
 }
 function rest(){
   hand.removeAttribute('style');delete hand.dataset.frame
 }
 return {move,rest,watch,tick,react,reset}
}
