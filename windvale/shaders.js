// GLSL is the single source for native WebGPU and the explicit WebGL2 option.
// Colours in this game are authored in display space, like a gouache palette.
const programs={};
function shader(name,v,f,rt=false){ programs[name]={v,f,d:{},i:false,rt}; }
const common=`
uniform float uTime,evening;
uniform vec3 heroPos;
uniform sampler2D grain,shadowTex;
uniform mat4 sunMatrix;
const vec3 sun=vec3(-.616,.675,-.403);
vec3 haze(vec3 color, vec3 p){
  vec3 d=p-cameraPosition;
  float r=length(d);
  float k=1.-exp(-max(0.,r-6.)*(.0043+.0029*exp(-max(0.,p.y)*.07)));
  vec3 air=mix(vec3(.66,.842,.92),vec3(.33,.625,.84),smoothstep(.02,.45,d.y/max(r,.1)));
  air+=vec3(.23,.143,.041)*pow(max(0.,dot(d/max(r,.1),sun)),4.);
  air=mix(air,vec3(.98,.59,.46),evening*.75);
  return mix(color,air,min(.93,k));
}
float shadowAt(vec3 p){
  vec3 q=(sunMatrix*vec4(p,1.)).xyz*.5+.5;
  if(max(abs(q.x-.5),abs(q.y-.5))>.499)return 1.;
  vec4 v=textureLod(shadowTex,q.xy,0.);
  float z=dot(v.rg,vec2(1.,1./255.));
  return 1.-smoothstep(.0003,.0018,q.z-z);
}
float cloud(vec2 p){
  return smoothstep(.24,.65,textureLod(grain,p*.0037+vec2(.004*uTime,.0),1.).r);
}
vec3 light(vec3 pigment, vec3 n,vec3 p,float visibility){
  float lam=dot(n,sun);
  float side=smoothstep(.03,.155,lam)*visibility;
  vec3 shade=mix(vec3(.379,.47,.62),vec3(.67,.77,.94),.5+.5*n.y);
  vec3 bright=vec3(1.16,1.09,.88)*(.83+.22*max(0.,lam));
  vec3 lit=pigment*mix(shade,bright,side);
  return lit*mix(vec3(1.),vec3(1.06,.69,.64),evening)+vec3(.02,.032,.061)*(1.-side);
}
`;
shader('cast',`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
`void main(){float d=gl_FragCoord.z;gl_FragColor=vec4(floor(d*255.)/255.,fract(d*255.),0.,1.);}`,true);
shader('sky',`varying vec3 ray;
void main(){ray=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}`,common+`
varying vec3 ray;
void main(){
  vec3 d=normalize(ray);
  float elev=clamp(d.y,0.,1.);
  vec3 sky=mix(vec3(.83,.933,.938),vec3(.162,.607,.852),smoothstep(-.12,.32,elev));
  sky=mix(sky,vec3(.056,.295,.655),smoothstep(.22,.82,elev));
  vec3 dusk=mix(vec3(1.,.714,.414),vec3(.365,.324,.60),smoothstep(-.04,.45,elev));
  sky=mix(sky,dusk,evening);
  float glow=max(dot(d,normalize(vec3(-.52,.37,-.8))),0.);
  sky+=vec3(.34,.254,.15)*pow(glow,10.)+vec3(.17)*pow(glow,200.);
  vec2 p=d.xz/(max(d.y,.01)+.065)*.162;
  p.x+=uTime*.0026;
  float w=texture2D(grain,p*.66).r*.67+texture2D(grain,p*1.36).r*.33;
  float level=w+texture2D(grain,p*3.9).r*.084-elev*.19;
  float c=smoothstep(.541,.561,level)*smoothstep(-.014,.075,d.y);
  vec3 white=mix(vec3(.78,.867,.952),vec3(1.,.996,.931),smoothstep(.577,.617,level));
  white=mix(white,vec3(1.,.765,.577),evening*.77);
  sky=mix(sky,white,c*.92);
  sky+=vec3(1.,.94,.79)*smoothstep(.9989,.9992,glow);
  gl_FragColor=vec4(sky,1.);
}`);
const surfaceV=`
uniform float uTime;
attribute vec4 paint;
varying vec3 P,N;
varying vec4 hue;
void main(){
  vec3 p=position;
  if(paint.w>1.5&&paint.w<2.5){
    p.x+=.12*sin(p.z*.48+uTime*1.6+p.y*.54);
    p.y+=.062*sin(uTime*2.1+p.x*.84);
  }
  hue=paint;
  P=(modelMatrix*vec4(p,1.)).xyz;
  N=mat3(modelMatrix)*normal;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
shader('solid',surfaceV,common+`
varying vec3 P,N;
varying vec4 hue;
void main(){
  vec3 n=normalize(N+vec3(.00001)),v=normalize(cameraPosition-P);
  if(dot(v,n)<0.)n=-n;
  float kind=hue.w;
  vec3 base=hue.rgb;
  vec2 uv=P.xz+P.y*vec2(.46,.28);
  vec4 marks=texture2D(grain,uv*.082);
  float fine=texture2D(grain,uv*.452).g;
  float shade=shadowAt(P+n*.2+sun*.13);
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
    float seam=fract(P.y*.31+.54*rock);
    vec3 cliff=mix(vec3(.31,.274,.284),vec3(.54,.487,.397),.25+.69*rock)*(.95+.14*step(.67,seam));
    base=mix(base,cliff,1.-smoothstep(.507,.69,n.y+.28*(lush-.52)));
    base=mix(vec3(.83,.727,.476)*(.8+.25*fine),base,smoothstep(.12,.81,P.y+.38*(lush-.5)));
    base*=.78+.22*smoothstep(.0,.26,distance(P.xz,heroPos.xz));
  }else if(kind<2.5){
    float leaf=texture2D(grain,uv*.268).r;
    base*=.79+.16*marks.g+.207*smoothstep(.49,.52,leaf);
    n=normalize(n+vec3(.5-leaf,.45,.5-marks.g)*.67);
    shade=.39+.61*shade;
  }
  vec3 result=light(base,n,P,shade);
  if(kind>2.5&&kind<3.5){
    float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
    result+=vec3(.17,.26,.25)*rim;
  }
  if(kind>3.5)result=base*(1.+.09*sin(3.5*uTime+P.y));
  if(kind>4.5){
    vec2 flow=vec2(P.x*.24,(P.z-P.y)*.026-uTime*.26);
    float rush=texture2D(grain,flow).g*.54+.46*texture2D(grain,flow*.5).r;
    result=mix(vec3(.19,.677,.771),vec3(.87,1.,1.),smoothstep(.3,.74,rush));
    result+=vec3(.17)*smoothstep(.57,.63,rush);
    result=mix(result,vec3(1.,.81,.61)*result,evening);
  }
  gl_FragColor=vec4(haze(result,P),1.);
}`);
shader('grass',common+`
attribute vec4 sprig;
uniform sampler2D landMap;
varying vec3 rgb;
void main(){
  vec2 tile=floor((heroPos.xz-sprig.xy)/38.+.5)*38.+sprig.xy;
  vec4 root=textureLod(landMap,(tile+vec2(192.5))/385.,0.);
  float y=dot(root.rg,vec2(128.,128./255.))-32.;
  float r=sprig.z,t=position.y;
  float farK=smoothstep(10.5,18.9,length(heroPos.xz-tile));
  float h=(.12+.48*r)*root.b*(1.-farK);
  if(root.b<.12||y<.32||farK>=.999){gl_Position=vec4(3.,3.,3.,1.);rgb=vec3(0.);return;}
  vec3 p=vec3(tile.x,y-.044,tile.y);
  vec3 v=normalize(cameraPosition-p);
  float gust=sin(tile.x*.52+tile.y*.32-uTime*2.7)+.43*sin(tile.x*1.2-uTime*4.);
  vec2 wind=vec2(.21+.22*gust,.07*gust)+vec2(cos(31.*r),sin(r*31.))*.38;
  vec2 away=tile-heroPos.xz;
  wind+=away*(1.-smoothstep(.07,.9,length(away)))*2.2;
  p.xz+=wind*t*t*h;
  p.xz+=normalize(vec2(v.z,-v.x)+.00001)*position.x*(.016+.026*r);
  p.y+=t*h*(1.-dot(wind,wind)*.24);
  vec3 base=mix(vec3(.132,.408,.209),vec3(.691,.821,.274),root.a);
  base=mix(base,vec3(.795,.863,.37),.42*r);
  float vis=shadowAt(vec3(tile.x,y+.27,tile.y))*(.64+.36*cloud(tile));
  rgb=light(base*(.57+.64*t),vec3(.0,1.,.0),p,vis);
  rgb+=vec3(.12,.096,.024)*t*t*vis*r;
  rgb=haze(rgb,p);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,`varying vec3 rgb;void main(){gl_FragColor=vec4(rgb,1.);}`);
shader('water',`varying vec3 P;
void main(){P=position;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,common+`
uniform sampler2D landMap;
varying vec3 P;
void main(){
  vec2 p=P.xz;
  vec2 uv=(p+192.5)/385.;
  vec4 ground=texture2D(landMap,uv);
  float depth=32.-dot(ground.rg,vec2(128.,128./255.));
  float dist=length(cameraPosition-P);
  float glint=texture2D(grain,p*vec2(.038,.256)+vec2(.012,-.033)*uTime).r;
  float swell=texture2D(grain,p*.048+vec2(-.014,.007)*uTime).g;
  vec3 shallow=vec3(.224,.863,.749);
  vec3 c=mix(shallow,vec3(.027,.485,.685),smoothstep(.1,6.,depth+swell*.74));
  c=mix(c,vec3(.135,.46,.678),smoothstep(7.,28.,depth));
  float gloss=smoothstep(.505,.68,glint*.59+swell*.41);
  c+=vec3(.13,.133,.104)*gloss;
  c*=.75+.25*shadowAt(P);
  float shore=1.-smoothstep(.06,.24,depth-.08*sin(2.3*uTime+p.x*.61)-.12*glint);
  float shine=smoothstep(.699,.74,glint)*smoothstep(.39,.59,swell);
  float rings=abs(length(p-heroPos.xz)-mod(uTime*1.51,2.));
  float wake=(1.-smoothstep(.02,.091,rings))*(1.-smoothstep(.1,1.,abs(heroPos.y)))*.72;
  float spray=1.-smoothstep(1.,4.7,length((p-vec2(-10.,-55.))*vec2(.72,1.))+2.*swell);
  c=mix(c,vec3(.91,1.,.978),clamp(shore*.94+shine*.77+wake+spray,0.,1.));
  c=mix(c,c*vec3(.99,.67,.71)+vec3(.19,.062,.011)*gloss,evening);
  gl_FragColor=vec4(haze(c,P),1.);
}`);
shader('shade',`varying vec2 local;uniform vec2 slope;
void main(){local=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(local.x,dot(slope,local)+.04,local.y,1.);}`,
`varying vec2 local;uniform vec3 left,right;
float boot(vec3 p){vec2 d=(local-p.xy)*vec2(7.,4.);return exp(-dot(d,d))*p.z;}
void main(){gl_FragColor=vec4(.083,.108,.175,.49*exp(-dot(local,local)*6.)+.35*max(boot(left),boot(right)));}`);
