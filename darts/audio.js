import {sequence,period,player} from './score.js';
let ctx,fx,music,duck,noiseBuffer,play,origin=0,index=0,nextGlass=0;
let effectsOn=true,musicOn=true;
const events=sequence();
function fade(node,value,time=.035){
 node.gain.cancelScheduledValues(ctx.currentTime);
 node.gain.setTargetAtTime(value,ctx.currentTime,time)
}
export function soundEnabled(effects,tune){
 effectsOn=effects;musicOn=tune;
 if(!ctx)return;
 fade(fx,+effectsOn);fade(music,musicOn?.8:0);
}
function room(dest){
 // Short, asymmetric early reflections from wooden walls.
 for(const [delay,pan,level] of [[.039,-.64,.14],[.061,.53,.105],[.101,-.28,.068]]){
   const line=ctx.createDelay(),p=ctx.createStereoPanner(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();
   line.delayTime.value=delay;p.pan.value=pan;gain.gain.value=level;filter.frequency.value=3700;
   dest.connect(line).connect(filter).connect(gain).connect(p).connect(ctx.destination)
 }
}
function setup(){
 ctx=new AudioContext({latencyHint:'interactive'});
 const mix=ctx.createDynamicsCompressor();
 mix.threshold.value=-9;mix.knee.value=8;mix.ratio.value=5;mix.attack.value=.003;mix.release.value=.18;
 fx=ctx.createGain();music=ctx.createGain();duck=ctx.createGain();
 fx.gain.value=+effectsOn;music.gain.value=musicOn?.8:0;
 fx.connect(mix);music.connect(duck).connect(mix);mix.connect(ctx.destination);room(mix);
 noiseBuffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
 const a=noiseBuffer.getChannelData(0);
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
 nextGlass=ctx.currentTime+5;
 setInterval(schedule,120)
}
export function unlock(){
 if(!effectsOn&&!musicOn)return;
 try{
   if(!ctx)setup();
   if(ctx.state!=='running')ctx.resume().catch(()=>{});
   schedule()
 }catch{}
}
function schedule(){
 if(!ctx||ctx.state!=='running'||document.hidden)return;
 const now=ctx.currentTime;
 if(musicOn){
   if(!play)play=player(ctx,music);
   if(!origin){origin=now+.08;index=0}
   // Use the audio clock. A stalled renderer must never fire missed beats at once.
   if(now>origin+period){origin+=Math.floor((now-origin)/period)*period;index=0}
   while(origin+events[index].time<now+.55){
     const e=events[index++],at=origin+e.time;
     if(at>=now-.012)play(e,at);
     if(index===events.length){origin+=period;index=0}
   }
 }
 if(effectsOn&&now>nextGlass){
   nextGlass=now+9+Math.random()*9;
   const pan=Math.random()<.5?-.76:.78;
   for(const at of [0,.144]){
     note(1675,1666,.32,.009,at,pan);
     note(3528,3524,.29,.004,at+.004,pan);
     rustle(.06,.037,4900,2700,at,pan)
   }
 }
}
function route(source,volume,at,duration,pan,attack){
 const g=ctx.createGain(),p=ctx.createStereoPanner();p.pan.value=pan;
 g.gain.setValueAtTime(0,at);
 g.gain.linearRampToValueAtTime(volume,at+attack);
 g.gain.exponentialRampToValueAtTime(.00001,at+duration);
 source.connect(g).connect(p).connect(fx)
}
function note(freq,end,duration,volume,delay=0,pan=0,attack=.002){
 const source=ctx.createOscillator(),at=ctx.currentTime+delay;
 source.frequency.setValueAtTime(freq,at);source.frequency.exponentialRampToValueAtTime(end,at+duration);
 route(source,volume,at,duration,pan,attack);source.start(at);source.stop(at+duration)
}
function rustle(duration,v,cut,end,delay=0,pan=0,attack=.003,q=.72){
 const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),at=ctx.currentTime+delay;
 s.buffer=noiseBuffer;f.type='bandpass';f.Q.value=q;
 f.frequency.setValueAtTime(cut,at);f.frequency.exponentialRampToValueAtTime(end,at+duration);
 s.connect(f);route(f,v,at,duration,pan,attack);s.start(at,Math.random()*(1-duration),duration)
}
function under(level,seconds){
 const t=ctx.currentTime;
 fade(duck,level,.024);duck.gain.setTargetAtTime(1,t+seconds,.21)
}
export function cue(id,shot){
 if(!ctx||!effectsOn||document.hidden)return;
 if(id==='lift'){
   rustle(.27,.15,560,1850,0,.43,.086);
   rustle(.174,.058,1840,640,.105,.4,.028);
   note(1440,1150,.096,.015,.161,.38);
 }else if(id==='throw'){
   under(.58,.4);
   rustle(.19,.35,810,4800,0,.34,.046);
   rustle(.23,.23,3970,610,.035,.08,.035,1.66);
   rustle(.184,.29,575,215,.045,0,.06)
 }else if(id==='hit'||id==='miss'){
   const x=(shot?.x||0)*.61;
   const bright=shot&&(shot.mult===3||shot.score>=25);
   const pitch=1+(Math.random()-.5)*.09;
   under(.35,.41);
   if(!shot){
     rustle(.19,.7,1340,280);note(330,138,.22,.34);
     note(416,382,.24,.14,.01);rustle(.24,.2,2050,300,.18,.4);
     return
   }
   // Point biting into sisal, body thump, spring of steel and the flight flex.
   rustle(.071,.94,4320,870,0,x,.001);
   rustle(.165,.78,1600,220,.005,x);
   note(203*pitch,69,.218,.49,.001,x);
   note(394*pitch,288,.15,.18,.005,x);
   note(948*pitch,821,.113,.071,.012,x);
   note(2280*pitch,2210,.32,.022,.019,x);
   rustle(.082,.118,3280,1500,.052,x);
   if(bright){
     [698.46,1046.5,1396.91].forEach((f,i)=>note(f,f,.75,.055,.092+i*.069,x,.007))
   }
 }else if(id==='clap'||id==='bravo'){
   const pan=id==='clap'?.69:-.62;
   for(const at of [0,.009,.021]){
     rustle(.081,.44,1460+Math.random()*750,660,at,pan,.001,1.1);
     rustle(.106,.23,3400,1500,at+.004,pan)
   }
   rustle(.36,.21,1030,790,.019,pan,.018);
   note(785,480,.13,.057,.002,pan)
 }else if(id==='win'){
   [349.23,440,523.25,659.25,783.99].forEach((f,i)=>{
     note(f,f,1.28,.081,i*.082,-.28+.12*i,.008);
     note(f*2.004,f*2.004,.51,.024,i*.082,0)
   })
 }else{
   note(770,403,.088,.058);rustle(.066,.13,2490,1290)
 }
}
document.addEventListener('visibilitychange',()=>{
 if(!ctx)return;
 if(document.hidden)ctx.suspend().catch(()=>{});else unlock()
});
