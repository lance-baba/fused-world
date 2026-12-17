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
  // Drift away from the rim during ascent, so surfacing never needs another tap.
  if(dialStone(s.x,-s.depth,s.z,.55)&&s.depth!==s.targetDepth){
    s.z+=dt*3*(s.z>=-11?1:-1);
  }
  const before=s.depth;
  s.depth=s.swimming?min(room,before+clamp(s.targetDepth-before,-3.45*dt,2.62*dt)):0;
  if(dialStone(s.x,-s.depth,s.z,.38))s.depth=before;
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
  const reefs=[];
  for(let k=0;k<155;k++){
    const u=48*r()-24,v=48*r()-24;
    reefs.push({u,v,first:g.count()});
    for(let j=0;j<6;j++){
      const x=u+(r()-.5)*3,z=v+(r()-.5)*3,w=.064+.41*r()**2;
      const plant=j<3?0:(k+2*j)%4;
      if(j<3){
        g.lathe(x,0,z,[[-w*.62,0,0,0,0,.35],[0,w,w*.84,0,0,.66],
          ...(j||w<.32?[]:[[w*.51,w*.71,w*.56,-w*.27,0,.91]]),[w*.63,0]],5,r()<.4?0x679489:0x658194,1,r());
      }else{
        const c=r()<.45?0xe1d646:r()<.87?0x3dd792:0xff8955;
        for(let blade=0;blade<6;blade++){
          const a=r()*TAU,h=.24+r()*1.11,bend=.24+.29*r();
          let prev;
          const steps=blade%2||h<.46?2:3;
          for(let j=0;j<=steps;j++){
            const t=j/steps,b=bend*t*t,l=.074*(1-t*t);
            const fan=plant===2,angle=fan?u+(blade-2.5)*.39:a+(plant===3?t*2:0);
            const length=fan?t*.67:plant===1?t*.58:b;
            const height=fan?1.04-.09*abs(blade-2.5):plant===1?.37*h:h;
            const width=l*(plant===1?.6+3.4*t:fan?.31+2.18*t:plant===3?.52:1);
            const hue=plant===1?0x9cdf4e:fan?0xff625a:plant===3?0x42e4d4:c;
            for(const sign of [-1,1])g.point(x+length*cos(angle)+sign*width*sin(angle),height*t-.07,z+length*sin(angle)-sign*width*cos(angle),tint(hue,.28+1.4*t),2+t);
            const i=g.count()-2;
            if(j)g.quad(prev,prev+1,i+1,i);
            prev=i;
          }
        }
      }
      while(anchors.length<g.count()*3)anchors.push(x,plant,z);
    }
  }
  reefs.push({first:g.count()});
  // Star blossoms bend with their stems. All petal roots share the tip displacement.
  for(let i=0;i<12;i++){
    const x=5+1.28*sin(i*2.4),z=-22+.64*cos(i*1.7),h=.56+.19*sin(i*3.7);
    const c=0x68ba79;
    for(const t of [0,1])for(const w of [-.018,.018])g.point(x+w,h*t-.04,z+w,c,2+t);
    const n=g.count();
    g.quad(n-4,n-3,n-1,n-2);
    for(let j=0;j<6;j++){
      const a=j*TAU/6+i;
      const k=g.point(x,h-.04,z,0xffa129,3);
      for(const b of [-.41,0,.41]){
        const d=b?.123:.235;
        g.point(x+d*cos(a+b),h+(b?.01:.082),z+d*sin(a+b),i%3?0xffc9ef:0xffef95,3);
      }
      g.quad(k,k+1,k+2,k+3);
    }
    while(anchors.length<g.count()*3)anchors.push(x,4,z);
  }
  reefRock(g);
  while(anchors.length<g.count()*3)anchors.push(0,0,0);
  const bells=[],cover=[];
  tideGarden(g,anchors,bells);
  whaleSound(g,anchors,cover);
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
  school=lakeSchool(add,cover);
  // Preserve triangle order. A wrapping cluster can straddle both edges.
  const original=idx.slice(0,used);
  let cursor=0;
  for(const a of reefs){
    while(cursor<used&&idx[cursor]<a.first)cursor+=3;
    a.start=cursor;
  }
  const tail=reefs.pop().start;
  school.trim=planes=>{
    let first=Infinity;
    for(const a of reefs){
      const {x,z}=camera.position,u=a.u+48*floor((x-a.u)/48+.5),v=a.v+48*floor((z-a.v)/48+.5);
      const show=school.mesh.full||abs(u-x)>22||abs(v-z)>22||planes.every(p=>{
        const n=p.normal;
        return n.x*u+n.z*v+p.constant+max(4*n.y,-34*n.y)>-5;
      });
      if(show!==a.show){first=min(first,a.start);a.show=show}
    }
    if(first===Infinity)return;
    let n=reefs[0].start;
    let start=-1;
    reefs.forEach((a,i)=>{
      if(a.start===first)start=n;
      if(!a.show)return;
      const end=reefs[i+1]?.start??tail;
      if(start>=0)idx.set(original.subarray(a.start,end),n);
      n+=end-a.start;
    });
    idx.set(original.subarray(tail),n);n+=used-tail;
    floorGeo.setDrawRange(0,n);
    const attr=floorGeo.index;
    attr.liveBytes=n*idx.BYTES_PER_ELEMENT;
    attr.liveStart=start*idx.BYTES_PER_ELEMENT;
    attr.clearUpdateRanges();attr.addUpdateRange(start,n-start);
    floorGeo.index.needsUpdate=true;
  };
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
  // The glass bells share the transparent particle pass. Draw inner threads before the bell.
  const centres=Array(3*dots.count()).fill(0);
  for(const {x,y,z,c,lengths} of bells){
    for(let i=0;i<7;i++){
      const a=i*TAU/7,h=lengths[i%5]*(i<5?1:.67);
      for(let k=0;k<=5;k++){
        const t=k/5,w=(i<5?.012:.064)*(1-.88*t),d=(i<5?.17:.055)+.04*sin(t*6+a);
        const j=dots.count();
        for(const side of [-1,1])dots.point(d*cos(a)+side*w*cos(a+t*3),.062-h*t,d*sin(a)+side*w*sin(a+t*3),c,11);
        if(k)dots.quad(j-2,j-1,j+1,j);
      }
    }
    const top=dots.point(0,.31,0,c,10);
    for(const [w,h] of [[.158,.278],[.266,.197],[.327,.073],[.307,-.036]]){
      const start=dots.count();
      for(let j=0;j<16;j++){
        const a=j*TAU/16,k=start+j,l=start+(j+1)%16;
        dots.point(w*cos(a),h+(h<0?.021*cos(a*8):0),w*sin(a),c,10);
        if(start===top+1)dots.tri(top,k,l);else dots.quad(k-16,k,l,l-16);
      }
    }
    while(centres.length<dots.count()*3)centres.push(x,y,z);
  }
  const glass=dots.geometry(false);
  glass.setAttribute('normal',new THREE.Float32BufferAttribute(centres,3));
  add(glass,'motes',{transparent:true,depthWrite:false}).renderOrder=3;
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
function dialStone(x,y,z,pad){
  return abs(z+11)<.38+pad&&y>=-6.87-pad&&abs(hypot(x-6,y+6.7)-2.65)<.48+pad;
}
function towerTop(x,z,pad){
  if(abs(x-5)>15||z< -43||z> -4)return -100;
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
function tideGarden(g,anchors,bells){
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
    const a=r()*TAU,west=x<grottoX;
    while(anchors.length<g.count()*3)anchors.push(0,0,0);
    for(let j=-3;j<=3;j++){
      const h=(1.4-.07*j*j)*(.68+r()),w=j*.38;
      if(west){
        const u=a+j*2.4,v=cos(u),l=sin(u);
        const tip=[x+.41*v,y+.44+.29*h,z+.41*l];
        g.rod([x+.19*v,y,z+.19*l],tip,.14,0x5938ae,.066,3,6);
        g.rod(tip,[x+.59*v,tip[1]+.32,z+.59*l],.073,0x64ebd6,.014,3,6);
      }else{
        const v=cos(a),l=sin(a),tip=[x+w*v,y+h,z+w*l];
        g.rod([x,y,z],tip,.118,0xff475a,.046,3,6);
        g.rod([x+.69*w*v,y+.69*h,z+.69*w*l],[tip[0]+.29*v,y+h+.12,tip[2]+.29*l],.078,0xffad49,.026,3,6);
      }
    }
    while(anchors.length<g.count()*3)anchors.push(x,y,z);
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
    const lengths=Array.from({length:5},()=>.54+r()*.6);
    bells.push({c,lengths,x:grottoX+(i%2?1:-1)*(4+r()*3),y:-3-r()*5,z:-40+r()*20});
  }
  for(let i=0;i<84;i++){
    const tag=11+floor(i/7),a=floor(i/7)*2.4,d=7+floor(i/7)%4*4,c=i%3?0x60dcff:0xfbb549;
    for(const j of [-1,1]){
      const p=[0,0,.32],b=[j*.087,0,.04],t=[0,.145,.02],u=[0,-.105,.02],v=[0,0,-.27];
      g.face(p,b,v,t,c,tag);g.face(p,u,v,b,0xc9f2ed,tag);
      g.face(v,[0,.125*j,-.44],[0,0,-.359],null,c,tag);
      g.face(b,[j*.162,-.071,-.115],[j*.071,-.038,-.074],null,c,tag);
    }
    pin(5+d*cos(a)+r()*2,-2.3-i%6*.61,-30+d*sin(a)+r()*3);
  }
}

// South basin. Keep the gold lamp axis clear to the drowned observatory.
function whaleSound(g,anchors,cover){
  const r=sequence(953),jade=0x4a8897,brass=0xe8b56b;
  const pin=(x=0,y=0,z=0)=>{while(anchors.length<g.count()*3)anchors.push(x,y,z)};
  for(const side of [-1,1]){
    for(let i=0;i<9;i++){
      const z=-21+i*1.66,x=6+side*(5.2+r()*1.4),y=bed(x,z)-.85,h=-6.9-y-r()*2.4;
      if(h<1)continue;
      const w=1.4+r()*.84;
      pillars.push({x,z,w,top:y+h});
      g.lathe(x,y,z,[[0,w*1.35],[h*.44,w*.83],[h*.59,w],[h*.92,w*.68],[h,w*.58],[h+.01,0]],7,i%2?0x48647a:0x40556c,4,r());
    }
    pin();
    for(let i=0;i<34;i++){
      let x=6+side*(2.72+r()*2.35),z=-21.4+r()*12;
      if(i<4){
        x=grottoX+side*(.57+i*.82);
        z=-27.6-.56*(i%2);
        cover.push({x,z});
      }
      const y=i<4?-6.85:bed(x,z)-.23;
      for(let b=0;b<3;b++){
        const a=r()*TAU,h=min(-y-4.8,(.34+.66*r())*9),w=.11+r()*.16;
        let last;
        const frond=b===2&&i%2===0;
        for(let j=0;j<=5;j++){
          const t=j/5,u=a+2.6*t,d=t*(.55+r()*.23),l=w*(.06+sin(t*3.1));
          const c=j===5?0xadfff1:j===4?0x28edbe:tint(b?0x29b099:0x6f8bff,.23+t);
          const k=g.count();
          for(const sign of [-1,1]){
            const spread=frond?(j===5?.03:j%2?.46:.065):l;
            g.point(x+d*cos(a)+sign*spread*sin(u),y+t*h,z+d*sin(a)-sign*spread*cos(u),c,7+t);
            anchors.push(x,sign,z);
          }
          if(j)g.quad(last,last+1,k+1,k);
          last=k;
        }
      }
    }
    // Broken fluted piers, stepped capitals and two arms of a sun dial.
    for(let i=0;i<3;i++){
      const x=6+side*(2.68+.32*i),z=-11+2.1*i,y=bed(x,z)-.48,h=-6.3-y-(i?1+r()*2:0);
      if(h<1)continue;
      pillars.push({x,z,w:.75,top:y+h+.23});
      g.lathe(x,y,z,[[0,.98],[.88,.84],[1.16,.45],[h-.6,.38],[h-.2,.76],[h,.75],[h+.22,0]],8,jade,4);
      for(const t of [1,h-.28])g.lathe(x,y+t,z,[[-.12,.75],[0,.82],[.1,.68]],8,brass,4);
      for(let j=0;j<6;j++){
        const a=j*TAU/6,p=[x+.44*cos(a),y+1,z+.44*sin(a)];
        g.rod(p,[p[0],y+h-.44,p[2]],.05,j%2?0x54ffe7:brass,.035,3,j%2?5:4);
      }
    }
    for(let j=0;j<8;j++){
      const a=(j+.5)*.155;
      const at=(t,d)=>[6+side*d*cos(t),-6.7+d*sin(t),-11];
      g.rod(at(a-.072,2.66),at(a+.072,2.66),.32,j%3?jade:brass,.33,6,4);
      g.rod(at(a-.075,2.33),at(a+.075,2.33),.052,0xffbd43,.052,4,5);
      g.rod(at(a,2.87),at(a,3.24+.28*(j%2)),.13,brass,.012,4,4);
    }
  }
  // A hollow armillary: the inner pearl stays visible through a bronze rim.
  g.ring(6,-4.35,-11,.73,.041,brass,4,24);
  for(let i=0;i<12;i++){
    const a=i*TAU/12;
    g.rod([6+.67*cos(a),-4.35+.67*sin(a),-11],[6+.82*cos(a),-4.35+.82*sin(a),-11],.045,0xffaf42,.028,4,5);
  }
  g.orb(6,-4.35,-11,.39,.63,.39,0xffc054,23,9);
  pin();
  // Whale body rings run from the flukes to the rostrum.
  let last;
  for(const [z,w,h,y] of [[-5,.09,.09,.05],[-4.4,.21,.17,0],[-3,.41,.37,0],[-1.7,.67,.64,.09],[0,.99,.92,.14],[1.55,1.06,.96,.1],[2.65,.91,.75,.04],[3.54,.67,.47,.03],[3.95,.35,.23,0],[4,.01,.01,0]]){
    const k=g.count();
    for(let j=0;j<24;j++){
      const a=j*TAU/24;
      g.point(w*cos(a),y+h*sin(a),z,sin(a)<-.35?0x679ea4:sin(a)<0?0x438baf:0x204a86,24);
      if(last!==undefined)g.quad(last+j,last+(j+1)%24,k+(j+1)%24,k+j);
    }
    last=k;
  }
  for(const side of [-1,1]){
    for(const tail of [false,true]){
      let prev;
      for(let i=0;i<=10;i++){
        const t=i/10,x=side*(tail?1.98*t:.78+2.57*t),z=tail?-4.38-.74*t*t:1.65-2.58*t;
        const y=tail?.23*t:-.16-.52*sin(t*2.3);
        const k=g.point(x,y,z,0x63ffed,24);
        g.point(x,y+.09*(1-t),z-.19*(1-t),0x428ebe,24);
        g.point(x,y,z-(1-t)*(.84+1.12*t),0x254c89,24);
        if(i){g.quad(prev,prev+1,k+1,k);g.quad(prev+1,prev+2,k+2,k+1)}
        prev=k;
      }
    }
  }
  g.face([0,.61,-1.9],[0,1.55,-1.44],[0,1.08,-.58],[0,.82,-.17],0x397393,24);
  pin();
  for(let i=0;i<168;i++){
    const c=i%5?0x82e6fa:0xffbc42;
    for(const side of [-1,1]){
      const p=[side*.046,0,0];
      g.face([0,0,.24],[0,.088,0],[0,0,-.21],p,c,26);
      g.face([0,0,.24],p,[0,0,-.21],[0,-.068,0],0xceffff,26);
    }
    for(const side of [-1,1]){
      g.face([0,0,-.19],[0,side*.099,-.335],[0,0,-.278],null,c,26);
      g.face([side*.043,0,.02],[side*.101,-.064,-.079],[side*.033,-.018,-.057],null,c,26);
    }
    pin((r()-.5)*2.7,(r()-.5)*1.85,r()*1.31+floor(i/56)*2.094);
  }
}
