item('loaf','麦香面包',9);item('jam','果酱',6);item('soup','湖鱼浓汤',15);item('pie','松露派',23);
field('orders');field('farmer',0,10);field('potter',0,10);
const meals=[
  ['loaf','麦香面包 · 金麦 ×2',{wheat:-2}],
  ['jam','果酱 · 红果 ×2',{berry:-2}],
  ['pie','松露派 · 松露与金麦',{wheat:-1,truffle:-1}]
];
function serviceOrder(){
  const n=purse.orders,i=n%2,guest=world.people[i];
  const meal=['loaf','jam','soup','loaf','jam','pie'][n%6];
  const key=i?'potter':'farmer';
  const value=items[meal].value+9+2*purse[key];
  return {meal,guest,key,value};
}
let fed=0;
const hearthBook=chapter('群岛生活','料理 · 村民',()=>{
  if(distanceTo(kitchen)<3)marketStove();
  note('随身　'+stock());
  const {meal,guest,value}=serviceOrder();
  note('穗禾 ♥ '+purse.farmer+'　陶伯 ♥ '+purse.potter+'　·　已送 '+purse.orders+' 单');
  note('今日委托　'+guest.title+' 想吃'+items[meal].name+'。雨中交付另加 6 风币。');
  entry('接单去'+guest.home+'　+'+value+' 币',()=>travel(delivery),'on');
  note('野炊 · 温热料理补满体力，并让疾跑和攀爬在 90 秒内减半消耗。');
  for(const [k,name,cost] of meals)entry('做'+name,()=>trade({...cost,[k]:1},'做好了'+items[k].name));
  const fish=catches.find(([k])=>purse[k]);
  if(fish)entry('炖湖鱼浓汤 · '+fish[1],()=>trade({[fish[0]]:-1,soup:1},'浓汤已出锅'));
  for(const k of ['loaf','jam','soup','pie'])if(purse[k])entry('吃掉'+items[k].name,()=>{
    if(!exchange({[k]:-1}))return;
    s.energy=1;fed=90;again('体力充沛 · 90 秒');
  });
  if(fed>0)note('料理效果还剩 '+Math.ceil(fed)+' 秒');
});
function delivery(local=false){
  const {meal,guest,key,value}=serviceOrder();
  if(!local)arrive(guest.x,guest.z+4.1);
  const near=()=>!s.air&&hypot(s.x-guest.x,s.y-guest.y,s.z-guest.z)<2.75;
  return {id:hearthBook,
    hud(){
      label('goal','送出'+items[meal].name);pointTo(guest,guest.title);
      return near()?'交给'+guest.title:'';
    },
    act(){
      if(!near())return;
      const pay=value+(uniforms.weather.value.x>.45?6:0);
      if(!exchange({[meal]:-1,coins:pay},{orders:purse.orders+1,[key]:min(10,purse[key]+1)}))return message('还缺'+items[meal].name);
      stopTrip();ringBell(2);showBook(hearthBook,guest.title+'收下了料理 · +'+pay+' 风币');
    }
  };
}
events.push({step(dt){if(fed>0)fed=max(0,fed-dt)},reset(){fed=0}});
// A catch can be sold raw, cooked for a neighbour, or paired with the harvest.
function marketStove(){
  note('小院食摊 · 已招待 '+purse.suppers+' 桌　'+['篝火','木台','灯火夜市'][purse.counter]);
  if(purse.counter<2)entry(purse.counter?'悬灯 · 潮珀与 20 币':'搭台 · 2 木与 12 币',()=>
    trade(purse.counter?{amber:-1,coins:-20}:{wood:-2,coins:-12},'食摊已升级',{counter:purse.counter+1}));
  const main=['soup','grill','pie'][purse.suppers%3],side=purse.suppers%2?'jam':'loaf';
  const pay=items[main].value+items[side].value+12+8*purse.counter+(dusk?7:0);
  entry('上桌 · '+items[main].name+' + '+items[side].name+'　+'+pay+' 币',()=>{
    if(!exchange({[main]:-1,[side]:-1,coins:pay},{suppers:purse.suppers+1}))return again('还缺菜品 · 在背包选中食材加工');
    ringBell(1);again('客人吃得很满意 · +'+pay+' 风币');
  });
  note('黄昏加赏 7 币。用海鱼和金麦做炙海鱼，任意鱼能做汤。');
}
