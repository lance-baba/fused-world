// Shader fragments shared by the WebGPU and WebGL2 paths. Material numbers
// below 8 also exist in the orbital view. 32+ encodes joint and surface.
export const poseVertex = `
 // Reuse the orbital buffers. Only their angular anchors are shared.
 // Local landmarks, grass, people and the moving tide are already in metres.
 float radius=max(100.0,u.actor.w);
 if(radius>100.0 && kind<11.0 && dot(point,point)<40000.0){
   if(kind==3.0 || kind==6.0 || dot(point,point)>17424.0){
     pos=point*(radius*0.01);
   }else{
     pos=point+normalize(point)*(radius-100.0);
   }
 }
 vec2 fabricUV=point.xy+point.z*vec2(0.72,-0.31);
 if(kind>=32.0){
   float slot=floor((kind-32.0)*0.125);
   surface=12.0+floor(kind)-32.0-slot*8.0;
   if(surface==15.0 && fract(kind)>0.0){
     fabricUV=vec2(fract(kind),point.y*0.09+point.z*0.044);
   }
   if(surface==12.0 && fract(kind)>0.0){
     float bend=1.0-clamp(dot(u.bones[int(slot)][1].xyz,u.bones[int(slot)+1][1].xyz),-1.0,1.0);
     pos+=n*((fract(kind)-0.5)*0.008*bend);
   }
   pos=(u.bones[int(slot)]*vec4(pos,1.0)).xyz;
   // Keep the lash line visible while the opening closes.
   if(surface==14.0 && fract(kind)>0.0){
     vec3 lid=u.bones[int(slot)][1].xyz;
     float openness=length(lid);
     pos+=lid*((fract(kind)-0.5)*0.0045*(1.0-openness)/max(0.02,openness));
   }
   shadeNormal=(u.bones[int(slot)]*vec4(n,0.0)).xyz;
 }
 if(kind==23.0){
   float sea=u.coastX.w;
   float height=sea;
   if(c.y>sea && c.x<=sea){height=c.x-2.0;}
   float depth=clamp((sea-c.x)*0.02,0.0,1.0);
   dye=vec3(0.19,0.86,0.8)-depth*vec3(0.14,0.59,0.26);
   pos=n*(radius+0.05+0.1*height);
   surface=1.0;
   if(c.z>sea){pos=n*(radius-20.0);}
 }
 if(kind==26.0 || kind==27.0){
   pos+=normalize(point)*(u.coastX.w*0.1);
   surface=26.0;
   if(kind==27.0){surface=17.0;}
 }
 if(kind==24.0 || kind==25.0){
   float lift=u.pole.w;
   if(kind==25.0){lift=u.coastZ.w;}
   pos+=normalize(point)*lift;
   surface=0.0;
 }
 if(kind==22.0){
   float reach=clamp((dot(pos,u.coastX.xyz)+2.22)*0.335,0.0,1.0);
   pos+=reach*(u.coastZ.xyz*0.38*sin(t*3.85-7.5*reach)+u.pole.xyz*0.118*sin(t*4.82-8.1*reach));
 }
 if(kind==11.0){pos=u.eye.xyz+point*${typeof CIVIL!=="undefined"&&CIVIL?"2500.0":"370.0"};}
 if((kind>5.0 && kind<6.0) || (kind>=10.0 && kind<11.0) || (kind>=19.0 && kind<20.0)){
   surface=floor(kind);
   float gust=sin(dot(pos,vec3(0.66,0.41,-0.69))+t*2.17)+0.46*sin(dot(pos,vec3(1.12,-1.89,1.94))+t*3.22);
   if(kind<6.0){
     vec3 away=pos-u.actor.xyz;
     float bend=max(0.0,1.0-dot(away,away)*1.96)*fract(kind);
     pos+=(away-u.pole.xyz*0.37)*bend;
   }
   pos+=(u.coastX.xyz*0.05+u.coastZ.xyz*0.018)*gust*fract(kind);
 }
`
export const coastalLight = `
 if(closeView>0.0){
   float dist=length(u.eye.xyz-p);
   vec2 world=vec2(dot(p,u.coastX.xyz),dot(p,u.coastZ.xyz));
   float alt=length(p)-max(100.0,u.actor.w);
   vec2 plane=world+vec2(0.34,0.71)*alt;
   float mip=clamp(log2(max(1.0,dist*0.22)),0.0,6.0);
   float faceSun=max(0.0,dot(N,L));
   float upLight=0.5+0.5*dot(N,R);
   float back=pow(max(0.0,dot(-V,L)),3.0);
   float edge=pow(clamp(1.0-abs(dot(N,V)),0.0,1.0),3.0);
   vec3 sky=mix(vec3(0.75,0.861,0.908),vec3(0.41,0.73,0.95),smoothstep(0.0,0.24,dot(-V,u.pole.xyz)));
   vec3 ambient=mix(vec3(0.399,0.353,0.348),vec3(0.47,0.576,0.728),upLight);
   vec3 key=vec3(0.892,0.741,0.474)*shadow;
   vec3 base=paint;
   if(k==21.0){
     vec4 spray=grainAt(vec2(world.x+world.y,alt*0.29+t*0.42),0.0);
     base=paint*(.76+spray.r*.28)+vec3(0.27)*smoothstep(.54,.78,spray.g);
   }
   if(k==20.0){
     float haze=grainAt(plane*0.243+vec2(0.0,t*0.077),mip).g;
     if(haze<0.555){discard;}
     base=mix(paint,sky,0.47);
   }
   if(k==8.0){
     vec4 a=grainAt(plane*0.069,mip);
     vec4 b=grainAt(plane*0.44,mip+0.1);
     float mask=0.57*a.b+0.43*a.r;
     float fringe=clamp(0.22+0.67*mask+0.32*(b.r-0.5),0.0,1.0);
     vec3 field=mix(vec3(0.056,0.318,0.216),vec3(0.691,0.78,0.331),smoothstep(0.23,0.89,fringe));
     field=mix(field,vec3(0.13,0.365,0.245),0.48*smoothstep(3.2,7.2,alt));
     float beach=1.0-smoothstep(0.24,1.04,alt+0.62*(mask-0.5)+0.25*(b.g-0.5));
     float rock=smoothstep(0.16,0.41,1.0-dot(N,R)+0.19*(mask-0.45));
     float snow=smoothstep(8.3,11.6,alt+3.0*(mask-0.5));
     float path=abs(world.x-0.6*sin(world.y*0.54)-world.y*0.13+0.23*(a.r-0.5));
     float lane=(1.0-smoothstep(0.22,0.93,path+0.68*(b.b-0.5)+0.54*(a.g-0.5)))*(1.0-smoothstep(6.2,10.2,abs(world.y-5.7)))*smoothstep(80.0,90.0,dot(p,cross(u.coastX.xyz,u.coastZ.xyz)));
     float grit=smoothstep(0.59,0.74,b.g+0.21*(a.r-0.5));
     vec3 earth=mix(vec3(0.59,0.436,0.266),vec3(0.914,0.787,0.546),0.24+0.45*b.b+0.28*grit);
     float mottled=0.85+0.2*smoothstep(0.33,0.64,a.b)+0.075*(b.g-0.5);
     base=mix(field*mottled,earth,lane);
     base=mix(base,mix(vec3(0.46,0.395,0.273),vec3(0.94,0.816,0.62),smoothstep(0.04,0.35,alt)),beach);
     base=mix(base,vec3(0.47,0.423,0.372),rock);
     base=mix(base,vec3(0.93,0.954,1.0),snow);
     base*=0.67+0.22*a.r+0.17*b.r+0.24*b.g+0.046*b.a;
     float contact=1.0-smoothstep(0.1,0.75,length(p-u.actor.xyz));
     float guestContact=1.0-smoothstep(0.12,0.65,length(p-u.bones[28][3].xyz+R*0.86));
     base*=1.0-0.48*max(contact,guestContact);
   }
   if(k==0.0||k==9.0||k==18.0){
     vec4 fiber=grainAt(plane*0.283,mip);
     vec4 stain=grainAt((plane+vec2(0.0,alt))*0.088,mip);
     base*=0.74+0.19*fiber.g+0.18*stain.r+0.09*fiber.r+0.06*fiber.a;
     if(k==9.0){
       float grain=grainAt((world+vec2(alt*0.045))*0.62,mip).r;
       base*=0.6+0.77*grain+0.22*smoothstep(.61,.68,grain);
     }
     if(k==18.0){
       base=mix(base,vec3(0.314,0.457,0.208),smoothstep(0.57,0.9,0.55*stain.b+0.45*fiber.r)*upLight);
       base*=0.87+0.18*upLight;
     }
   }${typeof BASIN !== 'undefined' && BASIN ? `
   vec3 toHead=u.actor.xyz+vec3(0.0,1.04,0.0)-u.eye.xyz;
   float between=dot(p-u.eye.xyz,toHead)/max(0.001,dot(toHead,toHead));
   if((k<11.0&&k!=1.0&&k!=2.0)||k==17.0||k==18.0||k==19.0||k==26.0||k==30.0){
     if(between<.93 && between>.0 && length(p-u.eye.xyz-toHead*between)<.48+between*.69){discard;}
   }
   if(k==28.0||k==29.0){
     vec4 stipple=grainAt(world*0.157,mip);
     vec4 clump=grainAt(world*0.046,mip);
     float dust=0.76+0.32*stipple.g+0.20*clump.r;
     if(k==28.0){
       base=mix(base,vec3(0.067,0.356,0.262),0.65*smoothstep(0.27,0.69,clump.b));
     }else{
       vec2 stone=fract(world*vec2(1.51,2.21)+vec2(0.04*stipple.g,0.03*stipple.r));
       dust*=0.78+0.22*smoothstep(0.001,0.075,min(stone.x,stone.y));
     }
     base*=dust*(1.0-0.44*(1.0-smoothstep(0.04,0.79,length(p-u.actor.xyz))));
   }
   if(k==30.0){base*=1.1+u.info.w*2.8;}` : ''}
   vec3 lightColor=base*(ambient+key*faceSun);
   if(k==22.0){lightColor=base*(0.63+shadow*0.62);}
   if(k==26.0){
       vec4 patina=grainAt(plane*0.117,mip+.38);
       lightColor*=.90+.21*patina.g;
     }
     if(k==19.0){
     float spine=grainAt(normal.xy,clamp(mip-0.82,0.0,2.2)).a;
     if(spine<0.36){discard;}
     lightColor=base*(vec3(0.45,0.59,0.72)+key*(0.45+spine*0.48))*(0.66+0.49*spine);
     lightColor+=base*vec3(0.79,0.57,0.119)*shadow*back;
   }
   if(k==5.0||k==10.0){
     lightColor=base*(vec3(0.342,0.497,0.615)+key*(0.43+faceSun*0.42));
     if(k==10.0){
       vec4 mottling=grainAt(plane*.51,mip);
       lightColor*=0.44+mottling.r*.58+mottling.g*.47;
     }
     lightColor+=base*vec3(0.61,0.37,0.084)*shadow*back;
   }
   if(k>=12.0&&k<=17.0){
     lightColor=base*(ambient+vec3(0.109,0.093,0.091)+key*(0.146+0.814*faceSun));
     lightColor+=vec3(1.0,0.8,0.48)*edge*(0.05+0.25*faceSun)*shadow;
     if(k==12.0 && dist<5.5){
       float detail=1.0-smoothstep(2.1,5.5,dist);
       vec4 cloth=grainAt(weave*2.34,clamp(log2(max(1.0,dist*1.35)),0.0,3.0));
       float wool=0.706+0.153*cloth.b+0.131*cloth.r+0.26*cloth.g+0.064*cloth.a;
       lightColor*=mix(1.0,wool,detail);
       lightColor+=base*vec3(.175,.127,.105)*edge;
     }
     if(k==14.0){lightColor=max(lightColor,base*0.88);}
     if(k==13.0){
       float wrap=clamp(0.31+0.69*dot(N,L),0.0,1.0);
       vec3 diffuse=vec3(0.886,0.692,0.498)*mix(0.43,1.0,shadow);
       lightColor=base*(ambient+vec3(0.189,0.119,0.112)+diffuse*(0.092+0.691*wrap));
       float sheen=pow(max(0.0,dot(N,normalize(V+L))),24.0);
       lightColor+=vec3(0.162,0.072,0.047)*edge+vec3(.076,.053,.035)*sheen*shadow;
     }
     if(k==16.0){lightColor+=vec3(.11,.154,.185)*pow(max(0.0,dot(N,normalize(V+L))),28.0)+vec3(.064,.12,.143)*edge;}
     if(k==15.0){
       float gleam=pow(max(0.0,dot(N,normalize(V+L))),14.0);
       float strands=1.0;
       if(dist<3.6){
         vec4 fibre=grainAt(weave*vec2(0.37,1.8),clamp(log2(max(1.0,dist*1.81)),0.0,2.8));
         strands=mix(0.66+fibre.g*0.69,1.0,smoothstep(1.17,3.6,dist));
       }
       lightColor=(lightColor+vec3(.19,.121,.081)*gleam*shadow)*strands;
     }
   }
   ${typeof CIVIL!=='undefined'&&CIVIL?`
   if(k==18.0 || k==28.0){
    vec4 grains=grainAt(world*.035+vec2(.0,alt*.027),mip*.59);
    vec4 strata=grainAt((world+vec2(alt*.43,alt*.64))*.008+.15*grains.rg,mip*.28);
    lightColor*=.51+.47*strata.g+.26*strata.r+.34*grains.b;
    if(k==28.0){lightColor=mix(lightColor,vec3(.08,.26,.155),.44*smoothstep(.48,.72,strata.b));}
    if(k==18.0){lightColor*=.94+.03*sin(alt*1.83+strata.b*16.0+grains.r*18.0)+.12*grains.g;
    lightColor=mix(lightColor,vec3(.13,.22,.12),smoothstep(.60,.81,strata.b+grains.r*.12)*.67*(1.0-smoothstep(105.0,142.0,alt)));}
   }
   if(k==26.0){
    float seam=fract((world.x+world.y)*.6+alt*.11);
    lightColor*=mix(.72,1.0,smoothstep(.0,.095,seam)+.0);
   }
   `:''}
   if(k==17.0){lightColor=base*1.32;}
   if(k==1.0||k==2.0){
     vec4 rolling=grainAt(plane*0.061+vec2(t*0.018,t*0.009),mip);
     vec4 ripple=grainAt(plane*0.19+vec2(-t*0.023,t*0.035),mip);
     vec3 waterN=normalize(R+u.coastX.xyz*(rolling.r+ripple.g-1.0)*0.28+u.coastZ.xyz*(ripple.r+rolling.b-1.0)*0.23);
     float glitter=pow(max(0.0,dot(waterN,normalize(L+V))),164.0);
     float shore=smoothstep(0.81,0.865,paint.g+0.065*(rolling.g-0.7)+0.042*(ripple.r-0.5));
     float reflectance=pow(1.0-clamp(dot(waterN,V),0.0,1.0),3.0);
     lightColor=mix(paint*vec3(0.73,0.89,0.9)*(0.74+0.33*rolling.r+0.17*ripple.g),sky,reflectance*0.74);
     lightColor=mix(lightColor,vec3(0.94,1.0,0.95),shore*0.7)*(0.65+0.35*shadow)+vec3(1.0,0.94,0.8)*glitter;${typeof BASIN !== 'undefined' && BASIN ? `
     float drift=sin(world.y*11.0+rolling.g*12.0+ripple.g*7.0+t*2.3+world.x*0.94);
     float nearBank=1.0-smoothstep(0.04,0.69,abs(abs(world.x)-4.72));
     float rings=length(p.xz-u.actor.xz);
     float wake=(1.0-smoothstep(0.46,1.51,rings))*smoothstep(0.52,0.98,sin(13.0*rings-3.7*t+rolling.b*6.0));
     float foam=clamp(wake*.36+nearBank*.38*smoothstep(.27,.72,rolling.g)+.32*smoothstep(.91,.99,drift)*smoothstep(.4,.73,ripple.r),0.,.74);
     lightColor=mix(lightColor,vec3(0.8,1.0,0.98),foam/(1.0+dist*.028));` : ''}
     ${typeof CIVIL !== 'undefined' && CIVIL ? `
     vec4 current=grainAt(world*vec2(.008,.015)+vec2(.0,t*.015),.35*mip);
     vec4 riffles=grainAt(world*vec2(.022,.098)+.08*current.rg+vec2(t*.008,t*.072),.57*mip);
     float swell=current.r*.53+current.b*.47;
     float crest=smoothstep(.62,.77,riffles.r+.15*(current.b-.5));
     float sheen=clamp(.21+dot(V,R)*.23,0.0,.5);
     lightColor=mix(lightColor,vec3(.029,.235,.251),.64*smoothstep(.43,.70,swell));
     lightColor+=vec3(.08,.22,.18)*smoothstep(.47,.68,current.g);
     lightColor=mix(lightColor,sky+vec3(.18,.152,.06),crest*sheen);
     ` : ''}
   }
   if(k!=7.0&&k!=6.0&&k!=4.0&&k!=3.0){
     float highAir=smoothstep(9.0,26.0,length(u.eye.xyz)-max(100.0,u.actor.w));
     float air=1.0-exp(-dist*dist*${typeof CIVIL!=='undefined'&&CIVIL?'0.0000036':typeof BASIN !== 'undefined' && BASIN ? '0.000067' : 'mix(0.00042,0.000038,highAir)'});
     sky=mix(sky,vec3(0.274,0.613,0.856),highAir*0.49);
     lightColor=mix(lightColor,sky+vec3(0.14,0.085,0.015)*back,air*0.89);
     color=mix(color,lightColor,closeView);
   }
 }
`
// Use a direction, not screen pixels. The same cloudbank is visible from
// a different heading and when the phone is turned on its side.
export const skydome = `
 if(k==11.0){
   vec3 ray=-V;
   float y=dot(ray,u.pole.xyz);
   float climb=smoothstep(10.0,25.0,length(u.eye.xyz)-max(100.0,u.actor.w));
   y+=${typeof BASIN !== 'undefined' && BASIN ? '0.0' : '0.31*climb'};
   float arc=smoothstep(-0.018,0.62,y);
   float dusk=4.0*u.info.w*(1.0-u.info.w);
   float dark=smoothstep(0.43,0.96,u.info.w);
   vec3 horizon=mix(vec3(0.963,0.946,0.853),vec3(0.995,0.586,0.262),dusk);
   vec3 high=mix(vec3(0.105,0.474,0.799),vec3(0.272,0.274,0.586),dusk);
   vec3 blue=mix(horizon,mix(vec3(0.323,0.704,0.963),high,smoothstep(0.07,0.67,y)),smoothstep(-0.18,0.184,y));
   blue=mix(blue,mix(horizon,high,arc),dusk);
   blue=mix(blue,mix(vec3(0.195,0.32,0.501),vec3(0.027,0.062,0.158),smoothstep(-0.02,0.49,y)),dark);
   vec2 dir=vec2(dot(ray,u.coastX.xyz),dot(ray,u.coastZ.xyz));
   vec2 uvSky=dir*(0.135/max(0.115,y+0.16))+vec2(t*0.00076,0.46);
   vec4 cloud=grainAt(uvSky,0.0);
   vec4 wisp=grainAt(uvSky*3.6+vec2(0.0,t*0.00076),0.0);
   float density=cloud.b*.66+cloud.r*.21+wisp.r*.13;
   float cover=smoothstep(0.498,0.587,density)*smoothstep(-0.071,0.082,y)*(1.0-smoothstep(0.32,0.75,y));
   float lining=clamp((density-grainAt(uvSky+vec2(0.012,0.016),0.0).b)*2.1+0.55,0.0,1.0);
   vec3 mist=mix(vec3(0.7,0.801,0.896),vec3(1.0,0.987,0.933),lining);
   mist=mix(mist,vec3(1.0,0.725,0.474)*(0.64+0.51*lining),dusk);
   mist=mix(mist,vec3(0.156,0.215,0.363),dark);
   float disk=length(ray-L);
   vec3 shine=mix(vec3(1.0,0.82,0.52),vec3(0.57,0.777,1.0),dark);
   blue+=shine*(0.3*exp(-disk*5.0)+0.52*exp(-disk*18.0)+1.15*(1.0-smoothstep(0.031,0.034,disk)));
   vec2 space=dir/(1.2+max(y,-0.56));
   blue+=vec3(0.84,0.93,1.0)*smoothstep(0.898,1.0,grainAt(fract(space*2.08)*vec2(1.0,0.48)+vec2(0.0,0.51),0.0).a)*dark*smoothstep(0.012,0.26,y);
   // A banded primary seen from the surface. Resolve the near and far
   // arcs on opposite sides of the sphere, then lay the atmosphere over it.
   vec3 primary=normalize(u.coastZ.xyz+u.coastX.xyz*${typeof CIVIL!=='undefined'&&CIVIL?'.375':'.202'}+cross(u.coastX.xyz,u.coastZ.xyz)*${typeof CIVIL!=='undefined'&&CIVIL?'.266':'.115'});
   if(dot(ray,primary)>.951){
     vec3 sideAxis=normalize(cross(primary,cross(u.coastX.xyz,u.coastZ.xyz)));
     vec3 axisUp=cross(sideAxis,primary);
     vec2 st=vec2(dot(ray,sideAxis),dot(ray,axisUp))*12.6;
     vec2 orb=vec2(dot(st,vec2(.954,.3)),dot(st,vec2(-.3,.954)));
     float rad=length(orb);
     float z=sqrt(max(0.0,1.0-rad*rad));
     float glowEdge=pow(1.0-z,2.6);
     float litSide=clamp(dot(vec3(orb,z),vec3(-.712,.41,.391))+.25,0.0,1.0);
     float band=grainAt(vec2(orb.x*.045,orb.y*.49),0.0).r;
     vec3 bands=mix(vec3(.61,.68,.853),vec3(1.0,.874,.701),smoothstep(.245,.644,band));
     vec3 globe=bands*(.26+.76*litSide)+vec3(.38,.54,.733)*glowEdge;
     float altitude=smoothstep(-.1,.165,y);
     float opacity=(.205+.445*altitude+.29*dark)*(1.0-smoothstep(.981,1.014,rad));
     blue=mix(blue,globe,opacity);
     float belt=length(orb*vec2(1.0,4.69));
     float arcVis=smoothstep(1.27,1.39,belt)*(1.0-smoothstep(2.19,2.25,belt));
     float grainBand=.44+.066*sin(53.0*belt)+.18*smoothstep(1.77,1.84,belt);
     float gap=1.0-smoothstep(.019,.049,abs(belt-1.71));
     arcVis*=grainBand*(1.0-gap)*max(smoothstep(.98,1.01,rad),1.0-smoothstep(-.01,.01,orb.y));
     blue=mix(blue,vec3(1.0,.928,.819),arcVis*(.45+.48*altitude));
   }
   color=mix(blue,mist,cover*${typeof CIVIL!=='undefined'&&CIVIL?'.63':'.91'});
 }
`
