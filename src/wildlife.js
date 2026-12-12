// Small wildlife. Each family shares one articulated mesh and the existing sun map.
// Model coordinates are in metres, Y up, +Z forward. The palette is also used by
// the depth pass, so moving ears, wings and feet have the same pose in both passes.
const HABITATS = {
  kittens: {x:43.45, z:37.6, yaw:-.155, lens:[.13,1.11,.91], aim:[-.025,.99,.04], fit:.92},
  rabbits: {x:38.44, z:53.16, yaw:.12, lens:[.045,.455,.962], aim:[0,.205,0], fit:.94},
  ducks:   {x:77, z:24.202, yaw:-.10, lens:[.23,.418,1.14], aim:[0,.194,.11], fit:1.02}
};

function animalView(site) {
  const c=Math.cos(site.yaw),s=Math.sin(site.yaw),ground=shoreBed(site.x,site.z);
  const world=([x,y,z])=>[site.x+x*c+z*s,ground+y,site.z+z*c-x*s];
  return {pos:world(site.lens),tgt:world(site.aim)};
}

const ANIMAL_VERTEX = `
  attribute vec4 coat;
  attribute float bone;
  uniform mat4 pose[48];
  varying vec3 vP,vLocal,vN;
  varying vec4 vCoat;
  void main(){
    mat4 m=modelMatrix*pose[int(bone+.5)];
    vec4 w=m*vec4(position,1.);
    vP=w.xyz; vLocal=position;
    vN=mat3(m)*normal;
    vCoat=coat;
    gl_Position=projectionMatrix*viewMatrix*w;
  }`;

function animalFragment() {
  return ATMO_GLSL_COMMON+PBR_SUN_SHADOW_GLSL+VEG_SHADOW_GLSL+VEG_LIGHT_GLSL+`
  varying vec3 vP,vLocal,vN;
  varying vec4 vCoat;
  void main(){
    vec3 N=normalize(vN+vec3(0.,.00001,0.));
    vec3 V=normalize(cameraPosition-vP),L=normalize(u_lightDir);
    if(dot(N,V)<0.)N=-N;
    float kind=vCoat.a, nv=max(0.,dot(V,N));
    vec3 base=vCoat.rgb;
    bool fur=kind<1.5;
    if(fur){
      // Texture is sampled in bind space so it stays on the coat during movement.
      vec2 st=vLocal.xy+vLocal.z*vec2(.59,.34);
      vec3 grain=texture2D(u_noiseTex,st*vec2(6.4,2.3)).rgb;
      vec3 fuzz=texture2D(u_noiseTex,st*vec2(14.2,5.7)).rgb;
      N=normalize(N+.19*(grain+fuzz-1.));
      base*=.59+dot(grain+fuzz,vec3(.22,.102,.088));
    }else if(kind>5.5){
      vec2 p=vec2(vLocal.x+.45*vLocal.z,vLocal.y+.19*vLocal.z);
      float warp=texture2D(u_noiseTex,p*vec2(.4,1.6)).g;
      vec3 bark=texture2D(u_noiseTex,p*vec2(.3,6.)+warp*.16).rgb;
      base*=.39+.52*bark.g+.64*warp+.23*bark.b;
      if(vLocal.y>.754){
        // Diffuse occlusion under the two seated cats and along the board seams.
        vec2 a=(vLocal.xz-vec2(-.15,.074))*vec2(5.7,5.);
        vec2 b=(vLocal.xz-vec2(.15,-.027))*vec2(6.4,5.6);
        base*=1.-.77*exp(-min(dot(a,a),dot(b,b)));
        base*=.54+.46*smoothstep(.0,.052,abs(fract(vLocal.z/.13+.5)-.5));
      }
    }
    float shadow=vegShadow(vP+L*.097+N*.044);
    float nl=max(0.,dot(N,L));
    vec3 sun=u_sunColor*u_sunIntensity*shadow;
    vec3 light=hemiIrr(N)*.32+u_mid*.3+u_bounce*.15+sun*(nl*.30);
    vec3 lit=base*light;
    if(fur){
      float edge=pow(1.-nv,3.);
      lit+=sqrt(base)*edge*(.064*u_mid+sun*(.012+.042*max(0.,dot(-V,L))));
    }
    if(kind>1.5&&kind<2.5){
      // Corneal reflections, including a broad reflection of the sky.
      vec3 R=reflect(-V,N);
      lit+=u_mid*(.035+.25*pow(1.-nv,3.))*smoothstep(-.2,.42,R.y);
      lit+=sun*pow(max(0.,dot(L,R)),96.)*.8;
    }
    if(kind>2.5&&kind<3.5)lit+=u_cloudLit*.94+sun*.26;
    if(kind>3.5&&kind<4.5)lit+=vec3(1.,.27,.12)*sun*.082*max(0.,-dot(N,L));
    gl_FragColor=vec4(applyAerial(lit,vP),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
}

// Curved patches have smooth, area-weighted normals. Silhouette hairs use the
// patch normal. Build the denser version only when the camera is actually close.
function animalGeometry(close) {
  const xyz=[],rgba=[],joints=[],idx=[],colours=new Map();
  const random=mulberry32(2219);
  let current=0;
  function vertex(p,col,kind,gain=1){
    if(!colours.has(col))colours.set(col,new THREE.Color(col));
    const v=colours.get(col);
    xyz.push(...p);rgba.push(v.r*gain,v.g*gain,v.b*gain,kind);joints.push(current);
  }
  function plane(a,b,c,d,col,kind=5) {
    const j=joints.length;
    for(const p of [a,b,c,d])vertex(p,col,kind);
    idx.push(j,j+1,j+2,j,j+2,j+3);
  }
  function ell(center,radii,col,kind=0,res=12,shape=null,down=0){
    const [x,y,z]=center,[rx,ry,rz]=radii;
    const sides=close?res:Math.max(5,Math.ceil(res*.46));
    const rings=Math.max(4,Math.ceil(sides*.69)),start=joints.length;
    function surface(a,b){
      const u=Math.sin(a)*Math.cos(b),v=Math.cos(a),w=Math.sin(a)*Math.sin(b);
      const q=shape?shape(u,v,w):[u,v,w];
      return [x+rx*q[0],y+ry*q[1],z+rz*q[2]];
    }
    for(let j=0;j<=rings;j++)for(let i=0;i<sides;i++){
      const a=j*Math.PI/rings,b=i*2*Math.PI/sides;
      const p=surface(a,b),u=Math.sin(a)*Math.cos(b),v=Math.cos(a),w=Math.sin(a)*Math.sin(b);
      const color=typeof col==='function'?col(u,v,w):col;
      vertex(p,color,kind,kind<1.5?.88+.12*v:1);
      const k=start+j*sides+i,h=start+j*sides+(i+1)%sides;
      if(j){
        if(j>1)idx.push(k-sides,h-sides,k);
        if(j<rings)idx.push(k,h-sides,h);
      }
    }
    if(close)for(let i=0;i<down;i++){
      const a=Math.acos(random()*2-1),b=random()*Math.PI*2;
      const u=Math.sin(a)*Math.cos(b),v=Math.cos(a),w=Math.sin(a)*Math.sin(b);
      const p=surface(a,b),q=surface(a,b+.032),r=.002+random()*.003;
      const c=typeof col==='function'?col(u,v,w):col,j=joints.length;
      vertex(p,c,kind,.87);vertex(q,c,kind,.95);
      vertex([p[0]+r*u,p[1]+r*(v-.53),p[2]+r*(w-.44)],c,kind,1.04);
      idx.push(j,j+1,j+2);
    }
  }
  // Tapered swept curves for tails, feet, whiskers, feather edges and ropes.
  function tube(points,radii,col,kind=0,count=7){
    const n=close?count:Math.max(3,Math.floor(count*.55));
    const V=THREE.Vector3,base=joints.length;
    let side=new V(0,1,0);
    for(let j=0;j<points.length;j++){
      const p=new V(...points[j]);
      const dir=new V(...points[Math.min(points.length-1,j+1)]).sub(new V(...points[Math.max(0,j-1)])).normalize();
      if(Math.abs(dir.dot(side))>.96)side.set(1,0,0);
      const across=new V().crossVectors(dir,side).normalize();
      side.crossVectors(across,dir).normalize();
      for(let i=0;i<n;i++){
        const a=i*2*Math.PI/n,r=radii[j];
        const v=p.clone().addScaledVector(side,r*Math.cos(a)).addScaledVector(across,r*Math.sin(a));
        vertex(v.toArray(),typeof col==='function'?col(j):col,kind);
        if(j){
          const k=base+j*n+i,h=base+j*n+(i+1)%n;
          idx.push(k-n,h-n,k,k,h-n,h);
        }
      }
    }
  }
  function make(){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    g.setAttribute('coat',new THREE.Float32BufferAttribute(rgba,4));
    g.setAttribute('bone',new THREE.BufferAttribute(new Uint8Array(joints),1));
    g.setIndex(idx);g.computeVertexNormals();
    return g;
  }
  return {ell,tube,plane,make,close,bind(i){current=i}};
}

function createFamily(site,name,close,{root,depth,noiseTex,shadowUniforms,ground=shoreBed,model}) {
  const V=THREE.Vector3, M=THREE.Matrix4;
  const g=animalGeometry(close),pose=Array.from({length:48},()=>new M()),bones=[],animals=[];
  const scratch=new M(), q=new M(), patches=[];
  const cs=Math.cos(site.yaw),sn=Math.sin(site.yaw);
  const baseY=ground(site.x,site.z);
  const bed=(x,z)=>ground(site.x+cs*x+sn*z,site.z+cs*z-sn*x)-baseY;
  function bone(parent,x=0,y=0,z=0){
    const id=bones.length;
    if(id>=pose.length)throw Error('Wildlife pose exceeds uniform palette');
    const b={id,parent,x,y,z,yaw:0,roll:0,pitch:0,size:1,stretch:1};
    bones.push(b);g.bind(id);return b;
  }
  function animal(b,y,r,phase,animate){
    animals.push({b,y,r,phase,animate,tapped:-100,center:new V()});
  }
  const base=bone(null);
  function contact(b,w,l,z=0,y=.003){
    patches.push({b,w,l,z,y});
  }
  // The joints live in one small array. One update drives both render passes.
  function update(time,wind,visitor){
    // Reuse the previous pose centres. Each family member notices the walker
    // at a different distance. Hysteresis prevents retriggers at the boundary.
    const dt=Math.min(.1,time-(animals[0]?.lastTime??time));
    const radius=name==='cows'||name==='deer'?5.6:name==='egret'?4.6:3.6;
    for(const a of animals){
      let aim=0;
      if(visitor?.active&&!visitor.diving&&a.lastTime!==undefined){
        const x=visitor.x-a.center.x,z=visitor.z-a.center.z;
        const d=Math.hypot(x,z,visitor.y+.55-a.center.y);
        const near=radius-.24*(a.phase%4)+(visitor.running&&visitor.motion>.25?.8:0);
        if(d<near&&!a.close){
          a.close=true;
          if(time-a.tapped>2.6)a.tapped=time;
        }else if(d>radius+1.2)a.close=false;
        if(d<radius+1.1){
          const bearing=Math.atan2(x,z)-site.yaw;
          aim=clamp(Math.atan2(Math.sin(bearing),Math.cos(bearing)),-.82,.82);
          if(visitor.greeting>0&&visitor.greeting!==a.greeting){
            a.greeting=visitor.greeting;
            a.tapped=time;
          }
        }
      }else a.close=false;
      a.lastTime=time;
      a.turn=(a.turn||0)+(aim-(a.turn||0))*(1-Math.exp(-dt*6));
      const t=time-a.tapped;
      const watch=t>=0&&t<2.3 ? Math.min(1,t*7, (2.3-t)*1.65) : 0;
      a.animate(time+a.phase,t,watch,wind,a.turn*watch);
    }
    for(const b of bones){
      scratch.makeRotationY(b.yaw).multiply(q.makeRotationX(b.pitch)).multiply(q.makeRotationZ(b.roll));
      scratch.scale(scale.set(b.size,b.size*b.stretch,b.size)).setPosition(b.x,b.y,b.z);
      if(b.parent)pose[b.id].multiplyMatrices(pose[b.parent.id],scratch);
      else pose[b.id].copy(scratch);
    }
    for(const a of animals)a.center.set(0,a.y,0).applyMatrix4(pose[a.b.id]).applyMatrix4(mesh.matrix);
  }
  const scale=new V();
  const ctx={g,bed,bone,animal,contact,base,close};
  if(model)model(ctx);
  else if(name==='kittens')farmCats(ctx);
  if(name==='rabbits')meadowRabbits(ctx);
  if(name==='ducks')beachDucks(ctx);
  const uniforms=atmoUniformsGLSL({...shadowUniforms,u_noiseTex:{value:noiseTex},pose:{value:pose}});
  const options={uniforms,side:THREE.DoubleSide,vertexShader:ANIMAL_VERTEX};
  const geometry=g.make();
  function install(to,geo,mat){
    const m=new THREE.Mesh(geo,mat);
    m.position.set(site.x,baseY,site.z);m.rotation.y=site.yaw;
    m.matrixAutoUpdate=false;m.updateMatrix();m.frustumCulled=false;
    to.add(m);return m;
  }
  const mesh=install(root,geometry,new THREE.ShaderMaterial({...options,fragmentShader:model
    ? HILL_SHADOW+animalFragment().replace('vegShadow(vP+L*.097+N*.044)','hillLight(vP+L*.31+N*.28)')
    : animalFragment()}));
  const caster=install(depth,geometry,new THREE.ShaderMaterial({...options,colorWrite:false,
    fragmentShader:'void main(){gl_FragColor=vec4(0.);}'}));
  // The 580 m shadow atlas cannot resolve paws. Add soft, small contact shadows.
  const flat=animalGeometry(false);
  for(const {b,w,l,z,y} of patches){
    flat.bind(b.id);
    flat.plane([-w,y,z+l],[w,y,z+l],[w,y,z-l],[-w,y,z-l],0);
  }
  const shade=flat.make();
  shade.setAttribute('uv',new THREE.Float32BufferAttribute(patches.flatMap(()=>[-1,-1,1,-1,1,1,-1,1]),2));
  const contactMesh=install(root,shade,new THREE.ShaderMaterial({
    uniforms,side:THREE.FrontSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`attribute float bone; uniform mat4 pose[48]; varying vec2 vUv;
      void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*pose[int(bone+.5)]*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv;
      void main(){gl_FragColor=vec4(.035,.021,.009,.48*(1.-smoothstep(.0,1.,dot(vUv,vUv))));}`
  }));
  function visible(on){mesh.visible=caster.visible=contactMesh.visible=on}
  return {animals,mesh,visible,update};
}

function createWildlife({root,depth,noiseTex,shadowUniforms,canvas,weather}) {
  const groups=Object.entries(HABITATS).map(([name,site])=>({
    name,site,point:new THREE.Vector3(site.x,shoreBed(site.x,site.z),site.z),active:null,near:null,far:null,
    bound:new Sphere(new THREE.Vector3(site.x,shoreBed(site.x,site.z)+(name==='kittens'?.6:.24),site.z),name==='kittens'?1.06:.73)
  }));
  let timer=0,eye,enabled=false,press;
  const projected=new THREE.Vector3(),vp=new THREE.Matrix4(),frustum=new Frustum();
  function update(camera,dt,visitor){
    eye=camera;timer+=dt;
    let checked=false;
    for(const zone of groups){
      const distance=camera.position.distanceToSquared(zone.point);
      let tier=null;
      if(distance<12*12||(visitor?.active&&distance<14*14)){
        if(!checked){
          camera.updateMatrixWorld();
          frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
          checked=true;
        }
        if(frustum.intersectsSphere(zone.bound)){
          const radius=visitor?.active?10:zone.active&&zone.active===zone.near?8:6;
          tier=distance<radius*radius?'near':'far';
        }
      }
      if(tier&&!zone[tier])zone[tier]=createFamily(zone.site,zone.name,tier==='near',{root,depth,noiseTex,shadowUniforms});
      const next=tier?zone[tier]:null;
      if(next!==zone.active){
        zone.active?.visible(false);
        zone.active=next;
        next?.visible(true);
      }
      if(next)next.update(timer,weather.wind,visitor);
    }
  }
  function set(on){
    enabled=on;press=null;
    if(!on)for(const zone of groups){
      zone.active?.visible(false);zone.active=null;
    }
  }
  // A tap is cancelled by dragging or adding a second finger to zoom.
  canvas.addEventListener('pointerdown',e=>{
    press=enabled&&e.isPrimary&&e.button===0?{x:e.clientX,y:e.clientY,id:e.pointerId}:null;
  });
  canvas.addEventListener('pointermove',e=>{
    if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>7)press=null;
  });
  canvas.addEventListener('pointercancel',()=>{press=null});
  canvas.addEventListener('pointerup',e=>{
    if(!press||press.id!==e.pointerId||!eye)return;
    press=null;
    // A drag can end and a tap arrive before the next frame updates matrixWorldInverse.
    eye.updateMatrixWorld();
    const rect=canvas.getBoundingClientRect(),f=rect.height*.5/Math.tan(eye.fov*Math.PI/360);
    let best=1,hit;
    for(const zone of groups)if(zone.active)for(const a of zone.active.animals){
      const d=eye.position.distanceTo(a.center);
      if(d>6)continue;
      projected.copy(a.center).project(eye);
      if(projected.z< -1||projected.z>1)continue;
      const dx=rect.left+(projected.x+1)*rect.width*.5-e.clientX;
      const dy=rect.top+(1-projected.y)*rect.height*.5-e.clientY;
      const score=Math.hypot(dx,dy)/Math.max(22,a.r*f/d);
      if(score<best){hit=a;best=score}
    }
    if(hit)hit.tapped=timer;
  });
  return {set,update,groups};
}

// The eyes close around their own horizontal axis. The iris is recessed behind
// a smaller glossy pupil, with a pin of reflected daylight on the upper rim.
function animalEyes({g,bone},head,x,y,z,r,iris,cat=false){
  const lids=bone(head,0,y);
  for(const s of [-1,1]){
    const a=x*s;
    g.ell([a,0,z],[r,r*.97,r*.76],0x251910,2,12);
    if(!g.close)continue;
    g.ell([a,0,z+r*.22],[r*.86,r*.83,r*.66],iris,2,12);
    g.ell([a-r*.09*s,0,z+r*.54],[r*(cat?.57:.68),r*.76,r*.43],0x090809,2,12);
    g.ell([a+r*.17,r*.37,z+r*.91],[r*.145,r*.155,r*.105],0xe4eeee,3,7);
  }
  return lids;
}

function eyeOpen(t){
  return 1-.94*Math.max(0,1-10*Math.abs((t+.4)%4.36-2.3));
}

function whiskers(g,scale){
  if(!g.close)return;
  for(const s of [-1,1])for(let j=0;j<4;j++){
    const p=(x,y,z)=>[s*x*scale,y*scale,z*scale];
    g.tube([p(.026,-.031+j*.004,.102),p(.066,-.032+j*.01,.111),
      p(.116,-.044+j*.018,.117),p(.161-j*.007,-.06+j*.027,.103)],
      [.0009,.00068,.00045,.00008],0xede1c9,5,3);
  }
}

function farmCats(ctx){
  const {g,base,bone,contact,animal,close}=ctx;
  const top=.76,cream=0xffefda;
  // Old stacked apple crates. Leave a narrow gap and a dark rebate between slats.
  function timber(x,y,z,w,h,d,c){
    const f=(i,j,k)=>[x+w*i*.5,y+h*j*.5,z+d*k*.5];
    for(const s of [-1,1]){
      g.plane(f(-1,-1,s),f(1,-1,s),f(1,1,s),f(-1,1,s),c,6);
      g.plane(f(s,-1,-1),f(s,-1,1),f(s,1,1),f(s,1,-1),c,6);
      g.plane(f(-1,s,-1),f(-1,s,1),f(1,s,1),f(1,s,-1),c,6);
    }
  }
  timber(0,.31,0,1.11,.81,.72,0x422c1d);
  for(let i=0;i<6;i++){
    const col=[0x987057,0x94684a,0x9c7250,0xb48761][i%4];
    timber(0,top-.021,i*.13-.325,1.2,.042,.127,col);
    for(const s of [-1,1]){
      timber(0,i*.12+.054,s*.371,1.14,.109,.022,col);
      timber(.561*s,i*.12+.054,0,.02,.109,.74,col);
      if(close)g.ell([s*.522,top+.0005,i*.13-.325],[.006,.002,.006],0x463934,5,6);
    }
  }
  for(const x of [-.524,.524])for(const z of [-.387,.387]){
    timber(x,.343,z,.08,.75,.032,0x926244);
    if(close)for(let i=0;i<6;i++)g.ell([x,.05+.12*i,z*1.043],[.007,.007,.003],0x453732,5,7);
  }
  contact(base,.96,.67,0,.012);
  for(let i=0;i<2;i++){
    const side=i?1:-1, tab=i?0x343139:0xaa5424, fur=i?0x747372:0xe79a4c;
    const cat=bone(base,side*.15,top,i?-.027:.074);
    cat.size=i?.89:1;cat.yaw=i?-.36:.24;
    contact(cat,.217,.23);
    const body=bone(cat);
    const stripe=(u,v,w)=>w>.46&&Math.abs(u)<.5-v*.3?cream:Math.sin(v*21+w*4+Math.abs(u))>.56?tab:fur;
    g.ell([0,.15,-.018],[.098,.147,.109],stripe,0,22,
      (u,v,w)=>[u*(1-v*.14),v,w+v*.34],480);
    for(const s of [-1,1]){
      g.ell([s*.065,.083,-.045],[.061,.08,.09],stripe,0,16);
      g.ell([s*.079,.022,.01],[.037,.022,.063],cream);
      g.ell([s*.038,.104,.066],[.035,.107,.041],(u,v)=>v<-.42||u*s<-.53?cream:Math.sin(19*v+u*2)>.74?tab:fur,0,14,
        (u,v,w)=>[u*(1+v*.12),v,w-.36*v]);
      g.ell([s*.039,.017,.111],[.034,.023,.046],cream);
      if(close)for(const d of [-1,0,1])g.ell([s*.039+.016*d,.012,.14-Math.abs(d)*.004],[.014,.013,.016],cream,0,8);
    }
    const tail=bone(cat,.063*side,.026,-.108);
    g.tube([[0,.012,0],[.055,.009,.006],[.096,.006,.044],[.122,.005,.099],[.129,.005,.147],
      [.123,.004,.187],[.106,.003,.216],[.083,.004,.239],[.061,.006,.255],[.04,.008,.262],[.028,.008,.262]]
      .map(([x,y,z])=>[x*side,y,z]),[.021,.029,.032,.032,.031,.03,.028,.027,.023,.016,0],j=>j%2?fur:tab,0,11);
    const head=bone(body,0,.307,.048);
    function mask(u,v,w){
      const m=Math.abs(u);
      if(v<-.42||m<.12-v*.48&&w>.74)return cream;
      if(v>.23&&Math.cos(22*(m-.13*v))>.25||m>.67&&Math.sin(23*v+w*4)>.35)return tab;
      return v<.12&&m<.62&&w>0?i?0xb0a79b:0xf9c280:fur;
    }
    g.ell([0,0,0],[.108,.095,.094],mask,0,32,(u,v,w)=>[u*(1-.12*v),v,w],980);
    g.ell([0,-.052,.066],[.037,.023,.03],cream);
    for(const s of [-1,1]){
      g.ell([s*.02,-.029,.082],[.032,.026,.027],cream,0,14);
      if(close){
        g.tube([[0,-.028,.109],[0,-.043,.106],[s*.009,-.049,.102],[s*.023,-.05,.097]],
          [.0011,.001,.0014,.0003],0x5e3d32,5,5);
        for(let k=0;k<3;k++)g.ell([s*(.018+k*.008),-.038+.005*(k%2),.107-k*.0014],[.0016,.0015,.001],0x79513c,5,5);
      }
    }
    g.ell([0,-.02,.107],[.013,.008,.007],0xc87569,4,12,(u,v,w)=>[u*(1+.56*v),v,w]);
    whiskers(g,1);
    const lids=animalEyes(ctx,head,.043,.01,.082,.019,i?0xc69e50:0x80a076,true);
    const ears=[-1,1].map(s=>{
      const ear=bone(head,s*.066,.056,-.011);
      const tip=(u,v,w)=>[u*(1-.72*v),v,w*(1-.53*v)-.32*v];
      g.ell([0,.032,0],[.038,.061,.03],(u,v)=>v>.65?tab:fur,0,16,tip,100);
      g.ell([0,.037,.01],[.029,.045,.023],(u,v)=>v<-.38?0xffd5b5:0xd48478,4,13,tip);
      return ear;
    });
    animal(cat,.219,.22,i?3.04:.32,(t,age,watch,wind,look)=>{
      body.stretch=1+Math.sin(3.3*t)*.012;
      tail.yaw=side*(.04+.12*Math.sin(t*2.05)+watch*.2*Math.sin(7*t));
      head.yaw=(1-watch)*(.32*Math.sin(t*.94)-.016)+watch*(i?.31:.02)+look;
      head.roll=-side*.091+.059*Math.sin(t*2.2)-side*watch*.29;
      head.pitch=-.092+.1*Math.sin(1.9*t)-.13*watch;
      lids.stretch=.85*eyeOpen(t)*(1-.94*Math.max(0,1-7*Math.abs(age-.41)));
      ears.forEach((e,k)=>{
        e.roll=(k?1:-1)*(-.26+.07*Math.sin(t*1.4+k)-.29*Math.max(0,Math.sin(t*2.4+k))**18);
        e.pitch=-.04*wind+.16*Math.sin(t+k)+watch*.14;
      });
    });
  }
}

// Fit the contact plane to the same rolling ground used by the farm and beach.
// Keep it on the ground when its owner jumps.
function groundPatch({bed,base,bone,contact},x,z,size,w,l) {
  const patch=bone(base,x,bed(x,z),z);
  patch.size=size;
  patch.pitch=-Math.atan((bed(x,z+.1)-bed(x,z-.1))*5);
  patch.roll=Math.atan((bed(x+.1,z)-bed(x-.1,z))*5);
  contact(patch,w,l,0,.007);
  return patch;
}

function meadowRabbits(ctx){
  const {g,bone,animal,bed}=ctx;
  const cream=0xfff2da;
  // A few wild daisies along the edge of the path set the scale of the kits.
  const rnd=mulberry32(464);
  if(g.close)for(const [x,z] of [[-.416,.24],[.398,.35],[-.351,.541]]){
    const y=bed(x,z);
    for(let i=0;i<18;i++){
      const a=i*2.4,l=.04+rnd()*.106,u=Math.cos(a),v=Math.sin(a);
      const p=[x+.04*u,y-.01,z+.04*v],h=l*(.43+rnd()*.73);
      g.plane(p,[p[0]+.009*v,y+h*.53,p[2]+.012*u],[x+l*u,y+h,z+l*v],
        [p[0]-.009*v,y+h*.53,p[2]-.012*u],i%2?0x88913a:0xa7a255,0);
    }
    for(let j=0;j<3;j++){
      const a=x+.1*rnd()-.05,b=y+.09+rnd()*.075,c=z+.076*rnd();
      g.tube([[x,y-.01,z],[x,b-.054,z],[a,b,c]],[.002,.0016,.0013],0x7f883e,5,4);
      for(let k=0;k<10;k++){
        const petal=(t,l)=>[a+l*Math.cos(t),b+.008-l*(.06+.54*Math.sin(t)),c+l*Math.sin(t)];
        const t=k*.628;
        g.plane([a,b,c],petal(t-.35,.019),petal(t,.026),petal(t+.35,.019),0xfff4dd);
      }
      g.ell([a,b+.009,c],[.008,.005,.008],0xf0ae40,0,8);
    }
  }
  const kits=[
    [-.24,.069,.71,.63,0xe1dad0,0x9f8a77],
    [.003,-.056,1,-.19,0xbd885f,0x6e4a38],
    [.239,.127,.64,-.39,0x968e85,0x50433c]
  ];
  kits.forEach(([x,z,size,yaw,fur,tip],i)=>{
    const patch=groundPatch(ctx,x,z,size,.215,.25);
    const root=bone(patch);
    root.yaw=yaw;
    const torso=bone(root);
    const hood=(u,v,w)=>v<-.33&&w>-.2||w>.9&&Math.abs(u)<.14?cream:v>.32&&Math.abs(u)>.27?tip:fur;
    g.ell([0,.128,-.036],[.111,.13,.14],(u,v,w)=>v<-.47||w>.71?cream:fur,0,20,
      (u,v,w)=>[u*(1-v*.1),v,w+v*.26],450);
    g.ell([0,.084,-.177],[.054,.053,.052],cream,0,12,null,175);
    for(const s of [-1,1]){
      g.ell([s*.077,.078,-.061],[.057,.079,.099],fur,0,13);
      g.ell([s*.078,.024,.007],[.04,.024,.063],cream,0,10);
      g.ell([s*.043,.067,.057],[.03,.068,.036],(u,v)=>v<-.17?cream:fur,0,10,(u,v,w)=>[u,v,w-.42*v]);
      g.ell([s*.044,.019,.101],[.032,.019,.05],cream,0,10);
    }
    const head=bone(torso,0,.222,.064);
    g.ell([0,0,0],[.094,.092,.09],hood,0,24,(u,v,w)=>[u*(1-.19*v),v,w-.09*v],690);
    for(const s of [-1,1]){
      g.ell([s*.027,-.032,.067],[.042,.035,.032],cream,0,13,null,75);
      if(g.close)g.tube([[0,-.02,.103],[0,-.04,.098],[s*.012,-.047,.096],[s*.018,-.046,.096]],
        [.0012,.001,.0011,.0001],tip,5,4);
    }
    whiskers(g,.93);
    const nose=bone(head,0,-.022,.098);
    g.ell([0,0,0],[.012,.008,.006],0xb96d63,4,10,(u,v,w)=>[u*(1+.54*v),v,w]);
    const lids=animalEyes(ctx,head,.056,.012,.066,.016,0x422c22);
    const ears=[-1,1].map(s=>{
      const ear=bone(head,s*.036,.05,-.027);
      const shape=(u,v,w)=>[u*(1+v*.24),v,w+.48*u*u-.32*v*v];
      g.ell([0,.091,0],[.034,.119,.022],(u,v,w)=>v>.69?tip:u*s>.41?fur:cream,0,17,shape,140);
      g.ell([0,.098,.006],[.023,.094,.018],(u,v)=>v>.72?0xad6358:0xe49a8b,4,13,shape);
      return ear;
    });
    animal(root,.166,.202*size,.75+i*2.29,(t,age,watch,wind,look)=>{
      const step=Math.min(1,Math.max(0,age-.085)/.34);
      const jump=4*step*(1-step);
      const crouch=Math.max(0,1-Math.abs(age-.081)*12)+Math.max(0,1-Math.abs(age-.46)*10);
      root.y=jump*.115;
      root.stretch=1-.135*crouch;
      torso.stretch=1+.018*Math.sin(3.9*t);
      const sniff=Math.max(0,Math.sin(2.43*t));
      nose.y=-.022+.0023*Math.sin(32*t)*sniff;
      head.yaw=(1-watch)*(.22*Math.sin(t*1.13)) - watch*yaw+look;
      head.pitch=.03+.21*sniff-.18*watch;
      head.roll=.06*Math.sin(1.6*t)+.11*watch;
      lids.stretch=eyeOpen(t*.8);
      ears.forEach((e,k)=>{
        const sweep=i===2&&k===1?1.93:i===0&&k===0?.8:.22;
        e.roll=(k?-1:1)*(sweep*(1-.68*watch)+.065*Math.sin(3*t+k)+.19*sniff);
        e.pitch=-.23-.22*jump+.1*Math.cos(2*t+k)-.035*wind;
      });
    });
  });
}

function beachDucks(ctx){
  const {g,bone,animal,close}=ctx;
  const rnd=mulberry32(73904);
  // Pebbles sit slightly below the sand surface. No additional materials.
  if(close)for(const [x,z] of [[-.47,.32],[.419,.437],[-.296,.617],[.043,-.152]]){
    for(let i=0;i<8;i++){
      const u=x+.21*(rnd()-.5),v=z+.114*(rnd()-.5),r=.005+rnd()**2*.026;
      const pebble=[0x8c827d,0xc5ab93,0x595050,0xe4d8bf,0x776e62][i%5];
      g.ell([u,ctx.bed(u,v),v],[r,r*.49,r*.72],pebble,5,7);
    }
  }
  const family=[
    [-.36,-.064,1,.97],[-.135,.215,.51,-.14],[.05,.071,.54,.74],
    [.233,.181,.46,-.7],[.397,-.05,.5,-.99]
  ];
  family.forEach(([x,z,size,yaw],i)=>{
    const adult=i===0;
    const down=adult?0xb78752:i===3?0xf0b84f:0xffd364;
    const chest=adult?0xd6b47c:0xffeaac,dark=adult?0x573824:0x87502c;
    const beak=adult?0xd57a30:0xff9738;
    const root=groundPatch(ctx,x,z,size,.211,.249);
    root.yaw=yaw;
    const feet=[-1,1].map(s=>{
      const foot=bone(root,s*.049,.091,.016);
      g.tube([[0,0,0],[0,-.044,-.011],[0,-.081,.009]],[.013,.01,.008],beak,5);
      for(const a of [-1,0,1]){
        g.tube([[0,-.081,.009],[a*.022,-.084,.058],[a*.034,-.084,.084-Math.abs(a)*.013]],[.01,.007,.002],beak,5,5);
      }
      g.plane([0,-.082,.009],[-.034,-.084,.069],[0,-.084,.081],[.034,-.084,.069],beak);
      return foot;
    });
    const body=bone(root,0,.148,0);
    const mantle=(u,v,w)=>{
      if(v<-.37||w>.6)return chest;
      if(!adult)return down;
      return Math.cos(24*w+v*3)*Math.sin(v*12)>.18?dark:down;
    };
    g.ell([0,0,-.016],[.123,.106,adult?.209:.157],mantle,0,20,
      (u,v,w)=>[u*(1+.17*w),v+.34*w*w-.16*w,w],adult?240:420);
    g.ell([0,.061,-.164],[.064,.036,.096],adult?dark:down,0,11,(u,v,w)=>[u,v-.76*w,w]);
    if(adult)g.ell([0,.111,.118],[.068,.122,.064],(u,v,w)=>w>.37?chest:down,0,15,(u,v,w)=>[u,v,w+.41*v]);
    const head=bone(body,0,adult?.2:.142,adult?.15:.1);
    const mask=(u,v,w)=>{
      if(adult){
        if(v>.55||Math.abs(v-.035+w*.08)<.133&&w<.78)return dark;
        return v>.23||v<-.4?chest:down;
      }
      return i%2&&(v>.65||w<.28&&Math.abs(v+.021)<.12)?0xb77634:v<-.36?chest:down;
    };
    const r=adult?.081:.103;
    g.ell([0,0,0],[r,r,r*1.03],mask,0,22,(u,v,w)=>[u*(1-.1*v),v,w],adult?120:470);
    const snout=bone(head,0,-.026,r*.75);
    const length=adult?.061:.051;
    const bill=(u,v,w)=>[u*(1+w*.12),v-.23*w,w];
    g.ell([0,-.008,.036],[.036,.011,length],0x96431f,5,11,bill);
    g.ell([0,.003,.036],[.038,.015,length],(u,v,w)=>adult&&w>.72?0x4e3823:beak,5,13,bill);
    if(close)for(const s of [-1,1])g.ell([s*.012,.015,.043],[.0032,.002,.006],0x583a22,5,6);
    const lids=animalEyes(ctx,head,r*.74,r*.074,r*.635,adult?.011:.016,0x3c2413);
    const wings=[-1,1].map(s=>{
      const wing=bone(body,s*.09,.037,.031);
      const shape=(u,v,w)=>[u-s*w*w,v+.21*w*w,w];
      g.ell([.017*s,-.026,-.075],[.031,.065,.143],adult?0x815739:down,0,14,shape);
      if(close&&adult){
        for(let j=0;j<6;j++){
          const c=[0xe1d3b1,0x38495d,0x3d5270,0xe8dfc8,0x674833,0xa47b53][j];
          g.ell([s*(.03-.005*Math.abs(j-3)),j*.018-.063,-.108],[.011,.019,.092],c,0,9,shape);
        }
        for(let j=0;j<5;j++)g.ell([s*.037,j*.017-.067,-.039],[.011,.021,.069],(u,v,w)=>w<-.68?chest:dark,0,9,shape);
      }
      return wing;
    });
    animal(root,adult?.207:.19,size*.214,1.61*i+.48,(t,age,watch,wind,look)=>{
      const shuffle=Math.max(0,Math.sin(.98*t))**3;
      const turn=watch*.36;
      const flap=age<1?Math.sin(age*Math.PI)*(.55+.45*Math.sin(age*21)):0;
      const step=12*t;
      body.roll=.082*Math.sin(step)*shuffle;
      body.y=.148+.005*Math.sin(5*t)+.01*shuffle*Math.abs(Math.sin(step));
      head.yaw=.32*Math.sin(t*1.52)-yaw*(turn+.17)+look;
      head.pitch=.08+.24*Math.sin(t*2.7)-watch*.34;
      snout.pitch=watch*.2*Math.sin(age*18);
      lids.stretch=eyeOpen(t);
      feet.forEach((f,k)=>{
        const a=step+Math.PI*k;
        f.y=.091+Math.max(0,Math.sin(a))*.028*shuffle;
        f.z=.016+.036*Math.cos(a)*shuffle;
        wings[k].roll=(k?1:-1)*(.05+1.24*flap+.025*wind*Math.sin(t*5));
        wings[k].yaw=(k?1:-1)*(-.08-.77*flap);
      });
    });
  });
}
