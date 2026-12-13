// The grotto is still open to casual divers. Only a commissioned
// recovery consumes air. Buoys and masonry use the existing lake pass.
field('tank',0,2);field('relics');
item('disc','沉星盘',55);
const seals=[
  {x:5.6,z:-24.7,y:-9.38,title:'南门 · 霞纹'},
  {x:5.6,z:-35.6,y:-9.22,title:'北门 · 金纹'},
  {x:6.5,z:-41.6,y:-8.86,title:'沉星祭坛'}
];
let sanctuary;
const recovery=chapter('沉没的文明','潜水 · 遗物',()=>{
  note('穿过石窟寻找两道纹印，在北侧祭坛取回星盘，出水后才能入账。贴近光环中心，再点交互。洞内上浮会先离开石窟。');
  note('气囊 '+(65+25*purse.tank)+' 秒　·　已带回 '+purse.relics+' 枚。缺氧会自动浮起并放下本次遗物。自由潜水不限时。');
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
  const lights=seals.map((a,i)=>{
    const h=batch(),c=[0xf8996b,0xffc046,0x34ffe4][i];
    h.ring(a.x,a.y,a.z,1.24,.064,c,5,32);
    for(let k=0;k<8;k++){
      const u=k*TAU/8;
      h.orb(a.x+1.4*cos(u),a.y+1.4*sin(u),a.z,.085,.085,.12,c,5);
    }
    return stone(h);
  });
  return {court:stone(g),lights};
}
function salvage(local=false){
  if(packLoad()>=packLimit()){showBook(stallsBook,'请先腾出一个空位');return}
  if(!local)lakeTrip(true);
  prepareLake();
  sanctuary??=ancientCourt();
  const {lights,court}=sanctuary;
  court.visible=true;lights.forEach((m,i)=>m.visible=!i);
  let stage=0,air=65+purse.tank*25;
  const ready=()=>stage<3&&hypot(distanceTo(seals[stage]),seals[stage].y-s.y)<2.05;
  function end(note){stopTrip();showBook(recovery,note)}
  return {id:recovery,timed:true,get stage(){return stage},seals,
    hud(){
      label('goal','余气 '+Math.ceil(air)+' s · 深 '+s.depth.toFixed(1)+' m');
      const a=seals[stage];
      if(a){
        pointTo(a,a.title);
        return ready()?(stage===2?'取回星盘':'唤醒纹印'):'';
      }
      return '携盘上浮';
    },
    step(dt){
      air-=dt;
      if(air<=0){lakeTrip(true);s.diving=false;s.depth=s.targetDepth=0;s.y=0;end('余气耗尽 · 已救回南口');return}
      if(!s.depth){
        if(stage<3)return end('已安全返回 · 未取到星盘');
        if(!exchange({disc:1},{relics:purse.relics+1}))return end('行囊已满 · 星盘归还祭坛');
        ringBell(3);end('沉星盘已带回 · 可在行囊寄售');
      }
    },
    act(){
      if(stage===3){if(s.diving&&!s.leaveRock)toggleDive();return}
      if(!ready())return;
      lights[stage].visible=false;ringBell(stage++);
      if(stage<3){lights[stage].visible=true;message(stage===1?'穿过石窟向北':'前往北方祭坛')}
      else message('找到星盘 · 带回水面');
    },
    stop(){court.visible=false;lights.forEach(m=>m.visible=false)}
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
