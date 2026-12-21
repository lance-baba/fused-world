// A single gesture-unlocked graph. Both the theme and the landscape use
// the audio clock. No timers per animal and no audio work in the render loop.
function createSoundscape(){
  const enabled={music:false,effects:false},volume=el('volume');
  let ctx,master,score,fx,air,filter,noise,wind,water,foam,rain,canopy,drift;
  let song,room,echo,channel,zone,source,pending,bell=6,last=-1,call=0,drip=0,rustle=0,duck=0,habitat,breakAt=0;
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
  // Stream the score. Keep only the current field recording and its fading tail.
  const clip=k=>window.windvaleAudio?.[k]||'audio/'+k+'.mp3';
  let spare,choice,after=0,until=0,busy=false;
  function deck(v){
    const a=new Audio(clip('windward'));
    a.key='windward';a.loop=true;a.mix=gain(score,v);
    ctx.createMediaElementSource(a).connect(a.mix);
    return a;
  }
  function music(){
    if(!enabled.music||document.hidden){song?.pause();spare?.pause();return}
    if(!song){
      song=deck(1);spare=deck(0);
      // Unlock both elements during the same gesture on mobile.
      spare.play().then(()=>{if(!busy&&song.key==='windward')spare.pause()}).catch(()=>{});
    }
    song.play().catch(()=>{if(song.error&&enabled.music)toggle('music')});
  }
  // Keep a single musical foreground. Let short scenes resolve just once.
  let overlook=0,dark,scene,hold=0,still=0,X0=0,Z0=0,heard={},place,quiet=0,flutter=0;
  function conduct(p,t,r,night){
    const {x,y,z}=p;
    if(!still||p.air||p.swimming||hypot(x-X0,z-Z0)>.55){still=t;X0=x;Z0=z}
    const site=!p.air&&z< -195&&y>42&&abs(x+16)<30?'crown':
      hypot(x+38,z+68.8,y-3.37)<4?'stars':t-still>22&&hypot(x+15,z+54)<6?'reed':'';
    const event=(site!==place&&site)||(dark!=null&&dark!==night?(night?'ember':'dawn'):'');
    dark=night;place=site;
    if(event&&!p.glide&&r<=.55&&!(heard[event]>t)){
      heard[event]=t+125;scene=event;hold=t+14;
    }
    if(scene&&(p.glide||r>.55||(song.key===scene?song.duration-song.currentTime<4:t>hold)))scene='';
    const key=scene|| (p.glide?'soar':r>.55?'shower':night?'moon':
      z< -121&&abs(x+16)<36?'snow':hypot(x+8,z-18)<24?'village':
      hypot(x+53,z+28)<24?'pines':hypot(x,z)>98&&y<12?'tide':'windward');
    if(key!==song.key||!enabled.effects)quiet=0;
    else if(!scene&&!p.glide&&song.duration-song.currentTime<3&&t>quiet)quiet=t+10;
    target(score.gain,t<quiet?0:t<duck?.15:.49-.15*r,t<duck?.025:1.1);
    arrange(key,t);
  }
  async function arrange(k,t){
    if(choice!==k){choice=k;after=t+(scene||song.duration-song.currentTime<5?.25:k==='soar'?1:3)}
    if(k===song.key||busy||t<after||t<until)return;
    busy=true;
    spare.key=k;spare.src=clip(k);
    try{
      await spare.play();
      if(!enabled.music||document.hidden||choice!==k){spare.pause();return}
      [song,spare]=[spare,song];
      // Equal-power handover between unrelated recordings.
      const curve=Float32Array.from({length:65},(_,i)=>sin(PI*i/128));
      song.mix.gain.setValueCurveAtTime(curve,ctx.currentTime,3.6);
      spare.mix.gain.setValueCurveAtTime(curve.slice().reverse(),ctx.currentTime,3.6);
      until=ctx.currentTime+6;
      setTimeout(a=>a.pause(),4300,spare);
    }catch{after=t+20}
    finally{busy=false}
  }
  async function region(key){
    if(zone===key||pending)return;
    pending=true;zone=key;
    try{
      const data=await fetch(clip(key),{cache:'force-cache'});
      if(!data.ok)return;
      const buffer=await ctx.decodeAudioData(await data.arrayBuffer());
      const t=ctx.currentTime;
      if(source){target(channel.gain,0,.39);source.stop(t+2)}
      source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;
      channel=gain(room);source.connect(channel);source.start(t,random()*4);
      target(channel.gain,1,.51);
    }catch{}finally{pending=false}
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
    room=gain(air);
    const delay=ctx.createDelay();delay.delayTime.value=.102;
    fx.connect(delay);echo=gain(filter);delay.connect(echo);
  }
  function mute(){
    if(ctx&&last>=0){target(air.gain,0,.026);last=-1}
  }
  function sync(){
    if(!ctx)return;
    mute();music();
    target(score.gain,enabled.music?.49:0,.04);target(fx.gain,+enabled.effects,.02);
    if(!enabled.effects)target(filter.frequency,16000);
    if(document.hidden||!enabled.music&&!enabled.effects){ctx.suspend();return}
    ctx.resume().catch(()=>{});
  }
  function toggle(id){
    const b=el(id);
    try{if(!ctx)init()}catch{b.textContent='声音不可用';return}
    enabled[id]=!enabled[id];
    b.classList.toggle('on',enabled[id]);b.setAttribute('aria-pressed',String(enabled[id]));
    b.textContent=(id==='music'?'音乐':'音效')+' · '+(enabled[id]?'开':'关');
    sync();
  }
  let auto=true,theme=true;
  try{
    theme=localStorage.getItem('windvale-music')!=='off';
    auto=localStorage.getItem('windvale-fx')!=='off';
    volume.value=localStorage.getItem('windvale-volume')??volume.value;
  }catch{}
  el('music').onclick=()=>{
    theme=false;toggle('music');
    try{localStorage.setItem('windvale-music',enabled.music?'on':'off')}catch{}
  };
  el('effects').onclick=()=>{
    auto=false;toggle('effects');
    try{localStorage.setItem('windvale-fx',enabled.effects?'on':'off')}catch{}
  };
  function unlock(e){
    if(document.hidden)return;
    if(paused){if(ctx&&(ctx.state!=='running'||enabled.music&&song?.paused))restore();return}
    if(e.type==='keydown'&&!/^(Key[WASD]|Arrow.+|Space)$/.test(e.code))return;
    if(theme){theme=false;toggle('music')}
    if(auto){auto=false;toggle('effects')}
    else if(ctx&&ctx.state!=='running'&&(enabled.effects||enabled.music))sync();
  }
  for(const key of ['pointerup','touchend','keydown'])window.addEventListener(key,unlock,true);
  volume.onchange=()=>{try{localStorage.setItem('windvale-volume',volume.value)}catch{}};
  volume.oninput=()=>{if(ctx)target(master.gain,+volume.value/100,.025)};
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',()=>{song?.pause();spare?.pause();ctx?.suspend()});
  window.addEventListener('pageshow',sync);
  function cue(kind){
    if(!enabled.effects||ctx.state!=='running')return;
    const t=ctx.currentTime,wet=kind==='water'||kind==='splash',wood=kind==='wood',rock=kind==='stone';
    if(kind==='thunder'){
      voice(102,29,1.9,.64,0,fx,true);voice(83,33,1.36,.35,.47,fx,true);
    }else if(kind==='wing'){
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
  // Sample the visible tool cycle. Never replay skipped beats after a pause.
  const crafts=new WeakMap();
  function workshop(a,p,pan,t,r){
    const tool=a.tool,at=tool.position,u=at.x-p.x,v=at.z-p.z;
    if(abs(u)>19||abs(v)>19){crafts.delete(a);return}
    const mill=!!a.chime,turn=mill?a.time*7:tool.rotation.y;
    const beat=Math.floor((turn+PI/2)/(mill?PI:TAU));
    let s=crafts.get(a);
    if(!s){
      crafts.set(a,{beat,time:t,swing:a.chime?.rotation.z,next:t+1.2});
      return;
    }
    const live=t-s.time<.4,hit=live&&beat!==s.beat;
    s.time=t;s.beat=beat;
    const fall=b=>1-sstepGL(3,b,hypot(u,v,p.y-at.y));
    const power=fall(12)*a.work*(1-.48*r);
    if(hit&&power>.04&&tool.visible&&a.task==='work'&&!a.serving&&!a.visiting){
      const out=stereo(air,pan(u,v)),k=.9+random()*.2;
      if(mill){
        // A swish across the mesh followed by grains striking the wooden rim.
        voice(3400*k,580,.29*power,.35,0,out,true);
        for(let j=0;j<4;j++)voice(960+random()*1150,540,.024*power,.052,.026*j+random()*.024,out);
      }else{
        voice(305,130,.36*power,.69,0,out,true);
        voice(113*k,79,.038*power,.55,0,out);
        voice(1260,430,.14*power,.32,.19,out,true);
      }
    }
    if(!mill)return;
    const b=a.chime,angle=b.rotation.z,crest=.26+.19*r;
    if(live&&b.visible&&t>s.next&&s.swing<crest&&angle>=crest){
      const q=b.position,h=1-sstepGL(3,17,hypot(q.x-p.x,q.z-p.z,q.y-p.y));
      if(h>.02){
        const out=stereo(air,pan(q.x-p.x,q.z-p.z));
        const f=random()<.5?988:1175;
        voice(f,f*.998,.051*h,2.4,0,out);
        voice(f*2.68,f*2.67,.011*h,.74,0,out);
        s.next=t+5+random()*6;
      }
    }
    s.swing=angle;
  }
  // Same orbit and clock as the whale mesh. One direct path and one canyon return.
  let songAt=0,whaleBus,tailAt=0;
  function whaleCall(p,t,pan){
    const shift=uniforms.whaleShift?.value||{x:0,y:0,z:0,w:0},a=shift.w;
    const q=p.z>95&&marine.whale;
    const x=q?q.x-p.x:6+9.7*sin(a)+shift.x-p.x,z=q?q.z-p.z:-15.25-6*cos(a)+shift.z-p.z;
    const d=hypot(x,z,-3.14+.36*sin(2*a)+shift.y-p.y);
    const level=q?.54*(1-sstepGL(12,39,d)):p.depth>.61?(1-sstepGL(9,26,d))*(.37+.63*sstepGL(.61,4,p.depth)):0;
    if(level>.04&&t>=songAt){
      if(!whaleBus){
        const dry=stereo(air,0),wet=stereo(air,0),delay=ctx.createDelay();
        const input=gain(dry);
        delay.delayTime.value=.36;input.connect(delay);delay.connect(gain(wet,.29));
        whaleBus={dry,wet,input};
      }
      const base=uniforms.evening.value>.5?98:123.47;
      for(const k of [1,2,3]){
        const o=ctx.createOscillator(),node=gain(whaleBus.input),v=node.gain;
        const start=t+.038*k;
        for(const [time,hz,amp] of [[0,.82,0],[.44,1,.79],[1.19,1.34,1],[1.92,1.27,.71],[3.1,.73,.24],[3.85,.69,0]]){
          o.frequency.linearRampToValueAtTime(hz*base*k+.28*k,start+time);
          v.linearRampToValueAtTime(amp*.125/(k*k),start+time);
        }
        o.connect(node);o.start(start);o.stop(start+3.9);
      }
      tailAt=t+4.6;songAt=t+17+random()*10;
    }
    if(whaleBus){
      target(whaleBus.input.gain,level,.15);
      const side=pan(x,z);
      target(whaleBus.dry.pan,side);target(whaleBus.wet.pan,-side*.73);
    }
  }
  function listen(p,c){
    if(ctx?.state!=='running')return;
    const t=ctx.currentTime;
    if(t-last<.068)return;
    last=t;
    const {x,y,z}=p,r=uniforms.weather.value.x,night=uniforms.evening.value>.55;
    if(enabled.music)conduct(p,t,r,night);
    if(!enabled.effects)return;
    const cave=underHill(x,y,z)||underVault(x,z)&&y<vaultTop(z);
    const inn=atShop(),open=cave?.08:p.diving?.16:inn&&z<inn.z+2.08*inn.k?.24:1;
    target(filter.frequency,p.diving?630:16000);
    target(air.gain,t<duck?.21:1);
    const m=c.matrixWorld.elements;
    const pan=(u,v)=>.89*(u*m[0]+v*m[2])/max(1,hypot(u,v));
    if(t<tailAt||(p.depth>.61||p.z>95)&&t>=songAt)whaleCall(p,t,pan);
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
    if(z< -54)flow(-12,-62,10,.46*sstepGL(-54,-60,z),810);
    if(t>overlook&&hypot(x+8.5,z+64.93,y-15.16)<1.16){
      const out=stereo(air,pan(-8.5-x,-64.93-z));
      for(const i of [0,1,2])voice([740,988,1175][i],[739,986,1173][i],.063,2.8,i*.32,out);
      overlook=t+48;
    }
    water(level,hz,side);foam(level*lace*(.64+.36*sin(t*1.1-1)),2900,side*.78);
    const gust=.62+.24*sin(.84*t)+.14*sin(t*1.97);
    const speed=p.draft?1:p.glide?.3+.7*sstepGL(6,21,p.dip>.01?10.6+9.5*p.dip:p.airspeed):0;
    if(speed&&t>flutter){
      const turn=clamp((p.bank||0)*2,-1,1),out=stereo(air,turn*.7);
      voice(460,176,.12*speed,.22,0,out,true);
      voice(820,232,.085*speed,.16,.119,out,true);
      flutter=t+.47+random()*1.92;
    }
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
    const village=hypot(x+16,z-18,y-bed(-16,18));
    const track=inn?'fireplace':r>.55?'patina':village<15&&!night?'coffee-shop':level>.082&&hz>400?'stream':night?'summer-night':sea&&!tree||y>42?'wind':'birds';
    region(track);
    target(room.gain,p.diving?0:track==='patina'?.15*open:(inn?.19:village<15?.16:.105)*(1-.56*r),.42);
    target(echo.gain,cave?.26:inn?.12:.027);
    if(t>bell&&village<47&&!night&&!cave){
      const out=stereo(air,pan(-16-x,18-z));
      for(let i=0;i<3;i++)voice(659*(i+1),657*(i+1),.082*exp(-village/27)/(i+1),4-i,0,out);
      bell=t+43;
    }
    if(open<1)return;
    for(const a of world.people)workshop(a,p,pan,t,r);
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
    const place=night?1:sea?2:tree?3:0;
    if(place!==habitat){habitat=place;call=t+.7}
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
  function restore(){
    if(!ctx||document.hidden)return;
    if(!enabled.music&&!enabled.effects){ctx.suspend().catch(()=>{});return}
    if(ctx.state!=='running')ctx.resume().catch(()=>{});
    if(enabled.music){
      quiet=0;
      target(score.gain,.49,.16);
      if(!song||song.paused)music();
    }
  }
  function prepareLesson(){
    if(!ctx)init();
    if(ctx.state!=='running')ctx.resume().catch(()=>{});
    return ctx;
  }
  // The old observatory: a pentatonic harp in 6/8, with short glass
  // overtones answering the melody. Water and music have separate buses.
  let chamber,nextBar=0,bar=0,nextDrip=0;
  function tideSong(p,restored,arrange){
    if(!ctx)return;
    if(!p){
      if(chamber)target(chamber.gain,0,.2);
      target(score.gain,enabled.music?.49:0,.56);
      target(echo.gain,0);nextBar=nextDrip=bar=0;return;
    }
    if(ctx.state!=='running')return;
    const t=ctx.currentTime;
    if(t-last<.072)return;
    last=t;target(score.gain,0,.41);
    chamber??=gain(filter);
    target(chamber.gain,enabled.music?.64:0,.36);
    target(echo.gain,enabled.effects?.26:0);
    if(arrange){
      if(enabled.effects&&t>nextDrip)nextDrip=arrange(voice,stereo,fx,t,-1);
      if(enabled.music&&t>=nextBar)nextBar=arrange(voice,stereo,chamber,t,bar++);
      return;
    }
    if(enabled.effects){
      target(air.gain,0,.18);
      if(t>nextDrip){
        const out=stereo(fx,clamp(-.59-p.x*.05,-1,1));
        voice(1190,490,.09+.005*max(0,-p.x),2.44,0,out,true);
        voice(673,983,.055,.23,.29,out);
        nextDrip=t+.74+random()*.84;
      }
    }
    if(!enabled.music||t<nextBar)return;
    const i=bar++%8,f=[146.83,110,130.81,98,146.83,174.61,130.81,110][i];
    const line=[[0,2,4],[1,2,5],[3,2,1],[0],[2,4,6],[5,3,4],[2,1,3],[1,0]][i];
    const beat=.42;
    voice(f,f*.998,.122,5.7,0,chamber);voice(f*1.502,f*1.5,.072,4.2,beat,chamber);
    line.forEach((n,j)=>{
      const h=[293.66,329.63,392,440,523.25,587.33,659.26][n],u=beat*[0,2,3.5][j];
      const out=stereo(chamber,.49*sin(i+j));
      voice(h,h*.999,.167,3.64,u,out);voice(h*2,h*2.004,.052,1.63,u,out);
      voice(h,h,.039,2.48,u+.31,out);
      if(restored)voice(h*3,h*3,.018,1.82,u+.51,out);
    });
    nextBar=max(t,nextBar)+beat*6;
  }
  return {enabled,tideSong,listen,mute,cue,prepareLesson,restore,get narration(){return master},get song(){return song},get recording(){return source?.buffer},get context(){return ctx},get output(){return fx}};
}
