// GLSL is the single source for native WebGPU and the explicit WebGL2 option.
// Colours in this game are authored in display space, like a gouache palette.
const programs={};
function shader(name,v,f,rt=false){ programs[name]={v,f,d:{},i:false,rt}; }
const common=`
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
  return mix(color,air,min(.944,.86*k+.21*low+.068*layer));
}
float exposure(vec3 p,vec3 q,vec3 data){
  if(max(abs(q.x-.5),abs(q.y-.5))>.499)return 1.;
  float blocked=smoothstep(.00034,.00166,q.z-dot(data.rg,vec2(1.,1./255.)));
  // Blue stores whether the first occluder is a tree canopy.
  if(blocked*data.b>.01){
    vec2 leaf=(p.xz-p.y*sun.xz/sun.y)*.097;
    leaf+=.013*vec2(sin(p.z*.74+1.43*uTime),cos(.79*p.x+.96*uTime));
    vec2 gaps=textureLod(grain,leaf,0.).rg;
    blocked*=1.-data.b*(.045+.7*smoothstep(.584,.755,.38*gaps.x+.62*gaps.y));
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
float cloud(vec2 p){
  return smoothstep(.24,.65,textureLod(grain,p*.0037+vec2(.004*uTime,.0),1.).r);
}
vec3 light(vec3 pigment, vec3 n,vec3 p,float visibility){
  float lam=dot(n,sun);
  float side=smoothstep(-.076,.176,lam)*visibility;
  vec3 shade=mix(vec3(.254,.317,.489),vec3(.498,.65,.831),.5+.5*n.y);
  vec3 bright=vec3(1.206,1.131,.967)*(.774+.26*max(0.,lam));
  vec3 lit=pigment*mix(shade,bright,side);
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
void main(){
  vec3 d=normalize(ray);
  float elev=clamp(d.y,0.,1.);
  vec3 sky=mix(vec3(.862,.966,.963),vec3(.143,.653,.838),smoothstep(-.054,.31,elev));
  sky=mix(sky,vec3(.074,.302,.651),smoothstep(.19,.79,elev));
  vec3 dusk=mix(vec3(1.,.742,.427),vec3(.368,.294,.569),smoothstep(-.04,.49,elev));
  sky=mix(sky,dusk,evening);
  vec3 star=sun;
  float glow=max(dot(d,star),0.);
  sky+=vec3(.44,.254,.139)*pow(glow,9.)+vec3(.46,.4,.22)*pow(glow,150.);
  vec2 p=d.xz/(max(d.y,.015)+.155)*.205+vec2(.0032*uTime,.38);
  vec2 noise=texture2D(grain,p*.92).rg;
  float w=noise.r*.68+noise.g*.21+texture2D(grain,p*2.8).r*.11;
  float level=w+texture2D(grain,p*4.9).r*.092-elev*.147;
  float c=smoothstep(.518,.562,level)*smoothstep(-.009,.069,d.y);
  float edge=texture2D(grain,p*.92+.018*star.xz).r;
  float lightness=clamp(.57+1.24*(noise.x-edge)+1.5*(level-.57),.0,1.);
  vec3 white=mix(vec3(.61,.787,.88),vec3(1.,.991,.913),lightness);
  white+=.136*smoothstep(.738,.84,w);
  white=mix(white,white*vec3(1.,.696,.62)+vec3(.122,.027,.044),evening);
  sky=mix(sky,white,c);
  vec2 high=d.xz/(.47+elev)+vec2(-uTime*.0011,0.);
  float streak=texture2D(grain,high*vec2(.24,1.68)).g;
  sky+=vec3(.164,.144,.092)*smoothstep(.55,.84,streak)*smoothstep(.1,.56,elev);
  sky+=vec3(.48,.276,.109)*pow(glow,31.);
  sky+=vec3(1.,.888,.628)*smoothstep(.99868,.9992,glow);
  gl_FragColor=vec4(sky,1.);
}`);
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
uniform float uTime;
attribute vec4 paint;
varying vec3 P,N;
varying vec2 cloth;
varying vec4 hue;
void main(){
  vec3 p=position;
  if(paint.w>1.5&&paint.w<2.5){
    p.x+=.12*sin(p.z*.48+uTime*1.6+p.y*.54);
    p.y+=.062*sin(uTime*2.1+p.x*.84);
  }
  if(paint.w>10.5&&paint.w<11.5){
    float wind=sin(p.x*.52+p.z*.32-uTime*2.7);
    vec3 trail=windTrail(p.xz);
    float tip=clamp((paint.w-10.6)*2.5,0.,1.);
    p.x+=tip*(.067*wind+.273*trail.x);
    p.z+=tip*(.024*sin(p.x*1.31+2.11*uTime)+.273*trail.y);
    p.y-=tip*.165*trail.z;
  }
  cloth=p.xz;
  hue=paint;
  P=(modelMatrix*vec4(p,1.)).xyz;
  N=mat3(modelMatrix)*normal;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
shader('solid',surfaceV,common+`
uniform float porcelain;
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
  shade*=.64+.36*cloud(P.xz);
  if(kind<.5){
    // Worn stone. Broad strata get broken edges, lichen catches on ledges.
    float strata=fract(P.y*.68+.57*marks.r+.09*fine);
    base*=.826+.172*marks.g+.127*fine+.072*smoothstep(.38,.41,strata);
  }else if(kind<1.5){
    float lush=marks.r*.61+.29*marks.g+.1*fine;
    base*=.72+.38*lush+.168*smoothstep(.5,.52,lush);
    vec2 wall=vec2(dot(P.xz,vec2(.74,.55)),P.y);
    float rock=texture2D(grain,wall*vec2(.058,.145)).r;
    float seam=fract(P.y*.274+.18*rock+.064*marks.g+.054*wall.x);
    float cut=texture2D(grain,wall*vec2(.19,.035)+.067*rock).g;
    vec3 cliff=mix(vec3(.31,.274,.284),vec3(.54,.487,.397),.25+.69*rock)*(.95+.14*step(.67,seam));
    cliff*=.82+.26*cut+.097*step(.52,cut)-.086*(1.-smoothstep(.01,.086,seam));
    cliff=mix(cliff,vec3(.326,.407,.217),smoothstep(.645,.747,rock*.58+marks.r*.42));
    base=mix(base,cliff,1.-smoothstep(.561,.745,n.y+.27*(lush-.52)));
    base=mix(vec3(.83,.727,.476)*(.8+.25*fine),base,smoothstep(.12,.81,P.y+.38*(lush-.5)));
    shade*=travellerLight(P);
    vec3 field=texture2D(fieldMap,P.xz/384.+.5).rgb;
    float trail=field.b*smoothstep(.0,.42,marks.r+.19*field.b);
    base=mix(base,vec3(.694,.527,.341)*(.65+.46*fine+.28*marks.r),trail);
    base*=1.-.8*field.r;
    base*=.74+.26*smoothstep(.0,.39,distance(P.xz,heroPos.xz));
  }else if(kind<2.5){
    // Cut a sightline through foliage when the orbit camera enters a crown.
    vec3 toHero=heroPos+vec3(0.,1.2,0.)-cameraPosition;
    float along=clamp(dot(P-cameraPosition,toHero)/max(.001,dot(toHero,toHero)),0.,1.);
    if(distance(P,cameraPosition+along*toHero)<mix(.73,1.06,along))discard;
    float leaf=texture2D(grain,uv*.268).r;
    float fleck=smoothstep(.463,.551,leaf*.73+.27*fine);
    base*=.747+.18*marks.g+.265*fleck;
    base+=vec3(.14,.114,.016)*fleck*max(.0,n.y);
    n=normalize(n+vec3(.5-leaf,.45,.5-marks.g)*.67);
    shade=.39+.61*shade;
  }
  else if(kind>5.5&&kind<6.5){
    // Offset rows, darkened overlaps and a narrow sunlit bevel on each tile.
    vec2 tile=P.xy*vec2(3.24,4.1);
    tile.x+=.5*mod(floor(tile.y),2.);
    vec2 cell=fract(tile);
    float grout=1.-smoothstep(.016,.054,min(cell.x,1.-cell.x));
    float seam=cell.y-.132*pow(abs(cell.x*2.-1.),2.);
    float g=texture2D(grain,floor(tile)/29.).g;
    float detail=.78+.12*cell.y+.33*g-.17*grout-.26*(1.-smoothstep(-.01,.074,seam))+.17*step(.849,cell.y);
    base*=mix(detail,1.,smoothstep(13.,45.,length(cameraPosition-P)))+marks.g*.123-.061;
  }else if(kind>6.5&&kind<7.5){
    float age=smoothstep(.28,.76,.44*marks.r+.41*marks.g+.15*fine);
    base*=vec3(.992,.936,.848)*(.77+.21*age+.128*fine);
  }else if(kind>7.5&&kind<8.5){
    float wood=texture2D(grain,vec2((P.x+P.z)*1.35,P.y*.133+.036*marks.g)).g;
    base*=.703+.27*wood+.148*fine+.119*step(.59,wood);
  }else if(kind>8.5&&kind<9.5){
    vec2 tile=vec2(P.x+P.z,P.y)*vec2(1.53,3.29)+.047*vec2(fine,marks.r);
    tile.x+=.5*mod(floor(tile.y),2.);
    vec2 border=abs(fract(tile)-.5);
    float edge=smoothstep(.411,.486,max(border.x,border.y));
    base*=.71+.38*texture2D(grain,floor(tile)/19.).r+.21*fine-.266*edge;
  }
  vec3 result=light(base,n,P,shade);
  if(kind>1.5&&kind<2.5){
    float through=pow(max(.0,dot(-v,sun)),3.);
    result+=base*vec3(.79,.64,.15)*through*(.55+.45*fine);
  }
  if(kind>2.5&&kind<3.5){
    float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
    float edge=smoothstep(-.38,.48,dot(n,sun));
    result+=mix(vec3(.12,.204,.264),vec3(.57,.415,.164),edge)*rim;
    result+=base*vec3(.119,.141,.124)*max(0.,-n.y);
    result=mix(result,result*vec3(.83,.87,1.04),.37*(1.-edge));
  }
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
    result=mix(vec3(.238,.383,.422)+vec3(.14,.2,.2)*marks.r,base*vec3(1.24,1.06,.883),.21+.79*evening);
  }
  if(kind>4.5&&kind<5.5){
    vec2 flow=vec2(P.x*.24,(P.z-P.y)*.026-uTime*.26);
    float rush=texture2D(grain,flow).g*.54+.46*texture2D(grain,flow*.5).r;
    result=mix(vec3(.19,.677,.771),vec3(.87,1.,1.),smoothstep(.3,.74,rush));
    result+=vec3(.17)*smoothstep(.57,.63,rush);
    result=mix(result,vec3(1.,.81,.61)*result,evening);
  }
  gl_FragColor=vec4(haze(result,P),1.);
}`);
shader('grass',common+pressure+`
attribute vec4 sprig;
uniform sampler2D landMap;
varying vec3 rgb;
void main(){
  float span=sprig.w<0.?16.:38.;
  vec2 tile=floor((heroPos.xz-sprig.xy)/span+.5)*span+sprig.xy;
  vec4 root=textureLod(landMap,(tile+vec2(192.5))/385.,0.);
  float y=dot(root.rg,vec2(128.,128./255.))-32.;
  float r=sprig.z,t=position.y;
  float gap=distance(heroPos.xz,tile);
  float farK=smoothstep(span*.289,span*.494,gap);
  vec2 field=textureLod(fieldMap,tile/384.+.5,0.).rg;
  float h=(.092+.43*r)*root.b*(1.-farK)*(1.-field.y);
  if(h<.032||root.b<.12||y<.32||farK>=.999){gl_Position=vec4(3.,3.,3.,1.);rgb=vec3(0.);return;}
  vec3 p=vec3(tile.x,y-.044,tile.y);
  vec3 v=normalize(cameraPosition-p);
  float bladeSeed=abs(sprig.w);
  float gust=sin(tile.x*.52+tile.y*.32-uTime*2.7)+.43*sin(tile.x*1.2-uTime*4.);
  float ripple=smoothstep(.22,.85,sin(dot(tile,vec2(.84,.51))-uTime*2.31));
  vec2 wind=vec2(.13+.22*gust+.18*ripple,.07*gust)+vec2(cos(31.*bladeSeed),sin(bladeSeed*31.))*.327;
  vec3 trail=windTrail(tile);
  wind=wind*(1.-.76*trail.z)+1.42*trail.xy;
  float lean=min(.84,dot(wind,wind)*.27+.61*trail.z);
  p.xz+=wind*t*t*h;
  p.xz+=normalize(vec2(v.z,-v.x)+.00001)*position.x*(.006+.013*r);
  p.y+=t*h*(1.-lean);
  vec3 base=mix(vec3(.108,.377,.22),vec3(.584,.767,.212),root.a);
  base=mix(base,vec3(.94,.699,.325),.54*smoothstep(31.,56.,tile.x)*(1.-smoothstep(-6.,39.,tile.y)));
  base=mix(base,vec3(.795,.863,.37),.42*r);
  float vis=shadowAt(vec3(tile.x,y+.27,tile.y))*(.64+.36*cloud(tile));
  vis*=travellerLight(vec3(tile.x,y+.12,tile.y));
  rgb=light(base*(.57+.64*t),vec3(.0,1.,.0),p,vis);
  rgb+=vec3(.174,.149,.046)*t*t*vis*(r+.57*ripple);
  rgb=mix(rgb,rgb*vec3(.69,.83,.87),.81*trail.z);
  rgb=haze(rgb*(1.-field.r*.63),p);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,`varying vec3 rgb;void main(){gl_FragColor=vec4(rgb,1.);}`);
shader('reflect',surfaceV,common+`
varying vec3 P,N;
varying vec2 cloth;
varying vec4 hue;
void main(){
  if(P.y<-.03)discard;
  vec3 c=light(hue.rgb,normalize(N+vec3(.0001)),P,.88);
  if(hue.a>3.5&&hue.a<5.5)c=hue.rgb;
  gl_FragColor=vec4(haze(c,P),1.);
}`,true);
shader('water',`varying vec3 P;
void main(){P=position;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,common+`
uniform sampler2D landMap,mirrorMap;
uniform mat4 mirrorVP;
uniform vec3 wakeDir;
varying vec3 P;
void main(){
  vec2 p=P.xz;
  vec4 ground=texture2D(landMap,(p+192.5)/385.);
  float depth=max(.0,32.-dot(ground.rg,vec2(128.,128./255.)));
  vec3 V=normalize(cameraPosition-P);
  float dist=length(cameraPosition-P);
  vec2 q=vec2(.86*p.x+.5*p.y,-.5*p.x+.86*p.y);
  vec2 ripple=texture2D(grain,q*vec2(.041,.164)+vec2(.012,-.048)*uTime).rg;
  vec2 wave=texture2D(grain,p*vec2(.069,.153)+vec2(-.015,.025)*uTime).gr;
  vec2 chop=(ripple+wave-1.)*.63;
  vec2 delta=p-heroPos.xz;
  float d=length(delta);
  float behind=dot(-delta,wakeDir.xz);
  float side=abs(dot(delta,vec2(wakeDir.z,-wakeDir.x)));
  float trail=smoothstep(-.1,.48,behind)*(1.-smoothstep(.24,3.1,behind))*wakeDir.y;
  float wash=abs(side-.24-.49*behind+.12*chop.y);
  float crest=1.-smoothstep(.025,.129,wash);
  float pulse=sin(12.*d-6.2*uTime+chop.x);
  float contact=(1.-smoothstep(.09,.61,abs(heroPos.y)))*(1.-smoothstep(.18,1.72,d));
  chop+=delta/max(.01,d)*(contact*pulse*.27+trail*.74*crest);
  vec3 N=normalize(vec3(chop.x*.22,1.,chop.y*.21));
  vec3 R=reflect(-V,N);
  float fresnel=pow(1.-clamp(dot(N,V),0.,1.),3.);
  vec4 projected=mirrorVP*vec4(P,1.);
  vec2 st=projected.xy/max(.001,projected.w)*.5+.5+chop*vec2(.037,.066);
  vec3 reflected=texture2D(mirrorMap,clamp(st,.001,.999)).rgb;
  float edge=smoothstep(.0,.062,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
  vec3 sky=mix(vec3(.54,.816,.944),vec3(.165,.53,.76),smoothstep(.0,.74,R.y));
  sky=mix(sky,vec3(.94,.552,.37),evening*.8);
  reflected=mix(sky,reflected,edge*(1.-smoothstep(.68,.78,reflected.r)*smoothstep(.81,.85,reflected.g)*smoothstep(.9,1.,reflected.b)));
  vec3 c=mix(vec3(.328,.84,.712),vec3(.026,.412,.51),smoothstep(.17,4.2,depth+.55*chop.x));
  c=mix(c,vec3(.014,.224,.374),smoothstep(4.1,19.,depth));
  float caustic=1.-smoothstep(.005,.078,abs(ripple.g-wave.r+.27*chop.x));
  c+=vec3(.18,.157,.101)*caustic*(1.-smoothstep(.22,2.8,depth));
  c*=.62+.38*shadowAt(P)*travellerLight(P);
  c=mix(c,reflected,(.29+.52*fresnel)*smoothstep(.03,1.,depth));
  c+=vec3(.073,.104,.102)*smoothstep(.495,.643,wave.g*.51+ripple.r*.49);
  float shine=max(0.,dot(R,sun));
  c+=vec3(1.,.812,.531)*(.68*pow(shine,52.)+.89*pow(shine,470.));
  float foam=depth+.105*sin(2.*uTime+p.x*.61+wave.r*2.)-.11*chop.y;
  float aa=min(.16,fwidth(foam));
  float rim=1.-smoothstep(.012,.132+aa,foam);
  float lace=(1.-smoothstep(.015,.071+aa,abs(foam-.28)))*smoothstep(.44,.63,wave.r);
  float spray=1.-smoothstep(1.,5.1,length((p-vec2(-10.,-55.))*vec2(.72,1.))+2.*chop.x);
  c=mix(c,vec3(.89,1.,.959),clamp(.8*rim+.65*lace+spray+.79*crest*trail+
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
void main(){
  vec3 p=position;
  float a=frond.z+.073*sin(p.z*1.25+p.x+.76*uTime);
  vec2 s=frond.xy;
  vec2 corner=mat2(cos(a),sin(a),-sin(a),cos(a))*s;
  vec4 eye=viewMatrix*vec4(p,1.);
  float gust=sin(p.z*.48+uTime*1.6+p.y*.54);
  vec3 toHero=heroPos+vec3(0.,1.2,0.)-cameraPosition;
  float along=clamp(dot(p-cameraPosition,toHero)/max(.001,dot(toHero,toHero)),0.,1.);
  corner*=smoothstep(.85,1.78,distance(p,cameraPosition+along*toHero));
  eye.xy+=corner+vec2(.134*gust,.062*sin(uTime*2.1+p.x*.84));
  atlas=vec2(.25+.5*frond.w+.246*sign(s.x),.5+.493*sign(s.y));
  float shadow=shadowAt(p+sun*.41);
  float back=pow(max(0.,dot(sun,normalize(p-cameraPosition))),3.);
  float value=(.71+.31*shadow)*(.8+.23*cloud(p.xz))+.35*back;
  value*=1.+.08*sign(s.y);
  ink=haze(dye*value*mix(vec3(1.19,1.121,.961),vec3(1.22,.761,.54),evening),p);
  gl_Position=projectionMatrix*eye;
}`,`uniform sampler2D foliage;
varying vec3 ink;
varying vec2 atlas;
void main(){
  vec4 leaf=texture2D(foliage,atlas);
  if(leaf.a<.41)discard;
  gl_FragColor=vec4(ink*(.753+.399*leaf.r),1.);
}`);
shader('silhouette',`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
`void main(){float d=gl_FragCoord.z;gl_FragColor=vec4(floor(d*255.)/255.,fract(d*255.),0.,1.);}`,true);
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
  p.xz+=move*.65+scare*normalize(v+.001)*1.21;
  p.y+=.144*sin(t*2.57)+.124*cos(t*1.7)+scare*(.91+.31*sin(seed+t));
  float stored=(abs(paint.w)-1.)*4.;
  float u=floor(stored+.5);
  float z=(stored-u)*20.;
  float flap=.21+sin(t*25.+sin(t*6.))*.91;
  float a=atan(cos(1.34*t),sin(.86*t+seed));
  float across=cos(flap)*sign(paint.w)*u;
  p+=vec3(cos(a)*across+sin(a)*z,sin(flap)*u,-sin(a)*across+cos(a)*z)*.048;
  pigment=haze(paint.rgb*(.78+u*.218),p);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,`varying vec3 pigment;
void main(){gl_FragColor=vec4(pigment,1.);}`);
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
  float layer=zone.r;
  vec2 uv=vec2(dot(P.xz,vec2(.75,-.55)),P.y)*.0068;
  float dust=texture2D(grain,uv).r;
  float rock=texture2D(grain,uv*vec2(3.,1.)+dust*.028).g;
  float sunlit=smoothstep(-.11,.34,dot(n,normalize(vec3(-.82,.43,-.34)))+.49*(dust-.5));
  vec3 crag=mix(vec3(.237,.335,.484),vec3(.558,.631,.683),sunlit);
  float height=P.y+22.*n.y+23.*dust+14.*rock;
  float snow=smoothstep(92.,97.,height)*smoothstep(.48,.97,layer);
  crag=mix(crag,mix(vec3(.647,.789,.921),vec3(1.,.996,.93),sunlit),snow);
  crag*=.873+.19*zone.g+.064*rock;
  crag=mix(crag,crag*vec3(1.17,.747,.797)+vec3(.08,.015,.019),evening);
  float mist=exp(-max(0.,P.y)*.035);
  float breeze=texture2D(grain,P.xz*.002+vec2(uTime*.0013,P.y*.019)).r;
  float fog=clamp(.26+.369*layer+mist*(.41+.32*breeze)-.17*snow,.0,.96);
  vec3 air=mix(vec3(.574,.782,.894),vec3(.953,.643,.494),evening);
  air+=vec3(.346,.23,.133)*pow(max(0.,dot(ray,normalize(vec3(-.55,.25,-.82)))),8.);
  gl_FragColor=vec4(mix(crag,air,fog),1.);
}`);
shader('animalShade',`varying vec2 local;
void main(){local=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x,0.,position.y,1.);}`,
`varying vec2 local;
void main(){gl_FragColor=vec4(.081,.074,.136,.51*exp(-6.*local.x*local.x-2.86*local.y*local.y));}`);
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
