function outdoorMaterial(env,shadows){
  return new THREE.ShaderMaterial({side:THREE.DoubleSide,
    uniforms:atmoUniformsGLSL({...shadows,sky:{value:env}}),
    vertexShader:`attribute vec4 paint;varying vec4 tint;varying vec3 P,N;
      void main(){vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;N=mat3(modelMatrix)*normal;
        tint=paint;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:ATMO_GLSL_COMMON+PBR_SUN_SHADOW_GLSL+VEG_SHADOW_GLSL+VEG_LIGHT_GLSL+`
      varying vec4 tint;varying vec3 P,N;uniform sampler2D sky;
      void main(){
        vec3 n=normalize(N+vec3(.00001)),v=normalize(cameraPosition-P),l=normalize(u_lightDir);
        if(dot(v,n)<0.)n=-n;
        vec3 sun=u_sunColor*u_sunIntensity*vegShadow(P+l*.24+n*.06);
        vec3 col=tint.rgb*(hemiIrr(n)*.33+u_mid*.34+u_bounce*.21+sun*max(dot(n,l),0.)*.32);
        vec3 r=reflect(-v,n);
        float fresnel=pow(1.-clamp(dot(n,v),0.,1.),4.);
        vec3 skyColor=textureLod(sky,vec2(atan(r.x,-r.z)/6.283+.5,.2+.8*pow(abs(r.y),.62)),2.).rgb;
        col=mix(col,skyColor,.04+.08*fresnel+tint.a*(.17+.56*fresnel));
        col+=sun*(.14+.62*tint.a)*pow(max(dot(r,l),0.),65.+tint.a*73.);
        gl_FragColor=vec4(applyAerial(col,P),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
}
// A small high-wing floatplane. Local axes: nose -Z, starboard +X, metres.
// Sections share vertices across the longitudinal curves. The whole airframe,
// pontoons and rigging are one draw. Only the airscrew has a separate transform.
function makeFloatplane(scene,depth,env,shadows){
  const V=THREE.Vector3;
  const ivory=0xffedd0,orange=0xe85a20,red=0xae3218,blue=0x153543,metal=0xa3998b,glass=0x204054;
  const xyz=[],coat=[],indices=[];
  function point(p,c){
    const k=new THREE.Color(c);
    xyz.push(...p);coat.push(k.r,k.g,k.b,c===glass?1:c===metal?.48:0);
  }
  function skin(rings,tint){
    const n=rings[0].length,start=xyz.length/3;
    for(let i=0;i<rings.length;i++){
      for(let j=0;j<n;j++){
        const k=start+i*n+j,l=start+i*n+(j+1)%n;
        point(rings[i][j],typeof tint==='function'?tint(i,j):tint);
        if(i)indices.push(k-n,l-n,k,k,l-n,l);
      }
    }
  }
  function panel(pts,c){
    const i=xyz.length/3;
    for(const p of pts)point(p,c);
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  function pipe(a,b,r,c,r2=r){
    const axis=new V(...b).sub(new V(...a)).normalize();
    const side=new V().crossVectors(axis,Math.abs(axis.y)>.9?new V(1,0,0):new V(0,1,0)).normalize();
    const up=new V().crossVectors(side,axis);
    skin([a,b].map((p,k)=>Array.from({length:7},(_,i)=>{
      const t=i*Math.PI*2/7,s=k?r2:r;
      return new V(...p).addScaledVector(side,Math.cos(t)*s).addScaledVector(up,Math.sin(t)*s).toArray();
    })),c);
  }
  function hull(sections,paint,offset=0,n=24){
    skin(sections.map(([z,y,w,h])=>Array.from({length:n},(_,i)=>{
      const a=i*Math.PI*2/n;
      return [offset+w*Math.sin(a),y+h*Math.cos(a),z];
    })),paint);
  }
  hull([[-3.17,.15,0,0],[-3.15,.15,.418,.42],[-3.08,.15,.51,.49],[-2.86,.15,.548,.519],
    [-2.43,.138,.558,.527],[-2.39,.133,.56,.53],[-1.65,.092,.59,.55],[-1.27,.08,.616,.564],
    [.51,.062,.613,.55],[.84,.065,.581,.526],[1.4,.088,.48,.432],[2.53,.143,.313,.297],
    [3.71,.226,.184,.161],[4.17,.266,.132,.121],[4.32,.272,0,0]],(i,j)=>{
    const h=Math.min(j,24-j);
    if(i<2)return blue;
    if(i===5)return metal;
    if(i<=4)return orange;
    return h>8?blue:h>6?orange:h===6?blue:ivory;
  });
  // Windscreen, skylights and a tapered rear cabin.
  hull([[-1.6,.383,.484,.07],[-1.48,.46,.524,.156],[-.92,.66,.577,.414],
    [-.69,.663,.589,.417],[.57,.66,.58,.415],[.9,.596,.523,.36],
    [1.38,.435,.383,.23],[1.5,.331,.318,.159]],(i,j)=>Math.min(j,24-j)>7?ivory:glass);
  for(const side of [-1,1]){
    const x=side*.596;
    const post=(y,z)=>[x,y,z];
    for(const [a,b,c,d] of [[.305,-1.4,.966,-.888],[.322,-.236,1.04,-.197],
      [.302,.7,.99,.58],[.38,1.18,.937,.684]])pipe(post(a,b),post(c,d),.026,ivory);
    pipe(post(.328,-1.37),post(.328,1.12),.03,ivory);
    pipe([x*.87,.967,-.91],[x*.89,1.02,.64],.033,ivory);
    pipe([side*.49,.989,.634],[side*.26,.501,1.46],.03,ivory);
    pipe([x,.373,.651],[x,.44,-1.3],.022,orange);
    pipe([x,.235,-.25],[x,.231,-.055],.022,metal);
  }
  pipe([0,.616,-1.51],[0,1.081,-.92],.026,ivory);
  pipe([0,1.079,.53],[0,.47,1.46],.032,ivory);

  // Cambered sections with a blunt leading edge and a thin trailing edge.
  function wing(side,sections,paint){
    skin(sections.map(([x,y,z,w,h])=>Array.from({length:26},(_,j)=>{
      const a=j*Math.PI/13,m=(1-Math.cos(a))*.5;
      return [x*side,y+h*(Math.sin(a)*(.66+.55*(1-m))+.23*Math.sin(m*Math.PI)),z+w*(m-.5)];
    })),paint);
  }
  for(const s of [-1,1]){
    const bars=[0,.64,.68,1.95,2.04,2.23,2.55,2.665,2.8,3.23,4.25,4.29,4.39,4.43,4.64,4.69,4.79,4.83,5.14,5.25,5.35,5.4];
    wing(s,bars.map(x=>{
      const f=x/5.4,cap=Math.sqrt(Math.max(.0001,1-(Math.max(0,x-5)/.4)**2));
      return [x,1.07+.23*f*f,-.43+.21*f*f,(1.82-.44*f*f)*cap,.123*cap];
    }),(i,j)=>{
      const x=bars[i];
      if(x>4.81)return orange;
      if(x>4.22&&x<4.42)return blue;
      if(x>4.6&&x<4.8)return red;
      if(x>2.2&&x<2.67)return orange;
      if(j<3||j>23)return orange;
      return j===10||j===16?0xcabb9f:ivory;
    });
    // Aileron hinges and inspection seams.
    for(const x of [1.3,2.09,2.95,3.58,4.05,4.89]){
      const f=x/5.4,z=-.43+.21*f*f,w=1.82-.44*f*f;
      pipe([s*x,1.17+.23*f*f,z+.34*w],[s*x,1.086+.23*f*f,z+.49*w],.008,metal);
    }
    for(const z of [-.929,.233]){
      pipe([s*.438,-.243,-.495],[s*3.54,1.156,z],.04,ivory,.028);
      pipe([s*1.84,.39,z*.5-.25],[s*1.865,1.04,z],.017,metal);
    }
    // Horizontal tail and bracing wires.
    const tail=[0,.35,1.02,1.18,1.31,1.4,1.59,1.68,1.74];
    wing(s,tail.map(x=>[x,.285+x*.033,3.51+.32*x,.98-.21*x-(x>1.6?(x-1.6)*4.3:0),.058]),
      i=>tail[i]>1.37?orange:tail[i]>1.14?blue:ivory);
    pipe([s*1.07,.323,3.81],[s*.045,1.27,4.05],.009,metal);
    pipe([s*1.08,.321,3.76],[s*.071,.109,3.49],.012,blue);
    // Floats have a raised bow, a planing step and a water rudder.
    hull([[-3.45,-.94,0,0],[-3.296,-1.06,.127,.128],[-2.98,-1.154,.217,.23],
      [-2.42,-1.214,.259,.278],[-1.63,-1.239,.272,.277],[-.14,-1.262,.258,.256],
      [.025,-1.246,.226,.172],[1.53,-1.177,.163,.119],[2.1,-1.14,.096,.098],[2.19,-1.128,0,0]],
      (i,j)=>i<=1||i>=8?orange:Math.min(j,16-j)>4?blue:ivory,s*1.036,16);
    for(const z of [-1.63,.61]){
      pipe([s*.407,-.28,z],[s*1.036,-1.06,z-.137],.057,blue);
      pipe([s*1.036,-1.06,z-.137],[s*.4,-.28,z+(z<0?1.72:-1.7)],.023,metal);
    }
    const x=s*1.036;
    panel([[x,-1.086,2.01],[x,-1.11,2.38],[x,-1.45,2.38],[x,-1.44,2.25]],blue);
    pipe([s*5.32,1.343,-.25],[s*5.32,1.34,-.08],.045,s<0?0xed3422:0x079b86);
  }
  for(const z of [-1.77,.473])pipe([-1.04,-1.084,z],[1.04,-1.084,z],.037,metal);
  const fin=[[.25,2.55,4.32],[.465,2.94,4.35],[.88,3.26,4.39],[.963,3.314,4.394],
    [1.1,3.404,4.407],[1.19,3.46,4.41],[1.53,3.64,4.43],[1.606,3.78,4.42],[1.62,4.03,4.04]];
  skin(fin.map(([y,a,b])=>Array.from({length:18},(_,i)=>{
    const v=i*Math.PI/9;
    return [.069*Math.sin(v)*(1-y*.26),y,a+(b-a)*(.5-.5*Math.cos(v))];
  })),i=>i<3?orange:i<5?ivory:i===5?blue:orange);
  pipe([0,.58,1.58],[0,.907,1.685],.012,blue);
  hull([[-3.635,.15,0,0],[-3.537,.15,.121,.121],[-3.32,.15,.176,.176],[-3.15,.15,.13,.13]],metal);
  function geometry(){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    g.setAttribute('paint',new THREE.Float32BufferAttribute(coat,4));g.setIndex(indices);
    g.computeVertexNormals();g.computeBoundingSphere();return g;
  }
  const material=outdoorMaterial(env,shadows);
  const plane=new THREE.Mesh(geometry(),material);
  scene.add(plane);
  const caster=new THREE.Mesh(plane.geometry,new THREE.ShaderMaterial({side:THREE.DoubleSide,colorWrite:false,
    vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'void main(){gl_FragColor=vec4(0.);}'}));
  caster.matrixAutoUpdate=false;depth.add(caster);
  xyz.length=coat.length=indices.length=0;
  for(let j=0;j<3;j++){
    const a=j*Math.PI*2/3;
    const tip=(r,w)=>[r*Math.cos(a)-w*Math.sin(a),r*Math.sin(a)+w*Math.cos(a),0];
    panel([tip(.12,-.062),tip(.12,.062),tip(1.03,.11),tip(1.03,-.041)],blue);
    panel([tip(1.03,-.041),tip(1.03,.11),tip(1.16,.09),tip(1.16,-.015)],orange);
  }
  const prop=new THREE.Mesh(geometry(),material);
  prop.position.set(0,.15,-3.306);plane.add(prop);
  return {plane,prop,caster};
}

// Fly a continuous banked turn towards each landmark. Switching back from
// manual flight rejoins the circuit from the current position, without a cut.
const TOUR=[
  [-55,-149,52,'村港'],[-174,-141,54,'灯塔'],[-250,-182,64,'西海岸'],
  [-334,-270,74,'西礁'],[-503,-369,86,'外岛'],[-478,-534,88,'西海岬'],
  [-275,-465,72,'海峡'],[-136,-287,64,'北崖'],[-110,-48,52,'钟楼村'],
  [37,9,53,'风车湾'],[249,-41,64,'东湾'],[326,-363,78,'东海岬'],
  [227,-472,82,'东礁'],[169,-283,65,'回航'],[153,-100,56,'海岛']
];
const VALLEY_TOUR=[...TOUR.slice(0,9),
  [-112,217,85,'葡萄庄园'],[-185,415,102,'山谷'],[-109,582,114,'山顶古堡'],
  [90,537,106,'松岭'],[182,397,89,'帆船小镇'],[65,337,83,'七孔石桥'],
  ...TOUR.slice(9)];
function flightState(){
  return {x:91,y:57,z:-54,heading:-.994,bank:0,pitch:0,speed:22,leg:0,auto:true,paused:false,
    yaw:0,zoom:1,look:0,prop:0,high:false,route:TOUR};
}
function flyStep(f,dt,roll,climb){
  if(f.paused)return;
  const route=f.route;
  const target=route[f.leg],dx=target[0]-f.x,dz=target[1]-f.z;
  const boundary=f.x< -1110||f.x>1110||f.z< -2180||f.z>(route===TOUR?113:835);
  if(f.auto&&Math.hypot(dx,dz)<72)f.leg=(f.leg+1)%f.route.length;
  const desired=boundary?Math.atan2(-f.x,f.z+200):Math.atan2(dx,-dz);
  const diff=desired-f.heading;
  const aim=Math.atan2(Math.sin(diff),Math.cos(diff));
  const bank=f.auto||boundary?clamp(aim*1.95,-.755,.755):roll*.755;
  const pitch=f.auto?clamp((target[2]-f.y)*.024,-.146,.146):climb*.242;
  f.bank+=(bank-f.bank)*(1-Math.exp(-dt*2.55));
  f.pitch+=(pitch-f.pitch)*(1-Math.exp(-dt*2.25));
  // Limit the descent before reaching cliffs or the tallest outer island.
  // Start climbing on the coastal plain, before the high keep comes into view.
  const low=52+(route===TOUR?0:44*clamp((f.z-114)/244,0,1)),high=190;
  f.pitch=clamp(f.pitch,Math.min(.26,(low-f.y)*.12),(high-f.y)*.12);
  f.heading+=9.81*Math.tan(f.bank)*dt/f.speed;
  const step=f.speed*dt*Math.cos(f.pitch);
  f.x+=Math.sin(f.heading)*step;f.z-=Math.cos(f.heading)*step;
  f.y+=f.speed*Math.sin(f.pitch)*dt;
  f.prop=(f.prop+dt*35)%(2*Math.PI);
}
function createFlight({scene,land,depth,env,shadows,orbit,camera,expansion,canvas}){
  const $=id=>document.getElementById(id);
  const f=flightState(),keys=new Set(),touches=new Map(),hands=new Map();
  let model,active=false,lastText='',priorWide=false,priorTown=false;
  const activeKey=key=>Number(keys.has(key)||Array.from(touches.values()).includes(key));
  function resetInput(){keys.clear();touches.clear();hands.clear()}
  function mode(auto){
    if(auto&&!f.auto){
      let best=Infinity;
      f.route.forEach(([x,z],i)=>{
        const dx=x-f.x,dz=z-f.z,d=Math.hypot(dx,dz);
        const score=d+(dx*Math.sin(f.heading)-dz*Math.cos(f.heading)<0?130:0);
        if(score<best){best=score;f.leg=d<72?(i+1)%f.route.length:i}
      });
    }
    f.auto=auto;
    $('flyAuto').textContent=auto?'手动驾驶':'自动巡航';
    $('flyAuto').setAttribute('aria-pressed',String(auto));
  }
  function start(inland=false){
    if(active)stop('flight');
    if(!model)model=makeFloatplane(scene,depth,env,shadows);
    priorWide=expansion.state.wide;priorTown=expansion.state.town;
    if(!priorWide)expansion.wide(true);
    if(!priorTown)expansion.town(true);
    Object.assign(f,flightState(),{route:land.active?VALLEY_TOUR:TOUR});
    if(inland)Object.assign(f,{x:232,y:97,z:288,leg:11,heading:-2.06});
    active=true;
    model.plane.visible=model.caster.visible=true;
    mode(true);$('flyPause').textContent='暂停';$('flyCam').textContent='观景';
    $('cockpit').hidden=false;$('hint').hidden=true;
    $('panelhide').click();
    update(0);
  }
  function stop(next){
    if(!active)return;
    active=false;resetInput();
    model.plane.visible=model.caster.visible=false;
    $('cockpit').hidden=true;$('hint').hidden=false;
    if(!priorTown&&!['port','beacon'].includes(next)&&expansion.state.town)expansion.town(false);
    if(!priorWide&&!['over','west','east','far'].includes(next)&&expansion.state.wide)expansion.wide(false,false);
  }
  function exit(){
    orbit.setView('panorama');
    $('panelhide').click();
  }
  function update(dt){
    if(!active)return;
    const route=land.active?VALLEY_TOUR:TOUR;
    if(route!==f.route){
      f.route=route;f.leg=0;
      if(f.auto){f.auto=false;mode(true)}
    }
    const turn=activeKey('right')-activeKey('left'),lift=activeKey('up')-activeKey('down');
    flyStep(f,dt,turn,lift);
    const {plane,prop,caster}=model;
    plane.position.set(f.x,f.y,f.z);
    plane.rotation.set(f.pitch,-f.heading,-f.bank,'YXZ');
    plane.updateMatrix();caster.matrix.copy(plane.matrix);caster.matrixWorldNeedsUpdate=true;
    prop.rotation.z=f.prop;
    const a=f.heading+f.yaw;
    const d=Math.max(12.6,12.35/camera.aspect)*f.zoom;
    const backX=-Math.sin(a),backZ=Math.cos(a);
    if(f.high){
      camera.position.set(f.x-backX*3.95,f.y+.42,f.z-backZ*3.95);
      camera.lookAt(f.x-backX*53,f.y-16+f.look*36+f.pitch*35,f.z-backZ*53);
    }else{
      camera.position.set(f.x+backX*d,f.y+d*(.447+f.look),f.z+backZ*d);
      camera.lookAt(f.x-backX*d*.77,f.y+.051*d,f.z-backZ*d*.77);
    }
    const text=(f.auto?'巡航 · '+f.route[f.leg][3]:'手动飞行')+'　'+Math.round(f.y)+' m　'+Math.round(f.speed*3.6)+' km/h';
    if(text!==lastText){$('flyReadout').textContent=text;lastText=text}
  }
  function pilot(){
    if(f.auto)mode(false);
    if(f.paused)$('flyPause').click();
  }
  $('flyExit').onclick=exit;
  $('flyAuto').onclick=()=>{resetInput();mode(!f.auto);if(f.paused)$('flyPause').click()};
  $('flyPause').onclick=()=>{f.paused=!f.paused;$('flyPause').textContent=f.paused?'继续':'暂停'};
  $('flyCam').onclick=()=>{f.high=!f.high;f.yaw=f.look=0;f.zoom=1;$('flyCam').textContent=f.high?'跟飞':'观景'};
  for(const b of document.querySelectorAll('[data-pilot]')){
    b.onpointerdown=e=>{
      e.preventDefault();b.setPointerCapture(e.pointerId);touches.set(e.pointerId,b.dataset.pilot);pilot();
    };
    b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>touches.delete(e.pointerId);
    b.oncontextmenu=e=>e.preventDefault();
  }
  const map={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down'};
  window.addEventListener('keydown',e=>{
    if(!active||e.ctrlKey||e.altKey||e.metaKey||e.target.tagName==='INPUT')return;
    if(e.code==='Escape'){exit();return}
    if(map[e.code]){e.preventDefault();pilot();keys.add(map[e.code])}
  });
  window.addEventListener('keyup',e=>keys.delete(map[e.code]));
  window.addEventListener('blur',resetInput);
  document.addEventListener('visibilitychange',resetInput);
  // Flight and orbit never interpret the same gesture.
  const pinch=()=>{
    const [a,b]=hands.values();return Math.hypot(a.x-b.x,a.y-b.y);
  };
  function handle(e){
    if(!active)return;
    e.stopImmediatePropagation();
    if(e.type==='wheel'){e.preventDefault();f.zoom=clamp(f.zoom*Math.exp(.001*e.deltaY),.78,1.85);return}
    if(e.type==='pointerup'||e.type==='pointercancel'){hands.delete(e.pointerId);return}
    const cur=hands.get(e.pointerId),p={x:e.clientX,y:e.clientY};
    if(e.type==='pointerdown'){
      hands.set(e.pointerId,p);canvas.setPointerCapture(e.pointerId);
    }else if(cur){
      const dist=hands.size===2?pinch():0;
      hands.set(e.pointerId,p);
      if(dist)f.zoom=clamp(f.zoom*dist/Math.max(1,pinch()),.78,1.85);
      if(hands.size===1){
        f.yaw+=(cur.x-p.x)*.006;
        f.look=clamp(f.look+(p.y-cur.y)*.003,-.39,.85);
      }
    }
  }
  for(const event of ['pointerdown','pointermove','pointerup','pointercancel','wheel']){
    canvas.addEventListener(event,handle,{capture:true,passive:false});
  }
  return {start,stop,update,state:f,get active(){return active}};
}
