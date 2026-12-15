// Local metres run uphill from the red pennants. One height lattice
// drives the trail, contact, trees and camera. The island keeps its seeds.
field('snowFire',0,2);
const snowPath=t=>-16+4.6*sin(.097*t)*sstepGL(0,14,t);
const snowRise=t=>22.7+22*sstepGL(21,75,t);
const snowRun=t=>snowPath(t)+5.5+1.3*sin(.26*t);
const snowPost={x:snowPath(17)-5.5,z:-136},snowCamp={x:snowPath(81),z:-200};
function alpinePoint(x,t){
  const u=x-snowPath(t),d=abs(u),a=abs(x-snowRun(t));
  const wave=sin(x*.37+t*.17)+.6*cos(t*.52-x*.21)+.29*sin(x*.84+t*.73);
  const wall=sstepGL(8,22,d+2*wave)*sstepGL(0,24,t);
  const summit=sstepGL(93,109,t+2*wave);
  const bank=1-sstepGL(19,32,d+2*wave);
  const flat=1-sstepGL(4,6,hypot(x-snowPost.x,t-17));
  const y=snowRise(t)+wall*(12+5*wave+6*sin(t*.13))+summit*(13+6*wave+12*sin(x*.14))
    +sstepGL(1.3,5,d)*(1-flat)*(t>73?.24:1)*(.64*wave+.3);
  const flow=sstepGL(19,25,t)*(1-sstepGL(68,74,t));
  const bed=mix(y,snowRise(t)-.51+.95*sstepGL(.65,2.3,a),flow*(1-sstepGL(2,3,a)));
  return mix(-9,bed,bank*sstepGL(-6,1,t)*sstepGL(113,107,t));
}
let alpineGrid;
function snowFloor(x,z){
  const t=-119-z;
  if(x< -54||x>=22||t< -6||t>=113)return -30;
  if(!alpineGrid){
    alpineGrid=Float32Array.from({length:77*120},(_,i)=>alpinePoint(i%77-54,floor(i/77)-6));
  }
  const i=floor(x),j=floor(t),k=(j+6)*77+i+54,u=x-i,v=t-j,g=alpineGrid;
  const a=g[k],b=g[k+1],c=g[k+77],d=g[k+78];
  return v>u?a+(c-a)*v+(d-c)*u:a+(b-a)*u+(d-b)*v;
}
function snowPass(scene){
  const soil=material('soil'),water=material('rapids'),snow=0x95b7d5,cedar=0x643b28;
  const group=[],blocks=[];
  let flame,job;
  function block(x,z,r,h,hz){
    const p={x,z,r,top:snowFloor(x,z)+h};
    if(hz){p.hx=r;p.hz=hz}
    blocks.push(p);
  }
  function* build(){
    const g=batch(),b=batch(),r=sequence(6319),shadows=[];
    // Never expose a partially filled height field to collision queries.
    if(!alpineGrid){
      const grid=new Float32Array(77*120);
      for(let i=0;i<grid.length;i++){
        grid[i]=alpinePoint(i%77-54,floor(i/77)-6);
        if(i%1155===1154)yield;
      }
      alpineGrid=grid;
    }
    const height=(x,t)=>snowFloor(x,-119-t);
    const way=(x,y,z)=>{
      b.rod([x,y-.6,z],[x,y+3.1,z],.077,cedar,.052,6,8);
      b.orb(x,y+3.12,z,.107,.132,.107,gold,3);
      b.face([x,y+3,z],[x+.96,y+2.68,z+.16],[x,y+2.35,z],null,0xe04324,17);
      b.lathe(x,y+1.91,z,[[-.19,.14],[.13,.15],[.25,0]],6,0xffb141,18);
    };
    for(let t=3;t<84;t+=8){
      const x=snowPath(t)+(t%16===3?1.97:-1.97);
      way(x,height(x,t),-119-t);
    }
    const {x,z}=snowPost;
    carpentry(b,x,height(x,17),z,.92,0x205369,4);block(x,z,2.89,6,2.35);
    shadows.push([x,z,4]);
    for(let j=0;j<158;j++){
      if(j%32===31)yield;
      const t=5+85*r(),u=(r()<.5?-1:1)*(3.3+21*r()),x=snowPath(t)+u,z=-119-t,y=height(x,t);
      if(y<1||hypot(x-snowPost.x,z+136)<5.1||abs(x-snowRun(t))<2.2||t>72&&abs(u)<8)continue;
      const h=3.1+r()*6.3,c=blend(0x134444,0x326656,r());
      b.rod([x,y-1.3,z],[x,y+.86*h,z],h*.039,cedar,.045,6,8);
      for(let i=0;i<5;i++){
        const w=(.22-i*.033)*h,l=y+h*(.16+i*.159);
        const cap=sstepGL(37,49,y+r()*5);
        for(let a=0;a<9;a++){
          const pt=(n,q,k)=>[x+w*q*cos(n),l+k*h,z+w*q*sin(n)];
          const f=a*TAU/9,d=f+TAU/9;
          const m=pt(f+.36,1+r()*.18,-.04*r());
          b.face(pt(f,.67,.04),m,pt(d,.67,.04),pt(f,.01,.31),
            tint(blend(c,snow,cap*(.42+.58*r())),.86+.06*i+.15*r()),3);
        }
      }
      shadows.push([x,z,h*.26]);block(x,z,h*.033,h*.8);
    }
    // Layered stone shoulders and a narrow meltwater ribbon.
    for(let i=0;i<106;i++){
      if(i%35===34)yield;
      const t=10+r()*83,x=snowPath(t)+(r()<.5?-1:1)*(10+13*r()),z=-119-t,y=height(x,t),w=1+r()*3;
      if(y<2)continue;
      outcrop(b,x,y-w*.6,z,w,w*1.52,w*.89,r()*3,blend(0x455269,0x9a9ca1,r()),r);
      block(x,z,w*.63,w);
    }
    yield;
    const creek=batch();
    for(let t=21;t<=73;t+=.5){
      const x=snowRun(t),z=-119-t,y=snowRise(t)-.22;
      const a=creek.point(x-1.85,y,z,[-1,73-t,.16],5);
      creek.point(x+1.85,y,z,[1,73-t,.16],5);
      if(t>21)creek.quad(a-2,a-1,a+1,a);
      for(const k of [-1,1])if(r()<.42)b.orb(x+1.54*k,y-.11,z,.26,.21,.37,0x687583,14,5);
    }
    const cx=snowCamp.x,cy=snowRise(81),cz=-200;
    for(const k of [-1,1]){
      const a=cx+k*4.6;
      for(const s of [-1,1]){
        b.face([a,cy+2.44,cz-3],[a,cy+2.44,cz+.54],[a+s*1.71,cy-.31,cz+.54],[a+s*1.71,cy-.31,cz-3],k>0?0xc64d24:0xe6ac48,17);
        b.rod([a,cy+2.45,cz+.56],[a+s*2.26,cy-.3,cz+1.66],.023,cedar);
        b.rod([a,cy+2.5,cz+.59],[a+s*1.76,cy-.22,cz+.59],.066,cedar);
      }
      b.face([a,cy+2.4,cz+.5],[a+1.65,cy-.13,cz+.5],[a-1.65,cy-.13,cz+.5],null,0x533832);
      block(a,cz-1.2,1.64,2.43,1.63);shadows.push([a,cz-1,2]);
    }
    const f=batch();
    for(let i=0;i<12;i++){
      const a=i*TAU/12;
      b.orb(cx+.76*cos(a),cy+.09,cz+.76*sin(a),.26,.22,.24,0x525968,14,6);
      f.lathe(.27*cos(a),0,.27*sin(a),[[0,.18],[.44,.14],[.37+r()**2,0,0,.08-.21*cos(a)]],5,i%2?0xff5719:0xffc63a,i%2?17:18);
    }
    for(let i=0;i<4;i++){
      const a=TAU*i/8;
      b.rod([cx-.61*cos(a),cy+.1,cz-.61*sin(a)],[cx+.61*cos(a),cy+.21,cz+.61*sin(a)],.113,cedar);
    }
    yield;
    for(let i=0;i<380;i++){
      const t=3+54*r(),x=snowPath(t)+(i%2?1:-1)*(1.68+r()*3.8),z=-119-t,y=height(x,t);
      if(abs(x-snowRun(t))<1.58)continue;
      for(let j=-1;j<=1;j++){
        const u=x+j*.11;
        b.face([u-.061,y-.12,z],[u+.061,y-.12,z],[u+j*.14,y+.08+.33*r(),z+.063],null,i%13?0x658536:0xed852e,3);
      }
    }
    let row;
    for(let t=-6;t<=113;t++)for(let x=-54;x<=22;x++){
      if(x===-54){
        if(t%10===0)yield;
        row=shadows.filter(a=>abs(-119-t-a[1])<=a[2]*2);
      }
      const y=height(x,t),z=-119-t,d=abs(x-snowPath(t)),v=.49+.24*sin(x*1.2+z)+.23*r();
      const path=1-sstepGL(1,1.89,d+.4*v);
      const white=sstepGL(33,45,y+4*v);
      let c=blend(blend(0x385e37,0x658439,v),snow,white);
      c=blend(c,blend(0x956030,0x708eac,white),path);
      let shade=.88+.18*v;
      for(const [u,w,h] of row){
        if(abs(x-u)>h*3)continue;
        const q=(x-u)/h,l=(z-w)/h;
        shade*=.61+.39*sstepGL(.13,1,hypot((q-.7)*.65,l-.61*q));
      }
      const a=g.point(x,y,z,tint(c,shade),1);
      if(t> -6&&x> -54&&y> -8)g.quad(a-78,a-77,a,a-1);
    }
    const land=g.geometry();
    yield;
    barriers.push(...blocks);
    flame=f.mesh(scene);flame.position.set(cx,cy,cz);
    group.push(flame,object(scene,land,soil),b.mesh(scene),object(scene,creek.geometry(),water));
  }
  return {group,update(p,t){
    const range=hypot(p.x+16,max(0,p.z+116));
    if(range>79){
      if(!job&&!group.length)return;
      job=null;
      for(const m of group){scene.remove(m);renderer.releaseLocal?.(m.geometry);m.geometry.dispose()}
      if(group.length)for(const a of blocks)barriers.splice(barriers.indexOf(a),1);
      blocks.length=group.length=0;flame=alpineGrid=null;return;
    }
    if(!group.length){
      if(!job&&range>=66)return;
      job??=build();
      while(!job.next().done)if(range>39)return;
      job=null;
    }
    flame.visible=purse.snowFire===2;flame.scale.y=.89+.16*sin(t*12)+.11*sin(t*7);
  }};
}
function snowEntry(camp=false){
  place(camp?{x:snowCamp.x,z:-197}: {x:-16,z:-119.6});s.y=surface(s.x,s.z,s.y);pitch=.16;
  followLetter=false;message(camp?'雪线营地': '北岸山口 · 沿红旗去松雪驿');
}
function snowAction(options){
  if(s.z> -127||s.air||s.swimming)return;
  if(abs(s.y-22.7)<2&&distanceTo(snowPost)<6.8)options.unshift(['松雪驿 · '+(purse.snowFire?'喝热茶':'领取火种'),()=>{
    if(!purse.snowFire)exchange({},{snowFire:1});
    s.energy=1;sound.cue('wood');message('顺溪上行 · 把火种带到雪线营地');
  }]);
  if(abs(s.y-44.7)<2&&distanceTo(snowCamp)<4)options.unshift([purse.snowFire===2?'营火 · 休息':'点燃营火',()=>{
    if(!purse.snowFire)return message('火种在山下的松雪驿');
    s.energy=1;
    if(purse.snowFire===2)return message('营火暖身 · 体力恢复');
    exchange({},{snowFire:2});ringBell(3);message('雪线营地 · 已解锁地图直达');
  }]);
}
