// Depth below the lake datum. Keep the target separate from the actual
// depth, so a tap can be reversed during descent and ascent.
function toggleDive(){
  if(!s.diving&&bed(s.x,s.z)>-3){message('到更深的水域再下潜');return}
  s.diving=!s.diving;
  s.targetDepth=s.diving?5.2:0;
  if(s.diving){
    pitch=clamp(pitch,-.23,.24);
    walkingTo=null;
    renderer.clearWake?.();
    // Prepare while the camera is still above water.
    prepareLake();
  }
}
function swimDepth(dt,ground,down){
  if(!s.swimming||ground>-2.45)s.diving=false;
  const room=max(0,-ground-1.52);
  if(!s.diving)s.targetDepth=0;
  else{
    const steering=s.motion*clamp(-pitch-.15,0,1)*2.8;
    s.targetDepth=min(room,down?max(s.depth+dt*2.54,s.targetDepth):max(1.42,s.targetDepth-dt*steering));
  }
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
// Three fixed draws. The floor recentres on whole metres in the shader.
// Vertices of each grass fan and pebble share a wrap origin, avoiding
// triangle stretches. Neither the CPU nor the GPU streams new tiles.
let diver;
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
    if(x&&z)g.quad(i-n-1,i-1,i,i-n);
  }
  for(let k=0;k<155;k++){
    const u=48*r()-24,v=48*r()-24;
    for(let j=0;j<6;j++){
      const x=u+(r()-.5)*3,z=v+(r()-.5)*3,w=.064+.41*r()**2;
      if(j<3){
        g.lathe(x,0,z,[[-w*.62,w,w*.75,0,0,.35],[0,w,w*.84,0,0,.66],
          [w*.51,w*.71,w*.56,-w*.27,0,.91],[w*.63,0]],6,r()<.4?0x679489:0x658194,1,r());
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
  const floorGeo=g.geometry(false);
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
function lakeView(){
  prepareLake();
  const body=traveller.mesh,normal=body.material;
  body.material=diver;
  camera.layers.set(4);
  try{renderView(renderer,scene,camera,world.grass)}
  finally{camera.layers.set(0);body.material=normal}
}
