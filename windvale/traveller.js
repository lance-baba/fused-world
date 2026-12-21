// Rigid panels use a matrix palette on WebGPU. Keep the CPU implementation
// for WebGL2 and unsupported materials. No joint may span two panels' data.
function posePalette(mesh,parts,ribbons=[]){
  if(!renderer.isWebGPU)return;
  const g=mesh.geometry,{position,normal,paint}=g.attributes;
  for(let i=3;i<paint.array.length;i+=4){
    const kind=paint.array[i];
    if(kind!==0&&kind!==3&&kind!==4&&!(kind>=20&&kind<=23))return;
  }
  const nodes=[...new Set(parts.map(a=>a.node))];
  if(nodes.length>80)return;
  const ids=new Float32Array(position.count);
  for(const {node,p,n,offset} of parts){
    position.array.set(p,offset);normal.array.set(n,offset);
    ids.fill(80-nodes.length+nodes.indexOf(node),offset/3,(offset+p.length)/3);
  }
  g.setAttribute('jointSlot',new THREE.BufferAttribute(ids,1));
  mesh.material=figure;
  const frames=g.frames=new Float32Array(nodes.length*16);
  // The scarf remains a continuous, deforming surface. Upload only its span.
  let start=position.array.length,end=0;
  for(const {part} of ribbons){
    start=min(start,part.offset);end=max(end,part.offset+part.p.length);
    part.p=position.array.subarray(part.offset,part.offset+part.p.length);
    part.n=normal.array.subarray(part.offset,part.offset+part.n.length);
  }
  return ()=>{
    for(let i=0;i<nodes.length;i++)nodes[i].matrixWorld.toArray(frames,16*i);
    if(end){
      position.liveStart=normal.liveStart=start*4;
      position.patchBytes=normal.patchBytes=end*4;
      position.needsUpdate=normal.needsUpdate=true;
    }
  };
}
// One interruptible gesture. The game clock stops under a menu or photo.
// All rewards are already committed by the caller. No callbacks on finish.
const handTools=new Map();
function endGesture(){
  const a=s.gesture;
  if(!a)return;
  if(a.tool)a.tool.visible=false;
  if(a.trestle)a.trestle.visible=false;
  if(a.motes)a.motes.visible=false;
  if(a.box)a.box.visible=false;
  s.gesture=null;
}
function gesture(kind,focus,box,ink=0xffda65){
  endGesture();
  s.gesture={kind,focus,box,ink,start:s.time,x:s.x,z:s.z,hits:0};
}
function handProp(id,paint){
  let m=handTools.get(id);
  if(!m){
    const g=batch();paint(g);
    m=g.mesh(traveller.mesh);handTools.set(id,m);
  }
  m.visible=true;return m;
}
function handMotion(s,dt){
  const a=s.gesture,{kind:k,focus,box,ink}=a;
  const pet=k==='pet',pan=k==='pan',build=k==='build',gem=k==='gem';
  const basket=k==='grain'||k==='fruit',elapsed=s.time-a.start;
  const t=basket&&elapsed>.8?.7+(elapsed-.8)*.045:elapsed/(pet?1.58:build?1.26:1.14);
  if(t>=1||t<0||!basket&&hypot(s.x-a.x,s.z-a.z)>.32||s.air||s.climb||s.braced||s.swimming||s.tumble||s.vault||s.fishing||s.carry||s.pickUntil>s.time){
    endGesture();return;
  }
  if(focus&&(!basket||elapsed<.65))s.face=steer(s.face,bearing(s,focus),dt*9);
  const w=sstepGL(0,.23,t)*(1-sstepGL(.76,1,t));
  const strike=sin(PI*clamp((t-.18)/.69,0,1)*2)**4;
  const lift=sstepGL(.29,.64,t),toss=max(0,sin(PI*(t-.27)/.48));
  const give=k==='give',offer=give?w*sin(PI*t)**2:0;
  const collect=basket||k==='sow'||k==='water'||k==='egg'||k==='milk'||k==='wool';
  const height=collect?.42+.58*lift+.12*strike:give?1.04+.17*offer:pet?.93+.055*cos(t*TAU*3):gem?.63+.66*lift:pan?1.06+.09*toss:build?1.52-.51*strike:1.11;
  const z=collect?.74-.32*lift:build?.22+.265*strike:pet?.56:gem?.55-.19*lift:pan?.38+.065*sin(TAU*t):.31+.22*sin(PI*t);
  if(box){
    box.visible=true;box.children[0].rotation.x=-1.84*sstepGL(.12,.42,t)-.14*sin(28*(t-.42))*exp(-10*max(0,t-.42))*Number(t>.42);
  }
  if(!pet){
    const m=a.tool=handProp(a.pattern?'wheatLetter':gem?ink:k,g=>{
      if(a.pattern){
        g.box(0,0,0,.36,.026,.23,0xffedba);
        for(const j of [-1,1])g.rod([-.2,.01,j*.115],[.2,.01,j*.115],.025,0xb96c39);
        g.box(0,0,0,.039,.032,.24,0x9c4329);
        g.orb(0,.022,0,.04,.016,.04,0xd74320);
      }else if(k==='water'){
        g.lathe(0,-.12,0,[[0,.13],[.25,.13],[.26,0]],10,0x41a4ab);
        g.rod([0,0,0],[0,.04,-.34],.04,0x62ced4);
        for(let j=-2;j<=2;j++)g.rod([0,.04,-.34],[.06*j,-.36,-.62],.013,0x8adeff);
      }else if(basket||k==='sow'){
        g.lathe(0,-.12,0,[[0,.13],[.19,.22],[.2,0]],10,0xb26a34);
        for(let j=0;j<9;j++)g.orb(.12*sin(j*4),.12,.12*cos(j*4),.064,k==='grain'?.2:.07,.064,k==='fruit'?0xe03124:0xffcf56);
      }else if(k==='egg')g.orb(0,0,0,.11,.15,.11,0xffedcc);
      else if(k==='milk')g.lathe(0,-.24,0,[[0,.13],[.26,.18],[.27,.15],[.24,0]],9,0xaacfd4);
      else if(k==='wool'){
        for(const side of [-1,1]){
          g.rod([side*.1,0,.08],[-side*.1,0,-.31],.036,0xb8cdd7,.012);
          g.ring(side*.1,0,.1,.07,.02,0xe89142);
        }
      }else if(k==='yarn')g.orb(0,0,0,.18,.18,.18,0xffd89a);
      else if(build){
        g.rod([0,-.095,0],[0,.34,0],.026,0x834328);
        g.box(0,.29,0,.145,.15,.31,0xb26532);
        for(const h of [-.112,.112])g.box(0,.29,h,.15,.16,.036,0xffbf52);
      }else if(pan){
        g.rod([0,0,.09],[0,0,-.26],.032,0x844220);
        g.lathe(0,0,-.36,[[-.06,0],[-.053,.155],[.03,.224],[.04,.214],[0,.154],[0,0]],16,0x354755);
        g.lathe(0,0,-.36,[[.025,.225],[.043,.225]],16,0xffb954);
      }else if(gem){
        g.lathe(0,0,0,[[-.17,0],[.028,.155],[.126,.078],[.126,0]],6,ink);
      }else{
        g.box(0,0,0,.365,.21,.29,0xb96a37);
        g.box(0,.059,0,.38,.056,.31,0xffcc75);
        g.box(0,0,0,.045,.224,.314,0xe55032);
        for(const d of [-1,1])g.rod([0,.12,0],[d*.085,.16,0],.027,0xf24c2c);
      }
    });
    m.position.set(build?.25:pan?.17:0,height,-z);
    m.rotation.x=k==='water'||k==='sow'?-.46*strike:k==='wool'?.53*strike:build?.46-1.95*strike:pan?.36*sin(TAU*t):0;
    m.rotation.y=gem?t*5:0;
    m.scale.setScalar(w*(gem?lift:a.pattern==='take'?sstepGL(.22,.45,t):k==='give'?1-sstepGL(.65,.82,t):1));
  }
  if(build){
    const bench=a.trestle=handProp('trestle',g=>{
      g.box(0,.763,0,1.04,.19,.26,0xb36b37);
      for(const d of [-.35,.35]){
        g.box(d,.761,0,.048,.194,.264,0x714028);
        for(const side of [-1,1])g.rod([d,.71,0],[d,-.25,side*.26],.053,0x714028);
      }
      g.box(.15,.868,0,.05,.02,.05,0xffdc7e);
    });
    bench.position.set(.1,0,-.775);bench.scale.setScalar(w);
  }
  const hit=build?.3525:pan?.27:pet?.32:.45;
  const age=t-hit-(build&&t>=hit+.345?.345:0);
  const hits=t<hit?0:build&&t>=hit+.345?2:1;
  if(a.hits<hits){
    a.hits=hits;
    sound.cue(pan?'water':pet?'grass':'wood');
    const ctx=sound.context;
    if((build||pan)&&sound.enabled.effects&&ctx?.state==='running'){
      // A short pair of wooden resonances or the higher overtones of the pan.
      const at=ctx.currentTime,span=pan?.16:.094;
      for(const hz of pan?[1280,2190]:hits===1?[202,468]:[239,518]){
        const tone=ctx.createOscillator(),gain=ctx.createGain();
        tone.frequency.value=hz;
        gain.gain.setValueAtTime(0,at);
        gain.gain.linearRampToValueAtTime((pan?.024:.076)+.00001,at+.004);
        gain.gain.exponentialRampToValueAtTime(.00001,at+span);
        tone.connect(gain);gain.connect(sound.output);tone.start(at);tone.stop(at+span);
      }
    }
  }
  const m=a.motes=handProp('dust'+k,g=>{
    for(let i=0;i<12;i++){
      const h=i*2.4,r=.07+.012*i,b=pan?.038:.022;
      g.orb(r*cos(h),.04*(i%5),r*sin(h),b,b*1.5,b,i%2?0xffdb69:pan?0xe84927:pet?0xff9282:0xfff6c1,5,4);
    }
  });
  const f=clamp(age/(pan?.48:.31),0,1);
  m.position.set(build?.25:pan?.17:0,(pan?height+.36*sin(a.tool.rotation.x)+.04:build?.94:pet?1.02:1.23)+sin(PI*f)*(pan?.42:.21),pan?-z-.36*cos(a.tool.rotation.x):build?-.775:pet?-.69:-.47);
  m.rotation.y=t*4;m.scale.setScalar(pan?w*(.54+.46*sin(PI*f)):sin(PI*f));
  return {w,pet,build,pan,height,z,strike,offer,admire:gem?lift*w:0,dip:gem||collect?w*(1-lift):0};
}

// Articulated rig adapted from fused-world v5.4.2. Metres, facing local -Z.
function makeTraveller(scene,floor,role=0,host=false,travelling=false,neighbour=false){
  const inkRGB=color;
  let dyeKind=3;
  const rig=new THREE.Group(),parts=[],indices=[],paint=[];
  function joint(parent,x,y,z){
    const node=new THREE.Group();node.position.set(x,y,z);parent.add(node);return node;
  }

  const ball=new THREE.SphereGeometry(1,role?9:11,role?7:8),small=new THREE.SphereGeometry(1,role?6:7,role?5:4);
  function form(node,color,x,y,z,w,h,d,tilt=0,taper=0){
    const src=w+h+d<.24?small:ball,offset=paint.length/4,dye=inkRGB(color);
    const p=src.attributes.position.array.slice(),n=src.attributes.normal.array.slice();
    const co=Math.cos(tilt),si=Math.sin(tilt);
    for(let i=0;i<p.length;i+=3){
      const r=1+taper*p[i+1],a=p[i]*w*r,b=p[i+1]*h,e=p[i+2]*d*r;
      p[i]=x+a;p[i+1]=y+b*co-e*si;p[i+2]=z+e*co+b*si;
      const u=n[i]/w,v=n[i+1]/h,l=n[i+2]/d,len=Math.hypot(u,v,l);
      n[i]=u/len;n[i+1]=(v*co-l*si)/len;n[i+2]=(l*co+v*si)/len;
      paint.push(...dye,dyeKind);
    }
    for(const k of src.index.array)indices.push(k+offset);
    parts.push({node,p,n,offset:offset*3});
  }
  // Horizontal patterns in metres. Superellipse sections give the pack flat
  // panels, the sleeves a little ease and the boot a broad, level sole.
  function sew(node,color,x,z,sections,shape=1,count=12){
    const dye=inkRGB(color),offset=paint.length/4;
    const p=[],n=[],power=v=>Math.sign(v)*Math.pow(Math.abs(v),shape);
    for(let j=0;j<sections.length;j++){
      const [y,w,d,dz=0,shade=1]=sections[j];
      for(let i=0;i<count;i++){
        const a=i*Math.PI*2/count,xx=power(Math.sin(a)),zz=power(Math.cos(a));
        p.push(x+w*xx,y,z+dz+d*zz);
        const k=shade*(1+.026*Math.cos(5*a+j*1.3));
        paint.push(dye[0]*k,dye[1]*k,dye[2]*k,dyeKind);
        if(j){
          const u=offset+j*count+i,v=offset+j*count+(i+1)%count;
          indices.push(u-count,v-count,u,v-count,v,u);
        }
      }
    }
    for(let j=0;j<sections.length;j++)for(let i=0;i<count;i++){
      const a=(j*count+(i+count-1)%count)*3,b=(j*count+(i+1)%count)*3;
      const l=(Math.max(0,j-1)*count+i)*3,h=(Math.min(sections.length-1,j+1)*count+i)*3;
      const dx=p[b]-p[a],dz=p[b+2]-p[a+2],dy=p[h+1]-p[l+1];
      const nx=-dz*dy,ny=dz*(p[h]-p[l])-dx*(p[h+2]-p[l+2]),nz=dx*dy;
      const len=Math.hypot(nx,ny,nz)||1;
      n.push(nx/len,ny/len,nz/len);
    }
    parts.push({node,p:new Float32Array(p),n:new Float32Array(n),offset:offset*3});
  }
  const skin=[0xf3b489,0xffbd85,0xc37a52][role],hair=neighbour?(role===1?0x682f20:0x222b3d):host?(role===1?0x4e2522:0x26252b):[0x27283e,0x653626,0x797069][role],
    coat=neighbour===2?(role===1?0xe75545:0x38a985):neighbour?(role===1?0xed9150:0x4a9ca9):host?(role===1?0xe9aa55:0x2f747b):[0x205875,0xffe9bd,0x986146][role],trim=neighbour?(role===1?0x325d44:0x254660):host?(role===1?0x90382a:0x532b40):[0xe24524,0x26826c,0x223f51][role],denim=[0x293651,0x4d5344,0x453431][role],
    leather=0x623c33,sole=0x292522;
  const body=joint(rig,0,0,0),head=joint(body,0,.612,0);
  // Hand-cut panels anchored to the joint. The cross section follows the
  // taper and the seam without introducing another mesh or material.
  function braid(node,col,path,depth=.54){
    const start=paint.length/4,p=[],n=[],dye=inkRGB(col),steps=6;
    for(let j=0;j<path.length;j++){
      const [x,y,z,w]=path[j],a=path[max(0,j-1)],b=path[min(j+1,path.length-1)];
      const dir=new V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
      const u=new V(dir.y,-dir.x,0).normalize(),v=new V().crossVectors(dir,u);
      for(let i=0;i<steps;i++){
        const t=TAU*i/steps,c=cos(t),r=sin(t);
        const f=u.clone().multiplyScalar(c).addScaledVector(v,r*depth);
        const h=u.clone().multiplyScalar(c*depth).addScaledVector(v,r).normalize();
        p.push(x+w*f.x,y+w*f.y,z+w*f.z);n.push(h.x,h.y,h.z);
        paint.push(...tint(dye,.89+.17*abs(c)),dyeKind);
        const k=start+j*steps+i,l=start+j*steps+(i+1)%steps;
        if(j)indices.push(k-steps,k,l,l,l-steps,k-steps);
      }
    }
    parts.push({node,p,n,offset:3*start});
  }
  const plume=joint(head,.072,.236,.061);
  form(rig,denim,0,-.006,0,.175,.11,.115);
  sew(body,coat,0,0,[
    [.006,.156,.106,0,.56],[.021,.192,.132,0,.7],[.047,.195,.134],
    [.059,.189,.131,0,.8],[.078,.2,.14],[.124,.199,.13],[.162,.187,.123,0,.85],
    [.205,.193,.128],[.31,.203,.133,-.004],[.423,.221,.131,-.005],
    [.483,.234,.122],[.523,.216,.103,0,.86],[.56,.122,.091,0,.68],[.564,.001,.001]
  ],.83,16);
  // Stand collar, folded scarf, neck and jaw.
  sew(body,0x76371f,0,0,[[.514,.115,.112],[.554,.128,.113],[.594,.118,.106],[.598,.04,.06]],.92);
  sew(body,trim,0,-.01,[[.523,.095,.109],[.54,.128,.112],[.555,.125,.116,0,.74],
    [.572,.119,.112],[.606,.093,.091,-.005],[.61,.053,.055]]);
  dyeKind=role?3:20;
  form(body,skin,0,.608,0,.065,.09,.068);
  // Thin curved patches for the eyelids, inset irises and the bridge of
  // the nose. Shared vertices preserve the contour under a moving light.
  function patch(node,cols,rows,kind,at){
    const start=paint.length/4,p=[],n=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const [x,y,z,c]=at(i/cols,j/rows);
      p.push(x,y,z);paint.push(...inkRGB(c),kind);
      const k=start+j*(cols+1)+i;
      if(i&&j)indices.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1);
    }
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const k=j*(cols+1)+i;
      const delta=(a,b)=>new V().fromArray(p,3*a).sub(new V().fromArray(p,3*b));
      const v=delta(i<cols?k+1:k,i?k-1:k).cross(delta(j<rows?k+cols+1:k,j?k-cols-1:k)).normalize();
      n.push(v.x,v.y,v.z);
    }
    parts.push({node,p:new Float32Array(p),n:new Float32Array(n),offset:3*start});
  }
  const limbs=[],eyes=[],locks=[];
  if(!role){
    // Width, depth and centre are sampled again by every facial detail.
    const rings=[[.003,.012,.013,-.073,.69],[.011,.036,.039,-.061,.86],
      [.026,.055,.057,-.048],[.045,.071,.072,-.039],[.064,.083,.083,-.032],
      [.082,.094,.098,-.019],[.096,.099,.105,-.013],[.118,.102,.106,-.011],
      [.143,.105,.109,-.01,.98],[.171,.108,.112,-.008,.88],[.214,.098,.097,-.003,.78],[.25,.043,.053]];
    const face=(x,y)=>{
      let i=1;
      while(i<rings.length-1&&rings[i][0]<y)i++;
      const a=rings[i-1],b=rings[i],f=clamp((y-a[0])/(b[0]-a[0]),0,1);
      const w=mix(a[1],b[1],f),d=mix(a[2],b[2],f);
      return mix(a[3],b[3]||0,f)-d*Math.pow(max(0,1-Math.pow(abs(x)/w,2.44)),1/2.44);
    };
    dyeKind=20;
    const first=paint.length/4;
    sew(head,skin,0,0,rings,2/2.44,36);
    const jaw=parts.at(-1).p;
    for(let i=0;i<jaw.length;i+=3){
      const cheek=exp(-(((abs(jaw[i])-.059)/.033)**2+((jaw[i+1]-.089)/.019)**2));
      paint[4*(first+i/3)+1]*=1-.225*cheek;
      paint[4*(first+i/3)+2]*=1-.115*cheek;
    }
    patch(head,10,9,20,(u,t)=>{
      const x=(u-.5)*(.045-.024*t),y=.075+.065*t+.007*(2*u-1)**2;
      const h=(1-(2*u-1)**2)**2*(.019*exp(-(((t-.187)/.141)**2))*sstepGL(0,.103,t)+.006*sin(PI*t));
      return [x,y,face(x,y)-h-.00045,blend(skin,0xd57955,(1-(2*u-1)**2)**2*sin(PI*min(1,t*3.1))*.79)];
    });
    for(const side of [-1,1]){
      form(head,skin,side*.103,.094,-.007,.018,.033,.019,-.23);
      form(head,0xc97056,side*.114,.095,-.019,.006,.018,.009);
      const eye=joint(head,0,.118,0);eyes.push(eye);
      // Almond opening, raised outer corner, two-tone lagoon iris.
      const lid=(u,t,lift,c)=>{
        const x=.043+.026*u,h=max(.0001,1-u*u)**.71;
        const y=.002*u+h*mix(-.0117,.015,t);
        return [side*x,y,face(x,.118+y)-.0026-.003*h-lift,c];
      };
      patch(eye,18,2,21,(u,t)=>lid(2*u-1,t,0,t===1?0xcaa79c:0xfff1d8));
      for(const [w,lo,hi,z,a,b] of [[.57,.045,.991,.0013,0x20343b,0x251b2b],
        [.48,.118,.955,.0021,0x48c5a6,0x143849],[.273,.318,.922,.0029,0x14273a,0x171427]]){
        patch(eye,12,3,21,(u,t)=>{
          const q=2*u-1,r=Math.sqrt(max(.0001,1-q*q));
          return lid(q*w-.033,(lo+hi)*.5+(t-.5)*(hi-lo)*r,z,blend(a,b,sstepGL(.03,.86,t)));
        });
      }
      patch(eye,18,1,21,(u,t)=>{
        const [x,y,z]=lid(2*u-1,1,.0035);
        return [x+side*.005*u**8,y+.005*u**8+(t-.3)*(.001+.004*sin(PI*u)),z,0x301d28];
      });
      // Warm lower lid, a fine lash at the corner and reflected skylight.
      patch(eye,16,1,21,(u,t)=>{
        const [x,y,z]=lid(2*u-1,0,.0009);
        return [x,y-.00165*t*sin(PI*u),z,blend(0xd17855,0x9e4639,u)];
      });
      for(let k=0;k<4;k++){
        const [x,y,z]=lid(.97-.12*k,1,.0039);
        braid(eye,0x2e1c2a,[[x,y+.002,z,.0015],[x+side*.0028,y+.0048,z-.001,.0008],
          [x+side*.0047,y+.0061,z,.0001]]);
      }
      dyeKind=21;
      form(eye,0xfffce5,side*.037,.006,-.125,.0038,.0039,.0014);
      form(eye,0xa9ffec,side*.047,-.005,-.123,.0016,.0016,.0008);
      patch(head,12,1,21,(u,t)=>{
        const x=.019+.055*u,y=.142+.009*sin(u*PI*.88)+.002*u+(t-.5)*(.002+.006*sin(PI*u)**.58);
        return [side*x,y,face(x,y)-.0024,0x38202a];
      });
      for(const [a,b,r] of [[.042,.092,.0013],[.055,.088,.0016],[.064,.094,.0012],[.032,.087,.0009]])
        form(head,0xb26049,side*a,b,face(a,b)-.001,r,r*.8,.0009);
    }
    patch(head,16,2,21,(u,t)=>{
      const x=(u-.5)*.057,y=.053+.005*(2*u-1)**2+(t-.6)*(.001+.003*sin(PI*u));
      return [x,y,face(x,y)-.0019,[0xb75245,0x783738,0x983f39][2*t]];
    });
    patch(head,10,1,20,(u,t)=>{
      const x=.035*(u-.5),y=.049-(1-t)*.004*sin(u*PI);
      return [x,y,face(x,y)-.0016,t?0xdf8164:0xffb392];
    });
    dyeKind=22;
  }else{
    sew(head,skin,0,-.015,[[.006,.018,.027,-.052,.64],[.018,.049,.066,-.035,.83],
      [.049,.077,.084,-.018],[.088,.094,.104,-.005],[.114,.098,.106],
      [.13,.1,.101,0,.76],[.156,.102,.107,0,.88],[.202,.101,.102,0,.79],[.249,.059,.064]],.86,16);

    form(head,skin,0,.098,-.12,.014,.032,.014,-.23);
    form(head,0xcd8765,0,.084,-.129,.016,.012,.013);
    form(head,0x7b4236,0,.056,-.119,.028,.0038,.004);
    form(head,0xc47b61,0,.051,-.119,.018,.0048,.003);

  }
  sew(head,hair,0,.039,[[.02,.02,.021,.046],[.044,.073,.066,.022,.65],
    [.079,.1,.093,.005],[.169,.111,.103],[.206,.116,.108,-.007],[.226,.089,.097,-.005]],.89,16);

  // The courier carries a sun-coloured sash, a coral scarf and a high knot.
  form(head,hair,0,.188,.002,.123,.102,.132);
  if(neighbour===2){
    head.scale.setScalar(1.32);
    for(const d of [-1,1]){
      if(role===1){
        form(head,hair,d*.119,.173,.074,.068,.079,.079);
        form(head,gold,d*.124,.22,.036,.027,.027,.027);
      }else if(d>0)form(head,0xffbb42,0,.224,.022,.157,.098,.163);
    }
    sew(body,role===1?0x353f70:0x61402a,0,0,[[-.239,.275,.203],[-.202,.276,.203],[.04,.205,.161]],.91);
    sew(body,ivory,0,0,[[.394,.211,.165],[.49,.157,.138]]);
    form(body,gold,0,.375,-.164,.042,.042,.02);
  }else if(neighbour){
    const garden=role===1;
    if(garden){
      for(const d of [-1,1]){
        form(head,hair,d*.119,.168,.055,.066,.091,.074);
        form(head,hair,d*.125,.255,.104,.071,.073,.072);
      }
      sew(head,0x3a9775,0,0,[[.168,.148,.154],[.2,.156,.155],[.251,.124,.134]]);
      for(let j=0;j<5;j++)form(head,ivory,.135,.205+.037*sin(j*1.257),-.072+.037*cos(j*1.257),.023,.025,.021);
      form(head,gold,.15,.205,-.072,.019,.022,.022);
      sew(body,0x486c51,0,0,[[-.4,.31,.257],[-.38,.32,.26],[-.19,.266,.22],[.11,.221,.172]],.85);
      sew(body,0xffdd94,0,0,[[-.37,.32,.26],[-.345,.319,.257]],.85);
      sew(body,0x995634,0,.23,[[.026,.131,.103],[.33,.228,.177],[.37,.229,.17]],.86);
      for(let j=0;j<9;j++){
        const x=.155*sin(j*2.4),z=.26+.104*cos(j*2.4);
        form(body,0x6ba043,x,.426,z,.027,.13,.035);
        form(body,j%2?0xffb432:ivory,x,.518+.063*cos(j*4),z,.051,.056,.052);
      }
    }else{
      sew(head,0x264762,0,0,[[.163,.14,.142],[.208,.161,.16],[.273,.144,.147],[.305,0,0]]);
      sew(head,ivory,0,0,[[.187,.154,.158],[.211,.165,.161]]);
      form(head,0x244761,0,.186,-.153,.134,.017,.071);
      form(head,gold,0,.209,-.166,.025,.025,.017);
      sew(body,0x24405e,0,0,[[-.28,.271,.208],[-.215,.269,.216],[.13,.224,.177]],.79);
      sew(body,0xed6943,0,0,[[.4,.218,.16],[.47,.194,.147],[.51,.152,.146]]);
      braid(body,leather,[[-.151,-.14,-.166,.044],[-.077,.12,-.17,.044],[.16,.431,-.11,.045]]);
      sew(body,0xb46531,-.13,-.142,[[-.135,.153,.062],[.08,.164,.066],[.108,.151,.064]],.49);
      form(body,gold,-.13,.025,-.212,.025,.026,.01);
    }
  }else if(host){
    const bake=role===1;
    if(bake){
      sew(head,ivory,0,0,[[.153,.147,.143],[.222,.146,.148],[.29,.179,.174],[.343,.12,.124],[.35,0,0]]);
      for(let i=0;i<7;i++)form(head,ivory,.105*cos(i*.898),.293,.099*sin(i*.898),.082,.094,.079);
    }else{
      form(head,hair,0,.267,.098,.107,.091,.098);
      for(const d of [-1,1])form(head,hair,d*.103,.068,.046,.041,.146,.069);
      for(let i=0;i<6;i++)form(head,0xe35d55,.109,.191+.033*sin(i*1.047),-.061+.033*cos(i*1.047),.019,.023,.022);
    }
    sew(head,bake?trim:gold,0,0,[[.166,.147,.151],[.194,.149,.156]]);
    sew(body,bake?ivory:0x314459,0,-.071,[[-.263,.242,.139],[-.206,.224,.141],[.178,.191,.106],[.359,.16,.098]],.67);
    for(const d of [-1,1])form(body,gold,d*.123,.271,-.169,.016,.017,.009);
  }else if(travelling){
    // Broad reed hat with an indigo sash, side braid and loaded pannier.
    sew(head,0xe3a24e,0,0,[[.144,.137,.144],[.178,.364,.357],[.196,.366,.356],[.304,.174,.17],[.347,.048,.05],[.35,0,0]],1,22);
    sew(head,0x294061,0,0,[[.204,.36,.35],[.222,.331,.32]],1,22);
    for(let j=0;j<7;j++)form(head,hair,-.102-.009*j,.083-j*.063,.084-.027*j,.049,.059,.046);
    form(head,0xff6859,-.164,-.34,-.081,.061,.044,.061);
    sew(body,0x48406c,0,0,[[-.39,.31,.252],[-.36,.32,.26],[-.19,.266,.22],[.11,.221,.172]],.84,16);
    sew(body,0xe75e47,0,0,[[-.3,.311,.259],[-.272,.302,.248]],.84,16);
    sew(body,leather,0,.285,[[-.043,0,0],[-.02,.243,.159],[.55,.312,.202],[.57,.316,.202]],.48);
    for(let j=-1;j<=1;j++){
      const h=.84+.107*j;
      sew(body,[0x2cbcb2,0xd04739,0x486091][j+1],j*.194,.297,[[.54,.093,.096],[h,.093,.096],[h+.012,0,0]]);
      for(const y of [.616,h-.036])sew(body,gold,j*.194,.297,[[y,.096,.099],[y+.023,.096,.099]]);
    }
    for(const d of [-1,1]){
      braid(body,leather,[[d*.15,.21,-.154,.028],[d*.18,.46,-.123,.032],[d*.158,.54,.017,.031],[d*.18,.43,.21,.034]]);
      form(body,gold,d*.15,.26,-.166,.032,.032,.014);
    }
  }else if(role===1){
    sew(head,0xd09640,0,0,[[.153,.139,.14],[.162,.286,.287],[.181,.277,.273],[.196,.153,.147],
      [.261,.129,.128],[.299,.097,.097],[.31,0,0]],.92,18);
    sew(head,0x158577,0,0,[[.193,.158,.149],[.225,.146,.141]],.93,18);
    for(let i=0;i<5;i++)form(head,hair,.063,.081-i*.059,.095,.048-i*.004,.061,.05);
    form(head,0xf48139,.064,-.147,.109,.043,.021,.047);
    for(let i=-2;i<=2;i++)form(head,ivory,.156,.228+.028*sin(i*1.256),.026*cos(i*1.256),.02,.016,.017);
    sew(body,0x357965,0,0,[[-.43,.299,.254,0,.66],[-.401,.315,.27],[-.38,.316,.271,0,.83],
      [-.347,.301,.249],[-.126,.249,.198],[.072,.208,.145]],.9,16);
    sew(body,0xffda73,0,0,[[-.378,.316,.275],[-.348,.308,.255]],.9,16);
  }else if(role===2){
    sew(head,0x244e5e,0,.007,[[.168,.126,.138],[.196,.141,.15],[.267,.12,.124],[.304,.063,.076],[.309,.0,.0]]);
    sew(head,0xf0aa4b,0,.007,[[.183,.135,.15],[.202,.144,.157]]);
    sew(head,0xd0baa2,0,-.055,[[-.069,.036,.047,-.039],[-.023,.073,.078,-.018],[.044,.094,.079],[.075,.094,.071]]);
    for(const side of [-1,1])form(head,0xf2d7b4,side*.031,.068,-.136,.039,.015,.016);
    sew(body,0x324f56,0,-.069,[[-.236,.205,.115],[-.212,.206,.121],[.317,.185,.094],[.364,.154,.088]],.52);
    sew(body,0xc48b52,0,-.069,[[-.223,.212,.116],[-.203,.211,.129]],.52);
  }else{
    // A loose knot with two kingfisher plumes, framing the cheekbones.
    form(head,hair,0,.273,.082,.075,.076,.086,.32,.13);
    dyeKind=3;
    sew(head,0xc43a24,0,.072,[[.212,.084,.099],[.232,.089,.105],[.25,.082,.096]],.93);
    for(const h of [.22,.246])sew(head,gold,0,.072,[[h,.089,.106],[h+.008,.089,.106]]);
    dyeKind=22;
    // Curves across the crown flow towards the fastening. The two free
    // side locks rotate from the temples, independent of the feather pin.
    function lock(node,c,knots){

      const path=[],count=(knots.length-1)*2;
      for(let j=0;j<=count;j++){
        const k=Math.floor(j/2);
        // Catmull-Rom midpoint, with repeated end knots.
        path.push(j%2?knots[k].map((v,i)=>(9*(v+knots[k+1][i])-knots[max(0,k-1)][i]-
          knots[min(k+2,knots.length-1)][i])/16):knots[k]);
      }
      braid(node,c,path,.49);
    }
    for(let j=-4;j<=4;j++){
      const x=j*.023,z=.154-j*j*.0023;
      lock(head,j%2?0x32364f:0x25273f,[[x*.55,.247,.101,.014],[x+.017,.182,z-.006,.035],
        [x,.116,z,.026],[x-.016,.062,z-.009,.022],[x-.031,.016+.021*cos(j*4),z-.037,.0003]]);
    }
    for(const side of [-1,1]){
      const tuft=joint(head,side*.089,.184,-.06);locks.push(tuft);
      lock(tuft,0x2a283f,[[-side*.02,.045,.026,.043],[0,.002,-.01,.033],
        [side*.006,-.056,-.019,.023],[side*.01,-.103,-.012,.015],
        [side*.003,-.147,-.027,.001]]);
      lock(tuft,0x353651,[[side*.012,.024,.011,.025],[side*.018,-.056,.005,.017],
        [side*.028,-.091,.012,.009],[side*.028,-.119,.027,.0001]]);
      lock(head,0x35374f,[[side*.024,.267,.086,.027],[side*.084,.232,.076,.042],
        [side*.112,.152,.045,.03],[side*.113,.081,.03,.016],[side*.139,.056,.029,.001]]);
      for(let j=0;j<3;j++){
        const x=side*(.016+j*.024);
        lock(head,j===1?0x353650:0x292d48,[[x*.56,.31,.146,.018],[x,.324-j*.008,.095,.018],
          [x,.312-j*.007,.041,.015],[x*.74,.28,.01,.001]]);
      }
    }
    // The fringe has an asymmetric part above the right brow.
    for(const [x,z,end,y,w] of [[-.07,-.073,-.095,.139,.025],[-.056,-.113,-.076,.161,.032],
      [-.028,-.129,-.053,.151,.032],[.008,-.14,-.026,.135,.033],[.037,-.128,.018,.163,.027],
      [.059,-.11,.078,.16,.034],[.076,-.091,.097,.13,.023]]){
      const d=x>.05?-1:1;
      lock(head,x<0?0x30334d:0x282a44,[[.021+x*.49,.268,-.043,.012],
        [x+d*.015,.243,z*.79,w],[x,.207,z,w*.88],[end+d*.019,y+.021,z*1.03,.016],[end,y,z*.98,.0002]]);
    }

    dyeKind=3;
    for(const s of [-1,1]){
      form(head,gold,s*.113,.066,-.01,.008,.008,.009);
      braid(head,jade,[[s*.113,.064,-.01,.001],[s*.115,.046,-.009,.009],[s*.114,.032,-.011,.001]]);
    }
    for(let j=-1;j<=1;j++){
      const u=.035*j;
      braid(head,j?gold:0x52d9bd,[[u,.247,.182,.001],[u,.232,.183,.011],[u,.216,.182,.001]]);
    }
    for(let j=0;j<2;j++){
      const w=j?.155:.096,h=j?.08:.144;
      braid(plume,j?0xed672c:0x24aca6,[[0,0,0,.009],[w*.45,h*.48,.012,.032],
        [w*.82,h*.77,.02,.022],[w,h,.028,.001]],.32);
      braid(plume,0xffdd77,[[0,0,.008,.005],[w*.59,h*.59,.028,.004],[w,h,.031,.001]]);
    }
    for(const [w,h] of [[.096,.144],[.155,.08]]){
      for(let j=2;j<=8;j++){
        const k=j/10,x=k*w,y=k*h,z=.012+k*.019;
        braid(plume,0xffda83,[[x,y,z,.0023],[x-.011,y+.018,z-.002,.0003]]);
      }
    }
    form(plume,gold,0,0,.017,.023,.023,.018);
  }
  dyeKind=3;
  if(role){
    for(let i=-3;i<=3;i++)form(head,hair,i*.023,.131,.097,.036,.108,.054,-.22+i*.09);
    form(head,hair,-.089,.145,-.077,.045,.104,.043,.22);
    form(head,hair,.089,.154,-.073,.032,.079,.052,.21);
  }
  if(role)for(const s of [-1,1])form(head,0xffd360,s*.105,.079,.0,.012,.024,.015);
  sew(body,0x163658,0,0,[[-.116,.234,.156],[-.087,.231,.153],[.107,.18,.125]],.88,16);
  sew(body,0xf5ad42,0,0,[[-.113,.235,.157],[-.09,.233,.156]],.88,16);
  sew(body,leather,0,0,[[.055,.206,.147],[.128,.2,.14]],.84,16);
  sew(body,0xffcb62,0,0,[[.112,.205,.144],[.128,.205,.146]],.84,16);
  form(body,0x964d2b,.18,.074,.104,.085,.104,.054);
  form(body,0xffbf59,.18,.097,.151,.024,.029,.015);
  sew(body,trim,0,0,[[.35,.212,.153],[.431,role?.252:.219,.166],[.512,role?.264:.231,.14],[.575,.149,.131]],.86,16);
  sew(body,0xffb24c,0,0,[[.342,.213,.154],[.363,.223,.158]],.86,16);
  form(body,0xfec359,0,.437,.166,.051,.058,.014);
  form(body,0x1d6767,0,.437,.173,.031,.037,.016);
  if(!role){
    // Pleats radiate out from the clasp. The gold border and kite motif
    // share the curved cut of the fabric instead of a flat decal.
    const wrap=(side,u,t,k=0)=>{
      const angle=u*1.29,r=.003*sin(PI*t)+.004*cos(18*u)*sin(PI*t);
      return [side*(.239+.006*t+r)*sin(angle),.312+.093*u*u+(.192-.091*u*u)*t-.018*sin(PI*u),
        -(.171+.01*sin(PI*t)+r)*cos(angle)-.003-k];
    };
    for(const side of [-1,1]){
      patch(body,24,10,23,(u,t)=>[...wrap(side,u,t),blend(0xad2822,0xee4a27,.3+.58*t+.119*cos(u*20+t*4))]);
      for(const [h,w] of [[.014,.059],[.099,.016]])patch(body,24,1,23,(u,t)=>[...wrap(side,u,h+w*t,.0018),gold]);
      for(let j=0;j<4;j++){
        const a=.027+j*.216;
        patch(body,6,1,23,(u,t)=>[...wrap(side,a+.187*u,.17+.133*abs(2*u-1)+t*.027,.0023),ivory]);
        patch(body,4,1,23,(u,t)=>[...wrap(side,a+.074+.04*u,.298+.055*(2*t-1)*(1-abs(2*u-1)),.0024),gold]);
      }
      braid(body,0xba3428,[[side*.183,.538,-.09,.023],[side*.125,.538,-.142,.039],
        [side*.063,.482,-.181,.033],[0,.466,-.179,.012]]);
      braid(body,0xf86833,[[side*.16,.542,-.098,.003],[side*.118,.554,-.153,.011],
        [side*.061,.499,-.192,.009],[0,.479,-.194,.001]]);
      braid(body,leather,[[side*.171,.391,-.116,.019],[side*.138,.256,-.116,.023],[side*.069,.121,-.142,.017]]);
    }
    sew(body,0xd84025,0,-.006,[[.513,.144,.128],[.537,.161,.142],[.557,.148,.133,0,.76],
      [.576,.151,.131],[.593,.135,.117],[.61,.103,.104,0,.73],[.594,.056,.07]],.9,20);
    form(body,gold,0,.469,-.203,.046,.048,.012);
    form(body,0x167878,0,.469,-.213,.032,.034,.012);
    form(body,0xb6ffdc,.008,.48,-.225,.009,.012,.003);
    for(const side of [-1,1]){
      // Arched filigree around the scarf brooch and a twin stitch seam.
      braid(body,0xffd376,[[0,.51,-.216,.004],[.036*side,.469,-.22,.003],[0,.427,-.216,.004]]);
      braid(body,ivory,[[0,.49,-.225,.003],[.016*side,.47,-.226,.002],[0,.448,-.224,.003]]);
      for(let j=0;j<17;j++){
        const u=.03+j*.053;
        braid(body,0xffb657,[[...wrap(side,u,.379,.003),.0017],[...wrap(side,u+.03,.379,.003),.0017]]);
      }
    }
    form(body,gold,0,.086,-.148,.046,.041,.012);
    form(body,0x683427,0,.086,-.158,.028,.026,.009);
    for(let j=-1;j<=1;j++)for(const side of [-1,1]){
      const x=j*.073,z=side*(.16-.006*j*j);
      braid(body,0x65b5aa,[[x-.031,-.024,z-.004*x*side,.003],[x,-.068,z,.009],[x+.031,-.024,z-.004*x*side,.003]]);
    }
  }
  const satchel=joint(body,.026,.155,.156),needle=joint(satchel,0,.142,.141);
  const ribbons=[],charm=joint(satchel,.125,.125,.12);
  if(!role){
    const jointAt=joint(body,-.127,.553,.143);
    form(jointAt,0xba3423,0,0,0,.061,.048,.051);
    // A chain of constant-length frames carries the trailing scarf.
    // Rail spacing puts the gold stitching directly into the woven edge.
    for(let j=0;j<2;j++){
      const count=j?11:16;
      const rail=[-1,-.88,-.787,-.39,0,.39,.787,.88,1];
      patch(jointAt,8,count,23,(u,t)=>{
        const v=rail[u*8],k=Math.round(t*count);
        const c=abs(v)===.88||k===count-2?0xffcf65:j?0xbc3122:0xfa4826;
        return [v,t,0,tint(c,1-.15*abs(v))];
      });
      ribbons.push({part:parts.at(-1),rail,count});
    }
    // Stitch a roll-top satchel, a folded chart and a brass compass to the spine.
    sew(satchel,0x492e25,0,0,[[-.046,.081,.034],[0,.139,.074],[.21,.144,.071],[.251,.11,.035]],.54);
    sew(satchel,0xa1502c,0,.014,[[-.028,.126,.071],[.034,.144,.074],[.167,.139,.068],
      [.19,.124,.06],[.205,.102,.04]],.55);
    sew(satchel,0x367670,0,.03,[[.103,.128,.062],[.131,.143,.075],[.221,.138,.07],[.234,.08,.042]],.55);
    sew(satchel,0xf3b34c,0,.03,[[.111,.134,.068],[.12,.144,.072]],.56);
    for(const side of [-1,1]){
      const u=.091*side;
      sew(satchel,0x6e3b22,u,.103,[[-.012,.011,.006],[.112,.014,.008],[.227,.012,.007]],.47);
      form(satchel,0xffbc50,u,.081,.115,.015,.023,.007);
      sew(body,0x713323,.159*side,.017,[[.141,.014,.12],[.415,.015,.129],[.529,.016,.105]],.54);
      for(const h of [.484,.513])sew(body,gold,.163*side,.022,[[h,.016,.101],[h+.009,.017,.103]],.53);
    }
    form(satchel,gold,0,.142,.119,.049,.049,.013);
    form(satchel,0x194045,0,.142,.131,.037,.037,.007);
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      braid(satchel,ivory,[[.025*sin(a),.142+.025*cos(a),.139,.002],[.034*sin(a),.142+.034*cos(a),.139,.004]]);
    }
    for(const d of [-1,1])braid(needle,d===1?0xff6740:ivory,[[0,0,0,.011],[0,d*.032,0,.0001]]);
    // Folded document wallet, piping, stitched cross-belts and a bell.
    sew(satchel,0x633024,-.026,.104,[[-.026,.08,.017],[.058,.082,.019],[.076,.058,.017]],.45,10);
    for(const k of [-1,1]){
      braid(satchel,0xec9a43,[[-.026+k*.083,.06,.121,.005],[-.026,.02,.13,.007]]);
      for(let j=0;j<5;j++){
        const y=.131+j*.015;
        braid(satchel,ivory,[[k*.091,y,.115,.0019],[k*.091,y+.008,.115,.0018]]);
      }
      for(let j=0;j<3;j++){
        const y=.009+j*.023;
        braid(satchel,gold,[[k*.063,y,.114,.004],[k*.103,y,.114,.004]]);
      }
    }
    form(satchel,0xc93624,-.026,.013,.131,.016,.016,.006);
    braid(charm,0xc3381b,[[0,0,0,.004],[.027,-.092,.013,.004]]);
    sew(charm,gold,.027,.013,[[-.165,.039,.039],[-.155,.036,.036],[-.147,.03,.03],[-.101,.025,.025],[-.089,.003,.003]],1,10);
    form(charm,jade,.027,-.169,.013,.014,.02,.014);
    // Blanket bound above the map case with two leather loops.
    const roll=joint(satchel,-.022,.268,.04);roll.rotation.z=PI/2;
    sew(roll,0x5b9784,0,0,[[-.178,.008,.008],[-.176,.052,.054],[-.151,.055,.058],[0,.048,.05],[.15,.056,.058],[.176,.05,.05],[.178,.001,.001]],1,10);
    for(const side of [-1,1]){
      const u=.096*side;
      sew(roll,0x693520,0,0,[[u-.014,.055,.058],[u+.014,.055,.058]],1,10);
      form(roll,0xffbf68,0,u,.055,.009,.012,.005);
      sew(roll,0xeac47d,0,0,[[side*.151,.057,.059],[side*.161,.056,.058]],1,10);
    }
    sew(satchel,0xffd788,.15,.024,[[.019,.027,.027],[.298,.031,.031],[.301,.006,.006]]);
    for(const h of [.092,.164,.231])sew(satchel,leather,.15,.024,[[h,.037,.037],[h+.015,.037,.037]]);

  }
  sew(body,0xd69e61,0,0,[[.026,.005,.004,-.133],[.074,.005,.004,-.14],[.16,.005,.004,-.125],
    [.296,.005,.004,-.138],[.42,.005,.004,-.137],[.53,.005,.005,-.105]],.7,6);

  for(const side of [-1,1]){
    const x=side*.106;
    if(role){
      const eye=joint(head,0,.123,0);eyes.push(eye);
      form(eye,0xffebcb,side*.042,0,-.113,.019,.011,.005);
      form(eye,0x633628,side*.041,0,-.116,.011,.011,.004);
      form(eye,0x251a17,side*.041,0,-.119,.007,.008,.003);
      form(eye,0xffe9be,side*.038,.004,-.122,.003,.003,.001);
      form(head,hair,side*.042,.142,-.111,.022,.0047,.005);
      form(head,skin,side*.101,.099,.002,.017,.031,.019);

      form(head,hair,side*.092,.17,-.034,.021,.054,.051);
      form(head,hair,side*.064,.17,-.086,.031,.042,.02);

    }
    form(body,0x254567,side*.137,.187,-.104,.01,.068,.008,.14);
    const arm=joint(body,side*.21,.491,0),elbow=joint(arm,0,-.301,0);
    // Round both open ends at a hinge so deep bends never expose the lining.
    sew(arm,coat,0,0,[[-.36,0,0],[-.347,.043,.044],[-.327,.056,.057],[-.28,.067,.069],[-.26,.065,.063,0,.76],
      [-.225,.07,.071],[-.144,.073,.074],[-.04,.084,.092],[.024,.073,.08],[.055,.045,.058],[.062,.002,.003]]);
    sew(elbow,coat,0,0,[[-.218,.05,.059],[-.19,.056,.061],[-.162,.054,.061,0,.75],
      [-.135,.061,.064],[-.043,.066,.074],[.008,.066,.068],[.04,.047,.05],[.057,0,0]]);
    sew(elbow,0x843f23,0,0,[[-.242,.048,.05],[-.206,.054,.062],[-.197,.058,.063]]);
    if(role)form(elbow,skin,0,-.285,0,.036,.084,.048);
    form(elbow,skin,-side*.027,-.28,-.04,.016,.036,.018);
    const hip=joint(rig,x,-.021,0),knee=joint(hip,0,-.418,0),foot=joint(knee,0,-.406,0);
    sew(hip,denim,0,0,[[-.495,0,0],[-.483,.043,.045],[-.46,.067,.069],[-.408,.077,.081],[-.36,.081,.088,0,.81],
      [-.327,.079,.086],[-.21,.089,.095],[-.087,.099,.115],[.006,.095,.112],[.047,.049,.065]],.88);
    sew(knee,denim,0,0,[[-.352,.059,.063],[-.314,.073,.071],[-.294,.062,.063,0,.71],
      [-.264,.071,.075],[-.218,.07,.072],[-.117,.08,.085,.005],[-.04,.07,.074],
      [-.019,.076,.082,0,.86],[.028,.074,.08],[.06,.058,.066],[.075,.037,.04],[.079,0,0]],.9);
    sew(knee,leather,0,0,[[-.421,.069,.083],[-.359,.063,.075],[-.31,.068,.072],[-.302,.063,.066,0,.62]]);
    sew(foot,leather,0,-.044,[[-.065,.077,.139],[-.044,.077,.141],[-.005,.073,.133],
      [.019,.069,.116,.009],[.04,.064,.081,.039],[.064,.055,.065,.046]],.74);
    sew(foot,sole,0,-.047,[[-.094,.002,.003],[-.091,.072,.139],[-.082,.08,.147],[-.057,.08,.147],
      [-.052,.077,.144,0,1.5]],.68);
    for(let i=0;i<3;i++)form(foot,0x926639,0,.021+i*.009,-.113+i*.017,.049,.005,.006);
    if(!role){
      for(let j=0;j<3;j++){
        const y=-.342+j*.031;
        for(const k of [-1,1])braid(knee,0xf1bb70,[[k*.041,y,.065,.005],[-k*.039,y+.029,.071,.004]]);
      }
      // Split gloves, brass cuff clasps and layered gaiters.
      sew(arm,0x164261,0,0,[[-.195,.079,.082],[-.13,.082,.087],[-.091,.087,.094]],1,10);
      for(const h of [-.192,-.165])sew(arm,gold,0,0,[[h,.084,.089],[h+.009,.084,.089]],1,10);
      sew(elbow,leather,0,0,[[-.235,.053,.056],[-.174,.061,.066],[-.094,.067,.075]],1,10);
      for(const h of [-.198,-.132])sew(elbow,0xd8893f,0,0,[[h,.067,.074],[h+.013,.067,.074]],1,10);
      form(elbow,0x492c29,0,-.274,0,.042,.061,.053);
      dyeKind=20;
      for(let f=0;f<4;f++){
        const z=-.033+.022*f,h=-.324+.003*f;
        braid(elbow,skin,[[.022*side,h+.014,z,.012],[.013*side,h-.012,z,.013],
          [-.008*side,h-.018,z,.012],[-.027*side,h+.003,z,.009]],.93);
      }
      dyeKind=3;
      // A stitched edge and a brass button close the leather bracer.
      for(const d of [-1,1]){
        braid(elbow,0xeeae58,[[side*.063,-.136,d*.027,.004],[side*.059,-.168,-d*.028,.004]]);
      }
      form(elbow,gold,side*.056,-.212,0,.009,.011,.011);
      sew(knee,0x703d29,0,0,[[-.359,.071,.081],[-.292,.073,.079],[-.146,.086,.092],[-.104,.084,.089]],.92,10);
      sew(knee,0x98562d,0,0,[[-.139,.092,.098],[-.088,.087,.096]],1,10);
      for(const h of [-.139,-.31])sew(knee,0xe59d4e,0,0,[[h,.089,.096],[h+.014,.089,.096]],1,10);
      for(const d of [-1,1])braid(knee,0xbe7546,[[d*.041,-.144,.084,.01],[0,-.205,.09,.012],[-d*.044,-.274,.073,.01]]);
    }
    hip.rotation.order="YXZ";
    limbs.push({side,arm,elbow,hip,knee,foot});
  }
  const g=new THREE.BufferGeometry(),size=paint.length/4*3;
  const pos=new THREE.BufferAttribute(new Float32Array(size),3),norm=new THREE.BufferAttribute(new Float32Array(size),3);
  g.setAttribute('position',pos);g.setAttribute('normal',norm);
  g.setAttribute('paint',new THREE.Float32BufferAttribute(paint,4));g.setIndex(indices);
  const mesh=object(scene,g);mesh.frustumCulled=false;
  // Contact occlusion is much finer than the island shadow texels. One
  // translucent patch follows both ankle joints, fitted to the ground slope.
  const left={value:new THREE.Vector3()},right={value:new THREE.Vector3()};
  const slope={value:new THREE.Vector2()};
  const contact=object(scene,new THREE.PlaneGeometry(1.48,1.84),material('shade',{
    transparent:true,depthWrite:false,forceSinglePass:true,uniforms:{left,right,slope}
  }));
  contact.frustumCulled=false;
  function ground(s){
    contact.visible=!s.swimming&&!s.air&&!s.vault&&s.y>-.02;
    if(!contact.visible)return;
    if(contact.position.x!==s.x||contact.position.z!==s.z||contact.rotation.y!==-s.face){
      const dx=.28*Math.cos(s.face),dz=.28*Math.sin(s.face);
      const grade=(x,z)=>clamp((floor(s.x+x,s.z+z)-floor(s.x-x,s.z-z))/.56,-.45,.45);
      slope.value.set(grade(dx,dz),grade(-dz,dx));
    }
    contact.position.copy(mesh.position);contact.rotation.y=-s.face;
    for(let i=0;i<2;i++){
      const m=limbs[i].foot.matrixWorld.elements;
      (i?right:left).value.set(m[12],m[14]-.047,1-sstepGL(.103,.27,m[13]));
    }
  }
  // All panels share the actor draw. Positions and normals are streamed
  // together without allocating vectors for each vertex in the hot loop.
  const xyz=pos.array,normal=norm.array;
  const palettePose=posePalette(mesh,parts,ribbons);
  function pack(){
    rig.updateMatrixWorld(true);
    if(palettePose){palettePose();return}
    for(const {node,p,n,offset} of parts){
      const m=node.matrixWorld.elements;
      for(let i=0,k=offset;i<p.length;i+=3,k+=3){
        const x=p[i],y=p[i+1],z=p[i+2],u=n[i],v=n[i+1],w=n[i+2];
        xyz[k]=m[0]*x+m[4]*y+m[8]*z+m[12];
        xyz[k+1]=m[1]*x+m[5]*y+m[9]*z+m[13];
        xyz[k+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
        normal[k]=m[0]*u+m[4]*v+m[8]*w;
        normal[k+1]=m[1]*u+m[5]*v+m[9]*w;
        normal[k+2]=m[2]*u+m[6]*v+m[10]*w;
      }
    }
    pos.needsUpdate=norm.needsUpdate=true;
  }
  // One contact interval per leg per 2π. Its length is tied to the same
  // metres-to-phase conversion used by movement and footstep sounds.
  function stride(cycle,run){
    const a=mix(1.08,.728,run),rate=mix(2.88,1.97,run);
    const c=Math.atan2(sin(cycle),cos(cycle)),z=c/rate;
    if(abs(c)<=a)return [z,0,0];
    const u=((c<a?c+TAU:c)-a)/(TAU-2*a),lift=sin(PI*u);
    // Toe trails behind during recovery, heel leads on the forward swing.
    const sweep=mix(a/rate,-a/rate,u)+(.124+.117*run)*sin(2*PI*u);
    const flex=lift*(mix(-.61,-1.28,run)+(.76+.58*run)*sstepGL(.32,.84,u));
    return [sweep,lift*(.156+.273*run)*(.94+.42*cos(PI*u)),flex];
  }
  function stepLeg(limb,s,cycle,run,weight,brace,wet,grade,pivot){
    const {side,hip,knee,foot}=limb;
    let [z,lift,pitch]=stride(cycle,run);
    if(s.fishing)z=0;
    z=z*weight-(s.sit||0)*(.54+.06*side);lift*=weight;pitch*=weight;
    // Keep the leading boot forward through braking, unweight the inside foot.
    z+=clamp(sin(cycle)*2,-1,1)*brace*.24;
    if(s.fishing)z+=side*(.076+.18*s.strain);
    const swing=sstepGL(0,.125,lift);
    lift+=swing*(.154*wet+.19*max(0,grade))+.083*max(0,side*pivot);
    pitch+=swing*(.31*wet+.26*grade);
    const dx=cos(s.face)*side*.106-sin(s.face)*z,dz=sin(s.face)*side*.106+cos(s.face)*z;
    const base=floor(s.x+dx,s.z+dz);
    // During recovery only, clear a low lip before the toe reaches it.
    // A cliff or full climbing wall must not pull the ankle off the ground.
    const lip=floor(s.x+dx+.11*sin(s.face),s.z+dz-.11*cos(s.face))-base;
    if(lift>0&&lip>.045&&lip<.26)lift+=min(.136,lip)*sstepGL(0,.09,lift);
    const slope=clamp(lip/.11,-.31,.31);
    pitch+=slope*(1-sstepGL(0,.16,lift));
    const rise=clamp(base-s.y,-.115,.142);
    // Preserve the joint centres. Solve the two links back from the sole.
    const target=rig.position.y-.021-.094-rise-lift;
    const reach=clamp(hypot(z,target),.15,.8239);
    const bend=Math.acos(clamp((reach*reach-.418**2-.406**2)/(2*.418*.406),-1,1));
    const angle=Math.atan2(-z,target)+Math.atan2(.406*sin(bend),.418+.406*cos(bend));
    hip.position.y=-.021+clamp(rise*.19,-.027,.027);
    hip.rotation.set(angle,0,0);knee.rotation.set(-bend,0,0);
    foot.rotation.set(bend-angle+pitch,-.074*side-.36*pivot,0);
  }
  // Solve both elbows in the chest frame, shared with the kite's grips.
  const down=new V(0,-1,0),target=new V(),upper=new V(),pole=new V();
  function hold({arm,elbow,side},reach=null,release=0){
    if(reach===null)target.set(.393*side,.967,-.16).sub(arm.position);
    else target.set(side*(.066+.06*reach),-.28+.65*reach,-.389+.029*reach+.117*release);
    if(reach===null)pole.set(side,.02,.54);
    else pole.set(side*.68,-1,.42);
    solveArm(arm,elbow);
  }
  function solveArm(arm,elbow){
    const d=target.length(),along=(d*d+.301**2-.282**2)/(2*d);
    target.normalize();
    pole.addScaledVector(target,-target.dot(pole)).normalize();
    upper.copy(target).multiplyScalar(along).addScaledVector(pole,Math.sqrt(max(0,.301**2-along**2)));
    arm.quaternion.setFromUnitVectors(down,upper.normalize());
    target.multiplyScalar(d).addScaledVector(upper,-.301).normalize();
    elbow.quaternion.copy(arm.quaternion).invert();
    target.applyQuaternion(elbow.quaternion);
    elbow.quaternion.setFromUnitVectors(down,target);
  }
  // Plant the centre of each glove in world space, then solve both arm
  // links in the animated chest frame. The same lengths are used in flight.
  const preArm=new THREE.Quaternion(),preElbow=new THREE.Quaternion();
  function plant({side,arm,elbow},s,v,strength){
    const low=v.a.low;
    preArm.copy(arm.quaternion);preElbow.copy(elbow.quaternion);
    target.set(side*(low?.226:.26),v.top+.036-s.y,(v.lip-s.z)*v.dir-(low?0:.046));
    body.worldToLocal(target).sub(arm.position);
    pole.set(side*.84,-.65,1.07);
    solveArm(arm,elbow);
    arm.quaternion.slerp(preArm,1-strength);
    elbow.quaternion.slerp(preElbow,1-strength);
  }
  function carryTray(s,follow){
    body.rotation.x-=(neighbour===2||s.serving?follow:1)*s.carry*(.115+.117*sstepGL(1,.846,s.trayY));
    for(const {side,arm,elbow} of limbs){
      preArm.copy(arm.quaternion);preElbow.copy(elbow.quaternion);
      target.set(side*s.trayW,s.trayY+.065,-min(s.trayZ,.495));
      body.worldToLocal(target).sub(arm.position);
      pole.set(side,-1,.67);
      solveArm(arm,elbow);
      arm.quaternion.slerp(preArm,1-s.carry);
      elbow.quaternion.slerp(preElbow,1-s.carry);
    }
  }
  function crossPose(s){
    const v=s.vault,t=v.u,low=v.a.low;
    const curve=(a,b)=>sstepGL(a,b,t);
    const brace=curve(.04,.231)*(1-curve(low?.418:.55,low?.61:.735));
    const shift=curve(0,.14)*(1-curve(.54,.97));
    const tuck=curve(.24,.49)*(1-curve(.63,.97));
    rig.position.set(0,.936-(low?.323:.241)*shift,0);
    rig.rotation.set(0,0,0);
    body.rotation.set(-(low?.83:.491)*shift-.164*tuck,0,(low?.18:.07)*tuck);
    body.position.set(0,0,0);
    head.rotation.set(.32*shift+.2*tuck,0,0);
    for(const limb of limbs){
      const {arm,elbow,hip,knee,foot,side}=limb;
      const lead=side===1,lag=lead?0:.086;
      const lift=curve(.12+lag,.44+lag)*(1-curve(.7+lag,.94+lag));
      // Clear the obstacle with the knee turned out. Pull the trailing
      // boot over last and set the sole level before extending the leg.
      const fold=low?curve(.19+lag,.435+lag):curve(.43+lag,.63+lag);
      const clear=fold*(1-curve(.68+lag,.94+lag));
      const floorY=low?max(v.ground,v.top+.044*clear-(1-clear)*.83):
        mix(v.ground,v.top+.041*clear,fold);
      const z=(lead?-.072:.069)*lift;
      const drop=clamp(rig.position.y-.115+s.y-floorY,.19,.821-.28*lift);
      const bend=Math.acos(clamp((drop*drop+z*z-.418**2-.406**2)/(2*.418*.406),-1,1));
      const angle=Math.atan2(-z,drop)+Math.atan2(.406*sin(bend),.418+.406*cos(bend));
      hip.position.y=-.021;
      hip.rotation.set(angle,-side*lift*1.08,0,'YXZ');
      knee.rotation.set(-bend,0,0);
      foot.rotation.set(bend-angle,0,0);
      arm.rotation.set(.16+.54*tuck+(lead?.27:-.26)*(1-shift),0,side*(.19+.48*tuck));
      elbow.rotation.set(.68+.24*shift,0,0);
      if(brace>.001)plant(limb,s,v,brace);
    }
  }
  let run=0,releaseArms=0;
  // Match the grass front in world space. Rotate wind into the rig frame.
  function sweep(x,z,t){
    const c=x*.13+z*.29,b=sin(c+.36*t),a=x*.397-z*.154-1.74*t+1.18*b;
    return (.086+.095*sin(a)+.429*sstepGL(-.09,.99,sin(a))*(.71+.29*sin(.61*c-.29*t+.27*a))+.061*sin(a*2.36+.71*b-.43*t)+.033*b)*(1+.53*uniforms.weather.value.x);
  }
  const next=new THREE.Group();
  function relax(node,x,z,f){
    next.rotation.set(x,0,z);
    node.quaternion.slerp(next.quaternion,f);
  }
  // Rotate a curled silhouette around the shoulder, not the standing feet.
  // Contact is measured in the local rig, before the actor's world transform.
  function tumble(u){
    const curl=sstepGL(0,.24,u)*(1-sstepGL(.68,1,u));
    const a=sstepGL(.075,.93,u);
    rig.rotation.x-=TAU*a;
    rig.rotation.z+=.38*curl;
    body.rotation.set(mix(body.rotation.x,-1.08,curl),.36*curl,.21*curl);
    head.rotation.set(mix(head.rotation.x,-.88,curl),.32*curl,.17*curl);
    for(const {side,hip,knee,foot,arm,elbow} of limbs){
      hip.rotation.set(mix(hip.rotation.x,2.11+.15*side,curl),0,side*.13*curl);
      knee.rotation.set(mix(knee.rotation.x,-2.29,curl),0,0);
      foot.rotation.set(mix(foot.rotation.x,-.38,curl),0,0);
      arm.rotation.set(mix(arm.rotation.x,1.33+.26*side-.58*cos(a*TAU),curl),0,side*.46*curl);
      elbow.rotation.set(mix(elbow.rotation.x,1.36,curl),0,-side*.48*curl);
    }
    rig.position.y=0;rig.updateMatrixWorld(true);
    let y=max(.216,.345-head.matrixWorld.elements[13],.243-satchel.matrixWorld.elements[13]);
    for(const l of limbs){
      y=max(y,.104-l.foot.matrixWorld.elements[13],.098-l.knee.matrixWorld.elements[13],
        .086-l.elbow.matrixWorld.elements[13],.08-target.set(0,-.28,0).applyMatrix4(l.elbow.matrixWorld).y);
    }
    rig.position.y=y;
  }
  function pose(s,dt){
    const t=s.time,phase=s.phase,pace=s.running?1.37:1,m=s.motion;
    const swing=Math.sin(phase)*m,air=s.air?1:0,swim=s.swimming;
    const climb=s.climb||s.braced;
    const tilt=climb?Math.atan(1/max(1.19,s.grade||4)):0;
    const a=climb||s.glide;
    const follow=1-Math.exp(-dt*15);
    function rot(node,x=0,y=0,z=0){
      node.rotation.x+=(x-node.rotation.x)*follow;
      node.rotation.y+=(y-node.rotation.y)*follow;
      node.rotation.z+=(z-node.rotation.z)*follow;
    }
    const blink=s.sleeping?0:abs(((t+role*1.1)%4.67)-2.6);
    for(const eye of eyes)eye.scale.y=.11+.89*sstepGL(.015,.089,blink);
    releaseArms=(s.glide||climb)?.29:max(0,releaseArms-dt);
    const grounded=!swim&&!air&&!climb;
    const motion=!role&&s.gesture&&handMotion(s,dt);
    const pick=motion?.dip||(grounded&&!s.fishing&&!role&&s.pickUntil>t?
      sin(PI*clamp((s.pickUntil-t)/.64,0,1))**2*(1-.67*m):0);
    const cast=s.fishing?s.rodLift:0,loadLine=s.fishing?s.strain:0;
    const offer=motion?.offer||0,admire=motion?.admire||0;
    const stow=pick&&!motion?sstepGL(.33,.16,s.pickUntil-t)*sstepGL(0,.13,s.pickUntil-t)*(1-m):0;
    const recoil=air&&!swim&&!a?1-min(1,abs(s.vy)/6.8):0;
    const walk=(!role||neighbour)&&grounded;
    run+=(Number(!!s.running)-run)*(1-exp(-dt*12));
    const brake=walk?(s.braking||0):0,step=m*cos(phase*2),turn=s.bank;
    const pivot=walk&&!role?s.pivot||0:0;
    const hiking=walk&&!role&&s.gait!=null&&!s.tumble&&!motion&&!pick&&!s.fishing;
    const start=walk&&!role?m*(1-m)*(1-sstepGL(.02,.23,brake)):0;
    const age=t-s.landingAt;
    const load=hiking&&age>=0?min(1,s.land*(.38+1.29*sstepGL(0,.078,age))):s.land;
    const wet=hiking?m*max(sstepGL(.04,-.42,s.y),world.traces.sprays.some(a=>t-a.t<.37&&hypot(a.x-s.x,a.z-s.z)<1.3)?.58:0):0;
    const grass=hiking&&bootMark.time>=0?m*(1-sstepGL(.09,.37,t-bootMark.time))*(1-wet):0;
    const brace=hiking?brake*(1-m)+.42*load:0;
    const height=climb?.102+.91*cos(tilt)+.031*cos(phase*2):swim?-.19+.043*sin(t*3):walk?
      .936-.207*load-.108*brake-.092*abs(pivot)-.09*start-m*(.044+.018*run)-step*(.019+.031*run):.936-.058*swing*swing-.125*s.land;
    const free=hiking&&!trip&&!s.vault&&!s.ring&&m<.025&&!s.edge&&!s.draft&&!s.running;
    if(!role){
      s.idle=free?(s.idle||0)+min(.15,dt):0;
      const age=s.idle%51;
      s.sit=age>25&&age<44&&s.y>.4&&uniforms.weather.value.x<.24&&
        abs(surface(s.x+.68*sin(s.face),s.z-.68*cos(s.face),s.y)-s.y)<.13?
        sstepGL(25,27,age)*sstepGL(44,42,age):0;
    }
    const idle=free?s.idle%51:0,sit=s.sit||0;
    const reach=sstepGL(7,8.6,idle)*sstepGL(11,9.6,idle)+(s.stretch||0);
    const far=sstepGL(14,15,idle)*sstepGL(20,19,idle);
    rig.position.y+=(height-.77*sit-.32*pick-.066*cast-.085*loadLine-.062*offer-rig.position.y)*(walk&&m>.2?1:follow);
    rig.position.z+=((climb?.52-.9*sin(tilt):0)-rig.position.z)*follow;
    rot(rig,swim?mix(-.69-.4*m,-1.34-.16*m+(s.tilt||0),sstepGL(0,1.4,s.depth||0)):s.glide?-.072-.21*(s.dip||0)+.12*(s.flare||0)+(s.draft?.078*sin(t*2.3):0):climb?-tilt:0,0,-turn*(s.glide?.31:.104));
    body.position.y=.004*sin(t*2);
    const ease=!swim&&!air&&!a?1-m:0;
    const work=s.work||0;
    const weight=ease*(.022*sin(.77*t+.78)+.008*sin(1.57*t));
    const balance=walk?(s.edge||0):0,grade=walk?m*(s.gradeWalk||0):0;
    const checkStrap=walk?ease*sstepGL(.72,1,cos(.54*t+.97))*(1-balance):0;
    const drive=walk?m*(.119+.186*run)+.39*grade-.13*balance+.24*(s.crest||0)-.32*brake+.46*start:0;
    body.position.x=.091*pivot+(hiking?.033*m*cos(phase):0)+weight+(s.glide?0:.018*swing);
    body.position.z=.004*ease*sin(t*1.45);
    rot(body,swim||s.glide?0:climb?-.054:air?-.08-.26*recoil:-.89*pick+.23*cast+.2*loadLine-.24*offer+.13*admire-.146*work-(role?.145*m:drive)-(hiking?.44:.31)*load+.018*sin(t*2),
      s.glide?0:climb?-.086*sin(phase):-.41*pivot-.31*cast+.22*pick*(s.pickSide||1)+swing*.17+ease*.067*sin(.76*t+.74),-weight);
    rot(head,swim?.68+.31*sstepGL(0,1.4,s.depth||0):climb?.38+tilt*.6:s.glide?.08:.05+.71*drive-.31*work-.31*pick-.19*cast-.17*loadLine-.29*admire-.21*offer-.33*stow+.043*sin(t*2.7)*ease-.41*balance-.17*checkStrap,
      .058*sin(t)+ease*.121*sin(.88*t+1.1)-(s.glance||0)-.42*pivot-turn*.31-.093*swing,weight+.078*turn);
    if(reach||far||sit){
      head.rotation.y+=.38*far*sin(idle*1.65)*follow;
      head.rotation.x+=.27*(reach+far)*follow;
      body.rotation.x+=(.19*reach-.18*sit)*follow;
    }
    needle.rotation.z=-s.face;
    rot(charm,.074+.18*swing,0,.21+.27*sin(phase+.85)*m+.36*turn+.33*s.land);
    rot(plume,.14*sin(t*3.7)+m*.38,0,.06*cos(t*4.43)-.2*m);
    rot(satchel,-.024+.054*swing,.032*sin(phase)*m,-.041*swing);
    const gust=sweep(s.x,s.z,t),wind=uniforms.weather.value.x,flow=max(m,s.glide?1:0);
    for(const [index,tress] of locks.entries()){
      rot(tress,-.03-.09*flow-.046*sin(t*4.7+index),0,.038*sin(3.7*t+index)+.061*s.bank);
    }
    for(let r=0;r<ribbons.length;r++){
      const {part,rail,count}=ribbons[r];
      let x=0,y=0,z=0;
      for(let j=0;j<=count;j++){
        const u=j/count,w=5.6*t-u*7+r*1.21;
        const drop=.89-.36*gust-.92*flow-.23*wind+.32*sin(w)+.17*s.land;
        const out=-gust*(cos(s.face)-.39*sin(s.face))+(r?.38:.68)+.16*cos(w*.72)+.27*s.bank;
        const dx=-sin(out)*cos(drop),dy=-sin(drop),dz=cos(out)*cos(drop);
        if(j){x+=.044*dx;y+=.044*dy;z+=.044*dz}
        const a=.58+.53*sin(w*.74)+.23*s.bank;
        const ca=cos(a),sa=sin(a);
        const vx=cos(out)*ca+sin(out)*sin(drop)*sa,vy=-cos(drop)*sa,vz=sin(out)*ca-cos(out)*sin(drop)*sa;
        const nx=dy*vz-dz*vy,ny=dz*vx-dx*vz,nz=dx*vy-dy*vx;
        for(let i=0;i<rail.length;i++){
          const k=3*(j*rail.length+i),v=rail[i],b=v*(r?.039:.066)*(.62+.38*sin(u*PI*.76));
          const tip=j===count?.048*abs(v):0,fold=.012*v*v;
          part.p[k]=x+vx*b+nx*fold+dx*tip;part.p[k+1]=y+vy*b+ny*fold+dy*tip;part.p[k+2]=z+vz*b+nz*fold+dz*tip;
          part.n[k]=nx-.36*v*vx;part.n[k+1]=ny-.36*v*vy;part.n[k+2]=nz-.36*v*vz;
        }
      }
    }
    for(const limb of limbs){
      const {side,arm,elbow,hip,knee,foot}=limb;
      const f=side*swing,cycle=phase+(side<0?Math.PI:0);
      let leg=f*.54*pace,bend=.06+.18*m+Math.max(0,-Math.cos(cycle))*m*(s.running?1.1:.62);
      let shoulder=-f*.59*pace-.14+.024*side*Math.sin(t*1.5),curl=.31+.82*m*(pace-.5),spread=.112+.011*Math.sin(t*2.),hand=0;
      if(swim){
        leg=.32*Math.sin(cycle*1.5+t*1.65);bend=.28+.19*Math.cos(cycle*1.5+t*1.65);
        const stroke=t*1.9+phase*.255;
        shoulder=.68+.76*m+.39*Math.cos(stroke);spread=1.07+.46*Math.sin(stroke);
        curl=.36+.31*Math.cos(stroke);hand=-.27;
        if(s.depth){
          const f=sstepGL(0,1.4,s.depth),beat=2.1*t+phase*.34;
          leg=mix(leg,side*(.13+.15*m)*sin(beat*2),f);
          bend=mix(bend,.16+.14*side*cos(beat*2),f);
          shoulder=mix(shoulder,2.14+.74*cos(beat),f);
          spread=mix(spread,.72+.58*sin(beat),f);
        }
      }else if(s.glide){
        leg=-.305+side*.154+.085*sin(t*2+side);bend=.57+.133*side+.102*cos(2*t);
        hold(limb);
      }else if(climb){
        const u=.5+.5*sin(cycle);
        // Reach quickly, then pull down at the rate the body rises.
        const beat=(1.48*phase/TAU+(side<0?.5:0)+.71)%1;
        const reach=beat<.56?1-beat/.56:sstepGL(.56,1,beat);
        // Knee comes up as the opposite hand reaches. The planted toe
        // stays close to the rock as the shin changes angle.
        bend=.51+1.32*u;
        leg=.42+.5*bend;
        hold(limb,reach,beat<.56?0:sin(PI*(beat-.56)/.44));
      }else if(air){
        const rise=sstepGL(-4,4,s.vy);
        const lead=side===(s.lead||1),land=sstepGL(-2,-6,s.vy);
        leg=lead?.14+.56*rise+.44*recoil:-.49+.64*land;
        bend=.24+.51*rise+(lead?.92:1.22)*recoil;
        spread=.34+.82*land+.26*recoil;
        shoulder=.12-side*(s.lead||1)*(.99*rise+.51*recoil);curl=.32+(lead?.31:.86)*rise+.22*recoil;
      }else if(walk){
        const pump=side*sin(phase+.34);
        shoulder=-.16+m*(.13+run*.11+pump*(.54+run*.138));
        curl=.33+m*(.48+.55*run-.14*pump);spread=.137+.025*run;hand=-m*(.09+.19*run);
      }
      if(grounded){
        spread+=balance*(.82+.16*sin(t*3+side))+.37*brake+.28*abs(pivot);
        shoulder+=.49*brake-side*.59*pivot-.4*start;
        if(side<0){shoulder+=checkStrap*.37;curl+=checkStrap*1.49;hand-=checkStrap*.63}
        if(pick){
          const near=side===s.pickSide;
          shoulder=mix(shoulder,near?1.25:-.62,pick);
          spread=mix(spread,near?.12:.63,pick);
          curl=mix(curl,near?.085:.51,pick);
          if(near){curl+=1.27*stow;shoulder+=.29*stow}
        }
        if(hiking){
          spread+=.41*wet+.19*grass+.34*max(0,-grade);
          curl+=.36*grade-.29*grass;
          shoulder-=.37*load+.24*wet;
        }
        const crouch=load*.83;
        bend+=crouch;leg+=.22*crouch;spread+=.47*crouch;
        if(side===1){
          const reach=sin(PI*s.ring);
          shoulder+=reach*1.913;curl+=reach*.54;
        }
      }
      if(role&&side===1&&s.wave>0){
        shoulder+=.22*s.wave;curl-=.12*s.wave;
        spread+=s.wave*(1.29+.07*sin(8*t));hand=s.wave*(1.41+.39*sin(10*t));
      }
      shoulder+=side*.118*ease;
      curl+=.095*ease*(1.+side);
      spread+=.037*ease;
      if(work>0){
        const grain=role===1,stroke=grain?sin(14*t):sin(3*t+side*.6);
        shoulder=mix(shoulder,.455+.069*stroke,work);
        curl=mix(curl,(grain?1.079:1.022)+.096*stroke,work);
        spread=mix(spread,grain?.037-side*.114*sin(7*t):-.076,work);
        hand=mix(hand,grain?-side*.118*sin(7*t):-.133,work);
      }
      shoulder+=.52*sit+2.53*reach+(side>0?1.27*far:0);
      spread+=.38*reach+.2*sit;
      curl+=.57*sit+(side>0?1.13*far:0);
      if(s.seated){
        rig.position.y=.76;
        rot(hip,1.56,0,0);rot(knee,-1.56);rot(foot,0,0,0);
        shoulder=.34;curl=1;
      }else if(walk)stepLeg(limb,s,cycle,hiking?s.gait:run,m,brace,wet,hiking?grade:0,pivot);
      else{
        const angle=climb?leg:leg+.4*bend;
        hip.position.y=-.021;
        rot(hip,angle,climb?-side*(.09+.5*(bend-.51)):0);rot(knee,-bend);
        rot(foot,swim?-.94:s.glide?-.72:climb?bend-angle-.94:bend-angle,side*-.082);
      }
      if(!s.glide&&!climb){
        if(releaseArms){
          relax(arm,shoulder,spread*side,follow);relax(elbow,curl,hand*side,follow);
        }else{
          rot(arm,shoulder,0,spread*side);rot(elbow,curl,0,hand*side);
        }
      }
    }
    if(motion){
      const {w,pet,build,pan,height,z,strike}=motion;
      body.rotation.x-=follow*w*(pet?.45:build?.26*strike:pan?.13:.21);
      head.rotation.x-=follow*w*.26;
      for(const {side,arm,elbow} of limbs){
        if(side<0&&(pet||build||pan))continue;
        preArm.copy(arm.quaternion);preElbow.copy(elbow.quaternion);
        target.set(pet?.055:build?.25:pan?.17:.184*side,height,-z);
        body.worldToLocal(target).sub(arm.position);
        pole.set(side,-1,.67);solveArm(arm,elbow);
        arm.quaternion.slerp(preArm,1-w);elbow.quaternion.slerp(preElbow,1-w);
      }
    }
    if(!role&&ribbons.length)ribbons[0].part.node.scale.setScalar(s.homeAction==='bath'?.001:1);
    if(!role)satchel.scale.setScalar(s.homeAction==='sleep'||s.homeAction==='bath'||s.homeAction==='book'?.001:1);
    if(s.homeAction){
      const read=s.homeAction==='book',soak=s.homeAction==='bath';
      head.rotation.x=read?-.42+.04*cos(t*2):soak?.16:-.27;
      for(const {arm,elbow,side} of limbs){
        const stir=s.homeAction==='cook'&&side>0;
        if(read||soak||stir){
          arm.rotation.set(read?.72:soak?.44:1.26+.2*sin(t*5),0,side*(soak?.65:.12));
          elbow.rotation.set(soak?1.35:read?1.11:.36,0,side*(stir?.36*cos(t*5):.15));
        }
      }
    }
    if(s.vaultPose){
      const w=s.vaultReach,push=s.vaultPose===1,hold=s.vaultPose===2;
      body.rotation.x+=w*(push?.17+.061*sin(phase)*m:.047);
      for(const {side,arm,elbow} of limbs){
        arm.rotation.x=mix(arm.rotation.x,hold?.58:push?1.08:1.25+side*.38*sin(t*5),w);
        arm.rotation.z=mix(arm.rotation.z,side*(hold?.16:.04),w);
        elbow.rotation.x=mix(elbow.rotation.x,hold?1.31:.39,w);
        elbow.rotation.z=mix(elbow.rotation.z,-side*.18,w);
      }
    }
    if(s.helm!=null)for(const {side,arm,elbow} of limbs){
      arm.rotation.set(.95+side*s.helm*.27,0,side*.12);
      elbow.rotation.set(.49+.06*sin(2*t),0,-side*.09);
    }
    if(s.vault)crossPose(s);
    if(s.carry)carryTray(s,follow);
    if(s.fishing){
      for(const {side,arm,elbow} of limbs){
        target.copy(s.gripPoint);
        if(side<0)target.add(s.reelPoint);
        body.worldToLocal(target).sub(arm.position);
        pole.set(.84*side,-.65,1.07);
        solveArm(arm,elbow);
      }
    }
    const baseY=rig.position.y,baseX=rig.rotation.x,lean=rig.rotation.z;
    if(s.tumble)tumble(1-s.tumble/rollTime);
    pack();
    if(s.tumble){
      rig.rotation.x=baseX;rig.rotation.z=lean;rig.position.y=baseY;
    }
    mesh.position.set(s.x,s.y,s.z);mesh.rotation.y=-s.face;
    ground(s);
  }
  return {mesh,pose,contact,body,head,limbs};
}
function makeWing(scene){
  const b=batch(),stars=batch();
  // Twin kite sails, bowed spar, bridle lines and two long streaming feathers.
  for(const s of [-1,1]){
    const pt=(u,t)=>[s*(u*2.78+.05),.39*(1-u*u)+.18*sin(PI*t)-.12*t,
      -.76+.96*u*u+t*(1.69-.88*u+.145*cos(PI*6*u))];
    // Embroidered night sky, stitched along the same bowed panels.
    const stitch=(u,t)=>{const p=pt(u,t);p[1]+=.021;return p};
    let last;
    for(let i=0;i<12;i++){
      const a=i/12,c=(i+1)/12;
      for(let j=1;j<4;j++){
        const p=j/5,q=(j+1)/5;
        stars.face(stitch(a,p),stitch(c,p),stitch(c,q),stitch(a,q),[0x17385b,0x165879,0x159b9b][j-1],3);
      }
      const star=stitch(a+.04,.5+.126*sin(i*1.38));star[1]+=.033;
      if(last)stars.rod(last,star,.013,gold,.013,5,4);
      const r=i%3?.03:.071;
      stars.orb(...star,r,.035,r,ivory,4,6);last=star;
      for(let j=0;j<5;j++){
        const y=j/5,f=(j+1)/5;
        b.face(pt(a,y),pt(c,y),pt(c,f),pt(a,f),j===0||j===4?gold:[0xd9472c,0xe86432,0xffe69c,0x278e87][floor(i/3)],12);
      }
      b.rod(pt(a,0),pt(c,0),.041,bronze);
      if(i%3===0)b.rod(pt(a,0),pt(a,1),.022,bronze);
    }
    for(let j=0;j<12;j++)b.rod(pt(j/12,1),pt((j+1)/12,1),.023,0x773319);
    const hand=[s*.393,-.333,-.16];
    b.rod(hand,pt(.57,0),.018,bronze);b.rod(hand,pt(.74,1),.018,bronze);
    b.rod([s*.393,-.333,-.304],[s*.393,-.333,-.016],.027,0x622f1e);
    for(const z of [-.271,-.062])b.rod([s*.393,-.333,z],[s*.393,-.333,z+.021],.034,gold);
    b.face(pt(.86,.78),pt(1,.78),[s*2.82,-.28,2.33],[s*2.68,-.37,1.9],0xed5527);
  }
  // Bind the two sail roots to a common spine.
  b.rod([0,.39,-.76],[0,.431,.145],.074,0x733923);
  b.rod([0,.431,.145],[0,.27,1.075],.074,0x733923);
  for(const z of [-.76,1.075])b.rod([-.075,z<0?.39:.27,z],[.075,z<0?.39:.27,z],.055,gold);
  const m=b.mesh(scene),threads=stars.mesh(m);
  const orientation=new THREE.Quaternion(),origin=new V(),up=new V(0,1.3,0);
  function turn(s){
    m.visible=s.glide;threads.visible=save.stars;
    if(!s.glide)return;
    // Both grip sockets retain their chest-space position at any bank.
    traveller.body.matrixWorld.decompose(origin,orientation,m.scale);
    m.quaternion.multiplyQuaternions(traveller.mesh.quaternion,orientation);
    m.position.copy(up).applyQuaternion(m.quaternion)
      .add(origin.applyQuaternion(traveller.mesh.quaternion)).add(traveller.mesh.position);
  }
  turn.mesh=m;
  return turn;
}
