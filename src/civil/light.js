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
   float lod=clamp(log2(max(1.0,dist*normal.z)),0.0,4.6);
   leaf=fieldAt(normal.xy,lod).a;
   if(leaf<.345){discard;}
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
 float gloss=1.0-.39*smoothstep(.54,.78,clouds.b+rain*.04);
 float sun=gloss*light;
 vec3 ambient=mix(vec3(.29,.315,.38),vec3(.49,.538,.615),clamp(.45+N.y*.54,0.0,1.0));
 vec3 key=vec3(1.04,.872,.583)*sun;
 vec3 base=paint;
 float faceSun=max(.0,dot(N,L));
 float breeze=dot(-V,L);
 vec3 lightColor=base*(ambient+key*faceSun);
 if(k==18.0||k==28.0||k==29.0){
   // Select the face's strongest axis. A separate continuous low band
   // keeps the geology coherent where the projection changes.
   vec2 plane=world;
   if(abs(N.y)<max(abs(N.x),abs(N.z))){
     plane=vec2(world.x,alt);
     if(abs(N.x)>abs(N.z)){plane=vec2(world.y,alt);}
   }
   vec4 low=grainAt((world+vec2(.11,.36)*alt)*.0068,mip*.29);
   vec4 dust=grainAt(plane*.105,mip*.83);
   vec4 ink=grainAt(plane*.031+low.rg*.16,mip*.46);
   float noise=dust.g*.3+ink.r*.4+low.b*.3;
   float steep=1.0-abs(N.y);
   float bare=smoothstep(.045,.42,steep+.7*(noise-.49));
   if(k==18.0){bare=max(.72,bare);}
   float seam=abs(fract((alt+3.6*low.g+ink.b*.76+.094*world.x)*.39)-.5);
   float plate=smoothstep(.01,.18,seam+ink.g*.08);
   float cliff=pow(max(.04,noise*1.34+.28*ink.g+.24*dust.b),1.77);
   vec3 stone=mix(vec3(.184,.198,.227),vec3(.62,.577,.482),smoothstep(.28,.71,low.r+ink.g*.25-.09));
   stone*=cliff*mix(.81,1.04,plate);
   float snow=smoothstep(141.0,192.0,alt+48.0*(low.b-.5)+38.0*(ink.r-.5)-steep*63.0);
   if(world.y>1200.0){
      snow=max(snow,smoothstep(120.0,185.0,alt+28.0*ink.b));
   }
   vec3 moss=mix(vec3(.048,.168,.118),vec3(.55,.592,.226),smoothstep(.32,.71,ink.b*.56+low.r*.44));
   moss*=.53+.82*dust.g+.25*low.g;
   if(world.x< -850.0){moss*=vec3(1.43,.75,.54);}
   base=mix(moss,stone,bare);
   base=mix(base,vec3(.79,.858,.93)*(.76+.44*dust.r),snow);
   if(k==29.0){
    vec2 joints=abs(fract(world*vec2(1.13,1.53)+vec2(.018)*dust.r)-.5);
    base=vec3(.57,.47,.359)*(.6+.41*ink.g+.48*dust.r)*(.64+.36*smoothstep(.0,.048,.5-max(joints.x,joints.y)));
   }
   float micro=clamp(.08+.93*faceSun+(ink.r-dust.b)*(.17+.77*bare),0.0,1.0);
   float contact=1.0-.67*(1.0-smoothstep(.19,1.08,length(p-u.actor.xyz)));
   float slab=1.0-smoothstep(5.0,10.0,length(world-vec2(-66.0,-120.0)));
   if(dist<52.0){
   vec4 quartz=grainAt(plane*vec2(.39,.52),mip+.24);
   vec4 chip=grainAt(plane*vec2(1.1,1.7),mip+1.0);
   float vein=abs(fract(ink.b*1.47+low.b*.77+quartz.r*.22+plane.y*.39)-.5);
   float crack=smoothstep(.008,.052,vein);
   float mineral=(.48+quartz.r*.86+.78*(chip.g-.5))*mix(.53,1.0,crack);
   base=mix(base,vec3(.42,.379,.353)*cliff,slab);
   base*=mix(1.0,mineral,1.0-smoothstep(11.0,52.0,dist));
   }
   lightColor=base*(ambient*(.67+.33*occlusion)+key*micro+vec3(.29,.22,.16)*slab)*contact;
   lightColor+=vec3(.13,.15,.14)*pow(max(.0,dot(N,normalize(L+V))),24.0)*sun*bare;
 }
 if(k==19.0){
   float a=leaf;
   float tip=fract(normal.y*2.0);
   float open=.39+.58*tip;
   lightColor=base*open*(vec3(.33,.41,.51)+key*(.36+.67*a))*(.66+.55*a);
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
     grit*=mix(.61,1.0,panel)*(.65+.67*streak);
   }
   if(k==9.0){
     float fibre=grainAt(side*vec2(.042,.64),mip).r;
     grit*=.62+.72*fibre;
   }
   if(k==30.0){
     float archTile=abs(fract(world.x*2.2)-.5);
     float course=fract(world.y*1.94);
     grit*=.59+.41*smoothstep(.0,.18,course)+.54*smoothstep(.38,.49,archTile);
   }
   if(k==31.0){
     vec2 frame=fract(side*vec2(1.52,1.0));
     grit*=.29+.86*smoothstep(.02,.12,min(frame.x,frame.y));
     lightColor=base*(.7+.38*stain.r);
   }
   float spec=pow(max(.0,dot(normalize(V+L),N)),26.0);
   lightColor=lightColor*grit+vec3(.42,.39,.31)*sun*spec;
 }
 ${tailoring}
 if(k==17.0){lightColor=base*1.35;}
 if(k==8.0){
    float sunlit=grainAt(world*vec2(.14,.36),mip*.85).g;
    float tilt=sin(world.x*4.7+world.y*.53+sin(world.y*.12)*1.3+t*.21);
    lightColor=paint*(.51+.78*sunlit+.087*tilt)*(ambient+key*.72);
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
 float air=1.0-exp(-dist*(.00083+.00012*rain)*smoothstep(6.0,462.0,dist));
 vec3 haze=mix(vec3(.371,.55,.677),vec3(.837,.845,.802),pow(max(.0,breeze),4.0));
 haze=mix(haze,vec3(.752,.831,.876),smoothstep(975.0,2345.0,dist));
 color=mix(max(vec3(.0),lightColor*1.09-vec3(.027,.022,.015)),haze,air);
 }
 ${skydome}
 if(k==11.0){
   vec3 dirSky=-V;
   vec2 bearing=dirSky.xz/max(.17,dirSky.y+.13);
   vec4 mass=grainAt(bearing*.062+vec2(.11,t*.00048),.0);
   float bank=(1.0-smoothstep(.06,.51,dirSky.x+.42*(mass.b-.5)))*smoothstep(-.01,.23,dirSky.y);
   color=mix(color,mix(vec3(.08,.137,.217),vec3(.45,.519,.63),mass.b),bank*(.47+.48*rain));
 }
`
