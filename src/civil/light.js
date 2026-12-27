import { skydome, tailoring } from '../view/coastal-light.js'
// Surface units stay in local metres even on the far side of the basin.
// lamp = dam axis, current crown elevation, flow and excavation fraction.
export const valleyLight = `
 vec3 V=normalize(u.eye.xyz-p);
 vec3 L=u.light.xyz;
 float t=u.eye.w;
 vec3 color=paint;
 float dist=length(u.eye.xyz-p);
 float rain=u.light.w;
 if(k!=11.0){
 float leaf=1.0;
 if(k==19.0){
   float lod=clamp(log2(max(1.0,dist*normal.z*.56)),0.0,4.6);
   leaf=fieldAt(normal.xy,lod).a;
   if(dist<1.93){leaf*=smoothstep(.54,1.93,dist);}
   if(leaf<.304){discard;}
 }
 float shadow=1.0;
 @shadow
 vec2 world=vec2(p.x,-p.z);
 float alt=p.y-u.actor.w;
 vec3 N=normalize(normal);
 float edge=pow(1.0-clamp(abs(dot(V,N)),0.0,1.0),3.0);
 float mip=clamp(log2(max(1.0,dist*.066)),0.0,7.0);
 vec2 mapUV=world/768.0+vec2(.5);
 float inside=1.0-smoothstep(358.0,382.0,max(abs(world.x),abs(world.y)));
 vec4 terrain=fieldAt(mapUV,0.0);
 float soil=mix(terrain.r,terrain.g,u.lamp.w)*85.0-20.0;
 float groundMask=inside*(1.0-smoothstep(1.2,9.0,alt-soil));
 float occlusion=mix(1.0,terrain.b,groundMask);
 float light=min(shadow,occlusion);
 vec4 clouds=grainAt(world*.00053+vec2(t*.00073,.0),1.0);
 float gloss=1.0-.53*smoothstep(.458,.707,clouds.b+rain*.044);
 float sun=gloss*light;
 vec3 ambient=mix(vec3(.299,.323,.384),vec3(.511,.585,.708),clamp(.45+N.y*.54,0.0,1.0));
 vec3 key=vec3(1.15,.932,.638)*sun;
 vec3 base=paint;
 float faceSun=max(.0,dot(N,L));
 float breeze=dot(-V,L);
 vec3 lightColor=base*(ambient+key*faceSun);
 if(k==18.0||k==28.0||k==29.0){
   // Blend bedding planes across folds. Rock normal texture is in slope space.
   vec4 low=grainAt((world+vec2(.11,.36)*alt)*.0056,mip*.29);
   vec2 bed=world+vec2(.11,.21)*alt;
   vec4 ink=grainAt(bed*.019,mip*.46);
   float steep=1.0-abs(N.y);
   float bare=smoothstep(.032,.33,steep+.54*(ink.g-.48)+.27*(low.r-.48)+.24*smoothstep(57.0,130.0,alt));
   if(k==18.0){bare=max(.86,bare);}
   float platform=1.0-smoothstep(4.5,8.3,length(world-vec2(-66.0,-120.0)));
   bare=max(bare,platform);
   vec3 w=N*N;
   w=w*w;
   w=w/(w.x+w.y+w.z);
   float fault=alt+.19*world.x+.13*world.y+low.g*6.0;
   float level=clamp(log2(max(1.0,dist*.014)),.0,6.0);
   vec2 drift=ink.rg*.039+low.bg*.068;
   vec4 relief=rockAt(bed*.021+drift,level);
   if(w.y<.997){
     vec4 yz=rockAt(vec2(world.y+.14*alt,fault)*vec2(.036,.012)+drift,level);
     vec4 xy=rockAt(vec2(world.x-.22*alt,fault)*vec2(.036,.012)+drift,level);
     relief=yz*w.x+relief*w.y+xy*w.z;
   }
   vec2 plane=vec2(world.x+world.y*.81,fault);
   if(abs(N.y)>.72){plane=world;}
   vec4 dust=grainAt(plane*vec2(.13,.052),mip*.77);
   vec2 slope=relief.rg-vec2(.5);
   float cavity=relief.b;
   if(dist<82.0){
     vec4 closeRock=rockAt(plane*.22+drift,clamp(log2(max(1.0,dist*.16)),0.0,6.0));
     float nearRock=1.0-smoothstep(22.0,82.0,dist);
     slope=mix(slope,closeRock.rg-vec2(.5),.79*nearRock);
     cavity*=mix(1.0,closeRock.b*1.27,nearRock);
   }
   vec3 bump=vec3(slope.x*(w.z+w.y),slope.y*(w.x+w.z),-slope.x*w.x-slope.y*w.y);
   vec3 rockN=normalize(N+bump*(.14+1.17*bare));
   float direct=max(.0,dot(rockN,L));
   float cliff=.69+.41*ink.g+.28*dust.r;
   vec3 stone=mix(vec3(.209,.239,.284),vec3(.523,.459,.389),smoothstep(.19,.8,low.r+.36*ink.b-.21));
   stone*=cliff*(.12+1.18*cavity);
   float snow=smoothstep(132.0,178.0,alt+53.0*(low.b-.5)+42.0*(ink.r-.5)-steep*128.0+24.0*(cavity-.7));
   if(world.y>1200.0){snow=max(snow,smoothstep(142.0,222.0,alt-174.0*steep+28.0*ink.b));}
   vec3 moss=mix(vec3(.082,.176,.135),vec3(.52,.56,.223),smoothstep(.24,.75,ink.b*.54+low.r*.46));
   moss*=.37+.66*dust.g+.27*low.g+.4*relief.b;
   if(world.x< -850.0){moss*=vec3(1.43,.75,.54);}
   base=mix(moss,stone,bare);
   if(dist<27.0 && bare>.01){
     vec4 chips=rockAt(plane*.794+drift,clamp(log2(max(1.0,dist*.51)),0.0,6.0));
     float flakes=clamp(chips.b*1.13+(chips.r-.5)*.69+(chips.g-.5)*.53,.29,1.65);
     base*=mix(1.0,flakes,(1.0-smoothstep(13.0,27.0,dist))*bare);
   }
   base*=1.0+.33*platform;
   if(world.y>1200.0){snow*=smoothstep(.18,.56,cavity+.3*ink.g-.48*steep);}
   base=mix(base,vec3(.82,.88,.96)*(.32+.88*cavity),snow);
   if(k==29.0){
    vec2 joint=world*vec2(1.13,1.53);
    joint+=vec2(fract(floor(joint.y)*.5),.0);
    vec2 joints=abs(fract(joint+vec2(.023)*dust.r)-.5);
    base=mix(vec3(.324,.312,.295),vec3(.68,.567,.422),ink.b)*(.32+.68*cavity+.53*dust.g)*(.46+.54*smoothstep(.0,.058,.5-max(joints.x,joints.y)));
   }
   float contact=1.0-.73*(1.0-smoothstep(.12,1.04,length(p-u.actor.xyz)));
   float bowlAO=1.0;
   if(k==28.0||k==29.0){bowlAO=.12+.97*paint.r;}
   float indirect=.58+.42*occlusion;
   lightColor=base*(ambient*indirect+key*direct)*contact*bowlAO;
   lightColor+=vec3(.23,.225,.208)*pow(max(.0,dot(rockN,normalize(L+V))),23.0)*sun*bare*cavity;
 }
 if(k==19.0){
   float a=leaf;
   float tip=fract(normal.y*2.0);
   float open=.31+.8*tip;
   vec2 uvLeaf=fract(normal.xy*2.0);
   float rimLeaf=abs(uvLeaf.x-.5);
   float glade=grainAt(world*.114+vec2(.014,.051)*alt,mip*.91).r;
   float twig=smoothstep(.325,.43,a);
   float bounce=clamp(.29+glade*.48+.38*uvLeaf.x+.47*tip,0.0,1.0);
   if(normal.y<.5){
     base=mix(vec3(.235,.168,.099),base,mix(twig,1.0,smoothstep(.26,.34,tip)));
     a=mix(.55,a,smoothstep(.31,.66,leaf));
     open*=.61+.51*glade+.24*rimLeaf;
   }
   lightColor=base*open*(vec3(.33,.41,.51)+key*(.13+.94*a)*bounce)*(.55+.68*a);
   lightColor+=vec3(.31,.19,.034)*sun*pow(max(.0,breeze),3.0)*tip;
 }
 if(k==5.0||k==10.0){
   lightColor=base*(ambient+key*(.32+.58*faceSun))*(.6+.9*grainAt(world*.071,mip*.8).r);
 }
 if(k==9.0||k==26.0||k==30.0||k==31.0||k==0.0){
   vec2 side=vec2(world.x+world.y*.87,alt);
   if(abs(N.y)>.66){side=world;}
   vec4 stain=grainAt(side*.039,mip*.64);
   vec4 fleck=grainAt(side*.242,mip+.22);
   float grit=.52+.59*stain.g+.42*fleck.r;
   if(k==26.0){
     vec2 seams=abs(fract(side*vec2(.37,.46))-.5);
     float panel=smoothstep(.004,.037,.5-max(seams.x,seams.y));
     float streak=grainAt(side*vec2(.108,.007),mip*.67).b;
     grit*=mix(.56,1.0,panel)*(.55+.79*streak);
     if(u.lamp.y>0.0 && abs(world.x)<118.0 && abs(world.y-u.lamp.x)<24.0){
       float vertical=clamp((alt-.6)/u.lamp.y,0.0,1.0);
       float seep=grainAt(side*vec2(.045,.002),mip*.49).r;
       float age=smoothstep(.28,.79,seep+.36*(1.0-vertical)-.065);
       grit*=.71+.36*smoothstep(.02,.57,vertical);
       lightColor=mix(lightColor,vec3(.128,.139,.149),age*.44);
       lightColor*=.69+.31*smoothstep(.028,.17,1.0-vertical);
     }
   }
   if(k==9.0){
     float fibre=grainAt(side*vec2(.042,.64),mip).r;
     vec2 plank=fract(side*vec2(.23,3.25));
     float reveal=.58+.42*smoothstep(.02,.115,min(plank.y,plank.x));
     grit*=(.55+.86*fibre)*mix(reveal,1.0,smoothstep(38.0,117.0,dist));
   }
   if(k==30.0){
     float archTile=abs(fract(world.x*1.73+floor(world.y*2.33)*.5)-.5);
     float course=fract(world.y*2.33);
     float scale=.61+.45*smoothstep(.0,.19,course)+.46*smoothstep(.39,.49,archTile);
     grit*=mix(scale,.96,smoothstep(44.0,121.0,dist))*(.65+.76*stain.r);
     lightColor+=vec3(.167,.225,.279)*(.19+edge*.77)+vec3(.36,.281,.21)*sun*smoothstep(.43,.492,abs(fract(world.x*.56)-.5));
   }
   if(k==31.0){
     vec2 frame=fract(side*vec2(1.52,1.0));
     grit*=.29+.86*smoothstep(.02,.12,min(frame.x,frame.y));
     lightColor=base*(.57+.62*stain.r+.22*frame.y);
     lightColor+=vec3(.074,.115,.135)*(.41+edge);
     lightColor*=.91-.16*smoothstep(31.0,132.0,dist);
   }
   float spec=pow(max(.0,dot(normalize(V+L),N)),26.0);
   lightColor=lightColor*grit+vec3(.42,.39,.31)*sun*spec;
 }
 ${tailoring}
 if(k==17.0){lightColor=base*1.26;
 if(u.lamp.y>27.0 && abs(world.y-u.lamp.x-13.0)<7.0 && alt>u.lamp.y+1.0){
   float band=length(vec2(world.x,alt-u.lamp.y));
   float core=1.0-smoothstep(.0,2.4,abs(band-34.0));
   lightColor=base*(.71+.56*core)+vec3(.22,.19,.067)*core;
 }}
 if(k==8.0){
    float sunlit=grainAt(world*vec2(.14,.36),mip*.85).g;
    float tilt=sin(world.x*4.7+world.y*.53+sin(world.y*.12)*1.3+t*.21);
    float harvest=grainAt(world*.024+vec2(.13),mip*.49).r;
    float furrow=.5+.5*tilt;
    lightColor=paint*(.19+.61*sunlit+.41*harvest+.21*furrow)*(ambient+key*.71);
    lightColor+=vec3(.27,.21,.081)*smoothstep(.58,.83,sunlit)*sun;
 }
 if(k==21.0){
    vec4 spray=grainAt(world*.131+vec2(alt*.04,t*.49),mip*.5);
    lightColor=mix(vec3(.37,.565,.608),vec3(1.08,1.1,1.05),smoothstep(.17,.68,spray.r))*(.88+.25*N.x);
 }
 if(k==1.0){
   vec4 roll=grainAt(world*.008+vec2(.0,t*.008),mip*.37);
   vec4 rip=grainAt(world*vec2(.019,.076)+roll.rg*.103+vec2(t*.004,t*.064),mip*.69);
   vec4 grain=grainAt(world*vec2(.144,.292)+vec2(.0,t*.136)+rip.rg*.023,mip+.32);
   vec3 wn=normalize(vec3((rip.r+grain.r-1.0)*.32,1.0,(roll.g+rip.g+grain.g-1.5)*.31));
   float view=clamp(dot(wn,V),0.0,1.0);
   float depth=mix(11.0,max(.0,alt-soil),inside);
   float foam=(1.0-smoothstep(.05,1.61,depth+(grain.b-.5)*2.75+roll.r-.42))*smoothstep(.27,.66,rip.b);
   float spec=pow(max(.0,dot(normalize(V+L),wn)),139.0);
   vec3 river=mix(vec3(.215,.544,.417),vec3(.087,.328,.329),smoothstep(.4,9.0,depth+roll.b*3.8-1.6));
   river+=vec3(.04,.13,.12)*(rip.b+grain.g-.64);
   vec3 reflected=mix(vec3(.125,.242,.266),vec3(.69,.82,.891),smoothstep(.21,.68,roll.b+wn.z));
   float offset=u.lamp.x+17.0-world.y;
   float mirrorV=offset*(V.y+wn.z*.59)/max(.01,V.z);
   float mirrorU=world.x-offset*(V.x+wn.x*.56)/max(.01,V.z);
   if(u.lamp.y>0.0 && offset>0.0 && V.z>.0 && abs(mirrorU)<92.0 && mirrorV<u.lamp.y){
     reflected=vec3(.575,.546,.47)*(.68+.33*sin(mirrorU*.786));
   }
   float trail=length(vec2(abs(world.x)-12.0,(offset-43.0)*.64));
   float wake=(1.0-smoothstep(2.0,21.0,trail))*smoothstep(.1,2.0,u.lamp.z);
   foam=max(foam,wake*(.52+.89*rip.b));
   foam=max(foam,.42*smoothstep(.66,.81,rip.g+.19*grain.g));
   lightColor=mix(river,reflected,.16+.68*pow(1.0-view,2.8))*(.54+.46*sun);
   float glitter=smoothstep(.564,.752,rip.g*.65+grain.g*.35+.13*wn.z);
   lightColor+=vec3(.68,.72,.71)*glitter*glitter*(.31+.69*sun);
   lightColor=mix(lightColor,vec3(.89,.963,.93),clamp(foam*(.37+grain.r),0.0,1.0));
   lightColor+=vec3(1.0,.93,.75)*spec*sun;
 }
 if(u.lamp.z>.2){
   vec3 sprayPos=vec3(0.0,u.actor.w+4.0,-u.lamp.x+25.0);
   vec3 mistDelta=sprayPos-u.eye.xyz;
   float along=dot(-V,mistDelta);
   vec3 plume=(u.eye.xyz-V*clamp(along,0.0,dist)-sprayPos)*vec3(.020,.070,.043);
   if(dot(plume,plume)<1.0){
     float cloud=grainAt(plume.xy*.53+vec2(t*.018,-t*.13),.94).b;
     float alpha=clamp((1.0-dot(plume,plume))*(cloud+.045),0.0,.68);
     lightColor=mix(lightColor,vec3(.85,.91,.92),alpha*smoothstep(.2,2.1,u.lamp.z));
   }
 }
 float air=1.0-exp(-dist*(.00093+.00014*rain)*smoothstep(6.0,417.0,dist));
 vec3 haze=mix(vec3(.389,.549,.683),vec3(.837,.845,.802),pow(max(.0,breeze),4.0));
 haze=mix(haze,vec3(.752,.831,.876),smoothstep(975.0,2345.0,dist));
 vec3 raw=max(vec3(.0),lightColor*1.085-vec3(.025,.019,.012));
 vec3 highlight=max(vec3(.0),raw-vec3(.69));
 raw-=highlight*highlight/(highlight+vec3(.36));
 // Thin, low mist catches the break in the cloud bank from the east.
 float shaft=world.x+.27*world.y-alt*1.11;
 float beam=.44*smoothstep(.29,.65,clouds.b)+.56*clouds.g;
 float scatter=smoothstep(.42,.77,beam)*smoothstep(53.0,287.0,dist);
 float bandFog=.24*(1.0-smoothstep(2.0,81.0,alt))*smoothstep(151.0,480.0,dist);
 color=mix(raw,haze,air+(1.0-air)*bandFog);
 color=mix(color,vec3(1.0,.904,.718),scatter*.188);
 // Warm reflected light on the east bank, blue shade in the cut.
 float gap=smoothstep(-53.0,97.0,shaft+28.0*clouds.g)*smoothstep(22.0,166.0,dist);
 color=mix(color,vec3(.975,.832,.64),gap*.082*(1.0-air));
 color+=vec3(.041,.028,.009)*pow(max(.0,breeze),4.0);
 }
 ${skydome}
 if(k==11.0){
   vec3 raySky=-V;
   float elevation=raySky.y;
   vec2 cloudUV=raySky.xz*(.109/max(.095,elevation+.113))+vec2(.52-t*.00094,.36);
   vec4 billow=rockAt(cloudUV,0.0);
   float cotton=rockAt(cloudUV*2.72+vec2(t*.00029,.32),.25).a;
   float mass=.69*billow.a+.31*cotton;
   float front=1.0-smoothstep(.067,.552,raySky.x+.29*(mass-.5));
   float lining=rockAt(cloudUV+vec2(.018,.007),1.7).a;
   float silver=clamp(.56+1.31*(mass-lining)+.24*cotton,0.0,1.0);
   float shelf=mass+.32*front+.17*rain+.29*smoothstep(.038,.237,elevation);
   float mask=smoothstep(.766,.874,shelf)*smoothstep(-.031,.12,elevation);
   vec3 thunder=mix(vec3(.115,.162,.242),vec3(.432,.501,.574),silver*.84);
   vec3 cloudColor=mix(vec3(.523,.597,.723),vec3(1.0,.978,.942),silver);
   cloudColor=mix(cloudColor,thunder,smoothstep(.65,1.17,shelf)*front);
   cloudColor+=vec3(.29,.211,.163)*(1.0-smoothstep(.814,.963,shelf))*silver;
   color=mix(color,cloudColor,mask);
   float drizzle=grainAt(vec2(raySky.x*2.81+elevation*.59+t*.002,elevation*.19),.58).r;
   color=mix(color,vec3(.347,.426,.53),front*rain*.48*drizzle);
 }
`
