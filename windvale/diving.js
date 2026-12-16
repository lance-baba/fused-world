// Depth below the lake datum. Keep the target separate from the actual
// depth, so a tap can be reversed during descent and ascent.
function toggleDive(){
  if(archRoute()){
    s.leaveRock=s.leaveRock?0:s.z>=-30?1:-1;
    message(s.leaveRock?'沿洞口上浮 · 摇杆可接管':'已停下');
    return;
  }
  if(!s.diving&&bed(s.x,s.z)>-3){message('到更深的水域再下潜');return}
  s.diving=!s.diving;
  s.targetDepth=s.diving?5.2:0;
  if(s.diving){
    if(!submerged())diveStart={x:s.x,z:s.z};
    pitch=clamp(pitch,-.23,.24);
    walkingTo=null;
    renderer.clearWake?.();
    // Prepare while the camera is still above water.
    prepareLake();
  }
}
function swimDepth(dt,ground,down){
  if(!s.swimming||ground>-2.45)s.diving=false;
  let room=max(0,min(-ground-1.52,-towerTop(s.x,s.z,.39)-.45)),roof=0;
  if(underArch(s.x,s.z,.56)){
    if(s.depth<7)room=min(room,5.36);
    else roof=8.58;
  }
  if(!s.diving)s.targetDepth=0;
  else{
    const steering=s.motion*clamp(-pitch-.15,0,1)*2.8;
    s.targetDepth=min(room,down?max(s.depth+dt*2.54,s.targetDepth):max(1.42,s.targetDepth-dt*steering));
  }
  s.targetDepth=max(roof,s.targetDepth);
  const before=s.depth;
  s.depth=s.swimming?min(room,before+clamp(s.targetDepth-before,-3.45*dt,2.62*dt)):0;
  s.tilt+=((before-s.depth)/dt*.11-s.tilt)*(1-exp(-dt*8));
  if(s.swimming)s.y=-s.depth;
  if((before>.61)!==(s.depth>.61)){
    if(s.depth<before)pitch=max(.09,pitch);
    renderer.resetHistory?.();
    sound.cue('splash');
  }
}
function submerged(){return s.depth>.61}
function diveEye(x,z,y){
  const floorY=bed(x,z)+.32;
  return submerged()?max(floorY,min(-.14,y)):max(.14,floorY,y);
}
// Three fixed draws and one local school. The floor recentres on whole metres in the shader.
// Vertices of each grass fan and pebble share a wrap origin, avoiding
// triangle stretches. Neither the CPU nor the GPU streams new tiles.
let diver,school;
function prepareLake(){
  if(diver)return;
  diver=material(traveller.mesh.geometry.frames?'diver':'swimmer');
  const r=sequence(9205),g=batch(),anchors=[];
  const add=(geo,name,options)=>{
    const m=object(scene,geo,material(name,options));
    m.layers.set(4);m.frustumCulled=false;
    return m;
  };
  const n=61;
  for(let z=0;z<n;z++)for(let x=0;x<n;x++){
    const i=g.point(x-30,0,z-30,0xffffff);
    anchors.push(0,0,0);
    if(x&&z&&(x-30.5)**2+(z-30.5)**2<29**2)g.quad(i-n-1,i-1,i,i-n);
  }
  for(let k=0;k<155;k++){
    const u=48*r()-24,v=48*r()-24;
    for(let j=0;j<6;j++){
      const x=u+(r()-.5)*3,z=v+(r()-.5)*3,w=.064+.41*r()**2;
      if(j<3){
        g.lathe(x,0,z,[[-w*.62,j?0:w,j?0:w*.75,0,0,.35],[0,w,w*.84,0,0,.66],
          [w*.51,w*.71,w*.56,-w*.27,0,.91],[w*.63,0]],5,r()<.4?0x679489:0x658194,1,r());
      }else{
        const c=r()<.45?0xe1d646:r()<.87?0x3dd792:0xff8955;
        for(let blade=0;blade<6;blade++){
          const a=r()*TAU,h=.24+r()*1.11,bend=.24+.29*r();
          let prev;
          for(let j=0;j<4;j++){
            const t=j/3,b=bend*t*t,l=.074*(1-t*t);
            for(const sign of [-1,1])g.point(x+b*cos(a)+sign*l*sin(a),h*t-.07,z+b*sin(a)-sign*l*cos(a),tint(c,.24+1.45*t),2+t);
            const i=g.count()-2;
            if(j)g.quad(prev,prev+1,i+1,i);
            prev=i;
          }
        }
      }
      while(anchors.length<g.count()*3)anchors.push(x,0,z);
    }
  }
  reefRock(g);
  while(anchors.length<g.count()*3)anchors.push(0,0,0);
  tideGarden(g,anchors);
  const floorGeo=g.geometry(false);
  // Drop degenerate triangles at both poles of shells and stones.
  const pos=floorGeo.attributes.position.array,idx=floorGeo.index.array;
  let used=0;
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i+1]*3,b=idx[i+2]*3,c=idx[i]*3;
    if(pos[c]===pos[b]&&pos[c+1]===pos[b+1]&&pos[c+2]===pos[b+2])continue;
    if(pos[a]===pos[b]&&pos[a+1]===pos[b+1]&&pos[a+2]===pos[b+2])continue;
    idx[used++]=idx[i];idx[used++]=idx[i+1];idx[used++]=idx[i+2];
  }
  floorGeo.setDrawRange(0,used);
  school=lakeSchool(add);
  floorGeo.setAttribute('normal',new THREE.Float32BufferAttribute(anchors,3));
  add(floorGeo,'benthos').renderOrder=1;
  add(new THREE.SphereGeometry(1,24,16),'window',{depthWrite:false}).renderOrder=2;
  const dots=batch();
  for(let i=0;i<540;i++){
    const bubble=i<16;
    const x=(r()-.5)*(bubble?.39:16),y=r()*(bubble?1:16),z=(r()-.5)*(bubble?.39:16);
    const w=(bubble?.016:.008)*(1+1.48*r()),a=dots.count();
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]])dots.point(x,y,z,[u,v,w],+bubble);
    dots.quad(a,a+1,a+2,a+3);
  }
  add(dots.geometry(false),'motes',{transparent:true,depthWrite:false}).renderOrder=3;
}
function lakeView(dt=0){
  prepareLake();
  school.update(dt,s);
  const body=traveller.mesh,normal=body.material;
  body.material=diver;
  camera.layers.set(4);
  try{renderView(renderer,scene,camera,world.grass)}
  finally{camera.layers.set(0);body.material=normal}
}

let diveStart;
const pillars=[];
function towerTop(x,z,pad){
  if(abs(x-5)>15||abs(z+32)>11)return -100;
  let top=-100;
  for(const t of pillars)if((x-t.x)**2+(z-t.z)**2<(t.w+pad)**2)top=max(top,t.top);
  return top;
}
function diveCompass(){
  diveStart??={x:s.x,z:s.z};
  if(archRoute()){
    const south=s.leaveRock?s.leaveRock>0:s.z>=-30;
    pointTo({x:grottoX,z:south?-25:-35},south?'金灯 · 南口':'蓝灯 · 北口');
  }else if(!fieldTarget){
    if(distanceTo(diveStart)>2)pointTo(diveStart,'入水处');
    else{
      pointTo({x:s.x,z:s.z-1},'正北');
      label('range','入水处');
    }
  }
}

// A pair of shell courts. The central channel is reserved for swimmers.
function tideGarden(g,anchors){
  const r=sequence(942),gold=0xffb03d,ice=0x3fffee;
  function spire(x,z,h,c){
    const y=bed(x,z)-.45;
    h=min(h,-y-2.3);
    if(h<2)return;
    const w=.145*h;
    pillars.push({x,z,w:w*1.22,top:y+h+.62});
    g.lathe(x,y,z,[[0,1.45*w],[h*.31,.54*w],[h*.63,.39*w],[h*.77,w],[h*.84,.58*w],[h,.08]],8,0x578a99,4);
    for(const t of [.48,.76]){
      const a=t*h;
      g.lathe(x,y+a,z,[[-.16,.51*w],[0,1.06*w],[.13,1.16*w],[.21,.32*w]],8,0xd3af71,4);
      g.lathe(x,y+a,z,[[0,1.07*w],[.065,1.14*w]],8,c,5);
    }
    for(let i=0;i<6;i++){
      const a=i*TAU/6;
      const p=t=>[x+t*w*cos(a),y+h*(.73+t*.22),z+t*w*sin(a)];
      g.rod(p(.72),p(1.28),.11,0xf4c17c,.01,4,4);
    }
    g.orb(x,y+h,z,.31,.62,.31,c,5,6);
  }
  for(const sign of [-1,1]){
    const x=grottoX+sign*8.6;
    for(let j=-1;j<=1;j++)spire(x+sign*(j?1.65:0),-32+j*4+sign*2,j?6:10,ice);
    for(const side of [-1,1]){
      const z=-30+side*4.4,c=side>0?gold:ice;
      spire(grottoX+sign*3.9,z,4.6,c);
      for(let j=0;j<3;j++)g.orb(grottoX+sign*2.82,-9.8+j*.66,z-side*.74,.23,.13,.21,c,5,5);
    }
  }
  for(let i=0;i<21;i++){
    const x=grottoX+(i%2?1:-1)*(3.6+r()*8),z=-43+r()*24,y=bed(x,z)-.18;
    if(underArch(x,z)||y>-4)continue;
    const a=r()*TAU,c=i%3?0xff586b:0xaa68ff;
    for(let j=-3;j<=3;j++){
      const h=(1.4-.07*j*j)*(.68+r()),w=j*.38;
      const tip=[x+w*cos(a),y+h,z+w*sin(a)];
      g.rod([x,y,z],tip,.093,c,.038,3,6);
      g.rod(tip,[tip[0]+.07,y+h+.18,tip[2]],.07,0xffbd85,.02,3,5);
    }
  }
  while(anchors.length<g.count()*3)anchors.push(0,0,0);
  // Local animal coordinates. Store the shared swim origin in the vacant normal slot.
  const pin=(x,y,z)=>{while(anchors.length<g.count()*3)anchors.push(x,y,z)};
  for(let i=0;i<8;i++){
    for(const side of [-1,1]){
      let last;
      for(let j=0;j<=6;j++){
        const t=j/6,w=1-t*t,a=1.48*t*side;
        const k=g.point(a,.17*w,.51*w-.3*t,0x285180,9);
        g.point(a,0,-.62+.34*t,0x508fc6,9);
        g.point(a,0,.52*w-.3*t+.07,0x7affef,9);
        if(j){g.quad(last,k,k+1,last+1);g.quad(last+2,k+2,k,last)}
        last=k;
      }
    }
    g.rod([0,0,-.51],[0,-.17,-2.05],.063,0x50c9cf,.009,4,9);
    pin(i%2?-4.5:15,-3.1-i*.61,-22-6*floor(i/2));
  }
  for(let i=0;i<14;i++){
    const c=i%2?0xf888cf:0x6ffff5;
    g.lathe(0,0,0,[[-.07,.22],[0,.34],[.19,.27],[.29,0]],8,c,10);
    for(let j=0;j<5;j++){
      const x=.17*cos(j*1.257),z=.17*sin(j*1.257);
      const mid=[x,-.36,z];
      g.rod([x,0,z],mid,.024,c,.019,3,10);
      g.rod(mid,[x,-.54-r()*.6,z],.019,c,.006,3,10);
    }
    pin(grottoX+(i%2?1:-1)*(4+r()*3),-3-r()*5,-40+r()*20);
  }
  for(let i=0;i<84;i++){
    const tag=11+floor(i/7),a=floor(i/7)*2.4,d=7+floor(i/7)%4*4,c=i%3?0x60dcff:0xfbb549;
    for(const j of [-1,1]){
      const p=[0,0,.32],b=[j*.087,0,.04],t=[0,.145,.02],u=[0,-.105,.02],v=[0,0,-.27];
      g.face(p,b,v,t,c,tag);g.face(p,u,v,b,0xc9f2ed,tag);
      g.face(v,[j*.025,.13,-.41],[j*.025,-.12,-.41],null,c,tag);
    }
    pin(5+d*cos(a)+r()*2,-2.3-i%6*.61,-30+d*sin(a)+r()*3);
  }
}
