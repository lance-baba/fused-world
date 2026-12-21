let ctx,master,on=true;
export function soundEnabled(flag){
 on=flag;if(ctx)master.gain.setTargetAtTime(+flag,ctx.currentTime,.03)
}
export function unlock(){
 try{
   if(!on)return;
   if(!ctx){ctx=new AudioContext();master=ctx.createGain();master.connect(ctx.destination);setTimeout(room,450);setInterval(room,3200)}
   if(ctx.state!=='running')ctx.resume().catch(()=>{});
 }catch{}
}
function tap(freq,end,dt,vol,delay=0,type='sine'){
 const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+delay;
 o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+dt);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.006);
 g.gain.exponentialRampToValueAtTime(.0001,t+dt);o.connect(g).connect(master);o.start(t);o.stop(t+dt);
}
function noise(length,vol,cut,end){
 const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*length),ctx.sampleRate),x=b.getChannelData(0);
 for(let j=0;j<x.length;j++)x[j]=(Math.random()*2-1)*vol*(1-j/x.length)**2;
 const s=ctx.createBufferSource(),f=ctx.createBiquadFilter();s.buffer=b;f.type='bandpass';
 f.frequency.value=cut;f.frequency.exponentialRampToValueAtTime(end,ctx.currentTime+length);s.connect(f).connect(master);s.start()
}
export function cue(id){
 if(!ctx||!on)return;
 if(id==='throw'){noise(.32,.55,1300,5000);return}
 if(id==='hit'||id==='miss'){
   noise(.105,.95,2700,300);tap(185,54,.19,.38);tap(610,290,.09,.11,.018);
   if(id==='hit')tap(1880,1880,.36,.035,.03);return
 }
 if(id==='win'){[392,493.88,587.33,783.99].forEach((f,i)=>{tap(f,f,1.3,.13,i*.1);tap(f*2.01,f*2.01,.64,.035,i*.1)});return}
 tap(900,470,.06,.05);
}

// Low-level lounge ambience, with independent timing so that a paused
// tab never queues a backlog of sounds. Original electric-piano voicings.
const chords=[[38,53,57,60,64],[43,53,59,62,69],[36,52,55,59,62],[45,55,58,61,64],
 [38,53,57,60,67],[43,53,57,59,64],[40,52,55,59,62],[45,55,57,60,64]];
let bar=0;
function room(){
 if(!ctx||ctx.state!=='running'||!on||document.hidden)return;
 const [bass,...keys]=chords[bar%chords.length],hz=n=>440*2**((n-69)/12);
 const off=bar%2?.44:0;
 tap(hz(bass),hz(bass),2.5,.046);
 tap(hz(bass+7),hz(bass+7),1.7,.023,1.68);
 keys.forEach((note,i)=>{
   const f=hz(note);
   tap(f,f,3.4,.019,off+i*.025);
   tap(f*2.003,f*2.003,1.15,.004,off+i*.025)
 });
 if(bar%3===1){tap(2360,2360,.8,.008,.82);tap(2380,2380,.52,.004,.93)}
 bar++;
}
document.addEventListener('visibilitychange',()=>{
 if(!ctx)return;
 if(document.hidden)ctx.suspend().catch(()=>{});else if(on)ctx.resume().catch(()=>{})
});
