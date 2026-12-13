// Shared landmarks for the footpath, the notebook and the camera.
const burrow={x:-41,z:29,title:'旧竹筐'},cups={x:-35,z:34,title:'雨盏花地'};
const lanternSites=['hare','dew','fair'];
function readLanterns(p){
  const n=p.gifts;
  return Number.isInteger(n)&&[0,1,2,3,6,7,15].includes(n)?n:0;
}
function meetWho(key){
  const a=key==='hare'?burrow:key==='dew'?cups:world.fair.trader;
  // Keep the east-end tree behind the shoulder, out of the boom.
  const merchant=key==='fair',garden=key==='dew';
  // Leave room beside both central lamp posts, including the instant
  // they first appear while the traveller is already at the trading spot.
  const stand=a.x> -30.45?max(a.x-1.39,-31.16):min(a.x-.9,-32.02);
  const side=merchant?stand-a.x:garden?-1.15:-.59;
  place({x:a.x+side,z:a.z-(merchant?1.86:garden?1.8:1.53)});
  yaw=merchant?.156:garden?.098:0;
  pitch=merchant?.139:garden?.34:.294;followLetter=false;notice=0;hud();
}
function inLane(){
  return abs(s.x+35)<10.4&&abs(s.z-30.6)<6.34&&!s.air&&!s.swimming&&!s.climb&&!s.vault&&
    guide<0&&abs(s.y-bed(s.x,s.z))<.38;
}
function fadingRain(){return world.climate.mode==='clear'&&uniforms.weather.value.x>.11}
function laneAction(){
  const {trader,open,still}=world.fair,g=save.gifts;
  const close=(a,r)=>hypot(s.x-a.x,s.z-a.z)<r;
  if(close(burrow,2.48)&&!(g&1))return '抬起竹筐';
  if(close(cups,2.65)){
    if(!(g&2)&&open>.82&&uniforms.weather.value.x<.15)return '收集花露';
    if(world.climate.passing||fadingRain())return '';
    if(uniforms.weather.value.x>.15)return '等雨停 · 转晴';
    if(!(g&2))return world.fair.season>0?'':'等一场雨';
    if(!dusk)return '守花到黄昏';
    if(still>=2.2&&s.motion<.08&&!(g&4))return '记下月蛾翅纹';
  }
  if(close(trader,2.95))return '交谈 · 阿绫';
  return '';
}
function laneHint(){
  const g=save.gifts,f=world.fair;
  if(hypot(s.x-cups.x,s.z-cups.z)<3.1){
    if(world.climate.passing||uniforms.weather.value.x>.15)return '雨盏花 · 候雨初歇';
    if(!(g&2))return '雨盏花 · 雨后盛开';
    if(!dusk)return '月蛾 · 黄昏来访';
    if(!(g&4))return f.still>=2.2?'月蛾 · 停翅':'月蛾 · 停步静候';
  }
  if(g===15)return dusk?'风车村 · 灯市':'风车村 · 日暮亮灯';
  if(g===7)return '村南 · 寻找阿绫';
  return '村南见闻　'+((g&1)+((g>>1)&1)+((g>>2)&1))+' / 3';
}
function remember(bit){
  if(save.gifts&bit)return;
  save.gifts|=bit;write();s.ring=1;
  world.chime.strike({...s,ink:bit===1?0xff9945:0x85ffe8},s.time);
  ringBell(bit===8?3:bit===4?2:bit-1);
}
function roadside(text){
  const f=world.fair;
  switch(text){
    case '抬起竹筐':
      remember(1);f.released=s.time;message('小兔自由了 · 去找阿绫');break;
    case '等一场雨':world.climate.shower();message('雨过之后，留意花心');break;
    case '等雨停 · 转晴':el('clear').click();break;
    case '收集花露':remember(2);message('花露会引来黄昏的月蛾');break;
    case '守花到黄昏':el('dusk').click();break;
    case '记下月蛾翅纹':remember(4);message('翅纹已收入手记');break;
    case '交谈 · 阿绫':chat(f.trader);break;
  }
}
function barter(close){
  const g=save.gifts,ready=g===7,done=g===15;
  label('speaker','阿绫 · 行脚商');
  label('words',done?'瞧，这些灯上都是你描下的翅纹。今晚再放一回流萤吧。':
    ready?'小兔也回来了！用花露把翅纹染在灯绢上，换我这几篓灯，咱们一起挂起来吧？':
    !(g&1)?'我的竹筐滚到小路西头去了。刚才听到沙沙响，里面好像藏着小家伙。':
    !(g&2)?'谢谢你救了小兔。下过雨，南坡的花能接住露水。那是给灯绢染色的好材料。':
    '带着花露，到黄昏的花地站一会儿。月蛾怕脚步声，等它落下，再描一张翅纹给我。');
  label('reply',ready?'换灯 · 点亮灯市':done?'再放流萤':'记住了');
  el('later').hidden=!(ready||done);
  el('reply').onclick=()=>{
    close();
    if(ready||done){
      if(!dusk)el('dusk').click();
      if(ready)remember(8);else ringBell(3);
      world.fair.festival=s.time;message(ready?'灯市开了 · 日暮再会':'流萤随风升起');
    }
    hud();
  };
}
function laneBook(close){
  const g=save.gifts;
  label('laneTitle',g===15?'村南见闻　✧ 灯市已开':'村南见闻　'+((g&1)+((g>>1)&1)+((g>>2)&1))+' / 3');
  label('news',g===15?'入暮后，阿绫会在路边等你一起放流萤。':
    g===7?'去路上找阿绫，用花露和翅纹换一场灯市。':'小路西头传来窸窣声。南坡雨后会开花，带着花露等到黄昏，静候月蛾。');
  label('notes',[1,2,4].map((bit,i)=>(g&bit?'✓ ':'◇ ')+['救出小兔','雨盏花露','月蛾翅纹'][i]).join('　'));
  for(const key of lanternSites)el(key).onclick=()=>{meetWho(key);close()};
  el('toLane').onclick=()=>{
    const a=!(g&1)?burrow:g<7?cups:world.fair.trader;
    stopTrail();walkingTo=a;followLetter=false;
    yaw=Math.atan2(a.x-s.x,s.z-a.z);close();hud();
  };
}

// The basket rolls off its rim. The occupied area is open on the front
// so that the ears and the change in posture can be seen at ground level.
function willow(scene){
  const b=batch(),r=.72;
  for(let j=0;j<32;j++){
    const a=TAU*j/32;
    const point=(u,h,d)=>[d*sin(u),h,d*cos(u)];
    const wood=j%2?0xb75f25:0xe79c46;
    if(j<5||j>27)continue;
    b.rod(point(a,0,r),point(a,.79,.5),.036,wood,.031);
    for(let k=0;k<7;k++){
      const h=.06+.117*k,d=r-.26*h+.028*cos(PI*(j+k));
      b.rod(point(a,h,d),point(a+TAU/32,h,2*(r-.26*h)-d),.035,k%3?wood:0x854327);
    }
  }
  b.lathe(0,0,0,[[.76,.543],[.84,.54],[.86,0]],28,0xbd6c30,8);
  b.lathe(0,0,0,[[.72,.554],[.78,.55]],28,jade);
  for(const d of [-1,1]){
    b.rod([d*.59,-.09,.4],[d*.417,.81,.3],.046,bronze);
    b.orb(d*.423,.74,.32,.055,.054,.048,gold,3);
  }
  const m=b.mesh(scene);
  m.position.set(burrow.x,bed(burrow.x,burrow.z),burrow.z);
  return m;
}
function dewGarden(scene){
  const bush=batch(),flowers=batch(),drops=batch(),{x,z}=cups,y=bed(x,z);
  const rng=sequence(612);
  for(let j=0;j<16;j++){
    const a=j*2.4,d=.37*Math.sqrt(j),u=d*cos(a),w=d*sin(a);
    const h=bed(x+u,z+w)-y;
    wildBloom(flowers,u,h,w,2,j%3?0x57cce8:0xc2a1ff,j?.31+.27*rng():.84);
    for(let k=0;k<6;k++){
      const p=a+k*PI/3;
      const pt=(d,r,t)=>[u+d*sin(p)+r*cos(p),h+t,w+d*cos(p)-r*sin(p)];
      bush.face(pt(0,0,-.07),pt(.25,-.09,.13),pt(.4,0,.24+rng()*.19),pt(.25,.09,.13),k%2?0x29684d:0x629d34,3);
    }
  }
  for(let i=0;i<25;i++){
    const a=2.4*i,r=i?.35+.9*abs(sin(i)):.01,d=i?.025:.087;
    drops.orb(r*sin(a),i?.54+.042*i:1.12,r*cos(a),d,d*1.26,d,0xafffff,4,7);
  }
  const leaves=bush.mesh(scene),petals=flowers.mesh(scene),mist=drops.mesh(scene);
  for(const m of [leaves,petals,mist])m.position.set(x,y,z);
  return (near,t,open)=>{
    leaves.visible=near;petals.visible=near&&open>.01;mist.visible=near&&open>.72&&!(save.gifts&2);
    petals.scale.y=open;petals.position.y=y-.24*(1-open);
    mist.rotation.y=t*.61;mist.position.y=y+.044*sin(3*t);
  };
}
function moonMoth(scene){
  const {root,part,finish}=animalRig(scene);
  const mint=0x9affe0,navy=0x144b61;
  const thorax=part(root,0,0,0,b=>{
    b.orb(0,0,0,.054,.154,.047,0xffe9c8,4,10);
    b.orb(0,.116,0,.063,.067,.054,ivory,3,9);
    for(const d of [-1,1]){
      b.orb(.043*d,.127,.03,.024,.029,.028,navy,3);
      b.rod([.02*d,.146,0],[.124*d,.241,0],.011,gold,.002);
    }
  });
  const wings=[-1,1].map(s=>part(thorax,.032*s,.046,0,b=>{
    const point=(x,y,z=0)=>[s*x,y,z];
    const outline=[[0,.03],[.133,.136],[.37,.21],[.472,.182],[.392,.033],[.31,-.051],
      [.356,-.124],[.31,-.188],[.284,-.36],[.213,-.23],[.16,-.195],[.058,-.17],[0,-.08]];
    for(let j=1;j<outline.length;j++){
      const edge=(i,d)=>point(outline[i][0]*d,outline[i][1]*d,.048*d);
      b.face(point(0,0),edge(j-1,.91),edge(j,.91),null,j%2?mint:0x53d8cd,4);
      b.face(edge(j-1,.91),edge(j-1,1),edge(j,1),edge(j,.91),navy,3);
      b.rod(point(0,0),edge(j,1),.004,j%3?gold:jade,.0018,4,4);
    }
    for(const [x,y,r] of [[.247,.053,.063],[.21,-.114,.048]]){
      b.orb(...point(x,y,.044),r,r,.023,navy,3,10);
      b.orb(...point(x,y,.061),r*.62,r*.62,.011,gold,4,9);
      b.orb(...point(x-.009,y+.007,.07),r*.34,r*.34,.008,ivory,4,8);
    }
  }));
  const {mesh,skin}=finish(1);
  const a={mesh,title:'月蛾',face:PI,size:1};
  a.update=(t,visible,still)=>{
    mesh.visible=visible;
    if(!visible)return;
    const flight=1-sstepGL(.12,2.2,still);
    const r=.075+1.34*flight;
    a.x=cups.x+r*cos(2.2*t);
    a.z=cups.z+.15+r*sin(t*1.27);
    a.y=bed(cups.x,cups.z)+1.28+.063*sin(t*3.5)+flight*(.92+.43*sin(t*2.1));
    mesh.position.set(a.x,a.y,a.z);
    mesh.rotation.set(-.26-.41*flight,.31*sin(t*1.6),.115*cos(t*2.1));
    for(let j=0;j<2;j++)wings[j].rotation.y=(j?1:-1)*(.27+.19*sin(t*4)+flight*.954*sin(t*22));
    skin();
  };
  return a;
}
function lanternWalk(scene){
  const b=batch(),day=batch(),lit=batch(),floaters=batch(),posts=[];
  const dye=[0xff6335,0xffb938,0x28cdc7,0xff9360];
  for(let k=0;k<3;k++){
    const x=-39+4.9*k,z=29.58-.47*k;
    const post=(u,y)=>[x+u,y,z];
    const top=bed(x,z)+4.06-.29*k;
    for(const s of [-1,1]){
      const y=bed(x+2.52*s,z);
      const pole={x:x+2.52*s,z,r:.055,bottom:Infinity,top:top+.23};
      posts.push(pole);barriers.push(pole);
      b.rod(post(2.52*s,y-.35),post(2.52*s,top+.18),.055,bronze,.049,8,8);
      b.orb(...post(2.52*s,top+.21),.081,.156,.081,gold,3);
    }
    const pin=u=>post(u,top-.68+.107*u*u);
    for(let i=0;i<20;i++)b.rod(pin(i*.252-2.52),pin((i+1)*.252-2.52),.016,bronze);
    for(let j=-3;j<=3;j++){
      const [u,h,w]=pin(.69*j),y=h-.37-.096*cos(2*j+k);
      b.rod([u,h,w],[u,y+.22,w],.012,gold);
      const c=dye[(j+3+k)%4];
      for(const g of [day,lit]){
        g.lathe(u,y,w,[[-.235,.123],[-.176,.183],[-.09,.215],[.08,.215],[.169,.186],[.23,.12]],12,c,g===day?3:4);
        for(const d of [-1,1])g.lathe(u,y+.23*d,w,[[-.024,.142],[.025,.141]],12,gold,3);
        for(let n=0;n<6;n++){
          const a=n*PI/3;
          g.orb(u+.211*sin(a),y,w+.211*cos(a),.032,.086,.032,ivory,4,4);
        }
        g.rod([u,y-.26,w],[u,y-.435,w],.015,c,.044,6,4);
      }
    }
  }
  for(let i=0;i<108;i++){
    const a=i*2.4,r=1.2+4.19*abs(sin(i));
    floaters.orb(r*cos(a),i*.044,r*sin(a)*.54,.024,.047,.024,i%2?gold:ivory,4,4);
  }
  const frame=b.mesh(scene),paper=day.mesh(scene),glow=lit.mesh(scene),flies=floaters.mesh(scene);
  // Exchange paper for illuminated silk, never draw coincident hulls.
  frame.visible=false;
  return (visible,t,start)=>{
    if(frame.visible!==visible)for(const a of posts)a.bottom=visible?bed(a.x,a.z)-.4:Infinity;
    frame.visible=visible;
    glow.visible=visible&&uniforms.evening.value>.42;
    paper.visible=visible&&!glow.visible;
    flies.visible=glow.visible&&t-start<14;
    flies.rotation.y=.57*(t-start);
    flies.position.set(-34,3.34+(t-start)*.49,29);
  };
}
function silkTrader(scene){
  const rig=makeTraveller(scene,bed,1,false,true);
  const a={x:-31.6,z:27.48,y:bed(-31.6,27.48),face:PI,title:'阿绫',phase:0,motion:0,time:0,
    wave:0,glance:0,land:0,ring:0,bank:0,mesh:rig.mesh};
  let age=0,last=-1,met=false,welcome=0;
  a.update=(p,t,dt,near)=>{
    const dist=hypot(a.x-p.x,a.z-p.z,a.y-p.y);
    const greet=dist<(met?3.53:3.04);
    if(greet&&!met)welcome=2.25;
    met=greet;welcome=max(0,welcome-dt);
    if(!greet)age+=dt;
    const x=-31.6+3.48*sin(.347*age),dx=x-a.x;
    a.x=x;a.z=27.48-.184*(x+31.6);a.y=bed(a.x,a.z);
    a.phase+=abs(dx)*5.2;
    a.mesh.visible=near;
    if(!near){last=-1;rig.contact.visible=false;return}
    const dir=greet?bearing(a,p):cos(.347*age)>0?1.39:1.39-PI;
    a.face=steer(a.face,dir,dt*6.8);
    a.motion+=(min(1,abs(dx)/max(.001,dt))-a.motion)*(1-exp(-dt*9));
    a.wave=sstepGL(0,.41,welcome)*sstepGL(2.25,1.86,welcome);
    a.time=t;
    if(dist>11&&t-last<.09)return;
    rig.pose(a,last<0?1:t-last);last=t;
  };
  return a;
}
function makeFair(scene){
  const {x,z}=burrow,rabbits=warren(scene,x,z,x-1,z-1,[[0,0,1.24,0xffce90]]);
  const rabbit=rabbits.rabbits[0],basket=willow(scene),garden=dewGarden(scene);
  const rim={x,z,r:.59,top:bed(x,z)+.86,bottom:Infinity};
  barriers.push(rim);
  const lights=lanternWalk(scene),moth=moonMoth(scene),trader=silkTrader(scene);
  const f={trader,rabbit,rabbits,moth,basket,festival:-30,released:-30,still:0,open:0,season:0};
  let soaked=false;
  f.reset=()=>{
    f.open=f.still=f.season=0;soaked=false;f.festival=f.released=-30;
    rabbit.penned=true;
  };
  f.update=(p,t,dt)=>{
    const {x:rain,z:wet}=uniforms.weather.value;
    if(rain>.46&&wet>.25)soaked=true;
    if(soaked&&rain<.135){f.season=90;soaked=false}
    f.season=max(0,f.season-dt);
    const blooming=rain<.15&&(f.season>0||dusk&&(save.gifts&2));
    f.open=clamp(f.open+dt*(blooming?1.4:-1.6),0,1);
    const near=abs(p.x+35)<20&&abs(p.z-31)<19&&p.y<19;
    trader.update(p,t,dt,near);
    if(!near&&f.away)return;
    if(!near)f.still=0;
    f.away=!near;
    const free=save.gifts&1;
    const q=sstepGL(0,.74,t-f.released);
    rim.bottom=near&&!free?bed(x,z)-.45:Infinity;
    basket.visible=near&&(!free||q<1);
    basket.rotation.z=free?q*1.38:0;
    basket.position.set(x-(free?1.18*q:0),bed(x,z)+(free?.91*sin(q*PI):0),z);
    if(free)basket.scale.setScalar(1-sstepGL(.72,1,q));else basket.scale.setScalar(1);
    rabbit.penned=!free||q<.48;
    if(rabbit.penned){
      rabbit.x=x;rabbit.z=z;rabbit.face=PI;rabbit.lift=0;
    }
    if(near)rabbits.update(p,t,dt,rain);else rabbits.mesh.visible=false;
    garden(near,t,f.open);
    const flight=near&&dusk&&rain<.15&&!!(save.gifts&2);
    const quiet=hypot(p.x-cups.x,p.z-cups.z)<2.65&&p.motion<.08&&!p.air&&!p.swimming;
    f.still=flight&&quiet?min(3,f.still+dt):max(0,f.still-5*dt);
    moth.update(t,flight,f.still);
    lights(near&&save.gifts===15,t,f.festival);
  };
  return f;
}
