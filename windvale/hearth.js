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
  note('下一桌起 · '+Array.from({length:5},(_,i)=>items[['jam','loaf','soup','pie','grill'][(purse.tables+i)%5]].name).join('、'));
  entry('连续营业 · 五桌',()=>travel(rushHour),'on');
  note('选成品，绿区起锅。合口味且火候正好可连单。超时失去客人，离摊保留已收收入。每 3 颗星增加 1 币小费，上限 8。');
  note('招待 '+purse.tables+' 桌 · '+purse.stars+' 星 · 最佳 '+purse.runBest+' 连');
  note('黄昏加赏 7 币。用海鱼和金麦做炙海鱼，任意鱼能做汤。');
}

field('stars');field('tables');field('runBest',0,5);
let flames;
function cookFire(){
  const g=batch();
  for(let i=0;i<11;i++){
    const u=i*TAU/11,x=.44*cos(u),z=.44*sin(u);
    g.lathe(x,0,z,[[.03,.07],[.18,.14],[.38+.22*sin(i*3.41),0]],5,i%2?0xffc639:0xff7232);
    g.orb(x,.62+.21*sin(i*7),z,.018,.046,.018,0xffc347);
  }
  const m=g.mesh(scene);m.position.set(kitchen.x,bed(kitchen.x,kitchen.z),kitchen.z);
  return m;
}
function rushHour(){
  if(distanceTo(kitchen)>3||s.air||s.swimming)return;
  const menu=dishes.filter(k=>purse[k]);
  if(!menu.length){showBook(hearthBook,'先准备至少一道成品');return}
  flames??=cookFire();flames.visible=true;notice=0;
  let table=1,choice=0,streak=0,pay=0,clock=0,t=0,want,center,cursor,half;
  function next(){
    const n=purse.tables;
    want=['jam','loaf','soup','pie','grill'][n%5];
    center=[.36,.64,.74,.28,.51][n%5];half=.105+.015*purse.counter;
    t=cursor=0;clock=11-table*.78;
    choice=menu.findIndex(k=>purse[k]);
  }
  function close(text){
    stopTrip();showBook(hearthBook,text+' · 本场收入 '+pay+' 币');
  }
  next();
  function serve(skip){
    const k=menu[choice],right=k===want,perfect=abs(cursor-center)<=half;
    const bonus=perfect&&right;
    const chain=bonus?streak+1:0;
    const tips=(right?5:0)+(perfect?6:0)+chain*3+min(8,floor(purse.stars/3))+purse.counter*2;
    const value=skip?0:items[k].value+tips;
    if(!exchange(skip?{}:{[k]:-1,coins:value},{tables:purse.tables+1,stars:purse.stars+Number(!skip&&bonus),runBest:max(purse.runBest,skip?0:chain)})){
      next();if(choice<0)close('已售罄');return;
    }
    pay+=value;streak=skip?0:chain;table++;
    if(!skip)ringBell(bonus?2:0);
    message(skip?'客人离开了':(bonus?'完美 · '+streak+' 连':'上菜')+' +'+value);
    if(table>5)return close('收摊 · 最佳连单 '+purse.runBest);
    next();if(choice<0)close('已售罄');
  }
  return {id:hearthBook,timed:true,
    hud(){
      label('goal',table+'/5 · 想吃'+items[want].name+' '+Math.ceil(clock)+'s');
      metre(cursor,center-half,center+half);
      return '起锅 · '+items[menu[choice]].name;
    },
    alt(){
      if(menu.filter(k=>purse[k]).length>1)return ['换菜 · '+streak+' 连',()=>{
        do{choice=(choice+1)%menu.length}while(!purse[menu[choice]]);
      }];
    },
    draw(){
      flames.scale.y=.58+.9*cursor+.062*sin(t*19);flames.rotation.y=t*.71;
    },
    stop(){flames.visible=false},
    act(){serve(false)},
    step(dt){
      if(distanceTo(kitchen)>3||s.air||s.swimming)return close('离开食摊');
      if(!purse[menu[choice]]){next();if(choice<0)return close('已售罄')}
      clock-=dt;t+=dt;cursor=.5-.5*cos(t*(2+.32*table));
      if(clock<=0)serve(true);
    }
  };
}
