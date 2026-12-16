// The grotto is still open to casual divers. Only a commissioned
// recovery consumes air. Buoys and masonry use the existing lake pass.
field('twin');field('tank',0,2);field('relics');
item('disc','沉星盘',55);
const seals=[
  {x:5.6,z:-24.7,y:-9.38,title:'南门 · 霞纹'},
  {x:5.6,z:-35.6,y:-9.22,title:'北门 · 金纹'},
  {x:6.5,z:-41.6,y:-8.86,title:'沉星祭坛'}
];
const springs=[{x:2.25,z:-38.42,y:-8.95,title:'西泉'},{x:10,z:-38.42,y:-8.95,title:'东泉'}];
let sanctuary;
const recovery=chapter('沉没的文明','潜水 · 遗物',()=>{
  note('穿过石窟寻找两道纹印，在北侧祭坛取回星盘，出水后才能入账。贴近光环中心，再点交互。洞内上浮会先离开石窟。');
  note('气囊 '+(65+25*purse.tank)+' 秒　·　已带回 '+purse.relics+' 枚。缺氧会自动浮起并放下本次遗物。自由潜水不限时。');
  note('北门开启后可选双泉支路。白珠脉动时对准绿区取珠，也可以耗掉这处泉补气。星盘优先，额外雾珠需预留空位。双珠出水 '+purse.twin+' 次，首次后支路耗气降低。');
  if(trip?.id!==recovery){
    entry('潜入 · 鱼影石窟南口',()=>travel(salvage),'on');
    if(purse.tank<2){
      entry('升级气囊 · 1 雾珠 + 5 币',()=>trade({pearl:-1,coins:-5},'气囊已加固',{tank:purse.tank+1}));
      entry('升级气囊 · 2 晶砂 + 10 币',()=>trade({sand:-2,coins:-10},'气囊已加固',{tank:purse.tank+1}));
    }
  }
});
function ancientCourt(){
  const mat=material('benthos');
  function stone(g){
    const m=object(scene,g.geometry(),mat);m.layers.set(4);m.frustumCulled=false;
    return m;
  }
  const g=batch();
  for(const [i,a] of seals.entries()){
    for(const side of [-1,1]){
      const x=a.x+side*(i===2?2.6:2.3),z=a.z;
      const h=a.y+(i===2?2.8:.46);
      g.lathe(x,h,z,[[-7,.57],[-.74,.38],[-.47,.54],[-.18,.37],[0,.64],[.16,.66]],7,0x748b95,4);
      g.ring(x,h-.6,z+.42,.28,.057,0x67c6ac,5,16);
      if(i===2){
        g.box(x,h+.35,z,1.62,.38,1.63,0x756951,0,4);
        g.rod([x,h+.19,z],[a.x,h+.88,z],.42,0x8da7ad,.36,7,4);
        g.lathe(x,h+.54,z,[[0,.23],[.62,.18],[1.2,0]],5,0x37dacc,5);
      }
    }
    if(i===2){
      g.lathe(a.x,a.y,a.z,[[-6,1.13],[-1.44,1.03],[-1.19,1.32],[-1.07,1.34],[-1.06,0]],12,0x7e8f89,4);
      g.ring(a.x,a.y+1.92,a.z,.71,.08,0xffbf4b,5,24);
    }
  }
  // Broken stone ribs, luminous nacre and branching coral. The outline
  // is rooted in the ruin, leaving the swimming lane clear.
  for(const [j,a] of seals.entries())for(const side of [-1,1]){
    const x=a.x+side*1.64;
    for(let i=0;i<6;i++){
      const u=x+side*i*.115,z=a.z+.37*cos(i*2),y=a.y-1.12;
      const v=[u,y+.27+.41*sin(i*.69),z];
      const c=i%2?0xd87b55:0x7ab799;
      g.rod([x,y-.78,z],v,.057,c,.023,5,4);
      for(const dir of [-1,1]){
        const bud=[u+.12*dir,v[1]+.18,z+.08*dir];
        g.rod(v,bud,.032,c,.012,4,4);
        g.orb(...bud,.03,.049,.03,0x49e6ac,5,4);
      }
    }
    const p=(t,d,z)=>[a.x+side*cos(t)*d,a.y+sin(t)*d,a.z+z];
    for(let k=0;k<12;k++){
      const t=-1.36+k*.21;
      g.face(p(t,1.42,0),p(t+.196,1.42,0),p(t+.196,1.61,.08),p(t,1.61,.08),0x578289,4);
      g.face(p(t,1.42,0),p(t+.196,1.42,0),p(t+.196,1.42,-.33),p(t,1.42,-.33),0x395269,4);
    }
  }
  const lights=seals.map((a,i)=>{
    const h=batch(),c=[0xf8996b,0xffc046,0x34ffe4][i];
    const p=(t,d,z)=>[a.x+d*cos(t),a.y+d*sin(t),a.z+z];
    for(let j=0;j<12;j++){
      const f=j*TAU/12;
      for(let k=0;k<5;k++){
        const u=f+k*.097,v=u+.097;
        const w=n=>1.16+.089*sin(n*PI/5);
        h.face(p(u,1.14,0),p(v,1.14,0),p(v,w(k+1),.05),p(u,w(k),.05),j%3?0x33cec0:c,5);
      }
      const t=f+.24;
      h.face(p(t-.115,1.28,.04),p(t,1.41,.12),p(t+.115,1.28,.04),p(t,1.23,.06),0x387d88,4);
      h.orb(...p(t,1.326,.157),.043,.049,.056,c,5,5);
    }
    const start=h.count();
    for(let k=0;k<16;k++){
      const t=k*2.4,v=.018+.018*(k%3);
      h.orb(...p(t,1+.08*cos(k),.2),v,v,v,k%4?0x64ffee:c,5,4);
    }
    const m=stone(h),position=m.geometry.attributes.position;
    const offset=start*3,base=position.array.slice(offset);
    position.liveStart=offset*4;
    m.drift=t=>{
      for(let i=0;i<base.length;i+=3){
        const q=t*1.6+floor(i/60);
        position.array[offset+i]=base[i]+.07*cos(q);
        position.array[offset+i+1]=base[i+1]+.17*sin(q);
        position.array[offset+i+2]=base[i+2]+.14*cos(q*1.4);
      }
      position.clearUpdateRanges();position.addUpdateRange(offset,base.length);position.needsUpdate=true;
    };
    return m;
  });
  const pools=springs.map(a=>{
    const h=batch();
    h.lathe(a.x,a.y,a.z,[[-6,.33],[-.65,.41],[-.43,.77],[-.26,.71]],7,0x518787,4);
    for(let i=0;i<8;i++){
      const u=i*PI/4;
      h.orb(a.x+.55*sin(u),a.y-.21,a.z+.55*cos(u),.15,.26,.15,0x86e0cf,5);
    }
    h.orb(a.x,a.y+.17,a.z,.29,.29,.29,0xfff5dc,5);
    for(let j=0;j<9;j++){
      const u=j*TAU/9;
      const petal=(v,w,y)=>[a.x+w*cos(v),a.y+y,a.z+w*sin(v)];
      h.face(petal(u,.21,0),petal(u-.33,.63,.23),petal(u,.95,.68),petal(u+.33,.63,.23),0x2d988d,4);
      h.orb(...petal(u,.9,.67),.04,.088,.04,0x73ffec,5,5);
    }
    return stone(h);
  });
  return {court:stone(g),lights,pools};
}
function salvage(local=false){
  if(packLoad()>=packLimit()){showBook(stallsBook,'请先腾出一个空位');return}
  if(!local)lakeTrip(true);
  prepareLake();
  sanctuary??=ancientCourt();
  const {lights,court,pools}=sanctuary;
  pools.forEach(m=>m.visible=false);
  let branch=false,pearls=0,used=0,t=0;
  const next=()=>springs.findIndex((a,j)=>!(used&1<<j));
  const near=()=>branch?springs.findIndex((a,j)=>!(used&1<<j)&&hypot(distanceTo(a),a.y-s.y)<1.93):-1;
  const pulse=()=>.5-.5*cos(t*3.7);
  function take(j,breathe){
    if(!breathe&&abs(pulse()-.5)>.19){air-=3;message('水压太高 · 损失三秒');return}
    if(breathe)air+=16;else pearls++;
    ringBell(1);used|=1<<j;pools[j].visible=false;
    if(used===3)branch=false;
    message(breathe?'补气 16 秒':'雾珠暂存 ×'+pearls);
  }
  court.visible=true;lights.forEach((m,i)=>m.visible=!i);
  let stage=0,air=65+purse.tank*25;
  const ready=()=>stage<3&&hypot(distanceTo(seals[stage]),seals[stage].y-s.y)<2.05;
  function end(note){stopTrip();showBook(recovery,note)}
  return {id:recovery,timed:true,draw(){lights[stage]?.drift(t)},get stage(){return stage},seals,springs,get air(){return air},get pearls(){return pearls},
    alt(){
      if(stage!==2||used===3)return;
      if(near()>=0)return ['汲气 +16 秒',()=>take(near(),true)];
      return [branch?'直取星盘':'寻找双泉',()=>{
        branch=!branch;notice=0;
        pools.forEach((m,j)=>m.visible=branch&&!(used&1<<j));
      }];
    },
    hud(){
      label('goal','余气 '+Math.ceil(air)+' s · 深 '+s.depth.toFixed(1)+' m');
      el('meter').hidden=true;
      if(branch){
        const j=near();
        pointTo(springs[j<0?next():j],'双泉 · '+pearls+' 珠');
        if(j>=0){metre(pulse(),.31,.69);return '绿区取珠'}
        return '';
      }
      const a=seals[stage];
      if(a){
        pointTo(a,a.title);
        return ready()?(stage===2?'取回星盘':'唤醒纹印'):'';
      }
      return '携盘上浮';
    },
    step(dt){
      t+=dt;air-=dt*(branch&&!purse.twin?1.5:1);
      if(air<=0){lakeTrip(true);s.diving=false;s.depth=s.targetDepth=0;s.y=0;end('余气耗尽 · 已救回南口');return}
      if(!s.depth){
        if(stage<3)return end('已安全返回 · 未取到星盘');
        const count=max(0,min(pearls,packLimit()-packLoad()-1));
        if(!exchange({disc:1,pearl:count},{relics:purse.relics+1,twin:purse.twin+Number(count===2)}))return end('行囊已满 · 星盘归还祭坛');
        ringBell(3);end('带回沉星盘 · 雾珠 '+count+'/'+pearls+(count<pearls?' · 空位不足':''));
      }
    },
    act(){
      if(branch){const j=near();if(j>=0)take(j,false);return}
      if(stage===3){if(s.diving&&!s.leaveRock)toggleDive();return}
      if(!ready())return;
      lights[stage].visible=false;ringBell(stage++);
      if(stage<3){lights[stage].visible=true;message(stage===1?'穿过石窟向北':'前往北方祭坛')}
      else message('找到星盘 · 带回水面');
    },
    stop(){pools.forEach(m=>m.visible=false);court.visible=false;lights.forEach(m=>m.visible=false)}
  };
}
function courtWall(x,y,z,pad){
  if(trip?.id!==recovery||y> -4)return false;
  for(const a of seals){
    const end=a===seals[2];
    if(y<a.y+(end?3.35:.62)+pad&&hypot(abs(x-a.x)-(end?2.6:2.3),z-a.z)<.55+pad)return true;
    if(end&&y<a.y-1.07+pad&&hypot(x-a.x,z-a.z)<1.33+pad)return true;
  }
  return false;
}
