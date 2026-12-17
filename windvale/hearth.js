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
  const nearby=!trip&&distanceTo(kitchen)<3;
  yearLink();
  if(!trip)entry('远行船饭'+(purse.bento?' · '+boxName(purse.bento):' · 选鱼装盒'),()=>provisions());
  if(!trip)entry('预约晚席',()=>showBook(-7),'on');
  if(nearby)marketStove();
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
  if(!nearby)cookNotes();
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
      stopTrip();gesture('give',guest);ringBell(2);const thanks=guest.title+'收下了料理 · +'+pay+' 风币';
      if(local)message(thanks);else showBook(hearthBook,thanks);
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
    gesture('give',kitchen);ringBell(1);again('客人吃得很满意 · +'+pay+' 风币');
  });
  cookNotes();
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
  for(let i=0;i<18;i++){
    const u=i*2.4,r=.44+.095*sin(i*4);
    g.orb(r*cos(u),.57+.067*(i%7),r*sin(u),.023,.039,.023,i%2?0xffbc43:0xffe5a6,4,4);
  }
  const m=g.mesh(scene);m.position.set(kitchen.x,bed(kitchen.x,kitchen.z),kitchen.z);
  return m;
}
const menuOrder=['jam','loaf','soup','pie','grill'];
const patrons=['阿绫','穗禾','清梨','陶伯','汐生'];
for(const k of menuOrder)field('craft_'+k,0,7);
field('nursery',0,1);field('scentBait',0,1);field('bistro',0,6);
field('special',0,5);field('rushBest');field('chefBest');field('feasts');
function restaurantMenu(){
  const row=menuOrder.slice();
  if(purse.tables>=5){
    const r=sequence(3103+purse.tables*47);
    for(let i=4;i>0;i--){
      const j=floor(r()*(i+1));
      [row[i],row[j]]=[row[j],row[i]];
    }
  }else row.push(...row.splice(0,purse.tables));
  const sign=menuOrder[purse.special-1];
  if(purse['craft_'+sign]===7)row[row[4]!==sign?4:2]=sign;
  return row;
}
function fewDishes(n){
  const a=['jam','pie'][(n-1)%2],b=['soup','loaf','grill'][floor((n-1)/2)];
  return purse.tables%2?[b,a,b]:[a,b,a];
}
function cookNotes(){
  const running=trip?.service;
  const plans=running?trip.remaining():restaurantMenu();
  note((running?'待上菜':'下轮预订')+' · '+plans.map(k=>items[k].name).join('、'));
  const missing=[];
  for(const k of menuOrder){
    const n=plans.filter(a=>a===k).length-purse[k];
    if(n>0)missing.push(items[k].name+' ×'+n);
  }
  note(missing.length?'还差 '+missing.join('、')+'。可换同类菜救场。':'备菜已齐 · 试着让甜咸交替上桌。');
  if(!trip&&distanceTo(kitchen)<3){
    entry('连续营业 · 五桌',()=>travel(()=>rushHour()),'on');
    if(purse.runBest>=3)entry('主厨席 · 火候更窄，完美加赏',()=>travel(()=>rushHour(true)));
    const i=purse.bistro||1;
    const row=fewDishes(i);
    note('刚开张？两味小馆只需两道菜，共三份。');
    entry('两味小馆 · '+row.map(k=>items[k].name).join(' / '),()=>travel(()=>rushHour(false,row)));
    entry('换小馆菜单　'+i+' / 6',()=>{exchange({},{bistro:i%6+1});again('小馆只接三桌，适合用手头的菜练习配餐。')});
  }
  note('两桌同时等菜，点桌签或跳跃键切桌，火候各自走。果酱和松露派属甜，其余属咸。对菜、绿区起锅得星。连续两星甜咸交替，另一桌多等 2 秒。');
  note('完美 3 连解锁主厨席。五桌全对且火候全中，可得满席奖。');
  note('最高营业额　常席 '+purse.rushBest+'　主厨 '+purse.chefBest+'　满席 '+purse.feasts+' 次');
  if(!trip){
    for(const [key,title,value,tip] of [['nursery','菌床',42,'伴种时用木料培育松露，替代疏苗'],['scentBait','果香钩',56,'岸边换果饵，晴天也能诱出翡翠鳜或暮光鳐']]){
      if(!purse[key]&&distanceTo(kitchen)<3)entry('添置'+title+' · '+value+' 币',()=>{
        if(purse[key])return;
        if(purse.stars<2)return again('先做出两桌完美菜。');
        trade({coins:-value},'添置了'+title,{[key]:1});
      });
      note(title+(purse[key]?' · 已备好':' · 2 星后在食摊添置')+'，'+tip+'。');
    }
  }
  note('每道菜点满三枚印可挂招牌。五桌菜单中会有两桌点它，完美加赏 10 币。精选需用 ★ 食材烹制。');
  for(const [i,k] of menuOrder.entries()){
    const marks=purse['craft_'+k],on=purse.special===i+1;
    const action=on?'摘牌':marks===7?'挂招牌':'看做法';
    const text=['完美','精选','配餐'].map((v,j)=>(marks&1<<j?'●':'○')+v).join(' ');
    const b=entry(items[k].name+'　'+action,()=>{
      if(marks===7&&!trip){
        exchange({},{special:on?0:i+1});again(on?'恢复五味菜单':items[k].name+'成为招牌');
      }else{
        spread(hearthBook,items[k].name);
        note(['红果 ×2','金麦 ×2','任意鱼 ×1','金麦和松露','海鱼和金麦'][i]+' · 在背包选材料加工。');
        note('完美 · 选对客人要的菜，在绿区起锅。精选 · 用带星料理做到完美。配餐 · 紧接一道'+(sweet(k)?'咸':'甜')+'味完美菜，做出这道完美菜。可分次获得。');
        note('库存 '+purse[k]+'　其中 ★ '+prime(k)+' 份。营业期间不能换招牌。');
      }
    },on?'on':'');
    const line=document.createElement('small');line.textContent=text;b.append(line);
  }
}
function sweet(k){return k==='jam'||k==='pie'}
function rushHour(hard=false,small,booking){
  if(distanceTo(kitchen)>3||s.air||s.swimming)return;
  const menu=dishes;
  if(!menu.some(k=>purse[k])){showBook(hearthBook,'先准备至少一道成品');return}
  if(booking&&!exchange({},{supperBooking:0,supperLast:townDay()}))return;
  flames??=cookFire();flames.visible=true;notice=0;
  const queue=small?.slice()||restaurantMenu(),total=queue.length,sign=!small&&menuOrder[purse.special-1];
  const tickets=el('tickets'),seats=[],training=guildRank(2);
  tickets.replaceChildren();tickets.hidden=false;
  let focus,choice=menu.findIndex(k=>purse[k]),streak=0,pay=0,done=0,hits=0,lastDish='',elapsed=0;
  let bookedRight=0,bookedScore=0;
  const familiar=booking?(purse.supperMarks>>(2*booking.lane))&3:0;
  const stock=()=>menu.filter(k=>purse[k]);
  const receipts=[];
  function inStock(){
    if(!purse[menu[choice]])choice=menu.findIndex(k=>purse[k]);
    return choice>=0;
  }
  const record=hard?'chefBest':'rushBest';
  function seat(){
    if(!queue.length)return;
    const k=queue.shift(),i=menuOrder.indexOf(k),j=total-queue.length;
    const patience=(11-j*.78+(j===2?2:0))*(hard?.69:1)+training*1.5+
      (familiar===3?2:Number(!!familiar))-(booking?.lane===2&&j<=2?2:0);
    const ticket={k,patience,left:patience,age:0,cursor:0,center:[.36,.64,.74,.28,.51][i],
      half:(.105+.015*purse.counter)*(hard?.68:1)+(!hard&&training===2?.02:0),rate:(2+.32*j)*(hard?1.18:1)};
    const b=ticket.b=packButton(tickets,'',()=>{
      if(!paused&&seats.includes(ticket)){focus=ticket;hud()}
    });
    b.innerHTML=miniature(k)+'<span>'+patrons[i]+' · '+(sweet(k)?'甜':'咸')+'<strong>'+items[k].name+'</strong></span><small></small><u><b></b></u><i></i>';
    ticket.gauge=b.querySelector('u');
    ticket.gauge.style.background='linear-gradient(to right,#754033 '+((ticket.center-ticket.half)*100)+'%,#75d5ac '+((ticket.center-ticket.half)*100)+'% '+((ticket.center+ticket.half)*100)+'%,#983d29 '+((ticket.center+ticket.half)*100)+'%)';
    seats.push(ticket);focus??=ticket;
  }
  function close(text){
    stopTrip();showBook(booking?-7:hearthBook,text+' · '+hits+' 星 · 本场 '+pay+' 币');
    const report=document.createElement('div');report.className='bill';
    for(const receipt of receipts){
      const row=document.createElement('div');row.textContent=receipt;report.append(row);
    }
    el('entries').prepend(report);
  }
  seat();seat();
  function serve(q,skip){
    if(!seats.includes(q)||!skip&&!purse[menu[choice]])return;
    const k=menu[choice],right=k===q.k,perfect=abs(q.cursor-q.center)<=q.half;
    const bonus=!skip&&perfect&&right,star=!skip&&prime(k)>0;
    const paired=bonus&&lastDish&&sweet(lastDish)!==sweet(k);
    const chain=bonus?streak+1:0;
    const sweep=chain===5;
    const tips=(right?5:sweet(k)===sweet(q.k)?3:0)+(perfect?6:0)+chain*3+
      min(8,floor(purse.stars/3))+purse.counter*2+(star?8:0)+(paired?6:0)+
      (bonus&&k===sign?10:0)+(hard&&bonus?8:0)+(sweep?hard?45:20:0);
    let prize=0,stamp=0;
    if(booking){
      bookedRight+=Number(!skip&&right);
      bookedScore+=Number(!![paired,bonus&&star,bonus][booking.lane]);
      if(done+1===total&&bookedRight===total&&bookedScore>=booking.house.target){
        stamp=1<<(booking.id-1);
        prize=booking.house.bonus+(booking.marked?0:6);
      }
    }
    const value=skip?0:items[k].value+tips+prize;
    const extra={tables:purse.tables+1,stars:purse.stars+Number(bonus),runBest:max(purse.runBest,chain),
      feasts:purse.feasts+Number(sweep),[record]:small?purse[record]:max(purse[record],pay+value)};
    if(bonus)extra['craft_'+k]=purse['craft_'+k]|1|(star?2:0)|(paired?4:0);
    if(stamp)extra.supperMarks=purse.supperMarks|stamp;
    if(star)extra['q_'+k]=prime(k)-1;
    if(!exchange(skip?{}:{[k]:-1,coins:value},extra))return close('无法结算');
    lastDish=bonus?k:'';pay+=value;streak=chain;done++;if(bonus)hits++;
    q.b.remove();seats.splice(seats.indexOf(q),1);
    if(focus===q)focus=seats[0];
    if(paired&&seats.length)seats[0].left+=2;
    if(!skip)ringBell(bonus?2:0);
    const msg=skip?'等太久了':!right?'换菜救场':!perfect?q.cursor<q.center?'火候不足':'火候过了':paired?'甜咸配餐':'完美 '+streak+' 连';
    receipts.push(items[q.k].name+'　'+(star?'★ ':'')+msg+'　+'+(value-prize));
    if(prize)receipts.push('晚席加赏　+'+prize+(booking.marked?'':' · 新菜单印'));
    if(!skip)gesture('pan',kitchen);
    message(msg+' +'+value);
    if(done===total)return close(booking?(prize?'晚席目标达成':'已收席 · 挑战待完成'):sweep?'五桌满席！':msg);
    if(!stock().length)return close('已售罄');
    if(!purse[k])choice=menu.findIndex(key=>purse[key]);
    seat();
  }
  return {id:hearthBook,timed:true,service:true,
    remaining:()=>[...seats.map(q=>q.k),...queue],
    hud(){
      if(!inStock())return '';
      const progress=booking?booking.house.goal+' '+bookedScore+'/'+booking.house.target:streak+' 连 · '+pay+' 币';
      label('goal',(done+1)+'/'+total+' · '+progress);label('jumpLabel','切桌');
      for(const q of seats){
        const b=q.b,sec=Math.ceil(q.left);
        const px=Math.round(q.cursor*100);
        if(q.px!==px){q.px=px;q.gauge.firstChild.style.left=px+'%'}
        if(q.missing!==!purse[q.k]){
          q.missing=!purse[q.k];
          b.querySelector('strong').textContent=items[q.k].name+(q.missing?' · 缺':'');
        }
        if(b.lastChild.dataset.sec!==String(sec)){
          b.lastChild.dataset.sec=sec;b.querySelector('small').textContent=sec+'s';
          b.lastChild.style.width=min(100,100*sec/q.patience)+'%';
          b.classList.toggle('urgent',sec<=3);
        }
        if(b.getAttribute('aria-pressed')!==String(q===focus))b.setAttribute('aria-pressed',q===focus);
      }
      metre(focus.cursor,focus.center-focus.half,focus.center+focus.half);
      return '起锅 · '+goldStar(menu[choice])+items[menu[choice]].name;
    },
    jump(){focus=seats.find(q=>q!==focus)||focus;hud();return true},
    alt(){
      if(stock().length>1)return ['换菜 · '+(sweet(menu[choice])?'甜':'咸'),()=>{
        if(!inStock())return;
        do{choice=(choice+1)%menu.length}while(!purse[menu[choice]]);
      }];
    },
    draw(){
      flames.scale.y=.58+.9*focus.cursor+.062*sin(elapsed*19);flames.rotation.y=elapsed*.71;
    },
    stop(){s.work=0;flames.visible=false;tickets.hidden=true;tickets.replaceChildren()},
    act(){serve(focus,false)},
    step(dt){
      if(distanceTo(kitchen)>3||s.air||s.swimming)return close('离开食摊');
      if(!inStock())return close('已售罄');
      if(s.motion<.16){
        s.face=steer(s.face,Math.atan2(kitchen.x-s.x,s.z-kitchen.z),min(1,dt*7));
        s.work=min(1,(s.work||0)+dt*4)*(1-s.ring);
      }else s.work=0;
      elapsed+=dt;
      for(const q of seats){
        q.age+=dt;q.left-=dt;q.cursor=.5-.5*cos(q.age*q.rate);
        if(q.left<=0)return serve(q,true);
      }
    }
  };
}

// One persistent box. Upper four recipes use a selected prime fish.
field('bento',0,8);
const shipMenu=[
  ['清波鱼汤','任意鱼','',''],
  ['麦香鱼包','淡水鱼','loaf','一处钓场集齐三印，或食摊得两星'],
  ['果釉海烧','海鱼','jam','钓起一种海鱼，放流过任意鱼'],
  ['回游羹','金尾记录同种鱼','truffle','放流一尾金尾鱼']
];
function mealEffect(i){
  return [purse.along?'小杏分汤 · 航时 +7 秒':'航时 +5 秒',
    joined(1)?'栗团帮厨 · 再免一件半负重':'免一件负重',
    joined(2)?'蓝哨探潮 · 浓潮计时上限 ×0.4':'浓潮计时上限 ×0.6','每选一枚风印 +4 秒'][i];
}
function boxName(n){return (n>4?'★ ':'')+shipMenu[(n-1)%4][0]}
function boxEffect(n){return mealEffect((n-1)%4)+(n>4?'，精选 +3 秒':'')+(purse.sear===2?'，掌火 +2 秒':'')}
function learned(i){
  return [true,purse.stars>=2||fisheries.some((_,j)=>purse['bank'+j]===7),
    purse.released&&(purse.maxmullet||purse.maxbream||purse.maxray||purse.maxflying),purse.goldFree][i];
}
function provisions(i){
  if(trip)return;
  const list=el('entries'),box=purse.bento;
  list.replaceChildren();label('bookTitle','远行船饭');label('bookNote','');
  const detail=i!==undefined;
  const from=bookPage;
  entry(detail?'‹  重选食谱':'‹  '+chapters[from].title,()=>detail?provisions():showBook(from),'indexLink');
  if(!detail){
    if(box)guildCard('已装盒 · '+boxName(box),boxEffect(box)+'。登岛后点「换航路」开饭。');
    else guildCard('随行食盒　'+shipMenu.filter((_,j)=>learned(j)).length+' / 4','一航一盒，红旗边开饭。精选鱼额外补 3 秒。');
    if(box&&!purse.sear){
      if(distanceTo(kitchen)<3&&!s.air&&!s.swimming){
        entry('掌火 · 试做两段火候',()=>{if(!trip&&purse.bento===box&&!purse.sear)travel(()=>warmBox(box))},'on');
        note('点添柴让指针留在绿区。过半换火候。每盒一次，成功加 2 秒，离场或超时保留原餐。');
      }else entry('去食摊掌火 · 指路',()=>pointWalk(kitchen,'食摊'));
    }
    if(box)entry('去迷雾远征',()=>showBook(misty),'on');
    shipMenu.forEach(([name,kind,side,hint],j)=>{
      const open=learned(j);
      const b=entry((purse.fireMarks>>j&1?'♨ ':open?'':'◇ ')+name+'　·　'+(open?kind+(side?' + '+items[side].name:''):'待学'),()=>provisions(j));
      b.insertAdjacentHTML('afterbegin',miniature(['trout','loaf','jam','truffle'][j]));
      b.firstChild.style='width:38px;float:left;margin-right:10px';
      const sub=document.createElement('small');sub.textContent=open?mealEffect(j):hint;b.append(sub);
      b.disabled=!!box||!open;
    });
    note('掌火印 '+marks(purse.fireMarks)+' / 4 · 集齐后每盒自动加 2 秒。');
    if(!box&&from!==fishing)entry('查看湖畔垂钓',()=>showBook(fishing));
    return;
  }
  if(box||!learned(i))return provisions();
  const [name,kind,side]=shipMenu[i];
  guildCard(name+'　·　'+mealEffect(i),kind+' ×1'+(side?' + '+(purse[side]&&prime(side)===purse[side]?'★ ':'')+items[side].name+' ×1（有 '+purse[side]+'）':'')+'。选鱼即装盒。');
  let count=0;
  fishList.forEach((k,j)=>{
    const sea=j>=6&&j<=8||k==='flying';
    if(i===1&&sea||i===2&&!sea||i===3&&!(purse.goldFish&1<<j))return;
    for(const best of [false,true]){
      const n=best?prime(k):purse[k]-prime(k);
      if(!n)continue;
      count++;
      const b=entry((best?'★ ':'')+items[k].name+'（有 '+n+'） · 装盒'+(best?' +3 秒':''),()=>{
        if(!b.isConnected||!paused||trip||purse.bento||!learned(i)||!(best?prime(k):purse[k]-prime(k)))return;
        const extra={bento:i+1+(best?4:0),sear:purse.fireMarks===15?2:0};
        if(best)extra['q_'+k]=prime(k)-1;
        if(!exchange({[k]:-1,...side&&{[side]:-1}},extra))return;
        gesture('pan');ringBell(2);provisions();
      },best?'on':'');
      b.disabled=!!side&&!purse[side];
    }
  });
  if(!count)note('还缺'+kind+'，可去湖畔垂钓查水情。');
  if(side&&!purse[side])note(side==='truffle'?'去庭院培育松露。':'在群岛生活制作'+items[side].name+'。');
}

// A box has one turn on the fire. Reserve it before starting the clock,
// so closing the journal or reloading never yields a second attempt.
field('sear',0,2);field('fireMarks',0,15);
function warmBox(box){
  if(!box||purse.bento!==box||purse.sear||distanceTo(kitchen)>=3||s.air||s.swimming||!exchange({},{sear:1}))return;
  const face=Math.atan2(kitchen.x-s.x,s.z-kitchen.z);
  const angle=yaw,lift=pitch;
  pitch=.55;boom=Infinity;
  const space=a=>viewRange(zoom,s.x,s.y+1.18,s.z,-sin(a)*cos(pitch),sin(pitch),cos(a)*cos(pitch));
  yaw=face+(space(face+.52)>=space(face-.52)?.52:-.52);
  const i=(box-1)%4,heatSteps=[[.62,.3],[.36,.68],[.73,.38],[.32,.65]][i];
  let heat=.18,seconds=12,done=0,wait=0;
  const center=()=>heatSteps[Number(done>=1.6)],band=.14-.012*i;
  flames??=cookFire();flames.visible=true;notice=0;
  function finish(won){
    if(won)exchange({},{sear:2,fireMarks:purse.fireMarks|1<<i});
    stopTrip();showBook(hearthBook);provisions();
    label('bookNote',won?'火候刚好 · 出航再加 2 秒':'已收火 · 船饭照常保留');
    if(won){gesture('pan',kitchen);ringBell(2)}
  }
  return {id:hearthBook,timed:true,
    hud(){
      label('goal',(done<1.6?'入味':'收汁')+' '+Math.floor(done/3.2*100)+'% · '+Math.ceil(seconds)+' 秒');
      metre(heat,center()-band,center()+band);
      return heat>center()+band?'等火小些':'添柴';
    },
    act(){if(wait<=0&&heat<=center()+band){heat=min(1,heat+.17);wait=.17}},
    step(dt){
      seconds-=dt;wait-=dt;
      if(distanceTo(kitchen)>=3||s.air||s.swimming||purse.bento!==box)return finish(false);
      heat=max(0,heat-dt*(.17+.1*heat));
      if(abs(heat-center())<=band)done+=dt;
      if(done>=3.2||seconds<=0)return finish(done>=3.2);
      s.face=steer(s.face,Math.atan2(kitchen.x-s.x,s.z-kitchen.z),min(1,dt*7));
      s.work=min(1,(s.work||0)+dt*4);
    },
    draw(){flames.scale.y=.28+heat+.04*sin(seconds*22);flames.rotation.y=seconds},
    stop(){s.work=0;flames.visible=false;yaw=angle;pitch=lift;boom=Infinity}
  };
}
