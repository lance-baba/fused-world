// Joints stay in local metres. Each family shares one dynamic mesh, with
// a fixed conservative bound so that moving limbs never need a bounds pass.
function animalRig(scene){
  const root=new THREE.Group(),bones=[];
  function part(parent,x,y,z,paint){
    const joint=new THREE.Group();joint.position.set(x,y,z);parent.add(joint);
    const b=batch();paint(b);
    bones.push({joint,g:b.geometry()});
    return joint;
  }
  function finish(radius,articulated=true){
    const shape=new THREE.BufferGeometry(),paint=[],idx=[];
    let length=0;
    for(const bone of bones){
      const {g}=bone;bone.start=length;
      for(const i of g.index.array)idx.push(i+length);
      paint.push(...g.attributes.paint.array);length+=g.attributes.position.count;
    }
    const positions=new THREE.BufferAttribute(new Float32Array(3*length),3);
    const normals=new THREE.BufferAttribute(new Float32Array(3*length),3);
    shape.setAttribute('position',positions);shape.setAttribute('normal',normals);
    shape.setAttribute('paint',new THREE.Float32BufferAttribute(paint,4));shape.setIndex(idx);
    const mesh=object(scene,shape);
    if(radius){
      shape.computeBoundingSphere();
      shape.boundingSphere.center.set(0,0,0);shape.boundingSphere.radius=radius;
    }else mesh.frustumCulled=false;
    const palettePose=articulated&&posePalette(mesh,bones.map(({joint,g,start})=>({
      node:joint,p:g.attributes.position.array,n:g.attributes.normal.array,offset:start*3
    })));
    function skin(){
      root.updateMatrixWorld(true);
      if(palettePose){palettePose();return}
      for(const {joint,g,start} of bones){
        const v=g.attributes.position.array,n=g.attributes.normal.array,m=joint.matrixWorld.elements;
        for(let j=0;j<v.length;j+=3)for(let k=0;k<3;k++){
          const i=start*3+j+k;
          positions.array[i]=v[j]*m[k]+v[j+1]*m[k+4]+v[j+2]*m[k+8]+m[k+12];
          normals.array[i]=n[j]*m[k]+n[j+1]*m[k+4]+n[j+2]*m[k+8];
        }
      }
      positions.needsUpdate=normals.needsUpdate=true;
    }
    return {mesh,skin};
  }
  return {root,part,finish};
}

// A small articulated herd. Skinning into a single mesh per animal avoids
// drawing the knees, ears, antlers and each hoof separately on mobile.
function pawGround(x,z){
  if(z>=98&&onTerrace(x,z))return 4.64;
  return z< -113&&x>=-54&&x<22?max(bed(x,z),snowFloor(x,z)):bed(x,z);
}
function makeDeer(scene,x,z,size,face,stag,seed){
  const {root,part,finish}=animalRig(scene),r=sequence(seed),young=size<.65;
  const hide=stag?0xb36432:0xd48647,umber=0x793f27,buff=0xffe1a2,tip=0x322324;
  const body=part(root,0,.94,0,b=>{
    b.orb(0,0,0,.242,.297,.609,hide,3,13);
    b.orb(0,-.023,-.326,.22,.321,.262,hide,3,11);
    b.orb(0,.023,.331,.248,.289,.285,hide,3,11);
    b.orb(0,-.196,-.057,.188,.133,.423,0xe9b376,3,10);
    b.orb(0,.008,.518,.17,.21,.117,buff,3);
    for(const side of [-1,1])for(let i=0;i<(stag?8:18);i++){
      const u=r()*.69-.324,v=.018+r()*.135;
      const w=.241*Math.sqrt(max(.24,1-(u/.63)**2-(v/.32)**2));
      // Conform each marking to the coarse hide, without a bulging bead.
      const fur=stag?0xf0b273:ivory;
      b.face([(w+.002)*side,v-.016,u],[(w+.001)*side,v,u+.024],
        [(w-.012)*side,v+.017,u],[(w+.002)*side,v,u-.024],fur,3);
    }
  });
  const tail=part(body,0,.168,.508,b=>{
    b.rod([0,0,0],[0,-.207,.128],.071,umber,.028,7,3);
    b.orb(0,-.167,.116,.057,.086,.036,buff,3);
  });
  const neck=part(body,0,.098,-.373,b=>{
    b.lathe(0,0,0,[[-.121,.164,.189],[.129,.177,.2,0,-.056],[.355,.126,.14,0,-.201],
      [.57,.107,.114,0,-.307]],10,hide,3);
    b.rod([0,.167,-.217],[0,.544,-.401],.067,buff,.041,7,3);
  });
  const head=part(neck,0,.521,-.301,b=>{
    b.orb(0,.032,-.044,.129,.158,.172,hide,3,12);
    b.rod([0,.019,-.09],[0,-.115,-.304],.119,hide,.071,9,3);
    b.orb(0,-.142,-.233,.078,.059,.117,buff,3);
    b.orb(0,-.108,-.328,.072,.051,.047,tip,3);
    for(const side of [-1,1]){
      b.orb(.104*side,.042,-.136,.027,.037,.035,0x2a1c19,3);
      b.orb(.122*side,.057,-.148,.008,.009,.008,ivory,4,5);
      if(stag){
        const a=[.066*side,.136,0],d=[.132*side,.334,.033],e=[.234*side,.461,.151];
        b.rod(a,d,.032,0x69432b,.026,6);
        b.rod(d,e,.027,0xad7344,.019);
        b.rod(e,[.247*side,.643,.167],.021,0xeacc91,.002);
        b.rod(d,[.19*side,.435,-.137],.023,0xdca768,.004);
        b.rod(e,[.214*side,.617,.026],.019,0xf0cb91,.002);
      }
    }
  });
  if(young)head.scale.setScalar(1.19);
  const ears=[-1,1].map(side=>part(head,side*.096,.091,.024,b=>{
    b.lathe(0,0,0,[[0,.027,.018],[.093,.058,.038],[.215,.007,.004]],7,umber,3);
    b.face([-.044,.079,-.031],[0,.186,-.017],[.043,.079,-.032],[0,.026,-.029],0xffc895,3);
  }));
  const legs=[];
  for(const side of [-1,1])for(const end of [-1,1]){
    const hind=end===1;
    const hip=part(root,side*.134,.956,end*.358,b=>{
      b.lathe(0,0,0,[[-.46,.043,.054],[-.386,.058,.076],[-.207,hind?.108:.071,hind?.161:.085],[-.02,.094,.12],[.128,0]],8,hide,3);
    });
    const shin=part(hip,0,-.462,0,b=>{
      b.lathe(0,0,0,[[-.475,.024,.027],[-.32,.027,.035],[-.096,.031,.042],[.034,.051,.047]],7,0xc98653,3);
      b.lathe(0,0,0,[[-.405,.03,.032],[-.37,.03,.034]],7,buff,3);
    });
    const foot=part(shin,0,-.47,0,b=>b.orb(0,-.014,-.017,.046,.045,.077,tip,3));
    legs.push({hip,shin,foot,end,side});
  }
  const {mesh,skin}=finish(3.1);mesh.scale.setScalar(size);
  const shadow=object(scene,new THREE.PlaneGeometry(1.55,2.24),material('animalShade',{
    transparent:true,depthWrite:false,forceSinglePass:true
  }));
  shadow.scale.setScalar(size);shadow.frustumCulled=false;
  const home={x,z},deer={x,z,mesh,mode:'graze',size,face,title:young?'斑鹿幼崽':stag?'雄鹿':'母鹿',home,alert:0},offset=r()*TAU;
  let speed=0,cycle=0,alarm=0,grazing=0,lastPose=-1,lastTurn=0,escape=face;
  function clear(u,v){
    const y=pawGround(u,v);
    if(y<.5||abs(y-pawGround(x,z))>1.05||deer.partner&&cabinWall(u,v))return false;
    for(const p of barriers){
      if(abs(p.x-u)<p.r+.53&&abs(p.z-v)<p.r+.53&&hypot(p.x-u,p.z-v)<p.r+.53)return false;
    }
    return true;
  }
  let calm=0,fold=0,look=0;
  deer.hide=()=>{shadow.visible=mesh.visible=false};
  deer.recall=(u,v)=>{deer.x=x=u;deer.z=z=v;alarm=speed=0};
  const turn=angle=>Math.atan2(sin(angle-face),cos(angle-face));
  deer.update=(s,dt,herd)=>{
    const distance=hypot(s.x-x,s.z-z,s.y-pawGround(x,z)),t=s.time;
    shadow.visible=mesh.visible=distance<42;
    if(!mesh.visible){deer.alert=calm=0;return}
    const away=Math.atan2(x-s.x,s.z-z);
    // Only a direct fright is relayed, so the herd cannot keep amplifying
    // its own alarm. Calves follow a fixed adult, even after a chase.
    const danger=deer.partner?deer.shy&&s.running&&distance<4.5:distance<(s.running?6.3:3.15);
    deer.alert=max(0,deer.alert-dt);
    let neighbour=null;
    if(herd)for(const d of herd){
      if(d!==deer&&d.alert>.2&&hypot(x-d.x,z-d.z)<7.6){neighbour=d;break}
    }
    if(danger)deer.alert=.69;
    if((danger||neighbour)&&alarm<=.1){
      alarm=young?1.7:2.22;escape=danger?away:neighbour.escape+(young?-.21:.36);
    }
    alarm=max(0,alarm-dt);
    const dam=deer.dam,rain=uniforms.weather.value.x;
    // Only animals registered in the wild herd share this routine.
    const wild=deer.slot!==undefined;
    const night=wild&&uniforms.evening.value>.62;
    if(wild)calm=alarm||distance<9&&(s.running||s.motion>.16||s.air)?0:min(12,calm+min(.12,dt));
    const follow=dam&&hypot(dam.x-x,dam.z-z)>(dam.scent?.63:night?1.52:2.04);
    const shelter=rain>.51&&deer.cover&&!dam;
    const browse=deer.range?.[gardenSeason()];
    const dest=follow?dam:shelter?deer.cover:browse||home;
    const gap=hypot(dest.x-x,dest.z-z);
    const returning=(!dam||deer.spring&&!follow)&&distance>(deer.spring?5:8.1)&&gap>(deer.spring?.25:1.4);
    const watch=distance<(deer.spring?4.25:6.3)&&(!wild||calm<3.1+.32*deer.slot);
    const settled=wild&&!alarm&&!watch&&!follow&&!returning&&!shelter&&calm>2.9;
    // The doe stays up with her calf. The stag takes the other shift.
    const shift=floor(t/8)%2;
    const guard=settled&&!young&&deer.slot<2&&deer.slot===shift;
    const beside=deer.partner&&dam===s&&s.seated&&!alarm&&distance<2.04;
    const resting=(settled&&night&&!guard||beside)&&speed<.15;
    const scan=deer.spring&&settled?!night&&floor(t/5)%2===+!!dam:guard||settled&&!night&&sin(t*.77+offset)>.86;
    const forage=settled&&!scan&&!night&&!young&&!deer.spring&&calm>5&&sin(.94*t+offset)<-.68;
    deer.activity=resting?'rest':scan?'sentry':forage?'browse':null;
    deer.mode=alarm?'flee':follow?'follow':watch?'watch':shelter?'shelter':returning?'return':'graze';
    const seek=follow||(!watch&&(shelter?gap>.8:returning));
    let wish=alarm?escape:seek?Math.atan2(dest.x-x,z-dest.z):face;
    // Keep the calf on the dam's escape line even if the visitor
    // approached from between them. Aim ahead while she is still bounding.
    const family=wild&&dam&&dam.slot!==undefined;
    if(family&&alarm&&dam.mode==='flee'){
      wish=Math.atan2(dam.x+1.37*sin(dam.escape)-x,z-dam.z+1.37*cos(dam.escape));
      if(distance<2.7&&cos(wish-away)<-.33)wish=away+Math.sign(sin(wish-away))*1.23;
    }
    if(dam===deer&&!alarm)wish=away+PI;
    let target=alarm?4.96:seek?(follow?min(4.8,gap*.98):1.23):0;
    if(family&&follow&&gap>3.4)target=max(target,min(5.64,gap*1.36));
    if(forage){
      // Take a few steps between mouthfuls without wandering out of the
      // grazing patch or moving straight into a quiet observer.
      wish=gap>1.27?bearing(deer,dest):face+.37*sin(t+offset);
      if(distance>4.5||cos(wish-away)>.12)target=.54;
    }
    const escort=deer.partner&&dam===s&&follow&&!alarm;
    if(escort)target=min(10.6,(gap-1.1)*3.2+2.3*s.gait);
    const rub=s.gesture?.kind==='pet'&&s.gesture.focus===deer&&!alarm;
    // Explore the verge then come back to the seated traveller. Existing
    // obstacle tests apply to every step. Training and feeding take priority.
    if(deer.partner&&dam===s&&!trip&&!rub&&!deer.shy&&!alarm&&s.idle>10&&distance<4&&!s.gesture){
      const u=s.idle%51,visit=u>24&&u<44;
      const bush=!visit&&world.traces.near.find(a=>hypot(a.x+a.u-s.x,a.z+a.v-s.z)<2.8);
      const dx=bush?bush.x+bush.u-x:s.x-x+(visit?1:2.35)*sin(s.face+1.12);
      const dz=bush?bush.z+bush.v-z:s.z-z-(visit?1:2.35)*cos(s.face+1.12);
      const gap=hypot(dx,dz);
      target=clamp(gap-.12,0,1.26);
      wish=gap>.28?Math.atan2(dx,-dz):visit?away+PI:s.face;
      deer.mode=visit?'watch':'graze';
    }
    if(rub){wish=away+PI;target=clamp((distance-1.07)*3,0,1.9)}
    deer.escape=escape;
    if(target>0){
      const options=[0,.56,-.56,1.12,-1.12,1.73,-1.73,2.44,-2.44,PI];
      const angle=options.find(a=>clear(x+sin(wish+a)*1.08,z-cos(wish+a)*1.08));
      if(angle===undefined)target=0;
      else wish+=angle;
      if(alarm&&t-lastTurn>.23){escape=wish;lastTurn=t}
    }
    face+=clamp(turn(wish),-dt*5.8,dt*5.8);
    speed+=(target-speed)*(1-exp(-dt*6.1));
    if(wild&&fold>.33)speed*=1-fold;
    const step=min(escort?.71:.21,dt*speed),nx=x+sin(face)*step,nz=z-cos(face)*step;
    const crowded=wild&&step>.00001&&herd?.some(d=>d!==deer&&
      hypot(nx-d.x,nz-d.z)<.76*(size+d.size)&&hypot(nx-d.x,nz-d.z)<hypot(x-d.x,z-d.z));
    if(!crowded&&step>.00001&&clear(nx,nz)){x=nx;z=nz;cycle+=step/(size*(speed>2?2.04:1.21))}
    deer.x=x;deer.z=z;deer.face=face;
    if(distance>17&&t-lastPose<.083)return;
    pose(s,t,dt,resting,scan,night,gap,rub,rain,away,false);
  };
  // Share the skeleton only. Interior positions, gait and contacts all come
  // from the same flat path, independent of the hillside outside.
  deer.indoor=(p,t,dt)=>{
    x=p.x;z=p.z;face=p.face;speed=p.speed;cycle=p.distance/(size*1.21);
    mesh.visible=true;shadow.visible=false;
    deer.mode=p.pause>.7?'graze':'walk';
    pose(null,t,dt,p.home&&p.pause>1.55&&p.pause<4.45,false,false,0,false,0,0,true);
  };
  function pose(s,t,dt,resting,scan,night,gap,rub,rain,away,inside){
    const elapsed=inside?dt:t-lastPose;lastPose=t;
    const y=inside?.087:pawGround(x,z),c=cos(face),a=sin(face),moving=min(1,speed/1.13);
    const terrain=(u,v)=>inside?0:(pawGround(x+size*(u*c-v*a),z+size*(u*a+v*c))-y)/size;
    const slope=clamp((terrain(0,-.39)-terrain(0,.39))/.78,-.32,.32);
    const bounce=moving*(.021*sin(cycle*TAU*2)+.051*max(0,sin(cycle*TAU))*min(1,speed*.27));
    const beat=min(.14,elapsed);
    fold=mix(fold,+!!resting,1-exp(-beat*(resting?2.6:9)));
    look=mix(look,+!!scan,1-exp(-beat*3.4));
    deer.fold=fold;
    body.position.y=.933-.552*fold+bounce+.009*sin(t*2.4+offset);body.rotation.x=slope;
    if(deer.spring&&!night&&deer.mode==='graze'&&gap<.47&&!scan){
      face=steer(face,PI/2,dt*1.63);deer.mode='drink';
    }
    const eat=rub?.18:resting||scan?0:deer.mode==='drink'?.97+.03*cos(t*5):deer.mode==='graze'?sstepGL(-.6,.16,sin(.88*t+offset)):0;
    grazing+=(eat-grazing)*(1-exp(-elapsed*4.6));
    deer.grazing=grazing;
    neck.rotation.x=-.74*fold+.139*look-1.985*grazing-.12*moving+.044*sin(t*2.1+offset);
    head.rotation.x=-.24*fold+.075*look-.22*rain+1.27*grazing+.075*sin(t*4.5+offset);
    head.rotation.y=deer.mode==='watch'?clamp(turn(away+PI),-.97,.97):.184*sin(t*1.7+offset);
    head.rotation.y+=.84*look*sin(t*1.24)+.63*fold;
    ears.forEach((e,i)=>{e.rotation.z=(i?1:-1)*(-.87+.36*look-.24*fold+.44*rain+.37*max(0,cos(t*4+i+offset))**14)});
    if(rub)head.rotation.x+=.2*sin(12*(t-s.gesture.start));
    if(deer.signal===1)head.rotation.x-=.34+.32*cos(9*t);
    if(deer.signal===2)ears.forEach((e,i)=>e.rotation.z=(i?1:-1)*(-.13+.09*sin(13*t)));
    tail.rotation.x=.35*sin(t*3+offset)+.73*moving;
    for(const {hip,shin,foot,end,side} of legs){
      const phase=(cycle+(side===1?.5:0)+(end===1?(speed>2?.18:.5):0))%1;
      const lift=max(0,sin(phase*TAU))*moving;
      const stride=.204*moving*cos(phase*TAU);
      const u=side*.134,v=end*.358+stride;
      hip.position.y=.948-.552*fold+bounce-end*.358*slope;
      const down=clamp(hip.position.y-terrain(u,v)-.059-lift*(.12+.023*speed),.52-.32*fold,.924);
      const d=clamp(hypot(down,stride),.45-.24*fold,.931);
      const bend=end*Math.acos(clamp((d*d+.462**2-.47**2)/(.924*d),-1,1));
      hip.rotation.x=Math.atan2(-stride,down)+bend;
      shin.rotation.x=-end*Math.acos(clamp((d*d-.462**2-.47**2)/(2*.462*.47),-1,1));
      foot.rotation.x=-hip.rotation.x-shin.rotation.x;
    }
    mesh.position.set(x,y,z);mesh.rotation.y=-face;
    shadow.position.set(x,y+.045,z);shadow.rotation.set(slope,-face,0,'YXZ');
    skin();
  };
  return deer;
}
function herd(scene,trees){
  const deer=[[2.03,49.2,1.04,-1.27,true],[-2.98,46.9,.77,.85,false],
    [-58,-37,.87,-.54,false],[54,-27.8,1.08,1.75,true],[-4,-94,.94,-2.4,false],[-2.43,48.37,.57,2.38,false]]
    .map(([x,z,h,a,stag],i)=>makeDeer(scene,x,z,h,a,stag,4391+i*517));
  const doe=makeDeer(scene,-42.89,-67.8,.81,PI/2,false,7317);
  const calf=makeDeer(scene,-42.8,-69.12,.56,PI/2,false,7341);
  calf.dam=doe;calf.spring=doe.spring=true;deer.push(doe,calf);
  deer[5].dam=deer[1];
  deer.forEach((d,i)=>d.slot=i);
  for(const d of deer){
    let closest=15;
    for(const [x,z] of trees){
      const gap=hypot(x-d.x,z-d.z);
      if(gap>closest||gap<2||abs(bed(x,z)-bed(d.x,d.z))>3.6)continue;
      const u=x+1.9*(d.x-x)/gap,v=z+1.9*(d.z-z)/gap;
      if(bed(u,v)>.8){
        d.cover={x:u,z:v};closest=gap;
      }
    }
  }
  for(const [i,k] of [2,6,3,4].entries()){
    const d=deer[k];
    d.range={};
    if(d.cover)d.range[i===1?3:i]=d.cover;
  }
  return deer;
}

// The animal groups use the same -Z forward axis as the courier.
function bearing(a,b){return Math.atan2(b.x-a.x,a.z-b.z)}
function steer(a,b,limit){
  return a+clamp(Math.atan2(sin(b-a),cos(b-a)),-limit,limit);
}
function warren(scene,x,z,coverX,coverZ,coats,kind=0,land=bed){
  const {root,part,finish}=animalRig(scene),ground=land(x,z),cream=0xffebc8;
  // A singleton belongs to the rescue quest. Only wild families play tag.
  let quiet=0,round=0,warning=0,shadow=0;
  const rabbits=coats.map(([u,v,size,fur],i)=>{
    const a={x:x+u,z:z+v,face:2.3+i*.68,size,title:['棉尾兔','花栗鼠','高山鼠兔'][kind],mode:'graze',lift:0};
    a.home={x:a.x,z:a.z};a.cover={x:coverX+u*.74,z:coverZ+v*.72};
    const under=blend(fur,cream,.75),dark=tint(fur,.64);
    const body=part(root,0,0,0,b=>{
      b.orb(0,.005,.036,.157,.181,.237,fur,3,12);
      b.orb(0,-.05,-.066,.131,.145,.134,under,3,9);
      if(kind===1){
        for(let j=-2;j<=2;j++)b.orb(j*.044,.18-.009*j*j,.03,.019,.018,.155,j%2?cream:0x452517,3,6);
        b.rod([0,0,.2],[0,.23,.46],.043,fur,.082);
        b.rod([0,.23,.46],[0,.37,.29],.082,fur,.042);
      }else if(!kind)b.orb(0,.017,.249,.072,.077,.071,cream,3,8);
    });
    body.scale.setScalar(size);
    const head=part(body,0,.133,-.145,b=>{
      b.orb(0,0,0,.142,.147,.135,fur,3,13);
      b.orb(0,-.03,-.079,.119,.092,.091,under,3,10);
      for(const s of [-1,1]){
        b.orb(s*.039,-.051,-.142,.046,.039,.04,cream,3,7);
        b.orb(s*.095,.011,-.093,.026,.032,.023,0x40252a,3,10);
        b.orb(s*.099,.02,-.113,.009,.009,.005,ivory,4,6);
        b.orb(s*.11,-.026,-.082,.02,.01,.019,0xde8868,3,6);
        for(let j=0;j<2;j++)b.rod([s*.052,-.053,-.167],[s*.155,-.071+j*.037,-.183],.0018,ivory,.0003,3);
      }
      b.orb(0,-.031,-.18,.018,.012,.012,0xbb6052,3);
    });
    const limbs=[-1,1].map(s=>{
      const ear=part(head,.06*s,.087,.034,b=>{
        if(kind)return b.orb(0,.04,0,.062,.071,.036,fur,3,8);
        b.lathe(0,0,0,[[0,.024,.021],[.115,.049,.032],[.209,.042,.027],[.25,.025,.017],[.267,.003,.002]],8,fur,3);
        b.lathe(0,0,-.019,[[.038,.003,.011],[.118,.029,.018],[.2,.026,.015],[.242,.003,.006]],7,0xf39a88,3);
      });
      const leg=part(body,s*.097,-.016,.095,b=>{
        b.orb(0,-.063,0,.084,.115,.112,fur,3,8);
        b.orb(0,-.164,-.056,.057,.042,.117,under,3,8);
      });
      const paw=part(body,s*.062,-.056,-.126,b=>{
        b.orb(0,-.05,0,.038,.083,.045,dark,3);
        b.orb(0,-.122,-.027,.044,.037,.069,under,3);
      });
      return {ear,leg,paw,s};
    });
    let next=1.6+i*.93,hop=0,span=0,sx,sz,ex,ez,flight,heading;
    function free(px,pz){
      if(hypot(px-x,pz-z)>6.1||land(px,pz)<.71||abs(land(px,pz)-land(a.x,a.z))>.48)return false;
      for(const p of barriers)if(p.bottom!==Infinity&&abs(px-p.x)<p.r+.24&&hypot(px-p.x,pz-p.z)<p.r+.24)return false;
      return !rabbits.some(b=>b!==a&&hypot(px-b.x,pz-b.z)<.58);
    }
    a.update=(p,t,dt,rain,alarm)=>{
      const d=hypot(a.x-p.x,a.z-p.z,land(a.x,a.z)-p.y);
      const flee=!a.penned&&(alarm>0||d<(p.running?4.7:2.13));
      if(!oldPalette&&gardenSeason()===3)rain=max(rain,.5);
      const night=coats.length>1&&uniforms.evening.value>.62;
      const den=rain>.42||night||shadow>0;
      const chase=!kind&&!den&&!flee&&quiet>4.5&&quiet<10.4;
      const runner=round%coats.length,lead=i===runner;
      const play=chase&&(lead||i===(runner+1)%coats.length);
      // Approach only a real fallen berry. No inventory or harvest writes.
      const fruit=kind===1&&!flee&&!den&&world.traces.near.find(b=>b.root.fruit&&t-b.root.fruit.t>.7&&hypot(b.x-x,b.z-z)<5)?.root.fruit;
      const food=fruit&&i===0;
      const goal=food?fruit:den||kind&&flee?a.cover:play&&!lead?rabbits[runner]:a.home;
      const gap=hypot(a.x-goal.x,a.z-goal.z);
      const restNow=night&&hop<=0&&gap<.85&&!flee&&rain<=.42;
      const feeding=food&&gap<.52&&hop<=0;
      const stamp=fruit?!food&&hop<=0:(warning>0&&i===0||kind&&sin(t*(kind===1?2.4:1.25)+3*i)>.56&&hop<=0)&&!den&&!flee;
      a.activity=fruit?food?feeding?'nibble':'seek':'guard':shadow>0?'hide':stamp?kind===1?'feed':kind?'sentinel':'warn':restNow?'rest':play?lead?'lead':'chase':null;
      next-=dt;
      if(a.penned){hop=0;next=.58}
      if(play&&hop<=0)next=min(next,.09);
      if(stamp)next=.32;
      if((den||food)&&gap>.52)next=min(next,.08);
      if(feeding){next=.25;a.face=steer(a.face,bearing(a,fruit),dt*6)}
      if(hop<=0&&(next<=0||flee)){
        const seek=gap>(food?.52:den?.57:play?(lead?2.38:1.04):1.22);
        const az=kind&&flee&&gap>1?bearing(a,a.cover):flee?bearing(p,a):play&&lead?bearing(a,a.home)+1.51-.53*(gap-1.45):
          seek?bearing(a,goal):t*1.86+i*2.4;
        const dist=food?min(.65,gap-.32):kind&&flee?.76:flee?1.11:play?.86:seek?.78:.39;
        if(flee||seek||!den&&(!play||lead))for(const offset of [0,.61,-.61,1.23,-1.23,1.95,-1.95]){
          const angle=az+offset,bx=a.x+dist*sin(angle),bz=a.z-dist*cos(angle);
          if(!free(bx,bz)||play&&hypot(bx-p.x,bz-p.z)<2.52)continue;
          if(play&&rabbits.some(b=>b!==a&&hypot((bx+a.x)*.5-b.x,(bz+a.z)*.5-b.z)<.5))continue;
          sx=a.x;sz=a.z;ex=bx;ez=bz;heading=angle;
          flight=kind?.085:flee?.34:play?.31:seek?.245:.16;span=hop=kind?.24:flee?.38:play?.405:.455;
          break;
        }
        next=flee?.51:play?.49:seek?.59:2.76+1.34*sin(t+i);
      }
      if(hop>0){
        hop=max(0,hop-dt);
        const f=1-hop/span,progress=sstepGL(.12,.96,f);
        a.face=steer(a.face,heading,dt*14);
        a.x=mix(sx,ex,progress);a.z=mix(sz,ez,progress);
        a.lift=4*flight*progress*(1-progress);
      }
      a.mode=hop>0?(flee?'flee':'hop'):den?'shelter':d<3.24?'watch':'graze';
      const lift=a.lift/.34,phase=t*2.1+i*2.42;
      const nibble=feeding?.65+.23*sin(9*t):a.mode==='graze'?sstepGL(.12,.74,sin(phase*.63)):0;
      const rest=restNow?.083:a.mode==='shelter'?.075:stamp?-.086:0;
      const tilt=hop>0?.36*sin(TAU*(1-hop/span)):0;
      const y=land(a.x,a.z);
      a.y=y+size*(.215-rest)+a.lift;
      body.position.set(a.x-x,a.y-ground,a.z-z);
      body.rotation.set(tilt-.19*nibble+(stamp?kind===1?.92:.67:0),-a.face,0,'YXZ');
      head.rotation.set(.083*cos(phase)-.91*nibble+.044*sin(23*t)*nibble,
        a.activity==='guard'?.6*sin(phase):a.mode==='watch'?clamp(steer(a.face,bearing(a,p),PI)-a.face,-.89,.89)*-1:.23*sin(phase*.7),.08*sin(phase));
      for(const {s,ear,leg,paw} of limbs){
        ear.rotation.x=(restNow?1.23:stamp?-.19:.22)+.12*cos(phase+s)+.87*lift+.57*rain;
        ear.rotation.z=-s*(.26+.31*max(0,cos(phase*2+s))**10);
        leg.rotation.x=-.79*lift+(stamp?.58*max(0,sin(t*26)):0); paw.rotation.x=stamp&&kind===1&&!fruit?1.32+.14*sin(16*t):.87*lift+.32*nibble;
      }
    };
    return a;
  });
  const {mesh,skin}=finish(9);
  mesh.position.set(x,ground,z);
  let alarm=0,last=-1;
  function update(p,t,dt,rain){
    const distance=hypot(p.x-x,p.z-z,p.y-ground);
    mesh.visible=distance<30;
    if(!mesh.visible){last=-1;return}
    if(last>=0&&distance>12&&t-last<.075)return;
    const elapsed=min(.12,last<0?dt:t-last);last=t;
    if(kind===1){
      // Hold cover briefly after a circling kite passes overhead.
      shadow=max(0,shadow-elapsed);
      for(const bird of world.gulls.birds)if(bird.kite&&hypot(bird.x-x,bird.z-z)<7)shadow=2;
    }
    alarm=max(0,alarm-elapsed);
    if(rabbits.some(a=>hypot(a.x-p.x,a.z-p.z,land(a.x,a.z)-p.y)<(p.running?4.7:2.13)))alarm=.76;
    if(coats.length>1){
      const busy=alarm||rain>.42||uniforms.evening.value>.62||p.running&&distance<7;
      warning=max(0,warning-elapsed);
      if(!busy&&quiet>2&&distance<5.8&&p.motion>.3)warning=.59;
      quiet=busy||warning?0:quiet+elapsed;
      if(quiet>=13){quiet=3;round++}
    }
    for(const a of rabbits)a.update(p,t,elapsed,rain,alarm);
    skin();
  }
  return {rabbits,mesh,update};
}
