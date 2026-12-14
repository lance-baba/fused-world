item('pearl','雾珠',14);item('amber','潮珀',27);item('star','雾岛星核',51);
field('vaults');field('voyages');field('landings');field('haul');
const outpost={x:144,z:-62};
let camp;
const misty=chapter('迷雾远征','取舍 · 撤离',()=>{
  note('东海外岛 · 带回 '+purse.landings+' 次 · 最高货值 '+purse.haul+' 币');
  note('雾潮每 12 秒一轮，浓雾中计时更快。去蓝灯处补时一次。先拿雾珠与潮珀再取星核，可开启三色货运契约。轻装时也能舍货赶船。');
  if(purse.soundings)note('古航线 · 浓潮时计时减缓至 1.18 倍。');
  note('三色契约 '+purse.vaults+' 次 · 返航加赏 30 币，完成两次以后雾灯再多 3 秒。');
  if(trip?.id===misty)note('船舱暂存　'+(trip.goods.map(k=>items[k].name).join(' · ')||'空')+'。中途离开会丢弃船舱货物。');
  else{
    note('挑选三处以内的宝藏。近岸白珠、山腰潮珀、最远的紫色星核价值递增。携带越多，剩余时间流逝越快。');
    note('搜到第一件后指南针指向返航旗。浓雾封岛前在旗边交互才能将物品放进行囊。超时仅丢失本次货物。');
    entry('登岛 · 轻雾 46 秒',()=>travel(()=>landfall(false)),'on');
    entry('登岛 · 浓雾 22 秒 / 双倍运费',()=>travel(()=>landfall(true)));
  }
});
function makeCamp(){
  const g=batch();
  g.rod([0,-1,0],[0,5,0],.095,0x613b2b);
  g.face([0,5,0],[1.84,4.68,0],[1.31,4.31,0],[0,4.18,0],0xff693b);
  g.ring(0,3.52,0,.49,.052,0xffde6b);
  const pole=g.mesh(scene);pole.position.set(outpost.x,bed(outpost.x,outpost.z),outpost.z);
  const crates=[0,1,2,3,4].map(j=>({m:chestMesh(),pin:marker(j===4?0xe892ff:j>=2?0xffb443:0x87fcff)}));
  const b=batch();
  for(let i=0;i<4;i++){
    const u=i*PI/2;
    b.rod([1.12*sin(u),-.5,1.12*cos(u)],[0,2.74,0],.08,0x944831);
  }
  b.lathe(0,2.5,0,[[0,1.32],[.16,1.35],[.74,0]],8,0x319388);
  b.orb(0,1.84,0,.34,.41,.34,0x90ffea);
  const hut=b.mesh(scene);
  return {pole,crates,hut};
}
function landfall(hard,fromFerry=false){
  const returnAt=()=>fromFerry?arrive(ferry.x,ferry.z):arrive(-8,12);
  const free=packLimit()-packLoad();
  if(!free){showBook(stallsBook,'请先腾出行囊空间');return}
  arrive(outpost.x+1.4,outpost.z+1.6);
  const cap=min(3,free),goods=[];
  camp??=makeCamp();camp.pole.visible=true;
  const rnd=sequence(65747+Math.imul(7919,++purse.voyages));bank();
  const cargo=camp.crates.map(({m,pin},j)=>{
    const x=144+(j%2?-1:1)*(j===4?rnd()*3:2+rnd()*4),z=-66-j*3.6-rnd()*2;
    m.position.set(x,bed(x,z),z);m.visible=true;
    const q={x,z,m,pin,item:j===4?'star':j>=2?'amber':'pearl'};
    beacon(pin,q,1.75);return q;
  });
  let left=(hard?22:46)+(purse.rig===3?purse.vaults>=2?8:5:0),time=0,used=false;
  const shelter={x:144,z:-73},hut=camp.hut;
  hut.visible=true;hut.position.set(144,bed(144,-73),-73);
  const inside=()=>!s.air&&distanceTo(shelter)<1.92;
  const tide=()=>time%12>8;
  const trio=()=>goods.join(',')==='pearl,amber,star';
  const lightest=()=>goods.reduce((a,k)=>items[a].value<items[k].value?a:k);
  function drop(){
    const k=lightest();goods.splice(goods.indexOf(k),1);
    message('丢下'+items[k].name+' · 负重减轻');
  }
  const near=()=>!s.air&&cargo.find(q=>q.m.visible&&distanceTo(q)<2);
  const port=()=>!s.air&&distanceTo(outpost)<2.2;
  function end(info){
    stopTrip();returnAt();showBook(misty,info);
  }
  return {id:misty,timed:true,cancel:returnAt,goods,cargo,shelter,get left(){return left},get mist(){return (hard?.56:.2)+.31*(1-min(1,left/23))+(tide()?.16:0)},
    draw(){hut.visible=!betweenLens(shelter,1.25,3.21)},
    alt(){
      if(inside()&&!used)return [purse.oiled?'点蓝灯 +9 秒':'点蓝灯 +6 秒',()=>{
        if(used||!inside())return;
        used=true;left+=purse.oiled?9:6;
        if(purse.oiled)exchange({},{oiled:0});
        hut.rotation.y=PI/4;ringBell(1);
      }];
      if(goods.length&&!port())return ['舍弃'+items[lightest()].name,drop];
    },
    step(dt){
      time+=dt;
      left-=dt*(1+.39*goods.length)*(inside()?.68:tide()?purse.soundings?1.18:1.55:1);
      if(left<=0||distanceTo(outpost)>39)end('错过末班船 · 未带回货物');
    },
    hud(){
      label('goal',(inside()?'避风 ':tide()?purse.soundings?'逆潮 ':'浓潮 ':'薄雾 ')+Math.ceil(left)+' 秒 · '+goods.length+'/'+cap);
      let dest=outpost;
      if(!goods.length)dest=cargo.reduce((a,b)=>distanceTo(a)<distanceTo(b)?a:b);
      pointTo(dest,goods.length?'返航旗':'宝箱');
      const q=near();
      if(port()&&goods.length)return trio()?'契约返航 +30':'带回货物';
      if(q&&goods.length===cap)return '换入'+items[q.item].name;
      if(q&&goods.length<cap)return '取'+items[q.item].name;
      return '';
    },
    act(){
      if(port()&&goods.length){
        const delta={coins:goods.length*(hard?10:5)+(trio()?30:0)};
        let haul=0;
        for(const key of goods){delta[key]=(delta[key]||0)+1;haul+=items[key].value}
        if(!exchange(delta,{vaults:purse.vaults+Number(trio()),landings:purse.landings+1,haul:max(haul,purse.haul)}))return message('行囊已满 · 请先寄售');
        ringBell(2);end('带回 '+goods.length+' 件 · 货值 '+haul+' · 运费 +'+delta.coins);
        return;
      }
      const q=near();
      if(!q)return;
      if(goods.length===cap)drop();
      q.m.visible=q.pin.visible=false;goods.push(q.item);
      sound.cue('stone');message(items[q.item].name+' · 暂存');
    },
    stop(){hut.rotation.y=0;hut.visible=camp.pole.visible=false;for(const {m,pin} of cargo)m.visible=pin.visible=false}
  };
}
