// GLSL is the single source for native WebGPU and the explicit WebGL2 option.
// Colours in this game are authored in display space, like a gouache palette.
// Ground anchors in the same order as the two shop interiors.
const shopSites=[[-17,10,2.12],[-42,9,3.1]];
const shopSpace=shopSites.map(([x,z,h])=>`vec3(${x}.,${h},${z}.)`);
const programs={};
function shader(name,v,f,rt=false){ programs[name]={v,f,d:{},i:false,rt}; }
const breeze=`// All plants use the same travelling front, with quicker flutter on top.
vec2 front(vec2 p){
  // A broad travelling front breaks up across the slope. A second, shorter
  // wave lifts the tips just behind it. All phases are in world metres.
  float crosswind=dot(p,vec2(.13,.29));
  float bend=sin(crosswind+.36*uTime);
  float phase=dot(p,vec2(.397,-.154))-1.74*uTime+1.18*bend;
  float variationK=sin(.61*crosswind-.29*uTime+.27*phase);
  float swell=sin(phase);
  float crest=smoothstep(-.09,.99,swell)*(.71+.29*variationK);
  float ripple=sin(phase*2.36+.71*bend-.43*uTime);
  float sweep=.086+.095*swell+.429*crest+.061*ripple+.033*bend;
  return vec2(sweep*(1.+.53*weather.x),crest*(.82+.18*ripple));
}
vec3 branchWind(vec3 p){
  float phase=dot(p,vec3(.71,.89,-.416))-2.83*uTime;
  float strength=front(p.xz).x;
  return vec3(strength*.46+.041*sin(phase),.046*cos(phase)-.077*strength,-.158*strength);
}
`;
// Same longitudinal profile as the underhill floor, roof and river.
const cavernSpace=`
vec4 cavernSection(float x){
  float b=smoothstep(-105.,-97.,x)*(1.-smoothstep(-95.,-87.,x));
  float z=39.+10.*smoothstep(-106.,-85.,x);
  float north=z-3.+1.6*smoothstep(-105.,-101.,x)-11.2*smoothstep(-101.,-97.,x)*(1.-smoothstep(-96.,-91.,x));
  float bottom=5.3+.085*(x+109.)+2.85*smoothstep(-89.,-82.,x);
  return vec4(north,z+3.+2.*b,bottom,z+.49*sin((x+109.)*.71)+1.56*b);
}
`;
const common=`
uniform vec4 yearTint;
uniform float uTime,evening;
uniform vec3 heroPos;
uniform sampler2D grain,shadowTex,fieldMap;
uniform mat4 sunMatrix,duskVP;
uniform sampler2D duskDepth;
uniform sampler2D bodyShadow;
uniform mat4 bodyVP;
uniform vec3 sun;
float travellerLight(vec3 p){
  vec3 q=(bodyVP*vec4(p,1.)).xyz*.5+.5;
  float edge=max(abs(q.x-.5),abs(q.y-.5));
  if(edge>.498)return 1.;
  vec2 z=textureLod(bodyShadow,q.xy,0.).rg;
  return 1.-.93*smoothstep(.00025,.0016,q.z-dot(z,vec2(1.,1./255.)))*(1.-smoothstep(.39,.499,edge));
}
uniform sampler2D cloudMap;
uniform vec3 weather;
${breeze}
vec2 cloudUV(vec2 xz){
  return xz/1280.+vec2(.23,.51)+uTime*vec2(-.00165,.00054);
}
float openness(vec2 xz){
  vec4 column=textureLod(cloudMap,cloudUV(xz),2.65);
  return 1.-smoothstep(.061,.486,column.r+weather.x*.55+.041*weather.y);
}
vec2 cloudIntersection(vec3 p){
  return p.xz+sun.xz*((126.-p.y)/sun.y);
}
float cloud(vec3 p){return openness(cloudIntersection(p));}
vec3 airTint(){
  return mix(mix(vec3(.812,.887,.917),vec3(.959,.741,.604),evening),vec3(.502,.617,.697),weather.x);
}
float rayFan(vec3 view){
  vec3 right=normalize(cross(sun,vec3(.0,1.,.0)));
  vec2 radial=vec2(dot(right,view),dot(cross(right,sun),view));
  float angle=atan(radial.x,radial.y+.00001)*.159155;
  vec2 variation=textureLod(grain,vec2(angle+.001*uTime,.343-.003*uTime),.6).rg;
  return smoothstep(.425,.725,.6*variation.r+.4*variation.g);
}
vec3 haze(vec3 color, vec3 p){
  vec3 d=p-cameraPosition;
  float r=length(d);
  float k=1.-exp(-max(0.,r-6.)*(.0043+.0029*exp(-max(0.,p.y)*.07)));
  vec3 air=mix(vec3(.66,.842,.92),vec3(.33,.625,.84),smoothstep(.02,.45,d.y/max(r,.1)));
  air+=vec3(.23,.143,.041)*pow(max(0.,dot(d/max(r,.1),sun)),4.);
  air=mix(air,vec3(.98,.59,.46),evening*.75);
  float low=exp(-max(0.,p.y-2.)*.111)*smoothstep(23.,106.,r);
  air=mix(air,vec3(.93,.966,.833),low*.355);
  color+=vec3(.108,.069,.028)*pow(max(0.,dot(d/max(.01,r),normalize(vec3(-.55,.38,-.82)))),8.);
  float layer=exp(-.042*abs(p.y-6.))*smoothstep(17.,95.,r);
  vec3 mist=mix(vec3(.814,.932,.839),vec3(1.,.745,.493),evening);
  air=mix(air,mist,layer*.36);
  vec3 view=d/max(.01,r);
  float align=max(0.,dot(view,sun));
  float clearDay=dot(yearTint,vec4(1.))*(1.-evening)*(1.-max(weather.x,weather.y));
  vec3 column=mix(color,air,min(.944,.86*k+.21*low+.068*layer)*(1.-.41*clearDay));
  float rain=weather.x,veil=weather.y;
  vec3 skyMist=airTint();
  if(r>15.&&align>.62&&rain<.95){
    // Integrate lit intervals between the camera and the visible surface.
    vec2 start=cloudIntersection(cameraPosition);
    vec2 delta=(cloudIntersection(p)-start)*.25;
    float sunbeam=.0;
    for(int i=0;i<4;i++)sunbeam+=openness(start+(float(i)+.5)*delta);
    float glow=(.25*sunbeam)*smoothstep(.62,.98,align)*(1.-exp(-r*.018))*(1.-rain);
    glow*=.66+.92*rayFan(view);
    column+=mix(vec3(.173,.142,.063),vec3(.278,.156,.066),evening)*glow;
  }
  if(veil>.001||rain>.001){
    float lowFog=1.-smoothstep(11.,51.,p.y);
    float wet=1.-exp(-max(0.,r-4.)*(.013*rain+.028*veil*(.24+.76*lowFog)));
    column=mix(column,skyMist,wet*.931);
  }
  // Rolling banks hang in the valleys. Sightlines through the layer depend
  // on both end points, keeping peaks and nearby surfaces unobscured.
  if(cameraPosition.y>25.&&p.y<31.&&r>19.){
    float hit=clamp((cameraPosition.y-22.)/max(.01,cameraPosition.y-p.y),0.,1.);
    vec2 uv=mix(cameraPosition.xz,p.xz,hit)*.0036+vec2(.32-.0018*uTime,.46);
    vec2 bank=textureLod(grain,uv,1.).rg;
    float roll=smoothstep(.43-.2*veil,.758,.78*bank.r+.22*bank.g);
    float vis=smoothstep(25.,49.,cameraPosition.y)*(1.-smoothstep(12.,31.,p.y))*smoothstep(19.,53.,r);
    column=mix(column,skyMist+.09*bank.g,vis*roll*(.43+.54*veil)*(1.-.52*clearDay));
  }
  return column;

}
float exposure(vec3 p,vec3 q,vec3 data){
  if(max(abs(q.x-.5),abs(q.y-.5))>.499)return 1.;
  float blocked=smoothstep(.00034,.00166,q.z-dot(data.rg,vec2(1.,1./255.)));
  // Blue stores whether the first occluder is a tree canopy.
  if(blocked*data.b>.01){
    vec2 leaf=(p.xz-p.y*sun.xz/sun.y)*.097;
    leaf+=.009*vec2(sin(p.z*.74+1.43*uTime),cos(.79*p.x+.96*uTime));
    leaf-=vec2(.046,-.016)*front(p.xz).x;
    vec2 gaps=textureLod(grain,leaf,0.).rg;
    float cluster=.53*gaps.x+.47*gaps.y;
    float penumbra=smoothstep(.458,.713,cluster);
    float pinhole=smoothstep(.531,.665,cluster+.122*(gaps.y-.5));
    blocked*=1.-data.b*(.043+.28*penumbra+.655*pinhole)*(1.-.64*weather.x);
  }
  return 1.-blocked;
}
float shadowAt(vec3 p){
  float a=1.,b=1.;
  if(evening<.999){
    vec3 q=(sunMatrix*vec4(p,1.)).xyz*.5+.5;
    a=exposure(p,q,textureLod(shadowTex,q.xy,0.).rgb);
  }
  if(evening>.001){
    vec3 q=(duskVP*vec4(p,1.)).xyz*.5+.5;
    b=exposure(p,q,textureLod(duskDepth,q.xy,0.).rgb);
  }
  return mix(a,b,evening);
}
vec3 light(vec3 pigment, vec3 n,vec3 p,float visibility){
  float lam=dot(n,sun);
  float side=smoothstep(-.076,.176,lam)*visibility*(1.-.68*weather.x-.23*weather.y);
  vec3 shade=mix(vec3(.254,.317,.489),vec3(.498,.65,.831),.5+.5*n.y);
  vec3 bright=vec3(1.206,1.131,.967)*(.774+.26*max(0.,lam));
  vec3 lit=pigment*mix(shade,bright,side);
  lit=mix(lit,pigment*vec3(.492,.617,.734),weather.x*.31);
  return lit*mix(vec3(1.),vec3(1.06,.69,.64),evening)+vec3(.038,.058,.104)*(1.-side);
}
`;
shader('cast',`attribute vec4 paint;
varying float leaves;
void main(){leaves=1.-step(.49,abs(paint.a-2.));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
`varying float leaves;
void main(){float d=gl_FragCoord.z;gl_FragColor=vec4(floor(d*255.)/255.,fract(d*255.),leaves,1.);}`,true);
shader('sky',`varying vec3 ray;
void main(){ray=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}`,common+`
varying vec3 ray;
uniform float skySteps;
void main(){
  vec3 d=normalize(ray);
  float y=max(.0,d.y);
  float storm=weather.x,mist=weather.y;
  float facing=max(0.,dot(d,sun));
  vec3 zenith=mix(vec3(.081,.404,.733),vec3(.28,.255,.506),evening);
  vec3 middle=mix(vec3(.214,.679,.867),vec3(.914,.493,.394),evening);
  vec3 rim=mix(vec3(.932,.962,.901),vec3(1.,.825,.494),evening);
  float clearDay=dot(yearTint,vec4(1.))*(1.-evening)*(1.-max(storm,mist));
  zenith=mix(zenith,vec3(.044,.29,.69),clearDay);
  middle=mix(middle,vec3(.095,.507,.904),clearDay);
  rim=mix(rim,vec3(.58,.841,.998),clearDay);
  vec3 sky=mix(rim,middle,smoothstep(-.035,.29,y));
  sky+=yearTint.w*vec3(.095,.056,.0)*clearDay;
  sky=mix(sky,zenith,smoothstep(.21,.88,y));
  sky=mix(sky,vec3(.8,.91,.917),mist*.32);
  sky=mix(sky,mix(vec3(.633,.731,.762),vec3(.173,.262,.38),smoothstep(.01,.74,y)),storm);
  vec2 high=d.xz/(.28+y)*vec2(.27,1.09)+vec2(-uTime*.0019,.43);
  float cirrus=texture2D(grain,high).r*.73+texture2D(grain,high*1.8).g*.27;
  sky=mix(sky,rim,(.38-.21*clearDay)*smoothstep(.47,.79,cirrus)*smoothstep(.097,.44,y));
  vec3 gold=mix(vec3(.989,.911,.732),vec3(1.,.631,.315),evening);
  sky+=gold*(.35*pow(facing,11.)+.43*pow(facing,78.)+1.55*smoothstep(.9988,.99931,facing))*(1.-storm);

  // Front-to-back march through a world-space slab. Its lower boundary and
  // cloud tops move together while the fine turbulent field drifts faster.
  float alpha=0.;
  vec3 sum=vec3(0.);
  // Anchor samples on concentric shells, not horizontal planes. At low
  // viewing angles the latter slice distant clouds into visible stripes.
  float rise=max(.064,d.y);
  float bottom=99.-cameraPosition.y;
  float stepLog=.52/skySteps;
  float first=ceil(log(max(130.,bottom/rise+130.))/stepLog);
  float radius=exp(first*stepLog);
  float growth=exp(stepLog);
  vec2 drift=vec2(.0031,-.0016)*uTime;
  vec3 cool=mix(vec3(.524,.693,.838),vec3(.487,.382,.529),evening);
  vec3 warm=mix(vec3(1.036,1.017,.965),vec3(1.17,.726,.415),evening);
  cool=mix(cool,vec3(.194,.258,.367),storm);
  warm=mix(warm,vec3(.712,.789,.856),storm);
  float lining=.064+.32*pow(facing,9.);
  for(int i=0;i<22;i++){
    float distanceToCell=radius-130.;
    float h=distanceToCell*rise-bottom;
    if(h>118.||alpha>.989||d.y<.064)break;
    radius*=growth;
    float lod=clamp(log2(radius*stepLog*.077),.0,3.1);
    vec2 xz=cameraPosition.xz+d.xz*distanceToCell;
    vec2 uv=cloudUV(xz);
    vec4 stack=textureLod(cloudMap,uv,lod);
    float height=stack.r+storm*(.28+.46*stack.b)+mist*.073;
    if(height<=.1||h>height*102.+29.)continue;
    vec2 turbulence=textureLod(grain,uv*6.17+drift+vec2(h*.0022,h*.0036),lod*.55).rg;
    float ripple=(turbulence.x-.5)*25.+(turbulence.y-.5)*11.+(stack.a-.5)*8.;
    float base=19.-15.*stack.g+5.*(stack.b-.5)-storm*6.;
    float edge=min(h-base+ripple*.41,12.+height*102.+ripple-h);
    float density=smoothstep(-2.,6.,edge)*smoothstep(.1,.212,height);
    density*=smoothstep(0.,4.,h)*(1.-smoothstep(109.,118.,h));
    if(density<=0.)continue;
    float opacity=1.-exp(-density*min(1.53,radius*stepLog*.076));
    vec4 forward=textureLod(cloudMap,uv+.018*sun.xz,lod+.54);
    float depth=forward.r*102.+11.-h-23.*sun.y+storm*35.;
    float lightK=.16+.37*smoothstep(.05,.72,h/100.)+.51*(1.-smoothstep(-10.,38.,depth));
    lightK+=.36*(turbulence.x-.5)+.24*(stack.a-.5);
    vec3 tint=mix(cool,warm,smoothstep(.19,.89,lightK));
    float silver=(1.-smoothstep(-2.,14.,edge))*lining;
    tint+=gold*(1.-storm)*silver;
    float weight=(1.-alpha)*opacity;
    sum+=weight*tint;
    alpha+=weight;
  }
  // A narrow lit edge against the blue retains the painted silhouette.
  float outline=smoothstep(.14,.57,alpha)*(1.-smoothstep(.57,.92,alpha));
  sum+=gold*outline*(.105+.21*evening)*(1.-storm);
  float reveal=smoothstep(.064,.245,y);
  sky=sky*(1.-alpha*reveal)+sum*reveal;
  sky+=gold*pow(facing,28.)*(.13+.21*(1.-alpha))*(1.-storm);
  if(facing>.62)sky+=gold*rayFan(d)*.155*smoothstep(.62,.93,facing)*(1.-storm);
  sky=mix(sky,mix(vec3(.869,.917,.93),vec3(.959,.741,.57),evening),mist*.72*(1.-smoothstep(.08,.4,y)));
  gl_FragColor=vec4(sky,1.);
}
`);
const pressure=`
uniform sampler2D pressureMap;
uniform vec2 patchOrigin;
vec3 windTrail(vec2 point){
  vec2 delta=point-patchOrigin;
  if(max(abs(delta.x),abs(delta.y))>9.94)return vec3(0.);
  vec3 mark=textureLod(pressureMap,delta*.05+.5,0.).rgb;
  return vec3((mark.rg*2.-1.)*mark.b,mark.b);
}
`;
const surfaceV=pressure+`
uniform float uTime;uniform vec3 weather;
${breeze}
attribute vec4 paint;
varying vec3 P,N;
varying vec2 cloth;
varying vec4 hue;
void main(){
  vec3 p=position;
  if(paint.w>1.5&&paint.w<2.5){
    p+=branchWind(position);
  }else if(paint.w>16.&&paint.w<16.5){
    // A branch joint shares the displacement of both adjoining segments.
    p+=branchWind(position)*((paint.w-16.)*2.5);
  }
  if(paint.w>10.5&&paint.w<11.5){
    float wind=front(p.xz).x;
    vec3 trail=windTrail(p.xz);
    float tip=clamp((paint.w-10.6)*2.5,0.,1.);
    p.x+=tip*(.32*wind+.273*trail.x);
    p.z+=tip*(-.12*wind+.024*sin(p.x*1.31+2.11*uTime)+.273*trail.y);
    p.y-=tip*(.165*trail.z+.64*(1.-smoothstep(.48,1.14,distance(position,cameraPosition))));
  }
  if(paint.w>18.9&&paint.w<19.5){
    float tip=(paint.w-19.)*2.5;
    float gust=front(position.xz).x;
    p.x+=tip*(.048+.073*sin(4.81*uTime+p.z*2.41)+.62*gust);
    p.y+=tip*.13*gust;
    p.z-=tip*.23*gust;
  }
  cloth=p.xz;
  hue=paint;
  P=(modelMatrix*vec4(p,1.)).xyz;
  N=mat3(modelMatrix)*normal;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
// Only the waterfall and crown shaders discard. Keep their branches out
// of the ground path so tile GPUs can reject covered fragments early.
const surfaceHead=common+cavernSpace+`
uniform float porcelain;uniform sampler2D laneMap;
varying vec3 P,N;
varying vec2 cloth;
varying vec4 hue;
void main(){
  vec3 n=normalize(N+vec3(.00001)),v=normalize(cameraPosition-P);
  if(dot(v,n)<0.)n=-n;
  float kind=hue.w;
  vec3 base=hue.rgb;
  vec2 uv=P.xz+P.y*vec2(.46,.28);
  vec4 marks=texture2D(grain,uv*.082);
  float fine=texture2D(grain,uv*.452).g;
  float shade=shadowAt(P+n*.19+sun*.18);
  shade*=.64+.36*cloud(P);
`;
const damp=`
  if(weather.z>.001&&(kind<1.5||kind>13.5||(kind>5.5&&kind<9.5))){
    float wet=weather.z*smoothstep(.15,.76,marks.g*.44+marks.r*.36+.28*n.y);
    vec3 reflected=reflect(-v,n);
    float grazing=pow(1.-clamp(dot(v,n),0.,1.),3.);
    float sheen=pow(max(.0,dot(reflected,sun)),23.)*(1.-weather.x);
    result=mix(result,result*.75+airTint()*(.16*grazing+.35*sheen+.054),wet);
  }
`,lantern=`
  if(evening>.001&&kind<11.5&&abs(kind-6.)>.5){
    float lamp=texture2D(laneMap,.5+P.xz*(3./512.)).g;
    result+=lamp*evening*vec3(.339,.157,.036)*(.65+.41*marks.r);
  }
`,bounce=`
  // Warm bounce under the rafters, independent of the outdoor shadow map.
  if(P.z>6.5&&P.z<12.6&&P.x< -14.){
    vec3 q=P-(P.x> -30.?${shopSpace[0]}:${shopSpace[1]});
    if(abs(q.x)<2.77&&abs(q.z)<2.14&&q.y>0.&&q.y<3.55){
      vec3 delta=q-vec3(1.82,1.,-1.42);
      float ember=(.78+.07*sin(uTime*7.)+.04*cos(uTime*13.))/(.63+dot(delta,delta));
      float lamps=1.-smoothstep(0.,2.1,length(q-vec3(0.,2.24,-.32)));
      float lightPool=.06+ember*.71+.16*lamps+.064*evening;
      if(abs(kind-18.)>.5&&abs(kind-4.)>.5)
        result=mix(result,base*vec3(.87,.79,.76),.30)+base*lightPool*vec3(.93,.56,.25);
    }
  }
  // Cool bounce from the mineral seams, with a warm pool at each gate.
  if(P.z< -54.&&P.z> -67.&&abs(P.x+24.)<3.){
    float aisle=smoothstep(54.,57.,-P.z)*(1.-smoothstep(64.,67.,-P.z));
    float floorY=2.3+.49*(-P.z-56.);
    float vault=aisle*(1.-smoothstep(4.,5.6,P.y-floorY));
    float seam=.61+.24*sin(P.z*2.2+P.x)+.13*sin(1.73*uTime+P.z);
    float bounce=exp(-abs(P.z+56.)*.81)+exp(-abs(P.z+65.)*.75);
    result+=vec3(.166,.147,.081)*bounce*(.3+.7*max(n.y,0.));
    result=mix(result,result*vec3(.48,.71,.88)+vec3(.042,.236,.243)*seam,
      vault*step(.5,abs(kind-4.)));
  }
  if(P.x>=-109.1&&P.x<=-81.9&&P.z>29.&&P.z<54.){
    vec4 section=cavernSection(P.x);
    float level=P.y-section.z;
    float edge=min(P.z-section.x,section.y-P.z);
    float bank=abs(P.z-section.w);
    if(level<6.98&&edge>-.51){
      float depth=smoothstep(0.,5.7,min(P.x+109.,-82.-P.x));
      vec2 bedUV=vec2(P.x*.63,P.z*.78+P.y*.38);
      vec4 grit=texture2D(grain,.19*bedUV);
      float jadeLight=.6+.22*sin(P.x*1.46+P.z*.8)+.18*sin(P.z*2.6+uTime);
      float amber=1./(.75+dot(P.xz-vec2(-96.75,35.2),P.xz-vec2(-96.75,35.2))*.15);
      float glint=1.-smoothstep(0.,3.6,bank);
      if(kind>26.5&&kind<27.5){
        vec2 flow=vec2((P.x+uTime*1.4)*.34,(P.z-section.w)*.73);
        vec4 threads=texture2D(grain,flow*.46+.04*grit.gb);
        float lens=sin(18.*distance(P.xz,heroPos.xz)-7.4*uTime);
        float stepWave=(1.-smoothstep(.1,1.28,distance(P.xz,heroPos.xz)))*(1.-smoothstep(.25,.86,abs(P.y-heroPos.y)));
        float ripple=threads.r*.64+.36*texture2D(grain,flow*.97+.04*threads.rg).g;
        float glaze=sin(11.*flow.y+1.8*flow.x+3.*ripple);
        float foam=smoothstep(.75,.95,bank+.18*ripple+.05*glaze);
        result=mix(vec3(.026,.24,.31),vec3(.17,.78,.68),.79*ripple+.17*glaze);
        result+=vec3(.39,.62,.6)*(foam*.45+.39*smoothstep(.61,.86,ripple)+stepWave*.22*(1.+lens));
        result+=vec3(.25,.31,.4)*pow(1.-abs(v.y),3.);
      }else if(abs(kind-4.)>.5){
        float strata=smoothstep(.47,.77,grit.b+.31*sin(5.3*P.y+P.x*.53+P.z*.79+grit.r*3.));
        float facet=.58+.26*n.y+.16*abs(n.x);
        vec3 c=result*vec3(.44,.63,.84)+base*facet*(.27+.14*strata);
        c+=vec3(.026,.19,.215)*jadeLight*(.56+glint)*(.44+grit.g);
        c+=vec3(.51,.26,.082)*amber*(.41+.59*facet);
        c+=vec3(.075,.1,.16)*(1.-smoothstep(0.,3.6,distance(P,heroPos+vec3(0.,1.,0.))));
        result=mix(result,c,depth);
      }
    }
  }
  if(kind>24.5&&kind<25.5){
    vec2 p=P.xz+vec2(41.5,68.7);
    float ripple=texture2D(grain,.16*p+vec2(.013,-.037)*uTime).g;
    float rim=length(p*vec2(.67,.46));
    float ring=sin(length(p-vec2(-.61,.75))*27.-4.*uTime+1.9*ripple);
    float stepWave=sin(distance(P.xz,heroPos.xz)*18.-8.*uTime);
    float contact=(1.-smoothstep(.08,.64,abs(heroPos.y-P.y)))*(1.-smoothstep(.3,1.4,distance(P.xz,heroPos.xz)));
    result=mix(vec3(.061,.29,.35),vec3(.42,.75,.59),smoothstep(.24,.99,rim+.18*ripple));
    result+=vec3(.26,.31,.27)*smoothstep(.57,.95,ripple+.092*ring+.15*contact*stepWave);
    result+=vec3(.26,.34,.38)*pow(1.-abs(v.y),3.);
    result*=1.-.31*evening;
  }
`,finishSurface=`
  gl_FragColor=vec4(haze(result,P),1.);
}`;
const stoneTint=`
    // Worn stone. Broad strata get broken edges, lichen catches on ledges.
    float strata=fract(P.y*.68+.57*marks.r+.09*fine);
    base*=.826+.172*marks.g+.127*fine+.072*smoothstep(.38,.41,strata);
`;
const rimLight=`
  if(kind>2.5&&kind<3.5){
    float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
    float edge=smoothstep(-.38,.48,dot(n,sun));
    result+=mix(vec3(.12,.204,.264),vec3(.57,.415,.164),edge)*rim;
    result+=base*vec3(.119,.141,.124)*max(0.,-n.y);
    result=mix(result,result*vec3(.83,.87,1.04),.37*(1.-edge));
  }
`;
const costume=rimLight+`  if(kind>19.5&&kind<22.5){
    // Warm skylight on skin, clean pigment around the eyes and a broad
    // blue-violet sheen across the swept hair. Never shade the pupils as metal.
    float facing=clamp(dot(n,v),0.,1.);
    float direct=smoothstep(-.43,.53,dot(n,sun))*shade;
    float fill=.24+.76*direct;
    if(kind<20.5){
      vec3 cool=mix(vec3(.675,.554,.621),vec3(.865,.685,.613),.5+.5*n.y);
      result=base*mix(cool,vec3(1.13,1.065,.949),fill);
      result+=vec3(.175,.079,.054)*pow(1.-facing,3.);
    }else if(kind<21.5){
      result=base*(.832+.203*direct);
    }else{
      float shine=pow(max(dot(n,normalize(sun+v)),0.),9.);
      result=base*(.69+.46*direct)+vec3(.097,.116,.172)*shine*shade;
      result+=mix(vec3(.08,.154,.203),vec3(.51,.303,.152),direct)*pow(1.-facing,3.);
    }
    result*=mix(vec3(1.),vec3(1.045,.805,.746),evening);
  }
  if(kind>22.5&&kind<23.5){
    float fold=smoothstep(-.21,.48,dot(n,sun))*shade;
    result=base*mix(vec3(.603,.514,.594),vec3(1.095,1.047,.974),fold);
    result+=vec3(.193,.103,.057)*pow(1.-clamp(dot(n,v),0.,1.),3.);
    result*=mix(vec3(1.),vec3(1.,.76,.676),evening);
  }
`;
const mineral=`
  if(kind>15.5&&kind<16.5){
    vec2 bark=vec2(P.x*.76+P.z*.58,P.y*.134);
    vec4 furrow=texture2D(grain,bark*.56+.061*marks.rg);
    float crack=1.-smoothstep(.026,.168,furrow.b);
    float lip=smoothstep(.14,.19,furrow.b)*(1.-smoothstep(.2,.3,furrow.b));
    base*=.76+.31*furrow.g+.21*fine-.32*crack+.136*lip;
    float moss=smoothstep(.4,.76,.51*marks.r+.32*fine+.31*n.z+.21*n.y);
    base=mix(base,vec3(.316,.418,.126)*(.69+.58*furrow.a),moss*.83);
  }else if(kind>13.5&&kind<14.5){
    vec2 plane=vec2(.73*P.x-.54*P.z,P.y+.19*P.z+.11*P.x);
    vec4 fracture=texture2D(grain,plane*vec2(.081,.154)+.043*marks.rg);
    float distanceK=1.-smoothstep(18.,82.,length(P-cameraPosition));
    float vein=1.-smoothstep(.018,.129,fracture.b);
    float layers=fract(plane.y*1.87+.38*marks.r+.155*fine);
    base*=.73+.34*fracture.a+.22*fine+.18*marks.g;
    base*=1.+distanceK*(.124*smoothstep(.86,.94,layers)-.33*vein+.116*smoothstep(.09,.17,fracture.b));
    float moss=smoothstep(.51,.71,.45*marks.r+.28*fine+.38*n.y+.09*fracture.a);
    vec3 lichen=mix(vec3(.21,.338,.155),vec3(.68,.742,.287),marks.g);
    base=mix(base,lichen,moss*.84);
    base*=.66+.34*smoothstep(.14,1.23,P.y+.39*marks.r);
    n=normalize(n+vec3(marks.r-.5,fracture.a-.53,marks.g-.5)*.23);
  }else `;
const leafy=`if(kind<.5){
`+stoneTint+`
  }else if(kind<2.5){
    // Cut a sightline through foliage when the orbit camera enters a crown.
    vec3 toHero=heroPos+vec3(0.,1.2,0.)-cameraPosition;
    float along=clamp(dot(P-cameraPosition,toHero)/max(.001,dot(toHero,toHero)),0.,1.);
    #ifdef CUT_CROWN
    if(distance(P,cameraPosition+along*toHero)<mix(.73,1.06,along))discard;
    #endif
    vec2 twig=vec2(.68*P.x-.72*P.z,P.y+.3*P.x+.34*P.z);
    float leaf=texture2D(grain,twig*.289+.052*marks.rg).r;
    float fleck=smoothstep(.463,.551,leaf*.73+.27*fine);
    float leafSun=smoothstep(.13,.4,base.r);
    base=mix(base,vec3(.98,.635,.69),yearTint.x*leafSun*smoothstep(.53,.66,leaf)*.94);
    base*=1.+yearTint.y*vec3(-.24,.038,.11);
    base=mix(base,mix(vec3(.74,.188,.058),vec3(.976,.644,.072),marks.g),yearTint.z*(.27+.73*leafSun));
    base=mix(base,vec3(.85,.929,.99),yearTint.w*smoothstep(.03,.67,n.y+.93*(leaf-.46)));
    base*=.71+.24*marks.g+.32*fleck;
    base+=vec3(.12,.132,.043)*smoothstep(.58,.69,fine)*fleck;
    base+=vec3(.14,.114,.016)*fleck*max(.0,n.y);
    n=normalize(n+vec3(.5-leaf,.45,.5-marks.g)*.67);
    shade=.39+.61*shade;
  }
`;
const foliageLight=`
  vec3 result=light(base,n,P,shade);
`+damp+`
  if(kind>1.5&&kind<2.5){
    float through=pow(max(.0,dot(-v,sun)),3.);
    result+=base*vec3(.79,.64,.15)*through*(.55+.45*fine);
  }
`;
const props=mineral+leafy+`  else if(kind>5.5&&kind<6.5){
    // Offset rows, darkened overlaps and a narrow sunlit bevel on each tile.
    vec2 tile=vec2(abs(n.x)>.51?P.z:P.x,P.y)*vec2(3.24,4.1);
    tile.x+=.5*mod(floor(tile.y),2.);
    vec2 cell=fract(tile);
    float grout=1.-smoothstep(.016,.054,min(cell.x,1.-cell.x));
    float seam=cell.y-.132*pow(abs(cell.x*2.-1.),2.);
    float g=texture2D(grain,floor(tile)/29.).g;
    float detail=.78+.12*cell.y+.33*g-.17*grout-.26*(1.-smoothstep(-.01,.074,seam))+.17*step(.849,cell.y);
    float belly=1.-abs(2.*cell.x-1.);
    detail+=.165*belly-.094*smoothstep(.79,.911,cell.x)+.094*smoothstep(.54,.697,marks.r);
    base*=mix(detail,1.,smoothstep(13.,45.,length(cameraPosition-P)))+marks.g*.123-.061;
  }else if(kind>6.5&&kind<7.5){
    float age=smoothstep(.28,.76,.44*marks.r+.41*marks.g+.15*fine);
    float bloom=smoothstep(.32,.59,.56*fine+.51*marks.g);
    base*=vec3(.992,.936,.848)*(.819+.156*age+.104*fine+.059*bloom);
  }else if(kind>7.5&&kind<8.5){
    float wood=texture2D(grain,vec2((P.x+P.z)*1.35,P.y*.133+.036*marks.g)).g;
    base*=.703+.27*wood+.148*fine+.119*step(.59,wood);
  }else if(kind>8.5&&kind<9.5){
    vec2 tile=vec2(P.x+P.z,P.y)*vec2(1.53,3.29)+.086*vec2(fine,marks.r);
    tile.x+=.5*mod(floor(tile.y),2.);
    vec2 border=abs(fract(tile)-.5);
    float edge=smoothstep(.411,.486,max(border.x,border.y));
    base*=.649+.464*texture2D(grain,floor(tile)/19.).r+.23*fine-.352*edge+.14*smoothstep(.81,.882,fract(tile.y));
  }else if(kind>16.5&&kind<17.5){
    base*=.891+.139*fine+.096*marks.r;
  }
`+foliageLight+costume+`
  if(kind>3.5&&kind<4.5)result=base*(1.+.09*sin(3.5*uTime+P.y));
  if(kind>11.5&&kind<12.5){
    float u=clamp((abs(cloth.x)-.05)/2.78,0.,1.);
    float v=(cloth.y+.76-.96*u*u)/(1.69-.88*u+.145*cos(18.8495*u));
    float tooth=abs(fract(u*8.)-.5);
    float quill=abs(v-.69+tooth*.62);
    float ink=1.-smoothstep(.051,.07,quill);
    vec3 trim=mix(vec3(1.,.929,.617),vec3(.043,.28,.318),step(.5,fract(u*4.)));
    result=mix(result,mix(vec3(.026,.382,.446),vec3(.379,.935,.859),u+.1*marks.g),porcelain);
    trim=mix(trim,vec3(1.,.939,.719),porcelain);
    result=mix(result,trim,ink);
    result=mix(result,vec3(.42,.151,.036),.75*(1.-smoothstep(.003,.02,abs(v-.848))));
  }
  if(kind>10.5&&kind<11.5)result=mix(result,base,.32);
  if(kind>9.5&&kind<10.5){
    vec3 reflection=reflect(-v,n);
    float sky=smoothstep(-.38,.31,reflection.y+.39*(marks.g-.5));
    vec3 glass=mix(vec3(.09,.213,.225),vec3(.365,.57,.633),sky);
    float gleam=sin((P.y-.54*(P.x+P.z))*19.);
    glass+=vec3(.056,.072,.078)*smoothstep(.66,.77,gleam)*sky;
    result=mix(glass,base*vec3(1.28,1.064,.783)*(.85+.31*marks.r),.09+.9*evening);
  }
  if(kind>17.5&&kind<18.5){
    result=mix(base*.91,vec3(1.3,.873,.376),evening)*(.935+.065*sin(71.*P.y));
  }
`+lantern+`
  if(kind>16.5&&kind<17.5||kind>18.9&&kind<19.5){
    result=mix(result,base,.24*(1.-weather.x));
  }
`;
shader('solid',surfaceV,surfaceHead+props+bounce+finishSurface);
shader('crown',surfaceV,'#define CUT_CROWN\n'+programs.solid.f);
shader('soil',surfaceV,surfaceHead+`
  vec2 paving=texture2D(laneMap,.5+P.xz*(3./512.)).rg;
  {
    float lush=marks.r*.61+.29*marks.g+.1*fine;
    base*=.72+.38*lush+.168*smoothstep(.5,.52,lush);
    vec2 wall=vec2(dot(P.xz,vec2(.74,.55)),P.y);
    vec4 stratum=texture2D(grain,wall*vec2(.03,.074)+.034*marks.rg);
    float rock=stratum.r;
    float seam=fract(P.y*.42+.22*rock+.083*marks.g+.045*wall.x);
    float cut=texture2D(grain,wall*vec2(.19,.035)+.067*rock).g;
    float ridge=1.-smoothstep(.029,.17,stratum.b);
    vec3 cliff=mix(vec3(.218,.234,.275),vec3(.61,.509,.407),.36*stratum.a+.64*rock);
    cliff*=.83+.38*cut+.112*smoothstep(.69,.75,seam)-.157*ridge;
    float growth=smoothstep(.53,.712,.45*rock+.23*marks.r+.16*fine+.188*n.y);
    cliff=mix(cliff,vec3(.32,.428,.145)*(.68+.54*marks.g),growth);
    float slope=n.y+.24*(lush-.52)+.16*(stratum.a-.5);
    base=mix(cliff,base,smoothstep(.498,.802,slope));
    float beach=P.y+.27*(lush-.5);
    vec3 grit=mix(vec3(.36,.317,.253),vec3(.867,.74,.461),smoothstep(.06,.39,beach));
    base=mix(grit*(.72+.3*fine+.19*marks.r),base,smoothstep(.19,.97,beach+.31*(.65-slope)));
    shade*=travellerLight(P);
    vec4 field=texture2D(fieldMap,P.xz/384.+.5);
    float grassland=smoothstep(.65,.92,n.y)*smoothstep(.66,1.36,P.y)*(1.-field.g);
    float needles=smoothstep(.32,.83,field.a+.34*(marks.g-.53)+.24*(fine-.5));
    vec3 mulch=mix(vec3(.181,.274,.149),vec3(.531,.328,.125),smoothstep(.36,.72,lush));
    base=mix(base,mulch*(.68+.57*fine),needles*grassland*.91);
    float edge=smoothstep(.1,.82,field.a);
    base*=1.-.194*edge;
    base=mix(base,base*vec3(1.33,.87,.59),yearTint.z*grassland);
    base=mix(base,vec3(.825,.9,.97)*(.83+.3*fine),yearTint.w*smoothstep(.54,.87,slope)*smoothstep(.64,1.4,beach));
    float windGlow=grassland>0.?front(P.xz).y*grassland*(1.-field.a)*(1.-weather.x):0.;
    base+=vec3(.198,.192,.091)*windGlow*(.25+.75*shade)*(.77+.41*marks.g);
    float trail=field.b*smoothstep(.0,.42,marks.r+.19*field.b);
    base=mix(base,vec3(.694,.527,.341)*(.65+.46*fine+.28*marks.r),trail);
    float lane=paving.r;
    if(lane>.014){
      vec2 paver=P.xz*vec2(1.58,2.41)+.146*marks.rg+.039*fine;
      paver.x+=.5*mod(floor(paver.y),2.);
      vec2 uvStone=abs(fract(paver)-.5);
      float bevel=max(uvStone.x,uvStone.y)+.21*min(uvStone.x,uvStone.y)*min(uvStone.x,uvStone.y);
      float mixK=textureLod(grain,floor(paver)/38.,.0).g;
      vec3 cobble=mix(vec3(.42,.364,.317),vec3(.828,.745,.59),mixK);
      float seam=smoothstep(.433,.5,bevel);
      cobble*=.81+.24*marks.r+.21*fine+.13*smoothstep(.316,.446,bevel)-.47*seam;
      float fill=smoothstep(.12,.81,lane+.25*(mixK-.5)+.16*(fine-.5));
      base=mix(base,cobble,fill*smoothstep(.45,.87,n.y));
    }
    float chip=(1.-smoothstep(.14,.25,marks.a))*smoothstep(.06,.21,marks.b);
    base=mix(base,base*vec3(.74,.758,.741),chip*(.37+.47*trail));
    base*=1.-.8*field.r;
    base*=.74+.26*smoothstep(.0,.39,distance(P.xz,heroPos.xz));
  }
  vec3 result=light(base,n,P,shade);
  if(kind>.5&&kind<1.5&&P.y<.57){
    // Damp sand holds a reflection above the latest run-up.
    float reach=.166+.14*marks.g+.057*sin(1.87*uTime-.84*P.x+.51*P.z);
    float film=1.-smoothstep(.03,reach,P.y+.047*(fine-.5));
    float grazing=pow(1.-clamp(dot(v,n),0.,1.),3.);
    result=mix(result,result*.74+airTint()*(.056+.31*grazing),film);
    result+=vec3(.24,.225,.19)*shade*film*smoothstep(.63,.82,fine);
  }
`+damp+lantern.replace('texture2D(laneMap,.5+P.xz*(3./512.)).g','paving.g')+bounce+finishSurface);
shader('rapids',surfaceV,surfaceHead+`
  vec3 result=light(base,n,P,shade);
  if(kind>4.5&&kind<5.5){
    // Travel is distance along the water, including the falling sheets.
    float u=hue.r,d=hue.g,impact=hue.b;
    float slide=1.-abs(n.y);
    float bank=smoothstep(.44,1.,abs(u));
    float bend=.018*sin(21.*u+2.4*d-6.*uTime);
    // Slow water curls back along the bank. Oscillating offsets keep
    // the shape coherent through a long session and across the next lip.
    float swirl=sin(d*2.74-uTime*2.1+u*4.);
    bend+=.064*swirl*bank*(1.-slide);
    vec2 flow=vec2(u*.286+bend*.32,d*.035-uTime*.172);
    vec2 eddy=texture2D(grain,flow*.66).rg;
    vec2 strands=texture2D(grain,flow*vec2(2.52,.86)+.012*eddy).rg;
    float veil=1.-smoothstep(.74,1.03,abs(u)+.11*eddy.y);
    if(veil<.04+(.06+.29*slide)*strands.g)discard;
    float strip=texture2D(grain,vec2(.43*u,.016*d-.078*uTime)+.018*eddy).g;
    // The shallow reaches break into short cells. Vertical flow stretches
    // the cells into streaks. Advection remains continuous across the lip.
    vec2 local=vec2(u+.042*eddy.r+bend,d-4.91*uTime);
    local.y+=bank*(1.-slide)*(.57*swirl+.38*sin(7.*u-3.*uTime));
    vec4 froth=texture2D(grain,local*vec2(.86,.146)+.034*strands);
    float lace=(1.-smoothstep(.027,.228,froth.b))*smoothstep(.39,.64,froth.a);
    float boil=.64*impact+.46*(1.-slide)+.35*(1.-veil);
    float white=.28*eddy.r+.22*strands.r+.17*strands.g+.17*strip+.16*froth.r+.128*impact;
    white+=boil*(.236*lace+.241*(froth.g-.5));
    if(abs(u)>.71&&slide>.62&&strip<.16&&eddy.r<.395)discard;
    vec3 deep=mix(vec3(.056,.353,.418),vec3(.165,.576,.67),slide);
    vec3 aqua=mix(deep,vec3(.54,.893,.865),.154+.41*eddy.g+.13*veil);
    vec4 churn=texture2D(grain,vec2(u*.59,d*.154-.156*uTime)+.057*eddy);
    float fleck=(1.-smoothstep(.012,.20,churn.b))*smoothstep(.24,.63,churn.a);
    float shallows=(1.-slide)*(1.-impact);
    aqua=mix(aqua,vec3(.067,.352,.344),shallows*(.28+.32*bank));
    aqua+=vec3(.162,.244,.154)*shallows*smoothstep(.32,.61,churn.g);
    float foam=smoothstep(.52,.84,white)+.27*smoothstep(.58,.73,strands.r);
    foam+=fleck*(.14+.57*impact+.32*bank)+.29*impact*smoothstep(.35,.66,churn.g);
    foam+=.61*bank*(1.-slide)*smoothstep(.28,.62,eddy.y);
    result=mix(aqua,vec3(.921,.991,.949),clamp(foam+.15*impact+.11*(1.-veil),0.,1.));
    result+=vec3(.096,.075,.057)*smoothstep(.46,.69,strip);
    result=mix(result,vec3(.886,.985,.978),clamp(boil*lace*.76,0.,.76));
    result+=vec3(.25,.234,.164)*shallows*smoothstep(.49,.76,froth.a)*smoothstep(.56,.77,eddy.g);
    result*=.82+.23*froth.r+.087*froth.g;
    result*=mix(vec3(.67,.816,.93),vec3(1.),.31+.69*shade);
    result*=mix(vec3(1.),vec3(1.063,.808,.725),evening);
  }
`+bounce+finishSurface);
shader('understory',common+pressure+`
attribute vec4 paint;
uniform sampler2D landMap;
varying vec3 ink;
void main(){
  vec3 p=position;
  float tip=paint.w;
  float range=distance(p,heroPos);
  float fade=smoothstep(12.,17.85,range);
  if(range>18.){
    // Keep clipped neighbours below the soil, even on a boundary triangle.
    gl_Position=projectionMatrix*viewMatrix*vec4(p-vec3(.0,1.4,.0),1.);
    ink=vec3(0.);
    return;
  }
  vec2 gust=front(p.xz);
  if(tip<0.){
    float phase=dot(p,vec3(.736,.108,.417));
    float age=fract(phase+uTime*(.128+.044*sin(phase)));
    float t=smoothstep(.0,.91,age);
    float turn=phase*3.+age*17.;
    p.xz+=vec2(2.45,-.87)*t+vec2(.45*sin(turn),.76*cos(turn*.8))*(1.-t);
    p.x+=gust.x*t*(1.-t)*3.;
    vec2 ground=textureLod(landMap,(p.xz+192.5)/385.,0.).rg;
    float floorY=dot(ground,vec2(128.,128./255.))-31.945;
    p.y=mix(p.y,floorY,t)+.15*cos(turn)*(1.-t);
    float size=.124*smoothstep(.0,.06,age)*(1.-smoothstep(.88,1.,age))*(1.-fade);
    vec3 axis=vec3(cos(turn),sin(turn*1.43)*(1.-t),sin(turn));
    vec3 side=vec3(-axis.z,cos(turn*2.)*(1.-t),axis.x);
    float u=tip==-1.?-1.:tip==-4.?1.24:tip==-2.||tip==-6.?-.56:.48;
    float v=tip==-1.||tip==-4.?0.:tip> -4.?-.52:.52;
    p+=size*(axis*u+side*v+vec3(.0,abs(v)*.43,.0));
    tip=.49+.28*cos(turn)+v*.37;
  }else if(tip>1.5){
    // Pads follow the ripple phase. A small continuous field keeps the
    // petals, pollen and raised leaf margins attached to each other.
    float swell=sin(2.3*p.x+.64*p.z-uTime*2.25);
    p.y+=.014*swell-1.4*fade;
    p.xz+=.017*vec2(cos(2.36*uTime+p.z),swell);
    tip=.31;
  }else{
    vec3 trail=windTrail(p.xz);
    p.xz+=tip*(vec2(.42,-.18)*gust.x+.33*trail.xy);
    p.y-=tip*.24*trail.z+1.4*fade;
    p.y-=tip*1.25*(1.-smoothstep(.48,1.29,distance(position,cameraPosition)));
  }
  float vis=shadowAt(p+vec3(.0,.15,.0))*(.64+.36*cloud(p))*travellerLight(p);
  vec3 petal=paint.rgb;
  if(paint.a<0.&&dot(yearTint,vec4(1.))>.5)petal=mix(petal,yearTint.x*vec3(1.,.63,.73)+yearTint.z*vec3(.98,.374,.047)+yearTint.w*vec3(.91,.95,1.),1.-yearTint.y);
  vec3 c=light(petal*(.81+.32*tip),vec3(.0,1.,.0),p,vis);
  c+=vec3(.17,.155,.048)*tip*tip*(.45+gust.y)*vis;
  ink=haze(c,p);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,`varying vec3 ink;void main(){gl_FragColor=vec4(ink,1.);}`);
// A single definition for both backends. WebGL2 derives the root inside
// the vertex shader. WebGPU fills five vec4s per tuft in a compute pass.
const rootFields='vec4 tuft,bend,widthSeed,pigment,shelter;';
const grassRoot=`
uniform sampler2D landMap;
void prepareRoot(){
  float span=sprig.w<0.?12.:32.;
  vec2 tile=floor((heroPos.xz-sprig.xy)/span+.5)*span+sprig.xy;
  vec4 root=textureLod(landMap,(tile+vec2(192.5))/385.,0.);
  float y=dot(root.rg,vec2(128.,128./255.))-32.;
  float r=sprig.z;
  float gap=distance(heroPos.xz,tile);
  float farK=smoothstep(span*.301,span*.494,gap);
  vec4 field=textureLod(fieldMap,tile/384.+.5,0.);
  float h=(.128+.45*r)*root.b*(1.-farK)*(1.-field.y)*(1.-.42*field.a);
  h*=smoothstep(.44,1.12,distance(vec3(tile.x,y,tile.y),cameraPosition));
  if(h<.032||root.b<.12||y<.32||farK>=.999){tuft=vec4(0.);return;}
  vec3 p=vec3(tile.x,y-.044,tile.y);
  vec3 v=normalize(cameraPosition-p);
  float bladeSeed=abs(sprig.w);
  vec2 breeze=front(tile);
  float flutter=sin(dot(tile,vec2(1.71,.92))-uTime*4.9+2.3*bladeSeed);
  breeze*=1.-.37*field.a;
  vec2 wind=vec2(1.19*breeze.x+.106*flutter,-.49*breeze.x+.045*flutter)+vec2(cos(31.*bladeSeed),sin(bladeSeed*31.))*.292;
  vec3 trail=windTrail(tile);
  wind=wind*(1.-.76*trail.z)+1.42*trail.xy;
  float lean=min(.84,dot(wind,wind)*.28+.61*trail.z);
  vec3 base=mix(vec3(.116,.358,.223),vec3(.554,.726,.226),root.a);
  float warm=smoothstep(31.,56.,tile.x)*(1.-smoothstep(-6.,39.,tile.y));
  float alpine=smoothstep(12.,24.,y)*(1.-smoothstep(-50.,-15.,tile.y));
  base=mix(base,vec3(.24,.519,.399),alpine*.67);
  base=mix(base,vec3(.94,.699,.325),.63*warm);
  base=mix(base,vec3(.768,.826,.343),.34*r);
  base=mix(base,vec3(.122,.388,.285),.61*field.a*(1.-warm));
  tuft=vec4(p,h);
  bend=vec4(wind,lean,flutter);
  vec2 across=normalize(vec2(v.z,-v.x)+.00001);
  widthSeed=vec4(across,r,bladeSeed);
  pigment=vec4(base,shadowAt(vec3(tile.x,y+.27,tile.y)));
  shelter=vec4(trail.z,breeze.y,field.r,travellerLight(vec3(tile.x,y+.12,tile.y)));
}`;
const grassBlade=`
  float h=tuft.w;
  if(h==0.){gl_Position=vec4(3.,3.,3.,1.);rgb=vec3(0.);return;}
  vec3 p=tuft.xyz;
  vec2 wind=bend.xy,across=widthSeed.xy;
  float lean=bend.z,flutter=bend.w,r=widthSeed.z,bladeSeed=widthSeed.w;
  float t=position.y,spread=position.z;
  p.xz+=wind*t*t*h;
  p.xz+=across*(position.x*(.007+.013*r)+spread*t*h*(.27+.17*bladeSeed+.057*flutter));
  p.y+=t*h*(1.-lean);
  float vis=pigment.a*(.64+.36*cloud(p))*shelter.a;
  vec3 stem=pigment.rgb*(1.+yearTint.y*vec3(-.23,.02,.22)+yearTint.z*vec3(.42,-.13,-.24));
  stem=mix(stem,vec3(.778,.886,.97),yearTint.w);
  rgb=light(stem*(.48+.74*t+.06*spread),vec3(.0,1.,.0),p,vis);
  rgb*=1.-.14*shelter.y*(1.-t);
  rgb+=vec3(.21,.188,.096)*t*t*vis*(r+1.6*shelter.y)*(1.-weather.x*.78);
  rgb=mix(rgb,rgb*vec3(.69,.83,.87),.81*shelter.x);
  rgb=haze(rgb*(1.-shelter.z*.63),p);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const grassColor='varying vec3 rgb;void main(){gl_FragColor=vec4(rgb,1.);}';
shader('grass',common+pressure+'attribute vec4 sprig;'+rootFields+grassRoot+
  'varying vec3 rgb;void main(){prepareRoot();'+grassBlade,grassColor);
programs.grass.glOnly=true;
shader('roots',common+pressure+'attribute vec4 sprig;varying '+rootFields+grassRoot+
  'void main(){prepareRoot();gl_Position=vec4(0.);}','void main(){gl_FragColor=vec4(0.);}');
shader('blades',common+'attribute '+rootFields+'varying vec3 rgb;void main(){'+grassBlade,grassColor);
shader('reflect',surfaceV,common+`
varying vec3 P,N;
varying vec2 cloth;
varying vec4 hue;
void main(){
  if(P.y<-.03)discard;
  vec3 c=light(hue.rgb,normalize(N+vec3(.0001)),P,.88);
  if(hue.a>3.5&&hue.a<4.5)c=hue.rgb;
  if(hue.a>4.5&&hue.a<5.5)c=mix(vec3(.29,.694,.773),vec3(.864,.967,.95),hue.b);
  gl_FragColor=vec4(haze(c,P),1.);
}`,true);
shader('water',`varying vec3 P;
uniform float uTime,seaPower;
void main(){
  P=position;
  if(seaPower>0.){
    P.y=position.y*seaPower*(.12*sin(.397*P.x-.154*P.z-1.74*uTime)+.066*sin(.35*P.z+.26*P.x+1.2*uTime)+.05*sin(.65*P.x+.92*P.z-2.7*uTime));
  }
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`,common+`
uniform sampler2D landMap,mirrorMap,waveMap;
uniform float seaPower;
uniform vec3 waveBox;
uniform vec4 pools;
uniform mat4 mirrorVP;
uniform vec3 wakeDir;
varying vec3 P;
void main(){
  vec2 p=P.xz;
  vec4 ground=texture2D(landMap,(p+192.5)/385.);
  float depth=max(.0,32.-dot(ground.rg,vec2(128.,128./255.)));
  // The shore follows the same diagonal as bed(). A bilinear sample cuts
  // across ridges and leaves bands disconnected from the dry beach.
  float slope=.65;
  if(depth<2.){
    vec2 cell=floor(p)+192.5,f=fract(p);
    vec2 middle=f.x>f.y?vec2(1.,0.):vec2(0.,1.);
    vec2 decode=vec2(128.,128./255.);
    float a=dot(textureLod(landMap,cell/385.,0.).rg,decode);
    float b=dot(textureLod(landMap,(cell+middle)/385.,0.).rg,decode);
    float c=dot(textureLod(landMap,(cell+1.)/385.,0.).rg,decode);
    float height=a+(b-a)*max(f.x,f.y)+(c-b)*min(f.x,f.y);
    depth=mix(max(.0,32.-height),depth,smoothstep(1.,2.,depth));
    slope=length(vec2(b-a,c-b));
  }
  vec3 V=normalize(cameraPosition-P);
  float dist=length(cameraPosition-P);
  vec2 q=vec2(.86*p.x+.5*p.y,-.5*p.x+.86*p.y);
  vec2 ripple=texture2D(grain,q*vec2(.041,.164)+vec2(.012,-.048)*uTime).rg;
  vec2 wave=texture2D(grain,p*vec2(.069,.153)+vec2(-.015,.025)*uTime).gr;
  vec2 chop=(ripple+wave-1.)*(.63+.14*front(p).x);
  // Two rain fronts, with independent centres on each impact. Fade a
  // ripple out before it reaches the edge of its cell or becomes subpixel.
  float footprint=length(fwidth(p));
  float nearBank=1.-smoothstep(.09,1.65,depth);
  float resolved=1.-smoothstep(.065,.43,footprint);
  chop*=mix(.39,1.,resolved)*(1.-.62*nearBank);
  float drops=0.;
  if(weather.x>.01&&dist<24.&&footprint<.16){
    float strength=weather.x*(1.-smoothstep(9.,24.,dist))*(1.-smoothstep(.039,.16,footprint));
    for(int i=0;i<2;i++){
      vec2 grid=i==0?p*1.44:vec2(.8*p.x+.6*p.y,.8*p.y-.6*p.x)*1.87+11.71;
      vec2 key=floor(grid);
      vec2 seed=textureLod(grain,(key+.5)/256.,.0).rg;
      float clock=uTime*(1.38+.54*seed.y)+seed.x*33.;
      float age=fract(clock);
      vec2 diff=fract(grid)-.5-.29*(fract(seed*19.+floor(clock)*vec2(.436,.727))-.5);
      float r=length(diff);
      float arc=r-.285*age;
      float crest=1.-smoothstep(.005,.031+.55*footprint,abs(arc));
      float impact=strength*crest*(1.-age)*smoothstep(.0,.08,age);
      chop+=.29*impact*diff/max(.01,r);
      drops+=impact;
    }
  }
  vec2 delta=p-heroPos.xz;
  float d=length(delta);
  float trail=0.,crest=0.,pulse=0.,contact=0.;
  if(d<1.72&&abs(heroPos.y)<.61){
    contact=(1.-smoothstep(.09,.61,abs(heroPos.y)))*(1.-smoothstep(.18,1.72,d));
    contact*=1.-.84*waveBox.z;
    pulse=sin(12.*d-6.2*uTime+chop.x);
  }
  if(wakeDir.y>0.&&waveBox.z<1.){
    float behind=dot(-delta,wakeDir.xz);
    float side=abs(dot(delta,vec2(wakeDir.z,-wakeDir.x)));
    trail=smoothstep(-.1,.48,behind)*(1.-smoothstep(.24,3.1,behind))*wakeDir.y;
    float wash=abs(side-.24-.49*behind+.12*chop.y);
    crest=1.-smoothstep(.025,.129,wash);
    trail*=1.-waveBox.z;
  }
  if(contact>0.||trail>0.)chop+=delta/max(.01,d)*(contact*pulse*.27+trail*.74*crest);
  float breaking=.0;
  if(waveBox.z>0.&&resolved>0.&&depth>.02){
    vec2 local=p-waveBox.xy;
    if(max(abs(local.x),abs(local.y))<8.){
      vec4 wake=textureLod(waveMap,local/16.+.5,0.);
      float gain=waveBox.z*resolved*smoothstep(.02,.31,depth);
      chop-=gain*4.25*wake.ba;
      breaking=gain*smoothstep(.012,.047,wake.r)*smoothstep(.02,.119,length(wake.ba));
    }
  }
  if(seaPower>0.){
    float frontK=cos(.397*p.x-.154*p.y-1.74*uTime);
    float sideK=cos(.35*p.y+.26*p.x+1.2*uTime);
    float shoal=seaPower*smoothstep(1.4,8.,depth)*(1.-smoothstep(32.,72.,dist));
    chop-=shoal*(frontK*vec2(.218,-.087)+sideK*vec2(.079,.106));
    breaking=max(breaking,smoothstep(.28,.59,P.y+.26*(wave.g-.5))*.87);
  }
  vec3 N=normalize(vec3(chop.x*.22,1.,chop.y*.21));
  vec3 R=reflect(-V,N);
  float fresnel=pow(1.-clamp(dot(N,V),0.,1.),3.);
  vec4 projected=mirrorVP*vec4(P,1.);
  vec2 st=projected.xy/max(.001,projected.w)*.5+.5+chop*vec2(.037,.066);
  vec3 reflected=texture2D(mirrorMap,clamp(st,.001,.999)).rgb;
  float edge=smoothstep(.0,.062,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
  vec3 sky=mix(vec3(.54,.816,.944),vec3(.165,.53,.76),smoothstep(.0,.74,R.y));
  sky=mix(sky,vec3(.94,.552,.37),evening*.8);
  vec2 above=P.xz+R.xz*126./max(.12,R.y);
  float cover=1.-openness(above);
  sky=mix(sky,airTint(),min(.96,.54*cover+.39*weather.x+.28*weather.y));
  reflected=mix(sky,reflected,edge*(1.-smoothstep(.68,.78,reflected.r)*smoothstep(.81,.85,reflected.g)*smoothstep(.9,1.,reflected.b)));
  vec3 c=mix(vec3(.328,.84,.712),vec3(.026,.412,.51),smoothstep(.17,4.2,depth+.55*chop.x));
  c=mix(c,vec3(.014,.224,.374),smoothstep(4.1,19.,depth));
  float caustic=1.-smoothstep(.005,.078,abs(ripple.g-wave.r+.27*chop.x));
  // Sand showing through the shallow water meets the wet bank. A moving
  // caustic lattice fades before its individual lines become subpixel.
  if(nearBank>0.){
    vec4 grit=textureLod(grain,p*.235+.042*chop,max(.0,log2(max(.001,footprint)*39.)));
    vec3 sand=mix(vec3(.368,.36,.205),vec3(.774,.697,.402),.65*grit.r+.35*grit.g);
    sand*=.94+.093*grit.g;
    c=mix(c,sand,nearBank*nearBank*.77);
  }
  c+=vec3(.21,.212,.153)*caustic*(1.-smoothstep(.25,2.8,depth))*(.21+.79*resolved);
  float litWater=shadowAt(P)*travellerLight(P)*(.55+.45*cloud(P));
  c*=.62+.38*litWater;
  c=mix(c,reflected,(.29+.52*fresnel)*smoothstep(.03,1.,depth));
  c+=vec3(.073,.104,.102)*smoothstep(.495,.643,wave.g*.51+ripple.r*.49)*(.23+.77*resolved);
  c=mix(c,vec3(.135,.257,.318),.24*weather.x)+vec3(.209,.263,.28)*drops;
  float shine=max(0.,dot(R,sun))*(1.-.086*weather.x);
  c+=vec3(1.,.812,.531)*(.37*pow(shine,68.)+(.14+.7*resolved)*pow(shine,460.))*(.43+.57*litWater);
  // A thin, persistent meniscus and a separate retreating, broken wave.
  // Coverage shrinks in screen space instead of growing with fwidth.
  float grad=clamp(.54+.27*slope,.41,1.25);
  float shore=depth/grad;
  float aa=clamp(.52*footprint,.006,.19);
  float rim=(1.-smoothstep(.009,.076+aa,shore))*.076/(.076+aa);
  float lace=0.;
  if(shore<1.2&&resolved>.01){
    float phase=dot(p,vec2(.84,-.51))-1.88*uTime+2.75*wave.g;
    float surge=.5+.5*sin(phase);
    float retreat=shore-(.084+.29*surge+.117*(ripple.g-.5))*(1.+.44*weather.x);
    vec4 cells=textureLod(grain,p*.198+.043*wave+.028*ripple+vec2(.006,-.007)*uTime,
      max(.0,log2(max(.001,footprint)*39.)));
    float web=(1.-smoothstep(.008,.153+aa,cells.b))*smoothstep(.17,.52,cells.a);
    float fringe=1.-smoothstep(.008,.057+aa,abs(retreat));
    float bubbles=(1.-smoothstep(.0,.26+aa,abs(retreat+.06)))*web;
    lace=resolved*(.24+.76*smoothstep(.23,.73,ripple.r+.15*surge))*
       (.7*fringe+.79*bubbles)*(.64+.36*surge);
  }
  vec2 pool=p-pools.xy;
  float mainJet=length(pool*vec2(.59,1.));
  float secondJet=length((p-pools.zw)*vec2(.9,1.12))+.5;
  float radius=min(mainJet,secondJet);
  float spray=0.;
  if(radius<5.8){
    float bubbles=.5*ripple.r+.5*wave.y;
    float rings=.5+.5*cos(7.3*radius-5.8*uTime+4.*chop.y);
    spray=(1.-smoothstep(.74,3.04,radius+.66*chop.x))*(.54+.57*bubbles);
    spray+=.45*rings*smoothstep(.45,.69,bubbles)*(1.-smoothstep(1.7,5.8,radius));
  }
  c=mix(c,vec3(.89,1.,.959),clamp(.58*rim+.96*lace+.46*breaking+spray+.79*crest*trail+
    contact*smoothstep(.81,1.,pulse)*(.41*wave.g+.13),0.,1.));
  gl_FragColor=vec4(haze(c,P),1.);
}`);
shader('shade',`varying vec2 local;uniform vec2 slope;
void main(){local=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(local.x,dot(slope,local)+.04,local.y,1.);}`,
`varying vec2 local;uniform vec3 left,right;
float boot(vec3 p){vec2 d=(local-p.xy)*vec2(7.,4.);return exp(-dot(d,d))*p.z;}
void main(){gl_FragColor=vec4(.083,.108,.175,.49*exp(-dot(local,local)*6.)+.35*max(boot(left),boot(right)));}`);
shader('leaves',common+`
attribute vec4 frond;
attribute vec3 dye;
varying vec3 ink;
varying vec2 atlas;
varying float contrast;
void main(){
  vec3 p=position;
  vec3 motion=branchWind(p);
  float twist=sin(p.z*1.25+p.x+.78*p.y-4.18*uTime);
  float a=frond.z+.071*sin(p.z*1.25+p.x+.76*uTime)+(.049+.28*motion.x)*twist;
  vec2 s=frond.xy;
  vec2 corner=mat2(cos(a),sin(a),-sin(a),cos(a))*s;
  vec4 eye=viewMatrix*vec4(p,1.);
  // The outside sprays bend after the supporting bough. Conifer
  // needles move in shorter arcs than the broad leaves.
  corner.x+=(.105-.063*frond.w)*s.y*twist;
  corner.y+=s.x*motion.y;
  vec3 toHero=heroPos+vec3(0.,1.2,0.)-cameraPosition;
  float along=clamp(dot(p-cameraPosition,toHero)/max(.001,dot(toHero,toHero)),0.,1.);
  corner*=smoothstep(.85,1.78,distance(p,cameraPosition+along*toHero));
  eye.xyz+=mat3(viewMatrix)*motion;
  eye.xy+=corner*(1.+motion.y*.84);
  contrast=exp(-max(.0,distance(cameraPosition,p)-5.)*(.003+.014*weather.x+.028*weather.y));
  atlas=vec2(.25+.5*frond.w+.246*sign(s.x),.5+.493*sign(s.y));
  float shadow=shadowAt(p+sun*.41);
  float back=pow(max(0.,dot(sun,normalize(p-cameraPosition))),3.);
  float value=(.54+.49*shadow)*(.77+.27*cloud(p))+.36*back*(1.-weather.x);
  value*=1.+.155*sign(s.y)+.14*twist*motion.x;
  value+=.22*shadow*max(0.,dot(normalize(p-cameraPosition),sun))*(1.-weather.x);
  value*=1.-.1*frond.w;
  float broad=1.-frond.w;
  vec3 tint=dye*(1.+yearTint.y*vec3(-.24,.038,.11));
  tint=mix(tint,vec3(.98,.63,.71),yearTint.x*broad*smoothstep(.26,.55,dye.r));
  tint=mix(tint,vec3(.97,.23+.44*dye.g,.045),yearTint.z*broad);
  tint=mix(tint,vec3(.84,.92,.99),yearTint.w*(.45+.38*sign(s.y)));
  ink=haze(tint*value*mix(vec3(1.19,1.121,.961),vec3(1.22,.761,.54),evening),p);
  gl_Position=projectionMatrix*eye;
}`,`uniform sampler2D foliage;
varying vec3 ink;
varying vec2 atlas;
varying float contrast;
void main(){
  vec4 leaf=texture2D(foliage,atlas);
  if(leaf.a<.41)discard;
  vec3 lit=ink*mix(1.,.68+.56*leaf.r,contrast);
  lit+=vec3(.126,.11,.025)*contrast*smoothstep(.79,.99,leaf.r)*ink.g;
  gl_FragColor=vec4(lit,1.);
}`);
shader('silhouette',`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
`void main(){float d=gl_FragCoord.z;gl_FragColor=vec4(floor(d*255.)/255.,fract(d*255.),0.,1.);}`,true);
// Every animated vertex belongs to exactly one joint. Keep the
// original object-space geometry and share its pose with the shadow.
const palette=`
attribute float jointSlot;
uniform mat4 frames[80];
`;
// Underwater rays share the same light, clock and grain as the lake.
// Absorption is strongest in red. The light path through the water and
// the path to the eye are separate, including when looking straight up.
const lakeLight=`
vec3 wetLight(){
  vec3 s=sun*vec3(.75,1.,.75);
  return vec3(s.x,sqrt(max(.01,1.-dot(s.xz,s.xz))),s.z);
}
float netLight(vec3 pos){
  vec3 l=wetLight();
  vec2 p=(pos.xz-pos.y*l.xz/l.y)*.14;
  vec2 a=texture2D(grain,p+uTime*vec2(.015,-.017)).rg;
  vec2 b=texture2D(grain,p.yx*.83+.18*a+uTime*vec2(-.014,.021)).gr;
  float d=abs(a.x-b.y+.34*(a.y-b.x));
  float depth=smoothstep(3.,14.,-pos.y);
  return (1.-smoothstep(.004,.067+.058*depth,d))*(.31+.86*b.x)*(1.-.55*depth);
}
vec3 waterPath(vec3 col,vec3 pos){
  vec3 delta=pos-cameraPosition;
  float d=length(delta);
  vec3 ray=delta/max(.001,d);
  float rain=weather.x;
  float z=max(0.,-cameraPosition.y-.34*min(d,12.)*ray.y);
  vec3 filterK=exp(-d*vec3(.054,.034,.025)*(1.+.32*rain))*(1.-smoothstep(21.,27.,d));
  vec3 hazeK=mix(vec3(.013,.345,.505),vec3(.123,.695,.739),smoothstep(-.36,.88,ray.y));
  float deep=smoothstep(3.,13.,z);
  hazeK=mix(hazeK,vec3(.104,.151,.425),deep*(1.-smoothstep(-.3,.83,ray.y))*.79);
  hazeK*=exp(-z*vec3(.081,.029,.019))*(1.-.26*evening-.14*rain);
  // Integrate the visible band of light along the view segment.
  vec3 light=wetLight();
  vec3 mid=cameraPosition+min(.54*d,7.)*ray;
  vec2 p=mid.xz-mid.y*light.xz/light.y;
  vec2 shafts=texture2D(grain,p*.048+vec2(uTime*.008,0.)).rg;
  float glint=smoothstep(.45,.76,.67*shafts.g+.33*shafts.r);
  glint+=.65*(1.-smoothstep(.018,.125,abs(shafts.r-shafts.g)))*glint;
  hazeK+=vec3(.23,.36,.29)*glint*(1.-rain)*(.29+.71*max(0.,dot(ray,light)))*(1.-.63*evening);
  vec3 result=mix(hazeK,col,filterK);
  // Closest approach along the visible segment keeps the pearl glow behind occluders.
  vec3 eye=cameraPosition-vec3(6.,-4.35,-11.);
  if(dot(eye,eye)<625.){
    vec3 q=eye+ray*clamp(-dot(ray,eye),0.,d);
    result+=vec3(.49,.22,.043)*exp(-1.27*dot(q,q));
    vec2 slope=vec2(.17,-.12);
    vec2 u=eye.xz+eye.y*slope,v=ray.xz+ray.y*slope;
    vec2 nearBeam=u+v*clamp(-dot(u,v)/max(.001,dot(v,v)),0.,d);
    result+=vec3(.115,.162,.113)*exp(-.28*dot(nearBeam,nearBeam))*(.45+.55*glint)*min(1.,d*.18);
  }
  return result;
}
`;
shader('figure',palette+`
attribute vec4 paint;
varying vec3 P,N;
varying vec4 hue;
void main(){
  mat4 frame=frames[int(jointSlot)];
  vec3 point=(frame*vec4(position,1.)).xyz;
  hue=paint;
  P=(modelMatrix*vec4(point,1.)).xyz;
  N=mat3(modelMatrix)*(mat3(frame)*normal);
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`,surfaceHead.replace('varying vec2 cloth;','')+`
  if(kind<.5){
`+stoneTint+`
  }
  vec3 result=light(base,n,P,shade);
`+damp+costume+`
  if(kind>3.5&&kind<4.5)result=base*(1.+.09*sin(3.5*uTime+P.y));
`+lantern+bounce+finishSurface);
shader('figureDepth',palette+`
void main(){
  vec3 point=(frames[int(jointSlot)]*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
}`,programs.silhouette.f,true);
shader('wings',common+`
attribute vec4 paint;
varying vec3 pigment;
void main(){
  vec3 p=position;
  float seed=p.x*3.24+p.z*.84;
  float t=uTime+seed;
  vec2 move=vec2(sin(t*1.34),cos(t*.86+seed));
  vec2 v=p.xz-heroPos.xz;
  float scare=(1.-smoothstep(.32,2.91,length(v)))*(1.-smoothstep(.91,3.1,abs(heroPos.y-p.y)));
  float flight=1.-smoothstep(.18,.81,max(weather.x,evening));
  float meadow=step(-40.7,p.x)*step(p.x,-31.5)*step(-65.2,p.z)*step(p.z,-61.2);
  float rest=meadow*smoothstep(.52,.87,cos(t*.92))*(1.-scare)*(1.-smoothstep(.16,.69,max(weather.x,evening)));
  flight*=1.-rest;
  p.xz+=flight*(move*.65+scare*normalize(v+.001)*1.21);
  p.y+=mix(-.38,.144*sin(t*2.57)+.124*cos(t*1.7)+scare*(.91+.31*sin(seed+t)),flight);
  float stored=(abs(paint.w)-1.)*4.;
  float u=floor(stored+.5);
  float z=(stored-u)*20.;
  float flap=mix(1.25,.21+sin(t*25.+sin(t*6.))*.91,flight);
  float a=atan(cos(1.34*t),sin(.86*t+seed));
  float across=cos(flap)*sign(paint.w)*u;
  p+=vec3(cos(a)*across+sin(a)*z,sin(flap)*u,-sin(a)*across+cos(a)*z)*.048*min(1.,flight*2.+rest);
  pigment=haze(mix(paint.rgb*(.78+u*.25),vec3(.21,.16,.145),.61*step(1.5,u)),p);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,`varying vec3 pigment;
void main(){gl_FragColor=vec4(pigment,1.);}`);
shader('fireflies',`attribute vec4 paint;
uniform float uTime,evening;uniform vec3 weather;
varying vec2 st;varying float glow;
void main(){
  float t=uTime*(.61+paint.y*.32)+paint.x*57.;
  vec3 p=position+vec3(sin(t)*.57,.24*sin(t*1.43)+.074*cos(t*3.1),.43*cos(t*.71));
  float pulse=smoothstep(-.46,.95,sin(t*2.71+paint.z*9.));
  glow=(.14+.86*pulse)*smoothstep(.31,.94,evening)*(1.-smoothstep(.05,.8,weather.x))
       *(1.-smoothstep(9.,27.,distance(cameraPosition,p)));
  st=vec2(sign(paint.w)*(abs(paint.w)-2.),sign(paint.w));
  vec4 eye=viewMatrix*vec4(p,1.);
  eye.xy+=st*(.103+.073*paint.z);
  gl_Position=projectionMatrix*eye;
}`,`varying vec2 st;varying float glow;
void main(){
  float d=dot(st,st);
  gl_FragColor=vec4(1.,.957,.38,glow*(.41*exp(-5.*d)+.98*exp(-89.*d)));
}`);
shader('afterglow',`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
`uniform vec3 tone;uniform float fade;
void main(){gl_FragColor=vec4(tone,fade);}`);
shader('horizon',`attribute vec4 paint;
varying vec3 P,N,zone;
void main(){
  P=position;N=normal;zone=paint.rgb;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`,common+`
varying vec3 P,N,zone;
void main(){
  vec3 ray=normalize(P-cameraPosition);
  vec3 n=normalize(N+.00001);
  if(dot(n,ray)>0.)n=-n;
  // At sea, taper the southern ridges into skerries. Clip along
  // continuous relief rows so the original frustum bounds still apply.
  float ocean=smoothstep(102.,137.,heroPos.z+.36*max(heroPos.x-60.,0.))*smoothstep(36.,159.,P.z);
  if(ocean>.0&&zone.b>1.-ocean*(.79+.068*sin(P.x*.038)+.075*sin(P.z*.061)))discard;
  float layer=zone.r;
  vec2 uv=vec2(dot(P.xz,vec2(.75,-.55)),P.y)*.0068;
  float dust=texture2D(grain,uv).r;
  float rock=texture2D(grain,uv*vec2(3.,1.)+dust*.028).g;
  vec4 ribs=texture2D(grain,uv*vec2(2.43,.92)+rock*.061);
  float seam=smoothstep(.04,.27,ribs.b);
  float sunlit=smoothstep(-.09,.39,dot(n,sun)+.57*(dust-.52)+.28*(ribs.a-.51));
  vec3 crag=mix(vec3(.202,.282,.419),vec3(.524,.586,.627),sunlit);
  float height=P.y+25.*n.y+21.*dust+12.*rock+14.*ribs.a;
  float snow=smoothstep(86.,91.,height)*smoothstep(.44,.96,layer);
  float frost=smoothstep(74.,106.,height)*smoothstep(.35,.88,layer);
  vec3 white=mix(vec3(.578,.753,.901),vec3(1.,.99,.898),sunlit);
  crag=mix(crag,white,clamp(.72*snow+.51*frost,0.,1.));
  float grove=(1.-smoothstep(.22,.96,layer))*(1.-smoothstep(15.,44.,P.y+12.*ribs.g));
  crag=mix(crag,mix(vec3(.096,.283,.301),vec3(.32,.49,.313),dust+.14*sunlit),grove*.73);
  crag*=.802+.14*zone.g+.11*rock+.085*seam;
  crag=mix(crag,crag*vec3(1.12,.735,.862)+vec3(.082,.018,.033),evening);
  float mist=exp(-max(0.,P.y)*.042);
  // Shelves of wind-blown mist wrap the foothills independently of the
  // distant snow line. Sample in metres so camera turns never drag them.
  vec2 driftUV=P.xz-vec2(1.74,-.59)*uTime;
  vec2 wisps=texture2D(grain,driftUV*.0028+vec2(layer*.47,P.y*.008)).rg;
  float breeze=wisps.x;
  float lowBand=P.y-16.-14.*layer-12.*breeze;
  float thinBand=P.y-32.-21.*layer-7.*wisps.y;
  float roll=texture2D(grain,(driftUV+vec2(.67*uTime,0.))*.0057+vec2(.0,.017*lowBand)).g;
  float lowBank=1.-smoothstep(1.,12.+weather.y*12.,abs(lowBand+5.*(roll-.5)));
  float streak=1.-smoothstep(.5,5.2,abs(thinBand+2.*roll));
  float bank=clamp(lowBank*smoothstep(.21,.68,breeze+.31*(roll-.5))+
    .63*streak*smoothstep(.32,.76,roll),0.,1.);
  float fog=clamp(.22+.343*layer-.18*ocean+mist*(.473+.24*breeze)-.147*snow,.0,.943);
  vec3 air=mix(vec3(.589,.792,.905),vec3(.907,.603,.536),evening);
  air+=vec3(.346,.23,.133)*pow(max(0.,dot(ray,sun)),8.);
  air=mix(air,mix(vec3(.977,.989,.952),vec3(1.,.816,.641),evening),.72*bank);
  fog=mix(fog,.95,.87*bank);
  vec3 range=mix(crag,air,fog);
  float drift=weather.y*(.82-.55*smoothstep(6.,79.,P.y))+weather.x*(.96-.26*zone.b);
  gl_FragColor=vec4(mix(range,airTint(),min(.96,drift)),1.);
}`);
shader('animalShade',`varying vec2 local;
void main(){local=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x,0.,position.y,1.);}`,
`varying vec2 local;
void main(){gl_FragColor=vec4(.081,.074,.136,.51*exp(-6.*local.x*local.x-2.86*local.y*local.y));}`);
shader('roomShade',`attribute vec4 paint;varying vec2 local;
void main(){local=paint.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,programs.animalShade.f);
shader('seeds',`attribute vec4 paint;uniform float uTime;varying vec2 uvSeed;varying float opacity;
void main(){
  float t=fract(uTime*(.169+.055*paint.y)+paint.x),a=6.2832*(t+paint.y);
  vec3 p=position+vec3(cos(a)*paint.z,20.*t,sin(a)*paint.z);
  float u=sign(paint.w)*(abs(paint.w)-2.),v=sign(paint.w);
  uvSeed=vec2(u,v);
  opacity=smoothstep(0.,.11,t)*(1.-smoothstep(.66,1.,t))*(1.-smoothstep(23.,55.,distance(cameraPosition,p)));
  vec4 eye=viewMatrix*vec4(p,1.);
  eye.xy+=vec2(u*.041+v*.067*sin(a),v*(.13+.13*paint.y));
  gl_Position=projectionMatrix*eye;
}`,`varying vec2 uvSeed;varying float opacity;
void main(){gl_FragColor=vec4(1.,.985,.746,opacity*max(0.,1.-dot(uvSeed,uvSeed)));}`);
// Cool mist and ballistic spray share a single draw at all six impacts.
shader('spray',`attribute vec4 paint;
uniform float uTime;
varying vec2 st;varying vec2 opacity;
void main(){
  float mist=paint.b,theta=paint.x*467.;
  float t=fract(paint.x+uTime*mix(1.26+.79*paint.y,.47,mist));
  vec3 p=position;
  p.xz+=vec2(sin(theta)*1.31,.93+.81*cos(theta))*t;
  p.y+=mix(4.*t*(1.-t)*(.32+.86*paint.y),t*(1.2+1.15*paint.y),mist);
  float x=sign(paint.a)*(abs(paint.a)-2.),y=sign(paint.a);
  st=vec2(x,y);
  float fade=smoothstep(.0,.09,t)*(1.-smoothstep(.33,1.,t));
  opacity=vec2(mix(.83,.21,mist)*fade*smoothstep(.45,1.5,distance(cameraPosition,p)),mist);
  vec4 v=viewMatrix*vec4(p,1.);
  float w=mix(.019+.038*paint.y,.64+.83*t,mist);
  v.xy+=vec2(x*w,y*w*(1.68-.84*mist));
  gl_Position=projectionMatrix*v;
}`,`uniform float evening;
varying vec2 st;varying vec2 opacity;
void main(){
  float a=max(0.,1.-dot(st,st));
  gl_FragColor=vec4(mix(vec3(.873,.975,1.),vec3(1.,.814,.682),evening),opacity.x*a*mix(1.,a,opacity.y));
}`);
// World-aligned rain volume recycled around the view. World-space endpoints
// keep the rain independent of orbit, screen size and the player's velocity.
shader('rainfall',cavernSpace+`attribute vec4 paint;
uniform float uTime;uniform vec3 weather;
varying vec2 local;varying float opacity;
void main(){
  float x=sign(paint.a)*(abs(paint.a)-2.),y=sign(paint.a);
  local=vec2(x,y);
  float speed=10.+6.*paint.g;
  vec3 wind=vec3(2.2+.7*paint.b,-speed,-1.27);
  vec3 span=vec3(21.,21.,21.);
  vec3 point=(fract(position+(wind*uTime-cameraPosition)/span+.5)-.5)*span;
  float d=length(point);
  opacity=.64*(.46+.54*paint.r)*smoothstep(.84,3.,d)*(1.-smoothstep(8.,10.45,d))*weather.x;
  vec3 drop=point+cameraPosition;
  vec3 room=drop-(drop.x> -30.?${shopSpace[0]}:${shopSpace[1]});
  if(abs(room.x)<3.22&&abs(room.z)<2.96&&room.y<3.74)opacity=0.;
  if(drop.z< -56.&&drop.z> -65.05&&abs(drop.x+24.)<3.68&&drop.y<11.9+(-drop.z-56.)*.44)opacity=0.;
  if(drop.x>=-109.&&drop.x<=-82.&&drop.z>29.&&drop.z<54.){
    vec4 q=cavernSection(drop.x);
    if(drop.z>=q.x-.25&&drop.z<=q.y+.25&&drop.y<q.z+6.7)opacity=0.;
  }
  vec4 eye=viewMatrix*vec4(drop+wind*(y*.011),1.);
  eye.x+=x*(.004+.00093*d);
  gl_Position=projectionMatrix*eye;
}`,`varying vec2 local;varying float opacity;
void main(){
  gl_FragColor=vec4(.792,.91,.98,opacity*(1.-abs(local.x))*(.76-.24*local.y));
}`);

shader('hearth',`attribute vec4 paint;
uniform float uTime;uniform vec3 weather;
varying vec2 st;varying vec2 plume;
void main(){
  float t=fract(paint.x+uTime*(.165+.041*paint.y)),a=paint.y*29.+uTime*1.43-t*5.;
  float gust=weather.x;
  vec3 p=position+paint.z*t*vec3((2.34+2.57*gust)*t+.4*sin(a),4.57-1.2*gust,.47*cos(a)+.68*t);
  st=vec2(sign(paint.w)*(abs(paint.w)-2.),sign(paint.w));
  plume=vec2((.224-.139*gust)*smoothstep(0.,.12,t)*(1.-smoothstep(.23,.98,t))*
    (1.-smoothstep(57.,105.,distance(cameraPosition,p))),paint.x);
  vec4 eye=viewMatrix*vec4(p,1.);
  eye.xy+=st*paint.z*(.16+1.13*t);
  gl_Position=projectionMatrix*eye;
}`,`uniform sampler2D grain;uniform float evening;
varying vec2 st;varying vec2 plume;
void main(){
  float billow=texture2D(grain,st*.053+plume.y).r;
  float alpha=(1.-smoothstep(.03,1.,dot(st,st)))*plume.x*(.46+billow);
  gl_FragColor=vec4(mix(vec3(.964,.941,.874),vec3(.653,.546,.537),evening),alpha);
}`);

// Local duck wakes, restricted to a small quad per bird, above the lake.
shader('paddles',`attribute vec4 paint;varying vec3 q;
void main(){
  q=paint.xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`,`uniform float uTime;varying vec3 q;
void main(){
  vec2 p=q.xy;
  float d=length(p*vec2(1.41,1.));
  float phase=uTime*3.1+q.z;
  float band=abs(abs(p.x)-.19-.358*p.y+.029*sin(p.y*14.-phase));
  float crest=(1.-smoothstep(.012,.061,band))*smoothstep(-.19,.12,p.y)*(1.-smoothstep(.17,1.82,p.y));
  float ripple=(1.-smoothstep(.31,.59,d))*smoothstep(.23,.32,d)*(.5+.48*sin(48.*d-phase));
  float shadow=1.-smoothstep(.01,.46,d);
  gl_FragColor=vec4(mix(vec3(.03,.124,.136),vec3(.85,.988,1.),smoothstep(.12,.37,d)),
    .51*shadow+.57*crest+.43*ripple);
}`);

// The long axis is always parallel to the sun. Only the cross-section
// faces the camera, so the foot of a beam stays attached to the hillside.
shader('pollen',`attribute vec4 paint;
uniform vec3 sun,weather;
uniform float uTime,evening;
uniform sampler2D cloudMap;
${breeze}
varying vec2 st;
varying vec3 energy;
void main(){
  vec3 eye=cameraPosition-position;
  float d=length(eye);
  st=vec2(sign(paint.w)*(abs(paint.w)-2.),sign(paint.w));
  energy=vec3(0.);
  if(d>35.||weather.x>.93){
    gl_Position=vec4(2.,2.,2.,1.);return;
  }
  if(paint.x< -1.5){
    float seed=-paint.x-2.;
    float age=fract(seed+uTime*(.224+.067*paint.y));
    float rise=sin(3.14159*age),spin=paint.y*23.+uTime*3.67;
    vec3 p=position+vec3(4.32*age,rise*(.27+1.04*paint.z)+.12*sin(spin),-1.64*age+.33*sin(spin*.34));
    vec2 gust=front(p.xz);
    float fade=(1.-smoothstep(9.,19.,d))*smoothstep(.32,1.86,d)*rise*(.22+.74*gust.y);
    vec4 eyePos=viewMatrix*vec4(p,1.);
    eyePos.xy+=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*st*vec2(.031,.079);
    energy=vec3(fade*(1.-weather.x),0.,evening);
    gl_Position=projectionMatrix*eyePos;return;
  }
  float seed=paint.y,span=paint.z;
  float pulse=sin(36.*seed+1.37*uTime+.53*position.x);
  float phase=seed*58.+uTime*.87;
  vec3 origin=position+vec3(.125*pulse,.0,.081*cos(phase));
  vec3 axis=cross(eye,sun);
  float side=length(axis);
  axis/=max(side,.0001);
  float along=dot(sun,eye)/max(.001,d);
  vec2 uv=(position.xz+sun.xz*((126.-position.y)/sun.y))/1280.;
  float cover=textureLod(cloudMap,uv+vec2(.23,.51)+uTime*vec2(-.00165,.00054),2.65).r;
  float vis=(1.-smoothstep(17.,35.,d))*(1.-smoothstep(.05,.93,weather.x));
  vis*=(1.-.75*smoothstep(.08,.49,cover))*(1.-.35*weather.y);
  vec3 p;
  bool beam=paint.x>0.;
  if(beam){
    float t=.5+.5*st.y;
    p=origin-sun*span*t+axis*st.x*paint.x*(.55+.57*t);
    vis*=smoothstep(.65,2.1,side)*(.48+.52*smoothstep(-.13,.94,-along));
    vis*=(.83+.17*pulse)*(.85+.15*sin(phase+1.2*pulse));
  }else{
    float f=fract(-paint.x+.118*uTime);
    float spin=phase+173.*paint.x;
    p=origin-sun*span*(.18+.65*f)+vec3(.34*sin(spin),.14*sin(spin*2.),.34*cos(spin));
    vis*=smoothstep(.02,.27,f)*(1.-smoothstep(.65,1.,f))*(1.-smoothstep(6.,15.,d));
    vis*=.67+.33*cos(4.*spin);
  }
  vec4 pos=viewMatrix*vec4(p,1.);
  if(!beam)pos.xy+=st*(.015+.019*seed);
  energy=vec3(vis,beam?1.:0.,evening);
  gl_Position=projectionMatrix*pos;
}`,`varying vec2 st;
varying vec3 energy;
void main(){
  float l=st.x*st.x;
  float beam=(1.-l)*(1.-st.y*st.y)*(.18+.31*exp(-11.*l)+.17*exp(-122.*(st.x-.48)*(st.x-.48)));
  float dust=max(0.,1.-dot(st,st));
  vec3 tint=mix(vec3(1.,.957,.665),vec3(1.,.684,.284),energy.z);
  gl_FragColor=vec4(tint,energy.x*mix(dust,beam,energy.y));
}`);

// One batch for rising leaves, blossom drift and thin overlapping mist.
// Corners are expanded in eye space, with soft silhouettes in the fragment.
shader('windVeil',`attribute vec4 paint;
uniform vec2 gust;
uniform vec3 weather;
uniform float uTime,evening;
varying vec2 st;
varying vec4 ink;
void main(){
  float t=uTime;
  vec3 s=position,p;
  st=vec2(sign(paint.w)*(abs(paint.w)-2.),sign(paint.w));
  float a=t*2.7+71.*s.x;
  vec2 span;
  float k=s.z;
  if(paint.x<.5){
    float u=fract(s.y+t*(.14+.11*k));
    float angle=6.283*s.x+7.*u+t*1.4;
    float r=.61+2.96*k+u*1.8;
    p=vec3(-38.+cos(angle)*r,3.46+u*16.*gust.x,-68.8+sin(angle)*r);
    span=vec2(.12,.052)*(.56+k);
    ink=vec4(mix(vec3(.34,1.,.72),vec3(1.,.84,.34),k),gust.x*sin(u*3.14159));
  }else if(paint.x<1.5){
    float u=fract(s.y+.12*t);
    p=vec3(-51.+10.*s.x+u*3.+sin(a*.55),59.32-u*6.3+.19*sin(a),-123.+k*10.+cos(a*.4));
    p.xz+=gust.y*vec2(cos(a),sin(a))*1.9;
    span=vec2(.088,.049)*(.6+k*.79);
    ink=vec4(1.,.54+.39*k,.68+.31*k,smoothstep(0.,.08,u)*(1.-smoothstep(.93,1.,u)));
  }else{
    a=.07*sin(t*.1+k*16.);
    p=vec3(-41.+(s.x-.5)*80.+5.*sin(t*.18+k*65.),6.+27.*s.y,-95.+(k-.5)*78.);
    span=vec2(14.+13.*k,1.+1.8*s.y);
    ink=vec4(mix(vec3(.84,.98,1.),vec3(1.,.76,.63),evening),(.16+.15*weather.y)*smoothstep(6.,21.,distance(p,cameraPosition)));
  }
  vec4 eye=viewMatrix*vec4(p,1.);
  eye.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*(st*span);
  gl_Position=projectionMatrix*eye;
}`,`varying vec2 st;
varying vec4 ink;
void main(){
  float h=max(0.,1.-dot(st,st));
  gl_FragColor=vec4(ink.rgb,min(1.,ink.a*h*h*(1.+2.7*smoothstep(.4,.84,ink.a))));
}`);

// Limited to homogeneous wilds batches. Keep the same fog, bounce and
// lamps, but omit the roof, windows, costumes and metallic trim.
shader('wood',surfaceV,surfaceHead+mineral+leafy+foliageLight+rimLight+
  'if(kind>10.5&&kind<11.5)result=mix(result,base,.32);'+lantern+bounce+finishSurface);
// Identical GLSL vertex path for devices that cannot compile compute.
shader('vertexGrass',programs.grass.v,programs.grass.f);
const deepVars=`uniform float uTime,evening;
uniform vec3 weather,sun;
uniform sampler2D grain;
varying vec3 place;
`;
// The optical window contracts the whole sky to a cone of about 97°.
// Outside that cone the rippled underside returns the darker lake.
shader('window',`varying vec3 place;
void main(){
  place=position;
  gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position*70.,1.);
}`,deepVars+lakeLight+`
void main(){
  vec3 ray=normalize(place);
  float path=min(32.,-cameraPosition.y/max(.004,ray.y));
  vec3 hit=cameraPosition+path*ray;
  vec2 uv=hit.xz;
  vec2 a=texture2D(grain,uv*vec2(.044,.163)+uTime*vec2(.016,-.044)).rg;
  vec2 b=texture2D(grain,uv*vec2(.117,.061)+uTime*vec2(-.024,.017)).gr;
  vec2 wave=(a+b-1.)*(.21+.15*weather.x);
  vec3 normalK=normalize(vec3(wave.x,-1.,wave.y));
  float incidence=-dot(ray,normalK);
  vec3 air=refract(ray,normalK,1.333);
  float edge=smoothstep(.622,.707,incidence);
  float shine=max(.0,dot(air,sun));
  vec3 sky=mix(vec3(.79,.985,.91),vec3(.16,.74,.91),max(0.,air.y));
  sky=mix(sky,vec3(.96,.54,.28),.65*evening);
  float shiver=pow(shine,65.)+.69*pow(shine,9.);
  sky=mix(sky+vec3(1.,.98,.65)*shiver,vec3(.48,.72,.77),.79*weather.x);
  vec3 reflection=mix(vec3(.022,.27,.33),vec3(.17,.82,.73),smoothstep(.28,.75,.5*(a.r+b.g)));
  vec3 result=mix(reflection,sky,edge);
  result+=vec3(.36,.56,.43)*smoothstep(.53,.73,incidence)*(1.-edge);
  vec3 c=waterPath(result,hit);
  float sheen=smoothstep(.46,.62,incidence)*(.16+.54*edge+.63*(1.-smoothstep(.009,.068,abs(incidence-.665))));
  c+=vec3(.62,.8,.71)*sheen*exp(-.067*path)*(1.-weather.x*.7)*(1.-evening*.44);
  gl_FragColor=vec4(c,1.);
}`);
// A snapped, fixed-size lattice samples the original two-triangle bed.
// Decorative clusters wrap as a whole beyond the visibility limit.
shader('benthos',`attribute vec4 paint;
uniform sampler2D landMap;
uniform vec3 heroPos,wakeDir;
uniform vec4 whaleShift;
// Sample once per rigid fish origin. Turn out on approach and back in after passing.
vec2 shoalTurn(vec3 center,vec2 dir,float seed){
  vec3 gap=center-heroPos;
  vec2 right=vec2(dir.y,-dir.x);
  float side=dot(gap.xz,right);
  float along=dot(gap.xz,dir);
  float radius=2.55+1.35*wakeDir.y;
  float nearK=1.-smoothstep(.32,radius,length(gap));
  float flank=clamp(side*3.+.5*sin(seed),-1.,1.);
  return flank*nearK*vec2(1.62,clamp(-along,-1.,1.));
}
uniform float uTime,evening;
varying vec3 place,ink;
varying float kind;
varying vec3 shellPos;
float heightAt(vec2 p){
  return dot(textureLod(landMap,(p+192.5)/385.,0.).rg,vec2(128.,128./255.))-32.;
}
void main(){
  vec3 p=position;
  shellPos=p;
  kind=paint.w;
  ink=paint.rgb;
  if(kind<.5){
    p.xz+=floor(cameraPosition.xz);
    p.y=heightAt(p.xz);
  }else if(kind<3.5){
    vec2 anchor=normal.xz;
    vec2 shift=48.*floor((cameraPosition.xz-anchor)/48.+.5);
    p.xz+=shift;
    vec2 a=anchor+shift;
    vec2 f=fract(a),cell=floor(a);
    float h=heightAt(cell);
    float m=heightAt(cell+(f.x>f.y?vec2(1.,0.):vec2(0.,1.)));
    float y=h+(m-h)*max(f.x,f.y)+(heightAt(cell+1.)-m)*min(f.x,f.y);
    if(kind>1.5){
      float t=kind-2.,species=normal.y;
      float current=uTime*(.91+.23*species)+.59*a.x+.78*a.y;
      p.xz+=t*t*vec2(.25*sin(current-(species==4.?0.:p.y)),.13*cos(current*.8-(species==4.?0.:p.y)));
      vec2 trail=a-heroPos.xz;
      float lag=clamp(-dot(trail,wakeDir.xz),0.,2.6);
      float nearK=1.-smoothstep(.18,1.48,length(trail+lag*wakeDir.xz));
      float surge=nearK*wakeDir.y*(1.-smoothstep(.45,2.6,lag))*(1.-smoothstep(.55,2.,abs(y+.45-heroPos.y)));
      p.xz+=t*t*surge*(.42*wakeDir.xz+.33*(trail+lag*wakeDir.xz));
      if(species==1.)p.y*=.85+.08*sin(current);
      if(species==2.)ink*=mix(vec3(1.65,.88,.71),vec3(1.,.67,1.87),smoothstep(4.,14.,-y));
      if(species==3.)p.y*=1.+.86*smoothstep(4.,12.,-y);
    }
    p.y+=y;
    if(y>-.8)p.y=1.;
  }else if(kind>23.5){
    bool whale=kind<25.5;
    float a=whale?whaleShift.w:uTime*.38+normal.z;
    float wave=sin(2.*uTime+normal.z*18.);
    vec2 radius=whale?vec2(9.7,6.0):vec2(7.6,3.4)+normal.x;
    if(whale){
      float tail=smoothstep(.4,5.,-p.z);
      float cycle=uTime*.83;
      float effort=.17+.83*smoothstep(-.74,.42,cos(cycle+.43));
      float beat=2.*cycle+.56*p.z+.26*sin(cycle);
      float stroke=sin(beat)*effort;
      p.y+=tail*(1.14*stroke+.17*sin(cycle))-.11*stroke;
      p.z+=tail*.24*stroke*stroke;
      p.y+=.34*max(0.,abs(p.x)-1.05)*sin(cycle-.59*abs(p.x));
      p.y+=.16*p.x*sin(a*2.);
      a+=p.z*mix(.105,.149,abs(sin(a)));
      p.z=0.;
      p.y+=-3.14+.36*sin(a*2.);
    }else{
      p.x+=max(0.,-p.z)*.17*sin(uTime*13.+normal.z*52.);
      p.y+=normal.y-5.65+.58*sin(a*3.)+.11*wave;
    }
    vec2 path=vec2(sin(a),-cos(a));
    vec2 forward=normalize(radius*vec2(cos(a),sin(a)));
    vec2 center=vec2(6.,whale?-15.25:-16.55)+path*radius;
    if(whale){
      center+=whaleShift.xz;p.y+=whaleShift.y;
    }else{
      vec2 shadow=center-(vec2(6.+9.7*sin(whaleShift.w),-15.25-6.*cos(whaleShift.w))+whaleShift.xz);
      float scatter=1.-smoothstep(.6,4.,length(shadow));
      p.y-=scatter*(.8+.45*normal.y);
      center+=shadow*.42*scatter;
      ink=mix(ink,vec3(1.,.34,.18),.78*smoothstep(.35,.92,normal.y));
      vec2 turn=shoalTurn(vec3(center.x,normal.y-5.65+.58*sin(a*3.),center.y),forward,normal.z*123.);
      center+=vec2(forward.y,-forward.x)*turn.x;
      forward=normalize(forward+vec2(forward.y,-forward.x)*turn.y);
    }
    p.xz=center+forward*p.z+vec2(forward.y,-forward.x)*p.x;
  }else if(kind>8.5&&kind<22.5){
    vec3 origin=normal;
    float phase=origin.x*1.9+origin.z*.35;
    float t=uTime;
    if(kind<9.5){
      float a=t*.34+phase;
      p.y+=.52*p.x*p.x*sin(t*2.7-abs(p.x)*1.54+p.z+phase)*.62;
      p.x+=.15*max(0.,-p.z-.45)*sin(t*3.+p.z+phase);
      p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
      origin+=vec3(3.2*cos(a),.48*sin(2.*a),3.2*sin(a));
    }else{
      origin.xz+=48.*floor((cameraPosition.xz-origin.xz)/48.+.5);
      float a=t*.54+kind*9.;
      p.x+=.17*max(0.,-p.z)*sin(t*12.+phase+7.*p.z);
      p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
      origin+=vec3(2.55*cos(a),.23*sin(t+phase),2.55*sin(a));
      vec2 turn=shoalTurn(origin,vec2(-sin(a),cos(a)),phase);
      origin.xz+=vec2(cos(a),sin(a))*turn.x;
      p.xz=mat2(1.,-turn.y,turn.y,1.)*p.xz*inversesqrt(1.+turn.y*turn.y);
      origin.y=max(origin.y,heightAt(origin.xz)+.75);
      if(origin.y>-.64)origin.y=2.;
    }
    p+=origin;
  }else if(kind==6.&&normal.x<5.6){
    float f=max(0.,p.y-normal.y);
    p.xz+=.14*f*f*vec2(sin(uTime*1.6+p.z*2.),cos(uTime+p.x*2.));
    ink*=vec3(.7,.89,1.12)+evening*f;
  }else if(kind>6.5&&kind<8.5){
    shellPos.x=normal.y;
    float patchK=fract(normal.x*.37+normal.z*.28);
    vec3 pigment=normal.x<6.?mix(vec3(.29,.14,.72),vec3(1.,.36,.79),kind-7.):
      mix(vec3(.95,.035,.115),vec3(1.,.44,.085),kind-7.);
    if(patchK>.29)ink=pigment*mix(.35,1.57,kind-7.);
    if(normal.x>6.&&patchK>.29)ink*=vec3(1.68,.9,.83);
    float f=kind-7.;
    vec2 v=normal.xz-heroPos.xz;
    float brush=(1.-smoothstep(.21,1.78,length(v)))*(1.-smoothstep(1.,3.6,abs(p.y-heroPos.y)))*f;
    p.xz+=brush*(v*1.62+wakeDir.xz*wakeDir.y*.68);
    p.y-=brush*.54;
    vec2 line=cameraPosition.xz-heroPos.xz;
    float gap=length(v-line*clamp(dot(v,line)/max(.01,dot(line,line)),0.,1.));
    p.y-=f*8.6*(1.-smoothstep(1.04,2.26,gap));
    p.xz+=f*f*vec2(.69*sin(1.2*uTime+.44*p.y+.3*p.z),.39*cos(.91*uTime+.53*p.y+.4*p.x));
  }
  place=p;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,deepVars+lakeLight+`
varying vec3 ink;
varying float kind;
varying vec3 shellPos;
uniform vec3 heroPos;
uniform vec4 whaleShift;
void main(){
  vec3 p=place;
  if(p.y>0.)discard;
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  if(dot(n,cameraPosition-p)<0.)n=-n;
  vec3 c=ink;
  if(kind<.5){
    vec2 grit=texture2D(grain,.43*p.xz+.13*p.y).rg;
    vec2 patches=texture2D(grain,.033*p.xz).rg;
    float f=.52*patches.x+.29*patches.y+.19*grit.y;
    c=mix(vec3(.24,.42,.36),vec3(.94,.82,.53),smoothstep(.37,.58,f));
    float sand=sin(p.z*15.+p.x*4.+9.*patches.g+grit.r+2.*sin(p.x*1.6+p.z*.8));
    c*=.92+.13*sand+.19*grit.x;
    c=mix(c,vec3(.42,.26,.49),.63*smoothstep(.52,.76,patches.y));
    c+=vec3(.46,.13,.035)*smoothstep(.48,.79,f);
  }
  vec3 l=wetLight();
  vec3 arch=p-vec3(5.6,-7.,-30.);
  float vault=(1.-smoothstep(2.4,4.46,abs(arch.z)))*(1.-smoothstep(3.3,5.,abs(arch.x)))*(1.-smoothstep(-.58,.5,arch.y));
  float sunK=(1.-.91*vault)*(1.-.77*weather.x)*(1.-.61*evening);
  vec3 delta=p-heroPos;
  float shade=1.-.72*exp(-2.*dot(delta.xz,delta.xz))*smoothstep(-4.,0.,delta.y);
  vec3 light=exp(min(p.y,0.)*vec3(.048,.023,.015));
  float caustic=0.;
  if(kind<4.5||kind>5.5&&(kind<6.5||kind>8.5&&kind<9.5||kind>10.5))caustic=netLight(p);
  float lit=kind>1.5?.83:max(0.,dot(n,l));
  c=c*(vec3(.27,.44,.46)+lit*sunK*.91)+vec3(.92,1.03,.67)*caustic*sunK*lit;
  if(kind>3.5){
    if(kind<4.5){
      vec2 rock=texture2D(grain,.15*(p.xz+p.y*vec2(.19,1.2))).rg;
      float seam=sin(6.*p.y+p.x*.62+3.2*rock.x+.35*p.z+.6*sin(p.x*2.));
      c=ink*mix(.42,1.51,.47+.36*n.y+.22*n.x+.27*rock.g);
      c*=.69+.37*rock.x+.26*smoothstep(.23,.67,seam);
      c+=mix(vec3(.14,.24,.42),vec3(.51,.22,.08),smoothstep(2.,9.,p.x))*smoothstep(.74,.99,seam)*rock.g;
      c+=vec3(.22,.62,.46)*smoothstep(.4,.81,rock.g)*max(0.,n.y);
      c+=vec3(.35,.58,.59)*caustic*sunK;
    }else if(kind<5.5)c=ink*(p.z> -14.?vec3(1.95,1.53,1.19):vec3(3.5,2.,1.84))*(.95+.24*sin(2.*uTime+p.z));
    else c=ink*(1.06+.45*n.y+.27*n.x+caustic*sunK);
    if(kind>5.5&&kind<6.5)c*=vec3(1.36,.97,1.03);
    if(kind>22.5&&kind<23.5){
      vec3 jewel=p-vec3(6.,-4.35,-11.);
      c=mix(vec3(.6,.23,.06),vec3(2.9,1.8,.62),max(0.,1.-length(jewel.xy)*2.));
      c+=vec3(.86,.5,.09)*pow(abs(n.x),3.);
    }else if(kind>23.5&&kind<25.5){
      vec3 q=shellPos;
      float pulse=sin(3.*q.z-1.9*uTime);
      vec2 uv=vec2(q.z,q.y+.18*abs(q.x));
      vec2 marbling=texture2D(grain,uv*vec2(.19,.38)).rg;
      float dorsal=smoothstep(-.35,.37,q.y+.13*(marbling.x-.5));
      float sheen=1.-abs(dot(n,normalize(cameraPosition-p)));
      c=mix(vec3(.48,.71,.72),ink,dorsal)*(.71+.34*marbling.y+.25*sunK+.46*caustic*sunK);
      c+=vec3(.18,.055,.23)*dorsal*(.45+.48*pulse);
      c+=vec3(.12,.31,.46)*sheen*sheen;
      if(q.y>.08){
        vec2 cell=vec2(q.z*4.7+.34*q.y,(q.x*.71+q.y)*4.6);
        vec2 rnd=texture2D(grain,floor(cell)*.243).rg;
        float speck=length(fract(cell)-.17-rnd*.66);
        c+=vec3(.32,.89,1.)*(1.-smoothstep(.03,.08+.24*rnd.y,speck))*dorsal*(.62+.34*pulse)*(1.+1.85*evening);
      }
      if(q.y<-.14&&q.z>-.9)c*=.87+.13*cos(41.*q.x+q.z*1.6+marbling.x);
      if(q.z>2.1){
        float lip=abs(q.y+.194-.061*(q.z-2.55)-.047*cos(3.7*q.z));
        c*=1.-.85*smoothstep(2.49,2.84,q.z)*(1.-smoothstep(.003,.033,lip));
        vec2 e=vec2(q.z-2.54,q.y-.014);
        float lid=length(e*vec2(5.2,8.9));
        c*=.24+.76*smoothstep(.95,1.54,lid);
        c+=vec3(.11,.24,.28)*(1.-smoothstep(.02,.21,abs(lid-1.15)));
        if(lid<1.){
          float iris=length(e);
          c=mix(vec3(.01,.017,.042),mix(vec3(.37,.13,.035),vec3(1.08,.73,.27),smoothstep(-.07,.07,-e.y)),smoothstep(.055,.084,iris)*(1.-smoothstep(.096,.123,iris)));
          c+=vec3(.09,.21,.34)*(1.-smoothstep(.012,.069,length(e+vec2(.014,.043))));
          c+=vec3(1.54)*(1.-smoothstep(.009,.033,length(e-vec2(.025,.04))));
        }
      }
    }else if(kind>6.5&&kind<8.5){
      float edge=abs(shellPos.x);
      c=ink*(.64+.86*smoothstep(7.62,8.,kind)+.23*sin(uTime*1.65+p.y*3.+p.z));
      c*=.76+.24*cos(50.*kind+4.*edge);
      c+=mix(ink,vec3(1.,.67,.39),.27)*(smoothstep(.87,.99,edge)+.6*(1.-smoothstep(.01,.09,edge)))*(kind-7.);
    }else if(kind>8.5&&kind<9.5){
      float edge=abs(shellPos.x);
      float dots=cos(31.*edge)*cos(24.*shellPos.z+5.*edge);
      c+=vec3(.44,1.,.91)*smoothstep(.73,.98,dots)*smoothstep(.12,.44,edge);
      c+=vec3(.28,.55,.61)*max(0.,-n.y);
    }else if(kind>10.5){
      float eye=distance(shellPos.yz,kind>25.5?vec2(.024,.118):vec2(.038,.147));
      c*=.88+.25*smoothstep(-.03,.075,shellPos.y);
      c*=.25+.75*smoothstep(.017,.026,eye);
      c+=vec3(.4,.79,.95)*(1.-smoothstep(.002,.022,abs(shellPos.y)))*(1.-smoothstep(.17,.28,abs(shellPos.z)));
    }
  }
  if(p.z> -24.&&p.z< -6.&&kind<6.5){
    float a=whaleShift.w;
    float gap=max(0.,-3.14+whaleShift.y+.36*sin(2.*a)-p.y);
    vec2 offset=p.xz+l.xz*(gap/l.y)-whaleShift.xz-vec2(6.+9.7*sin(a),-15.25-6.*cos(a));
    vec2 dir=normalize(vec2(9.7*cos(a),6.*sin(a)));
    vec2 body=vec2(dot(offset,dir)*.31,dot(offset,vec2(-dir.y,dir.x))/(1.12+.055*gap));
    c*=1.-.67*sunK*exp(-dot(body,body))*smoothstep(.2,1.8,gap)/(1.+.052*gap);
    vec2 beam=p.xz-vec2(6.,-11.)+vec2(.09,-.12)*(p.y+5.);
    c+=vec3(.63,.35,.085)*exp(-.17*dot(beam,beam))*(.83+.17*sin(uTime*1.4));
  }
  c*=shade*light;
  if(evening>.001){
    float night=smoothstep(.08,.98,evening);
    c*=mix(vec3(1.),vec3(.53,.76,.93),night);
    if(kind>=2.&&kind<=3.)c+=ink.gbr*night*smoothstep(2.65,3.,kind)*.63;
    if(kind>6.5){
      float wave=.65+.35*sin(1.9*uTime+p.x*1.7+p.z*.86);
      float glow=kind<8.5?smoothstep(7.55,8.,kind):kind<10.5?.39:kind>23.5&&kind<25.5?0.:.23;
      c+=ink*vec3(.34,.91,1.17)*glow*night*wave;
    }
  }
  if(vault>0.){
    c+=vault*vec3(.013,.104,.15);
    vec2 corner=vec2(abs(arch.x)-2.58,p.y+8.62);
    vec3 beacon=mix(vec3(.01,.38,.61),vec3(.66,.29,.035),smoothstep(-1.,1.,arch.z));
    c+=beacon*exp(-1.68*dot(corner,corner))*vault;
    corner.y+=1.94;
    c+=beacon*exp(-1.66*dot(corner,corner))*vault;
  }
  gl_FragColor=vec4(waterPath(c,p),1.);
}`);
shader('motes',`attribute vec4 paint;
uniform float uTime;
uniform vec3 heroPos,wakeDir;
varying vec3 bell,colour;
varying vec2 speck;
varying float fade;
void main(){
  speck=paint.xy;
  vec3 p=position;
  float ring=paint.w;
  bell=vec3(0.);colour=vec3(0.);
  if(ring>9.5){
    float a=uTime*1.88+normal.x*1.9+normal.z*.35;
    float pulse=a+.49*sin(a);
    float squeeze=.5+.5*cos(pulse+.93+min(.31,position.y)*1.75);
    vec3 origin=normal+vec3(.54*cos(.23*a),.43*sin(.31*a)+.155*sin(pulse),.48*sin(.23*a));
    // Two eddies per bank. Each bell keeps its own pulse in the common current.
    float tide=uTime*.37+sign(normal.x-5.6)+floor(-normal.z*.1)*1.7;
    vec2 eddy=vec2(5.6+sign(normal.x-5.6)*5.5,-5.-10.*floor(-normal.z*.1));
    origin.xz+=.32*(1.+sin(tide))*(eddy-normal.xz)+vec2(.63*cos(tide),.83*sin(tide));
    p.xz*=1.12-.34*squeeze;
    p.y*=.93+.22*squeeze;
    float t=max(0.,-position.y);
    p.y-=t*.14*cos(a-t*3.);
    p.xz+=t*vec2(.18*sin(a-t*5.+position.z*7.),.14*sin(.75*a-t*3.+position.x*6.));
    float d=distance(origin,cameraPosition);
    colour=paint.rgb;bell=position;fade=ring;
    speck=vec2(a,1.-smoothstep(8.,23.,d));
    gl_Position=projectionMatrix*viewMatrix*vec4(origin+p,1.);
    return;
  }
  if(ring>.5){
    float t=fract(uTime*.36+position.y);
    p=heroPos+vec3(position.x+.17*sin(t*9.+position.y*11.),.24+3.5*t,position.z+.14*cos(t*7.));
    p.xz+=wakeDir.xz*(.64-wakeDir.y*t*4.3);
    fade=.78*smoothstep(0.,.06,t)*(1.-smoothstep(.5,1.,t));
  }else{
    p.y+=(.065+.045*fract(position.x))*uTime;
    p.x+=.24*sin(uTime*.6+p.z);
    p=cameraPosition+mod(p-cameraPosition+8.,16.)-8.;
    fade=(.46+.26*sin(.83*uTime+p.x+1.4*p.z))*(1.-smoothstep(3.,8.,distance(p,cameraPosition)));
  }
  fade*=smoothstep(-.04,.4,-p.y);
  vec4 eye=viewMatrix*vec4(p,1.);
  eye.xy+=speck*paint.z;
  gl_Position=projectionMatrix*eye;
  fade*=ring>.5?1.:-1.;
}`,`varying vec3 bell,colour;
varying vec2 speck;
varying float fade;
void main(){
  if(fade>9.5){
    vec3 q=bell;
    float r=length(q.xz);
    float flow=.5+.5*sin(speck.x*1.7+q.y*21.);
    float alpha=.71;
    vec3 c=colour;
    if(fade<10.5){
      float a=atan(q.x+.00001,q.z);
      float ribs=pow(.5+.5*cos(12.*a+q.y*2.),10.)*smoothstep(.035,.25,r);
      float edge=1.-smoothstep(.006,.061,abs(q.y+.017*cos(8.*a)+.023));
      float petal=1.-smoothstep(.014,.065,abs(r-.15-.083*cos(4.*a)));
      float core=petal*smoothstep(.15,.28,q.y);
      c=mix(colour,vec3(1.,.56,.83),.45*ribs+.91*core);
      c+=vec3(.29,.19,.12)*pow(max(0.,cos(24.*a+q.y*5.)),8.)*r;
      c+=vec3(.41,.36,.34)*(edge+.55*flow*ribs+.4*core);
      alpha=.23+.42*edge+.31*ribs+.53*core;
    }else{
      c+=vec3(.39,.29,.18)*flow;
      alpha*=smoothstep(-1.05,-.32,q.y);
    }
    gl_FragColor=vec4(c,min(.91,alpha)*speck.y);
    return;
  }
  float d=dot(speck,speck);
  float rim=.82*smoothstep(.25,.71,d)+.77*exp(-21.*dot(speck+vec2(.34,-.47),speck+vec2(.34,-.47)));
  gl_FragColor=vec4(.71,1.,.92,abs(fade)*(1.-smoothstep(.58,1.,d))*(fade>0.?rim:.8));
}`);
// Shared pigments for the palette and CPU-posed traveller. The land
// pipelines keep their original shaders and their original binding cost.
const diverInk=`uniform float uTime,evening;
uniform vec3 weather,sun;
uniform sampler2D grain;
varying vec3 P,N;
varying vec4 hue;
`+lakeLight+`
void main(){
  vec3 view=normalize(cameraPosition-P);
  vec3 n=normalize(N+vec3(.00001));
  if(dot(view,n)<0.)n=-n;
  vec3 k=wetLight();
  float lit=max(.0,dot(n,k));
  float rim=pow(1.-max(.0,dot(n,view)),3.);
  float glow=(1.-.62*evening)*(1.-.55*weather.x);
  vec3 gold=vec3(1.,.86,.49)*step(3.5,hue.w)*(1.-step(4.5,hue.w));
  vec3 c=hue.rgb*(vec3(.48,.63,.74)+glow*lit*.94);
  c+=glow*gold*(.15+.55*pow(max(.0,dot(reflect(-k,n),view)),12.));
  c+=glow*vec3(.33,.88,.79)*(.46*rim+netLight(P)*lit*.74);
  c*=exp(min(.0,P.y)*vec3(.029,.012,.007))*(1.-.31*evening);
  gl_FragColor=vec4(waterPath(c,P),1.);
}`;
shader('diver',programs.figure.v,diverInk);
shader('swimmer',`attribute vec4 paint;
varying vec3 P,N;
varying vec4 hue;
void main(){
  hue=paint;
  P=(modelMatrix*vec4(position,1.)).xyz;
  N=mat3(modelMatrix)*normal;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`,diverInk);
// One shared pose palette, independent tail phase and banking per fish.
// +Z is the snout. A travelling curvature wave grows towards the fork.
shader('shoal',`attribute vec4 paint;
uniform mat4 poses[30];
varying vec3 place,axis,localP;
varying vec4 marks;
void main(){
  mat4 m=poses[int(paint.x)];
  vec3 f=normalize(vec3(m[1].x,m[1].z,m[1].y));
  vec3 right=vec3(f.z,0.,-f.x);
  vec3 up=normalize(cross(f,right));
  float bank=clamp(.066*m[1].w,-.36,.36);
  right=normalize(right+bank*up);up=cross(f,right);
  mat3 basis=mat3(right,up,f);
  vec3 p=position;
  float t=clamp(.436-p.z,0.,1.);
  float amp=.021+.092*m[2].y;
  float phase=m[2].x-5.43*t;
  float bend=clamp(.041*mix(m[1].w,m[3].x,t),-.24,.24);
  float curve=bend+amp*sin(phase);
  p.x+=t*t*curve;
  p.z+=t*t*(.019*abs(cos(phase))+.72*curve*curve);
  float breath=m[2].w;
  if(paint.z<.5){
    p.x*=1.+.095*breath*(1.-smoothstep(.01,.12,abs(p.z-.211)));
    p.y-=.005*breath*smoothstep(.328,.444,p.z);
  }
  if(paint.z>.5){
    float fan=sin(phase+.78*paint.w);
    if(p.z<-.31){
      p.x+=.043*fan*smoothstep(.32,.54,-p.z);
      p.y*=1.+.065*fan;
    }else if(paint.z<1.5)p.x+=.014*fan*paint.w;
  }
  if(paint.z>1.5){
    float paddle=.64*m[2].x+.48*paint.w+sign(p.x)*bend*4.;
    p.y+=.048*paint.w*sin(paddle);
    p.x+=sign(p.x)*paint.w*(.033*cos(paddle)+.17*bend*sign(p.x));
  }
  vec3 n=normal;
  n.z+=normal.x*t*(2.*curve-5.43*amp*t*cos(phase));
  axis=basis*n;
  marks=vec4(paint.yzw,m[2].z);
  localP=position;
  place=m[0].xyz+m[0].w*(basis*p);
  gl_Position=projectionMatrix*viewMatrix*vec4(place,1.);
}`,deepVars+lakeLight+`
varying vec3 axis,localP;
varying vec4 marks;
void main(){
  vec3 eye=normalize(cameraPosition-place);
  vec3 n=normalize(axis+vec3(.00001));
  if(dot(n,eye)<0.)n=-n;
  float species=marks.x;
  float h=species<.5?.098:species<1.5?.131:.188;
  float y=localP.y/h,z=localP.z;
  float back=smoothstep(-.39,.94,y);
  vec3 c=mix(vec3(.93,.94,.78),vec3(.09,.36,.42),back);
  float detail=1.-smoothstep(.002,.024,fwidth(z));
  if(marks.y<.5){
    if(species<.5){
      c+=vec3(.34,.47,.61)*(1.-smoothstep(.01,.19,abs(y-.04)));
      c*=1.-.48*(1.-smoothstep(.06,.15,abs(y-.24)));
    }else if(species<1.5){
      c=mix(vec3(1.,.91,.65),vec3(.19,.38,.26),back);
      c=mix(c,vec3(1.,.32,.19),.78*(1.-smoothstep(.07,.48,abs(y-.12*sin(z*8.)))));
      vec2 tile=vec2(z*21.,y*3.4);
      vec2 jitter=texture2D(grain,.21*floor(tile)+marks.w).rg;
      float spot=length(fract(tile)-.2-.61*jitter);
      c*=1.-.81*(1.-smoothstep(.056,.168,spot))*smoothstep(-.43,.1,y);
    }else{
      c=mix(vec3(1.,.86,.45),vec3(.55,.48,.12),back);
      float stripe=sin(z*49.+1.43*y*y+.33*sin(12.*y+marks.w));
      c*=1.-.72*smoothstep(-.29,.64,stripe)*smoothstep(-.67,.39,y);
    }
    float gill=z-.214-.063*y*y+.018*y;
    float mask=1.-smoothstep(.18,.24,z);
    vec2 tile=vec2(z*47.+1.1*y*y,localP.y*61.+.48*sin(z*8.));
    float footprint=max(fwidth(tile.x),fwidth(tile.y));
    tile.x+=.5*mod(floor(tile.y),2.);
    vec2 arc=fract(tile)-.5;
    float scale=arc.x-.69*arc.y*arc.y;
    float lip=1.-smoothstep(.04,.19,abs(scale-.11));
    float gleam=pow(max(0.,dot(n,normalize(eye+wetLight()))),7.);
    mask*=1.-smoothstep(.16,.65,footprint);
    c*=1.+mask*detail*(.13*scale-.105*lip);
    c+=vec3(.21,.32,.45)*mask*detail*(1.-smoothstep(.025,.16,abs(scale-.27)))*(.21+.89*gleam);
    c+=vec3(.25,.18,.09)*smoothstep(.16,.29,z)*(1.-smoothstep(.015,.08,abs(y+.26)));
    c*=1.-.48*(1.-smoothstep(.001,.009,abs(gill)))*(1.-smoothstep(.29,.9,abs(y)));
    c+=.17*(1.-smoothstep(.003,.013,abs(gill-.018)));
    c*=1.-.89*smoothstep(.384,.424,z)*(1.-smoothstep(.018,.071,abs(y+.129-(z-.41)*1.26)));
    vec2 iris=vec2(z-.336,localP.y-h*.167);
    float rad=length(iris)/(.021+.047*h);
    c=mix(c,vec3(.061,.081,.094),1.-smoothstep(.87,1.23,rad));
    c=mix(c,mix(vec3(.34,.15,.06),vec3(1.,.8,.28),smoothstep(-.019,.016,-iris.y)),1.-smoothstep(.79,.92,rad));
    c=mix(c,vec3(.013,.028,.043),1.-smoothstep(.48,.69,rad));
    c+=1.36*(1.-smoothstep(.001,.007,length(iris-vec2(.006,.008))));
    c+=vec3(.09,.23,.31)*(1.-smoothstep(.001,.011,length(iris+vec2(.004,.009))));
  }else{
    c=species<.5?vec3(.69,.85,.81):species<1.5?vec3(.92,.44,.22):vec3(1.,.55,.076);
    float rib=cos(57.*marks.z+localP.z*16.);
    c*=.68+.22*rib*detail+.18*marks.z;
    c+=vec3(.26,.31,.28)*pow(abs(dot(n,eye)),3.);
    c+=.26*smoothstep(.89,1.,marks.z);
  }
  vec3 sunK=wetLight();
  float flash=pow(max(.0,dot(normalize(sunK+eye),n)),26.);
  float glitter=netLight(place);
  c=c*(.78+.4*max(.0,dot(n,sunK)))+vec3(.51,.8,1.)*(.44*flash+.2*glitter);
  c*=vec3(1.,1.08,1.12)*(1.-.26*evening-.17*weather.x);
  c+=vec3(.24,.53,.61)*pow(max(0.,1.-abs(dot(n,eye))),3.);
  gl_FragColor=vec4(waterPath(c,place),1.);
}`);

// Rigid interiors never sample outdoor wind, cascades or caustics.
// wakeDir is borrowed only for this pass (fire x, intensity, z).
shader('timber',`
attribute vec4 paint;
varying vec3 P,N;
varying vec4 hue;
void main(){
  hue=paint;
  P=(modelMatrix*vec4(position,1.)).xyz;
  N=mat3(modelMatrix)*normal;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`,`
uniform vec3 wakeDir;
uniform float evening;
uniform sampler2D grain;
varying vec3 P,N;
varying vec4 hue;
void main(){
  vec3 n=normalize(N+.0001),q=P-vec3(wakeDir.x,64.66,wakeDir.z);
  float sky=.75+.22*n.y+.08*n.x;
  vec3 c=hue.rgb*sky*mix(vec3(1.,.98,.96),vec3(.47,.52,.7),evening);
  vec2 st=vec2(P.x+P.z,P.y+.56*P.z);
  float line=texture2D(grain,st*vec2(.09,1.6)).r;
  c*=.9+.2*line;
  float window=1.-smoothstep(.65,1.18,abs(mod(P.x+.49*(P.y-64.)+2.11,4.225)-2.11));
  c+=hue.rgb*window*smoothstep(3.,8.,abs(P.z))*vec3(.41,.32,.14)*(1.-evening);
  c+=(hue.rgb+.14)*vec3(1.,.44,.12)*wakeDir.y/(.65+dot(q,q));
  if(hue.w>17.5)c=hue.rgb*(1.+.31*evening);
  gl_FragColor=vec4(c,1.);
}`);

// Moon vault. Paint channels distinguish mineral, brass, light, water,
// motes, curtains of spray and the suspended wings. No new render targets.
shader('lucent',`
attribute vec4 paint;
uniform float uTime;
uniform vec3 wakeDir;
varying vec4 dye;
varying vec3 P,N;
void main(){
  vec3 p=position;
  float k=paint.a;
  // Six inlaid circuits share the walls' draw. Unlit ones collapse
  // below the paving, without re-uploading geometry on a turn.
  if(k>15.5){}else if(k>9.5){
    float bit=mod(floor(wakeDir.x/exp2(k-10.)),2.);
    p.y-=18.*(1.-bit);
  }else if(k>8.5)p.y+=sin(3.*uTime-.82*abs(p.x))*.29*abs(p.x);
  else if(k>7.5)p.x+=.1*sin(2.*uTime+p.y+p.z);
  else if(k>6.5)p+=vec3(.46*sin(uTime+p.x),.56*cos(.85*uTime+p.z),0.);
  P=(modelMatrix*vec4(p,1.)).xyz;
  N=mat3(modelMatrix)*normal;dye=paint;
  if(k>9.5&&k<15.5)dye.a=6.;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`,`
uniform vec3 heroPos,wakeDir;
uniform float uTime;
uniform sampler2D grain;
varying vec4 dye;
varying vec3 P,N;
void main(){
  float k=dye.a,t=uTime;
  vec3 n=normalize(N+vec3(.00001)),v=normalize(cameraPosition-P);
  if(dot(n,v)<0.)n=-n;
  float d=length(P-cameraPosition);
  vec2 uv=vec2(P.x+.68*P.y,P.z+.44*P.y);
  vec3 g=texture2D(grain,.113*uv).rgb;
  vec3 q=P-heroPos-vec3(0.,1.,0.);
  float lamp=1./(1.+.25*dot(q,q));
  float caustic=sin(3.8*uv.x+.8*t+1.4*sin(uv.y*3.+t))+sin(4.1*uv.y-t+cos(uv.x*2.-t));
  float glint=smoothstep(1.46,2.,caustic);
  vec2 light=P.xz-vec2(.31*P.y,-7.);
  float pool=exp(-.013*dot(light,light));
  vec3 c=dye.rgb;
  float alpha=1.;
  if(k<1.5||k>7.5){
    float top=max(dot(n,vec3(.34,.81,-.42)),0.);
    c*=.65+.44*g.r+.14*texture2D(grain,uv*1.37).g;
    c*=vec3(.39,.58,.71)+vec3(.49,.51,.44)*top+vec3(.03,.34,.36)*pool;
    c+=vec3(.51,.26,.08)*lamp*(dye.rgb+.31);
    c+=vec3(.01,.16,.19)*glint*max(0.,1.-abs(P.y)*.34);
    float s=P.z>12.?2.26:2.16;
    float a=abs(abs(P.x)-s);
    float b=abs(mod(P.z+.5,6.)-3.);
    if(P.z>12.)b=min(abs(P.z-17.),min(abs(P.z-24.),abs(P.z-30.)));
    float l=a*a+b*b;
    c+=vec3(.81,.34,.073)/(.96+l+pow(abs(P.y-1.31),2.));
    c*=.98-.59*exp(-2.77*l);
    c+=vec3(.6,.45,.19)*exp(-.78*abs(length(P.xy-vec2(0.,7.2))-3.86)-.5*abs(P.z+16.5));
    c+=vec3(.18,.39,.47)*pool*max(0.,.53-P.y*.124)*(.52+.48*cos(1.75*P.x+.52*P.z));
    c+=vec3(.11,.23,.27)*pow(1.-abs(dot(v,n)),3.);
    if(k>.5&&k<1.5)c+=vec3(.69,.47,.23)*pow(max(.0,dot(n,normalize(v+vec3(.4,.8,.3)))),8.);
  }else if(k<2.5){
    c*=1.14+.15*sin(2.*t+P.z)+.3*wakeDir.y;
  }else if(k<3.5){
    float rip=.5+.5*sin(7.*uv.y+.63*t+cos(6.*uv.x+t));
    float moon=exp(-.19*abs(P.x+.48*caustic+.29*(rip-.5)));
    c=mix(vec3(.022,.17,.25),vec3(.04,.65,.66),.26+.2*rip+.14*caustic);
    c+=vec3(.41,.89,.84)*(glint*.34+moon*rip*pool*.68+lamp*.31);
    c+=vec3(.19,.31,.37)*pow(1.-abs(v.y),4.);
  }else if(k<4.5){
    vec2 fall=vec2(P.x*.54,(P.y+t*4.)*.084);
    float strand=texture2D(grain,fall).r;
    float spray=texture2D(grain,fall*vec2(2.3,3.6)).g;
    float lace=smoothstep(.52,.9,.68*strand+.32*spray);
    c=c*(.74+.47*strand)+vec3(.53,.64,.69)*lace;
    c+=vec3(.52,.61,.62)*(1.-smoothstep(-.52,.21+spray,P.y));
  }else if(k<5.5){
    alpha=.08+.045*sin(4.*P.x+P.z+.5*t);
    alpha*=smoothstep(-.5,3.,P.y);
  }else if(k<6.5){
    c*=.8+.2*sin(t*3.+P.y);
  }else c*=.83+.39*sin(t*1.7+P.x);
  vec3 haze=vec3(.074,.234,.303);
  float density=.00078;
  if(wakeDir.z>1.5){
    float id=wakeDir.z;
    haze=id<2.5?vec3(.51,.78,.65):id<3.5?vec3(1.,.51,.28):id<4.5?vec3(.25,.4,.71):id<5.5?vec3(.02,.44,.58):vec3(.49,.36,.68);
    density=id>4.5&&id<5.5?.00086:.00052;
    if(k>15.5){
      float sun=length(v-vec3(.31,-.35,.88));
      c=dye.rgb+vec3(.5,.36,.21)*exp(-sun*8.);
      if(id<3.5)c+=.65*(1.-smoothstep(.09,.1,sun));
      density=.00014;
    }else if(k<1.5||k>7.5){
      float key=max(dot(n,vec3(-.42,.63,-.65)),0.);
      c+=key*(.44*haze+.12)*dye.rgb;
      if(id<2.5)c*=.79+.34*smoothstep(.34,.64,texture2D(grain,P.xz*.086+vec2(.025*t,.023*sin(t))).g);
      if(id>2.5&&id<3.5)c+=vec3(.4,.093,.012)*exp(-.51*abs(P.y));
    }
  }
  c=mix(c,haze,min(.92,1.-exp(-d*d*density)));
  gl_FragColor=vec4(c,alpha);
}`);
