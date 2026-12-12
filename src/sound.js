// Original 8-bar shore theme. Schedule on the audio clock so visual frame
// pacing never sets the tempo. No samples, downloads or autoplay.
function createSoundscape(){
  const $=id=>document.getElementById(id);
  let ctx,master,score,fx,filter,noise,wind,rain,sea,motor,next=0,bar=0,timer;
  const enabled={music:false,effects:false};
  const target=(p,v,t=.15)=>p.setTargetAtTime(v,ctx.currentTime,t);
  function gain(dest,v=0){
    const g=ctx.createGain();g.gain.value=v;g.connect(dest);return g;
  }
  function bed(type,hz,q){
    const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),out=gain(fx);
    src.buffer=noise;src.loop=true;
    f.type=type;f.frequency.value=hz;f.Q.value=q;
    src.connect(f);f.connect(out);src.start(0,Math.random()*2);return out.gain;
  }
  function note(midi,start,span,volume,type='sine'){
    const osc=ctx.createOscillator(),g=gain(score);
    osc.type=type;osc.frequency.value=440*2**((midi-69)/12);
    g.gain.setValueAtTime(0,start);
    g.gain.linearRampToValueAtTime(volume,start+.045);
    g.gain.exponentialRampToValueAtTime(.0001,start+span);
    osc.connect(g);osc.start(start);osc.stop(start+span+.05);
  }
  const chords=[[50,57,61,66],[45,52,59,64],[47,54,57,62],[43,50,57,59],
    [50,57,62,66],[42,49,57,61],[43,50,59,62],[45,52,57,62]];
  const tune=[[74,78,81,76],[73,71,69],[71,74,78,76],[74,71,69],
    [66,69,74,81],[78,76,73],[74,71,69,66],[64,69,73]];
  function schedule(){
    if(!enabled.music||ctx.state!=='running')return;
    const beat=60/74;
    if(next<ctx.currentTime)next=ctx.currentTime+.04;
    while(next<ctx.currentTime+.28){
      const i=bar%8;
      chords[i].forEach((n,j)=>note(n,next+j*beat*.5,3.7,j?.047:.077,'triangle'));
      tune[i].forEach((n,j)=>{
        const time=next+[0,1.5,2,3.5][j]*beat;
        note(n,time,2.6,.082);note(n+12,time,1.1,.016);note(n,time+beat*.75,1.8,.015);
      });
      next+=beat*4;bar++;
    }
  }
  function init(){
    ctx=new (window.AudioContext||window.webkitAudioContext)();
    master=gain(ctx.destination,+$('volume').value/100);
    filter=ctx.createBiquadFilter();filter.frequency.value=16000;filter.connect(master);
    score=gain(filter);fx=gain(filter);
    noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);
    const data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    wind=bed('lowpass',460,.55);sea=bed('bandpass',980,.68);rain=bed('highpass',3100,.61);
    const prop=ctx.createOscillator();prop.type='triangle';prop.frequency.value=83;
    const g=gain(fx);motor=g.gain;prop.connect(g);prop.start();
    ctx.onstatechange=()=>{if(ctx.state==='running')schedule()};
  }
  function sync(){
    if(!ctx)return;
    clearInterval(timer);
    const play=!document.hidden&&(enabled.music||enabled.effects);
    if(!play){ctx.suspend();return}
    if(enabled.effects){
      last=-1;
      target(wind,.11);
    }
    ctx.resume().catch(()=>{});
    target(score.gain,+enabled.music,.05);target(fx.gain,+enabled.effects,.05);
    if(enabled.music){schedule();timer=setInterval(schedule,160)}
  }
  for(const id of Object.keys(enabled)){
    const b=$(id);
    b.onclick=()=>{
      try{if(!ctx)init()}catch(e){b.textContent='声音不可用';return}
      enabled[id]=!enabled[id];
      b.classList.toggle('on',enabled[id]);b.setAttribute('aria-pressed',String(enabled[id]));
      b.textContent=(id==='music'?'音乐':'音效')+' · '+(enabled[id]?'开':'关');
      sync();
    };
  }
  $('volume').oninput=e=>{if(ctx)target(master.gain,+e.target.value/100,.04)};
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',()=>ctx?.suspend());
  window.addEventListener('pageshow',sync);
  function cue(kind){
    if(!enabled.effects||ctx.state!=='running')return;
    const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=gain(fx);
    const t=ctx.currentTime,wet=kind==='splash'||kind==='water',span=kind==='splash'?.67:wet?.27:kind==='grass'?.23:kind==='sand'?.19:.14;
    src.buffer=noise;f.type='lowpass';
    const cutoff=wet?3700:kind==='stone'?1750:kind==='sand'?540:kind==='grass'?1050:710;
    f.frequency.setValueAtTime(cutoff*(.84+.32*Math.random()),t);
    if(kind==='stone'){
      const tick=ctx.createOscillator(),level=gain(fx);
      tick.frequency.setValueAtTime(194+Math.random()*24,t);
      tick.frequency.exponentialRampToValueAtTime(76,t+.06);
      level.gain.setValueAtTime(.084,t);level.gain.exponentialRampToValueAtTime(.001,t+.095);
      tick.connect(level);tick.start(t);tick.stop(t+.1);
    }
    f.frequency.exponentialRampToValueAtTime(145,t+span);
    g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(wet?.36:.5,t+.012);
    g.gain.exponentialRampToValueAtTime(.001,t+span);
    src.connect(f);f.connect(g);src.start(t,Math.random()*2,span);
  }
  let last=-1;
  function update(p,weather,flying,hero){
    if(!ctx||ctx.state!=='running'||ctx.currentTime-last<.12)return;
    last=ctx.currentTime;
    target(filter.frequency,hero.diving?710:16000);
    if(!enabled.effects)return;
    const storm=weather==='rain',coast=hero.swimming?1:Math.exp(-Math.abs(p.z-15)/65)*Math.exp(-Math.abs(p.y)/45);
    target(wind,.1+(storm?.13:flying?.17:.01));
    target(rain,storm?.067:0);
    target(sea,coast*(.22+.12*Math.sin(last*.92)+.046*Math.sin(last*1.62)),.29);
    target(motor,flying?.094:0);
  }
  return {update,cue,enabled,get context(){return ctx}};
}
