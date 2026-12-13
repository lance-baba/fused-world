// A traversable sill, two ledges and a suspended deck. Coordinates in metres,
// measured from the southern apron. Forward is local -Z.
const ridgeX=76,ridgeZ=75,apron=19.72;
const sills=[
  {at:3.18,h:.83,width:1.66,label:'撑越倒木',low:true},
  {at:6.65,h:1.81,width:2.16,label:'攀上岩台'},
  {at:15.26,h:3.45,width:2.28,label:'翻上崖顶'}
];
const ridgeGoal={x:ridgeX,z:ridgeZ-18.36,title:'风绳岭'};
const bridge={dip:0,velocity:0};
const deckY=d=>apron+sills[1].h-(.163+bridge.dip)*sin(PI*clamp((d-9.28)/4.41,0,1));
function belowDeck(x,z,y){
  const d=ridgeZ-z;
  return abs(x-ridgeX)<1.01&&d>=9.28&&d<13.69&&y<deckY(d)-1.96;
}
function ridgeHeight(x,z,y=Infinity){
  const u=abs(x-ridgeX),d=ridgeZ-z;
  if(u>3||d< -1.43||d>20.5)return -Infinity;
  if(d<6.65){
    if(u<sills[0].width&&abs(d-3.18)<.204)return apron+.83;
    return u<=2.07?apron:-Infinity;
  }
  if(d<9.28)return u<=2.16?apron+1.81:-Infinity;
  if(d<13.69)return u<=1.01&&!belowDeck(x,z,y)?deckY(d):-Infinity;
  if(d<15.26)return u<=1.68?apron+1.81:-Infinity;
  return u<2.28?apron+3.45:-Infinity;
}
function enterRidge(){
  place({x:ridgeX,z:ridgeZ-3.6});s.y=apron;
  followLetter=false;pitch=.157;hud();
}
function onRidge(){
  return !s.air&&!s.swimming&&!s.climb&&abs(s.y-ridgeHeight(s.x,s.z))<.16;
}
function obstacle(facing=true){
  if(!onRidge())return;
  const u=abs(s.x-ridgeX),d=ridgeZ-s.z;
  for(const a of sills){
    const gap=a.low?abs(a.at-d):a.at-d;
    if(facing&&cos(s.face)*(a.at-d)<=0)continue;
    if(u<a.width-.4&&gap>.17&&gap<1.12&&s.y+.51<apron+a.h)return a;
  }
}
function beginCross(a){
  const near=abs(s.x-ridgeX);
  if(!a||near>=a.width-.4||s.energy<.07)return false;
  s.vault={a,dir:s.z<ridgeZ-a.at?-1:1,u:0,start:s.z,ground:s.y,lip:ridgeZ-a.at,top:apron+a.h};
  s.braced=s.running=s.climb=false;s.bank=0;s.ring=0;
  return true;
}
// Move feet first under the sill, pause on the hands, then plant the lead
// foot. All stages advance on the movement clock, including slow devices.
function crossStep(dt){
  const v=s.vault,{a,lip,top,ground}=v,low=a.low;
  const t=v.u=min(1,v.u+dt/(low?.79:1.32)),ease=(a,b)=>sstepGL(a,b,t);
  s.land=0;s.motion=.83;
  s.face=steer(s.face,v.dir===1?0:PI,dt*18);
  const reach=low?.625:.425;
  let gap=mix(abs(v.start-lip),reach,ease(0,.234));
  if(low){
    gap-=1.63*ease(.365,.956);
    s.y=ground+.2*ease(.05,.28)+.69*ease(.26,.56)-.89*ease(.66,.97);
  }else{
    gap-=.069*ease(.29,.56)+1.014*ease(.62,.96);
    s.y=mix(ground,top-1.416,ease(.05,.247))+.676*ease(.26,.54)+.562*ease(.54,.68)+.178*ease(.72,.94);
  }
  s.z=lip+gap*v.dir;
  s.energy=max(0,s.energy-dt*(low?.039:.052));
  if(t>=.95&&!v.hit){v.hit=true;sound.cue(low?'wood':'stone')}
  if(t>=1){
    s.vault=null;s.y=surface(s.x,s.z,s.y);s.land=low?.36:.19;s.phase=0;legs=0;
    if(a===sills[2])message('风绳岭 · 向前敲响山铃');
  }
}
function deckStep(dt){
  if(abs(s.x-ridgeX)>9&&abs(bridge.velocity)+abs(bridge.dip)<.00001)return;
  const d=ridgeZ-s.z,weight=abs(s.x-ridgeX)<1.02&&d>9.28&&d<13.69&&!s.air&&abs(s.y-deckY(d))<.22?
    sin(PI*(d-9.28)/4.41)*(.146+.047*cos(s.phase*2)+.08*s.land):0;
  bridge.velocity+=((weight-bridge.dip)*118-bridge.velocity*8.6)*dt;
  bridge.dip=clamp(bridge.dip+dt*bridge.velocity,-.09,.25);
}
function ridgeScene(scene){
  const rock=batch(),props=batch(),deck=batch(),r=sequence(15467);
  const X=ridgeX,Z=ridgeZ,H=apron;
  const stoneInk=0x72777a,wood=0x955634,cord=0xd6a660,red=0xce3b22;
  function pad(lo,hi,w,h){
    const z=Z-(lo+hi)*.5,y=H+h,d=hi-lo;
    rock.box(X,y-6.06,z,w*2-.1,11.8,d-.12,stoneInk,0,14);
    rock.box(X,y-.112,z,w*2,.224,d,0xb8a880,0,14);
    for(const k of [-1,1]){
      const x=X+k*w;
      for(let j=0;j<d-.2;j+=.92){
        const a=Z-lo-j-.47,base=bed(x,a);
        rock.lathe(x-k*.11,base-.85,a,[[-.42,.71],[.71,.78],[y-base+.33,.39],[y-base+.79,.25]],6,
          blend(0x485466,0x898778,r()),14);
        props.orb(x,y-.054,a,.28,.11,.56,blend(0x517037,0xb2bb41,r()),2,5);
        if(j>1&&r()<.62){
          const l=r()*1.52+.75;
          props.rod([x+k*.2,y-.12,a],[x+k*.35,y-l,a],.035,0x49603a,.016,4);
          for(let i=0;i<8;i++)props.orb(x+k*(.24+.017*i),y-.18-i*l*.11,a+.071*sin(i*4),.069,.136,.113,i%2?0x779c39:0x96a63a,2,4);
        }
      }
    }
    for(let j=0;j<9;j++){
      const x=X+(j-4)*(2*w-.34)/9;
      props.box(x,y-.147,Z-lo+.018,.166,.081,.045,j%2?jade:gold,0,3);
    }
    for(const k of [-1,1])for(let i=0;i<2;i++)
      props.box(X+k*.155,y+.008,Z-lo-.67-i*.31,.45,.014,.089,ivory,-k*.61,4);
  }
  pad(-1.43,6.65,2.07,0);pad(6.65,9.28,2.16,1.81);
  pad(13.69,15.26,1.68,1.81);pad(15.26,20.5,2.28,3.45);
  // Timber sill with concentric end grain and paired rope bindings.
  const logZ=Z-3.18;
  rock.rod([X-1.66,H+.62,logZ],[X+1.66,H+.62,logZ],.21,wood,.21,13,8);
  for(const k of [-1,1]){
    const x=X+k*1.32;
    props.box(x,H+.31,logZ,.29,.74,.36,0x674537,0,8);
    for(let i=0;i<6;i++){
      const u=x+i*.039-.097;
      props.rod([u,H+.62,logZ],[u+.033,H+.62,logZ],.226,i===2?red:cord,.226,12);
    }
    for(let j=0;j<4;j++){
      const u=X+k*(1.66+j*.006);
      props.rod([u,H+.62,logZ],[u+.005*k,H+.62,logZ],.209-j*.047,j%2?wood:cord,.207-j*.047,12);
    }
    for(const l of [9.28,13.69]){
      const px=X+k*.987;
      rock.rod([px,H+1.14,Z-l],[px,H+2.92,Z-l],.094,wood,.087,7,8);
      props.orb(px,H+2.95,Z-l,.108,.147,.108,gold,3);
      for(let i=0;i<3;i++)props.rod([px,H+2.51+i*.058,Z-l],[px,H+2.56+i*.058,Z-l],.103,i?cord:red);
      barriers.push({x:px,z:Z-l,r:.085,bottom:H+1.37,top:H+2.92});
    }
  }
  for(let i=0;i<19;i++){
    const a=9.28+4.41*i/19,b=9.28+4.41*(i+1)/19;
    deck.box(X,H+1.748,Z-(a+b)*.5,2.02,.124,b-a-.014,blend(0x743a22,0xca8745,r()),.009*sin(38*i),8);
    for(const k of [-1,1]){
      const x=X+k*.984;
      for(const y of [H+1.74,H+2.61])
        deck.rod([x,y,Z-a],[x,y,Z-b],.035,cord,.035,5);
      if(i%3===1)deck.rod([x,H+1.74,Z-a],[x,H+2.61,Z-a],.021,cord,.022,4);
    }
  }
  const bell=batch(),z=Z-19.45,y=H+3.45;
  for(const k of [-1,1]){
    const x=X+k*1.36;
    rock.lathe(x,y,z,[[-.22,.37],[.23,.41],[.39,.24],[2.46,.153],[2.83,.23],[3,.019]],8,jade);
    for(const q of [.47,2.03,2.37])props.box(x,y+q,z,.484,.074,.49,gold,0,3);
    barriers.push({x,z,r:.224,bottom:y-.12,top:y+3});
    props.face([x-.156,y+2.26,z+.212],[x+.156,y+2.26,z+.212],[x+.14,y+1.12,z+.27],[x-.14,y+1.3,z+.27],red,2);
  }
  rock.box(X,y+2.62,z,3.62,.196,.414,wood,0,8);
  props.box(X,y+2.756,z,3.74,.076,.476,gold,0,3);
  bell.ring(0,-.17,0,.147,.041,gold,3,12);
  bell.lathe(0,0,0,[[-.98,.494],[-.89,.451],[-.48,.32],[-.34,.24],[-.32,0]],16,bronze,3);
  for(const [v,w] of [[-.92,.49],[-.53,.363]])bell.lathe(0,v,0,[[0,w],[.064,w-.021]],16,gold,3);
  bell.rod([0,-.59,0],[0,-1.69,0],.035,red);bell.orb(0,-1.51,0,.106,.18,.106,0xaaf9df,4);
  const frame=rock.mesh(scene),trim=props.mesh(scene),rope=deck.mesh(scene),gong=bell.mesh(scene);
  gong.position.set(X,y+2.56,z);
  const position=rope.geometry.attributes.position,rest=position.array.slice(),load=new Float32Array(position.count);
  for(let i=0;i<position.count;i++)load[i]=sin(PI*clamp((Z-position.getZ(i)-9.28)/4.41,0,1));
  let last=Infinity;
  return {frame,hit:-10,update(p,t){
    const distance=hypot(p.x-X,p.z-Z+10);
    trim.visible=rope.visible=gong.visible=distance<66;frame.visible=distance<146;
    if(!rope.visible)return;
    gong.rotation.z=.042*sin(2*t)+.68*exp(-2*(t-this.hit))*sin(10*(t-this.hit));
    if(abs(last-bridge.dip)<.0001)return;
    last=bridge.dip;
    for(let i=0;i<position.count;i++)position.setY(i,rest[3*i+1]-(.163+last)*load[i]);
    position.needsUpdate=true;
  }};
}
