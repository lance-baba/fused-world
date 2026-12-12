// Bottle Sea shades an opaque surface. Draw one local school in plan view,
// then sample its linear colours on the refracted ray before Fresnel and foam.
// No second ocean pass or permanent per-fish draw calls.
const SHOAL_UNIFORMS={
  shoalMap:{value:null},shoalSite:{value:new THREE.Vector3(0,0,0)},
  tapWave:{value:new THREE.Vector3(0,0,10)}
};
// Half thickness, body depth, tail span, fork, length multiplier,
// flank, fin and cruise speed. Canonical fork length is about 0.75 m.
const FISH_TYPES=[
  [.086,.114,.118,.45,1,0xfff2d4,0xe0a05d,.32], // koi
  [.079,.157,.128,.56,.83,0xd5ac67,0x957141,.29], // crucian
  [.067,.087,.101,.6,1.09,0xb0b895,0x78865f,.42], // grass carp
  [.061,.121,.105,.5,.66,0x98af76,0xd16e38,.36], // perch
  [.046,.067,.105,.78,.48,0xb2d3de,0x799bb0,.64], // sardine
  [.067,.135,.122,.66,.72,0xe0d7ab,0xc4a958,.45], // salema
  [.073,.164,.135,.57,.81,0xc5cbcb,0x737576,.39], // white seabream
  [.062,.079,.122,.82,.91,0x94b9cd,0x68849a,.83], // mackerel
  [.064,.094,.107,.42,1.06,0xb5c0bf,0x788a94,.55], // sea bass
  [.068,.119,.098,.14,.71,0x719d85,0x537b75,.34], // wrasse
  [.081,.131,.096,.06,1.13,0xb78765,0x896445,.31] // grouper
];
const LAKE_FISH=[0,0,0,1,0,2,3,0,1,2,3,0,0,2];
const SEA_FISH=[4,4,4,4,4,4,4,4,7,7,7,7,5,5,5,5,6,6,6,8,8,9,9,10,4,4,5,6];
function fishGeometry(types,detail){
  const g=animalGeometry(true);
  types.forEach((id,i)=>{
    g.bind(i);
    const [w,h,span,fork,,flank,fin]=FISH_TYPES[id];
    // +Z is the nose. A steep forehead gives way to a narrow caudal peduncle.
    g.ell([0,0,0],[w,h,.32],flank,id+10,detail?(types===LAKE_FISH?32:19):18,
      (x,y,z)=>[x*(1+.29*z-.24*z*z),y*(1+.27*z-.19*z*z)-.067*z*z,z]);
    g.ell([0,-h*.033,-.281],[w*.37,h*.245,.091],flank,id+10,10);
    const fast=id===4||id===7;
    for(const s of [-1,1]){
      const eyeX=w*.69,eyeY=h*.158;
      g.ell([s*eyeX,eyeY,.222],[.009,.019,.019],0xd8b469,1,9);
      g.ell([s*(eyeX+.006),eyeY,.224],[.006,.013,.013],0x101619,1,8);
      if(detail)g.ell([s*(eyeX+.012),eyeY+.005,.229],[.002,.003,.003],0xe0edf0,1,5);
      // Paired pectorals, pelvic fins and a two-lobed ray fan.
      g.plane([s*w*.94,-.012,.124],[s*(w+.083),-.042,.01],[s*(w+.071),-.054,-.052],[s*w*.91,-.034,.076],fin,2);
      g.plane([s*.021,-h*.81,.026],[s*.067,-h*1.28,-.097],[s*.045,-h*1.21,-.116],[s*.01,-h*.87,-.042],fin,3);
      for(let j=0;j<7;j++){
        const edge=(k,tip)=>{
          const t=k/7;
          return [s*.007*t,s*t*(tip?span:.018),tip?-.445+fork*.119*(1-t*t):-.309];
        };
        g.plane(edge(j,0),edge(j+1,0),edge(j+1,1),edge(j,1),j%2?fin:flank,3);
      }
    }
    const start=fast?.06:.156;
    g.plane([0,h*.82,start],[0,h+.051,start-.066],[0,h*.77,-.153],[0,h*.35,-.221],fin,3);
    g.plane([0,-h*.76,-.093],[0,-h-.026,-.186],[0,-h*.55,-.249],[0,-h*.31,-.211],fin,3);
    if(id===7)for(let k=0;k<5;k++)for(const s of [-1,1]){
      const z=-.176-k*.03,y=s*h*(.85-k*.15);
      g.plane([0,y*.65,z],[0,y+s*.009,z-.022],[0,y*.8,z-.025],[0,y*.56,z-.03],fin,3);
    }
  });
  return g.make();
}

function fishSkin(underwater,marine){
  const pose=Array.from({length:28},()=>new THREE.Matrix4());
  const swim=Array.from({length:28},()=>new THREE.Vector4());
  const uniforms={pose:{value:pose},swim:{value:swim},beat:{value:0}};
  const skin=new THREE.ShaderMaterial({uniforms,side:THREE.DoubleSide,toneMapped:underwater,
    vertexShader:`
      uniform mat4 pose[28];uniform vec4 swim[28];
      attribute float bone;attribute vec4 coat;
      varying vec4 pigment;varying vec3 localPos,world,N;varying float seed;
      void main(){
        seed=bone;localPos=position;pigment=coat;
        mat4 m=pose[int(bone)];
        vec4 stroke=swim[int(bone)];
        vec3 q=position;
        // Wave travels from head to tail. Bend the caudal fin along its tangent.
        float u=clamp((.23-q.z)*1.56,0.,1.);
        float wave=stroke.x-u*4.6;
        float flex=stroke.y*sin(wave)+stroke.z;
        q.x+=u*u*flex;
        q.z+=.055*u*u*abs(flex);
        if(abs(coat.a-2.)<.2)q.y+=sin(stroke.x*.5)*.30*max(0.,abs(q.x)-.055);
        vec3 n=normal;
        n.z+=n.x*u*(3.12*flex-7.17*u*stroke.y*cos(wave));
        N=normalize(mat3(m)*n);
        world=(m*vec4(q,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      uniform float beat;
      ${marine?REEF_LIGHT:''}
      varying vec4 pigment;varying vec3 localPos,world,N;varying float seed;
      void main(){
        vec3 n=normalize(N),c=pigment.rgb;
        float y=localPos.y,z=localPos.z,x=abs(localPos.x),k=pigment.a-10.;
        if(k>-.5){
          float back=smoothstep(-.034,.087,y);
          float bands=sin(z*62.+.62*sin(y*49.+seed));
          float patchy=sin(z*39.+seed)+.51*cos(y*70.+x*63.)+.34*sin(81.*z+53.*y);
          if(k<.5){
            if(mod(floor(seed+.5),3.)>1.5)c=vec3(1.,.49,.044);
            else if(patchy>.03||z>.18&&z<.26)c=vec3(.92,.055,.009);
            if(mod(floor(seed+.5),3.)>.5&&mod(floor(seed+.5),3.)<1.5&&sin(38.*z+3.*sin(24.*y+seed)+seed)+.62*cos(65.*x-21.*z)>.79)c=vec3(.027,.024,.026);
          }else{
            c=mix(c,vec3(.82,.86,.77),.75*smoothstep(.022,.095,-y));
            c*=1.-back*.72;
            if(abs(k-3.)<.4||abs(k-6.)<.4)c*=1.-.71*smoothstep(.36,.85,bands)*smoothstep(-.12,.028,y);
            if(abs(k-4.)<.4||abs(k-7.)<.4)c=mix(c,vec3(.025,.164,.22),back*.84);
            if(abs(k-5.)<.4)c=mix(c,vec3(.95,.58,.059),.72*smoothstep(.19,.85,sin(224.*y+42.*x)));
            if(abs(k-7.)<.4)c*=1.-.8*back*smoothstep(.04,.71,sin(127.*z+2.*sin(88.*y+43.*x)));
            if(abs(k-8.)<.4)c*=1.-.4*smoothstep(.94,.99,cos(y*56.));
            if(abs(k-9.)<.4)c=mix(c,vec3(.68,.22,.106),.76*smoothstep(.12,.86,sin(130.*y+patchy*1.3)));
            if(k>9.5)c*=.46+.62*smoothstep(-.85,.23,patchy);
          }
          float gill=abs(z-.153-1.9*y*y);
          c*=1.-.42*(1.-smoothstep(.001,.008,gill))*smoothstep(.01,.06,x);
          c*=1.-.89*smoothstep(.257,.301,z)*(1.-smoothstep(.002,.006,abs(y+.019-(z-.29)*.25)));
          c*=1.-.22*smoothstep(.22,.32,z);
          c*=1.-.25*smoothstep(.03,.092,y);
          c*=1.-.21*(1.-smoothstep(.0,.004,abs(y-.018-.08*z)))*(1.-smoothstep(.05,.15,z));
          float scales=cos(244.*z)*cos(213.*(y+.38*x));
          c*=1.+.103*scales*(1.-smoothstep(.001,.015,fwidth(z)));
        }else if(pigment.a>1.5)c*=.66+.18*sin(271.*y+113.*z);
        vec3 light=normalize(vec3(.36,1.,.48));
        float glint=pow(max(0.,dot(n,normalize(light+normalize(cameraPosition-world)))),29.);
        c=c*(.42+.71*max(0.,dot(n,light)))+vec3(.56,.72,.81)*glint*.52;
        ${underwater?`
        float beam=sin(world.x*7.+world.z*3.+beat)+cos(world.z*9.-beat*.72);
        c*=vec3(.72,.96,1.)*(.85+.47*exp(-abs(beam)*6.));
        ${marine?`c=throughWater(c*vec3(.41,.61,.73)*refracted(world,beat),world,beat);
        c=mix(c,seaLight(normalize(world-cameraPosition),beat),smoothstep(.94,5.7,distance(world,cameraPosition))*.62);`:
        'c=mix(c,vec3(.012,.175,.214)*exp(.07*cameraPosition.y),1.-exp(-.13*length(cameraPosition-world)));'}
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>`:`gl_FragColor=vec4(c,1.);`}
      }`});
  return {skin,pose,swim,uniforms};
}

// Steering in metres, radians and seconds. Keep the heading and tail phase
// continuous through a startle, a glide and the subsequent return.
function fishMotion(types,diving=false){
  const marine=diving&&types!==LAKE_FISH;
  const {skin,pose,swim,uniforms}=fishSkin(diving,marine);
  const rng=mulberry32(9031),actors=types.map((id,i)=>{
    const spec=FISH_TYPES[id],a=2.4*i,r=.48+1.79*rng();
    return {id,x:r*Math.cos(a),z:r*Math.sin(a),y:0,angle:-a,
      homeX:r*Math.cos(a),homeZ:r*Math.sin(a),phase:6.28*rng(),speed:spec[7],cruise:spec[7]*(.84+.31*rng()),
      scale:spec[4]*(.81+.32*rng())*(marine?.54:1),bend:0,bank:0,offset:rng()*6.28};
  });
  let last,ox=0,oz=0;
  const rotation=new THREE.Group().rotation;
  function update(t,wake,player,bed){
    const dt=last===undefined?0:clamp(t-last,0,.1);
    uniforms.beat.value=t;
    if(diving){
      const x=player.position.x,z=player.position.z;
      if(last===undefined||t<last||Math.hypot(ox-x,oz-z)>14){
        ox=x;oz=z-(marine?4.35:3.45);
        for(const a of actors){
          a.x=ox+a.homeX*.94;a.z=oz+a.homeZ*.61;
          a.y=Math.min(-.39,player.position.y+.15+.49*Math.sin(a.offset));
          a.angle=Math.sin(a.offset)>0?1.45:-1.45;
        }
      }
      ox+=(x-ox)*(1-Math.exp(-dt*.52));
      oz+=(z-oz-(marine?1.8:0))*(1-Math.exp(-dt*.52));
    }
    last=t;
    for(let i=0;i<actors.length;i++){
      const a=actors[i],v=t*.41+a.offset;
      // Re-enter outside the visible neighbourhood after a long swim.
      if(diving&&Math.hypot(a.x-ox,a.z-oz)>13){
        const heading=-player.rotation.y+a.offset*.35-1;
        a.x=ox+Math.sin(heading)*10;a.z=oz-Math.cos(heading)*10;
        a.angle=-heading;
      }
      const dx=Math.sin(a.angle),dz=Math.cos(a.angle);
      const schooling=a.id===4||a.id===7;
      let sx=0,sz=0,flock=0;
      for(const b of actors){
        if(a===b)continue;
        const x=a.x-b.x,z=a.z-b.z,r2=x*x+z*z;
        if(r2<.28){
          const push=(.28-r2)*6/(.07+r2);
          sx+=x*push;sz+=z*push;
        }
        if(schooling&&a.id===b.id&&r2<4){
          sx+=.56*Math.sin(b.angle)-x*.29;sz+=.56*Math.cos(b.angle)-z*.29;flock++;
        }
      }
      const x=a.x-ox,z=a.z-oz,r=Math.hypot(x,z);
      const wall=sstepGL(diving?3.25:1.6,diving?5.2:2.78,r);
      const wander=.66*Math.sin(v)+.34*Math.sin(v*2.79);
      sx=dx+dz*wander+sx/(1+.26*flock)-x*wall*2;
      sz=dz-dx*wander+sz/(1+.26*flock)-z*wall*2;
      const ex=a.x-(diving?player.position.x:wake.x),ez=a.z-(diving?player.position.z:wake.y);
      const d=Math.hypot(ex,ez);
      const alarm=diving?1-sstepGL(.43,1.62,d):
        (1-sstepGL(.27,2.55,wake.z))*(1-sstepGL(1.,3.65,d));
      sx+=ex*alarm*3;sz+=ez*alarm*3;
      const delta=Math.atan2(sx,sz)-a.angle;
      const rate=clamp(Math.atan2(Math.sin(delta),Math.cos(delta))*3,-2.65-alarm*2,2.65+alarm*2);
      const drive=.81+.21*Math.sin(v*2.7)+.16*Math.sin(v*4.2)+alarm*1.94;
      a.speed+=(a.cruise*drive-a.speed)*(1-Math.exp(-dt*3.6));
      a.angle+=rate*dt;
      a.x+=Math.sin(a.angle)*dt*a.speed;
      a.z+=Math.cos(a.angle)*dt*a.speed;
      a.bank+=(rate*.115-a.bank)*(1-Math.exp(-dt*5));
      a.phase+=dt*(2.7+7.1*a.speed/a.scale);
      if(diving){
        const desired=player.position.y+.13+.57*Math.sin(v)+.21*Math.sin(v*.7);
        a.y=clamp(a.y+(desired-a.y)*(1-Math.exp(-dt*1.3)),Math.min(-.26,bed(a.x,a.z)+.27),-.26);
      }else a.y=.027*(i%5);
      rotation.set(diving?-.119*Math.cos(v):0,a.angle,-a.bank,'YXZ');
      pose[i].makeRotationFromEuler(rotation).scale(size.setScalar(a.scale)).setPosition(a.x,a.y,a.z);
      swim[i].set(a.phase,.037+.046*drive,-a.bank*.19,0);
    }
  }
  const size=new THREE.Vector3();
  return {skin,update};
}


function createShoals(renderer){
  const sites=[
    {name:'koi',x:-266,z:429,depth:.27,types:LAKE_FISH},
    {name:'shoal',x:-20,z:299,depth:.38,types:SEA_FISH}
  ];
  const {shoalMap,shoalSite,tapWave}=SHOAL_UNIFORMS;
  const view=new THREE.OrthographicCamera(-4,4,4,-4,.1,16);
  view.up.set(0,0,-1);view.position.set(0,6,0);view.lookAt(0,0,0);
  const bounds=new Sphere(new THREE.Vector3(),4.6);
  const tank=new THREE.Scene(),saved=new THREE.Color();
  let target,school,active,tapped=-100;
  function hide(){
    active=null;shoalSite.value.z=0;tapped=-100;
  }
  function tap(camera,x,y,time){
    if(!active)return;
    const ray=new THREE.Vector3(x,y,.4).unproject(camera).sub(camera.position);
    if(ray.y>=0)return;
    ray.multiplyScalar(-camera.position.y/ray.y).add(camera.position);
    if(Math.hypot(ray.x-active.x,ray.z-active.z)>3.55)return;
    tapWave.value.set(ray.x,ray.z,0);tapped=time;
  }
  function update(camera,time,planes,visitor){
    const p=camera.position;
    const site=sites.find(s=>(p.x-s.x)**2+p.y*p.y+(p.z-s.z)**2<18*18);
    if(site)bounds.center.set(site.x,0,site.z);
    if(!site||!planes.intersectsSphere(bounds)){if(active)hide();return}

    if(active!==site){
      if(!target){
        target=new THREE.WebGLRenderTarget(512,512);
        shoalMap.value=target.texture;
      }
      if(!site.geo){site.geo=fishGeometry(site.types,false);site.motion=fishMotion(site.types)}
      if(!school){
        school=new THREE.Mesh(site.geo,site.motion.skin);school.frustumCulled=false;tank.add(school);
      }
      school.geometry=site.geo;
      school.material=site.motion.skin;
      active=site;tapped=-100;
      shoalSite.value.set(site.x,site.z,site.depth);
    }
    // Reuse the existing disturbance. Let one wake fade before the next.
    if(visitor?.active&&visitor.motion>.25&&!visitor.air&&!visitor.diving&&
       (visitor.swimming||visitor.y<0)&&time-tapped>3&&
       Math.hypot(visitor.x-site.x,visitor.z-site.z)<3.25){
      tapWave.value.set(visitor.x,visitor.z,0);tapped=time;
    }
    const age=time-tapped,wake=tapWave.value;
    wake.z=age;
    site.motion.update(time,{x:wake.x-site.x,y:wake.y-site.z,z:age});
    const previous=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
    renderer.getClearColor(saved);
    try{
      renderer.setRenderTarget(target);renderer.setClearColor(0,0);
      renderer.clear();renderer.render(tank,view);
    }finally{
      renderer.setRenderTarget(previous);renderer.setClearColor(saved,alpha);
    }
  }
  return {update,tap,hide,get active(){return active?.name},get tapped(){return tapped}};
}
