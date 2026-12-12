// The coast uses the same world coordinates, linear colour and sunlight as the grass.
// Bake geometry once per patch. Only animal joints, wind and the rotor move on the GPU.
function createCoastLife({navigation,scene, shadowScene, shadowUniforms, noiseTex, weather, rebake, orbit}) {
  const rnd = mulberry32(51826), tau = Math.PI * 2, V = THREE.Vector3;
  const root = new THREE.Group(), casters = new THREE.Group();
  const patches = [], colours = new Map(), masonry = [[],[]];
  const motion = {value: 0}, wind = {value: 0};
  const uniforms = atmoUniformsGLSL({...shadowUniforms, u_noiseTex:{value:noiseTex}, u_move:motion, u_wind:wind});
  const vertex = `
    attribute vec4 pigment;
    attribute vec4 joint;
    #ifdef SHEEP
      attribute float grazePhase;
    #endif
    varying vec4 vPaint;
    varying vec3 vWorld, vN;
    uniform float u_move,u_wind;
    mat2 turn(float a) {float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    void main(){
      vec3 p=position,n=normal;
      float t=u_move;
      #ifdef MILL
        mat2 m=turn(u_wind*.32);
        p.xy=m*p.xy;n.xy=m*n.xy;
      #endif
      #ifdef FLOWERS
        float weight=clamp((p.y-joint.y)*1.7,0.,1.);
        p.xz+=vec2(.048,.024)*sin(u_wind*2.2+p.x*.7+p.z)*weight;
      #endif
      #ifdef SHEEP
        // Rotate the head, ears and muzzle about the same shoulder pivot.
        float phase=t*.84+grazePhase;
        float graze=smoothstep(-.67,.46,sin(phase))*.99+.045*sin(phase*9.);
        mat2 m=turn(-graze*float(joint.w>0.));
        p.xy=joint.xy+m*(p.xy-joint.xy); n.xy=m*n.xy;
        p=(instanceMatrix*vec4(p,1.)).xyz;
        n=mat3(instanceMatrix)*n;
      #endif
      #ifdef GULL
        float i=joint.w;
        float a=t*(.24+.025*sin(i*9.))+i*2.4;
        float r=10.+mod(i*3.34,15.);
        float flap=sin(t*9.+i*5.)*(.08+.43*smoothstep(.0,.8,sin(t*1.3+i)));
        float bend=sign(p.z)*(.14+flap+.14*cos(t*8.+i)*smoothstep(.24,.6,abs(p.z)));
        mat2 beat=turn(-bend*joint.x);
        p.yz=beat*p.yz;n.yz=beat*n.yz;
        mat2 bank=turn(.25+.14*sin(a*2.));
        p.yz=bank*p.yz;n.yz=bank*n.yz;
        mat2 yaw=turn(a+1.5707963);
        p.xz=yaw*p.xz;n.xz=yaw*n.xz;
        p+=vec3(r*cos(a),3.3+mod(i*1.22,5.)+1.14*sin(a*2.+i),r*sin(a));
      #endif
      vPaint=vec4(pigment.rgb,pigment.a*255.);
      vWorld=(modelMatrix*vec4(p,1.)).xyz;
      vN=mat3(modelMatrix)*n;
      gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
    }`;
  const fragment = ATMO_GLSL_COMMON + PBR_SUN_SHADOW_GLSL + VEG_SHADOW_GLSL + VEG_LIGHT_GLSL + `
    varying vec3 vWorld,vN;
    varying vec4 vPaint;
    void main(){
      vec3 N=normalize(vN+vec3(0.,.00001,0.));
      vec3 V=normalize(cameraPosition-vWorld);
      if(dot(N,V)<0.)N=-N;
      vec3 albedo=vPaint.rgb;
      float kind=vPaint.a;
      #ifdef STONE
        vec2 uv=abs(N.y)>.72?vWorld.xz:vec2(dot(vWorld.xz,vec2(.84,.55)),vWorld.y);
        vec3 grain=texture2D(u_noiseTex,uv*.23).rgb;
        vec3 pores=texture2D(u_noiseTex,uv*1.8).rgb;
        albedo*=.48+.35*grain.r+.23*grain.b+.29*pores.g;
        if(kind<.5){
          float base=clamp((vWorld.y-1.)*.59,0.,1.);
          albedo*=mix(vec3(.71,.66,.54),vec3(1.),base);
        }
        if(kind>.5&&kind<2.5){
          bool roof=kind>1.5;
          vec2 st=uv*(roof?vec2(5.2,4.4):vec2(1.95,3.8));
          st.y+=(grain.g-.5)*.096;
          st.x+=mod(floor(st.y),2.)*.5;
          vec2 f=fract(st);
          float blend=1.-smoothstep(.18,1.2,length(fwidth(st)));
          vec2 edge=min(f,1.-f);
          float brick=smoothstep(.015,.08,min(edge.x,edge.y));
          float variation=texture2D(u_noiseTex,(floor(st)+.5)/64.).b;
          float tile=.7+.45*variation+.17*sin(f.x*6.28)-.32*smoothstep(.82,1.,f.y);
          albedo*=mix(1.,roof?tile:mix(.48,.74+.48*variation,brick),blend);
        }
      #endif
      vec3 L=normalize(u_lightDir);
      float shadow=vegShadow(vWorld+N*.092+L*.19);
      float light=max(0.,dot(L,N));
      #ifdef LEAF
        float detail=texture2D(u_noiseTex,vWorld.xy*.43+vWorld.zz*.6).g;
        if(detail<.26)discard;
        albedo*=.46+1.04*detail;
      #endif
      #ifdef FLOWERS
        vec3 fibre=texture2D(u_noiseTex,vWorld.xy*.82+vWorld.z*.6).rgb;
        albedo*=.54+fibre.r*.62+.23*fibre.b;
      #endif
      #ifdef MILL
        if(kind>3.5){
          float weave=texture2D(u_noiseTex,vWorld.xy*.95).r;
          albedo*=.79+weave*.22;
        }
      #endif
      #ifdef SHEEP
        vec2 woolUV=vWorld.xy+vec2(.63,.43)*vWorld.z;
        vec3 fiber=texture2D(u_noiseTex,woolUV*.54).rgb;
        vec3 curl=texture2D(u_noiseTex,woolUV*2.62).gbr;
        float coat=smoothstep(.09,.31,albedo.r);
        albedo*=mix(.78+.33*fiber.g,.46+fiber.b*.58+.52*curl.y,coat);
        N=normalize(N+(fiber+curl-1.)*.31*coat);
      #endif
      float thin=step(3.5,kind);
      light+=thin*.36*max(0.,dot(-L,N));
      vec3 lit=albedo*(u_sunColor*u_sunIntensity*shadow*light+hemiIrr(N))/3.141593;
      lit+=albedo*(u_mid*.28+u_bounce*.24);
      if(abs(kind-3.)<.25)lit+=vec3(2.3,1.02,.24)*u_lamps;
      gl_FragColor=vec4(applyAerial(lit,vWorld),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  const materials = new Map();
  function material(mode,depth) {
    const key=mode+depth;
    if(!materials.has(key)) materials.set(key,new THREE.ShaderMaterial({
      uniforms,defines:{[mode]:1},side:THREE.DoubleSide,colorWrite:!depth,vertexShader:vertex,
      fragmentShader:depth?'void main(){gl_FragColor=vec4(0.);}':fragment
    }));
    return materials.get(key);
  }

  // Coordinates in each construction patch are local, with +Z at the front door.
  function batch(x,y,z,yaw=0,solid=null) {
    const xyz=[], normals=[], paint=[], joints=[], idx=[];
    const joint=[0,0,0,0];
    function point(p,n,c,kind,shade) {
      if(!colours.has(c)) colours.set(c,new THREE.Color(c));
      const rgb=colours.get(c);
      xyz.push(...p); normals.push(...n); joints.push(...joint);
      paint.push(rgb.r*shade,rgb.g*shade,rgb.b*shade,kind);
    }
    function face(points,c,k=0,s=1) {
      const [a,b,d]=points,u=new V(...b).sub(new V(...a)),v=new V(...d).sub(new V(...a));
      // The first ring of a tapered crown may collapse to one vertex.
      if(u.lengthSq()<1e-12&&points.length===4)u.set(...points[3]).sub(new V(...a));
      const n=u.cross(v).normalize().toArray();
      const j=xyz.length/3;
      for(const p of points)point(p,n,c,k,s);
      idx.push(j,j+1,j+2);
      if(points.length===4)idx.push(j,j+2,j+3);
    }
    function box(a,b,d,w,h,l,c,k=0,shade=1) {
      // Only load-bearing volumes, not trim, roof tiles or moving parts.
      if(solid&&h>.75&&Math.max(w,l)>1.8&&Math.min(w,l)>.32)
        navigation.box(solid.x+a,solid.z+d,solid.y+b-h*.5,h,w,l);
      const u=w*.5,v=h*.5,t=l*.5;
      const p=[[-u,-v,-t],[u,-v,-t],[u,v,-t],[-u,v,-t],[-u,-v,t],[u,-v,t],[u,v,t],[-u,v,t]]
        .map(([i,j,m])=>[a+i,b+j,d+m]);
      for(const q of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[5,1,2,6],[3,7,6,2],[4,0,1,5]])
        face(q.map(i=>p[i]),c,k,shade);
    }
    function pole(a,b,r,r2,c,k=0,sides=7) {
      if(solid&&r>=.135&&b[1]-a[1]>1.35&&Math.hypot(b[0]-a[0],b[2]-a[2])<.7)
        navigation.trunk(solid.x+a[0],solid.z+a[2],solid.y+a[1],b[1]-a[1],r);
      const axis=new V(...b).sub(new V(...a)).normalize();
      const right=new V(0,1,0);
      if(Math.abs(axis.y)>.95)right.set(1,0,0);
      right.cross(axis).normalize();
      const up=new V().crossVectors(axis,right);
      function edge(p,R,i){
        const t=tau*i/sides;
        return new V(...p).addScaledVector(right,R*Math.cos(t)).addScaledVector(up,R*Math.sin(t)).toArray();
      }
      for(let i=0;i<sides;i++){
        face([edge(a,r,i),edge(a,r,i+1),edge(b,r2,i+1),edge(b,r2,i)],c,k);
        if(r2>.018)face([edge(b,r2,i),edge(b,r2,i+1),b],c,k);
      }
    }
    function oval(a,b,d,w,h,l,c,segments=9,rings=6,k=0,rough=0) {
      const base=xyz.length/3;
      for(let j=0;j<=rings;j++)for(let i=0;i<segments;i++){
        const phi=j*Math.PI/rings,t=i*tau/segments;
        const nx=Math.sin(phi)*Math.cos(t),ny=Math.cos(phi),nz=Math.sin(phi)*Math.sin(t);
        const scale=1+rough*(rnd()-.5);
        point([a+w*nx*scale,b+h*ny*scale,d+l*nz*scale],new V(nx/w,ny/h,nz/l).normalize().toArray(),c,k,(.86+ny*.14)*scale);
        if(j===0)continue;
        const u=base+(j-1)*segments+i,v=base+(j-1)*segments+(i+1)%segments;
        if(j>1)idx.push(u,v,u+segments);
        if(j<rings)idx.push(v,v+segments,u+segments);
      }
    }
    function finish(mode,range=240,cast=true,scale=1,padding=0,herd=null) {
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
      g.setAttribute('normal',new THREE.BufferAttribute(Int8Array.from(normals,v=>Math.round(v*127)),3,true));
      const rgba=Uint8Array.from(paint,(v,i)=>i%4===3?v:Math.min(255,Math.round(v*255)));
      g.setAttribute('pigment',new THREE.BufferAttribute(rgba,4,true));
      if(mode==='GULL'||mode==='SHEEP'||mode==='FLOWERS')g.setAttribute('joint',new THREE.Float32BufferAttribute(joints,4));
      g.setIndex(idx);
      if(mode==='PATCH')return g;
      if(mode==='STONE'){
        g.rotateY(yaw);g.translate(x,y,z);
        masonry[x<0?0:1].push(g);
        return;
      }
      if(herd)g.setAttribute('grazePhase',new THREE.InstancedBufferAttribute(new Float32Array(herd.map(sh=>sh[4])),1));
      g.computeBoundingSphere();g.boundingSphere.radius+=padding;
      install(g,mode,range,cast,x,y,z,yaw,scale,herd);
    }
    return {face,box,pole,oval,finish,joint};
  }

  function install(g,mode,range,cast,x=0,y=0,z=0,yaw=0,scale=1,herd=null){
    function add(to,depth){
      const mat=material(mode,depth);
      const m=herd?new THREE.InstancedMesh(g,mat,herd.length):new THREE.Mesh(g,mat);
      if(herd)herd.forEach(([a,b,heading,k],i)=>{
        const tr=new THREE.Matrix4().makeRotationY(heading);
        tr.scale(new V(k,k,k)).setPosition(a-x,shoreBed(a,b)-y,b-z);
        m.setMatrixAt(i,tr);
      });
      m.position.set(x,y,z);m.rotation.y=yaw;m.scale.setScalar(scale);
      m.updateMatrix();m.matrixAutoUpdate=false;to.add(m);return m;
    }
    const mesh=add(root,false);
    if(cast)add(casters,true);
    patches.push({mesh,limit:range*range});
  }

  // Keep one opaque building draw per neighbourhood, including the fences.
  function mergeStone(pieces,detached=false){
    const g=new THREE.BufferGeometry(),index=[];
    let offset=0;
    for(const geo of pieces){
      for(const i of geo.index.array)index.push(i+offset);
      offset+=geo.attributes.position.count;
    }
    for(const [name,att] of Object.entries(pieces[0].attributes)){
      const data=new att.array.constructor(offset*att.itemSize);
      let start=0;
      for(const geo of pieces){
        const a=geo.attributes[name].array;
        data.set(a,start);start+=a.length;
      }
      g.setAttribute(name,new THREE.BufferAttribute(data,att.itemSize,att.normalized));
    }
    g.setIndex(index);g.computeBoundingSphere();
    if(detached===true)return g;
    install(g,'STONE',280,true);
    pieces.length=0;
  }

  const lime=0xe2d8be, rock=0x988775, timber=0x573e2c, tile=0xb46243, trim=0xe9e3cc;
  function house(x,z,yaw,w,d,levels,wall,shutters,chapel=false,altitude=null) {
    const y=altitude??shoreBed(x,z),{face,box,pole,oval,finish}=batch(x,y,z,yaw);
    const h=levels*2.64+.32,half=w/2,front=d/2,peak=h+half*.45;
    navigation.box(x,z,y-.45,peak+.45,w+.29,d+.44,yaw,altitude===null?enabled:null);
    box(0,h/2,0,w,h,d,wall);
    box(0,.09,0,w+.13,.82,d+.13,rock,1);
    box(0,.49,0,w+.22,.10,d+.22,trim);
    for(const sign of [-1,1]){
      const f=front*sign;
      face([[-half,h,f],[half,h,f],[0,peak,f]],wall);
      const end=sign*(half+.32);
      face([[0,peak+.07,-front-.31],[0,peak+.07,front+.31],[end,h-.08,front+.31],[end,h-.08,-front-.31]],tile,2);
      box(end,h-.14,0,.16,.17,d+.65,timber);
      for(const side of [-1,1])pole([0,peak+.05,side*(front+.3)],[end,h-.09,side*(front+.3)],.082,.08,tile);
      for(let j=0;j<levels;j++){
        const b=1.61+j*2.64;
        for(const a of [-.304*w,.304*w]){
          box(a,b,f+sign*.035,.96,1.36,.11,trim);
          box(a,b,f+sign*.102,.76,1.16,.045,0x273537,3);
          box(a,b-.69,f+sign*.115,1.13,.12,.27,trim);
          box(a,b,f+sign*.14,.052,1.19,.065,timber);
          box(a,b+.14,f+sign*.14,.79,.06,.065,timber);
          for(const s of [-1,1]){
            box(a+s*.67,b,f+sign*.067,.38,1.21,.098,shutters);
            for(const q of [-.42,.42])box(a+s*.67,b+q,f+sign*.124,.38,.063,.04,shutters,0,.65);
          }
        }
        for(let i=-1;i<=1;i++){
          box(sign*(half+.03),b,i*d*.30,.11,1.35,1.03,trim);
          box(sign*(half+.1),b,i*d*.30,.06,1.14,.79,0x253536,3);
          box(sign*(half+.14),b,i*d*.30,.04,1.16,.06,timber);
        }
      }
    }
    pole([0,peak+.064,-front-.38],[0,peak+.064,front+.38],.116,.116,0xa45235);
    box(0,1.08,front+.07,1.42,2.34,.2,trim);
    box(0,1.03,front+.2,1.15,2.11,.13,timber);
    box(0,1.01,front+.28,.94,1.95,.04,shutters);
    for(let i=0;i<3;i++)box(0,.04-i*.09,front+.4+i*.25,1.84+i*.28,.23,.55,rock,1);
    if(chapel){
      const top=peak+2.85;
      for(const s of [-1,1])box(s*.64,peak+.85,front-.21,.39,3.5,.7,wall);
      box(0,top-.23,front-.21,1.68,.66,.7,wall);
      box(0,top+.14,front-.21,1.93,.23,.9,tile);
      box(0,peak+.64,front-.21,1.68,.28,.84,trim);
      pole([0,top-.54,front-.21],[0,top-1.28,front-.21],.11,.34,0x795338,0,12);
      oval(0,top-1.3,front-.21,.072,.14,.072,timber);
      box(0,top+.89,front-.2,.11,1.38,.11,timber);
      box(0,top+1.06,front-.2,.82,.105,.11,timber);
      oval(0,h+.15,front+.04,.5,.5,.09,0x324441,16,8,3);
    }else{
      box(-w*.26,peak-.32,-d*.26,.62,1.83,.69,wall,1);
      box(-w*.26,peak+.6,-d*.26,.78,.18,.84,tile);
      box(-w*.26,peak+.78,-d*.26,.53,.22,.60,0x493625);
    }
    if(altitude!==null){
      const g=finish('PATCH');
      g.rotateY(yaw);g.translate(x,y,z);
      return g;
    }
    finish('STONE');
  }

  function mill(x,z,yaw) {
    const y=shoreBed(x,z),h=8.3;
    const {box,pole,finish}=batch(x,y,z,yaw);
    navigation.trunk(x,z,y-.45,h+.45,2.86,enabled);
    pole([0,-.45,0],[0,h,0],2.83,2.04,0xe0d0b0,0,40);
    pole([0,-.5,0],[0,.95,0],2.91,2.77,rock,1,32);
    pole([0,.94,0],[0,1.04,0],2.81,2.81,trim,0,32);
    pole([0,h-.31,0],[0,h+.11,0],2.26,2.26,timber,0,32);
    pole([0,h+.12,0],[0,h+2.48,0],2.5,.08,0x834b36,2,32);
    pole([0,h+2.46,0],[0,h+2.88,0],.12,.04,timber);
    box(0,1.09,2.66,1.38,2.28,.25,trim);
    box(0,1.03,2.78,1.04,2.05,.13,0x234b52);
    for(let j=-2;j<=2;j++)box(j*.189,1.03,2.86,.175,1.98,.027,0x325351,0,1+rnd()*.17);
    box(0,2.27,2.65,1.74,.16,.56,timber);
    for(const sign of [-1,1])box(sign*.644,1.05,2.75,.125,2.3,.163,0xb3a07f);
    // A shallow timber gallery below the axle with projecting wooden brackets.
    for(let j=0;j<24;j++){
      const edge=(u,r,d)=>[r*Math.cos(tau*u/24),d,r*Math.sin(tau*u/24)];
      pole(edge(j,2.71,5),edge(j+1,2.71,5),.082,.082,timber,0,5);
      pole(edge(j,2.25,5),edge(j,2.77,5),.09,.09,timber,0,5);
      pole(edge(j,2.73,5),edge(j,2.73,5.9),.04,.04,timber,0,5);
      pole(edge(j,2.73,5.88),edge(j+1,2.73,5.88),.042,.042,timber,0,5);
      if(j%2===0)pole(edge(j,2.32,4.34),edge(j,2.71,5),.066,.065,timber,0,5);
    }
    for(const b of [.27,1.72])box(0,b,2.87,1.02,.069,.075,timber);
    box(0,.022,2.96,1.79,.18,.7,rock,1);
    for(const b of [4.25,6.53]){
      const f=2.91-b*.092;
      for(const sign of [-1,1]){
        box(0,b,f*sign,.62,1,.16,0x292626,3);
        box(0,b-.51,(f+.05)*sign,.85,.1,.23,trim);
        box(f*sign,b,0,.16,1,.62,0x282725,3);
        box((f+.05)*sign,b-.51,0,.23,.1,.85,trim);
      }
    }
    pole([0,h-.65,1.94],[0,h-.65,3.82],.18,.14,timber,0,12);
    finish('STONE');
    const wheel=batch(x+Math.sin(yaw)*3.34,y+h-.65,z+Math.cos(yaw)*3.34,yaw);
    for(let i=0;i<10;i++){
      const a=i*tau/10+.19,cs=Math.cos(a),sn=Math.sin(a);
      const sail=(r,s=0,b=0)=>[r*cs-s*sn,r*sn+s*cs,b];
      wheel.pole(sail(.06),sail(6.48),.073,.035,timber,0,5);
      wheel.pole(sail(6.46),[0,0,.73],.013,.013,timber,0,3);
      for(let j=0;j<4;j++){
        const u=1.23+j*1.23, v=u+1.235;
        const canvas=r=>sail(r,(r-1.2)*.31,-.28*Math.sin((r-1)*.5)-.17);
        wheel.face([sail(u),sail(v),canvas(v),canvas(u)],0xe4d9c2,4,.93-j*.062);
        if(j>0)wheel.pole(sail(u),canvas(u),.012,.011,0x987b59,0,3);
      }
      wheel.pole(sail(6.16,1.54,-.316),sail(6.45*Math.cos(tau/10),6.45*Math.sin(tau/10)),.018,.018,timber,0,3);
    }
    wheel.pole([0,0,-.17],[0,0,.83],.31,.134,timber,0,12);
    wheel.finish('MILL');
  }

  function cypresses(stands) {
    const {face,pole,finish}=batch(0,0,0);
    for(const [x,z,h] of stands){
      const y=shoreBed(x,z);
      navigation.trunk(x,z,y-.12,h,.21,enabled);
      pole([x,y-.12,z],[x,y+h*.73,z],.14,.05,0x534231);
      const radius=t=>h*.103*Math.pow(Math.sin(Math.PI*Math.pow(t,.72)),.67);
      const at=(t,a,r)=>[x+Math.cos(a)*r+.15*t,y+(.09+.91*t)*h,z+Math.sin(a)*r];
      const foliage=[0x344521,0x47532b,0x4c5a31,0x374825,0x666b39];
      for(let i=0;i<10;i++)for(let j=0;j<9;j++){
        const t=i/10,a=j*tau/9,r=radius(t),q=radius(t+.1);
        face([at(t,a,r),at(t,a+.7,r),at(t+.1,a+.7,q),at(t+.1,a,q)],foliage[j%3],4,.69);
      }
      for(let i=0;i<370;i++){
        const a=tau*rnd(),t=.015+rnd()*.91,r=radius(t);
        face([at(t,a-.19,r*.97),at(t,a+.22,r*1.02),
          at(t+.025+rnd()*.05,a+.15,r*(1.05+rnd()*.4))],foliage[Math.floor(rnd()*5)],4,.56+t*.5);
      }
    }
    finish('LEAF');
  }

  function field(cx,cz,rx,rz,count) {
    const {face,joint,finish}=batch(cx,0,cz);
    // Folded leaves and flower heads in clusters. One wind weight at the tips.
    for(let i=0;i<count;i++){
      const a=tau*rnd(),r=Math.sqrt(rnd()),x=Math.cos(a)*rx*r,z=Math.sin(a)*rz*r;
      const u=cx+x,v=cz+z,y=shoreBed(u,v)-.018;
      if(y<.31 || (u>20&&v>38&&Math.abs(u-34-(v-37)*.32-1.3*Math.sin((v-37)*.26))<.83))continue;
      joint[1]=y;
      // Old four-triangle grass tufts are now native Golden Line clumps.
      // Keep flower positions stable by consuming the former tuft seed slots.
      rnd();
      for(let j=0;j<12;j++)rnd();
      if(i%4)continue;
      const h=.36+rnd()*.38,bx=x+.088*Math.sin(a),bz=z+.075*Math.cos(a);
      face([[x-.004,y,z],[x+.004,y,z],[bx+.002,y+h,bz],[bx-.002,y+h,bz]],0x697339,4);
      const lavender=Math.sin(u*1.6)+Math.sin(v*2.18)>.52;
      const colour=lavender?0x9676bd:(rnd()<.60?0xbb3518:0xead4ac);
      const b=lavender ? .026 : .045;
      for(let j=0;j<5;j++){
        const f=tau*j/5,dx=Math.cos(f)*b,dz=Math.sin(f)*b;
        const t=y+h+(lavender ? j*.026 : 0);
        const lift=.033+rnd()*.022;
        face([[bx,t,bz],[bx+dx-dz*.72,t+lift*.6,bz+dz+dx*.72],
          [bx+dx*1.32,t+lift,bz+dz*1.32],[bx+dx+dz*.72,t+lift*.75,bz+dz-dx*.72]],colour,4);
      }
      if(!lavender)face([[bx-.021,y+h+.03,bz-.02],[bx+.024,y+h+.03,bz-.01],[bx,y+h+.033,bz+.025]],0xe0a13a,4);
    }
    finish('FLOWERS',40,false,1,.13);
  }

  function fence(points) {
    const {pole,finish}=batch(0,0,0);
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[a,b]=points[i];
      const steps=Math.ceil(Math.hypot(a-x,b-z)/2.25);
      let prev;
      for(let n=0;n<=steps;n++){
        const u=x+(a-x)*n/steps,v=z+(b-z)*n/steps,y=shoreBed(u,v);
        const post=[u,y,v];
        pole([u,y-.08,v],[u+.05*rnd(),y+1.02+rnd()*.16,v],.071,.059,0x73513b,0,5);
        if(prev) for(const h of [.42,.86])
          pole([prev[0],prev[1]+h,prev[2]],[u,y+h,v],.044,.047,0x876043,0,5);
        prev=post;
      }
    }
    finish('STONE',125);
  }

  function sheep(herd) {
    const [x,z]=herd[0];
    const {oval,pole,finish,joint}=batch(x,shoreBed(x,z),z);
    const wool=x<0?0xafa18c:0xdfd1b3,skin=0x534134;
    for(const front of [-1,1])for(const side of [-1,1]){
      const u=front*.33+side*.038,v=side*.145;
      pole([u,.59,v],[u-.034,.25,v],.095,.057,wool,0,6);
      pole([u-.034,.25,v],[u+.02,.038,v],.048,.036,skin,0,6);
      oval(u+.044,.034,v,.075,.056,.05,0x352e2a,6,4);
    }
    oval(-.03,.66,0,.59,.354,.336,wool,20,14,0,.069);
    oval(-.564,.62,0,.099,.19,.102,wool,7,5);
    for(let i=0;i<58;i++){
      const u=rnd()*.81-.43,a=tau*rnd(),r=.29*Math.sqrt(1-(u/.66)**2);
      oval(u,.67+r*.97*Math.cos(a),r*.96*Math.sin(a),.125,.088,.079,wool,6,4,0,.13);
    }
    joint[0]=.28;joint[1]=.69;joint[3]=1;
    oval(.43,.781,0,.245,.231,.223,wool);
    oval(.638,.838,0,.214,.169,.154,skin);
    oval(.784,.76,0,.141,.108,.116,0x674d3b,13,8);
    oval(.901,.759,0,.043,.047,.079,0x2c211d,10,6);
    oval(.868,.705,0,.046,.009,.077,0x281f19,8,4);
    oval(.598,.956,0,.167,.106,.161,wool);
    for(const side of [-1,1]){
      pole([.54,.9,.11*side],[.46,.84,.286*side],.066,.019,skin,0,8);
      oval(.492,.871,.221*side,.052,.033,.091,0x61463b,8,4);
      oval(.708,.871,.157*side,.008,.008,.005,0xdfd6c1,5,3);
      oval(.692,.862,.142*side,.032,.03,.019,0x18120d,6,4);
    }
    finish('SHEEP',94,true,1,.48,herd);
  }

  function gulls(x,z,count) {
    const {oval,face,joint,finish}=batch(x,0,z);
    for(let i=0;i<count;i++){
      joint[3]=i+.23;
      joint[0]=0;
      oval(0,0,0,.245,.075,.074,0xeae7de,8,5);
      oval(.182,.058,0,.087,.073,.072,0xfaf5e9,8,5);
      oval(.282,.052,0,.065,.017,.021,0xd49233,5,3);
      for(const side of [-1,1])oval(.211,.078,.065*side,.011,.011,.007,0x231a13,5,3);
      face([[-.13,.014,-.057],[-.36,.044,-.12],[-.35,.045,.12],[-.13,.015,.057]],0xe6e6dc,4);
      joint[0]=1;
      for(const s of [-1,1]){
        const profile=[[.052,.02,.09,-.129],[.245,.071,.084,-.112],[.4,.054,.119,-.073],
          [.514,.031,.049,-.137],[.611,.003,-.038,-.157],[.714,-.017,-.178,-.198]];
        for(let j=1;j<profile.length;j++){
          const [a,b,c,d]=profile[j-1],[e,f,g,h]=profile[j];
          face([[c,b,a*s],[g,f,e*s],[h,f-.02,e*s],[d,b-.02,a*s]],j>3?0x343c43:0xcbd1d4,4);
          face([[d,b-.02,a*s],[h,f-.02,e*s],[h-.033,f-.026,e*s],[d-.043,b-.026,a*s]],0xf2efe4,4);
        }
      }
    }
    finish('GULL',180,false,1,29);
  }

  function build(){
    mill(34,37,.47);
    house(24,43,.48,6.3,5,1,0xe6d4b2,0x335955);
    house(25,52,.76,6.6,5.75,2,0xd5ac80,0x4a5141);
    house(48,32,-.56,6,5,1,0xe1d2be,0x3c5c67);
    house(-28,34,.31,6.8,10,2,lime,0x284546,true);
    house(-38,38,.12,6.9,6,2,0xdfae82,0x475e54);
    house(-45,44,.65,7.75,5.8,1,0xe6d8bf,0x285962);
    house(-34,51,-.62,5.5,6.7,1,0xcfa479,0x38524a);
    cypresses([[28,39,8.9],[26,38,6.5],[30.8,33,6.4],[40,34,7.5],[42,34,5.3],
      [50,39,8.7],[29,50,7.95],[23,47,5.4]]);
    cypresses([[-34,36,7],[-35,34,8.7],[-23,37,6.55],[-21.6,36,5.65],[-39,45,8.6],[-32,44,5.7]]);
    fence([[29,55],[30,47],[32,43],[36,42]]);
    fence([[39,41],[46,40],[50,44],[53,53]]);
    fence([[-47,49],[-39,46],[-32,45],[-29,44]]);
    field(36,47,8,8,1700);
    field(44,49,6.8,9,1300);
    field(30,41,5,5,620);
    field(-27,44,9,7,1680);
    field(-21,50,6,5,830);
    field(1,29,6,6,510);
    masonry.forEach(group=>mergeStone(group));
    sheep([[38.15,46.1,-.28,1.12,4.24],[39.8,44.8,2.73,.97,1.1],[36.9,46.8,-.66,.69,1.8],
      [41.1,43.65,.5,1.11,5.25],[34.6,48.9,2.54,.98,2.3]]);
    sheep([[-30,42.6,1.3,1,.51],[-32,41,-.35,.82,5.4]]);
    gulls(1,-9,14);gulls(-45,-124,11);gulls(31,21,8);
    scene.add(root);shadowScene.add(casters);
  }

  const wildlife=createWildlife({root,depth:casters,noiseTex,shadowUniforms,weather,canvas:document.getElementById('gl')});
  const enabled={value:0};
  function enable(on) {
    if(Boolean(enabled.value)===on)return;
    if(on&&!patches.length)build();
    root.visible=casters.visible=on;
    wildlife.set(on);
    enabled.value=Number(on);
    document.getElementById('withLife').checked=on;
    rebake();
  }
  function update(camera,dt,visitor) {
    if(!enabled.value)return;
    motion.value+=dt;wind.value+=dt*weather.wind;
    // Follow the lead bird on its analytic orbit, retaining the user's orbit and zoom.
    if(FW.view==='gulls'){
      const i=.23, r=10+i*3.34, a=motion.value*(.24+.025*Math.sin(i*9))+i*2.4;
      orbit.state.target.set(1+r*Math.cos(a),3.3+i*1.22+1.14*Math.sin(a*2+i),-9+r*Math.sin(a));
      orbit.apply();
    }
    wildlife.update(camera,dt,visitor);
    for(const {mesh,limit} of patches){
      mesh.visible=camera.position.distanceToSquared(mesh.position)<limit;
    }
  }
  return {enable,enabled,update,wildlife,builders:{navigation,batch,house,mergeStone,material}};
}
