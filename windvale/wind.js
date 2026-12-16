// The courier can leave the thermal at any time. Derive the exit velocity
// from the current segment, independent of the frame rate.
const windPeak={x:-46,z:-118,title:'云樱台'};
function starLift(d){return purse.chord===5&&hypot(d.x+38,d.z+69.74)<.56}
function rideWind(p,dt){
  const d=p.draft,t=d.time+=dt;
  if(starLift(d)){
    const u=sstepGL(.65,4,t);
    d.px=mix(d.x,-44.6,u);d.pz=mix(d.z,-94,u);
    d.heading=0;
    p.vy=(3.37+43.1*sstepGL(0,4,t)-p.y)/dt;
    yaw=steer(yaw,0,min(1,dt*4));
    pitch=mix(pitch,.12,min(1,dt*3));
    return;
  }
  const u=sstepGL(.86,6.5,t),curve=sin(u*PI),h=clamp(t/5.28,0,1);
  d.px=mix(d.x,-46,u)-6.4*curve;
  d.pz=mix(d.z,-116.45,u);
  const target=3.37+52.42*h*(2-h)-2.92*max(0,t-5.28)**2;
  p.vy=(target-p.y)/dt;
  d.heading=Math.atan2(-46-d.x-6.4*PI*cos(u*PI),116.45+d.z);
  if(t<1)d.heading*=t;
  yaw=steer(yaw,d.heading,min(1,dt*3));
  pitch+=(-.22+.46*sstepGL(2,5,t)-.31*sstepGL(5.2,6.3,t)-pitch)*(1-exp(-dt*3.6));
}

function windGarden(scene,save){
  const b=batch(),petals=batch(),r=sequence(37614),wood=0x643a39;
  // A crooked flowering tree. Limbs divide below separate swept canopies.
  const trunk=[[-47.9,52.82,-121],[-48.3,54.57,-121.1],[-47.39,55.91,-121.37],[-47.68,57.28,-121.38],[-46.37,58.85,-121.64]];
  for(let j=0;j<4;j++)b.rod(trunk[j],trunk[j+1],.81-j*.157,wood,.73-j*.17,9,8);
  for(let j=0;j<11;j++){
    const a=2.4*j;
    b.rod([-48,53.57,-121],[-48+2.28*cos(a),52.95,-121+1.93*sin(a)],.33,wood,.06,6,8);
  }
  barriers.push({x:-48,z:-121,r:.86,bottom:52.9,top:59});
  function flowers(x,y,z,w){
    for(let j=0;j<13;j++){
      const a=j*2.4,u=w*.84*Math.sqrt(j/13),h=.47*r();
      const X=x+u*cos(a),Y=y+h-.4*u,Z=z+u*sin(a)*.78;
      const c=blend(0xb53b65,0xffc2c8,.32+.67*r());
      b.orb(X,Y,Z,w*.52,.49+w*.16,w*.49,c,2,6);
      for(let k=0;k<27;k++){
        const ang=k*2.4,cy=r()*2-1,rad=Math.sqrt(1-cy*cy);
        const i=X+w*.49*rad*cos(ang),v=Y+(.52+w*.16)*cy,l=Z+w*.5*rad*sin(ang),s=.11+r()*.22;
        petals.face([i-s,v,l],[i,v+.73*s,l-.51*s],[i+s,v+.06,l],[i,v-.51*s,l+.42*s],
          blend(c,0xfff5de,r()*.93),2);
      }
    }
  }
  for(const [j,x,y,z,w] of [[2,-51.2,56.9,-120,2.17],[2,-49.6,57.8,-123,2.8],[3,-44.2,57.22,-122,2.36],
      [4,-45.72,59.47,-121,3.29],[3,-49.1,58.67,-119.6,2.26],[2,-51.36,55.8,-122.4,1.46],[4,-43,58,-119.9,1.7]]){
    const q=trunk[j],fork=[mix(q[0],x,.62),y-.94,mix(q[2],z,.61)];
    b.rod(q,fork,.28,wood,.146,7,8);b.rod(fork,[x,y,z],.174,wood,.065,6,8);
    for(let k=0;k<5;k++)b.rod(fork,[x+w*.72*cos(k*2.4),y-.17,z+w*.64*sin(k*2.4)],.11,wood,.031,5,8);
    flowers(x,y,z,w);
  }
  // A suspended bronze bell and small prayer strips tied to its braided rope.
  for(const side of [-1,1]){
    const x=-46+side*1.51;
    b.lathe(x,53,-120,[[-.05,.42],[.48,.38],[.54,.26],[3.13,.174],[3.41,.24],[3.6,0]],8,jade);
    b.box(x,53.64,-120,.62,.12,.62,gold,0,3);
    barriers.push({x,z:-120,r:.25,bottom:52.8,top:56.5});
  }
  for(let j=0;j<18;j++){
    const a=j/18,c=(j+1)/18;
    const pt=u=>[-47.51+3.02*u,56.26-.48*sin(u*PI),-120];
    b.rod(pt(a),pt(c),.057,j%2?gold:ivory);
    if(j%3===1&&abs(a-.5)>.18){
      const [x,y,z]=pt(a);
      b.face([x-.065,y,z],[x+.065,y,z],[x+.116,y-.45,z+.14],[x-.012,y-.51,z+.14],j%2?0xe34635:ivory,2);
    }
  }
  const ch=batch();
  ch.lathe(0,0,0,[[-.94,.51],[-.87,.49],[-.7,.41],[-.34,.34],[-.21,.21],[-.2,0]],14,bronze,3);
  for(const [y,w] of [[-.93,.525],[-.79,.465],[-.46,.384],[-.36,.365]])ch.lathe(0,y,0,[[0,w],[.042,w]],14,gold,3);
  ch.ring(0,-.15,0,.147,.042,gold,3,12);
  ch.rod([0,-.49,0],[0,-1.86,0],.034,0xce5537);
  ch.orb(0,-1,0,.116,.142,.116,gold,3);ch.orb(0,-1.8,0,.12,.23,.12,0x7affdf,4);
  const bell=ch.mesh(scene);bell.position.set(-46,55.8,-120);
  for(let j=0;j<310;j++){
    const a=j*2.4,d=2+r()*5.6,x=-46+cos(a)*d,z=-118+sin(a)*d;
    if(abs(x+46)<1.25&&z<-116)continue;
    for(let k=0;k<4;k++){
      const dx=.23*cos(k*2.4),dz=.23*sin(k*2.4),h=.16+.31*r();
      petals.face([x-.22*dz,53,z+.22*dx],[x+.22*dz,53,z-.22*dx],[x+dx,53+h,z+dz],null,
        k===1&&j%3===0?0xffdf77:blend(0x52855a,0xc2d654,r()),11);
    }
    if(j%3===0)petals.orb(x,53.28,z,.089,.106,.093,j%2?0xffdaad:0xff829b,2,4);
  }
  for(let j=0;j<220;j++){
    const x=-46+(r()-.52)*8,z=-121+r()*6;
    petals.face([x-.064,53.021,z],[x,53.018,z-.052],[x+.083,53.021,z],[x,53.015,z+.049],j%3?0xf790aa:ivory);
  }
  const tree=b.mesh(scene),near=petals.mesh(scene);
  const rune=batch();
  for(let j=0;j<60;j++){
    const a=j*TAU/60,l=a+.102;
    const at=(t,w)=>[w*cos(t),0,w*sin(t)];
    for(const w of [.57,1.73,2.41])rune.face(at(a,w),at(l,w),at(l,w+.039),at(a,w+.039),runeColor(j),4);
    if(j%5===0)rune.face(at(a,.59),at(a-.15,1.31),at(a,1.72),at(a+.04,1.26),0x94ffde,4);
  }
  function runeColor(j){return j%5?0x76fada:0xffed87}
  const dial=rune.mesh(scene);dial.position.set(-38,3.412,-68.8);
  const g=batch(),seed=(j,k)=>{
    const xyz=[r(),r(),r()],v=i=>g.point(...xyz,[j,k,0],i);
    g.quad(v(-1),v(-3),v(1),v(3));
  };
  for(let j=0;j<460;j++)seed(j<205?0:j<422?1:2,j/460);
  uniforms.gust={value:new THREE.Vector2()};
  const air=object(scene,g.geometry(),material('windVeil',{transparent:true,depthWrite:false,forceSinglePass:true}));
  air.frustumCulled=false;air.renderOrder=6;
  // A repeating gust lets slow walkers follow the same clue.
  const drift=batch(),bud=batch();
  for(let j=0;j<10;j++){
    const a=j*2.4;
    drift.orb(-.14*j,.17*cos(a),.22*sin(a),.113,.051,.084,0xffcf30,4,4);
    bud.orb(.42*cos(a),.4+.17*(j%2),.42*sin(a),.28,.19,.28,j%2?0xff95aa:0xffdae0,2,6);
  }
  bud.orb(0,.57,0,.29,.26,.29,gold,4,8);
  const gust=drift.mesh(scene),flower=bud.mesh(scene);
  flower.scale.x=.32;flower.position.set(-42.4,53,-118.6);
  const audio=valleySound();
  return {tree,...audio,chime:-20,update(p,t,dt){
    const dist=hypot(p.x+46,p.y-53,p.z+118);
    tree.visible=dist<142;bell.visible=near.visible=dist<69;
    const age=t-this.chime;
    flower.visible=save.bloom&&dist<22;
    gust.visible=flower.visible&&!purse.blossom;
    if(flower.visible){
      const u=t%2/2;
      gust.position.set(-45.8+3.5*u,54.3-.66*u,-118.6+.34*sin(6*u));
      const w=mix(flower.scale.x,purse.blossom?1.24:.38,1-exp(-dt*6));
      flower.scale.set(w,1,w);
    }
    bell.rotation.z=.055*sin(2*t)+.79*exp(-2*max(age,0))*sin(age*9.3);
    const flow=uniforms.gust.value;
    flow.x+=((save.echo===7?1:0)-flow.x)*(1-exp(-dt*2.7));
    flow.y=age<0?0:exp(-age*1.16);
    dial.visible=flow.x>.01&&hypot(p.x+38,p.z+69)<41;
    dial.scale.setScalar(min(1,flow.x*1.31));dial.rotation.y=.28*t;
    air.visible=hypot(p.x+40,p.z+90)<66;
  }};
}

// Lazily share the existing user-unlocked context. No extra AudioContext
// or timer. Use the camera right vector for stereo, not world-space east.
function valleySound(){
  let ctx,bus,water,pan,leaves,next=0,last=-1,quiet=true;
  function init(){
    ctx=sound.context;
    bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination);
    const buffer=ctx.createBuffer(1,2*ctx.sampleRate,ctx.sampleRate),data=buffer.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    function noise(hz,to){
      const src=ctx.createBufferSource(),eq=ctx.createBiquadFilter(),out=ctx.createGain();
      src.buffer=buffer;src.loop=true;eq.type='bandpass';eq.frequency.value=hz;eq.Q.value=.7;
      src.connect(eq);eq.connect(out);out.gain.value=0;out.connect(to);src.start();return out.gain;
    }
    pan=ctx.createStereoPanner();pan.connect(bus);water=noise(1260,pan);leaves=noise(3870,bus);
  }
  function tone(hz,end,amp,len,delay){
    const a=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+delay;
    a.frequency.setValueAtTime(hz,t);a.frequency.exponentialRampToValueAtTime(end,t+len);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(amp,t+.009);
    g.gain.exponentialRampToValueAtTime(.0001,t+len);a.connect(g);g.connect(bus);
    a.start(t);a.stop(t+len+.01);
  }
  function mute(){if(bus&&!quiet)bus.gain.setTargetAtTime(0,ctx.currentTime,.025);quiet=true}
  return {mute,listen(p,c){
    if(!sound.enabled.effects||sound.context?.state!=='running'){mute();return}
    if(!ctx)init();
    const t=ctx.currentTime;
    if(!quiet&&t-last<.07)return;
    last=t;quiet=false;
    bus.gain.setTargetAtTime(+el('volume').value/100,t,.04);
    const inside=underHill(p.x,p.y,p.z);
    const x=clamp(p.x,-109,-82),z=stream(x),river=inside||hypot(x-p.x,p.z-z,p.y-bench(x))<12;
    const dx=(river?x:-11.6)-p.x,dz=(river?z:-52)-p.z,d=hypot(dx,dz,p.y-(river?bench(x):1));
    const cave=inside||underVault(p.x,p.z)&&p.y<vaultTop(p.z);
    const local=1-sstepGL(14,49,hypot(p.x+37,p.z+68,p.y-3));
    const panX=(dx*c.matrixWorld.elements[0]+dz*c.matrixWorld.elements[2])/max(1,d);
    pan.pan.setTargetAtTime(panX,t,.11);
    water.setTargetAtTime(river?.26*(1-sstepGL(0,12,d))*(inside?1:.37):.46*exp(-d/12)*(cave?.39:1),t,.17);
    const slipstream=p.glide?.047+.175*sstepGL(7,21,p.dip>.01?10.6+9.5*p.dip:p.airspeed):0;
    leaves.setTargetAtTime(p.draft?.14:slipstream+local*(cave?.002:.028+.014*sin(t*1.31)),t,.15);
    if(local>.28&&!cave&&t>next&&uniforms.weather.value.x<.62){
      const cricket=uniforms.evening.value>.55;
      for(let j=0;j<3;j++)tone(cricket?4100:2170+j*206,cricket?4340:3550-j*166,.042*local,cricket?.052:.165,j*(cricket?.086:.17));
      next=t+(cricket?1.3:4.4)+Math.random()*2;
    }
  },step(p,kind){
    if(!ctx||!sound.enabled.effects||ctx.state!=='running')return;
    if(kind==='wood')tone(148,88,.12,.151,0);
    if(kind==='stone'&&(underVault(p.x,p.z)||underHill(p.x,p.y,p.z)))for(let j=1;j<4;j++)tone(208,112,.117/j,.19,.092*j);
  }};
}
