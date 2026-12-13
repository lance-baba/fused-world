item('pearl','雾珠',14);item('amber','潮珀',27);item('star','雾岛星核',51);
field('voyages');field('landings');field('haul');
const outpost={x:144,z:-62};
let camp;
const misty=chapter('迷雾远征','取舍 · 撤离',()=>{
  note('东海外岛 · 带回 '+purse.landings+' 次 · 最高货值 '+purse.haul+' 币');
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
  return {pole,crates};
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
  let left=hard?22:46;
  const near=()=>!s.air&&cargo.find(q=>q.m.visible&&distanceTo(q)<2);
  const port=()=>!s.air&&distanceTo(outpost)<2.2;
  function end(info){
    stopTrip();returnAt();showBook(misty,info);
  }
  return {id:misty,timed:true,cancel:returnAt,goods,cargo,get mist(){return (hard?.56:.2)+.49*(1-min(1,left/23))},
    step(dt){
      left-=dt*(1+.39*goods.length);
      if(left<=0||distanceTo(outpost)>39)end('错过末班船 · 未带回货物');
    },
    hud(){
      label('goal','雾岛　'+Math.ceil(left)+' 秒 · '+goods.length+'/'+cap);
      let dest=outpost;
      if(!goods.length)dest=cargo.reduce((a,b)=>distanceTo(a)<distanceTo(b)?a:b);
      pointTo(dest,goods.length?'返航旗':'宝箱');
      const q=near();
      if(port()&&goods.length)return '带回货物';
      if(q&&goods.length<cap)return '取'+items[q.item].name;
      return '';
    },
    act(){
      if(port()&&goods.length){
        const delta={coins:goods.length*(hard?10:5)};
        let haul=0;
        for(const key of goods){delta[key]=(delta[key]||0)+1;haul+=items[key].value}
        if(!exchange(delta,{landings:purse.landings+1,haul:max(haul,purse.haul)}))return message('行囊已满 · 请先寄售');
        ringBell(2);end('带回 '+goods.length+' 件 · 货值 '+haul+' · 运费 +'+delta.coins);
        return;
      }
      const q=near();
      if(!q||goods.length===cap)return;
      q.m.visible=q.pin.visible=false;goods.push(q.item);
      sound.cue('stone');message(items[q.item].name+' · 暂存');
    },
    stop(){camp.pole.visible=false;for(const {m,pin} of cargo)m.visible=pin.visible=false}
  };
}
