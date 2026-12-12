// One fixed reef just offshore from the swimming trailhead. Metres, Y up.
// Share the optical depth and shaft field across rock, open water and fish.
const REEF_LIGHT=`
  vec3 seaLight(vec3 dir, float t){
    float up=smoothstep(-.57,.76,dir.y);
    vec3 water=mix(vec3(.003,.016,.056),vec3(.006,.195,.49),up*up);
    vec3 sun=normalize(vec3(.25,.77,-.64));
    float alignment=max(dot(dir,sun),0.);
    vec2 uv=(dir.xz-sun.xz*dir.y/sun.y);
    float k=atan(uv.x,uv.y+.0001);
    float rays=sin(39.*k+t*.39+sin(k*11.+t*.28)*1.9)
              +.62*sin(81.*k-t*.69)+.28*sin(153.*k+t*.4);
    float glow=pow(alignment,4.);rays*=smoothstep(.0,.17,length(uv));
    return (water+vec3(.021,.165,.235)*glow*(.8+.25*rays)
             +vec3(.36,.69,.59)*pow(alignment,21.))*exp(.072*cameraPosition.y);
  }
  vec3 throughWater(vec3 light,vec3 world,float t){
    vec3 path=world-cameraPosition;
    float r=max(.001,length(path));
    vec3 scatter=seaLight(path/r,t);
    return mix(scatter,light,exp(-max(0.,r-.28)*vec3(.58,.29,.24)));
  }
  float refracted(vec3 p,float t){
    vec2 u=p.xz-p.y*vec2(.32,-.83);
    vec2 a=u*14.+1.8*sin(u.yx*4.9+t*.83)+t*.65;
    float crest=sin(a.x)+sin(a.y)+.56*cos(dot(u,vec2(18.,10.))-t);
    return .83+.11*sin(u.x*9.+u.y*6.+t)+.52*exp(-8.*abs(crest));
  }
`;

// Parametric patches with a shared seam on closed rings. The last four
// components describe skin regions or the local colour and flexibility.
function reefGeometry(){
  const xyz=[],data=[],index=[];
  function patch(n,m,closed,sample){
    const base=xyz.length/3,w=closed?m:m+1;
    for(let i=0;i<=n;i++)for(let j=0;j<w;j++){
      const [x,y,z,a,b,c,d]=sample(i/n,j/m);
      xyz.push(x,y,z);data.push(a,b,c,d);
      if(i<n&&j<m){
        const k=base+i*w+j,l=base+i*w+(j+1)%w;
        index.push(k,k+w,l,l,k+w,l+w);
      }
    }
  }
  function finish(){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    g.setAttribute('detail',new THREE.Float32BufferAttribute(data,4));
    g.setIndex(index);g.computeVertexNormals();
    return g;
  }
  return {patch,finish};
}

function anemonefish(scene,clock,grain){
  const body=reefGeometry(),fins=reefGeometry(),tau=Math.PI*2;
  // Sections from caudal peduncle to lips: station, back, belly, half-width.
  const rings=[
    [-.386,.019,-.012,.006],[-.33,.044,-.033,.018],[-.27,.05,-.041,.022],
    [-.2,.083,-.08,.039],[-.13,.127,-.126,.059],[-.034,.164,-.167,.078],
    [.068,.177,-.183,.089],[.158,.169,-.178,.09],[.24,.147,-.146,.083],
    [.299,.109,-.105,.067],[.345,.058,-.063,.043],[.376,.014,-.035,.025],
    [.39,-.007,-.012,.007]
  ];
  function section(u,k){
    const d=u*(rings.length-1),i=Math.min(rings.length-2,Math.floor(d)),f=d-i;
    const a=rings[Math.max(0,i-1)][k],b=rings[i][k],c=rings[i+1][k],e=rings[Math.min(i+2,rings.length-1)][k];
    return b+.5*f*(c-a+f*(2*a-5*b+4*c-e+f*(3*(b-c)+e-a)));
  }
  body.patch(72,40,true,(u,v)=>{
    const y=Math.sin(tau*v),z=Math.cos(tau*v),x=section(u,0);
    const height=section(u,2)+(section(u,1)-section(u,2))*(.5+.5*y);
    const gill=.006*Math.exp(-Math.pow((x-.215+.36*height)/.019,2));
    return [x,height,z*(section(u,3)+gill),0,u,v,0];
  });
  function oval(x,y,z,w,h,d,type,side){
    body.patch(14,28,true,(u,v)=>{
      const a=Math.PI*(u-.5),b=tau*v;
      const X=Math.sin(a),Y=Math.cos(a)*Math.sin(b),Z=Math.cos(a)*Math.cos(b);
      return [x+w*X,y+h*Y,z+d*Z,type,X,Y,side];
    });
  }
  for(const s of [-1,1]){
    oval(.278,.052,.066*s,.037,.038,.017,1,s);
    oval(.282,.054,.078*s,.029,.03,.014,2,s);
    oval(.329,.018,.047*s,.004,.003,.002,3,s);
    // Paired fins use curved, cupped fans. u runs from root to edge.
    fins.patch(13,36,false,(u,v)=>{
      const a=-1.01+1.67*v,h=.174*u*(.95-.16*Math.cos(tau*v));
      return [.141-h*Math.cos(a),-.018+h*.74*Math.sin(a)+.025*(v-.5),
        s*(.083+.046*u+.017*Math.sin(v*Math.PI)*u),6,u,v,s];
    });
    fins.patch(8,18,false,(u,v)=>[.142-.153*u-.06*v,-.154-.06*u+.024*v,
      s*(.028+u*(.026+.027*v)),7,u,v,s]);
  }
  for(const s of [-1,1])oval(.378,-.009+.008*s,0,.017,.007,.029,s>0?4:5,s);
  fins.patch(16,48,false,(u,v)=>{
    const a=(v-.5)*1.62,r=u*(.256-.019*Math.cos(2*a));
    return [-.337-r*Math.cos(a),.005+(v-.5)*.051+.64*r*Math.sin(a),.007*Math.sin(tau*v)*u,8,u,v,0];
  });
  for(const s of [-1,1]){
    fins.patch(9,72,false,(u,v)=>{
      const x=s===1?.206-.51*v:-.027-.25*v;
      const base=s===1?.152-.126*v*v+.018*Math.sin(v*5):.147-.13*v;
      const crest=s===1?.107-.043*Math.exp(-Math.pow((v-.59)*11,2))+.028*Math.sin(8*v):.104;
      return [x-u*.055, s*(base+u*crest*Math.pow(Math.sin(Math.PI*v),.51)),
        .005*u*Math.sin(12*v),s===1?9:10,u,v,0];
    });
  }
  const beat={value:new THREE.Vector4()},root=new THREE.Group();
  root.name='Amphiprion';root.scale.setScalar(.153);scene.add(root);
  for(const part of [body,fins]){
    const thin=part===fins;
    const skin=new THREE.ShaderMaterial({
      side:THREE.DoubleSide,transparent:thin,depthWrite:!thin,forceSinglePass:true,
      uniforms:{time:clock,pulse:beat,grain:{value:grain}},
      vertexShader:`
        attribute vec4 detail;
        uniform float time;
        uniform vec4 pulse;
        varying vec4 region;
        varying vec3 localP,world,N;
        void main(){
          vec3 p=position;
          region=detail;localP=p;
          float kind=detail.x,u=detail.y,side=detail.w;
          float breath=.5+.5*sin(time*6.2+.32*sin(time*4.));
          if(kind<.5)p.z*=1.+.044*breath*exp(-350.*(p.x-.2)*(p.x-.2));
          if(kind>4.5&&kind<5.5)p.y-=.006*breath;
          if(kind>5.5&&kind<6.5){
            float paddle=pulse.w+.4*side-u*.62;
            p.z+=side*u*(.037+.04*sin(paddle));
            p.x+=u*.034*cos(paddle);
            p.y+=u*.028*sin(paddle+.8);
          }
          float w=max(.0,.21-p.x),phase=pulse.x-6.3*w;
          float kick=pulse.y*sin(phase)+pulse.z;
          p.z+=w*w*kick;
          p.x+=w*w*abs(kick)*.108;
          vec3 n=normal;
          n.x+=n.z*w*(2.*kick-6.3*w*pulse.y*cos(phase));
          N=normalize(mat3(modelMatrix)*n);
          world=(modelMatrix*vec4(p,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        }`,
      fragmentShader:`
        uniform float time;
        uniform sampler2D grain;
        varying vec4 region;
        varying vec3 localP,world,N;
        ${REEF_LIGHT}
        void main(){
          float x=localP.x,y=localP.y,k=region.x;
          vec3 V=normalize(cameraPosition-world),n=normalize(N);
          if(dot(V,n)<0.)n=-n;
          vec3 L=normalize(vec3(.46,.83,.34));
          float gloss=0.,alpha=1.;
          vec3 pigment=vec3(.96,.137,.008);
          if(k<.5){
            float h=x-.205+.36*y-.63*y*y;
            float m=x+.042-.27*y+.026*sin(18.*y);
            float a=min(abs(h)-.029,abs(m)-.041-.029*exp(-210.*y*y));
            a=min(a,abs(x+.292+.14*y)-.027);
            a+=.0016*sin(121.*y+43.*x)+.0013*sin(69.*y-88.*x);
            float aa=max(.0013,.65*fwidth(a));
            float white=1.-smoothstep(-aa,aa,a);
            vec3 mottling=texture2D(grain,localP.xy*.23).rgb;
            vec3 scales=texture2D(grain,localP.xy*1.56).rgb;
            pigment=mix(vec3(1.51,.235,.008),vec3(.79,.052,.002),smoothstep(-.09,.17,y));
            pigment=mix(pigment,vec3(.009,.006,.007),1.-smoothstep(.008-aa,.008+aa,a));
            pigment=mix(pigment,vec3(.9,.99,1.08),white);
            // Offset rows of overlapping scales. Fade microcontrast at subpixel size.
            vec2 st=vec2(x*109.+y*12.+3.*y*y,y*123.+12.*x*x);
            float fade=(1.-smoothstep(.46,1.23,fwidth(st.x)))*(1.-smoothstep(.2,.32,x));
            st.x+=.5*mod(floor(st.y),2.);
            vec2 b=fract(st)-.5;
            float fleck=fract(52.98*fract(dot(floor(st),vec2(.06711,.00584))));
            float rim=smoothstep(.27,.55,length(b*vec2(.87,1.)));
            pigment*=1.+fade*(.12*(fleck-.5)-rim*.099);
            pigment*=.8+.25*mottling.r+.15*scales.b;
            pigment.g+=.052*(mottling.b-.5);
            n=normalize(n+.104*(mottling-.5));
            n=normalize(n+vec3(b*fade*.12,0.));
            gloss=fade*(.09+.21*rim)*pow(fleck,6.)*smoothstep(.054,.153,y);
            float shade=length(vec2((x-.075)*11.,(y+.036)*17.));
            pigment*=.72+.28*smoothstep(.42,1.23,shade);
            pigment*=.86+.14*smoothstep(-.16,.07,y);

            pigment*=1.-.88*(1.-smoothstep(.001,.003,abs(y+.011+.16*(x-.38))))*smoothstep(.332,.367,x);
            pigment*=1.-.33*exp(-abs(h+.029)*330.)*(1.-smoothstep(.05,.1,abs(y)));
          }else if(k<3.5){
            float r=length(region.yz);
            pigment=vec3(.017,.006,.003);
            if(k>1.5&&k<2.5){
              float ridge=sin(atan(region.y,region.z+.0001)*39.);
              pigment=mix(vec3(.001,.002,.004),vec3(.55,.184,.022)*(.82+.16*ridge),
                smoothstep(.58,.66,r)*(1.-smoothstep(.84,.97,r)));
              gloss=.16*smoothstep(.16,.62,region.z)+2.3*exp(-196.*dot(region.yz-vec2(.22,.34),region.yz-vec2(.22,.34)));
            }
          }else if(k>5.5){
            float u=region.y,v=region.z;
            float ray=pow(.5+.5*cos(6.283*v*(k<8.5?19.:30.)+sin(26.*v)),4.);
            float trim=smoothstep(.859,.903,u)*(1.-smoothstep(.943,.978,u));
            float g=texture2D(grain,vec2(u*.14,v*.18)).r;
            pigment=mix(vec3(.94,.1,.004),vec3(1.35,.39,.029),u*.58+.42*ray);
            pigment=mix(pigment,vec3(.016,.01,.01),trim*(k<7.5?.53:.82));
            pigment*=.78+.41*g;
            pigment+=vec3(.89,.72,.43)*smoothstep(.962,1.,u);
            alpha=clamp(.77+.26*ray+.34*trim-.23*u,0.,1.);
          }
          float light=max(0.,dot(n,L));
          float edge=pow(1.-clamp(dot(V,n),0.,1.),3.);
          float highlight=pow(clamp(dot(n,normalize(V+L)),0.,1.),k<.5?39.:94.);
          vec3 c=pigment*(vec3(.42,.35,.3)+light*.86+.26*n.y)*refracted(world,time);
          c+=vec3(1.,.89,.72)*(gloss+highlight*(k>1.5&&k<2.5?.8:.078));
          c+=vec3(.22,.36,.4)*edge*(.45+.55*n.y);
          float backlit=smoothstep(.03,.19,y);
          c+=vec3(.37,.28,.16)*backlit*edge;
          c+=vec3(.12,.14,.18)*smoothstep(.65,1.,n.y)*(.47+gloss);
          gl_FragColor=vec4(throughWater(c,world,time),alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`});
    root.add(new THREE.Mesh(part.finish(),skin));
  }
  let prev,alarm=0,phase=0,paddle=0;
  return (t,visitor,distance)=>{
    const dt=prev===undefined?0:clamp(t-prev,0,.1);
    if(prev===undefined||t<prev)alarm=phase=paddle=0;
    prev=t;
    root.visible=distance<5;
    if(!root.visible)return;
    // Short patrols along the lip of the host. The inside fin brakes
    // during turns. A passing swimmer sends the fish behind the crown.
    const a=.85*t+.29*Math.sin(1.44*t)-.125*Math.sin(2.58*t)+.23*Math.sin(.7*t);
    const forage=Math.pow(.5-.5*Math.cos(t*.64),7);
    const x=.071*Math.sin(a)+.007*Math.sin(.54*t),z=.085*Math.cos(a)+.012*Math.sin(t*1.76);
    const r=Math.hypot(visitor.x-12-x,visitor.z+62.49-z,visitor.y+2.6);
    const threat=1-sstepGL(.19,.36,r);
    alarm+=(threat-alarm)*(1-Math.exp(-dt*(threat>alarm?9:1.55)));
    const drive=.54+.27*Math.cos(t*1.44)+.18*Math.sin(t*3.7)+alarm;
    phase+=dt*(8.+drive*9.);paddle+=dt*(14.-3.*drive);
    const turn=Math.sin(a);
    beat.value.set(phase,.053+.083*drive,.069*turn,paddle);
    root.position.set(12+x,-2.604+.024*Math.sin(a*1.9)+.009*Math.sin(t*.73)-.069*alarm-.058*forage,
                      -62.49+z-.183*alarm);
    root.rotation.set(-.097*turn,Math.atan2(.77*turn,Math.cos(a))+.039*Math.sin(phase),
      .115*Math.cos(a*1.9)+.044*Math.sin(2.9*t)-.15*alarm-.31*forage,'YXZ');
  };
}

// The diver can swim over the ridge. Keep the clear central channel open.
const REEF_HEADS=[
  // x and z relative to the trailhead, horizontal radii and elevation of crown
  [0,-.61,.32,.28,-2.84],[-.449,-1.32,.39,.42,-2.67],[.51,-1.52,.48,.56,-2.69],
  [-1.24,-2.74,.81,1.08,-2.36],[1.79,-3.45,1.09,1.46,-2.09],
  [-2.63,-4.32,1.51,1.45,-2.2],[-.94,-5.91,1.48,1.12,-2.39],[.41,-3.89,.92,.77,-2.85],
  [2.9,-.04,.99,.9,-3.03],[-2.4,1.51,1.33,1.22,-2.58],
  [3.3,-6.8,1.65,1.32,-2.61],[-4.6,-1.9,1.2,1.5,-3.12]
];
function reefBed(x,z,bed){
  if(Math.abs(x-12)>6||Math.abs(z+65)>6)return bed;
  for(const [cx,cz,w,d,top] of REEF_HEADS){
    const q=((x-12-cx)/w)**2+((z+62-cz)/d)**2;
    if(q<1)bed=Math.max(bed,top-.09-(1-Math.sqrt(1-q))*(top-bed));
  }
  return bed;
}

function coralGarden(scene,clock,grain,floor){
  const rng=mulberry32(81421),tau=2*Math.PI;
  let stone;
  const clusters=[],host=reefGeometry();
  const palette=[0x6b6760,0x655746,0x827364,0x62704f,0x504638,0x423c4a];
  const branches=[0xf09e76,0xd17b60,0xa886b4,0xd0ad74,0xdfc5a0,0xc67556];
  function color(hex,gain){
    const c=new THREE.Color(hex);
    return [c.r*gain,c.g*gain,c.b*gain];
  }
  const pick=a=>a[Math.floor(rng()*a.length)];
  function mound(x,y,z,w,h,d,tint,fine){
    const seed=tau*rng(),c=color(tint,.7+.45*rng());
    stone.patch(fine?13:5,fine?21:9,true,(u,v)=>{
      const a=tau*v,b=(u-.5)*Math.PI;
      const r=Math.cos(b)*(1+.12*Math.cos(5*a+seed+3*b)+.067*Math.sin(9*a-6*b)+.08*rng());
      const gain=(.41+.6*u)*(.68+.5*rng());
      return [x+w*r*Math.cos(a),y+h*Math.sin(b)*(.97+.05*rng()),z+d*r*Math.sin(a),
        c[0]*gain,c[1]*gain,c[2]*gain,0];
    });
  }
  // Growing tips are pale and catch more light than the shaded base.
  function antler(x,y,z,dx,h,dz,r,c,level,brightness){
    const bx=dx*.34+.1*h*(rng()-.5),bz=dz*.34+.1*h*(rng()-.5);
    stone.patch(3,5,true,(u,v)=>{
      const a=tau*v,w=r*(1-.82*u**7),b=Math.sin(u*Math.PI);
      const g=brightness*(.67+.83*u),tip=.37*u**5;
      return [x+dx*u+bx*b+w*Math.cos(a),y+h*(u-.11*u**6),z+dz*u+bz*b+w*Math.sin(a),
        c[0]*g+tip,c[1]*g+tip*.94,c[2]*g+tip*.82,0];
    });
    if(level>0)for(let i=0;i<3;i++){
      const a=tau*(i/3+rng()*.25),reach=h*(.29+rng()*.39);
      const q=.43+i*.19,b=Math.sin(q*Math.PI);
      antler(x+dx*q+bx*b,y+h*q,z+dz*q+bz*b,Math.cos(a)*reach,h*(.59+.41*rng()),
        Math.sin(a)*reach,r*.59,c,level-1,brightness+.23);
    }
  }
  function plate(x,y,z,w,c){
    const seed=tau*rng();
    stone.patch(4,16,true,(u,v)=>{
      const a=tau*v,r=u*w*(1+.072*Math.sin(a*5+seed)+.053*Math.cos(a*9));
      const edge=.21*u**11,g=.35+.72*u;
      return [x+r*Math.sin(a),y+r*(.21+.067*Math.sin(a*3+seed)+.041*rng()),z+.78*r*Math.cos(a),
        c[0]*g+edge,c[1]*g+edge,c[2]*g+edge*.85,0];
    });
  }
  for(const [ox,oz,w,d,top] of REEF_HEADS){
    stone=reefGeometry();
    const x=12+ox,z=-62+oz,base=floor(x,z)-.22,h=top-base;
    mound(x,base,z,w,h,d,pick(palette),true);
    for(let i=0;i<13;i++){
      const a=tau*i*.382,q=.23+.69*Math.sqrt(rng()),r=w*(.13+.28*rng());
      const px=x+q*w*Math.cos(a),pz=z+q*d*Math.sin(a),py=base+h*Math.sqrt(1-q*q);
      mound(px,py-r*.31,pz,r,r*(.64+.54*rng()),r,pick(palette),false);
      if(i%3===1){
        const c=color(pick([0xe7af77,0x8a9d67,0xb47868,0xc59b64,0x9c7d9a]),.83);
        for(let j=0;j<3;j++){
          const theta=a+j*1.43;
          plate(px+Math.cos(theta)*r*.74,py+r*(.09+.14*j),pz+Math.sin(theta)*r*.77,r*(.85+.68*rng()),c);
        }
      }
    }
    if(ox!==0)for(let j=0;j<5;j++){
      const theta=j*2.4,r=.13+.42*rng(),px=x+w*Math.sin(theta)*r,pz=z+d*Math.cos(theta)*r;
      const py=base+h*Math.sqrt(1-r*r)-.064,size=(.18+.26*rng())*Math.sqrt(w);
      const c=color(pick(branches),.79);
      mound(px,py-.03,pz,size*.64,.093,size*.64,pick(palette),false);
      for(let i=0;i<6;i++){
        const a=tau*i/6,spread=size*rng();
        antler(px+spread*.31*Math.cos(a),py,pz+spread*.31*Math.sin(a),
          spread*.8*Math.cos(a),size*(.48+.58*rng()),spread*.76*Math.sin(a),size*.132,c,1,.77);
      }
    }
    clusters.push(stone.finish());
  }
  // Bulb tips and translucent stems lean together with the surge.
  for(let i=0;i<189;i++){
    const a=i*2.39996,r=Math.sqrt(i/189),l=.073+.07*rng()+.027*(1-r);
    const x=12+r*.246*Math.cos(a),z=-62.645+r*.218*Math.sin(a),phase=tau*rng();
    const bulb=.008+.008*rng(),rose=rng(),size=.79+.53*rng(),arc=tau*rng();
    host.patch(13,8,true,(s,v)=>{
      const u=1-(1-s)**1.68;
      const w=bulb*(.59-.14*u+.49*Math.exp(-((u-.923)**2)/.011))
        *Math.sqrt(1-clamp((u-.91)/.09,0,1)**2);
      const lean=.036*Math.min(u,.86)*Math.sin(phase+Math.min(u,.86)*2.8),tip=u**5;
      return [x+w*Math.cos(tau*v)+lean+.025*u*Math.cos(a),
        -2.893-.064*r*r+l*u+.039*u,
        z+w*Math.sin(tau*v)+.032*u*Math.sin(arc+Math.min(u,.89)*3.3),
        (.016+.079*u+tip*(.35+rose*.55))*size,(.023+.27*u+tip*.21)*size,
        (.034+.107*u+tip*.14)*size,u];
    });
  }
  const mat=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{time:clock,grain:{value:grain}},
    vertexShader:`
      attribute vec4 detail;
      uniform float time;
      varying vec3 world,N,albedo;
      varying float stem;
      void main(){
        world=position;albedo=detail.rgb;N=normal;
        stem=detail.w;
        if(stem>0.){
          float a=1.8*time+world.x*13.+world.z*5.;
          world.xz+=stem*stem*vec2(.016*sin(a)+.007*sin(2.4*a),.01*cos(a));
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      uniform sampler2D grain;
      uniform float time;
      varying vec3 world,N,albedo;
      varying float stem;
      ${REEF_LIGHT}
      void main(){
        vec3 v=normalize(cameraPosition-world),n=normalize(N);
        if(dot(v,n)<0.)n=-n;
        vec2 st=world.xy+world.z*vec2(.77,.51);
        vec3 rough=texture2D(grain,st*.49).rgb;
        vec3 pores=texture2D(grain,st*3.8).rgb;
        float hard=1.-smoothstep(0.,.22,stem);
        n=normalize(n+(pores-.5)*hard*.68);
        float lit=max(0.,dot(n,normalize(vec3(.43,.86,-.24))));
        float fres=pow(max(0.,1.-abs(dot(n,v))),3.);
        float ao=mix(.31,1.,smoothstep(-4.22,-2.58,world.y));
        vec3 color=albedo*mix(1.,.39+rough.g*.7+pores.b*.51,hard);
        color*=vec3(.19,.26,.33)+lit*.97+max(n.y,0.)*.18;
        color+=vec3(.15,.19,.13)*fres*stem*stem;
        float soft=pow(max(0.,dot(n,normalize(v+vec3(.32,.9,.26)))),18.);
        color+=vec3(.46,.39,.34)*soft*stem*stem;
        color+=vec3(.16,.087,.059)*stem*stem*stem;
        color+=hard*vec3(.075,.044,.027)*smoothstep(.41,.84,rough.r)*lit;
        color*=ao*refracted(world,time)*(mix(.32,1.,smoothstep(.02,.91,stem))+hard*.66);
        gl_FragColor=vec4(throughWater(color,world,time),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const crags=clusters.map(g=>{
    const m=new THREE.Mesh(g,mat);m.name='Coral';scene.add(m);
    return m;
  });
  const anemone=new THREE.Mesh(host.finish(),mat);
  anemone.name='Anemone';
  scene.add(anemone);
  const swim=anemonefish(scene,clock,grain);
  const plankton=reefPlankton(scene,clock);
  return (time,camera,player,distance)=>{
    for(let i=0;i<crags.length;i++){
      const [x,z]=REEF_HEADS[i];
      crags[i].visible=distance<17&&Math.hypot(camera.position.x-12-x,camera.position.z+62-z)<10;
    }
    anemone.visible=distance<5;
    plankton.visible=distance<8;
    swim(time,player.position,distance);
  };
}

// Macro view. Encode focus in the spare alpha channel, and square-root
// radiance in RGB so an ordinary RGBA8 target preserves shadow detail.
// The lens is only engaged when looking at the fish from close range.
function reefLens(){
  const target=new THREE.WebGLRenderTarget(2,2);
  const strength={value:0},stretch={value:1},plane={value:.4};
  const pass=new THREE.Scene(),variants=new WeakMap(),forward=new THREE.Vector3(),axis=new THREE.Vector3();
  const material=new THREE.ShaderMaterial({
    uniforms:{frameImage:{value:target.texture},strength,stretch},
    depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      uniform sampler2D frameImage;
      uniform float strength,stretch;
      varying vec2 coord;
      void main(){
        vec4 center=texture2D(frameImage,coord);
        vec2 stepUV=vec2(stretch,1.)*.0048*strength;
        float coc=1.-center.a;
        vec3 light=center.rgb*center.rgb;
        float total=1.;
        if(coc>.05){
          vec2 q=vec2(.98,.19);
          for(int i=0;i<13;i++){
            q=mat2(-.737,.676,-.676,-.737)*q;
            vec4 tap=texture2D(frameImage,coord+q*sqrt((float(i)+.5)/13.)*stepUV*coc);
            float w=1.-smoothstep(.08,.47,tap.a-center.a);
            light+=tap.rgb*tap.rgb*w;
            total+=w;
          }
        }
        if(coc<.25){
          // A small subpixel footprint softens thin fin rays on a single-sampled target.
          vec2 pixel=.4/vec2(textureSize(frameImage,0));
          vec3 plus=texture2D(frameImage,coord+pixel).rgb;
          vec3 minus=texture2D(frameImage,coord-pixel).rgb;
          light=mix(light,(plus*plus+minus*minus)*.5*total,.39);
        }
        vec2 v=coord-.5;
        light*=1.65/total*(1.-.68*strength*dot(v,v));
        gl_FragColor=vec4(light,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
  quad.frustumCulled=false;pass.add(quad);

  function optical(m){
    let variant=variants.get(m);
    if(variant)return variant;
    const focus=m.transparent?'':`
      float delta=abs(length(world-cameraPosition)-focalRange);
      gl_FragColor.a=1.-smoothstep(.033,.43,delta);`;
    const frag=m.fragmentShader.replace(/#include <tonemapping_fragment>\s*#include <colorspace_fragment>/,
      `gl_FragColor.rgb=sqrt(max(gl_FragColor.rgb,vec3(0.))/1.65);${focus}`);
    variant=new THREE.ShaderMaterial({
      uniforms:{...m.uniforms,focalRange:plane},vertexShader:m.vertexShader,
      fragmentShader:'uniform float focalRange;\n'+frag,side:m.side,
      transparent:m.transparent,depthWrite:m.depthWrite,forceSinglePass:true
    });
    variants.set(m,variant);
    return variant;
  }
  const swapped=[];
  return function(renderer,scene,camera){
    const fish=scene.getObjectByName('Amphiprion');
    if(!fish?.visible)return false;
    const distance=fish.position.distanceTo(camera.position);
    if(distance>1.03||distance<.12)return false;
    forward.copy(fish.position).sub(camera.position).normalize();
    const aim=forward.dot(camera.getWorldDirection(axis));
    strength.value=(1-sstepGL(.62,1.03,distance))*sstepGL(.81,.972,aim);
    if(strength.value<.01)return false;
    plane.value=distance;
    const {width,height}=renderer.domElement;
    stretch.value=height/width;
    const k=Math.min(1,1250/Math.max(width,height));
    target.setSize(Math.max(1,Math.round(k*width)),Math.max(1,Math.round(k*height)));
    scene.traverseVisible(m=>{
      if(!m.isMesh)return;
      swapped.push(m,m.material);
      m.material=optical(m.material);
    });
    const prev=renderer.getRenderTarget();
    let calls=0,tris=0;
    try{
      renderer.setRenderTarget(target);
      renderer.render(scene,camera);
      calls=renderer.info.render.calls;tris=renderer.info.render.triangles;
    }finally{
      renderer.setRenderTarget(prev);
      while(swapped.length){const old=swapped.pop();swapped.pop().material=old}
    }
    renderer.render(pass,camera);
    renderer.info.render.calls+=calls;renderer.info.render.triangles+=tris;
    return true;
  };
}

// Tiny suspended particles move in world space, behind the subject as well
// as in front. One batch with a soft falloff, no frame-by-frame uploads.
function reefPlankton(scene,clock){
  const group=reefGeometry(),rand=mulberry32(617);
  for(let i=0;i<840;i++){
    const x=12+rand()*4-2,y=-3.84+3.7*rand(),z=-62-4.3*rand();
    const size=.0007+.0042*rand(),phase=rand()*6.28;
    group.patch(1,1,false,(u,v)=>[x,y,z,u*2-1,v*2-1,size,phase]);
  }
  const material=new THREE.ShaderMaterial({
    uniforms:{time:clock},transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,
    vertexShader:`
      attribute vec4 detail;uniform float time;
      varying vec2 radial;varying float opacity;
      void main(){
        vec3 p=position;
        float a=detail.w+.28*time;
        p+=vec3(.106*sin(a)+.055*sin(a*2.33),.117*sin(a*.76),.083*cos(a));
        vec4 mv=viewMatrix*vec4(p,1.);
        radial=detail.xy;
        float r=-mv.z;
        opacity=smoothstep(.32,.81,r)*(1.-smoothstep(2.4,4.5,r))*(.15+.112*sin(a*4.));
        mv.xy+=detail.xy*detail.z;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec2 radial;varying float opacity;
      void main(){
        float intensity=opacity*pow(max(0.,1.-dot(radial,radial)),2.);
        gl_FragColor=vec4(.54,.85,1.,intensity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const dust=new THREE.Mesh(group.finish(),material);
  dust.name='Plankton';dust.renderOrder=3;scene.add(dust);
  return dust;
}
