// A small articulated herd. Skinning into a single mesh per animal avoids
// drawing the knees, ears, antlers and each hoof separately on mobile.
function makeDeer(scene,x,z,size,face,stag,seed){
  const root=new THREE.Group(),bones=[],r=sequence(seed);
  function part(parent,x,y,z,paint){
    const joint=new THREE.Group();joint.position.set(x,y,z);parent.add(joint);
    const b=batch();paint(b);
    bones.push({joint,g:b.geometry()});
    return joint;
  }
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
  const mesh=object(scene,shape);mesh.frustumCulled=false;mesh.scale.setScalar(size);
  const shadow=object(scene,new THREE.PlaneGeometry(1.55,2.24),material('animalShade',{
    transparent:true,depthWrite:false,forceSinglePass:true
  }));
  shadow.scale.setScalar(size);shadow.frustumCulled=false;
  function skin(){
    root.updateMatrixWorld(true);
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
  const home={x,z},deer={x,z,mesh,mode:'graze'},offset=r()*TAU;
  let speed=0,cycle=0,alarm=0,grazing=0,lastPose=-1,lastTurn=0,escape=face;
  function clear(u,v){
    const y=bed(u,v);
    if(y<.5||abs(y-bed(x,z))>1.05)return false;
    for(const p of barriers){
      if(abs(p.x-u)<p.r+.53&&abs(p.z-v)<p.r+.53&&hypot(p.x-u,p.z-v)<p.r+.53)return false;
    }
    return true;
  }
  deer.update=(s,dt)=>{
    const distance=hypot(s.x-x,s.z-z,s.y-bed(x,z)),t=s.time;
    shadow.visible=mesh.visible=distance<42;
    if(!mesh.visible)return;
    const away=Math.atan2(x-s.x,s.z-z),toHome=Math.atan2(home.x-x,z-home.z);
    if(distance<(s.running?6.3:3.15)&&alarm<=.1){alarm=2.22;escape=away}
    alarm=max(0,alarm-dt);
    const returnHome=distance>8.1&&hypot(x-home.x,z-home.z)>1.4;
    deer.mode=alarm?'flee':distance<6.3?'watch':returnHome?'return':'graze';
    let wish=alarm?escape:returnHome?toHome:face,target=alarm?4.96:returnHome?1.23:0;
    const turn=angle=>Math.atan2(sin(angle-face),cos(angle-face));
    if(target>0){
      const options=[0,.56,-.56,1.12,-1.12,1.73,-1.73,2.44,-2.44,PI];
      const angle=options.find(a=>clear(x+sin(wish+a)*1.08,z-cos(wish+a)*1.08));
      if(angle===undefined)target=0;
      else wish+=angle;
      if(alarm&&t-lastTurn>.23){escape=wish;lastTurn=t}
    }
    face+=clamp(turn(wish),-dt*5.8,dt*5.8);
    speed+=(target-speed)*(1-exp(-dt*6.1));
    const step=min(.21,dt*speed),nx=x+sin(face)*step,nz=z-cos(face)*step;
    if(step>.00001&&clear(nx,nz)){x=nx;z=nz;cycle+=step/(size*(speed>2?2.04:1.21))}
    deer.x=x;deer.z=z;
    if(distance>17&&t-lastPose<.083)return;
    const elapsed=t-lastPose;lastPose=t;
    const y=bed(x,z),c=cos(face),a=sin(face),moving=min(1,speed/1.13);
    const terrain=(u,v)=>(bed(x+size*(u*c-v*a),z+size*(u*a+v*c))-y)/size;
    const slope=clamp((terrain(0,-.39)-terrain(0,.39))/.78,-.32,.32);
    const bounce=moving*(.021*sin(cycle*TAU*2)+.051*max(0,sin(cycle*TAU))*min(1,speed*.27));
    body.position.y=.933+bounce+.009*sin(t*2.4+offset);body.rotation.x=slope;
    const eat=deer.mode==='graze'?sstepGL(-.6,.16,sin(.88*t+offset)):0;
    grazing+=(eat-grazing)*(1-exp(-elapsed*4.6));
    neck.rotation.x=-1.985*grazing-.12*moving+.044*sin(t*2.1+offset);
    head.rotation.x=1.27*grazing+.075*sin(t*4.5+offset);
    head.rotation.y=deer.mode==='watch'?clamp(turn(away+PI),-.97,.97):.184*sin(t*1.7+offset);
    ears.forEach((e,i)=>{e.rotation.z=(i?1:-1)*(-.87+.37*max(0,cos(t*4+i+offset))**14)});
    tail.rotation.x=.35*sin(t*3+offset)+.73*moving;
    for(const {hip,shin,foot,end,side} of legs){
      const phase=(cycle+(side===1?.5:0)+(end===1?(speed>2?.18:.5):0))%1;
      const lift=max(0,sin(phase*TAU))*moving;
      const stride=.204*moving*cos(phase*TAU);
      const u=side*.134,v=end*.358+stride;
      hip.position.y=.948+bounce-end*.358*slope;
      const down=clamp(hip.position.y-terrain(u,v)-.059-lift*(.12+.023*speed),.52,.924);
      const d=clamp(hypot(down,stride),.45,.931);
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
function herd(scene){
  return [[2.03,49.2,1.04,-1.27,true],[-2.98,46.9,.77,.85,false],
    [-58,-37,.87,-.54,false],[54,-27.8,1.08,1.75,true],[-4,-94,.94,-2.4,false]]
    .map(([x,z,h,a,stag],i)=>makeDeer(scene,x,z,h,a,stag,4391+i*517));
}
