import { valleyLight } from '../civil/light.js'
import { poseVertex, coastalLight, skydome } from './coastal-light.js'
const civil = typeof CIVIL !== 'undefined' && CIVIL
// One typed expression set for both backends. Clip space is GL until the
// final position write. Only the presentation adapter converts depth and UVs.
const vertexBody = `
 vec3 pos = point;
 vec3 dye=c;
 float t = u.eye.w;
 vec3 shadeNormal=n;
 float surface=kind;
${typeof LAND_LIGHTS !== 'undefined' && LAND_LIGHTS ? poseVertex : ''}
 ${
   civil
     ? `
 if(kind==23.125 || kind==23.25){
   float tug=sin(t*2.36+point.x*.82+point.z*.758)+.46*cos(t*4.89+point.x*1.26);
   if(kind==23.25){pos+=vec3(.164,.039,-.15)*tug*(1.0+u.beacon.y*1.43);}
   surface=4.0;
 }
 if(kind==27.25 || kind==27.5){
   float spin=t*.44+point.z*.01;
   vec2 chord=point.xy-n.xy;
   pos.x=n.x+cos(spin)*chord.x-sin(spin)*chord.y;
   pos.y=n.y+sin(spin)*chord.x+cos(spin)*chord.y;
   shadeNormal=vec3(.0,.0,n.z);
   surface=9.0;
   if(kind==27.5){surface=4.0;}
 }
 if(kind>22.5 && kind<23.0){
   surface=22.5;
   float clockCorner=(kind-22.5625)*16.0;
   fabricUV=vec2(fract(clockCorner*.5)*2.0,floor(clockCorner*.5));
 }
 if(kind>=30.5 && kind<31.0){
   surface=(kind-30.5)*64.0;
   pos.y+=u.loomLight.w;
 }
 if(surface>17.0 && surface<18.0){
   fabricUV=vec2((surface-17.25)*2.0,.0);
   surface=17.5;
 }
 if(kind>31.0 && kind<32.0){
   surface=31.0;
   float corner=fract(kind)*8.0-1.0;
   fabricUV=vec2(fract(corner*.5)*2.0,floor(corner*.5));
 }
 if(kind>=20.0 && kind<21.0){
   surface=20.0;
   float swing=sin(dot(point,vec3(.87,.31,.59))+t*1.85)+.34*sin(4.72*t+point.x);
   pos+=vec3(.072,.03,.019)*swing*fract(kind);
   if(u.beacon.y>.0){
     float gustFront=sin(point.x*.132+point.z*.18-t*3.4);
     pos+=vec3(.246,-.073,.115)*fract(kind)*u.beacon.y*(.67+gustFront+.31*swing);
   }
 }`
     : ''
 }
 if (kind==5.0) {
   pos.x+=0.055*sin(t*1.8+pos.x*0.37+pos.y*0.59+pos.z*0.17);
 }
 if (kind==3.0) {
   pos.x+=1.7*sin(t*0.12);
 }
 if (surface==1.0 || surface==2.0) {
   pos+=normalize(pos)*0.035*sin(t*1.5+pos.x*1.3+pos.z*0.84);
 }
`
// P4 builds alone append a local light. Orbit, the lab and archived
// walks send zero darkness. Other games retain the 44-float layout.
const body = civil
  ? valleyLight
  : `
 vec3 V=normalize(u.eye.xyz-p);
 vec3 R=normalize(p);
 vec3 L=u.light.xyz;
 vec3 N=normalize(normal);
 float sun=u.info.x;
 float closeView=u.info.y;
 float rain=u.light.w;
 float t=u.eye.w;
 float shadow=1.0;
 @shadow
 float diff=max(0.0,dot(N,L))*shadow;
 float lit=smoothstep(-0.32,0.32,dot(R,L));
 float facing=clamp(dot(V,R),0.0,1.0);
 float rim=pow(1.0-facing,3.0);
 vec3 shade=mix(vec3(0.25,0.33,0.52),vec3(0.63,0.73,0.89),lit);
 vec3 direct=vec3(0.60,0.50,0.32)*diff;
 vec3 color=paint*(shade+direct*(1.0-rain*0.68));
 if(k==1.0||k==2.0){
   vec3 P=p*mix(1.0,3.4,closeView);
   float f=sin(P.x*0.81+P.z*1.16+P.y*0.73+t*1.22)*sin(P.z*1.55+P.x*0.33-t*0.9);
   float g=sin(2.2*P.x+1.4*P.y+1.44*P.z+1.8*t+f*2.0);
   vec3 W=normalize(R+vec3(f,g,g-f)*0.048);
   float sp=pow(max(0.0,dot(W,normalize(L+V))),100.0);
   float foam=smoothstep(0.78,0.98,g*f);
   color=paint*(shade+direct*0.52+vec3(f*0.046+g*0.035));
   color+=vec3(1.0,0.95,0.73)*(sp*0.75+foam*0.47)*shadow*lit;
   color=mix(color,vec3(0.69,0.95,1.0),rim*0.35);
 }
 if(k==3.0){color=paint*(vec3(0.76,0.83,0.92)+vec3(diff*0.28));}
 if(k==7.0){color=paint*(1.35-sun*0.26);}
 if(k==4.0||k==6.0){color=paint;}
 if(k!=6.0){
   color=mix(color,vec3(0.39,0.86,1.0),rim*0.48*(1.0-closeView));
   float fog=smoothstep(20.0,64.0,length(p-u.eye.xyz))*closeView;
   color=mix(color,mix(vec3(0.10,0.20,0.36),vec3(0.77,0.9,0.87),sun),fog*0.79);
   color=mix(color,vec3(0.38,0.55,0.64),rain*0.18);
 }${
   typeof LAND_LIGHTS !== 'undefined' && LAND_LIGHTS
     ? `
 ${coastalLight}
 if(u.info.w>0.0 && k!=7.0){
   float night=u.info.w;
   float amber=4.0*night*(1.0-night);
   float blue=smoothstep(0.36,1.0,night);
   vec3 tint=vec3(1.0)+vec3(0.16,-0.18,-0.24)*amber;
   color=color*tint*mix(vec3(1.0),vec3(0.20,0.35,0.61),blue)+vec3(0.035,0.048,0.10)*blue;
   float falloff=max(0.0,1.0-length(p-u.lamp.xyz)*0.186);
   float flicker=u.lamp.w*falloff*falloff*(1.0+0.06*sin(t*11.0)+0.028*sin(t*22.8));
   color+=paint*vec3(1.7,0.82,0.28)*flicker*night;
   if(u.beacon.w>0.0){
     vec3 halo=max(vec3(0.0),vec3(1.0)-vec3(length(p-u.beacon.xyz),length(p-u.sawLight.xyz),length(p-u.loomLight.xyz))*vec3(0.147,0.193,0.193));
     vec3 glow=halo*halo*vec3(u.beacon.w,u.sawLight.w,u.loomLight.w);
     color+=paint*night*(vec3(1.27,.86,.412)*glow.x+vec3(1.13,.694,.38)*glow.y+vec3(1.16,.702,.426)*glow.z);
   }
 }
 ${skydome}`
     : ''
 }
`
function wgsl(s) {
  return s
    .replace(/int\(/g, 'i32(')
    .replace(/\*\.(\d)/g, '*0.$1')
    .replace(/(vec[234]|float) (\w+)\s*=/g, 'var $2=')
    .replace(/vec([234])\(/g, 'vec$1f(')
}
const shadow = `
 vec4 lp=u.sunVP*vec4(p,1.0);
 vec2 uv=lp.xy*0.5+vec2(0.5);
 float dep=lp.z*0.5+0.5-${typeof LAND_LIGHTS !== 'undefined' && LAND_LIGHTS ? 'mix(0.0011,0.00019,u.info.y)' : '0.0011'};
`
// Reuse the grain atlas with coordinates taken before skinning. A joint
// carries its textile with it even when the character crosses the globe.
const weave = 'fabricUV'
export function shaders(gpu) {
  if (gpu) {
    const head = `
 struct U {vp:mat4x4f,sunVP:mat4x4f,eye:vec4f,light:vec4f,info:vec4f${typeof LAND_LIGHTS !== 'undefined' && LAND_LIGHTS ? ',lamp:vec4f,coastX:vec4f,coastZ:vec4f,actor:vec4f,pole:vec4f,bones:array<mat4x4f,112>,beacon:vec4f,sawLight:vec4f,loomLight:vec4f' : ''}}
 @group(0) @binding(0) var<uniform> u:U;
 struct Out {@builtin(position) clip:vec4f,@location(0) p:vec3f,@location(1) normal:vec3f,@location(2) paint:vec3f,@location(3) @interpolate(flat) k:f32${typeof LAND_LIGHTS !== 'undefined' && LAND_LIGHTS ? ',@location(4) weave:vec2f' : ''}}
 @vertex fn vs(@location(0) point:vec3f,@location(1) n:vec3f,@location(2) c:vec3f,@location(3) kind:f32)->Out{
 ${wgsl(vertexBody)}
 `
    return {
      depth:
        head +
        `var q=u.sunVP*vec4f(pos,1.0);q.z=(q.z+q.w)*0.5;return Out(q,pos,shadeNormal,dye,surface${typeof LAND_LIGHTS !== 'undefined' && LAND_LIGHTS ? ',' + wgsl(weave) : ''});}
 ${
   civil
     ? `@group(0) @binding(1) var branchMap:texture_2d<f32>;
 @group(0) @binding(2) var leaves:sampler;
 @fragment fn fs(in:Out){
   if(in.k==20.0 || in.k==7.0){
     let coverage=smoothstep(.0,5.0,u.beacon.x-distance(in.p,u.eye.xyz));
     if(coverage<.12 || (in.k==20.0 && textureSampleLevel(branchMap,leaves,in.normal.xy,1.65).a*coverage<.35)){discard;}
   }
 }`
     : ''
 }`,
      scene:
        head +
        `var q=u.vp*vec4f(pos,1.0);q.z=(q.z+q.w)*0.5;return Out(q,pos,shadeNormal,dye,surface${typeof LAND_LIGHTS !== 'undefined' && LAND_LIGHTS ? ',' + wgsl(weave) : ''});}
 @group(0) @binding(1) var shadowMap:texture_depth_2d;
 @group(0) @binding(2) var cmp:sampler_comparison;
${
  typeof LAND_LIGHTS !== 'undefined' && LAND_LIGHTS
    ? `@group(0) @binding(3) var grainMap:texture_2d<f32>;
 @group(0) @binding(4) var grainSampler:sampler;
 fn grainAt(uv:vec2f,lod:f32)->vec4f{return textureSampleLevel(grainMap,grainSampler,uv,lod);}`
    : ''
}
 ${civil ? '@group(0) @binding(5) var fieldMap:texture_2d<f32>; fn fieldAt(uv:vec2f,lod:f32)->vec4f{return textureSampleLevel(fieldMap,grainSampler,uv,lod);} @group(0) @binding(6) var rockMap:texture_2d<f32>; fn rockAt(uv:vec2f,lod:f32)->vec4f{return textureSampleLevel(rockMap,grainSampler,uv,lod);} @group(0) @binding(7) var gardenMap:texture_2d<f32>; fn gardenAt(uv:vec2f,lod:f32)->vec4f{return textureSampleLevel(gardenMap,grainSampler,uv,lod);}' : ''}
 @fragment fn fs(in:Out)->@location(0) vec4f{
 ${civil ? 'let screenXY=in.clip.xy;' : ''}
 let p=in.p;let k=in.k;let normal=in.normal;let paint=in.paint;${typeof LAND_LIGHTS !== 'undefined' && LAND_LIGHTS ? 'let weave=in.weave;' : ''}
 ${wgsl(
   body.replace(
     '@shadow',
     shadow +
       `
 if(u.info.z>0.5 && abs(lp.x)<0.997 && abs(lp.y)<0.997){
   shadow=textureSampleCompareLevel(shadowMap,cmp,vec2(uv.x,1.0-uv.y),dep);
   shadow=mix(1.0,shadow,u.info.z);
 }`,
   ),
 )}
 return vec4f(color,1.0);}`,
    }
  }
  const gl = `#version 300 es
 precision highp float;
 layout(std140) uniform U{mat4 vp;mat4 sunVP;vec4 eye;vec4 light;vec4 info;${typeof LAND_LIGHTS !== 'undefined' && LAND_LIGHTS ? 'vec4 lamp;vec4 coastX;vec4 coastZ;vec4 actor;vec4 pole;mat4 bones[112];vec4 beacon;vec4 sawLight;vec4 loomLight;' : ''}}u;
 `
  const vert =
    gl +
    `layout(location=0) in vec3 point;layout(location=1) in vec3 n;layout(location=2) in vec3 c;layout(location=3) in float kind;
 out vec3 p;out vec3 normal;out vec3 paint;flat out float k;${typeof LAND_LIGHTS !== 'undefined' && LAND_LIGHTS ? 'out vec2 weave;' : ''}
 void main(){${vertexBody}p=pos;normal=shadeNormal;paint=dye;k=surface;${typeof LAND_LIGHTS !== 'undefined' && LAND_LIGHTS ? 'weave=' + weave + ';' : ''}`
  return {
    depth: [
      vert + 'gl_Position=u.sunVP*vec4(pos,1.0);}',
      gl +
        (civil
          ? `in vec3 p;in vec3 normal;flat in float k;uniform highp sampler2D branchMap;
 void main(){
   if(k==20.0 || k==7.0){
     float coverage=smoothstep(.0,5.0,u.beacon.x-distance(p,u.eye.xyz));
     if(coverage<.12 || (k==20.0 && textureLod(branchMap,normal.xy,1.65).a*coverage<.35))discard;
   }
 }`
          : 'void main(){}'),
    ],
    scene: [
      vert + 'gl_Position=u.vp*vec4(pos,1.0);}',
      gl +
        `in vec3 p;in vec3 normal;in vec3 paint;flat in float k;${typeof LAND_LIGHTS !== 'undefined' && LAND_LIGHTS ? 'in vec2 weave;' : ''}
${typeof LAND_LIGHTS !== 'undefined' && LAND_LIGHTS ? 'uniform highp sampler2D grainMap;vec4 grainAt(vec2 uv,float lod){return textureLod(grainMap,uv,lod);}' : ''}
 ${civil ? 'uniform highp sampler2D fieldMap;vec4 fieldAt(vec2 uv,float lod){return textureLod(fieldMap,uv,lod);} uniform highp sampler2D rockMap;vec4 rockAt(vec2 uv,float lod){return textureLod(rockMap,uv,lod);} uniform highp sampler2D gardenMap;vec4 gardenAt(vec2 uv,float lod){return textureLod(gardenMap,uv,lod);}' : ''}
 uniform highp sampler2DShadow shadowMap;out vec4 outputColor;
 void main(){
 ${civil ? 'vec2 screenXY=gl_FragCoord.xy;' : ''}
 ${body.replace(
   '@shadow',
   shadow +
     `
 if(u.info.z>0.5 && abs(lp.x)<0.997 && abs(lp.y)<0.997){
   shadow=mix(1.0,texture(shadowMap,vec3(uv,dep)),u.info.z);
 }`,
 )}
 outputColor=vec4(color,1.0);}`,
    ],
  }
}
