// One optional thread at a time. Save milestones, never transient gestures.
let tour=0,tourFruit,tourStart,tourAction;
const tourKey='windvale-first';
function tourSet(i){
  tour=i;
  tourStart={x:s.x,z:s.z,yaw,pitch,soup:purse.soup};
  tourFruit=null;
  try{localStorage.setItem(tourKey,String(i))}catch{}
  el('tourGo').hidden=true;tourAction=null;
  endCoach();
}
function beginTour(){clearInvite();place(spawn);tourSet(1)}
function initTrailhead(args){
  el('tourGo').onclick=()=>tourAction?.();
  if([...args.keys()].some(k=>!['first','v','backend','inspect'].includes(k))||args.has('inspect')&&!args.has('first'))return;
  try{
    const step=localStorage.getItem(tourKey);
    if(step===null&&!localStorage.getItem(storeKey)&&!localStorage.getItem(journeyKey))beginTour();
    else if(/^[1-9]$/.test(step))tourSet(+step);
  }catch{}
}
function dismissTrailhead(){clearInvite();if(tour)tourSet(0)}
function teachStep(text,key,fn){
  const elKey=key&&el(key);
  if(elKey!==litKey){litKey?.classList.remove('showMe');elKey?.classList.add('showMe');litKey=elKey}
  const box=el('coach');
  box.hidden=false;tourAction=fn;el('tourGo').hidden=!fn;
  if(el('sayHint').textContent!==text){label('sayHint',text);speakHint(text,false)}
  return true;
}
function trailheadHud(){
  if(!tour)return nearbyTutor();
  if(trip){
    el('tourGo').hidden=true;
    if(trip.id===fishing){
      if(tour===6)return teachStep('鱼到手了！收竿去煮汤','jump',()=>{stopTrip();hud()});
      if(tour===5)coachMode=fishing;
    }else if(!trip.practice&&coachMode===null)return teachStep('先玩，回来再继续',null,()=>{stopTrip();hud()});
    return false;
  }
  if(tour===1){
    if(distanceTo(tourStart)<1.5)return teachStep('推左下圆盘，走几步','pad');
    tourSet(2);
  }
  if(tour===2){
    if(abs(yaw-tourStart.yaw)+abs(pitch-tourStart.pitch)<.12)return teachStep('拖动空白处，看看四周');
    tourSet(3);
  }
  if(tour===3){
    if(!tourFruit||purse.regrow[tourFruit.id])tourFruit=patches.filter(a=>a.kind==='berry'&&!purse.regrow[a.id]).sort((a,b)=>distanceTo(a)-distanceTo(b))[0];
    const k=['action','extra'].find(k=>!el(k).hidden&&el(k).textContent.includes('采集'));
    if(tourFruit)pointTo(tourFruit,'红果');
    return k?teachStep('点采集，收进背包',k):teachStep('跟着小杏，靠近红果','pad');
  }
  if(tour===4)return teachStep('看看刚捡到的东西','bag');
  if(tour===5)return teachStep('去湖边，先练一竿',null,()=>travel(()=>angleFish(0,false,null,true)));
  if(tour===6){
    if(!catches.some(([k])=>purse[k])){tourSet(5);return trailheadHud()}
    return teachStep('到食摊，炖湖鱼浓汤',null,()=>{
      arrive(kitchen.x,kitchen.z+2);showBook(hearthBook);
      const b=[...el('entries').querySelectorAll('button')].find(a=>a.textContent.startsWith('炖湖鱼'));
      if(b){b.classList.add('showMe');b.scrollIntoView({block:'center'});b.addEventListener('click',()=>{
        if(purse.soup>tourStart.soup){tourSet(7);backToWorld();hud()}
      })}
    });
  }
  if(tour===7){
    if(distanceTo(spawn)>9)return teachStep('汤做好了，去启程坡试飞',null,()=>{place(spawn);hud()});
    if(!s.glide)return teachStep(s.air?'再点一下，展开翅膀':'向前走，点一下跳跃','jump');
    tourSet(8);
  }
  if(tour===8)return teachStep('飞起来了！打开地图','quest');
  return teachStep('打开指南，自己选玩法',null,()=>{tourSet(0);openClass()});
}

// One field note per lesson, indexed like the two legacy practice star masks.
const hintsByLesson=[
 '冲刺时先放线，再反向控竿。精选鱼可以做船饭。',
 '越过石头后松开摇杆恢复体力。','顺着金色飞絮滑翔能抬高高度。','背包装满就先寄售，做背篓可以多采。','小杏受惊会跑开。松手等它停下再靠近。',
 '记线索，不要背固定顺序。','飞低了就找上升气流，冲刺留给直线。','木屋落成后可以回家存放材料。','留一罐果酱，赶路前吃能省体力。','风门点亮后可以借风过湖。','返程也要时间，装了货先找红旗。',
 '先认出口再潜深，取珠后留时间上浮。','把暂时用不到的材料存到家里。','看田地上的提示再施肥，成熟后收割。','试摆时先转方向，给门口留出通道。','提前做好下一单，少跑一次来回。',
 '开席前把菜单和背包对一遍。','留些食材做料理，剩下的再寄售。','交货前先看目的地和背包余量。','算一算卖价减买价，留心沿路货栈。','带栗团采集，带蓝哨去水边。','听哨时等小杏做完动作再回应。',
 '观察哪些柱子一起转，先调连动的。','点亮营火可以从地图重返营地。','等动物放松再定格，长按保存照片。','已唤醒的塔可在地图直接传送。','先在浅水练习上浮，再去深水。','小鹿逃跑时停住，等它自己回头。',
 '不同时间回村，熟人会换地方。','接信后在地图追踪收信人。','放慢脚步观察小鹿，别追着它跑。','沿海岸寻找漂来的木匣。','接近矮墙时留意跳跃键的变化。','查看印记页，挑还缺的那一枚。',
 '看水情选择深浅，瞄准绿区中央。','出发前装盒，给远征留些余量。','等白线进入绿色再起锅。','先试摆再确认，给客人留条路。','先转会带动旁边的齿轮。','材料不够时回林间采集。','青环尽量连穿，在直线用冲刺。',
 '店主烤面包时，在柜台旁等一等。','停下听回声，留心石壁间的天光。','记住羽片的顺序再去敲铃。','反复找不到入口时，沿水流找纹印。','先隔一段路听，再靠近金砂。','一趟先取一颗，熟悉路后再挑战双泉。'
];
const contextRules=[
 [/金尾/,34],[/拿竿|湖钓|海钓|溪钓/,0],[/采集|摇树/,3],[/喂红果|轻抚/,4],[/石阵|宝匣/,5],[/技巧赛/,40],[/顺风|金环/,6],[/庭院/,37],[/小院|木屋/,7],[/风门/,9],[/登岛|远征|出航/,10],[/星盘|纹印/,11],[/播种|收割/,13],[/家具/,14],[/交给|送餐/,15],[/开席|食摊/,16],[/工坊/,39],[/集市|寄售/,17],[/商会|交货/,18],[/货栈/,19],[/栗团|蓝哨/,20],[/听哨/,21],[/松雪驿|火种|营火/,23],[/敲铃|唤醒风铃/,25],[/送信|来信/,29],[/幼鹿/,30],[/漂流/,31],[/齿轮/,38],[/面包/,41],[/聆听|循迹/,42],[/羽片/,43],[/潮纹|叶纹/,44],[/金砂/,45],[/取珠/,46]
];
function fieldLesson(){
  if(trip)return lessonsBook.findIndex(a=>a[2]===trip.id);
  if(s.depth||s.swimming)return 26;
  if(s.glide)return 2;
  if(onRidge()||s.climb)return 32;
  if(inGrotto())return 44;
  for(const id of ['action','extra']){
    const b=el(id);
    if(!b.hidden){
      const r=contextRules.find(([re])=>re.test(b.textContent));
      if(r)return r[1];
    }
  }
  return -1;
}
let lastInvite=-1,offered=-1,offerTime=0,seenTips=new Set(),mutedTips=false;
try{
  const a=JSON.parse(localStorage.getItem('windvale-tips'));
  if(Array.isArray(a))seenTips=new Set(a.filter(Number.isInteger));
  mutedTips=localStorage.getItem('windvale-quiet')==='1';
}catch{}
function clearInvite(){
  if(offered!==-1){offered=-1;el('tourGo').hidden=true;tourAction=null;endCoach()}
}
function nearbyTutor(){
  if(mutedTips||coachMode!==null||trip?.practice||photo||trip?.timed){
    if(offered!==-1){offered=-1;el('tourGo').hidden=true;el('coach').hidden=true;tourAction=null}
    return false;
  }
  if(s.time>=lastInvite&&s.time<lastInvite+.33)return offered>=0;
  lastInvite=s.time;
  const i=fieldLesson();
  if(offered!==i){clearInvite();offerTime=s.time}
  if(i<0||didStudy(i)||seenTips.has(i)&&offered<0)return false;
  if(offered===i){
    if(s.time-offerTime>7)clearInvite();
    return offered>=0;
  }
  seenTips.add(i);
  try{localStorage.setItem('windvale-tips',JSON.stringify([...seenTips]))}catch{}
  offered=i;
  const [icon,title,,step]=lessonsBook[i];
  return teachStep(icon+' '+(step?step.split('|')[1]:'水边点拿竿，先看浮漂'),null,()=>{
    clearInvite();lessonIndex=i;lessonStep=0;lessonGroup=schoolGroups.findIndex(g=>g.includes(i));showBook(-11)
  });
}
function regionalClass(id){
  if(id===-11)return;
  const candidates=lessonsBook.map((a,i)=>a[2]===id?i:-1).filter(i=>i>=0);
  const n=candidates.find(i=>!didStudy(i))??candidates[0];
  if(n===undefined||id===-2)return;
  label('teach','✦ '+lessonsBook[n][1]);
  el('teach').onclick=()=>{lessonIndex=n;lessonStep=0;lessonGroup=schoolGroups.findIndex(g=>g.includes(n));showBook(-11)};
}
function guideShelf(list){
  const input=document.createElement('input'),result=document.createElement('div');
  input.type='search';input.placeholder='找玩法 · 例如 钓鱼、滑翔、建造';input.id='findGuide';
  input.setAttribute('aria-label','搜索玩法指南');list.append(input,result);
  const aliases={钓鱼:[0,34],滑翔:[2,6,40],建造:[7,14,37],伙伴:[4,20,21],烹饪:[8,15,16,35,36],摄影:[24],攀爬:[1,32],远征:[10,35],贸易:[17,18,19],寻宝:[5,22,43,45],潜水:[11,26,46]};
  input.oninput=()=>{
    result.replaceChildren();
    const t=input.value.trim();
    if(!t)return;
    lessonsBook.forEach(([icon,title,id,...steps],i)=>{
      if(aliases[t]?.includes(i)||title.includes(t)||hintsByLesson[i].includes(t)||steps.some(a=>a.includes(t)))
        packButton(result,icon+' '+title,()=>{lessonIndex=i;lessonStep=0;lessonGroup=schoolGroups.findIndex(g=>g.includes(i));again('')});
    });
    if(!result.childElementCount)result.textContent='没找到，试试下面的分类';
  };
  entry(mutedTips?'开启沿途提示':'关闭沿途提示',()=>{
    mutedTips=!mutedTips;clearInvite();
    try{localStorage.setItem('windvale-quiet',+mutedTips)}catch{}
    again('');
  });
}
