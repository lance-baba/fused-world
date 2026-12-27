import { divideX } from './lock.js'
import { waterway } from './land.js'

// Local fields in the P6 lighting block. No additional render targets or
// fullscreen passes. The projected terrain, wave and spray share metres.
export const rapids = `
 float flood=u.loomLight.z;
 float markY=u.loomLight.x;
 float overtopping=clamp(u.loomLight.y/9.0,.0,1.0);
 float outlet=clamp(u.lamp.z/8.0,.0,1.0);
 float run=(9.0+7.0*outlet)*sqrt(max(.0,.2038736*(u.lamp.y*.65-flood)));
 float hit=u.lamp.x+4.5-run;
 float running=smoothstep(.05,1.65,u.lamp.z);
 float sprayStrength=max(running,overtopping);
 // Rain rings in world space. One displaced drop per cell with a short
 // double wave, only in the first 40 metres and on exposed surfaces.
 float rings=.0;
 if(rain>.01 && dist<40.0 && (k==1.0 || k==21.75 || k==28.0 || k==29.0 || k==30.0)){
   vec2 cell=world*1.32;
   vec3 seedRain=fract(vec3(floor(cell).xy,floor(cell).x)*vec3(.173,.269,.221));
   seedRain+=vec3(dot(seedRain,seedRain.yzx+vec3(24.37)));
   vec3 drift=fract((seedRain.xxy+seedRain.yzz)*seedRain.zyx);
   float cycle=fract(drift.x+t*1.72);
   float ring=length(fract(cell)-vec2(.34)-.32*drift.yz)-cycle*.317;
   float ridge=1.0-smoothstep(.006,.036,abs(ring));
   rings=(ridge+.54*(1.0-smoothstep(.0,.024,abs(ring+.061))))*(1.0-cycle)*rain*(1.0-smoothstep(13.0,40.0,dist));
 }
 if(k==21.0625){
   float sill=mix(15.47,19.27,step(world.y,60.52));
   float pane=clamp((alt-sill)*.538,.0,1.0);
   float shadowPane=1.0-smoothstep(.66,.98,pane);
   float trim=1.0-smoothstep(.025,.082,abs(pane-.67));
   vec3 warm=mix(vec3(.932,.438,.159),vec3(1.16,.842,.452),pane);
   lightColor=mix(warm*(.48+.56*shadowPane),vec3(.063,.086,.11),.87*trim);
   lightColor+=vec3(.12,.19,.26)*edge;
 }
 if(k==21.125||k==21.375||k==21.1875){
   float activeFlow=smoothstep(.02,.83,u.info.x);
   vec3 signal=mix(vec3(.95,.381,.066),vec3(.13,1.12,.96),activeFlow);
   signal=mix(signal,vec3(1.2,.154,.071),step(.99999,u.coastZ.w));
   lightColor=signal;
   if(k==21.1875){
     // Each side of the centreline is a ten-segment storage meter.
     float meter=abs(world.y-${waterway(divideX).toFixed(5)})/23.8;
     float bars=smoothstep(.033,.146,fract(meter*10.0));
     lightColor=mix(vec3(.152,.212,.252),signal,bars*step(meter,u.coastZ.w));
   }
   if(k==21.375){
     // A curved five-vane rotor driven by the same clock as the forecast.
     vec2 disc=vec2(abs(world.y-${waterway(divideX).toFixed(5)})-5.0,alt-5.0)*.25;
     float radius=length(disc);
     vec2 dir=disc/max(.0001,radius);
     vec2 sq=vec2(dir.x*dir.x-dir.y*dir.y,2.0*dir.x*dir.y);
     vec2 four=vec2(sq.x*sq.x-sq.y*sq.y,2.0*sq.x*sq.y);
     vec2 five=vec2(four.x*dir.x-four.y*dir.y,four.x*dir.y+four.y*dir.x);
     float turn=t*6.4*step(.01,u.info.x)+radius*3.7;
     float blade=dot(five,vec2(cos(turn),sin(turn)));
     float steel=smoothstep(-.39,-.08,blade)*(1.0-smoothstep(.69,.78,radius));
     vec3 intake=mix(vec3(.035,.081,.116),vec3(.39,.544,.55)*(.56+.43*blade),steel);
     intake=mix(intake,vec3(.63,.34,.135),smoothstep(.75,.78,radius)*(1.0-smoothstep(.86,.91,radius)));
     float guide=1.0-smoothstep(.013,.041,abs(radius-.865));
     float grill=(1.0-smoothstep(.029,.08,abs(fract(disc.x*5.0)-.5)))*(1.0-smoothstep(.68,.75,radius));
     intake=mix(intake,vec3(.079,.149,.187),grill*.85);
     intake=mix(intake,vec3(.683,.397,.168)*(.78+.36*dir.y),1.0-smoothstep(.174,.252,radius));
     lightColor=mix(intake,signal,max(guide,1.0-smoothstep(.04,.086,radius)));
   }
 }
 if(k==21.0){
   float lengthwise=paint.r;
   float across=paint.g;
   float lip=paint.b;
   vec2 cascade=vec2(across*(.39+.21*lip),lengthwise*.105-t*.109);
   vec4 ribs=grainAt(cascade,mip*.42);
   vec4 lace=grainAt(cascade*vec2(1.73,3.51)+ribs.gr*.038,mip*.51);
   float strands=smoothstep(.23,.84,ribs.g*.73+lace.b*1.26+lengthwise*.27-.63);
   float fringe=smoothstep(.24,.51,abs(across-.5))*lip;
   // Fray the fringe so the stream breaks into threads and holes.
   float gaps=lace.r+.57*ribs.b+.18*ribs.g;
   if(gaps<.16+.245*fringe+.22*lengthwise*lengthwise){discard;}
   float airWhite=clamp(.09+strands*.89+lengthwise*.22+fringe*.34,.0,1.0);
   vec3 core=mix(vec3(.113,.405,.43),vec3(.272,.468,.479),lip);
   float chaos=grainAt(world*.123+vec2(alt*.17,t*.49+alt*.073),mip*.44).b;
   airWhite=mix(airWhite,.32+.88*chaos,smoothstep(.3,.94,lengthwise));
   lightColor=mix(core,vec3(.887,.963,1.0),airWhite)*(.81+.16*N.x+.27*lace.r-.115*storm);
 }
 if(k==21.25){lightColor=vec3(.81,.95,.98);}
 if(k==21.625){
   float whiteWater=grainAt(world*.185+vec2(t*.071,t*.011),mip*.59).b;
   float specks=grainAt(world*.475+vec2(t*.021,-t*.07),mip*.71).r;
   float spray=whiteWater*.69+specks*.32;
   float brokenEdge=smoothstep(.04,.46,abs(paint.b-.5));
   if(spray+.36*paint.r<.567+.255*brokenEdge){discard;}
   lightColor=mix(vec3(.236,.448,.44),vec3(.863,.933,.91),smoothstep(.273,.87,spray+.194*paint.r))*(1.0-storm*.19);
 }
 if(k==21.875){
   vec2 pane=abs(paint.rg-vec2(.5));
   float frame=smoothstep(.422,.478,max(pane.x,pane.y));
   float bar=1.0-smoothstep(.035,.065,pane.x);
   float shade=smoothstep(.18,.84,paint.g+.28*pane.x+.18*V.y);
   vec3 glass=mix(vec3(.267,.123,.075),vec3(1.07,.682,.285),shade);
   float strip=1.0-smoothstep(.013,.031,abs(paint.g-.18-.46*paint.r));
   glass*=1.0-.27*strip;
   glass=mix(glass,vec3(.161,.269,.39),.14+.55*edge);
   lightColor=mix(glass,vec3(.081,.148,.19),max(frame,bar*.92));
 }
 if(k==1.0||k==21.75){
   float lateral=world.y-54.0-13.0*sin(world.x/42.0);
   float west=smoothstep(.01,.86,u.info.x)*(1.0-smoothstep(8.5,16.0,abs(lateral)))*smoothstep(12.0,74.0,-world.x)*(1.0-smoothstep(166.0,256.0,-world.x));
   float basin=smoothstep(154.0,189.0,-world.x)*(1.0-smoothstep(98.0,134.0,abs(world.y-48.0)))*(1.0-smoothstep(390.0,436.0,-world.x));
   float turbid=smoothstep(.62,12.0,flood)*inside;
   vec4 roll=grainAt(world*.008+vec2(.0,t*.008),mip*.37);
   vec4 rip=grainAt(world*vec2(.019,.076)+vec2(.0,t*.078584)+roll.rg*.103,mip*.69);
   vec4 grain=grainAt(world*vec2(.144,.292)+vec2(.0,t*.136)+rip.rg*.023,mip+.32);
   if(basin>.0){
     // Short, crossing ripples and broken shore froth in the still basin.
     vec2 localWave=vec2(world.x+.61*world.y,world.y-.61*world.x);
     vec4 lakeGrain=grainAt(localWave*.052+roll.rb*.13+vec2(.023,-.016)*t,mip*.64);
     rip=mix(rip,lakeGrain,basin);
   }
   if(west>.0){
     // Advect in coordinates aligned with the canal. Interpolating a UV
     // multiplied by elapsed time creates tight bands at the river mouth.
     vec2 reach=vec2(lateral,world.x);
     vec4 rapid=grainAt(reach*vec2(.076,.019)+vec2(.0,t*.076)+roll.gr*.086,mip*.69);
     vec4 churn=grainAt(reach*vec2(.256,.12)+vec2(.0,t*.3)+rapid.rg*.047,mip+.32);
     rip=mix(rip,rapid,west);
     grain=mix(grain,churn,west);
   }
   vec3 wn=normalize(vec3((rip.r+grain.r-1.0)*.32,1.0,(roll.g+rip.g+grain.g-1.5)*.31));
   float view=clamp(dot(wn,V),0.0,1.0);
   float depth=mix(11.0,max(.0,alt-soil),inside);
   float foam=(1.0-smoothstep(.09,1.94,depth+(grain.b-.5)*2.75+roll.r-.42))*smoothstep(.27,.66,rip.b);
   foam*=1.0-basin*(.83-.38*grain.g);
   if(west>.0 && world.x<${divideX.toFixed(1)}){
     float outflow=-world.x${divideX.toFixed(1)};
     float jets=abs(abs(lateral+4.6*(roll.b-.5))-5.0);
     float plume=(1.0-smoothstep(1.0,4.72+.21*outflow,jets))*(1.0-smoothstep(5.0,38.0,outflow));
     foam=max(foam,west*plume*(.32+.83*smoothstep(.35,.78,rip.r+.39*grain.b)));
   }
   float spec=pow(max(.0,dot(normalize(V+L),wn)),139.0);
   vec3 river=mix(vec3(.215,.544,.417),vec3(.087,.328,.329),smoothstep(.4,9.0,depth+roll.b*3.8-1.6));
   river=mix(river,vec3(.335,.396,.339),turbid*.69);
   river+=vec3(.04,.13,.12)*(rip.b+grain.g-.64);
   vec3 reflected=mix(vec3(.125,.242,.266),vec3(.69,.82,.891),smoothstep(.21,.68,roll.b+wn.z));
   reflected=mix(reflected,vec3(.213,.35,.423)*(.34+roll.b+wn.z),storm);
   float offset=u.lamp.x+17.0-world.y;
   float mirrorV=offset*(V.y+wn.z*.59)/max(.01,V.z);
   float mirrorU=world.x-offset*(V.x+wn.x*.56)/max(.01,V.z);
   if(u.lamp.y>0.0 && offset>0.0 && V.z>.0 && abs(mirrorU)<92.0 && mirrorV<u.lamp.y-alt){
     reflected=vec3(.459,.459,.411)*(.69+.23*sin(mirrorU*.786))*(1.0-.39*storm);
     reflected+=vec3(.68,.439,.221)*smoothstep(u.lamp.y-4.0,u.lamp.y,mirrorV+alt);
   }
   if(sprayStrength>.0 && offset>6.0){
     float downstream=hit-world.y;
     float bend=world.x-22.0*sin((world.y-84.0)/59.0)*(1.0-smoothstep(6.0,84.0,world.y));
     float side=abs(bend+6.5*(roll.b-.51)+2.8*(rip.g-.47));
     float streak=length(vec2(side-13.0,downstream*.72));
     float impact=(1.0-smoothstep(2.5,15.0+outlet*5.1,streak))*running;
     float ribbon=abs(side-(14.0+.09*downstream)*(.82+.61*roll.r));
     float wake=(1.0-smoothstep(.2,13.0,ribbon))*smoothstep(-1.0,19.0,downstream)*(1.0-smoothstep(21.0,132.0,downstream))*running;
     float scud=abs(offset-21.0-13.0*overtopping-17.0*side*side/13456.0);
     float scour=(1.0-smoothstep(2.0,22.0,scud))*(1.0-smoothstep(55.0,88.0,side))*sqrt(overtopping);
     float boil=(1.0-smoothstep(2.0,86.0,scud))*sqrt(overtopping)*(1.0-smoothstep(45.0,93.0,side));
     float foamMass=max(max(impact,scour),max(.56*boil,.68*wake));
     float curls=smoothstep(.29,.84,rip.r+.41*grain.b+.22*roll.g-.19);
     foam=max(foam,clamp(foamMass*(.4+1.06*curls)+.42*foamMass*foamMass,.0,1.0));
     river+=vec3(.062,.183,.17)*foamMass;
   }
   float banks=smoothstep(4.1,11.3,abs(lateral+3.6*(roll.r-.5)));
   foam=max(foam,west*smoothstep(.42,.81,rip.g+.31*grain.g+.32*roll.b-.25)*(.48+.34*banks));
   foam=max(foam,(.42-.33*basin)*smoothstep(.66,.81,rip.g+.19*grain.g));
   lightColor=mix(river,reflected,.16+.68*pow(1.0-view,2.8))*(.54+.46*sun);
   float glitter=smoothstep(.564,.752,rip.g*.65+grain.g*.35+.13*wn.z);
   lightColor+=vec3(.68,.72,.71)*glitter*glitter*(.31+.69*sun)*(1.0-.73*storm);
   lightColor=mix(lightColor,vec3(.89,.963,.93)*(1.0-.26*storm),clamp(foam*(.42+grain.r),0.0,1.0));
   lightColor+=vec3(1.0,.93,.75)*spec*sun+vec3(.46,.56,.62)*rings;
   if(u.lamp.w>=1.0 && abs(world.x+154.0)<48.0 && abs(world.y-60.52)<36.0){
     float along=abs(world.x+154.0);
     float mirrored=abs(world.y-60.52+(world.x+154.0)*V.z/max(.1,abs(V.x))*sign(V.x)+wn.z*along);
     float foot=1.0-smoothstep(2.9,10.0,along);
     float warm=(1.0-smoothstep(1.1,5.0,abs(mirrored-15.0)))*(1.0-smoothstep(12.0,43.0,along));
     lightColor*=1.0-.71*foot;
     lightColor+=vec3(.93,.441,.125)*warm*smoothstep(.49,.81,grain.g+.28*rip.g)*(.8-.66*view)*smoothstep(.05,.41,abs(V.x));
   }
   if(k==21.75){
     vec2 boatUV=paint.rg-vec2(.5);
     float bow=length(boatUV*vec2(4.81,3.09)+vec2(.0,.079)+.29*wn.xz);
     float hullShade=1.0-smoothstep(.53,1.26,bow+.35*(grain.b-.5));
     float windowLit=(1.0-smoothstep(.19,.51,length(boatUV*vec2(1.0,1.74))))*smoothstep(.41,.78,rip.g+.19*grain.g);
     lightColor=mix(lightColor,vec3(.035,.091,.114),.81*hullShade);
     lightColor+=vec3(.491,.243,.075)*windowLit;
   }
   if(district>.0 && dist<330.0){
     // Two projected taps on the baked street. A moving reflection can
     // pick up a real lit facade, even when the lamp is just off-screen.
     vec2 stepQuay=vec2(-V.x,V.z)/max(.31,V.y)+wn.xz*2.8;
     vec2 nearPier=clamp(townPos+stepQuay*2.43,vec2(-78.0),vec2(78.0));
     vec2 farPier=clamp(townPos+stepQuay*6.24,vec2(-78.0),vec2(78.0));
     vec3 street0=gardenAt(tileUV+nearPier/320.0,.47).rgb;
     vec3 street1=gardenAt(tileUV+farPier/320.0,.81).rgb;
     float slip=smoothstep(.25,.79,grain.b*.73+.43*rip.g+.075);
     float warmth=clamp(street0.b*1.71+street1.b*.88,.0,1.0);
     float reflection=district*(1.0-smoothstep(228.0,330.0,dist))*(1.0-.65*view);
     lightColor*=1.0-.51*reflection*(1.0-street0.g*street1.g);
     lightColor+=vec3(1.0,.504,.117)*slip*slip*reflection*(.42+.94*storm)*warmth;

   }
 }
 if(k==29.0 || k==30.0 || k==28.0 || k==26.0 || k==9.0){
   float exposed=inside*smoothstep(.3,2.8,markY-flood)*smoothstep(.0,.86,alt-flood);
   if(exposed>.01 && alt<markY+1.1 && world.x> -154.0 && (u.lamp.y<.01 || world.y<u.lamp.x)){
     float silt=grainAt(world*.16,mip*.68).g;
     float line=markY-alt+(silt-.47)*.98;
     lightColor=mix(lightColor,vec3(.266,.191,.116)*(.52+silt),exposed*.59*smoothstep(-.1,.2,line));
     lightColor+=vec3(.21,.146,.084)*(1.0-smoothstep(.0,.25,abs(line)))*exposed;
   }
   if(wet>.0 && dist<154.0){
     vec4 waterFilm=grainAt(world*.081,mip*.78);
     float film=smoothstep(.43,.774,waterFilm.b+waterFilm.g*.38)*wet;
     float fresnel=1.0-clamp(dot(N,V),.0,1.0);
     vec3 highlightSky=vec3(.353,.546,.678)*skyAccess;
     float amount=film*fresnel*fresnel*smoothstep(.33,.91,N.y);
     lightColor=mix(lightColor,highlightSky,.57*amount);
     lightColor+=lampGlow*amount*2.3+vec3(.35,.43,.48)*rings*film;
   }
 }
 if(sprayStrength>.0){
   // Turbulent foot of the falls. Turbulence is advected up the rock;
   // the two toes stay attached to the gate trajectories as stage changes.
   if(alt-flood<17.0 && abs(world.y-u.lamp.x)<65.0 && abs(world.x)<86.0){
     vec2 sprayUV=vec2(world.x+world.y*.32,alt-flood-t*4.35-world.y*.74);
     float froth=grainAt(sprayUV*.046,.0).g;
     float grit=grainAt(sprayUV*.196,.28).r;
     vec3 toe=vec3((abs(world.x)-13.0)*.061,(alt-flood)*.098,(world.y-hit)*.062);
     float jetCloud=running*(1.0-smoothstep(.21,.98,length(toe)+.67*(froth-.5)));
     float spillCloud=sqrt(overtopping)*(1.0-smoothstep(.07,.88,(alt-flood)*.072+.81*(froth-.52)))*(1.0-smoothstep(9.0,25.0,abs(world.y-u.lamp.x+16.0)));
     float milk=max(jetCloud,spillCloud);
     lightColor=mix(lightColor,vec3(.774,.884,.91)*(.46+.48*grit+.37*froth),milk*.88);
   }
   vec3 sprayPos=vec3(.0,u.actor.w+flood+3.7,mix(-hit,-u.lamp.x+16.0,overtopping));
   vec3 mistDelta=sprayPos-u.eye.xyz;
   float along=dot(-V,mistDelta);
   vec3 plume=(u.eye.xyz-V*clamp(along,0.0,dist)-sprayPos)*vec3(.023-.012*overtopping,.063,.038);
   if(dot(plume,plume)<1.0){
     float cloud=grainAt(plume.xy*.37+vec2(t*.018,-t*.13),.94).b;
     float alpha=clamp((1.0-dot(plume,plume))*(cloud+.093),0.0,.71);
     float sprayPuff=grainAt(plume.xy*.83+vec2(t*.033,-t*.21),.74).g;
     float plumeTop=length(vec3((abs(plume.x)-.31)*2.3,plume.y*1.31,plume.z*1.46));
     alpha=max(alpha,running*(1.0-smoothstep(.24,1.09,plumeTop+.53*(sprayPuff-.52)))*(.42+.43*cloud));
     lightColor=mix(lightColor,vec3(.85,.929,.951)*(1.0-.18*storm),alpha*sprayStrength);
   }
 }
`

export const stormSky = `
   if(storm>.001 || clearing>.001){
     // Advect the leading shelf over the valley and let the sun break
     // through the thinner western edge of the cloud layer on recession.
     vec2 fetch=raySky.xz*(.103/max(.097,elevation+.14))+vec2(.157+t*.00137,.284);
     vec2 cloudDrift=vec2(cotton,billow.a)*.041;
     float lowCloud=rockAt(fetch+cloudDrift,.25).a;
     float rim=rockAt(fetch+vec2(.036,.013)+cloudDrift,1.2).a;
     float wisp=grainAt(fetch*1.93+vec2(.0,t*.003),.62).b;
     float bank=lowCloud*.54+cotton*.21+mass*.25;
     float horizon=elevation+.28*(bank-.45)+.047*(wisp-.5);
     float cover=smoothstep(.04,.23,horizon+.047*storm);
     float bodyStorm=clamp(.36+1.23*(rim-lowCloud)+.63*(.54-bank)+.16*silver,.0,1.0);
     vec3 shelfShade=mix(vec3(.044,.091,.165),vec3(.323,.418,.531),bodyStorm);
     vec3 skyline=mix(vec3(.421,.567,.633),vec3(.795,.748,.585),smoothstep(.35,.84,raySky.x)*(.93-.64*storm));
     vec3 pressure=mix(skyline,shelfShade,cover);
     float cloudLightning=1.0-smoothstep(.0,.61,abs(raySky.x-.13)+.65*abs(elevation-.19));
     pressure+=vec3(.326,.431,.58)*flash*(.12+.88*cloudLightning)*(.27+bank);
     float curtain=grainAt(vec2(raySky.x*.84+raySky.z*.28+.25*elevation+t*.005,.71+elevation*.21),1.47).g;
     pressure=mix(pressure,vec3(.542,.662,.704),rain*.44*smoothstep(.22,.67,curtain)*(1.0-smoothstep(.007,.23,elevation)));
     float rolling=smoothstep(.0,.83,storm*(1.0+.39*front-.33*raySky.x));
     color=mix(color,pressure,rolling);
     vec3 goldEdge=mix(vec3(.32,.369,.493),vec3(1.0,.792,.497),smoothstep(.4,.85,bodyStorm+1.0-cover));
     color=mix(color,goldEdge,.65*clearing*(.36+.64*cover));
     color+=vec3(.37,.228,.094)*clearing*smoothstep(.31,.78,raySky.x)*(1.0-smoothstep(.03,.37,elevation));
   }
`

export const precipitation = `
 if(k==21.5){color=mix(color,vec3(.895,.975,1.0),flash);}
 if(rain>.015 && dist>1.1){
   // Project the world down-vector so a panned camera sees the same
   // prevailing wind, with shorter streaks looking down from the drone.
   vec4 ra=u.vp*vec4(-V,.0);
   vec4 fall=u.vp*vec4(.24,-1.0,.12,.0);
   vec2 plane=ra.xy/max(.01,ra.w);
   vec2 gravity=fall.xy-plane*fall.w;
   float span=length(gravity);
   vec2 axis=gravity/max(.001,span);
   vec2 streakUV=vec2(dot(plane,vec2(-axis.y,axis.x)),dot(plane,axis));
   float fineRain=grainAt(vec2(streakUV.x*2.47,.51+.48*fract(streakUV.y*.284-t*.57)),.0).a;
   float drops=grainAt(vec2(streakUV.x*.958+t*.009,.51+.48*fract(streakUV.y*.123-t*.429)),.0).a;
   float streak=.117*smoothstep(.794,.937,fineRain)+.204*smoothstep(.816,.988,drops);
   float through=smoothstep(1.1,7.0,dist)*smoothstep(.3,1.29,span);
   color=mix(color,vec3(.725,.832,.907),streak*rain*through);
 }
`
