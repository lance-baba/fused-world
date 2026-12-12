// Bottle Sea (the supplied single-file edition, lines 1428–1753), ported from
// WGSL to WebGL2. World coordinates and daylight belong to the fused scene.
// The random seeds, directional JONSWAP spectrum, swell and band limits match
// a9 through f9. +Z in the host and +Z in the spectrum have the same sign.
const BS_BANDS=[[283,.0001,.55],[61,.55,2.4],[13.7,2.4,80]];
function bottleSpectrum(n){
  const tau=Math.PI*2,g=9.81,speed=7.6,fetch=9e4;
  const alpha=.076*(speed**2/(fetch*g))**.22, peak=22*(g*g/(speed*fetch))**(1/3);
  const swell=Math.sqrt(tau*g/78), sigma=swell*.08;
  const energy=(.85/4)**2/(sigma*Math.sqrt(tau)), weights=new Map();
  function spread(power){
    if(!weights.has(power)){
      let w=0;
      for(let i=0;i<64;i++)w+=Math.abs(Math.cos(((i+.5)/64-.5)*Math.PI))**(2*power);
      weights.set(power,64/(tau*w));
    }
    return weights.get(power);
  }
  function random(x,z,seed){
    let a=Math.imul(x,374761393)^Math.imul(z,668265263)^Math.imul(seed,0x7fffffff);
    a=Math.imul(a^a>>>13,0x4bf19f61);
    return ((a^a>>>16)>>>0)/4294967296;
  }
  function density(k,theta){
    const w=Math.sqrt(g*k),r=w/peak,b=w<=peak?.07:.09;
    const boost=Math.exp(-((r-1)**2)/(2*b*b));
    const spec=alpha*g*g/w**5*Math.exp(-1.25/r**4)*3.3**boost;
    const width=Math.max(.7,Math.min(16,r<1?10*r**4:10*r**-2.2));
    const wind=spread(Math.round(width*4)/4)*Math.abs(Math.cos((theta-Math.atan2(-.62,.78))*.5))**(2*width);
    const deep=energy*Math.exp(-((w-swell)**2)/(2*sigma*sigma))*spread(28)*Math.cos((theta-Math.atan2(-.88,.47))*.5)**56;
    return (spec*wind*Math.exp(-((k*.018)**2))+deep)*g/(2*w*k);
  }
  const data=new Float32Array(3*n*n*4);
  BS_BANDS.forEach(([length,low,high],band)=>{
    const dk=tau/length;
    for(let y=1;y<n;y++)for(let x=1;x<n;x++){
      const u=x-n/2,v=y-n/2,k=dk*Math.hypot(u,v);
      if(k<low||k>=high)continue;
      const m=Math.max(1e-7,random(u,v,band*2+1)),a=tau*random(v,u,band*2+2);
      const h=.5*dk*Math.sqrt(-2*Math.log(m)*density(k,Math.atan2(v,u)));
      const i=(y*3*n+band*n+x)*4,j=((n-y)*3*n+band*n+n-x)*4;
      data[i]=data[j+2]=h*Math.cos(a);
      data[i+1]=h*Math.sin(a);data[j+3]=-data[i+1];
    }
  });
  const tex=new THREE.DataTexture(data,n*3,n,THREE.RGBAFormat,THREE.FloatType);
  tex.magFilter=tex.minFilter=THREE.NearestFilter;tex.needsUpdate=true;
  return tex;
}

// All three cascades share the same Stockham butterfly pass. Two complex pairs
// per texel carry displacement, slopes and the derivatives of horizontal chop.
function bottleFFT(renderer,n=128){
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const nearest={depthBuffer:false,stencilBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,
    type:renderer.extensions.has('EXT_color_buffer_float')?THREE.FloatType:THREE.HalfFloatType};
  const filtered={depthBuffer:false,stencilBuffer:false,type:THREE.HalfFloatType,generateMipmaps:true,
    minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping};
  const pair=[0,1].map(()=>new THREE.WebGLRenderTarget(3*n,2*n,nearest));
  const fields=BS_BANDS.map(()=>new THREE.WebGLRenderTarget(n,n,{...filtered,count:2}));
  const history=[0,1].map(()=>new THREE.WebGLRenderTarget(n,n,filtered));
  const uniforms={h0:{value:bottleSpectrum(n)},t:{value:0},src:{value:null},ns:{value:1},vertical:{value:false},
    band:{value:0},dt:{value:0},prev:{value:null},resetFoam:{value:true}};
  fields.forEach((rt,i)=>{uniforms['d'+i]={value:rt.textures[0]};uniforms['s'+i]={value:rt.textures[1]}});
  function material(fragmentShader){
    return new THREE.ShaderMaterial({uniforms,defines:{SIZE:n},depthWrite:false,depthTest:false,toneMapped:false,
      vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader});
  }
  const evolve=material(`
    uniform sampler2D h0;
    uniform float t;
    void main(){
      ivec2 px=ivec2(gl_FragCoord.xy),q=px%SIZE;
      float len=px.x<SIZE?283.:(px.x<2*SIZE?61.:13.7);
      vec2 k=vec2(q-SIZE/2)*(6.28318530718/len);
      float km=length(k);
      if(km<1e-6){gl_FragColor=vec4(0.);return;}
      float phase=sqrt(9.81*km)*t,c=cos(phase),s=sin(phase);
      vec4 a=texelFetch(h0,ivec2(px.x,q.y),0);
      vec2 h=vec2((a.x+a.z)*c+(a.y-a.w)*s,(a.y+a.w)*c+(a.z-a.x)*s);
      vec2 ih=vec2(-h.y,h.x);
      if(px.y<SIZE){
        vec2 dx=ih*(k.x/km),dz=ih*(k.y/km),dzdx=-h*(k.x*k.y/km);
        gl_FragColor=vec4(dx.x-dz.y,dx.y+dz.x,h.x-dzdx.y,h.y+dzdx.x);
      }else{
        vec2 sx=ih*k.x,sz=ih*k.y,xx=-h*(k.x*k.x/km),zz=-h*(k.y*k.y/km);
        gl_FragColor=vec4(sx.x-sz.y,sx.y+sz.x,xx.x-zz.y,xx.y+zz.x);
      }
    }`);
  const butterfly=material(`
    uniform sampler2D src;
    uniform int ns;
    uniform bool vertical;
    void main(){
      ivec2 p=ivec2(gl_FragCoord.xy),axis=vertical?ivec2(0,1):ivec2(1,0);
      int j=(vertical?p.y:p.x)%SIZE,m=j%(2*ns),k=m%ns;
      ivec2 offset=p+axis*((j/(2*ns))*ns+k-j);
      vec4 u=texelFetch(src,offset,0),v=texelFetch(src,offset+axis*(SIZE/2),0);
      float angle=3.14159265359*float(k)/float(ns);
      vec4 twiddle=cos(angle)*v+sin(angle)*v.yxwz*vec4(-1.,1.,-1.,1.);
      gl_FragColor=u+(m<ns?twiddle:-twiddle);
    }`);
  const unpack=material(`
    uniform int band;
    uniform sampler2D src;
    layout(location=1) out vec4 slope;
    void main(){
      ivec2 p=ivec2(gl_FragCoord.xy);
      float signFlip=((p.x+p.y)&1)==1?-1.:1.;
      p.x+=band*SIZE;
      vec4 a=texelFetch(src,p,0)*signFlip;
      vec4 b=texelFetch(src,p+ivec2(0,SIZE),0)*signFlip;
      const float chop=.92;
      float jxz=a.w*chop;
      gl_FragColor=vec4(a.x*chop,a.z,a.y*chop,(1.+b.z*chop)*(1.+b.w*chop)-jxz*jxz);
      slope=vec4(b.xy,b.zw*chop);
    }`);
  const foam=material(`
    uniform sampler2D d0,d1,d2,prev;
    uniform float dt;
    uniform bool resetFoam;
    void main(){
      ivec2 p=ivec2(gl_FragCoord.xy);
      vec3 j=vec3(texelFetch(d0,p,0).a,texelFetch(d1,p,0).a,texelFetch(d2,p,0).a);
      vec3 old=resetFoam?j:texelFetch(prev,p,0).rgb;
      gl_FragColor=vec4(min(j,old+vec3(dt*.42)/max(j,vec3(.5))),1.);
    }`);
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),evolve);
  quad.frustumCulled=false;scene.add(quad);
  function draw(mat,target){
    quad.material=mat;renderer.setRenderTarget(target);renderer.render(scene,camera);
  }
  const foamT={value:null};
  let side=0,last=null;
  function step(t){
    const oldTarget=renderer.getRenderTarget(),clear=renderer.autoClear;
    renderer.autoClear=false;
    try{
      uniforms.t.value=t;
      draw(evolve,pair[0]);
      let swap=0;
      for(const vertical of [false,true])for(let stride=1;stride<n;stride*=2){
        uniforms.src.value=pair[swap].texture;
        uniforms.ns.value=stride;uniforms.vertical.value=vertical;
        draw(butterfly,pair[swap^=1]);
      }
      uniforms.src.value=pair[swap].texture;
      for(let b=0;b<3;b++){uniforms.band.value=b;draw(unpack,fields[b])}
      uniforms.resetFoam.value=last===null||t<last||t-last>.25;
      uniforms.dt.value=last===null?0:t-last;
      uniforms.prev.value=history[side].texture;
      draw(foam,history[side^=1]);foamT.value=history[side].texture;
      last=t;
    }finally{renderer.autoClear=clear;renderer.setRenderTarget(oldTarget)}
  }
  return {step,fields,foamT,uniforms};
}

// Rebuild Bottle Sea's coastAt channels in fused world metres. Project the
// actual SDF mesh, then compute a signed distance on both sides of the shore.
function bottleCoast(island){
  const n=512,cell=.75,count=n*n;
  const height=new Float32Array(count).fill(-40),dist=new Float32Array(count);
  for(const mesh of island.group.children){
    const g=mesh.geometry,xyz=g.attributes.position.array,ix=g.index.array;
    const p=new Float32Array(xyz.length);
    for(let j=0;j<xyz.length;j+=3){
      p[j]=(xyz[j]*mesh.scale.x+mesh.position.x+192)/cell-.5;
      p[j+1]=xyz[j+1]*mesh.scale.y+mesh.position.y;
      p[j+2]=(xyz[j+2]*mesh.scale.z+mesh.position.z+320)/cell-.5;
    }
    for(let j=0;j<ix.length;j+=3){
      const a=ix[j]*3,b=ix[j+1]*3,c=ix[j+2]*3;
      const x=p[a],z=p[a+2],bx=p[b]-x,bz=p[b+2]-z,cx=p[c]-x,cz=p[c+2]-z;
      const det=bx*cz-bz*cx;
      if(Math.abs(det)<1e-8)continue;
      const x0=Math.max(0,Math.ceil(Math.min(x,p[b],p[c]))),x1=Math.min(n-1,Math.max(x,p[b],p[c]));
      const z0=Math.max(0,Math.ceil(Math.min(z,p[b+2],p[c+2]))),z1=Math.min(n-1,Math.max(z,p[b+2],p[c+2]));
      for(let v=z0;v<=z1;v++)for(let u=x0;u<=x1;u++){
        const s=((u-x)*cz-(v-z)*cx)/det,t=(bx*(v-z)-bz*(u-x))/det;
        if(s<0||t<0||s+t>1)continue;
        const k=v*n+u;
        height[k]=Math.max(height[k],p[a+1]*(1-s-t)+p[b+1]*s+p[c+1]*t);
      }
    }
  }
  for(let i=0;i<count;i++){
    const wet=height[i]<0;
    dist[i]=(i%n&&wet!==(height[i-1]<0))||(i>=n&&wet!==(height[i-n]<0))?.5:512;
  }
  for(const step of [1,-1]){
    const lo=step>0?n:count-n-1,hi=step>0?count: -1;
    for(let i=lo;i!==hi;i+=step){
      if(i%n===0||i%n===n-1)continue;
      const j=i-step*n;
      dist[i]=Math.min(dist[i],dist[i-step]+1,dist[j]+1,dist[j+1]+1.4142,dist[j-1]+1.4142);
    }
  }
  const bytes=new Uint8Array(count*4);
  for(let i=0;i<count;i++){
    const d=dist[i]*cell*(height[i]<0?1:-1);
    const h=Math.max(height[i],-.54*Math.abs(d));
    bytes[i*4]=clamp(Math.round(80+4*h),0,255);
    bytes[i*4+1]=clamp(Math.round(32+2*d),0,255);
    bytes[i*4+2]=clamp(255-6*d,0,255);
    bytes[i*4+3]=clamp(182+5*d,132,255);
  }
  const tex=new THREE.DataTexture(bytes,n,n,THREE.RGBAFormat);
  tex.minFilter=tex.magFilter=THREE.LinearFilter;tex.needsUpdate=true;
  return tex;
}

const BS_BEACH=`
  // The beach, sheet of water and foam use one clock and one elevation.
  // s increases seaward, so the wave moves up the 1:25 beach.
  float swashHeight(vec2 p,float s,float seconds){
    float along=.78*sin(.43*p.x+.34*seconds)+.41*sin(1.19*p.x-.26*seconds);
    float q=seconds*1.26+.35*s+along+.4*sin(.39*seconds+.24*p.x);
    return .031+.057*sin(q)+.012*sin(q*2.-.8)+.014*sin(p.x*2.87+.59*seconds);
  }
  float sandReach(vec2 p){
    return (1.-smoothstep(115.,155.,abs(p.x)))*smoothstep(-8.,6.,p.y)*(1.-smoothstep(24.,38.,p.y));
  }
  float backshore(vec2 p){
    // The original beach plane extended for kilometres beyond the meadow.
    // Keep all existing tree locations on dry land, rounding only its outer rim.
    float u=abs(p.x+8.*sin(.055*p.y)+7.*sin(.09*p.y))-163.;
    float v=p.y-163.+12.*sin(.037*p.x)+4.*cos(.124*p.x);
    return length(max(vec2(u,v),0.))+min(max(u,v),0.)-44.;
  }
`;
const BS_COAST=BS_BEACH+`
  uniform sampler2D coast,upland;
  uniform float withLand;
  uniform float t;
  uniform vec3 amp,bather;
  const vec3 L=vec3(283.,61.,13.7);
  vec4 coastAt(vec2 p){
    vec2 uv=(p+vec2(192.,320.))/384.;
    vec4 q=textureLod(coast,uv,0.);
    float edge=max(abs(uv.x-.5),abs(uv.y-.5));
    q.xy=(q.xy*255.-vec2(80.,32.))*vec2(.25,.5);
    q=mix(q,vec4(-40.,240.,0.,1.),smoothstep(.445,.5,edge));
    // Follow the NSO beach height profile up to the dry backshore.
    float s=15.+3.*sin(.035*p.x)+1.1*sin(.11*p.x)-2.*sin(.07*p.x)-p.y;
    s=max(s,backshore(p));
    float depth=s*.04+max(s-46.,0.)*.225;
    vec4 water=vec4(max(-depth,q.x),min(s,q.y),q.z,q.a);
    if(withLand>.5 && p.y>67. && p.y<821. && abs(p.x)<630.){
      vec3 h=textureLod(upland,(p+vec2(641.,-63.))/vec2(1280.,768.),0.).rga*255.;
      float blend=smoothstep(67.,114.,p.y)*(1.-smoothstep(770.,821.,p.y))*(1.-smoothstep(573.,630.,abs(p.x)));
      float d=(h.x-100.)/1.65;
      float bed=(h.y-64.)/3.;
      water.x=max(water.x,mix(-40.,bed,blend*(1.-smoothstep(49.,88.,d))));
      water.y=min(water.y,mix(water.y,d,blend*(1.-smoothstep(49.,91.,d))));
      water.a*=mix(1.,h.z/255.,blend);
    }
    return water;
  }
  float beachPhase(vec2 p,float shore){
    return shore*.74+t*1.32+sin(p.x*.19+t*.18)*1.6+sin(p.y*.23-t*.13)*1.4;
  }
`;

// The polar mesh has no camera-yaw seam. Keep its angular lattice fixed when
// turning, and sample displacement in world space with a continuous LOD.
function bottleGrid(){
  const rows=220,cols=256,xyz=[],idx=[];
  const radius=i=>{const f=i/rows;return 26*f+1.55*Math.expm1(f*f*6.4+f*3.4)};
  for(let i=0;i<=rows;i++){
    const d=radius(i),spacing=Math.max((radius(i+1)-radius(i-1))*.5,d*Math.PI*2/cols);
    for(let j=0;j<cols;j++){
      const a=j*Math.PI*2/cols;
      xyz.push(d*Math.sin(a),spacing,-d*Math.cos(a));
      if(i){
        const k=i*cols+j,h=i*cols+(j+1)%cols;
        if(i>1)idx.push(k-cols,h-cols,k);
        idx.push(k,h-cols,h);
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));g.setIndex(idx);
  return g;
}

const BS_VERTEX=BS_COAST+`
  uniform sampler2D d0,d1,d2;
  varying vec2 base;
  varying vec3 vWorld;
  void main(){
    float spacing=position.y;
    base=cameraPosition.xz+position.xz;
    vec4 c=coastAt(base);
    float damp=mix(.28,1.,smoothstep(0.,55.,c.y))*c.a;
    vec3 lod=max(log2(spacing*128./L)+.3,vec3(0.));
    vec3 p=vec3(0.);
    p+=textureLod(d0,base/L.x,lod.x).xyz*amp.x*damp;
    p+=textureLod(d1,base/L.y,lod.y).xyz*amp.y*mix(c.a,damp,.6);
    p+=textureLod(d2,base/L.z,lod.z).xyz*amp.z*(1.-smoothstep(.5,2.,spacing))*c.a;
    // Coarse camera-relative rings must not interpolate a deep landward
    // skirt into visible water. Flatten unresolved geometry at the beach.
    float detail=1.-smoothstep(.48,3.2,spacing);
    float wash=.032+.084*sin(beachPhase(base,c.y));
    p.y+=wash*(1.-smoothstep(.5,9.,c.y))*c.a;
    p*=smoothstep(-4.,0.,c.y)*mix(detail,1.,smoothstep(1.,32.,c.y));
    if(withLand>.5 && abs(c.y)<10. && base.y>0. && base.y<36.){
      float apron=sandReach(base)*(1.-smoothstep(.35,6.,c.y))*detail;
      // Fade out FFT chop before it can cut disconnected holes in the film.
      p=mix(p,vec3(0.,swashHeight(base,c.y,t),0.),apron);
    }
    if(bather.z>0.){
      float r=length(base-bather.xy);
      p*=smoothstep(.36,2.65,r);
      p.y+=.026*sin(12.*r-6.*t)*exp(-r*1.4);
    }
    p.xz+=base;
    vWorld=p;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`;

function bottleWaterShader(){
  return ATMO_GLSL_COMMON+PBR_SUN_SHADOW_GLSL+VEG_SHADOW_GLSL+HILL_SHADOW+BS_COAST+`
  uniform sampler2D s0,s1,s2,foamT,froth,sky,shoalMap;
  uniform vec3 shoalSite,tapWave,stepA,stepB;
  // xy is a planted foot in world space, z its impact time. The ring
  // stays behind as the walker moves and dies away before the next stride.
  vec2 wakeSlope(vec3 stepAt,vec2 p){
    float age=t-stepAt.z;
    if(age<0.||age>1.05)return vec2(0.);
    vec2 delta=p-stepAt.xy;
    float r=length(delta),front=r-.074-age*1.27;
    return delta/max(r,.04)*sin(front*34.)*exp(-front*front*42.)
      *(.24*(1.-smoothstep(.04,1.05,age)));
  }
  varying vec2 base;
  varying vec3 vWorld;
  void main(){
    vec3 wp=vWorld,toEye=cameraPosition-wp;
    float dist=length(toEye),near=1.-smoothstep(60.,420.,dist);
    vec3 V=toEye/dist;
    vec3 sun=normalize(u_lightDir);
    vec3 sunCol=u_sunColor*u_sunIntensity*.53;
    vec3 skyAmb=u_hemiSky*.52+u_mid*.42;
    float golden=1.-smoothstep(.01,.42,sun.y);
    vec4 c=coastAt(wp.xz);
    float shore=c.y,damp=mix(.35,1.,smoothstep(0.,55.,shore))*c.a;
    float metre=max(length(dFdx(wp.xz)),length(dFdy(wp.xz)));
    float farAA=smoothstep(.12,1.15,metre);
    float wind=.18+.82*c.a;
    vec4 g0=texture2D(s0,base/L.x)*(amp.x*damp);
    vec4 g1=texture2D(s1,base/L.y)*(amp.y*mix(c.a,damp,.6));
    vec4 g2=texture2D(s2,base/L.z)*(amp.z*wind*(1.-.9*farAA));
    g1*=1.-.44*farAA;
    vec2 ru=base*.062+vec2(t*.021,-t*.016);
    float r0=texture2D(u_noiseTex,ru).a;
    float rx=texture2D(u_noiseTex,ru+vec2(.006,0.)).a;
    float rz=texture2D(u_noiseTex,ru+vec2(0.,.006)).a;
    vec2 ripple=vec2(rx-r0,rz-r0)*.58*(1.-smoothstep(20.,140.,dist))*wind*(1.-farAA);
    vec2 sl=(g0.xy+g1.xy+g2.xy+ripple)/max(vec2(1.)+g0.zw+g1.zw+g2.zw,vec2(.35));
    float f0=texture2D(foamT,base/L.x).r,f1=texture2D(foamT,base/L.y).g;
    vec2 drift=vec2(t*.011,-t*.008);
    float lace3=texture2D(u_noiseTex,base*.013+drift*.5).r;
    vec2 stir=g0.xy*.05+g1.xy*.018;
    vec4 wa=texture2D(froth,base*.037+drift*.6+stir);
    vec2 ub=base*.131-drift*1.7+stir*2.6;
    vec4 wb=texture2D(froth,ub),wx=texture2D(froth,ub+vec2(.014,0.)),wz=texture2D(froth,ub+vec2(0.,.014));
    if(shoalSite.z>0. && tapWave.z<2.4){
      vec2 delta=wp.xz-tapWave.xy;
      float radius=length(delta),wave=radius-tapWave.z*1.68;
      sl+=delta/max(radius,.02)*sin(wave*27.)*exp(-wave*wave*10.)*.12*(1.-tapWave.z/2.4);
    }
    if(bather.z>0.){
      vec2 offset=wp.xz-bather.xy;
      float r=length(offset);
      sl+=offset/max(.1,r)*cos(12.*r-6.*t)*.16*exp(-r*1.4);
    }
    float beach=withLand*sandReach(wp.xz)*(1.-smoothstep(1.,6.,shore))*(1.-smoothstep(28.,62.,dist));
    float flood=max(0.,wp.y-c.x);
    float film=beach*(1.-smoothstep(.012,.15,flood));
    sl=mix(sl,sl*.13+vec2(.014*sin(wp.x*2.87+t*.59),.012*cos(shore*.35+t*1.26)),film);
    if(dist<14. && (t-stepA.z<1.05||t-stepB.z<1.05)){
      sl+=(wakeSlope(stepA,wp.xz)+wakeSlope(stepB,wp.xz))*smoothstep(.001,.041,flood);
    }
    vec3 N=normalize(vec3(-sl.x,1.,-sl.y));
    float NoV=dot(N,V);
    if(NoV<.02){N=normalize(N+V*(.02-NoV));NoV=max(dot(N,V),.02);}
    float alpha=sqrt(.0016+.014*farAA+.012*smoothstep(15.,350.,dist)+.03*smoothstep(350.,2600.,dist));
    float shadow=vegShadow(wp+vec3(0.,.6,0.));
    if(withLand>.5 && wp.z>160. && shore<85.)shadow*=hillLight(wp+vec3(0.,.4,0.));
    vec3 R=reflect(-V,N);
    R.y=abs(R.y)+.012;
    R=normalize(R);
    vec3 refl=textureLod(sky,vec2(atan(R.x,-R.z)/6.2831853+.5,.2+.8*pow(R.y,.62)),alpha*14.).rgb;
    if(shore<150.){
      float reach=1.5;
      for(int i=0;i<11;i++){
        vec3 q=wp+R*reach;
        vec4 cq=coastAt(q.xz);
        if(cq.x>1.&&q.y<cq.x-1.){
          vec3 rock=mix(vec3(.3,.19,.09),vec3(.1,.1,.045),smoothstep(cq.x-7.,cq.x,q.y));
          float hit=smoothstep(.0,2.2,cq.x-q.y-1.);
          refl=mix(refl,rock*(skyAmb*.8+sunCol*.2),hit);
          if(hit>.93)break;
        }
        reach*=1.44;
      }
    }
    float F = 0.02 + 0.98 * pow(max(0.,1.0 - NoV), 5.0);
    F = F / (1.0 + alpha * 2.2);

    // light going into the water and coming back: sand through turquoise, deep blue offshore
    vec3 T = refract(-V, N, 0.75);
    float depth = max(-c.x, 0.4);
    depth=mix(depth,max(.004,flood),beach);
    float path = min(depth / max(-T.y, 0.4), 60.0);
    vec2 bp = wp.xz + T.xz * path;
    vec4 cb = coastAt(bp);
    float bdepth = max(-cb.x, 0.4);
    float texels=metre*float(textureSize(u_noiseTex,0).x);
    float bedLod=log2(max(1.,texels*.011));
    vec4 nb = textureLod(u_noiseTex, bp * 0.011, bedLod);
    vec4 nb2 = textureLod(u_noiseTex, bp * 0.063, log2(max(2.,texels*.063)));
    float rocky = smoothstep(0.5, 0.6, nb.r * 0.75 + nb2.r * 0.25 + cb.z * 0.22);
    vec3 bed = mix(vec3(0.78, 0.66, 0.42), vec3(0.052, 0.066, 0.028), rocky);
    bed *= 0.75 + 0.5 * nb2.g;
    vec2 cu = bp * 0.021 + N.xz * 0.012;
    float k1 = textureLod(u_noiseTex, cu + vec2(t * 0.0071, t * 0.0043), bedLod).b;
    float k2 = textureLod(u_noiseTex, cu * 1.37 - vec2(t * 0.0052, t * 0.0067), bedLod).b;
    float caustic = (1.0 - smoothstep(0.0, 0.2, k1)) + (1.0 - smoothstep(0.0, 0.2, k2));
    bed *= 0.89 + caustic * 0.36 * exp(-bdepth * 0.16) * near * (0.55 + 0.9 * nb.g);

    vec3 down = sunCol * (0.28 + 0.72 * max(sun.y, 0.1)) * (0.35 + 0.65 * shadow) + skyAmb * 0.75;
    vec3 absorb = vec3(0.36, 0.062, 0.055);
    vec3 through = exp(-absorb * (path + bdepth) * 0.85);
    float deepness = smoothstep(4.0, 24.0, depth);
    vec3 scatter = mix(vec3(0.004, 0.19, 0.185), vec3(0.003, 0.04, 0.078), deepness);
    vec3 body = (bed * through * 0.62 + scatter * (1.0 - exp(-path * 0.2)) * 0.78) * down * 0.5;

    // sun coming through the thin tops of the waves
    vec3 sunH = normalize(vec3(sun.x, 0.0, sun.z));
    float toward = pow(max(dot(-V, sunH), 0.0), 3.0);
    float crest = smoothstep(-0.1, 1.6, wp.y);
    float lean = clamp(1.0 - N.y, 0.0, 0.6) * 2.4;
    float sss = crest * (0.15 + toward * 1.5) * (0.25 + lean) * near;
    body += mix(vec3(0.006, 0.12, 0.095), vec3(0.07, 0.13, 0.045), golden) * sunCol * sss * shadow * 0.55;

    if(shoalSite.z>0. && distance(wp.xz,shoalSite.xy)<5.){
      float travel=max(.08,shoalSite.z+wp.y)/max(-T.y,.4);
      vec2 fishUv=.5+(wp.xz+T.xz*travel-shoalSite.xy)*vec2(.125,-.125);
      vec4 fish=texture2D(shoalMap,fishUv);
      vec2 offset=sun.xz*vec2(.021,-.021);
      float silhouette=texture2D(shoalMap,fishUv+offset).a;
      body*=1.-.27*silhouette;
      vec3 scales=(fish.rgb*exp(-absorb*travel*1.3)*(.52+.11*caustic)+scatter*.045)*down;
      body=mix(body,scales,fish.a*.93*(1.-smoothstep(12.,18.,dist)));
    }
    if(beach>.0){
      // Sand is visible through the last millimetres. Keep the sky reflection.
      vec3 sand=vec3(.48,.365,.237)*(.72+.4*wb.g+.25*wa.r);
      body=mix(body,sand*down*.62,beach*(1.-smoothstep(.018,.19,flood)));
    }
    vec3 col = mix(body, refl, F);

    // glitter
    vec3 H = normalize(V + sun);
    float NoH = max(dot(N, H), 0.0);
    float a2 = alpha * alpha;
    float den = NoH * NoH * (a2 - 1.0) + 1.0;
    float D = a2 / (3.14159265 * den * den);
    float Fh = 0.02 + 0.98 * pow(1.0 - clamp(dot(V, H), 0.0, 1.0), 5.0);
    float spec = D * Fh * 0.25 / max(NoV * 0.75 + 0.25, 0.1);
    col += sunCol * min(spec, mix(38.,2.8,farAA)) * shadow * step(0.0, sun.y);

    // foam: whitecaps where waves fold, surf where they meet rock
    float foam = clamp((0.4 - f0) * 1.5, 0.0, 1.0) * smoothstep(30.0, 90.0, shore) + clamp((0.28 - f1) * 1.2, 0.0, 0.7) * smoothstep(0.45, 0.7, lace3);
    // A broken advancing crest and a draining film share the run-up phase.
    float energy=smoothstep(.16,.92,c.a);
    float advancing=sin(beachPhase(wp.xz,shore)+(lace3-.5)*2.);
    float reachFoam=1.6+4.4*smoothstep(.29,.72,lace3);
    float wash=exp(-max(shore,0.)/reachFoam);
    float breaker=smoothstep(.35-.3*farAA,.98,advancing);
    float surf=wash*(.34+.28*lace3+.52*breaker)*(.65+.55*wa.g);
    foam=clamp((foam+surf*smoothstep(-3.,-.3,shore))*energy,0.,1.);
    // coverage grows from the lace outward, so thin foam is a net with water showing through
    float body2 = wa.g * 0.42 + wb.r * 0.4 + wa.r * 0.24 + (wb.a - 0.5) * 0.3 * near;
    float level = 1.04 - foam * 1.02;
    float cover = smoothstep(level - 0.05, level + 0.17, body2) * smoothstep(0.02, 0.12, foam);
    float thick = smoothstep(level + 0.05, level + 0.5, body2 + (wb.b - 0.4) * 0.22);
    // Blend toward fractional coverage when the lace is subpixel.
    cover=mix(cover,foam*.79,farAA);
    thick=mix(thick,foam*.66,farAA);
    float fizz=0.;
    if(beach>.0){
      // Contact fringe, torn fingers of draining foam and a second breaker.
      // Break up coverage in metres. Cap the detail at the projected footprint.
      float scale=1.-smoothstep(.009,.056,metre);
      float rise=swashHeight(wp.xz,shore,t+.35)-swashHeight(wp.xz,shore,t);
      float incoming=smoothstep(-.017,.016,rise);
      vec2 washUV=wp.xz+vec2(.036*sin(3.*wp.x+t),.3*sin(t*1.26+.8*lace3));
      vec4 cells=textureLod(froth,washUV*vec2(.64,.46),log2(max(1.,metre*float(textureSize(froth,0).x)*.56)));
      float bubbles=.34*cells.r+.37*cells.b+.43*cells.g-.16;
      float wetEdge=1.-smoothstep(.003,.022,flood);
      float crestLine=smoothstep(.0004,.0025,flood)*wetEdge;
      float localLace=clamp(.17+.7*cells.g+.39*cells.a+.32*cells.b-.23,0.,1.);
      fizz=beach*scale*(crestLine*(.32+.6*incoming)+.26*exp(-flood*17.))
        *smoothstep(.26,.64,localLace);
      float strand=clamp(.38*wb.r+.37*wa.g+.25*wb.b+1.16*scale*(bubbles-.5),0.,1.);
      float fringe=1.-smoothstep(.002,.012+.024*strand+.009*incoming,flood);
      float lip=smoothstep(.0001,.003+metre*.035,flood)*fringe;
      float tongue=exp(-flood*12.)*(.2+.36*incoming);
      float remnant=smoothstep(.006,.046,flood)*(1.-smoothstep(.053,.19,flood));
      float rafts=smoothstep(.36,.77,advancing+.54*(lace3-.5))*remnant;
      float fill=.6*lip+tongue+.32*remnant+.34*rafts;
      float lace=smoothstep(.64-.38*fill,.81-.27*fill,strand);
      float flecks=smoothstep(.61,.81,bubbles)*scale;
      float pores=mix(1.,.37+.63*cells.b,scale);
      float sheet=clamp((fill*(.11+.78*lace)+.42*lip+.52*flecks)*pores,0.,1.);
      float contact=beach*(1.-smoothstep(.1,.235,flood));
      cover=mix(cover,sheet,contact);
      thick=mix(thick,sheet*(.62+.31*incoming),contact);
      wb.b=mix(wb.b,.23+.75*cells.g,scale*contact);
      foam=mix(foam,.68*sheet,contact);
    }
    // lumps catch the sun on one side and shade on the other
    vec2 bump = vec2(wx.r + wx.b * 0.4 - wb.r - wb.b * 0.4, wz.r + wz.b * 0.4 - wb.r - wb.b * 0.4) * near * (1.-farAA);
    vec3 Nf = normalize(N - vec3(bump.x, 0.0, bump.y) * 1.7);
    vec3 foamLight = sunCol * (0.1 + 0.3 * max(dot(Nf, sun), 0.0)) * shadow + skyAmb * (0.52 + 0.3 * Nf.y);
    float grain = 0.8 + 0.28 * wb.b + 0.2 * (wb.a - 0.5);
    vec3 thinCol = mix(vec3(0.5, 0.78, 0.76), vec3(0.8, 0.74, 0.62), golden);
    vec3 foamCol = mix(thinCol, vec3(0.95, 0.97, 0.97), thick) * foamLight * grain;
    // aerated water around the foam glows pale turquoise
    col = mix(col, vec3(0.12, 0.45, 0.43) * foamLight * 0.55, clamp(foam * 0.75 - cover * 0.35, 0.0, 0.6) * (0.5 + 0.5 * wa.g) * (1.0 - golden * 0.5));
    col = mix(col, foamCol, cover * mix(0.5, 0.96, thick));
    // stray bubbles drifting away from the edges
    col = mix(col, vec3(0.85, 0.9, 0.9) * foamLight, smoothstep(0.72, 0.95, wb.b) * smoothstep(0.05, 0.5, foam) * 0.4 * near);

    col=mix(col,foamLight*vec3(1.06,1.09,1.08),min(.88,fizz));
    gl_FragColor=vec4(applyAerial(col,wp),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
}

function createBottleWater({renderer,scene,island,shadowUniforms,noise,detail,env,ocean}){
  const fft=bottleFFT(renderer);
  const {d0,d1,d2,s0,s1,s2,t}=fft.uniforms;
  const uniforms=atmoUniformsGLSL({...shadowUniforms,...INLAND_MAP,...SHOAL_UNIFORMS,d0,d1,d2,s0,s1,s2,t,foamT:fft.foamT,
    u_noiseTex:{value:noise},coast:{value:bottleCoast(island)},sky:{value:env},froth:{value:detail},
    stepA:{value:new THREE.Vector3(0,0,-10)},stepB:{value:new THREE.Vector3(0,0,-10)},
    bather:{value:new THREE.Vector3()},amp:{value:new THREE.Vector3()}});
  const mat=new THREE.ShaderMaterial({uniforms,side:THREE.DoubleSide,
    vertexShader:BS_VERTEX,fragmentShader:bottleWaterShader()});
  const mesh=new THREE.Mesh(bottleGrid(),mat);
  mesh.name='Bottle Sea';mesh.frustumCulled=false;scene.add(mesh);
  let lastPlant=-1;
  function update(time,actor){
    const plant=Math.floor((actor.phase||0)/Math.PI+.5);
    if(!actor.active||actor.swimming||actor.air||plant<lastPlant){
      uniforms.stepA.value.z=uniforms.stepB.value.z=-10;
    }else if(plant>lastPlant&&plant>0&&actor.y<.075&&actor.motion>.08){
      const side=plant%2?1:-1,dx=Math.sin(actor.face),dz=-Math.cos(actor.face);
      const mark=side>0?uniforms.stepA:uniforms.stepB;
      mark.value.set(actor.x+dx*.29-dz*.105*side,actor.z+dz*.29+dx*.105*side,time);
    }
    lastPlant=plant;
    uniforms.bather.value.set(actor.x||0,actor.z||0,actor.swimming?1:0);
    uniforms.amp.value.set(.74,.85,1).multiplyScalar(ocean.uniforms.amplitude.value/.64);
    fft.step(time);
  }
  return {mesh,update,fft};
}
