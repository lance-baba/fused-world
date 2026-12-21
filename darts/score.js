// 金色余韵 · Afterglow. 32 bars in F, swung eighths, A A' B A''.
// Each line holds a walking bass, compact piano voicing and eight lead slots.
// Zero is a rest, -1 sustains. The bridge passes the tune from vibes to keys.
const chart=[
 [[41,48,45,44],[52,57,60,67],[0,60,65,-1,69,72,76,-1]],
 [[43,50,53,49],[53,57,58,62],[74,-1,-1,70,69,-1,65,67]],
 [[36,43,46,40],[52,58,62,69],[64,-1,62,64,67,-1,69,70]],
 [[41,45,43,44],[52,57,60,65],[69,-1,-1,-1,0,65,64,60]],
 [[45,52,48,49],[55,59,60,64],[67,-1,64,60,59,60,64,67]],
 [[38,45,48,44],[54,60,63,69],[69,-1,-1,66,63,-1,60,0]],
 [[43,50,46,37],[53,57,58,62],[62,65,69,70,74,-1,69,65]],
 [[36,43,46,40],[52,58,61,67],[67,-1,-1,-1,0,0,60,64]],
 [[41,48,52,44],[52,57,60,67],[65,-1,69,72,76,-1,79,-1]],
 [[43,50,46,37],[53,57,58,62],[77,-1,74,70,69,70,74,-1]],
 [[36,40,43,46],[52,58,62,69],[76,-1,-1,74,72,70,69,67]],
 [[41,45,48,46],[52,57,60,65],[69,-1,-1,67,65,-1,-1,0]],
 [[45,48,52,39],[55,59,60,64],[0,64,67,72,71,-1,67,64]],
 [[38,45,42,44],[54,60,63,69],[66,-1,69,72,75,-1,-1,0]],
 [[43,50,53,47],[53,57,58,62],[74,-1,70,69,67,-1,65,62]],
 [[36,43,46,45],[52,58,62,69],[64,-1,-1,-1,0,60,62,64]],
 [[46,53,50,47],[53,57,62,65],[65,-1,-1,69,72,74,77,-1]],
 [[39,46,51,46],[55,61,65,70],[79,-1,77,73,70,-1,67,65]],
 [[45,52,50,47],[55,59,60,64],[64,-1,67,69,72,-1,-1,76]],
 [[38,45,48,44],[54,60,64,69],[74,-1,-1,72,69,66,64,62]],
 [[43,50,53,49],[53,57,58,62],[0,58,62,65,69,70,74,-1]],
 [[36,43,46,47],[52,58,62,69],[76,-1,74,70,69,67,64,62]],
 [[41,48,45,44],[52,57,60,65],[65,69,72,76,79,-1,76,72]],
 [[42,45,48,40],[54,57,60,63],[69,-1,66,63,60,-1,0,0]],
 [[41,45,48,44],[52,57,60,67],[0,60,65,-1,69,72,76,-1]],
 [[43,50,46,37],[53,57,58,62],[74,-1,-1,70,69,-1,65,67]],
 [[36,43,46,40],[52,58,62,69],[64,-1,62,64,67,69,70,74]],
 [[41,45,48,49],[52,57,60,65],[72,-1,69,67,65,-1,-1,0]],
 [[38,45,48,42],[54,60,64,69],[0,62,66,69,72,-1,76,-1]],
 [[43,50,46,37],[53,57,58,62],[74,70,69,67,65,-1,62,-1]],
 [[36,43,46,40],[52,58,62,69],[64,67,69,70,74,-1,72,70]],
 [[41,48,45,40],[52,57,60,67],[69,-1,67,65,-1,-1,0,0]]
];
export const beat=60/82,period=chart.length*4*beat;
export function sequence(){
 const events=[];
 const put=(time,voice,note,duration,level,pan)=>events.push({time:time*beat,voice,note,duration:duration*beat,level,pan});
 const swing=i=>Math.floor(i/2)+(i%2?.61:0);
 chart.forEach(([bass,keys,lead],bar)=>{
   const t=4*bar,bridge=bar>=16&&bar<24;
   const walk=bar>=8&&bar<28;
   bass.forEach((note,j)=>{
     if(walk||j%2===0)put(t+j,'bass',note,walk?.93:1.81,j%2?.135:.164,-.09);
     put(t+j+.012,'ride',60,j%2?.47:.35,j%2?.064:.043,.39);
     if(j%2)put(t+j+.61,'ride',64,.25,.036,.36);
     if(j===0||j===2)put(t+j,'kick',60,.43,j?.065:.105,0);
     else put(t+j+.018,'brush',60,.7,bar%8===7?.115:.081,-.33);
   });
   const comp=bar%4===3?[.01,2.62]:bar%2?[.6,2.02]:[.015,1.61,3.01];
   comp.forEach((off,i)=>keys.forEach((note,j)=>{
     if(i===2&&j===3)return;
     put(t+off+j*.012,'keys',note,i===0?1.37:.62,(.041-j*.002)*(i?.71:1),-.42+j*.114)
   }));
   lead.forEach((note,j)=>{
     if(note<=0)return;
     let k=j+1;while(lead[k]===-1)k++;
     put(t+swing(j)+.027,bridge?'keys':'vibes',note,swing(k)-swing(j)+.14,j%2?.066:.082,.17)
   })
 });
 return events.sort((a,b)=>a.time-b.time)
}

// Render the original instrument attacks once. The samples are reused by
// pitched buffer sources so that the score doesn't depend on graphics FPS.
export function instruments(ctx){
 const sr=24000,bank={};
 const {sin,PI,exp}=Math,tau=2*PI;
 let seed=4821;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2147483648)-1;
 function sample(voice,root,seconds,fn){
   const b=ctx.createBuffer(1,Math.ceil(sr*seconds),sr),a=b.getChannelData(0);
   const w=tau*440*2**((root-69)/12);
   for(let i=0;i<a.length;i++){
     const t=i/sr;
     a[i]=fn(t,w*t)*Math.min(1,(seconds-t)*28)
   }
   bank[voice]={b,root}
 }
 sample('keys',60,4,(t,p)=>{
   const tine=1.08*exp(-t*8)*sin(2.003*p)+.15*exp(-28*t)*sin(7.06*p);
   return (1-exp(-t*380))*(.68*sin(p+tine)*exp(-1.06*t)+.16*sin(2.004*p)*exp(-2.5*t)+.19*sin(1.003*p)*exp(-1.2*t)+.055*rand()*exp(-t*240))
 });
 sample('vibes',72,3.4,(t,p)=>(1-exp(-t*580))*(.79+.09*sin(tau*4.6*t))*
   (sin(p)*exp(-1.68*t)+.14*sin(p*4.012)*exp(-5.1*t)+.075*sin(p*9.18)*exp(-23*t)+.05*rand()*exp(-140*t)));
 sample('bass',43,2.85,(t,p)=>{
   const b=p+.095*(1-exp(-60*t));
   return (1-exp(-t*280))*(.61*sin(b)*exp(-1.95*t)+.39*sin(2.002*b)*exp(-3.1*t)+.28*sin(3.003*b)*exp(-4.9*t)+.18*sin(4.015*b)*exp(-8*t)+.16*rand()*exp(-t*85))
 });
 sample('kick',60,.4,(t,p)=>sin(p*.238+2.35*(1-exp(-t*60)))*exp(-15*t));
 let z=0;
 sample('brush',60,.59,(t,p)=>{
   z+=.47*(rand()-z);
   return (1-exp(-350*t))*(z*(1.5*exp(-t*19)+.31*exp(-t*3))+.31*sin(.73*p)*exp(-t*37))
 });
 sample('ride',60,.58,(t,p)=>{
   const h=rand(),diff=h-z;z=h;
   return (.23*diff+.13*sin(12.73*p)+.095*sin(18.67*p)+.072*sin(23.59*p))*(exp(-t*38)+.49*exp(-t*6))
 });
 return bank
}

export function player(ctx,dest){
 const bank=instruments(ctx);
 return (event,t)=>{
   const {voice,note,duration,level,pan}=event,{b,root}=bank[voice];
   const s=ctx.createBufferSource(),g=ctx.createGain(),p=ctx.createStereoPanner();
   s.buffer=b;s.playbackRate.value=2**((note-root)/12);p.pan.value=pan;
   g.gain.setValueAtTime(level,t);g.gain.setTargetAtTime(0,t+duration,voice==='bass'?.034:.086);
   s.connect(g).connect(p).connect(dest);s.start(t);s.stop(t+duration+.5)
 }
}
