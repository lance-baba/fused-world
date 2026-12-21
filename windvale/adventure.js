const el=id=>document.getElementById(id),canvas=el('gl');
const storeKey='windvale-0.1-bells',goals=[...sites,summit];
let save={roots:0,spark:false,gifts:0,...readPages({}),tastes:0,mask:0,done:false,letter:0,echo:0,bloom:false};
try{
  const p=JSON.parse(localStorage.getItem(storeKey));
  if(p&&Number.isInteger(p.mask)&&p.mask>=0&&p.mask<=7)save={roots:[1,2,3,7].includes(p.roots)?p.roots:0,spark:p.roots===7&&p.spark!==false,gifts:readLanterns(p),...readPages(p),tastes:Number.isInteger(p.tastes)?p.tastes&3:0,bloom:p.echo===7&&p.bloom===true,echo:Number.isInteger(p.echo)&&p.echo>=0&&p.echo<=7?p.echo:0,mask:p.mask,done:p.mask===7&&p.done===true,letter:[1,2].includes(p.letter)?p.letter:0};
}catch{}
const write=()=>{try{localStorage.setItem(storeKey,JSON.stringify(save))}catch{}};
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(54,1,.065,840);
const s={gait:0,braking:0,bank:0,land:0,ring:0,active:true,tumble:0,nextRoll:0,spring:false,launch:0,pivot:0,chain:0,x:0,y:24,z:54,vy:0,face:0,time:0,phase:0,motion:0,air:false,running:false,swimming:false,glide:false,climb:false,energy:1};
let renderer,castHero,world,traveller,wing,sound,aim=firstGoal(),paused=false,yaw=0,pitch=.091,zoom=6.4;
let auto=true,idleWindow=false,scale=1,fps=0,low=0,notice=0,elapsed=0,steps=0,last=0,dusk=false,exhausted=false;
let chat,followLetter=save.letter===1,resident=null;
const keys=new Set(),touch={x:0,y:0},look=new Map();
let flightZoom=0,padID=null,runID=null,sprint=false,near=-1,porch=-1,legs=0;
const bootMark={x:0,z:0,face:0,time:-1};
function firstGoal(){const i=sites.findIndex((v,j)=>!(save.mask&1<<j));return i<0?3:i}
let ridgeWalk=false,boom=Infinity,focusLift=0,track=0;
let guide=-1,pace=false,reverseTrail=false;
function enterTrail(){
  const a=trail[0];
  place({x:a.x,z:a.z-3.6});s.y=a.y;guide=1;followLetter=false;
}
let stalled=0;
function stopTrail(){visit=null;guide=-1;pace=reverseTrail=ridgeWalk=false}
function echoHere(){
  return !s.air&&!s.swimming&&relics.find(a=>!(save.echo&a.bit)&&hypot(s.x-a.x,s.y-a.y,s.z-a.z)<1.38);
}
function routeStep(){
  if(guide<0)return;
  const a=trail[guide];
  if(hypot(s.x-a.x,s.y-a.y,s.z-a.z)<.23){
    if(echoHere())pace=false;
    if(!guide&&reverseTrail){stopTrail();return}
    if(guide===trail.length-1){reverseTrail=true;pace=false}
    guide+=reverseTrail?-1:1;
  }else if(hypot(s.x-a.x,s.z-a.z)>12)stopTrail();
}
function destination(){return s.draft?windPeak:guide>=0?trail[guide]:walkingTo|| (followLetter&&save.letter<2?world.people[save.letter]:goals[aim])}
function lit(i){return i===3?save.done:!!(save.mask&1<<i)}
function message(t){label('notice',t);notice=3;el('notice').hidden=false}
function resize(){
  camera.aspect=innerWidth/innerHeight;
  camera.fov=camera.aspect<.8?61:54;camera.updateProjectionMatrix();
  if(sample){
    sample=null;report='分辨率改变，请重新测帧';label('testResult',report);label('measure','测帧 · 60 秒');
  }
  renderer.setPixelRatio(min(1.65,devicePixelRatio,1720/max(innerWidth,innerHeight))*(photo?1:scale));
  renderer.setSize(innerWidth,innerHeight);
  if(photo){if(!photo.manual)preset(photo.lens);else reframe()}
}
function place(p){
  diveStart=null;
  forgetRoute();
  endGesture();
  stopTrip();clearSoar();bootMark.time=-1;world?.traces.clear();s.idle=s.sit=s.gait=s.braking=0;fieldTarget=null;fieldPrimary=fieldSecondary=false;
  renderer?.clearWake?.();renderer?.resetHistory?.();
  walkingTo=null;
  boom=Infinity;focusLift=track=0;
  stopTrail();
  const z=p.z+(p===spawn?0:3.6);
  Object.assign(s,{tumble:0,nextRoll:0,queueLeap:false,spring:false,lead:1,chain:0,launch:0,pivot:0,landingAt:-2,pickUntil:0,grace:0,tailwind:0,leaveRock:0,diving:false,depth:0,targetDepth:0,tilt:0,vault:null,crest:0,draft:null,edge:0,gradeWalk:0,bank:0,land:0,ring:0,x:p.x,y:bed(p.x,z),z,vy:0,energy:1,face:0,air:false,braced:false,swimming:false,glide:false,climb:false,motion:0});
  resident=null;flightZoom=0;yaw=0;pitch=.091;exhausted=false;legs=0;near=porch=-1;
}
function toCourt(){
  enterTrail();
  Object.assign(s,{x:-38,y:3.37,z:-68.8});
  reverseTrail=true;guide=trail.length-2;pitch=.074;
}
function toBloom(){
  place(windPeak);s.y=53;pitch=-.09;followLetter=false;
}
function launchReady(){return save.echo===7&&!s.air&&hypot(s.x+38,s.z+68.8,s.y-3.37)<1.52}
function atBell(){return save.echo===7&&!s.air&&hypot(s.x+46,s.z+119.9,s.y-53)<3.16}
function restHere(){
  manualSun();dusk=!dusk;s.energy=1;exhausted=false;
  label('dusk',dusk?'切换白昼':'切换黄昏');
  message(dusk?'在屋檐下歇到黄昏':'晨光照进山谷');
  sound.cue('stone');hud();
}
function action(){
  if(!paused&&crosswind())return;
  if(trip&&!paused){trip.act?.();hud();return}
  if(s.air||paused||s.vault||s.tumble)return;
  if(useField(false))return;
  const rune=stoneHere();
  if(rune>=0){readStone(rune);return}
  if(inGrotto())return;
  if(inLane()){const text=laneAction();if(text){roadside(text);hud();return}}
  const find=localFind();
  if(find&&clue(find)){searchAction(find);hud();return}
  const inn=atShop();
  if(inn){shopAction(inn);hud();return}
  if(onRidge()){
    if(s.z<=58.37){
      ridgeWalk=false;world.ridge.hit=s.time;ringBell(3);s.ring=1;
      world.chime.strike({...ridgeGoal,y:s.y,ink:0xffd680},s.time);
      message('山铃已响 · 从崖边跃下，再点滑翔');return;
    }
    ridgeWalk=!ridgeWalk;hud();return;
  }
  const echo=echoHere();
  if(echo&&!pace){
    save.echo|=echo.bit;s.ring=1;ringBell(save.echo===7?3:relics.indexOf(echo));
    message(save.echo===7?'星环已醒 · 在圆台点乘风':echo.name+' · 已收录');
    write();hud();return;
  }
  if(atBell()){
    save.bloom=true;write();ringBell(3);s.ring=1;world.wind.chime=s.time;world.chime.strike({x:-46,z:-120,y:53,ink:0xffb8ad},s.time);
    message(purse.blossom?'云樱台 · 花铃已响':'跟着金花瓣走到花苞旁');hud();return;
  }
  if(guide>=0){pace=!pace;stalled=0;hud();return}
  if(resident){chat(resident);return}
  if(near<0){
    if(porch<0)return;
    restHere();return;
  }
  if(lit(near)){
    if(near===3){skyLanding();return}
    // The lift launches from the open, south-facing apron, clear of the bell.
    const site=sites[near];
    const target=destination();place(site);yaw=Math.atan2(target.x-s.x,s.z-target.z);
    s.face=yaw;s.air=true;s.vy=24;
    message('乘风而起 · 再按跳跃滑翔');return;
  }
  if(near===3){
    if(save.mask!==7){message('还有风铃未响');return}
    save.done=true;aim=3;message('风起云冠 · 旅程完成');
  }else{
    save.mask|=1<<near;
    message(sites[near].title+' · 风铃已醒');
    aim=firstGoal();
  }
  world.chime.strike(goals[near],s.time);s.ring=1;ringBell(near);write();hud();
  if(near===3)skyLanding();
}
function skyLanding(){
  place(summit);
  Object.assign(s,{x:5,y:53,z:-109,face:PI});
  yaw=PI;pitch=.245;aim=3;hud();
}
const rollTime=.52;
function freeStride(){
  return !paused&&!trip&&!s.air&&!s.swimming&&!s.climb&&!s.braced&&!s.vault&&!s.draft&&!onRidge();
}
function rollForward(){
  if(!freeStride()||s.time<s.nextRoll||exhausted||s.energy<.09)return;
  pace=ridgeWalk=s.spring=false;visit=null;
  s.tumble=rollTime;s.nextRoll=s.time+.73;s.queueLeap=false;
  s.pickUntil=0;s.energy-=.09;
  s.rollDir=null;
}
function takeOff(){
  s.chain=s.motion>.28&&s.time-s.landingAt<.28?min(2,s.chain+1):0;
  s.lead=s.chain%2?-1:1;
  s.launch=s.gait;s.pickUntil=0;s.vy=6.8+.32*s.chain;s.air=true;
}
function jump(hold=false){
  if(s.tumble>0&&!paused){
    if(s.tumble<.22)s.queueLeap=true;
    return;
  }
  s.spring=false;
  if(!paused&&trip?.jump?.())return;
  if(paused||s.vault)return;
  if(s.swimming){toggleDive();return}
  visit=null;ridgeWalk=false;
  if(beginCross(obstacle()))return;
  pace=false;
  if(launchReady()){
    stopTrail();followLetter=false;
    s.draft={time:0,x:s.x,z:s.z};s.air=s.glide=true;s.vy=16;s.energy=1;
    exhausted=false;ringBell(2);return;
  }
  if(s.air){
    if(s.grace>0&&!s.glide){s.grace=0;s.vy=6.8;return}
    s.draft=null;
    if(!exhausted&&s.energy>.035){
      s.glide=!s.glide;if(s.glide)sound.cue('wing');
      if(s.glide)s.vy=clamp(s.vy*.33,-1.35,2);
    }
  }else{
    if(s.climb||s.braced){
      if(exhausted||s.energy<.08)return;
      s.energy-=.08;s.climb=s.braced=false;s.crest=1;
    }
    s.spring=hold&&freeStride()&&!s.crest;
    takeOff();
  }
}
function move(dt){
  if(trip?.room)return;
  const k=c=>Number(keys.has(c));
  let dx=touch.x+k('KeyD')-k('KeyA')+k('ArrowRight')-k('ArrowLeft');
  let dz=touch.y+k('KeyW')-k('KeyS')+k('ArrowUp')-k('ArrowDown');
  if(trip?.drive){s.time+=dt;trip.drive(dt,dx,dz);if(!trip?.sanctum)journeyStep(dt);return}
  const courseInput=routePilot(dx,dz,dt);
  if(courseInput)[dx,dz]=courseInput;
  if(s.leaveRock){
    if(hypot(dx,dz)>.04)s.leaveRock=0;
    else if(!underArch(s.x,s.z,1.09)){
      s.leaveRock=0;s.diving=false;
    }else{
      const a=s.leaveRock>0?PI:0;
      yaw=steer(yaw,a,dt*3.1);
      pitch+=(.04-pitch)*dt*4;
      dx=.76*sin(a-yaw);dz=.76*cos(a-yaw);
    }
  }
  deckStep(dt);
  if(hypot(dx,dz)>.04){ridgeWalk=false;visit=null}
  if(visit){
    const {a,out}=visit;
    const x=a.x-s.x,z=s.z-a.z;
    // Approach on the centre line before crossing either jamb.
    const sideways=abs(x)>.045;
    const depth=sideways?0:z-(out?5.14:1.31);
    yaw=steer(yaw,out?PI:0,dt*4.4);
    pitch+=(.137-pitch)*(1-exp(-dt*6));
    if(!sideways&&abs(depth)<.04)visit=null;
    else{
      const heading=Math.atan2(sideways?x:0,depth);
      dx=.49*sin(heading-yaw);dz=.49*cos(heading-yaw);
    }
  }
  if(s.vault){s.time+=dt;crossStep(dt);return}
  if(ridgeWalk){
    if(!onRidge()||s.z<=57.13)ridgeWalk=false;
    else{
      const aimX=clamp((ridgeX-s.x)*.82,-.55,.55);
      const heading=Math.atan2(aimX,1);
      dx=.69*sin(heading-yaw);dz=.69*cos(heading-yaw);
    }
  }
  routeStep();
  if(hypot(dx,dz)>.04)pace=false;
  if(pace){
    const a=trail[guide],dir=Math.atan2(a.x-s.x,s.z-a.z);
    yaw+=Math.atan2(sin(dir-yaw),cos(dir-yaw))*(1-exp(-dt*4.3));
    pitch+=(.086-pitch)*(1-exp(-dt*3));
    dx=.73*sin(dir-yaw);dz=.73*cos(dir-yaw);
  }
  if(s.draft){
    if(hypot(dx,dz)>.04)s.draft=null;
    else rideWind(s,dt);
  }
  if(trip?.id===fishing){
    if(trip.phase===4&&abs(dz)<.64)trip.lean(dx);
    else if(hypot(dx,dz)>.24)stopTrip();
  }
  if(trip?.stationary)dx=dz=0;
  if(s.tumble>0){
    if(!freeStride()){s.tumble=0;s.queueLeap=false}
    else if((s.tumble=max(0,s.tumble-dt))===0&&s.queueLeap){
      s.queueLeap=false;takeOff();
    }
  }
  if(s.spring){
    if(trip||s.glide||s.swimming||s.climb||s.braced||s.vault||onRidge()||s.grace>0)s.spring=false;
    else if(!s.air&&s.time-s.landingAt>=.089)takeOff();
  }
  const rolling=s.tumble>0;
  if(rolling){
    s.rollDir??=hypot(dx,dz)>.1?yaw+Math.atan2(dx,dz):s.face;
    dx=sin(s.rollDir-yaw);dz=cos(s.rollDir-yaw);
  }
  const push=clamp(hypot(dx,dz),0,1);
  s.time+=dt;s.land=max(0,s.land-3.84*dt);s.ring=max(0,s.ring-1.43*dt);
  if(s.energy<.001){exhausted=true;s.glide=false}
  if(s.energy>.25)exhausted=false;
  const boost=(sprint||k('ShiftLeft')||k('ShiftRight'))&&!exhausted;
  s.running=!!(!rolling&&boost&&push&&!s.air&&!s.swimming);
  const flight=trip?.fly?.(dt,dx,boost);
  const cruising=s.glide&&!s.draft&&!flight;
  if(cruising)soar(dt,dx,dz,boost);
  else{clearSoar();if(flight){s.dip=flight.dip||0;s.flare=flight.flare||0}}
  const dir=cruising?s.course:flight?yaw:s.draft?s.draft.heading:push>.04?yaw+Math.atan2(dx,dz):s.glide?yaw:s.face;
  const turn=Math.atan2(sin(dir-s.face),cos(dir-s.face));
  s.bank+=(clamp(turn*1.58+s.roll*.73,-1,1)-s.bank)*(1-exp(-dt*6));
  s.face+=turn*(rolling?1:1-exp(-dt*(s.glide?5:17)));
  // The shoulders follow the new heading before the hips finish pivoting.
  const pivot=!rolling&&push>.1&&!s.air&&!s.swimming&&!s.braced?
    clamp(turn*.78,-1,1)*s.motion:0;
  s.pivot=mix(s.pivot,pivot,1-exp(-dt*(abs(pivot)>abs(s.pivot)?28:9)));
  const onFoot=!s.air&&!s.swimming&&!s.climb&&!s.braced;
  // Fade the speed change while keeping every steering and stop input immediate.
  s.gait=mix(s.gait,s.air&&!s.glide&&!s.draft?s.launch:+s.running,1-exp(-dt*(s.running?19:25)));
  const stop=onFoot?max(1-sstepGL(.02,.16,push),sstepGL(1.12,2.65,abs(turn)))*s.motion:0;
  s.braking=mix(s.braking,stop,1-exp(-dt*(stop>s.braking?21:8)));
  const x=s.x,z=s.z,prevY=s.y;
  const speed=flight?flight.speed:s.glide?s.airspeed:s.swimming?(purse.lakeSeal&4?3.77:3.35):mix(4.55,8.5,s.gait)*(trip?.march||1);
  const travel=dt*(rolling?3.8+5.9*sin(PI*s.tumble/rollTime):speed*(s.glide?1:push));
  let vx=sin(dir)*travel+(flight?.drift||0)*dt,vz=-cos(dir)*travel;
  if(s.draft){vx=s.draft.px-x;vz=s.draft.pz-z}
  if(abs(x-ridgeX)<2.6&&abs(z-66)<12){
    const a=obstacle(false);
    if(a&&abs(z-(ridgeZ-a.at))<.65&&vz*(z-(ridgeZ-a.at))<0&&abs(vz)>abs(vx)*.68&&beginCross(a)){
      crossStep(dt);return;
    }
    const rise=ridgeHeight(x+vx,z+vz,s.y)-s.y;
    if(rise>.42){
      if(ridgeHeight(x+vx,z,s.y)>s.y+.42)vx=0;
      if(ridgeHeight(x+vx,z+vz,s.y)>s.y+.42)vz=0;
    }
  }
  const wasClimbing=s.climb;
  const up=(surface(x+vx,z+vz,s.y)-surface(x,z,s.y))/max(.0001,travel);
  if(rolling&&up>.93){s.tumble=0;s.queueLeap=false}
  s.climb=!s.air&&!s.swimming&&up>.93&&push>.04;
  if(s.climb&&(s.y>38&&z> -119||abs(x-33)<1.56&&z>147.4&&z<155.9&&abs(vz)>abs(vx)))s.climb=false;
  s.crest=wasClimbing&&!s.climb&&push>.1?1:max(0,s.crest-3.2*dt);
  // Stopping partway up a wall keeps the pose, without changing the
  // movement, stamina or collision rules.
  s.braced=s.climb||(!s.air&&push<=.04&&s.braced);
  if(s.climb)s.grade=up;
  // Keep the rising arc even if the stick is still pressed into the cliff.
  if(s.air&&!s.glide&&s.vy>0&&up>.93&&s.crest>0){
    const reach=min(1,.71*s.vy/(speed*up));
    vx*=reach;vz*=reach;
  }
  if(s.climb){
    const factor=exhausted?0:min(1,2.6/(up*speed));
    vx*=factor;vz*=factor;
  }
  let nx=clamp(x+vx,-172,172),nz=clamp(z+vz,-172-clamp(86-2*abs(nx+16),0,42),187);
  for(const p of barriers){
    if(s.y<(p.bottom??-Infinity)||abs(nx-p.x)>p.r+.26||abs(nz-p.z)>p.r+.26||s.y>p.top+.25)continue;
    // A return point can be inside a rock at ground height. Resolve that
    // overlap at the original perimeter before accepting downhill contact.
    if(p.crag&&s.y>=rockFloor(x,z,bed(x,z))-.4)continue;
    if(p.hx){
      const ax=nx-p.x,az=nz-p.z;
      const ox=p.hx+.245-abs(ax),oz=p.hz+.245-abs(az);
      if(ox>0&&oz>0){
        if(ox<oz)nx+=ax>=0?ox:-ox;
        else nz+=az>=0?oz:-oz;
      }
      continue;
    }
    const ax=nx-p.x,az=nz-p.z,d=hypot(ax,az),r=p.r+.235;
    if(d<r&&d>.0001){nx=p.x+ax*r/d;nz=p.z+az*r/d}
  }
  // Slide along the rock lining. The same section constrains the lens.
  if(nx> -110&&nx< -81&&nz>29&&nz<53){
    const inside=underHill(x,prevY,z);
    const blocked=(u,w)=>u>=-109&&u<=-82&&(inside||abs(w-brook(u))<5&&prevY<soffit(u,w)+.24)&&
      (hillSolid(u,prevY,w,.32)||prevY+1.91>soffit(u,w));
    if(blocked(nx,nz)){
      if(!blocked(nx,z))nz=z;
      else if(!blocked(x,nz))nx=x;
      else{nx=x;nz=z}
    }
  }
  // A side entry cannot move the traveller into the stone above the arch.
  if(vaultBlock(nx,s.y,nz,1.85)&&abs(nx+24)<1.86&&s.y+1.85>vaultCeiling(nx,nz)){nx=x;nz=z}
  if(!s.air&&purse.spire===2&&nx>=-12&&nx<=11&&nz>=10&&nz<=67)for(const a of works){
    const u=nx-a.x,v=nz-a.z;
    if(abs(u)<1.27&&abs(v)<.79){
      if(1.27-abs(u)<.79-abs(v))nx=a.x+(u<0?-1.27:1.27);
      else nz=a.z+(v<0?-.79:.79);
    }
  }
  if(!s.air&&lodgeBlock(nx,nz)&&!lodgeBlock(x,z)){
    if(!lodgeBlock(x,nz))nx=x;
    else if(!lodgeBlock(nx,z))nz=z;
    else{nx=x;nz=z}
  }
  if(marine.blocked(nx,nz,s.y)){if(!marine.blocked(x,nz,s.y))nx=x;else nz=z}
  if(cabinWall(nx,nz)){if(!cabinWall(x,nz))nx=x;else nz=z}
  if(s.depth&&courtWall(nx,s.y,nz,.38)){if(!courtWall(x,s.y,nz,.38))nx=x;else nz=z}
  if(s.depth&&dialStone(nx,s.y,nz,.38)){
    if(!dialStone(x,s.y,nz,.38))nx=x;
    else if(!dialStone(nx,s.y,z,.38))nz=z;
    else{nx=x;nz=z}
  }
  if(s.depth&&towerTop(nx,nz,.4)>s.y-.44){
    if(towerTop(x,nz,.4)<=s.y-.44)nx=x;
    else if(towerTop(nx,z,.4)<=s.y-.44)nz=z;
    else{nx=x;nz=z}
  }
  if(s.depth&&archStone(nx,s.y,nz,.56)){
    if(!archStone(x,s.y,nz,.56))nx=x;
    else if(!archStone(nx,s.y,z,.56))nz=z;
    else{nx=x;nz=z}
  }
  s.x=nx;s.z=nz;
  const distance=hypot(nx-x,nz-z),ground=surface(nx,nz,s.y);
  if(visit&&distance<dt*.1)visit=null;
  if(ridgeWalk&&distance<dt*.1)ridgeWalk=false;
  // Yield to manual control if a detour has put a wall in the way.
  if(pace){
    const a=trail[guide];
    const gain=hypot(x-a.x,z-a.z)-hypot(nx-a.x,nz-a.z);
    stalled=gain<dt*.18?stalled+dt:0;
    if(stalled>1){pace=false;message('前方受阻 · 请先回到栈道')}
  }else stalled=0;
  const was=s.swimming;
  s.grace=max(0,(s.grace||0)-dt);
  if(!was&&!s.air&&s.y-ground>.13){s.grace=.12;s.air=true;s.climb=false}
  let impact=0;
  if(s.air){
    const lift=s.glide?risingAir(nx,s.y,nz):0;
    if(flight)s.vy=flight.sink;
    else if(s.tailwind>0&&s.glide){s.tailwind-=dt;s.vy=18}
    else if(cruising&&s.gust>0)s.vy=7.5;
    else if(cruising&&!lift){
      const target=[-1.56,-1.21,-1.93][purse.trimWing]-5.4*s.dip+4.4*s.flare+.75*s.brake-.37*abs(s.roll);
      s.vy=mix(s.vy,target,1-exp(-dt*(s.vy>3?1.6:s.flare>.08?8:4.8)));
    }
    else if(!s.draft)s.vy=clamp(s.vy+dt*((s.glide?-7:-17.2)+lift*36),s.glide?-1.64:-28,s.glide?10:24);
    s.y+=s.vy*dt;
    if(nx< -13&&nz>5&&nz<14)for(const [a,b,h,k] of shopSites){
      if(abs(nx-a)>3.1*k||abs(nz-b)>2.63*k||prevY>h+3.1*k)continue;
      const cap=h+k*(nz>b+1.89*k?2.59:3.43)-1.91;
      if(s.y>cap){s.y=cap;s.vy=min(s.vy,0);s.glide=false}
    }
    if(belowDeck(nx,nz,prevY)){
      const ceiling=deckY(ridgeZ-nz)-2.07;
      if(s.y>ceiling){s.y=ceiling;s.vy=min(s.vy,0);s.glide=false}
    }
    if(underHill(nx,prevY,nz)){
      const cap=soffit(nx,nz)-1.96;
      if(s.y>cap){s.y=cap;s.vy=min(0,s.vy);s.glide=false}
    }
    if(underVault(nx,nz)&&prevY<vaultTop(nz)-.18){
      const ceiling=vaultCeiling(nx,nz)-1.96;
      if(s.y>ceiling){s.y=ceiling;s.vy=min(s.vy,0);s.glide=false}
    }
    if(s.y<=max(ground,0)){
      if(s.draft){s.draft=null;message('云樱台 · 走近树下的铃')}
      s.landingAt=s.time;s.launch=0;
      impact=s.land=clamp((-s.vy-1.4)*.092,0,1);
      s.grace=0;s.air=s.glide=false;s.vy=0;
    }
  }
  if(!s.glide){s.tailwind=0;clearSoar()}
  s.swimming=!s.air&&ground<-.89;
  if(!s.air)s.y=s.swimming?0:ground;
  if(s.depth||s.diving)swimDepth(dt,ground,boost);
  if(was!==s.swimming)sound.cue('splash');
  if(s.air||s.swimming){s.tumble=0;s.queueLeap=false}
  if(!s.air&&!s.tumble){
    const gait=s.gait,rate=mix(2.88,1.97,gait),plant=mix(1.08,.728,gait);
    s.phase+=s.climb?3.63*hypot(distance,s.y-prevY):distance*rate;
    const step=floor((s.phase+plant)/PI),foot=distance>.0001&&step>legs;
    if(foot||impact>.4){
      const inn=atShop();
      const stepKind=underHill(nx,s.y,nz)?(abs(nz-stream(nx))<.92?'water':'stone'):inn&&s.z<inn.z+2.6?'wood':onRidge()?(s.z<65.72&&s.z>61.31?'wood':'stone'):s.swimming||s.y<.09||(s.y<2.23&&hypot((nx+41.5)/1.49,(nz+68.7)/2.18)<1)?'water':underVault(nx,nz)||s.y>50?'stone':
        Number.isFinite(trailFloor(nx,nz))?'wood':road(nx,nz)<.91?'sand':'grass';
      world.traces.step(s,stepKind,step,impact);
      if(!s.depth&&!(was!==s.swimming&&s.swimming)){
        sound.cue(stepKind);
        if(stepKind==='grass'){
          const side=step%2?-.106:.106,lead=plant/rate;
          bootMark.x=nx+cos(s.face)*side+sin(s.face)*lead;
          bootMark.z=nz+sin(s.face)*side-cos(s.face)*lead;
          bootMark.face=s.face;bootMark.time=s.time;
        }
      }
    }
    legs=step;
  }else if(rolling&&s.tumble<=rollTime*.58&&s.tumble+dt>rollTime*.58){
    const kind=road(nx,nz)<.91?'sand':'grass';
    sound.cue(kind);
  }
  const drain=s.glide?(save.letter===2?.066:.085)*(1-.91*risingAir(nx,s.y,nz)):s.climb&&!exhausted?.125:s.running?.071:0;
  s.energy=clamp(s.energy+(drain?-drain*(purse[(s.glide?"stars":s.climb?"ice":"grove")+"Seal"]&4?.81:1)*(fed>0&&!s.glide?.5:1):s.air||s.tumble?0:purse.kilnSeal&4?.283:.226)*dt,0,1);
  s.motion+=(min(1,distance/(dt*speed)) -s.motion)*(1-exp(-dt*14));
  journeyStep(dt);
  if(save.seek[1]>0&&save.seek[1]<4)tread();
  porch=s.air||s.swimming?-1:cottages.findIndex(([x,z,y,k])=>
    abs(s.x-x)<1.46*k&&abs(s.y-y)<1.32&&abs(s.z-z-3.52*k)<1.44);
  near=goals.findIndex(a=>hypot(s.x-a.x,s.z-a.z)<4.65&&abs(s.y-bed(a.x,a.z))<2.2);
}
function lensFloor(x,z,y,focus,gap){
  if(abs(x-ridgeX)<1.01&&z<=65.72&&z>61.31){
    const deck=deckY(ridgeZ-z);
    return y<deck-.14-gap?bed(x,z):deck;
  }
  return surface(x,z,focus);
}
function viewRange(d,tx,ty,tz,dx,dy,dz,clearance=.29){
  let radius=d;
  const cave=underHill(tx,ty,tz);
  for(let h=.17;h<d;h+=.15){
    const x=tx+h*dx,z=tz+h*dz;
    const y=ty+h*dy;
    // A seated camera can look over low furniture, but not through a roof.
    if((s.seated&&onTerrace(x,z)?estateSolid(x,z,y):cabinWall(x,z))&&y<bed(plot.x,plot.z)+4.7){radius=max(.14,h-.18);break}
    if(submerged()&&(bed(x,z)>-.52||dialStone(x,y,z,.23)||towerTop(x,z,.23)>y||archStone(x,y,z,.23)||courtWall(x,y,z,.23))){radius=max(.14,h-.18);break}
    if(y<max(s.depth?-40:min(.23,clearance),lensFloor(x,z,y,ty,clearance)+clearance)){radius=max(.14,h-.18);break}
    if((cave||x>=-109&&x<=-82&&abs(z-brook(x))<5&&y<soffit(x,z))&&hillSolid(x,y,z,.19)){radius=max(.14,h-.2);break}
    if(vaultBlock(x,ty+h*dy,z,.13)){radius=max(.14,h-.19);break}
    // Window boxes and eaves extend beyond the walk collision shape.
    let blocked=false;
    for(const [cx,cz,y,k] of cottages){
      const level=(ty+h*dy-y)/k;
      if(level>6.93||abs(cx-x)>3.63*k+.18)continue;
      if(cx===shopSites[0][0]||cx===shopSites[1][0]){
        if(abs(x-cx)<2.67*k&&abs(z-cz)<2.1*k&&level<3.39*k)continue;
        if(abs(x-cx)<.68*k&&z>cz&&level<2.58*k)continue;
      }
      const depth=(level>2.68?3.28:2.86)*k+.13;
      if(abs(cz-z)<depth){blocked=true;break}
    }
    if(blocked){radius=max(.14,h-.19);break}
  }
  for(const p of barriers){
    const rx=p.x-tx,rz=p.z-tz;
    if(p.hx||ty<(p.bottom??-Infinity)||abs(rx)>d+p.r||abs(rz)>d+p.r)continue;
    const h=(rx*dx+rz*dz)/max(.01,dx*dx+dz*dz);
    if(h<=0||h>radius+p.r||ty+dy*h>p.top)continue;
    const side2=(rx-h*dx)**2+(rz-h*dz)**2;
    if(side2<(p.r+.16)**2)radius=min(radius,max(.16,h-Math.sqrt((p.r+.16)**2-side2)));
  }
  return radius;
}
// The lens orbits the posed skeleton. No call to move(), pose() or the
// weather clock while the shutter is open. A still view costs no frames.
let photo=null;
const lenses=['特写','半身','全身','远景'];
// Freeze one representative of each nearby species / age class. Keep
// this list local to the photo session, never search every gameplay frame.
function nearbySubjects(){
  const near=new Map(),animals=[];
  function add(a,height,width,up,p){
    const y=a.y??bed(a.x,a.z),d=hypot(a.x-s.x,y-s.y,a.z-s.z);
    if(d>16||a.hidden||!Number.isFinite(a.face))return;
    animals.push({a,y:y+up*a.size,r:width*a.size*.32});
    if(d>=(near.get(a.title)?.d??Infinity))return;
    near.set(a.title,{a,d,height,width,p,center:new V(a.x,y+up*a.size,a.z)});
  }
  const {rabbit,rabbits,moth}=world.fair;
  if(rabbits.mesh.visible)add(rabbit,1.09,1.06,.129,.28);
  if(moth.mesh.visible)add(moth,1.2,1.39,0,.1);
  for(const g of world.warrens)if(g.mesh.visible)for(const a of g.rabbits)add(a,1.09,1.06,.129,.28);
  if(fawnRig?.mesh.visible)add(fawnRig,2.74,2.42,1.01,.071);
  if(pal?.mesh.visible)add(pal,2.74,2.42,1.01,.071);
  for(const f of friends)if(f?.mesh.visible)add(f,1.24,f.i===2?1.64:1.06,.11,.16);
  for(const a of world.deer)if(a.mesh.visible)add(a,2.74,2.42,1.01,.071);
  if(world.ducks.mesh.visible)for(const a of world.ducks.family)add(a,.94,1.34,.21,.16);
  for(const a of world.gulls.birds)add(a,1.41,2.91,0,.044);
  for(const a of world.leaps)add(a,.86,1.64,0,.15);
  if(world.grove.mesh.visible){
    for(const a of world.grove.subjects())add(a,1.54,1.92,.418,.14);
  }
  photo.animals=animals;
  return [...near.values()].sort((a,b)=>a.d-b.d);
}
function photoView(){
  const {a,p,h}=photo;
  const focus=photo.focus;
  if(photo.subject)focus.copy(photo.subject.center);
  else{
    traveller.head.getWorldPosition(focus);
    focus.applyQuaternion(traveller.mesh.quaternion).add(traveller.mesh.position);
    focus.y+=.078;
    focus.lerp(photo.center,sstepGL(.59,2.61,h));
  }
  const dx=-sin(a)*cos(p),dz=cos(a)*cos(p),dy=sin(p);
  const r=max(.46,viewRange(max(1.76,1.09*h),focus.x,focus.y,focus.z,dx,dy,dz,photo.subject?.09:.29));
  camera.position.set(focus.x+dx*r,max(.23,focus.y+dy*r),focus.z+dz*r);
  if(submerged())camera.position.y=diveEye(camera.position.x,camera.position.z,focus.y+dy*r);
  camera.lookAt(focus);
  camera.fov=min(86,360/PI*Math.atan(h/(2*r)));
  camera.updateProjectionMatrix();
  traveller.mesh.visible=!photo.subject;wing.mesh.visible=!photo.subject&&s.glide;
  if(submerged())return lakeView();
  world.reflect(camera,s.time,1);
  renderView(renderer,scene,camera,world.grass);
}
function reframe(){
  if(!photo||photo.queued)return;
  photo.queued=requestAnimationFrame(()=>{
    if(photo){photo.queued=0;photoView()}
  });
}
function preset(index){
  photo.lens=index;photo.manual=false;
  photo.h=[max(.668,.483/camera.aspect),1.21,2.72,max(5.15,6.37/camera.aspect)][index];
  if(photo.subject){
    const {a,width,height}=photo.subject;
    photo.h=max(.41,a.size*max(height,width/camera.aspect)*[.46,.71,1,2.53][index]);
  }
  label('lens',lenses[index]);reframe();
}
function magnify(factor){
  photo.manual=true;photo.h=clamp(photo.h*factor,.41,16);
  label('lens','景别');reframe();
}
function view(dt=1/60){
  if(trip?.lensSea)return trip.lensSea();
  // Retract immediately at walls. Filter extension only, so the follow
  // camera never drifts through the surface it is trying to avoid.
  const blend=1-exp(-dt*7),moving=!!s.vault||s.climb||s.running;
  track+=((moving?(s.running?s.gait:1):0)-track)*blend;
  focusLift+=((s.vault?.09:s.climb?.21:-.075*s.land)-focusLift)*blend;
  // Pull to eye height before the lintel. This also prevents an orbit
  // through neighbouring rooms when turning back towards the lane.
  if(s.x< -13&&s.z>5&&s.z<16)for(const [x,z,h,k] of shopSites){
    if(abs(s.x-x)>2.95*k||abs(s.z-z)>4.62*k||s.y>h+3.09*k)continue;
    const inward=1-sstepGL(2.56,4.6,(s.z-z)/k);
    if(inward<.001||s.z>z+2.58*k&&abs(s.x-x)>1.62*k)continue;
    const range=min(zoom*(1-inward),viewRange(zoom,s.x,s.y+1.52,s.z,-sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch),.16));
    boom=range;
    traveller.mesh.visible=range>1.84;wing.mesh.visible=false;
    const y=s.y+1.55-.32*(1-inward);
    camera.position.set(s.x-range*sin(yaw)*cos(pitch),y+range*sin(pitch),s.z+range*cos(yaw)*cos(pitch));
    camera.lookAt(s.x+sin(yaw)*cos(pitch),y-sin(pitch),s.z-cos(yaw)*cos(pitch));
    return;
  }
  const d=s.depth?mix(zoom,max(2.6,zoom*.63),sstepGL(0,2,s.depth)):mix(zoom,max(zoom+2.15,6.47/camera.aspect),flightZoom),tx=s.x,ty=s.y+focusLift+(s.swimming?.48-.43*sstepGL(0,1.4,s.depth):1.18),tz=s.z;
  // Give the counter a little room to the right of the traveller. Orbit
  // before collision probes so the shifted camera still respects walls.
  let shoulder=0;
  if(!s.air&&!s.swimming&&cos(yaw)>.53){
    for(const q of stalls){
      const gap=tz-q.z;
      if(gap<=0||gap>6||abs(tx-q.x)>3)continue;
      shoulder=sstepGL(.53,.94,cos(yaw))*sstepGL(.25,1.25,gap)*
        (1-sstepGL(4.35,6,gap))*(1-sstepGL(1.52,3,abs(tx-q.x)));
    }
  }
  const angle=yaw-.307*shoulder,elevation=pitch+.12*shoulder-.064*track+.125*s.dip-.035*s.flare;
  const leadAir=s.course==null?0:flightZoom*(.24+.41*s.dip)*(1-.77*s.brake);
  const lead=track*(s.running?.39:.16);
  const range=d+lead+s.dip*.9;
  const dx=-sin(angle)*cos(elevation),dz=cos(angle)*cos(elevation),dy=sin(elevation);
  const limit=viewRange(range,tx,ty,tz,dx,dy,dz);
  boom=limit<boom?limit:mix(boom,limit,1-exp(-dt*5.9));
  const radius=boom;
  // When the wall presses the camera against the backpack, ease up to
  // eye height and keep the character out of the line of sight.
  const tight=!s.air&&!s.swimming?1-sstepGL(1.58,2.84,radius):0;
  const focusY=ty+.42*tight;
  traveller.mesh.visible=radius>(tight?1.82:submerged()?1.31:.74);
  if(s.glide)wing.mesh.visible=radius>1.2;
  const cx=tx+dx*radius,cz=tz+dz*radius;
  const cy=focusY+dy*radius;
  const lensY=s.depth?diveEye(cx,cz,min(cy,max(-.14,3.8-6*s.depth))):max(.34,lensFloor(cx,cz,cy,ty,.32)+.32,cy);
  camera.position.set(cx,lensY,cz);
  const pan=s.fishing?min(.58,radius*.128):radius*shoulder*(.105+.292*tight);
  const ahead=leadAir*sstepGL(2.7,5,radius);
  camera.lookAt(tx+cos(angle)*pan+ahead*sin(s.face),focusY+.22*pan,tz+sin(angle)*pan-ahead*cos(s.face));
}
function label(id,value){const node=el(id);if(node.textContent!==value)node.textContent=value}
function actionLabel(id,plain){
  const control=el(id),caption=el(id+'Label'),label=caption.textContent;
  if(control.getAttribute('aria-label')===label)return;
  control.setAttribute('aria-label',label);
  caption.toggleAttribute('data-plain',label===plain);
}
function hud(){
  if(trip?.sanctum)return trip.show();
  const cave=inGrotto(),rune=cave?stoneHere():-1;
  if(cave&&hollows.includes(walkingTo))walkingTo=null;
  const lane=inLane(),offer=lane&&laneAction();
  if(lane&&walkingTo&&[burrow,cups,world.fair.trader].includes(walkingTo)&&hypot(walkingTo.x-s.x,walkingTo.z-s.z)<2.44)walkingTo=null;
  const hunt=localFind(),prompt=hunt&&clue(hunt),n=hunt&&save.seek[hunt.id];
  const inn=atShop(),course=onRidge()||s.vault;
  const onPeak=save.echo===7&&s.y>=52&&!s.air&&hypot(s.x+46,s.z+118)<8;
  const bits=guide>=0?save.echo:save.mask;
  const count=(bits&1)+((bits>>1)&1)+((bits>>2)&1);
  if(hunt&&walkingTo===finds[hunt.id])walkingTo=null;
  label('goal',s.depth?(archRoute()?'鱼影石窟 · ':'潜深 · ')+s.depth.toFixed(1)+' 米':cave?(save.roots===7?'星殿 · 星萤已醒':save.roots===3?'巨根以北 · 寻找星殿':'树海暗河　'+((save.roots&1)+(save.roots>>1))+' / 2'):lane?laneHint():hunt?hunt.title+' · '+(!n?'采集'+hunt.flower:n===4?'寻找宝匣':n===5?'✓ '+hunt.stamp:
    hunt.id===2?(dusk?'金月升顶时定格':'靠近月晷'):(hunt.id?'追萤 ':'羽铃 ')+(n-1)+' / 3'):inn?inn.title+' · '+inn.name:walkingTo&&!course?'徒步追踪 · '+walkingTo.title:course?'山野行者 · 风绳岭':onPeak?(save.bloom?'云樱台 · 花铃已响':'云樱台 · 轻触花铃'):s.draft?'乘风 · 摇杆接管':guide>=0?'秘径回音　'+count+' / 3':save.done?'云冠已醒 · 自由漫游':count===3?'前往云冠':'唤醒风铃　'+count+' / 3');
  const a=course?ridgeGoal:onPeak?{x:-46,z:-120,title:'花铃'}:destination(),d=hypot(a.x-s.x,a.z-s.z);
  label('dest',a.title);label('range',Math.round(d)+' m');
  el('bearing').style.transform='rotate('+(Math.atan2(a.x-s.x,s.z-a.z)-yaw)+'rad)';
  el('heading').hidden=cave||inn||hunt||lane&&!walkingTo?true:course?s.z<58.37:onPeak?save.bloom:!s.draft&&guide<0&&save.done&&aim===3&&!followLetter&&!walkingTo;
  label('runLabel',s.diving?'深潜':s.glide?'俯冲':freeStride()&&!sprint?'滚 / 跑':'疾跑');
  label('jumpLabel',s.vault?(s.vault.a.low?'撑越':'攀登'):obstacle()?'翻越':launchReady()?'乘风':s.glide?'收翼':s.air?'滑翔':s.climb||s.braced?'蹬跳':s.swimming?(s.leaveRock?'停下':s.diving?'上浮':'下潜'):'跳跃');
  resident=!s.air&&!s.swimming&&world.people.find(p=>hypot(s.x-p.x,s.z-p.z,s.y-p.y)<2.66);
  const echo=echoHere();
  el('rest').hidden=!inn||porch<0||!!visit||s.z<inn.z+2.58*inn.k;
  if(!el('rest').hidden)label('rest',dusk?'歇到清晨':'歇到黄昏');
  if(cave){
    el('action').hidden=rune<0;if(rune>=0)label('action',rune===2?'转动星盘':'触摸 · '+glyphs[rune].title);
  }else if(offer){
    el('action').hidden=false;label('action',offer);
  }else if(hunt){
    el('action').hidden=!prompt;if(prompt)label('action',prompt);
  }else if(inn){
    el('action').hidden=false;label('action',shopLabel(inn));
  }else if(course){
    el('action').hidden=!!s.vault;
    label('action',s.z<=58.37?'敲响山铃':ridgeWalk?'停步':'沿脊前行');
  }else if(atBell()){
    el('action').hidden=false;label('action',save.bloom?'再响花铃':'敲响花铃');
  }else if(guide>=0||echo){
    el('action').hidden=s.air;
    label('action',pace?'停步':echo?'聆听 · '+echo.name:reverseTrail?'循迹返回':'循迹前行');
  }else{
    el('action').hidden=(!resident&&near<0&&porch<0)||s.air;
    label('action',resident?'交谈 · '+resident.title:near<0?(dusk?'歇到清晨':'歇到黄昏'):near===3?(save.done?'登上浮岛':'鸣响云冠'):lit(near)?'乘风起飞':'敲响风铃');
  }
  el('energy').hidden=s.energy>.998;
  el('stamina').style.transform='scaleX('+s.energy+')';
  el('stamina').style.background=exhausted?'#ffad56':'#aeffbb';
  el('notice').hidden=notice<=0;
  if(s.z< -120&&abs(s.x+16)<35&&!trip&&!walkingTo&&!fieldTarget)pointTo(!purse.snowFire?snowPost:snowCamp,!purse.snowFire?'松雪驿':'雪线营地');
  journeyHud();fieldHud();surveyLand();
  el('goal').hidden=!(trip||s.depth||cave||lane||hunt||inn||course||onPeak||s.draft||s.glide&&s.windBank>0||guide>=0);
  actionLabel('run','疾跑');actionLabel('jump','跳跃');
  if(!trailheadHud())lessonHud();
  windHud();
  if(submerged()&&!trip&&!escort)diveCompass();
}
let wetLens=0;
function frame(dt){
  if(paused)return;
  if(trip?.sanctum)return trip.draw(dt);
  if(trip?.room){sound.mute();return trip.room(dt)}
  notice-=dt;
  for(let n=Math.ceil(dt*90),i=0;i<n;i++)move(dt/n);
  flightZoom+=(Number(s.glide)-flightZoom)*(1-exp(-dt*7));
  marine.weather(dt);world.climate.update(dt,scale);
  world.update(s.time,s,dt,scale);
  const focus=world.people.find(p=>hypot(p.x-s.x,p.z-s.z)<4.55)||world.deer.find(p=>hypot(p.x-s.x,p.z-s.z)<4.55);
  const gaze=focus?Math.atan2(focus.x-s.x,s.z-focus.z)-s.face:0;
  s.glance=!(s.air||s.swimming||s.climb)&&cos(gaze)>-.13?clamp(Math.atan2(sin(gaze),cos(gaze)),-.71,.71):0;
  if(!s.air&&!s.swimming){
    const ahead=surface(s.x+.65*sin(s.face),s.z-.65*cos(s.face),s.y)-s.y;
    s.gradeWalk=clamp(ahead/.65,-.7,.7);
    s.edge=1-sstepGL(-2,-.57,ahead);
  }else s.gradeWalk=s.edge=0;
  if(trip?.drive)s.gradeWalk=s.edge=0;
  trip?.grip?.(dt);traveller.pose(s,dt);wing(s);view(dt);journeyDraw(dt);
  if((s.depth>0&&s.depth<1)||wetLens){
    wetLens=1-sstepGL(0,.37,abs(s.depth-.61));
    el('crossing').style.opacity=wetLens*.96;
  }
  uniforms.evening.value+=(Number(dusk)-uniforms.evening.value)*(1-exp(-2*dt));
  world.sunlight(uniforms.evening.value);if(!submerged())castHero(s);
  const room=atShop();
  const cone=Math.atan(Math.tan(camera.fov*PI/360)*hypot(1,camera.aspect));
  const indoors=room&&s.z<room.z+2.08*room.k&&cos(yaw)*cos(pitch)>sin(cone);
  const cavern=buried(camera,cone);
  if(submerged())lakeView(dt);
  else{
    if(cavern)camera.layers.set(3);
    else if(indoors)camera.layers.set(room.layer);
    else world.reflect(camera,s.time,scale);
    if(!s.depth)renderer.waterStep?.(s,dt);
    renderView(renderer,scene,camera,world.grass);
    if(indoors||cavern)camera.layers.set(0);
  }
  hud();
  sound.listen(s,camera);
}
// Limit the number of frames in flight independently of resolution. Keep
// sampling input at display rate. Never queue a backlog behind a slow GPU.
function frameClock(){
  let due=0,lastInput=0,rate=0,pending=0,idle=false,slow=0,until=0;
  return {
    mode:'on',
    reset(){until=slow=0},
    wake(t){lastInput=t;if(idle)due=0},
    observe(t,fps){
      if(this.mode!=='on'||idle||t<until)return;
      slow=fps<43?slow+1:0;
      if(slow>=3){until=t+20000;slow=0}
    },
    accept(t,active,testing){
      if(active)lastInput=t;
      const gap=t-lastInput;
      idle=!testing&&this.mode==='on'&&gap>=4000;
      if(testing||idle)slow=0;
      const hz=testing||this.mode==='off'?0:idle&&gap>=20000?20:this.mode==='30'||idle||t<until?30:60;
      if(rate!==hz){due=0;rate=hz}
      if(pending>=2||t+.65<due)return false;
      const span=hz?1000/hz:0;
      due=(due&&t-due<span?due:t)+span;
      return true;
    },
    submitted(queue){
      if(!queue)return;
      pending++;
      const complete=()=>pending--;
      queue.onSubmittedWorkDone().then(complete,complete);
    },
    get resting(){return idle},
    get hz(){return rate}
  };
}
const clock=frameClock();
let sample=null,report='';
function benchmarkTick(dt){
  if(!sample)return;
  const ms=dt*1000;
  if(sample.warmup>0){sample.warmup-=ms;return}
  sample.times.push(ms);sample.duration+=ms;
  if(sample.duration<=15000||!sample.n){sample.first+=ms;sample.n++}
  if(sample.duration>=45000){sample.end+=ms;sample.k++}
  if(sample.duration<60000)return;
  const {times,duration,gpu,first,end,n,k}=sample;
  gpu.sort((a,b)=>a-b);
  times.sort((a,b)=>a-b);
  const median=1000/times[floor(times.length*.5)],p99=times[floor(times.length*.99)];
  report='60 秒 · 平均 '+(1000*times.length/duration).toFixed(1)+' fps · 中位 '+median.toFixed(1)+
    ' fps · P99 '+p99.toFixed(1)+' ms · '+canvas.width+' × '+canvas.height+
    ' · 首尾各 15 秒 '+(1000*n/first).toFixed(1)+' → '+(1000*k/end).toFixed(1)+' fps'+
    (renderer.isWebGPU?' · WebGPU'+(renderer.temporal?' 时域':renderer.fine?' 柔化':' 原画'):' · WebGL2')+
    (gpu.length?' · 主通道中位 '+gpu[floor(gpu.length*.5)].toFixed(2)+' ms（'+gpu.length+' 次）':'');
  sample=null;clock.wake(performance.now());
  label('testResult',report);label('measure','测帧 · 60 秒');
  message('测帧结束 · 在设置中查看');
}
function loop(t){
  if(paused||document.hidden){requestAnimationFrame(loop);return}
  const active=!!trip?.timed||s.depth!==s.targetDepth||keys.size||look.size||padID!==null||s.air||s.tumble||s.vault||s.draft||pace||ridgeWalk||visit||s.motion>.12;
  if(!clock.accept(t,active,!!sample)){requestAnimationFrame(loop);return}
  const dt=(t-last)/1000;
  if(dt<=0){requestAnimationFrame(loop);return}
  last=t;
  if(sample&&sample.warmup<=0&&sample.duration>=sample.next){
    if(renderer.isWebGPU)renderer.timing=sample.gpu;
    sample.next+=1000;
  }
  frame(clamp(dt,.001,.067));
  clock.submitted(renderer.device?.queue);
  requestAnimationFrame(loop);
  if(trip?.room)return;
  if(sample){benchmarkTick(dt);return}
  // A deliberate idle cadence is not a device slowdown. Never feed it
  // into resolution changes or backend suggestions.
  if(idleWindow!==clock.resting){idleWindow=clock.resting;steps=elapsed=0}
  steps++;elapsed+=dt;
  if(elapsed>2){
    // A lone startup/resume callback can cover several seconds. Wait
    // for a real window instead of displaying 0 or reducing resolution.
    if(steps===1){steps=elapsed=0;return}
    fps=steps/elapsed;steps=elapsed=0;
    if(auto&&!idleWindow){
      clock.observe(t,fps);
      const next=clamp(scale+(fps<27?-.12:fps>51?.05:0),.52,1);
      if(next!==scale){scale=next;resize()}
      if(fps<23&&scale<.53)low++;else low=0;
      if(low===4&&renderer.isWebGPU)message('帧率偏低 · 可在设置中切换 WebGL2');
    }
  }
}
async function start(){
  const args=new URLSearchParams(location.search);
  const compat=args.get('backend')==='webgl2';
  renderer=compat?new THREE.WebGLRenderer({canvas,antialias:true,alpha:false}):await makeGPU(canvas,problem,args.get('gpu')==='safe');
  let mode;
  if(!args.has('inspect'))try{mode=localStorage.getItem('windvale-fine')}catch{}
  if(renderer.isWebGPU){
    renderer.temporal=!renderer.safe&&(args.has('taa')?args.get('taa')==='1':mode==='taa');
    renderer.fine=!renderer.safe&&!renderer.temporal&&mode==='on';
  }
  const prepared=renderer.prepare?.(['solid','soil',renderer.safe?'crown':'wood','water',renderer.safe?'vertexGrass':'blades','leaves','understory','figure']);
  if(!args.has('inspect')&&['hd','eco'].includes(args.get('quality'))){
    auto=false;scale=args.get('quality')==='hd'?1:.7;
  }
  resize();window.addEventListener('resize',resize);
  // Deep links can call hud() immediately. Resolve the ledger first,
  // then build the resource index once the terrain heights exist.
  loadPurse();
  world=makeWorld(renderer,scene,save);
  buildField();startVillage();marine.init();
  traveller=makeTraveller(scene,(x,z)=>trip?.sanctum?0:surface(x,z,s.y));wing=makeWing(scene);sound=createSoundscape();
  for(const m of [traveller.mesh,traveller.contact,wing.mesh,world.chime.halo])m.layers.enable(3);
  traveller.mesh.layers.enable(4);
  castHero=movingShadow(renderer,traveller.mesh,wing.mesh,world);
  if(!moonVault.travelTo(args.get('ruin'))){
  if(args.has('moon'))moonVault.arriveMoon();
  else if(args.has("marine"))marine.start();
  else if(args.has('snow'))snowEntry();
  else if(['west','east'].includes(args.get('cave')))rootEntry(Number(args.get('cave')==='east'));
  else if(args.has('whale')){
    place({x:6,z:-13.1});yaw=0;pitch=-.24;
    Object.assign(s,{swimming:true,diving:true,depth:8.5,targetDepth:8.5,y:-8.5,face:yaw});
  }
  else if(args.has('shoal'))lakeTrip(args.get('shoal')!=='shallow');
  else if(args.get('dive')==='1'){
    place({x:4,z:-25.6});yaw=.2;pitch=.24;
    Object.assign(s,{swimming:true,diving:true,depth:10.8,targetDepth:10.8,y:-10.8,face:yaw});
  }
  else if(args.get('lake')==='1'){place({x:4,z:-25.6});yaw=.2;pitch=.55}
  else if(lanternSites.includes(args.get('meet')))meetWho(args.get('meet'));
  else if(/^[123]$/.test(args.get('seek')))expedition(Number(args.get('seek'))-1);
  else if(['bread','tea'].includes(args.get('shop')))visitShop(args.get('shop')==='tea'?1:0);
  else if(args.get('ridge')==='1')enterRidge();else if(args.get('wind')==='1'&&save.echo===7)toCourt();else if(args.get('trail')==='1'||args.get('wind')==='1')enterTrail();else place(spawn);
  }
  await prepared;
  controls(args);initTrailhead(args);traveller.pose(s,1);frame(1/60);
  el('load').hidden=true;
  const page=Number(args.get('play'))-27;
  if(args.has('today'))showBook(-12);
  if(args.has('atlas'))el('quest').click();
  if(args.get('farm')==='arrive'){arrive(plot.x,plot.z+6.4);pitch=.27;if(!purse.cabin)showBook(villageHome)}else if(args.has('farm'))showBook(villageHome);else if(args.has('calendar'))showBook(-10);else if(args.has('learn'))openClass();else if(chapters[page])showBook(page);
  if(args.has('inspect'))window.wv={moonVault,marine,dayIdeas,get escort(){return escort},walkPlan,chartState,get tour(){return tour},sound,journeyDraw,friends,get pal(){return pal},locals,lodge,shoreCast,steer(x,z=0){touch.x=x;touch.y=z},purse,get trip(){return trip},get school(){return school},archStone,archRoute,lakeTrip,frameClock,benchmarkTick,draw(full=false){if(submerged())return lakeView();renderView(renderer,scene,camera,world.grass,full)},bridge,obstacle,castHero,trail,relics,surface,camera,traveller,wing,s,uniforms,frame,scene,view,world,renderer,save,place,sites,goals,bed,jump,action,
    advance(seconds){notice-=seconds;for(let i=0;i<Math.round(seconds*90);i++)move(1/90);hud()},
    orbit(a,p){yaw=a;pitch=p},resume:()=>requestAnimationFrame(loop)};
  else{last=performance.now();clock.wake(last);clock.submitted(renderer.device?.queue);requestAnimationFrame(loop)}
}
function ringBell(i){
  const ctx=sound.context;
  if(!sound.enabled.effects||!ctx)return;
  sound.cue('stone');
  const notes=[392,493.88,587.33,783.99];
  (i===3?notes:[notes[i]]).forEach((hz,k)=>{
    for(const [ratio,amp,span] of [[1,.31,3],[2,.095,2.2],[2.72,.043,.9],[4.17,.023,.45]]){
      const at=ctx.currentTime+k*.26,o=ctx.createOscillator(),g=ctx.createGain();
      o.frequency.value=hz*ratio;g.gain.setValueAtTime(0,at);
      g.gain.linearRampToValueAtTime(amp+.00001,at+.013);
      g.gain.exponentialRampToValueAtTime(.00001,at+span);
      o.connect(g);g.connect(sound.output);o.start(at);o.stop(at+span);
    }
  });
}
let relief;
function controls(args){
  const pad=el('pad'),run=el('run'),panel=el('panel');
  function stick(x=0,y=0){
    const r=pad.clientWidth*.32;
    const span=hypot(x,y);
    const strength=clamp((span/r-.105)/.895,0,1),factor=span>0?strength/span:0;
    touch.x=x*factor;touch.y=-y*factor;
    el('knob').style.transform='translate('+touch.x*r+'px,'+-touch.y*r+'px)';
  }
  let tapPal,runStart=0,canTap=false,jumpID=null;
  function release(){
    tapPal=jumpID=null;canTap=s.spring=s.queueLeap=false;
    trip?.reel?.(false);
    padID=runID=null;stick();look.clear();keys.clear();sprint=false;run.classList.remove('held');
  }
  window.addEventListener('blur',release);
  function resumeClock(){
    renderer.resetHistory?.();
    last=performance.now();clock.wake(last);steps=elapsed=0;
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&!args.has('inspect'))bank();
    release();resumeClock();
  });
  for(const key of ['pointerdown','wheel','keydown'])window.addEventListener(key,()=>{
    if(clock.resting)steps=elapsed=0;
    clock.wake(performance.now());
  },{passive:true,capture:true});
  pad.onpointerdown=e=>{
    if(padID!==null)return;
    padID=e.pointerId;pad.setPointerCapture(padID);pad.onpointermove(e);
  };
  pad.onpointermove=e=>{
    if(e.pointerId!==padID)return;
    const b=pad.getBoundingClientRect();stick(e.clientX-b.x-b.width/2,e.clientY-b.y-b.height/2);
  };
  pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=e=>{
    if(e.pointerId===padID){padID=null;stick()}
  };
  run.onpointerdown=e=>{
    if(trip?.drive&&!trip.sanctum){marine.outlook();hud();return}
    if(runID!==null)return;
    runStart=e.timeStamp;canTap=freeStride();
    runID=e.pointerId;run.setPointerCapture(runID);sprint=true;run.classList.add('held');
  };
  run.onlostpointercapture=run.onpointercancel=run.onpointerup=e=>{
    if(e.pointerId!==runID)return;
    runID=null;sprint=false;run.classList.remove('held');
    if(canTap&&e.type==='pointerup'&&e.timeStamp-runStart<185)rollForward();
    canTap=false;
  };
  run.onclick=e=>{if(!e.detail)rollForward()};
  const leap=el('jump');
  leap.onpointerdown=e=>{
    e.preventDefault();
    if(jumpID!==null)return;
    jumpID=e.pointerId;leap.setPointerCapture(jumpID);jump(true);
  };
  leap.onlostpointercapture=leap.onpointercancel=leap.onpointerup=e=>{
    if(jumpID===e.pointerId){jumpID=null;s.spring=false}
  };
  el('jump').onclick=e=>{if(!e.detail)jump()};
  const interact=el('action');
  let heldSince=0,skipTap=false;
  interact.onpointerdown=e=>{
    if(trip?.id!==fishing||trip.phase!==4)return;
    heldSince=performance.now();interact.setPointerCapture(e.pointerId);trip.reel(true);
  };
  interact.onpointerup=interact.onpointercancel=e=>{
    skipTap=heldSince>0&&performance.now()-heldSince>205;
    heldSince=0;trip?.reel?.(false);
  };
  interact.onclick=e=>{if(!skipTap||!e.detail)action();skipTap=false};
  el('rest').onclick=restHere;
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onpointerdown=e=>{
    tapPal=!look.size&&e.button===0&&(!trip||trip.id===villageHome&&!trip.room)&&!photo?e:null;
    canvas.setPointerCapture(e.pointerId);look.set(e.pointerId,e);
  };
  canvas.onpointermove=e=>{
    if(tapPal&&hypot(e.clientX-tapPal.clientX,e.clientY-tapPal.clientY)>7)tapPal=null;
    const prev=look.get(e.pointerId);
    if(!prev)return;
    look.set(e.pointerId,e);
    if(look.size===1){
      if(photo){
        photo.a+=(e.clientX-prev.clientX)*.006;
        photo.p=clamp(photo.p+(e.clientY-prev.clientY)*.0046,-1.12,1.31);reframe();return;
      }
      yaw+=(e.clientX-prev.clientX)*.006;
      pitch=clamp(pitch+(e.clientY-prev.clientY)*.0046,s.diving?-1.32:-.48,1.21);
    }else if(look.size===2){
      const other=[...look.values()].find(p=>p!==e);
      const d=p=>hypot(p.clientX-other.clientX,p.clientY-other.clientY);
      if(photo){magnify(max(1,d(prev))/max(1,d(e)));return}
      zoom=clamp(zoom+.024*(d(prev)-d(e)),3,11);
    }
  };
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{look.delete(e.pointerId);tapPal=null};
  canvas.onpointerup=e=>{
    look.delete(e.pointerId);
    const down=tapPal;tapPal=null;
    if(!down||down.pointerId!==e.pointerId||e.timeStamp-down.timeStamp>450||paused||photo||trip&&(trip.id!==villageHome||trip.room)||
      s.air||s.swimming||hypot(e.clientX-down.clientX,e.clientY-down.clientY)>7)return;
    const b=canvas.getBoundingClientRect();
    if(tapField(e,b)||trip)return;
    let best=clamp(b.height*.054,26,56),pick=-1;
    for(const i of [0,1,2]){
      if(!joined(i)&&(!i||!hereAt(dens[i])||heart(i)))continue;
      const f=i?friends[i]:pal;
      if(!f?.mesh.visible||distanceTo(f)>5)continue;
      const p=f.mesh.position.clone();
      p.y+=i?.11:.56;p.project(camera);
      const d=hypot(e.clientX-b.left-(1+p.x)*b.width/2,e.clientY-b.top-(1-p.y)*b.height/2);
      if(abs(p.z)<1&&d<best){pick=i;best=d}
    }
    if(pick>=0)petMoment(pick);
  };
  canvas.onwheel=e=>{if(photo)magnify(exp(e.deltaY*.0017));else zoom=clamp(zoom+e.deltaY*.006,3,11);e.preventDefault()};
  const hudRoot=el('hud'),scroll=el('sheetBody');
  let returnFocus;
  function close(){
    previewPath=null;walkTicket++;
    hush();
    const wasOpen=!panel.hidden;
    panel.hidden=true;hudRoot.inert=false;paused=false;release();resumeClock();label('reset','重新启程');
    if(wasOpen)(returnFocus||el('bag')).focus({preventScroll:true});
    returnFocus=null;
  }
  const sliceButtons=[...panel.querySelectorAll('[data-show]')];
  const switchPage=button=>{
    for(const tab of button.parentElement.children){
      const active=tab===button;
      tab.setAttribute('aria-pressed',active);el(tab.dataset.show).hidden=!active;
    }
    scroll.scrollTop=0;
    if(button.dataset.show==='taskView')updateTracking();
  };
  for(const button of sliceButtons)button.onclick=()=>switchPage(button);
  function updateTracking(){
    const marker=fieldTarget||walkingTo||(followLetter&&save.letter<2?world.people[save.letter]:guide>=0?trail[guide]:null);
    el('trailStatus').hidden=!marker;
    if(marker)label('trailName',marker.title||'水帘秘径');
  }
  el('untrack').onclick=()=>{
    forgetRoute();selectedPlace=walkingTo=fieldTarget=null;followLetter=false;stopTrail();
    updateTracking();drawMap();hud();sliceButtons[1].focus();
  };
  el('halt').onclick=()=>{forgetRoute();hud()};
  installChart();el('map').addEventListener('click',updateTracking);
  backToWorld=close;
  el('repeatHint').onclick=()=>speakHint(el('sayHint').textContent);
  el('skipHint').onclick=()=>{dismissTrailhead();if(trip?.practice)stopTrip();endCoach();hud()};
  el('teachFish').onclick=()=>openClass(fishing);
  showBook=(id=-1,text='')=>{
    const repeat=!panel.hidden&&!el('bookPage').hidden&&bookPage===id&&text;
    const previousScroll=repeat?scroll.scrollTop:0;
    const name=button=>button.getAttribute('aria-label')||button.textContent;
    const active=repeat?name(document.activeElement):'';
    if(!repeat)open('bookPage');
    hush();pageOf(id,text);
    scroll.scrollTop=previousScroll;
    if(active){
      const buttons=[...el('entries').querySelectorAll('button')];
      (buttons.find(b=>name(b)===active&&!b.closest('[hidden]'))||
        el('entries').querySelector('.partitions [aria-pressed=true]')||el('close')).focus({preventScroll:true});
    }
  };
  el('bag').onclick=()=>{if(trip?.sanctum)return trip.hint();if(tour===4)tourSet(5);showBook(-2)};
  el('extra').onclick=()=>useField(true);
  function open(tab){
    endStreet();
    hush();
    if(panel.hidden)returnFocus=hudRoot.contains(document.activeElement)?document.activeElement:null;
    el('bookPage').hidden=tab!=='bookPage';
    release();sound.mute();paused=true;panel.hidden=false;hudRoot.inert=true;
    el('chat').hidden=tab!=='chat';panel.classList.toggle('dialogue',tab==='chat');
    el('atlas').hidden=tab!=='atlas';el('config').hidden=tab!=='config';
    el('shelf').classList.toggle('ledger',tab==='bookPage');
    el('chart').setAttribute('aria-pressed',tab==='atlas');
    el('settings').setAttribute('aria-pressed',tab==='config');
    if(tab!=='bookPage')bookNav(null);
    scroll.scrollTop=0;el('close').focus();
    if(tab==='atlas'){
      switchPage(sliceButtons[0]);drawMap();fieldBook(close);laneBook(close);rootsBook(close);
      label('story',save.done?'四声和鸣 · 云冠已开启':save.mask===7?
        '前往北方石门，奏响最后一音。':'在三座风铃塔下敲铃。已唤醒 '+goals.slice(0,3).filter((g,i)=>lit(i)).length+' / 3');
      label('errand',save.letter===0?'✉　麦穗来信 · 找到风车村的穗禾':save.letter===1?
        '✉　麦穗来信 · 送往赤陶岭的陶伯':'✓　信已送达 · 已获得青瓷翼');
      el('errand').disabled=save.letter===2;
      el('errand').onclick=()=>{
        if(save.letter>=2)return;
        const p=world.people[save.letter];
        stopTrail();walkingTo=null;followLetter=true;yaw=Math.atan2(p.x-s.x,s.z-p.z);close();
      };
      const count=relics.filter(a=>a.bit&save.echo).length;
      label('path',guide>=0?'停止秘径引导':'水帘秘径 · 从栈桥出发　'+count+' / 3');
      el('path').onclick=()=>{
        if(guide>=0)stopTrail();
        else enterTrail();
        close();hud();
      };
      world.inns.forEach((a,i)=>{
        const button=el(i?'tea':'bread');
        button.textContent=(save.tastes&a.bit?'✓　':'')+a.title;
        button.onclick=()=>{visitShop(i);close();hud()};
      });
      el('campTrip').hidden=purse.snowFire!==2;
      el('campTrip').onclick=()=>{snowEntry(true);close();hud()};
      el('snow').onclick=()=>{snowEntry();close();hud()};
      el('ridge').onclick=()=>{enterRidge();close();hud()};
      el('summitTrip').hidden=save.echo!==7;
      label('summitTrip','星环遗迹 · 乘风起点');
      el('summitTrip').onclick=()=>{toCourt();close();hud()};
      el('bloomTrip').hidden=!save.bloom;
      label('bloomTrip','云樱台 · 峰顶花树');
      el('bloomTrip').onclick=()=>{toBloom();close();hud()};
      el('pins').replaceChildren();el('bells').replaceChildren();
      goals.forEach((g,i)=>{
        const pin=document.createElement('button'),tag=document.createElement('b');
        pin.style.color=g.css;pin.textContent=(lit(i)?'◆　':'◇　')+g.title;
        tag.textContent=lit(i)?'传送':(!walkingTo&&!followLetter&&aim===i?'引导中':'设为目标')+'　'+Math.round(hypot(g.x-s.x,g.z-s.z))+' m';
        pin.append(tag);el('pins').append(pin);
        const step=packButton(el('bells'),(lit(i)?'✓　':'◇　')+g.title,()=>pin.click());
        if(i===aim&&!lit(i))step.setAttribute('aria-current','step');
        pin.onclick=()=>{
          stopTrail();walkingTo=null;followLetter=false;
          if(i===3&&save.done)skyLanding();
          else if(lit(i)){place(g);aim=firstGoal()}
          else{aim=i;yaw=Math.atan2(g.x-s.x,s.z-g.z)}
          close();
        };
      });
    }else if(tab==='config'){
      switchPage(sliceButtons[sample||report?4:3]);buttonText();
      label('device',(renderer.isWebGPU?'WebGPU':'WebGL2')+'　'+(fps?'刚才 '+(fps<1?'<1':Math.round(fps))+' fps　':'采样中　')+canvas.width+' × '+canvas.height+(renderer.safe?' · 兼容模式':renderer.isWebGPU?' · 计算草地':''));
      label('backend','切换到 '+(renderer.isWebGPU?'WebGL2':'WebGPU'));
    }
  }
  // Keep a single set of accessible reply controls. Restore it to the
  // paused journal for longer encounters when this conversation ends.
  const speech=el('chat'),dock=speech.parentNode,anchor=speech.nextSibling;
  const css=document.createElement('style');
  css.textContent=`
    body>#chat{position:fixed;top:12%;left:50%;transform:translateX(-50%);width:min(94vw,450px);z-index:18;pointer-events:none;text-align:center;color:#fff6de;text-shadow:0 2px 4px #071c25}
    body>#chat h2{font-size:16px;margin:0;color:#ffde92}
    body>#chat p{margin:4px 0;padding:5px 15px;font-size:15px;line-height:1.48;background:linear-gradient(90deg,transparent,#0b262bc9 13% 87%,transparent)}
    body>#chat .row{display:flex;justify-content:center;gap:8px}
    body>#chat button{pointer-events:auto;min-height:44px;flex:none;border-radius:24px;background:#143830ed;padding:5px 16px;border:1px solid #ffdfa279;color:#fff4ce}
    @media(max-height:480px){body>#chat{top:4%;width:56vw}body>#chat p{font-size:13px}}
  `;
  document.head.append(css);
  chat=p=>{
    endStreet();
    const live=p===world.people[0]||p===world.people[1]||p===world.inns[0]||p===world.inns[1];
    if(!live)open('chat');
    else{
      document.body.append(speech);speech.hidden=false;
      const near=()=>!trip&&(p.rig?atShop()===p&&s.z<p.z+2.32*p.k:hereAt(p));
      streetTalk={node:speech,a:p,near,until:s.time+18,restore(){
        document.getElementById('takeLoaf')?.remove();
        speech.hidden=true;dock.insertBefore(speech,anchor);
        el('later').onclick=close;el('reply').onclick=null;
      }};
      el('later').onclick=endStreet;
      s.face=bearing(s,p);
    }
    if(p===coastActor||p===shoreTales.ruin){coastTalk(p,close);return}
    if(p===world.fair.trader){barter(close);return}
    if(p.rig){
      const line=uniforms.weather.value.x>.3?'外面雨大，进来暖暖手。':dusk?'赶在收铺前来啦。':'风车今天转得真快。';
      label('speaker',p.name+' · '+p.title);
      label('words',line+(p.tea?'我用山泉泡了今年的头茬茶，尝一盏吗？':'穗禾捎来了新磨的麦粉，给你烤一个脆皮圆包吧。'));
      label('reply',p.tea?'请沏茶':'请烤面包');el('later').hidden=false;
      if(live&&!p.tea){
        const buy=document.createElement('button');
        buy.textContent='带走 · 10币';buy.id='takeLoaf';
        buy.onclick=()=>{
          if(!stayClose())return endStreet();
          if(!exchange({coins:-10,loaf:1}))return label('words',purse.coins<10?'一份面包要 10 风币。':'行囊满了，先腾个位置吧。');
          endStreet();gesture('give',p);sound.cue('wood');message('收好一份麦香面包');
        };
        el('reply').after(buy);
      }
      el('reply').onclick=()=>{
        if(live&&!stayClose())return endStreet();
        p.started=s.time;sound.cue('wood');
        if(live){endStreet();s.ring=1}else close();
        hud();
      };
      return;
    }
    const giving=save.letter===0&&p===world.people[0];
    const receiving=save.letter===1&&p===world.people[1];
    label('speaker',p.title+' · '+p.job);
    label('words',save.gifts===15&&p===world.people[0]&&save.letter===2?'昨晚南巷的灯一直亮到露水落下。阿绫还留了一盏月蛾灯给我。':giving?'这是我母亲画的麦穗。能帮我把图样捎给赤陶岭的陶伯吗？他在风铃塔东南边的陶罐旁。':
      receiving?'这笔弯弯的穗尖，我认得。我把麦穗烧在风铃上，托人挂到穗禾的摊前。这副青瓷色的翼面，送给你。':
      p===world.people[0]?(save.letter===1?'过湖后往赤陶岭走。陶伯就在风车西边，摊前摆着一排陶罐。':
        '看，摊前的青瓷铃上有母亲画的麦穗。风从湖上吹来的时候，它就会唱歌。'):
        (save.letter===0?'我在等风车村的图样。路过磨坊时，替我问问戴草帽的穗禾吧。':
        '风筝翼上那抹青色，是我照着雨后的湖水调的。飞起来试试吧。'));
    const news=villageGreeting(p===world.people[1]?1:0);
    if(news&&!giving&&!receiving&&!(p===world.people[0]&&save.gifts===15))label('words',news);
    label('reply',giving?'收下图样':receiving?'交付图样':'告别');
    el('later').hidden=!(giving||receiving);
    el('reply').onclick=()=>{
      if(live&&!stayClose())return endStreet();
      if(giving||receiving){
        gesture('give',p);s.gesture.pattern=giving?'take':'send';
        save.letter=giving?1:2;write();walkingTo=null;followLetter=giving;
        if(giving){const target=world.people[1];yaw=Math.atan2(target.x-s.x,s.z-target.z)}
        if(receiving){s.energy=1;ringBell(2)}
        message(giving?'收到麦穗图样 · 前往赤陶岭':'青瓷翼 · 滑翔更省体力');
      }
      if(live)endStreet();else close();
    };
  };
  el('later').onclick=close;
  el('chart').onclick=()=>{if(tour===8)tourSet(9);open('atlas')};
  el('quest').onclick=()=>{
    if(trip?.sanctum)return trip.exit();
    if(trip?.drive)return showBook(-13);
    el('chart').click();
  };
  el('settings').onclick=()=>open('config');el('close').onclick=close;
  panel.onclick=e=>{if(e.target===panel)close()};
  el('pool').onclick=()=>{lakeTrip(false);close()};
  el('rock').onclick=()=>{lakeTrip(true);close()};
  el('home').onclick=()=>{place(spawn);aim=firstGoal();close()};
  el('dusk').onclick=e=>{manualSun();dusk=!dusk;e.currentTarget.textContent=dusk?'切换白昼':'切换黄昏'};
  if(renderer.safe){
    const normal=el('normal');
    normal.hidden=false;
    normal.onclick=()=>{const u=new URL(location.href);u.searchParams.delete('gpu');location.href=u};
    try{
      const saved=sessionStorage.getItem('windvale-gpu-error');
      if(saved){el('log').textContent=saved;el('config').append(el('diagnostic'))}
    }catch{}
  }else if(renderer.isWebGPU){
    const fine=el('fine'),taa=el('taa');
    function sync(){
      label('fine','细边柔化 · '+(renderer.fine?'开':'关'));
      label('taa','时域抗锯齿 · '+(renderer.temporal?'开':'关'));
      taa.setAttribute('aria-pressed',String(renderer.temporal));
    }
    fine.hidden=taa.hidden=false;
    sync();
    fine.onclick=taa.onclick=e=>{
      if(sample){sample=null;report='抗锯齿已改变，请重新测帧';buttonText()}
      const key=e.currentTarget===taa?'temporal':'fine';
      const enable=!renderer[key];
      renderer.fine=renderer.temporal=false;
      renderer[key]=enable;renderer.resetHistory();sync();
      try{localStorage.setItem('windvale-fine',renderer.temporal?'taa':renderer.fine?'on':'off')}catch{}
      if(args.has('taa')){
        args.delete('taa');const u=new URL(location.href);u.searchParams.delete('taa');
        try{history.replaceState(null,'',u)}catch{}
      }
    };
  }
  if(!auto)label('quality','画质 · '+(scale===1?'高清':'省电'));
  el('quality').onclick=e=>{
    clock.reset();
    if(auto){auto=false;scale=1}
    else if(scale===1)scale=.7;
    else auto=true;
    e.currentTarget.textContent='画质 · '+(auto?'自动':scale===1?'高清':'省电');resize();
  };
  function buttonText(){
    label('pacing','帧率 · '+({on:'智能',off:'不限',30:'上限 30'})[clock.mode]);
    label('measure',sample?'停止测帧':'测帧 · 60 秒');
    label('testResult',sample?'测帧暂停中 · 关闭设置继续':report);
  }
  el('pacing').onclick=()=>{
    clock.reset();clock.mode=({on:'off',off:'30',30:'on'})[clock.mode];
    try{localStorage.setItem('windvale-limit',clock.mode)}catch{}
    buttonText();
  };
  try{const mode=localStorage.getItem('windvale-limit');if(['off','30'].includes(mode))clock.mode=mode}catch{}
  buttonText();
  el('measure').onclick=()=>{
    if(sample){sample=null;buttonText();return}
    sample={times:[],gpu:[],first:0,n:0,end:0,k:0,next:0,duration:0,warmup:5000};buttonText();close();
  };
  el('backend').onclick=()=>{
    const u=new URL(location.href);
    if(auto)u.searchParams.delete('quality');else u.searchParams.set('quality',scale===1?'hd':'eco');
    if(renderer.isWebGPU)u.searchParams.set('backend','webgl2');else u.searchParams.delete('backend');
    location.href=u;
  };
  el('reset').onclick=e=>{
    if(e.currentTarget.textContent==='重新启程'){e.currentTarget.textContent='确认清除进度';return}
    if(purse.sunClock){dusk=false;label('dusk','切换黄昏')}
    seenTips.clear();try{localStorage.removeItem('windvale-tips')}catch{}
    chartState.known.clear();chartState.marks=[];selectedPlace=null;saveChart();dismissTrailhead();endCoach();resetJourney();save.roots=0;save.spark=false;world.delve.reset();
    save.gifts=0;world.fair.reset();world.climate.cancelShower();
    Object.assign(save,readPages({}));
    save.tastes=0;for(const inn of world.inns)inn.started=null;
    save.bloom=false;save.echo=0;save.mask=0;save.done=false;save.letter=0;followLetter=false;write();notice=0;el('home').click();
  };
  function enterPhoto(){
    panel.hidden=true;el('hud').hidden=true;el('studio').hidden=false;
    release();sound.mute();paused=true;
    const center=new V(s.x,s.y+(s.swimming?.37:s.glide?1.33:1),s.z);
    photo={a:s.face+(s.braced?.62:PI+(s.glide?-.52:.35)),p:s.glide?-.147:.035,focus:new V(),center};
    photo.targets=submerged()?fishSubjects():nearbySubjects();
    photo.original={a:photo.a,p:photo.p,lens:s.glide?3:submerged()?2:s.air||s.braced||s.motion>.15?2:0};
    photo.next=0;
    el('subject').hidden=!photo.targets.length;
    showNext();
    preset(photo.original.lens);
    resize();
  }
  function discard(){
    if(!photo)return;
    if(photo.url)URL.revokeObjectURL(photo.url);
    photo.url=null;
    el('print').hidden=true;el('still').removeAttribute('src');el('save').removeAttribute('href');
  }
  function leave(){
    if(!photo)return;
    discard();cancelAnimationFrame(photo.queued);photo=null;
    el('studio').hidden=true;el('hud').hidden=false;
    close();resize();view();
  }
  function showNext(){
    const current=photo.subject?.a;
    if(current&&friends.includes(current))return label('subject',current.title+'　换焦 ›');
    label('subject','对焦 · '+(photo.targets[photo.next]?.a.title??'旅人'));
  }
  el('subject').onclick=()=>{
    const target=photo.subject=photo.targets[photo.next];
    photo.next=(photo.next+1)%(photo.targets.length+1);
    showNext();
    if(target){
      photo.p=target.p;
      const angle=target.a.face+PI;
      const {x,y,z}=target.center;
      // Try both cheeks before letting the lens back into a trunk.
      photo.a=angle-.64;
      const reach=max(1.76,1.09*target.a.size*max(target.height,target.width/camera.aspect));
      for(const a of submerged()?[angle+1.35,angle-1.35,angle+.82,angle-.82,angle]:[angle+.64,angle-.64,angle+1.27,angle-1.27,angle]){
        const dx=-sin(a)*cos(photo.p),dy=sin(photo.p),dz=cos(a)*cos(photo.p);
        if(viewRange(reach,x,y,z,dx,dy,dz,.09)<reach*.78)continue;
        if(photo.animals.some(({a:b,y:h,r})=>{
          const u=b.x-x,v=h-y,w=b.z-z,t=u*dx+v*dy+w*dz;
          return b!==target.a&&t>0&&t<reach+r&&u*u+v*v+w*w-t*t<r*r;
        }))continue;
        photo.a=a;break;
      }
      preset(2);
    }else{
      Object.assign(photo,photo.original);
      preset(photo.lens);
    }
  };
  el('compose').onclick=enterPhoto;
  el('leave').onclick=leave;
  el('lens').onclick=()=>preset((photo.lens+1)%lenses.length);
  el('reverse').onclick=()=>{photo.a+=PI;reframe()};
  el('retake').onclick=discard;
  el('snap').onclick=()=>{
    const session=photo;
    if(!session)return;
    // WebGL discards its drawing buffer after compositing. Read back in
    // this task on both backends so the picture never includes controls.
    photoView();
    canvas.toBlob(blob=>{
      if(session!==photo||session.url)return;
      if(!blob){label('snap','重试');return}
      photo.url=URL.createObjectURL(blob);
      el('still').src=photo.url;el('save').href=photo.url;
      el('print').hidden=false;
    },'image/png');
  };
  window.addEventListener('keydown',e=>{
    if(trip?.sanctum&&!paused){
      if(e.repeat)return;
      if(e.code==='Escape')return trip.exit();
      if(['KeyP','KeyM','KeyB'].includes(e.code))return trip.hint();
    }
    if(trip?.room){
      if(e.code==='Escape'&&!e.repeat)trip.cancelEdit();
      if(/^(Key[WASD]|Arrow)/.test(e.code)){keys.add(e.code);e.preventDefault()}
      return;
    }
    if(photo){
      if((e.code==='Escape'||e.code==='KeyP')&&!e.repeat){
        if(photo.url)discard();else leave();
      }
      return;
    }
    if(e.code==='KeyP'&&!paused&&!e.repeat&&!e.ctrlKey&&!e.metaKey){enterPhoto();return}
    if(e.code==='Escape'&&paused){close();return}
    if(e.code==='Tab'&&!panel.hidden){
      const stops=[...panel.querySelectorAll('button:not([disabled]),input,summary')].filter(n=>n.getClientRects().length);
      const edge=e.shiftKey?stops[0]:stops.at(-1);
      if(document.activeElement===edge||!panel.contains(document.activeElement)){
        e.preventDefault();(e.shiftKey?stops.at(-1):stops[0])?.focus();
      }
      return;
    }
    if(e.code==='KeyB'&&!e.repeat){paused?close():showBook(-2);return}
    if(e.code==='KeyM'&&!e.repeat){paused?close():open('atlas');return}
    if(paused||e.ctrlKey||e.metaKey||e.altKey)return;
    keys.add(e.code);
    if(e.code==='Space'){e.preventDefault();if(!e.repeat)jump(true)}
    if(e.code==='KeyR'&&!e.repeat)rollForward();
    if(e.code==='KeyE'&&!e.repeat){trip?.reel?.(true);action()}
    if(e.code==='KeyF'&&!e.repeat)useField(true);
  });
  window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Space')s.spring=false;if(e.code==='KeyE')trip?.reel?.(false)});
}
start().catch(problem);
