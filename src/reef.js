// One fixed reef just offshore from the swimming trailhead. Metres, Y up.
// Share the optical depth and shaft field across rock, open water and fish.
const REEF_LIGHT=`
  vec3 seaLight(vec3 dir, float t){
    float up=smoothstep(-.42,.68,dir.y);
    vec3 water=mix(vec3(.003,.018,.048),vec3(.003,.139,.415),up*up);
    vec3 sun=normalize(vec3(.25,.65,-.73));
    float alignment=max(dot(dir,sun),0.);
    vec2 uv=(dir.xz-sun.xz*dir.y/sun.y);
    float k=atan(uv.x,uv.y+.0001);
    float rays=sin(39.*k+t*.39+sin(k*11.+t*.28)*1.9)
              +.62*sin(81.*k-t*.69)+.28*sin(153.*k+t*.4);
    float glow=pow(alignment,4.);rays*=smoothstep(.0,.17,length(uv));
    return (water+vec3(.033,.224,.28)*glow*(.79+.22*rays)
             +vec3(.42,.79,.72)*pow(alignment,18.))*exp(.072*cameraPosition.y);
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
    float mesh=sin(17.*u.y+cos(24.*u.x+t*.53))+cos(21.*u.x-1.4*sin(u.y*16.+t*.44));
    return .87+.13*sin(u.x*9.+u.y*6.+t)+.49*exp(-7.*abs(crest))+.36*exp(-8.*abs(mesh));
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
    [-.356,.037,-.029,.014],[-.322,.043,-.034,.019],[-.27,.052,-.041,.022],
    [-.19,.095,-.078,.038],[-.118,.133,-.123,.059],[-.035,.161,-.155,.075],
    [.058,.172,-.176,.089],[.157,.17,-.168,.09],[.235,.145,-.141,.082],
    [.295,.102,-.1,.069],[.342,.051,-.063,.045],[.368,.025,-.036,.028],
    [.381,.007,-.022,.018],[.385,-.005,-.011,.005]
  ];
  function section(u,k){
    const d=u*(rings.length-1),i=Math.min(rings.length-2,Math.floor(d)),f=d-i;
    const a=rings[Math.max(0,i-1)][k],b=rings[i][k],c=rings[i+1][k],e=rings[Math.min(i+2,rings.length-1)][k];
    return b+.5*f*(c-a+f*(2*a-5*b+4*c-e+f*(3*(b-c)+e-a)));
  }
  body.patch(78,44,true,(u,v)=>{
    const y=Math.sin(tau*v),z=Math.cos(tau*v),x=section(u,0);
    const height=section(u,2)+(section(u,1)-section(u,2))*(.5+.5*y);
    const lip=x-.183+.25*height-1.7*height*height;
    const gill=.007*Math.exp(-((lip-.016)**2)/.00029)-.002*Math.exp(-(lip**2)/.00009);
    return [x,height,z*(section(u,3)+gill),0,u,v,0];
  });
  // Eye and socket follow the oblique plane of the cheek.
  function oval(x,y,z,w,h,d,type,side,slant=0){
    body.patch(12,26,true,(u,v)=>{
      const a=Math.PI*(u-.5),b=tau*v;
      const X=Math.sin(a),Y=Math.cos(a)*Math.sin(b),Z=Math.cos(a)*Math.cos(b);
      return [x+w*X+d*Z*slant*side,y+h*Y,z+d*Z-slant*side*w*X,type,X,Y,side];
    });
  }
  // Membranes between rays end below the spines. Separate ventral blades
  // tuck behind the pectoral fans when the fish coasts.
  for(const s of [-1,1]){
    oval(.276,.047,.061*s,.036,.038,.013,1,s,.38);
    oval(.278,.048,.069*s,.028,.03,.012,2,s,.38);
    oval(.329,.017,.052*s,.004,.0025,.0018,3,s,.37);
    fins.patch(12,48,false,(u,v)=>{
      const a=-.76+1.21*v;
      const h=u*(.151+.029*Math.sin(Math.PI*v)+.003*Math.cos(15*tau*v));
      return [.143-h*Math.cos(a),-.023+h*.77*Math.sin(a)+.055*(v-.5),
        s*(.077+.05*u+.018*Math.sin(v*Math.PI)*u),6,u,v,s];
    });
    fins.patch(7,20,false,(u,v)=>[.133-.157*u-.05*v,-.132-.096*u+.047*v,
      s*(.025+u*(.022+.019*v)),7,u,v,s]);
  }
  oval(.367,-.009,0,.023,.006,.028,3,0);
  oval(.374,-.003,0,.018,.006,.025,4,1);
  oval(.373,-.016,0,.017,.006,.024,5,-1);
  fins.patch(16,72,false,(u,v)=>{
    const a=(v-.5)*1.64,r=u*(.239-.052*Math.pow(2*v-1,6)+.0018*Math.cos(17*tau*v));
    return [-.326-r*Math.cos(a),.005+(v-.5)*.065+.624*r*Math.sin(a),.006*Math.sin(tau*v)*u,8,u,v,0];
  });
  // Use the same section spline as the trunk. The previous straight fin
  // bases could open a slit of blue water along the underside in a turn.
  for(const s of [-1,1]){
    fins.patch(10,84,false,(u,v)=>{
      const dorsal=s===1;
      const station=(dorsal?7.93-6.98*v:5.43-4.19*v)/13;
      const x=section(station,0),base=section(station,dorsal?1:2);
      const crest=dorsal?.077-.029*Math.exp(-((v-.53)**2)/.006)+.017*Math.cos(9*v):.067;
      const spines=.0026*Math.cos(tau*(dorsal?23:14)*v);
      const edge=(crest+spines)*Math.pow(Math.sin(Math.PI*v),.49);
      return [x-u*(.026+.034*v),base+s*(u*edge-.012*(1-u)),
        .004*u*Math.sin(12*v),dorsal?9:10,u,v,0];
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
            float paddle=pulse.w+.39*side-u*.98+.19*sin(detail.z*5.);
            p.z+=side*u*(.024+.041*sin(paddle));
            p.x+=u*.028*cos(paddle);
            p.y+=u*.023*sin(paddle+.8);
          }
          if(kind>7.5&&kind<8.5){
            float bend=sin(pulse.x-4.7-.86*u);
            p.y*=1.-u*(.079+.064*bend);
            p.z+=.016*u*u*bend;
          }
          float w=max(.0,.21-p.x),phase=pulse.x-5.3*w;
          float kick=pulse.y*sin(phase)+pulse.z;
          p.z+=w*w*kick;
          p.x+=w*w*abs(kick)*.108;
          vec3 n=normal;
          n.x+=n.z*w*(2.*kick-5.3*w*pulse.y*cos(phase));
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
          vec3 L=normalize(vec3(.36,.86,-.28));
          vec3 H=normalize(V+L);
          float grazing=1.-clamp(dot(n,V),0.,1.);
          float diffuse=clamp(dot(n,L)*.63+.39,0.,1.);
          float gloss=0.,alpha=1.,coat=.078;
          vec3 scatter=vec3(0.),pigment=vec3(.79,.145,.036);
          if(k<.5){
            vec2 skin=localP.xy+vec2(.02,.3)*abs(localP.z);
            vec3 mottling=texture2D(grain,skin*.46).rgb;
            vec3 speck=texture2D(grain,skin*2.3).rgb;
            float h=x-.201+.29*y-1.06*y*y;
            float m=x+.043-.34*y+.019*sin(18.*y);
            float collar=abs(h)-.031-.006*sin(26.*y+.4);
            float saddle=abs(m)-.039-.036*exp(-285.*(y-.016)*(y-.016));
            float a=min(min(collar,saddle),abs(x+.282+.094*y)-.022);
            a+=.014*(mottling.g-.5)+.0045*(speck.b-.5)+.003*sin(58.*y+21.*x);
            float aa=clamp(.72*fwidth(a),.0011,.006);
            float white=1.-smoothstep(-aa,aa,a);
            float border=.0052+.007*(mottling.r-.54)+.004*smoothstep(.0,.15,y);
            float ink=1.-smoothstep(border-aa,border+aa,a);
            float belly=1.-smoothstep(-.16,-.018,y);
            pigment=mix(vec3(1.41,.188,.003),vec3(.65,.06,.003),smoothstep(-.02,.184,y));
            pigment+=belly*vec3(.38,.19,.036);
            pigment.g*=.81+.58*mottling.r;
            // Broken charcoal margins, mother-of-pearl bars and a fine
            // vermilion transition replace the uniformly black outlines.
            pigment=mix(pigment,vec3(.029,.012,.004)*(.45+1.37*mottling.b),ink);
            vec3 pearl=mix(vec3(.42,.65,.82),vec3(.96,1.04,1.02),smoothstep(-.14,.09,y));
            pigment=mix(pigment,pearl,white);
            // Scales overlap like shallow cups. Their highlights travel
            // with the view vector. Filter out a row before it aliases.
            vec2 st=vec2(75.*x+7.*y+14.*y*y,88.*y+7.*x*x-3.*x);
            vec2 foot=fwidth(st);
            float fade=(1.-smoothstep(.43,1.08,max(foot.x,foot.y)))*(1.-smoothstep(.164,.252,x));
            st.x+=.5*mod(floor(st.y),2.);
            vec2 b=fract(st)-.5;
            float seed=fract(52.98*fract(dot(floor(st),vec2(.06711,.00584))));
            float arc=b.x-.91*b.y*b.y;
            float seam=smoothstep(.19,.34,arc)*(1.-smoothstep(.34,.5,arc));
            float scale=fade*(.5+.5*cos(6.28*b.y));
            pigment*=1.+scale*((seed-.5)*.22-.23*seam);
            pigment*=.67+.42*mottling.g+.23*speck.b;
            pigment+=vec3(.18,.048,.017)*belly*(1.-white);
            pigment*=1.-.16*exp(-abs(y-.026+.048*x+.005*sin(28.*x))*340.)*fade;
            n=normalize(n+.12*(mottling-.5)+scale*vec3(-.14*arc,.23*(seed-.5)+.14*b.y,0.));
            float sheen=pow(clamp(dot(n,H),0.,1.),26.);
            gloss=scale*(.12+1.4*seam)*pow(seed,4.)*(.073+1.5*sheen);
            float gill=x-.183+.25*y-1.7*y*y;
            float fold=exp(-abs(gill)*395.)*(1.-smoothstep(.06,.115,abs(y)));
            pigment*=1.-.56*fold;
            pigment*=.71+.29*smoothstep(.36,1.23,length(vec2((x-.077)*10.,(y+.038)*15.)));
            pigment*=1.-.76*exp(-abs(y+.01+.1*(x-.38))*433.)*smoothstep(.329,.365,x);
            pigment*=1.-.43*exp(-abs(length(vec2(x-.276,y-.047))-.034)*181.);
            // Thin tissue passes a warm rim, strongest on the dorsal ridge.
            scatter=vec3(.78,.27,.05)*pow(grazing,2.)*smoothstep(.03,.177,y)*(1.-ink);
            scatter+=vec3(.085,.132,.17)*white*pow(grazing,1.6);
            coat=.19+.12*white;
          }else if(k<3.5){
            float r=length(region.yz);
            pigment=vec3(.024,.008,.003);
            if(k<1.5)pigment+=smoothstep(.67,1.,r)*vec3(.41,.105,.016);
            if(k>1.5&&k<2.5){
              float angle=atan(region.y,region.z+.00001);
              float ridge=.75+.19*sin(angle*38.+sin(angle*47.))+.12*sin(77.*angle+9.*r);
              float iris=smoothstep(.54,.63,r)*(1.-smoothstep(.8,.95,r));
              pigment=mix(vec3(.002,.003,.006),vec3(.78,.27,.035)*ridge,iris);
              vec3 sky=reflect(-V,n);
              scatter+=vec3(.083,.137,.175)*smoothstep(.46,.89,sky.y);
              gloss=2.9*pow(max(0.,dot(sky,normalize(vec3(.38,.9,.18)))),73.);
              vec2 spot=region.yz-vec2(.237,.37)+vec2(.16*V.x,.2*V.y);
              gloss+=1.65*exp(-176.*dot(spot,spot));
              coat=.88;
            }
          }else if(k>5.5){
            float u=region.y,v=region.z;
            float count=k<6.5?15.:k<7.5?8.:k<8.5?17.:k<9.5?23.:14.;
            float across=v*count+.085*sin(19.*v+3.*u)+.046*cos(44.*v+u*3.);
            float aa=clamp(fwidth(across),.025,.7);
            float ray=1.-smoothstep(.019,.119+aa*.37,abs(fract(across+.5)-.5));
            float fork=1.-smoothstep(.032,.105+aa*.24,abs(fract(across*2.+.5)-.5));
            ray=mix(ray,.71*ray+.37*fork,smoothstep(.51,.82,u));
            ray=mix(ray,.26,smoothstep(.36,.72,aa));
            vec3 vein=texture2D(grain,vec2(u*.21,v*.52)).rgb;
            float dist=u+.039*(vein.r-.5)+.016*sin(v*35.);
            float trim=smoothstep(.82,.9,dist)*(1.-smoothstep(.949,.99,dist));
            float ink=trim*(k<7.5?.59:.96);
            pigment=mix(vec3(.96,.126,.004),vec3(1.4,.43,.06),.27*u+.54*ray);
            pigment=mix(pigment,vec3(.019,.009,.003),ink);
            pigment*=.62+.62*vein.g;
            pigment+=vec3(.75,.69,.43)*smoothstep(.966,.999,dist);
            float trans=smoothstep(.11,.91,u)*(1.-ink);
            scatter=vec3(1.,.383,.048)*trans*(.115+.32*ray+.24*max(0.,n.y));
            alpha=clamp(.78+.22*ray+.44*trim-.38*u+.21*(vein.b-.5),0.,1.);
            coat=.05;
          }
          float light=max(0.,n.y);
          float highlight=pow(clamp(dot(n,H),0.,1.),k<.5?53.:97.);
          vec3 c=pigment*(vec3(.315,.27,.22)+.91*diffuse+.26*n.y);
          c+=vec3(1.,.91,.78)*(gloss+highlight*coat)+scatter;
          c+=vec3(.1,.2,.28)*grazing*grazing*(.27+.73*light);
          c+=vec3(.25,.27,.31)*pow(light,5.)*(.59+gloss);
          c*=refracted(world,time);
          gl_FragColor=vec4(throughWater(c,world,time),alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`});
    root.add(new THREE.Mesh(part.finish(),skin));
  }
  return clownPatrol(root,beat);
}

function clownPatrol(root,beat){
  let prev,alarm=0,phase=0,paddle=0;
  // Vary propulsion, with brief station keeping at the host. The tangent
  // of the patrol determines heading, with a small lead before each turn.
  const path=t=>{
    const a=.81*t+.284*Math.sin(1.09*t)+.104*Math.sin(1.78*t)+.222*Math.sin(.54*t);
    const dive=Math.pow(.5-.5*Math.cos(t*.618),6);
    return [.061*Math.sin(a)+.008*Math.sin(.33*t),
      .016*Math.sin(a*2.+.41)+.012*Math.sin(t*.73)-.06*dive,
      .079*Math.cos(a)+.011*Math.sin(t*.45)];
  };
  return (t,visitor,distance)=>{
    const dt=prev===undefined?0:clamp(t-prev,0,.1);
    if(prev===undefined||t<prev)alarm=phase=paddle=0;
    prev=t;
    root.visible=distance<5;
    if(!root.visible)return;
    const [x,y,z]=path(t),[fx,fy,fz]=path(t+.158),[bx,by,bz]=path(t-.084);
    const dx=fx-bx,dz=fz-bz,travel=Math.hypot(dx,dz);
    const r=Math.hypot(visitor.x-12-x,visitor.z+62.5-z,visitor.y+2.604-y);
    const threat=1-sstepGL(.14,.35,r);
    alarm+=(threat-alarm)*(1-Math.exp(-dt*(threat>alarm?7:1.9)));
    const speed=clamp(travel/.023,0,1.22);
    const thrust=(.81+.19*Math.sin(3.42*t))*speed+alarm*1.23;
    phase+=dt*(6.4+8.3*thrust);
    paddle+=dt*(14.-3.8*speed+1.22*Math.cos(1.6*t)+3.*alarm);
    const yaw=Math.atan2(-dz,dx),pitch=Math.atan2(fy-by,.019+travel);
    const banking=.055+.058*speed+.037*Math.sin(1.93*t);
    beat.value.set(phase,.028+.119*thrust,-.049*speed,paddle);
    root.position.set(12+x,-2.604+y-.046*alarm,-62.5+z-.155*alarm);
    root.rotation.set(-banking,yaw+.025*Math.sin(phase)+.085*Math.sin(t*2.31)*(1.-speed),
      pitch+.028*Math.sin(2.9*t)-.16*alarm,'YXZ');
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
  // Anchor the tentacles in the oral disc. Sample stable, bent centre lines
  // and sweep a ring perpendicular to each one. A vertical ring on a leaning
  // tentacle causes the old pinched, chisel-like silhouette.
  const strands=[],count=208;
  for(let i=0;i<count;i++){
    const a=i*2.39996,r=Math.sqrt(i/count);
    const x=r*.241*Math.cos(a),z=r*.196*Math.sin(a);
    const seed=rng(),thick=.004+.0045*rng(),bulb=.16+.63*rng();
    const l=.101+.075*rng()+.037*(1-r)-.15*z;
    const phase=tau*rng(),arc=tau*rng(),tone=rng();
    strands.push({x,z,l,a,r,thick,bulb,phase,arc,tone,seed,
      dx:.026*Math.sin(phase+3.06)+.026*Math.cos(a),
      dz:.031*Math.sin(arc+2.7)+.026*Math.sin(a)});
  }
  // Relax the bulb positions before sweeping the stems. Keep neighbours
  // apart in XZ so that a short tentacle cannot sprout out of a tall one.
  for(let k=0;k<5;k++)for(let i=0;i<count;i++){
    const p=strands[i];
    for(let j=0;j<i;j++){
      const q=strands[j];
      const x=p.x+p.dx-q.x-q.dx,z=p.z+p.dz-q.z-q.dz,d=x*x+z*z;
      const gap=.004+p.thick*(.84+p.bulb)+q.thick*(.84+q.bulb);
      if(d>=gap*gap)continue;
      const f=.47*(gap/Math.sqrt(d+1e-12)-1);
      p.dx+=x*f;p.dz+=z*f;q.dx-=x*f;q.dz-=z*f;
    }
  }
  for(const p of strands){
    const {x,z,r,l,a,phase,arc,dx,dz,thick,bulb}=p,line=p.line=[];
    for(let j=0;j<=10;j++){
      const u=j*.09,bend=Math.sin(Math.PI*j/10);
      const X=12+x+.016*bend*Math.sin(phase+u*3.4)+dx*j/10;
      const Z=-62.645+z+.019*bend*Math.sin(arc+u*3.)+dz*j/10;
      const Y=-2.886-.033*r*r+l*u+.013*Math.sin(5*a)*r;
      const w=thick*(1.-.23*u+bulb*Math.exp(-((u-.9)**2)/.018));
      line.push([X,Y,Z,w,u]);
    }
    const [ox,oy,oz,radius]=line[10],[px,py,pz]=line[9];
    for(let j=1;j<=4;j++){
      const angle=j*Math.PI/8;
      const f=radius*Math.sin(angle)/Math.hypot(ox-px,oy-py,oz-pz);
      line.push([ox+(ox-px)*f,oy+(oy-py)*f,oz+(oz-pz)*f,
        radius*Math.cos(angle),.9+.1*Math.sin(angle)]);
    }
  }
  for(const {line,tone,seed} of strands){
    const rings=line.map(([x,y,z,w,u],j)=>{
      const [ax,ay,az]=line[Math.max(0,j-1)],[bx,by,bz]=line[Math.min(j+1,14)];
      const dir=new THREE.Vector3(bx-ax,by-ay,bz-az).normalize();
      const a=new THREE.Vector3(dir.y,-dir.x,0).normalize();
      const b=new THREE.Vector3().crossVectors(a,dir).normalize();
      // Approximate canopy occlusion once, independent of camera movement.
      // Stem centres below neighbouring tips intercept less skylight.
      let shade=0;
      for(const other of strands){
        if(line===other.line)continue;
        const [px,py,pz,radius]=other.line[10],height=py-y;
        if(height<-.01||height>.132)continue;
        const d=(px-x-height*.29)**2+(pz-z+height*.31)**2;
        if(d<.0029)shade+=radius*radius/(d+.00039);
      }
      const gain=(.79+.37*seed)*Math.exp(-.64*shade);
      const tip=sstepGL(.72,1.,u),band=Math.exp(-((u-.771)**2)/.004);
      const red=.029+.139*u+.035*band+(.63+.55*tone)*tip;
      const green=.026+.28*u+.06*band+(.26-.31*tone)*tip;
      const blue=.031+.205*u+.022*band+(.12-.067*tone)*tip;
      return {x,y,z,w,u,a,b,rgb:[gain*red,gain*green,gain*blue]};
    });
    host.patch(14,9,true,(s,v)=>{
      const {x,y,z,w,u,a,b,rgb}=rings[Math.round(14*s)];
      const l=w*Math.cos(tau*v),m=w*Math.sin(tau*v);
      return [x+l*a.x+m*b.x,y+l*a.y+m*b.y,z+l*a.z+m*b.z,...rgb,u];
    });
  }
  const fishCenter={value:new THREE.Vector3()};
  const mat=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{time:clock,grain:{value:grain},fishCenter},
    vertexShader:`
      attribute vec4 detail;
      uniform float time;
      varying vec3 world,N,albedo;
      varying float stem;
      void main(){
        world=position;albedo=detail.rgb;N=normal;
        stem=detail.w;
        if(stem>0.){
          float a=1.42*time+world.x*13.+world.z*5.-stem*.92;
          world.xz+=stem*stem*vec2(.011*sin(a)+.002*sin(2.4*a),.007*cos(a));
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      uniform sampler2D grain;
      uniform float time;
      uniform vec3 fishCenter;
      varying vec3 world,N,albedo;
      varying float stem;
      ${REEF_LIGHT}
      void main(){
        vec3 v=normalize(cameraPosition-world),n=normalize(N);
        if(dot(v,n)<0.)n=-n;
        vec2 st=world.xy+world.z*vec2(.77,.51);
        vec3 rough=texture2D(grain,st*.49).rgb;
        vec3 pores=texture2D(grain,st*3.8).rgb;
        float hard=1.-smoothstep(0.,.17,stem);
        n=normalize(n+(pores-.5)*(.129+.57*hard));
        vec3 key=normalize(vec3(.29,.89,-.31));
        float lit=clamp(dot(n,key),0.,1.);
        float fres=pow(1.-clamp(dot(n,v),0.,1.),2.4);
        float ao=mix(.26,1.,smoothstep(-4.22,-2.58,world.y));
        vec3 color=albedo*mix(.95+.11*pores.b,.26+rough.g*.86+pores.b*.62,hard);
        color*=vec3(.14,.19,.23)+lit*.79+max(n.y,0.)*.26;
        color+=hard*vec3(.082,.054,.023)*smoothstep(.38,.8,rough.r)*lit;
        if(stem>0.){
          // Back scattering, clear mucus and an iridescent subterminal ring.
          float film=pow(max(0.,dot(n,normalize(v+key))),39.);
          float ring=exp(-abs(stem-.81)*54.);
          float crown=smoothstep(.7,.99,stem);
          float speckle=smoothstep(.69,.78,pores.b);
          color+=albedo*vec3(.24,.39,.2)*(.43+fres+.41*crown);
          color+=vec3(.039,.079,.04)*ring*(.6+rough.b);
          color+=vec3(.83,.94,1.)*(.73*film+.072*fres+.019*speckle)*stem*stem;
          color+=vec3(.32,.17,.065)*crown*fres;
          float ribs=sin(atan(n.x,n.z+.0001)*13.+stem*4.);
          color*=.97+.04*ribs*(1.-crown);
          color+=albedo*vec3(.079,.35,.29)*(1.-crown)*(.31+.69*rough.r);
          color*=.46+.54*smoothstep(.15,.98,stem);
          vec2 q=world.xz-fishCenter.xz-vec2(-.29,.31)*(fishCenter.y-world.y);
          float shade=exp(-105.*dot(q,q))*smoothstep(0.,.09,fishCenter.y-world.y);
          color*=1.-.53*shade;
        }
        color*=ao*refracted(world,time);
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
  fishCenter.value=scene.getObjectByName('Amphiprion').position;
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
        vec2 stepUV=vec2(stretch,1.)*.0055*strength;
        float coc=1.-center.a;
        vec3 light=center.rgb*center.rgb;
        float total=1.;
        if(coc>.05){
          float jitter=6.28*fract(52.982*fract(dot(floor(coord*vec2(textureSize(frameImage,0))),vec2(.06711,.00584))));
          vec2 q=vec2(cos(jitter),sin(jitter));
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
        light*=mix(vec3(1.),vec3(1.053,1.02,1.02),strength);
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
      float lensRange=max(.01,length(world-cameraPosition));
      float delta=abs(1.-focalRange/lensRange);
      gl_FragColor.a=1.-smoothstep(.043,.62,delta);`;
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
    const size=.001+.0058*rand(),phase=rand()*6.28;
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
        opacity=smoothstep(.32,.81,r)*(1.-smoothstep(2.4,4.5,r))*(.235+.153*sin(a*4.));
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
