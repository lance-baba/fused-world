// Bottle Sea shades an opaque surface. Draw one local school in plan view,
// then sample its linear colours on the refracted ray before Fresnel and foam.
// No second ocean pass or permanent per-fish draw calls.
const SHOAL_UNIFORMS={
  shoalMap:{value:null},shoalSite:{value:new THREE.Vector3(0,0,0)},
  tapWave:{value:new THREE.Vector3(0,0,10)}
};
function fishGeometry(pond,n){
  const g=animalGeometry(true);
  for(let i=0;i<n;i++){
    g.bind(i);
    const tri=pond&&i%3===1,gold=pond&&i%3===2,striped=!pond&&i%4===0;
    const white=0xfff4db,red=0xf44310,yellow=0xffbd29;
    const fin=pond?(i%2?white:gold?yellow:0xf87d34):striped?0xd5af51:0x7994ac;
    const paint=(u,v,w)=>{
      if(!pond)return striped?0xe0d9a7:v>.68?0x6b8d99:0xd9e5ec;
      const blotch=Math.cos(11*w+.96*Math.sin(u*4)+i)+.53*Math.sin(5*u-3*w+i);
      if(gold)return v>.3&&blotch<-.88?0xec8522:yellow;
      if(tri&&Math.sin(7*u+13*w+i)> .52)return 0x29222a;
      return (w>.53&&w<.89||blotch>.025&&w<.59)&&v>-.37?red:white;
    };
    const w=pond?.084:striped?.075:.049;
    g.ell([0,0,0],[w,striped?.138:.097,.315],paint,5,pond?24:14,
      (u,v,z)=>[u*(1+.35*z),v*(1+.22*z),z]);
    for(const s of [-1,1]){
      g.ell([s*w*.74,.035,.225],[.016,.017,.022],0x191920,5,7);
      g.ell([s*w*.8,.049,.227],[.005,.005,.005],white,5,5);
      g.plane([0,0,.168],[s*.157,-.028,.069],[s*.176,-.04,-.011],[s*.045,-.025,.009],fin);
      g.plane([0,.022,-.233],[.016*s,.079*s,-.365],[.03*s,.104*s,-.46],[0,-.021,-.39],fin);
    }
    g.plane([0,.06,.114],[0,.147,-.016],[0,.086,-.217],[0,.01,-.24],fin);
  }
  return g.make();
}

function createShoals(renderer){
  // The marine school is made up of sardines and gold-striped salema.
  const sites=[
    {name:'koi',x:-266,z:429,depth:.27,n:11},
    {name:'shoal',x:-20,z:299,depth:.38,n:28}
  ];
  const {shoalMap,shoalSite,tapWave}=SHOAL_UNIFORMS;
  const pose=Array.from({length:28},()=>new THREE.Matrix4());
  const view=new THREE.OrthographicCamera(-4,4,4,-4,.1,16);
  view.up.set(0,0,-1);view.position.set(0,6,0);view.lookAt(0,0,0);
  const bounds=new Sphere(new THREE.Vector3(),4.6);
  const tank=new THREE.Scene(),saved=new THREE.Color(),size=new THREE.Vector3();
  const uniforms={pose:{value:pose},beat:{value:0},marine:{value:false}};
  const skin=new THREE.ShaderMaterial({uniforms,side:THREE.DoubleSide,toneMapped:false,
    vertexShader:`
      uniform float beat;
      uniform mat4 pose[28];attribute float bone;attribute vec4 coat;
      varying vec3 shade,localPos;varying float id;
      void main(){
        id=bone;
        vec3 q=position;
        float wave=sin(id*3.73+beat+q.z*11.);
        float flex=smoothstep(.0,.64,.16-q.z);
        // The forked caudal fin sweeps laterally as well as flexing.
        q.x+=wave*(.009+.117*flex)+q.y*.24;
        localPos=q;
        mat4 m=pose[int(id+.5)];
        vec3 N=normalize(mat3(m)*normal);
        shade=coat.rgb*(.64+.51*abs(N.y)+.13*N.x);
        gl_Position=projectionMatrix*viewMatrix*m*vec4(q,1.);
      }`,
    fragmentShader:`
      uniform bool marine;varying vec3 shade,localPos;varying float id;
      void main(){
        vec3 c=shade;
        if(marine&&mod(id+.1,4.)<.5){
          c=mix(c,vec3(.78,.43,.025),smoothstep(.06,.6,cos(localPos.x*185.))*step(-.24,localPos.z));
        }
        float scales=sin(localPos.z*228.+sin(localPos.x*195.)*1.2);
        gl_FragColor=vec4(c*(.96+.066*scales),1.);
      }`});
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
    const pond=site===sites[0];
    if(active!==site){
      if(!target){
        target=new THREE.WebGLRenderTarget(512,512);
        shoalMap.value=target.texture;
      }
      if(!site.geo)site.geo=fishGeometry(pond,site.n);
      if(!school){
        school=new THREE.Mesh(site.geo,skin);school.frustumCulled=false;tank.add(school);
      }
      school.geometry=site.geo;
      uniforms.marine.value=!pond;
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
    const alert=age<3?Math.min(1,age*4)*(1-sstepGL(.36,3,age)):0;
    uniforms.beat.value=time*(pond?6.5:10)+Math.min(3,age)*(Math.PI*4/3);
    for(let i=0;i<site.n;i++){
      const ring=i<3?0:i<7?1:2;
      const phase=ring*1.15+(i-(ring===0?0:ring===1?3:7))*Math.PI*2/(ring===0?3:4);
      const a=pond?time*(.48-ring*.094)+phase+.13*Math.sin(time*.4+i):time*.48+(i%7)*.36+Math.floor(i/7)*.13-.74;
      const r=pond?.594+.623*ring+.118*Math.sin(time+i):1.21+Math.floor(i/7)*.38+.083*Math.cos(i*4+time);
      const x=r*Math.cos(a)-(pond?0:1.07*Math.cos(time*.48+.35)),z=r*.87*Math.sin(a)-(pond?0:.92*Math.sin(time*.48+.35));
      const dx=site.x+x-wake.x,dz=site.z+z-wake.y;
      const escape=alert*.99/(.35+Math.hypot(dx,dz));
      const scale=pond?.79+.41*(i%5)/4:i%4===0?.78:.44+(i%3)*.054;
      const vx=-r*Math.sin(a)+(pond?0:1.07*Math.sin(time*.48+.35));
      const vz=.87*r*Math.cos(a)-(pond?0:.92*Math.cos(time*.48+.35));
      const turn=Math.atan2(vx+dx*escape,vz+dz*escape);
      pose[i].makeRotationY(turn).scale(size.set(scale,scale,scale)).setPosition(x+escape*dx,.042*ring,z+escape*dz);
    }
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
