// A single gesture-unlocked graph. Both the theme and the landscape use
// the audio clock. No timers per animal and no audio work in the render loop.
function createSoundscape(){
  const enabled={music:false,effects:false},volume=el('volume');
  let ctx,master,score,fx,air,filter,noise,wind,water,foam,rain,canopy,drift;
  let next=0,bar=0,timer,last=-1,call=0,drip=0,rustle=0,duck=0,habitat,breakAt=0;
  const random=Math.random;
  function gain(to,v=0){
    const g=ctx.createGain();g.gain.value=v;g.connect(to);return g;
  }
  const target=(param,v,time=.1)=>param.setTargetAtTime(v,ctx.currentTime,time);
  function stereo(to,x){
    const p=ctx.createStereoPanner();p.pan.value=x;p.connect(to);return p;
  }
  function layer(q){
    const a=ctx.createBufferSource(),f=ctx.createBiquadFilter(),p=stereo(air,0),g=gain(p);
    a.buffer=noise;a.loop=true;f.type=q?'bandpass':'lowpass';f.Q.value=q||.58;
    a.connect(f);f.connect(g);a.start(0,random()*4);
    return (amp,hz,x=0)=>{
      target(g.gain,amp,.18);target(f.frequency,hz);target(p.pan,x);
    };
  }
  function voice(hz,end,amp,len,delay=0,to=fx,hiss=false){
    const t=ctx.currentTime+delay,g=gain(to);
    const a=hiss?ctx.createBufferSource():ctx.createOscillator();
    const f=hiss?ctx.createBiquadFilter():a;
    if(hiss){a.buffer=noise;a.connect(f);f.Q.value=.32}
    f.frequency.setValueAtTime(hz,t);f.frequency.exponentialRampToValueAtTime(end,t+len);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+min(.011,len*.21));
    g.gain.exponentialRampToValueAtTime(.00001,t+len);
    f.connect(g);
    if(hiss)a.start(t,random()*3);else a.start(t);
    a.stop(t+len+.01);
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
    const safety=ctx.createDynamicsCompressor();
    safety.threshold.value=-8;safety.knee.value=5;safety.ratio.value=10;
    safety.connect(ctx.destination);master=gain(safety,+volume.value/100);
    filter=ctx.createBiquadFilter();filter.frequency.value=16000;filter.connect(master);
    score=gain(filter);fx=gain(filter);air=gain(fx);
    noise=ctx.createBuffer(1,4*ctx.sampleRate,ctx.sampleRate);
    const data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=random()*2-1;
    wind=layer(0);water=layer(.74);foam=layer(.62);canopy=layer(.83);rain=layer(.54);drift=layer(.79);
    ctx.onstatechange=()=>{if(ctx.state==='running')schedule()};
  }
  function mute(){
    if(ctx&&last>=0){target(air.gain,0,.026);last=-1}
  }
  function sync(){
    if(!ctx)return;
    clearInterval(timer);mute();
    target(score.gain,+enabled.music,.04);target(fx.gain,+enabled.effects,.02);
    if(!enabled.effects)target(filter.frequency,16000);
    if(document.hidden||!enabled.music&&!enabled.effects){ctx.suspend();return}
    ctx.resume().catch(()=>{});
    if(enabled.music){schedule();timer=setInterval(schedule,160)}
  }
  function toggle(id){
    const b=el(id);
    try{if(!ctx)init()}catch{b.textContent='声音不可用';return}
    enabled[id]=!enabled[id];
    b.classList.toggle('on',enabled[id]);b.setAttribute('aria-pressed',String(enabled[id]));
    b.textContent=(id==='music'?'音乐':'音效')+' · '+(enabled[id]?'开':'关');
    sync();
  }
  let auto=true;
  try{
    auto=localStorage.getItem('windvale-fx')!=='off';
    volume.value=localStorage.getItem('windvale-volume')??volume.value;
  }catch{}
  el('music').onclick=()=>toggle('music');
  el('effects').onclick=()=>{
    auto=false;toggle('effects');
    try{localStorage.setItem('windvale-fx',enabled.effects?'on':'off')}catch{}
  };
  function unlock(e){
    if(paused||document.hidden||e.type==='keydown'&&!/^(Key[WASD]|Arrow.+|Space)$/.test(e.code))return;
    if(auto){auto=false;toggle('effects')}
    else if(ctx&&ctx.state!=='running'&&(enabled.effects||enabled.music))sync();
  }
  for(const key of ['pointerup','touchend','keydown'])window.addEventListener(key,unlock,true);
  volume.onchange=()=>{try{localStorage.setItem('windvale-volume',volume.value)}catch{}};
  volume.oninput=()=>{if(ctx)target(master.gain,+volume.value/100,.025)};
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',()=>ctx?.suspend());
  window.addEventListener('pageshow',sync);
  function cue(kind){
    if(!enabled.effects||ctx.state!=='running')return;
    const t=ctx.currentTime,wet=kind==='water'||kind==='splash',wood=kind==='wood',rock=kind==='stone';
    if(kind==='wing'){
      for(const side of [-1,1])voice(2350,146,.32,.49,.05*(side+1),stereo(fx,.62*side),true);
    }else if(kind==='bite'){
      duck=t+.76;target(air.gain,.21,.021);
      voice(540,790,.16,.19);voice(1030,1190,.091,.25,.085);
    }else if(kind==='reel'){
      for(let i=0;i<3;i++)voice(1700,410,.21,.041,i*.039,fx,true);
    }else{
      const h=wet?3600:wood?980:rock?2300:kind==='sand'?740:1460;
      voice(h*(.8+.35*random()),170,wet?.38:.45,kind==='splash'?.56:wet?.27:.17,0,fx,true);
      if(wood||rock)voice((wood?159:214)+19*random(),wood?98:86,.109,wood?.17:.094);
      else if(wet)voice(350+random()*290,1190,.042,.103,.034);
      else voice(kind==='grass'?3600:1340,490,.106,.19,.047,fx,true);
      if(rock&&(underVault(s.x,s.z)||underHill(s.x,s.y,s.z)))voice(208,112,.055,.23,.12);
    }
  }
  function listen(p,c){
    if(ctx?.state!=='running'||!enabled.effects){mute();return}
    const t=ctx.currentTime;
    if(t-last<.068)return;
    last=t;
    const {x,y,z}=p,r=uniforms.weather.value.x,night=uniforms.evening.value>.55;
    const cave=underHill(x,y,z)||underVault(x,z)&&y<vaultTop(z);
    const inn=atShop(),open=cave?.08:p.diving?.16:inn&&z<inn.z+2.08*inn.k?.24:1;
    target(filter.frequency,p.diving?630:16000);
    target(air.gain,t<duck?.21:1);
    const m=c.matrixWorld.elements;
    const pan=(u,v)=>.89*(u*m[0]+v*m[2])/max(1,hypot(u,v));
    // Distance-weighted shoreline samples avoid hard left/right switches.
    let X=0,Z=0,w=0,d=36;
    if(y<27)for(let j=0;j<12;j++){
      const u=sin(j*PI/6),v=cos(j*PI/6);
      for(const h of [2,5,10,17,26])if(bed(x+u*h,z+v*h)<-.36){
        X+=u/h;Z+=v/h;w+=1/h;d=min(d,h);break;
      }
    }
    let side=pan(X/max(.01,w)*2,Z/max(.01,w)*2);
    const sea=hypot(x/68,(z+24)/61)>1,swell=(.5+.5*sin(t*1.06+.65*sin(t*.48)))**2;
    let level=open*(1-sstepGL(1,31,hypot(d,y)))*(sea?.19+.17*swell:.072+.036*swell);
    let hz=sea?365:850,lace=sea?.24:.095;
    function flow(u,v,h,amp,f){
      const a=amp*exp(-hypot(u-x,v-z,h-y)/10);
      if(a>level){level=a;side=pan(u-x,v-z);hz=f;lace=.29}
    }
    const b=clamp(x,-109,-82),q=clamp(z,-78,-55);
    flow(b,stream(b),bench(b),.25,970);
    flow(-41.5,-68.7,2.2,.17,1280);
    flow(streamPoint(0,q,0),q,channelBed(q),.29,1150);
    flow(-11.6,-52,1,.48,659);
    water(level,hz,side);foam(level*lace*(.64+.36*sin(t*1.1-1)),2900,side*.78);
    const gust=.62+.24*sin(.84*t)+.14*sin(t*1.97);
    const speed=p.draft?1:p.glide?.3+.7*sstepGL(6,21,p.dip>.01?10.6+9.5*p.dip:p.airspeed):0;
    wind(.105+open*(.17*r+.24*speed+.12*gust*sstepGL(24,65,y)),p.diving?180:340+460*speed);
    // Offset the diffuse canopy and rain from the direct source.
    rain(open*r*(.048+.016*gust),3870,.57);
    drift(open*(r*.047+.018*gust+speed*.059),970+2160*r,-.68);
    if(t>breakAt&&open===1){
      for(const a of world.leaps)if(!a.hidden&&a.y<p.y+6){
        const d=hypot(a.x-x,a.y-y,a.z-z);
        if(d>24)continue;
        const out=stereo(air,pan(a.x-x,a.z-z));
        voice(3850,310,.31*exp(-d/11),.38,0,out,true);
        voice(480,1230,.054*exp(-d/11),.16,.053,out);
        breakAt=t+.74;break;
      }
    }
    let tree=null,dist=9;
    for(const a of world.traces.near){
      const n=hypot(a.x-x,a.y-y,a.z-z);
      if(n<dist){tree=a;dist=n}
    }
    const leaf=tree?pan(tree.x-x,tree.z-z):0;
    canopy(open*(speed*.116+(.046*gust+.035*r)*(1-dist/9)),2600+1100*gust,leaf);
    if(t>drip&&(level>.055||r>.25||cave)){
      const pitch=430+random()*960;
      voice(pitch,pitch*1.83,.013+level*.073,.084+random()*.106,0,stereo(air,r>.25?random()*1.7-.85:side));
      drip=t+.14+random()*(cave?2.2:r>.25?.26:.83);
    }
    if(open<1)return;
    if(t>rustle){
      rustle=t+.11;
      for(const a of [...world.deer,...world.rabbits,...world.warrens[3].rabbits]){
        if(a.mode!=='flee'&&a.mode!=='hop'&&a.mode!=='follow')continue;
        const n=hypot(a.x-x,a.z-z,bed(a.x,a.z)-y);
        if(n>10)continue;
        const out=stereo(air,pan(a.x-x,a.z-z));
        voice(1950,240,.31*(1-n/10),.19,0,out,true);
        voice(870,180,.14*(1-n/10),.12,.103,out,true);
        if(a.home&&a.slot!==undefined)voice(183,82,.086*(1-n/10),.135,.032,out);
        rustle=t+.23;break;
      }
    }
    const region=night?1:sea?2:tree?3:0;
    if(region!==habitat){habitat=region;call=t+.7}
    if(t<call||r>.52)return;
    let bird=null,range=25;
    for(const a of world.gulls.birds){
      const n=hypot(a.x-x,a.z-z,a.y-y);
      if(n<range){range=n;bird=a}
    }
    const gull=!night&&bird?.title==='海鸥';
    if(!tree&&!bird&&(sea||y>=37))return;
    const out=stereo(air,night?.49*sin(t):!bird?leaf:pan(bird.x-x,bird.z-z));
    const key=.91+.17*random(),amp=bird&&!night?.065*(1-range/27):.023;
    if(gull){
      voice(720*key,1190*key,amp,.26,0,out);
      voice(1170*key,605*key,amp*.83,.61,.145,out);
      voice(2240*key,1340*key,amp*.24,.49,.14,out);
    }else{
      const f=night?3930:bird?2380:[1890,2620,1330,990][gardenSeason()];
      for(let i=0;i<(night?5:3);i++)voice(f*key+i*61,f*key*(night?1.07:i===1?.8:1.38),amp,night?.058:.19,i*(night?.093:.162),out);
    }
    call=t+(night?1.2:3.7)+random()*(night?1.7:4);
  }
  return {enabled,listen,mute,cue,get context(){return ctx},get output(){return fx}};
}
