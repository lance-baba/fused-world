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
    if(i===26&&submerged())label('sayHint','金灯朝南，蓝灯朝北');
    if(s.time-offerTime>7)clearInvite();
    return offered>=0;
  }
  seenTips.add(i);
  try{localStorage.setItem('windvale-tips',JSON.stringify([...seenTips]))}catch{}
  offered=i;
  const [icon,title,,step]=lessonsBook[i];
  return teachStep(icon+' '+(i===26&&submerged()?'金灯朝南，蓝灯朝北':step?step.split('|')[1]:'水边点拿竿，先看浮漂'),null,()=>{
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

const chartState={x:0,z:-18,k:1.68,layer:0,group:0,marks:[],known:new Set(),points:[]};
const regions=[['启程坡',0,54],['风车村',-57,25],['青岚湖',6,-26],['雪线',-16,-166],['雾松林',-54,-42],['赤陶岭',62,-28],['西岸',-116,43],['风绳岭',76,68]];
let lastSurvey=-1,selectedPlace=null;
function saveChart(){
  try{localStorage.setItem('windvale-map',JSON.stringify([chartState.marks,[...chartState.known]]))}catch{}
}
function surveyLand(){
  if(s.time-lastSurvey<1&&s.time>=lastSurvey)return;
  lastSurvey=s.time;
  for(const [name,x,z] of regions)if(!chartState.known.has(name)&&hypot(x-s.x,z-s.z)<26){chartState.known.add(name);saveChart()}
}
function chartPoints(){
  const c=chartState,all=[];
  function point(p,title,icon,group,note){
    all.push({x:p.x,z:p.z,title,icon,group,note,layer:c.layer});
  }
  if(c.layer===1){
    for(const p of hollows)point(p,p.title,'⌒',3,'沿暗河找纹印');
    glyphs.forEach((p,i)=>{if(save.roots&1<<i)point(p,p.title,'✧',3,'已经触摸')});
  }else if(c.layer===2){
    point(moonVault.gates[3],'鲸歌沉城','◇',3,'湖西南 · 下潜四米，寻找粉色光门');
    point({x:5,z:-21},'青岚潜点','≋',3,'先在浅处练习上浮');
    point({x:6,z:-16},'鲸歌峡','≋',3,'潜到八米，沿海草林向南游，抬头看鲸');
    point({x:6,z:-11},'沉星仪','✧',3,'金色日轮下，银鱼沿湖巡游');
    point({x:-3,z:-31},'西珊瑚庭','✧',3,'在西侧看鳐群滑过塔尖');
    point({x:14,z:-34},'东珠塔','✧',3,'蓝灯朝北，金灯朝南');
    if(diveStart&&submerged())point(diveStart,'入水处','◎',3,'从这里下潜');
    if(s.depth||purse.pearl)for(const p of seals)point(p,p.title,'◇',3,'深度 '+Math.round(-p.y)+' 米');
  }else{
    goals.forEach((p,i)=>point(p,p.title,lit(i)?'◆':'◇',3,lit(i)?'已唤醒 · 可在下方传送':'敲铃后可传送'));
    for(const p of moonVault.gates)point(p,p.title,'◇',3,purse[p.id+'Seal']&4?'已唤醒 · 隔天可再访':'走近光门');
    point({x:33,z:153},'月潮遗迹','◇',3,'双拱东侧，沿灯上行');
    point(spawn,'启程坡','⚑',3,'练习起跳和滑翔');
    point(kitchen,'湖畔食摊','♨',1,'料理、晚席和村民委托');
    point(plot,'风铃小屋','⌂',1,'庭院与仓箱');
    point(ferry,'迷雾渡口','⚓',3,'先准备好远行船饭');
    point(petMeadow,'小杏的草坡','♧',2,'慢慢走近，准备两颗红果');
    if(c.k>6)for(const p of relics)if(save.echo&p.bit)point(p,p.name,'✦',3,'已聆听 · 沿栈道走');
    point(trail[0],'北岸栈桥','⌒',3,'沿木板路去听回声');
    point(lodge,'松帆驿','⌂',1,'歇脚，看看谁回来了');
    point(snowPost,'松雪驿','△',3,'沿红旗登山');
    if(purse.snowFire===2)point(snowCamp,'雪线营地','△',3,'已点燃营火');
    for(const a of depots)point(a,a.title+'货栈','◈',1,'当地出产'+a.name);
    for(const a of world.people)point(a,a.title,'♙',2,a.home||'到附近说说话');
    for(const a of world.inns)point(a,a.title,'⌂',1,a.name);
    for(const a of hollows)point(a,a.title,'⌒',3,'切到洞穴查看暗河');
    for(const a of finds)if(save.seek[a.id])point(a,a.title,'✿',3,a.flower);
    if(c.group===4)for(const a of patches)if(!purse.regrow[a.id]&&distanceTo(a)<35)point(a,items[a.kind].name,'✧',4,'附近可采集');
  }
  return [...c.marks.filter(m=>m.layer===c.layer),...all.filter(a=>!c.group||a.group===c.group)];
}
function chartFocus(layer){
  const c=chartState;
  Object.assign(c,layer===1?{x:-96,z:42,k:13}:layer===2?{x:6,z:-30,k:13}:{x:0,z:-18,k:1.68},{layer,group:0});
  previewPath=null;selectedPlace=null;drawMap();
}
function chartInfo(){
  const c=chartState,a=selectedPlace,b=el('landInfo');
  b.replaceChildren();
  const title=document.createElement('strong');
  b.append(title);
  title.textContent=a?a.title+' · '+Math.round(distanceTo(a))+' 米':'海拔 '+Math.round(s.y)+' 米　·　走过 '+c.known.size+' / '+regions.length+' 区';
  b.append(a?a.note||'自定路标':c.layer?'拖动查看，点图标选地点':'双指缩放，轻点空白处标路');
  if(!a){if(escort)packButton(b,'结束导航',()=>{forgetRoute();drawMap()});return}
  b.append(document.createElement('br'));
  function aimHere(){
    forgetRoute();walkingTo=null;stopTrail();followLetter=false;fieldTarget={...a};backToWorld();hud();
  }
  packButton(b,'只看方向',aimHere);
  if(a.saved)packButton(b,'删除标记',()=>{c.marks=c.marks.filter(m=>m!==a);selectedPlace=null;saveChart();drawMap()});
  else packButton(b,'留标记',()=>{
    b.replaceChildren(title);
    for(const [icon,name] of [['✦','宝藏'],['✧','资源'],['❀','风景'],['⚑','待探索']])packButton(b,icon+name,()=>{
      if(c.marks.length>=32){title.textContent='已满 32 枚，请先删除一枚';return}
      selectedPlace={x:a.x,z:a.z,layer:c.layer,icon,title:name,saved:true};
      c.marks.push(selectedPlace);saveChart();drawMap();
    });
  });
  navPanel(b,a);
}
function installChart(){
  const c=chartState,map=el('map'),fingers=new Map();
  try{
    const [m,k]=JSON.parse(localStorage.getItem('windvale-map'));
    c.marks=m.filter(a=>a?.saved&&typeof a.title==='string'&&typeof a.icon==='string'&&Number.isFinite(a.x)&&Number.isFinite(a.z)).slice(0,32);
    c.known=new Set(regions.map(r=>r[0]).filter(v=>k.includes(v)));
  }catch{}
  const coords=e=>{const r=map.getBoundingClientRect();return {x:(e.clientX-r.left-r.width/2)*map.width/r.width,z:(e.clientY-r.top-r.height/2)*map.height/r.height}};
  const pan=(x,z,k)=>{
    c.x=clamp(x,-173,173);c.z=clamp(z,-212,172);c.k=clamp(k,1.65,24);drawMap();
  };
  for(const [i,b] of [...el('layers').children].entries())b.onclick=()=>chartFocus(i);
  for(const [i,b] of [...el('filters').children].entries())b.onclick=()=>{previewPath=null;selectedPlace=null;c.group=i;drawMap()};
  el('inMap').onclick=()=>pan(c.x,c.z,c.k*1.65);
  el('outMap').onclick=()=>pan(c.x,c.z,c.k/1.65);
  el('locate').onclick=()=>{chartFocus(s.depth?2:inGrotto()?1:0);pan(s.x,s.z,9)};
  let drag=false,anchor;
  function mid(){
    const [a,b=a]=fingers.values();
    return {x:(a.x+b.x)/2,z:(a.z+b.z)/2,d:max(1,hypot(a.x-b.x,a.z-b.z))};
  }
  map.onpointerdown=e=>{
    if(e.isTrusted)map.setPointerCapture(e.pointerId);fingers.set(e.pointerId,coords(e));drag=fingers.size>1;anchor=mid();
  };
  map.onpointermove=e=>{
    if(!fingers.has(e.pointerId))return;
    fingers.set(e.pointerId,coords(e));const a=mid();
    if(!drag&&hypot(a.x-anchor.x,a.z-anchor.z)<9)return;
    drag=true;
    const k=clamp(c.k*a.d/anchor.d,1.65,24);
    pan(c.x+anchor.x/c.k-a.x/k,c.z+anchor.z/c.k-a.z/k,k);anchor=a;
  };
  map.onpointercancel=map.onpointerup=e=>{
    fingers.delete(e.pointerId);if(fingers.size)anchor=mid();
  };
  map.onwheel=e=>{e.preventDefault();pan(c.x,c.z,c.k*exp(-e.deltaY*.002))};
  map.onclick=e=>{
    previewPath=null;
    if(drag){drag=false;return}
    const p=coords(e),x=c.x+p.x/c.k,z=c.z+p.z/c.k;
    const hit=c.points.find(a=>hypot(x-a.x,z-a.z)*c.k<34);
    if(hit)selectedPlace=hit;
    else if(fieldTarget&&hypot(fieldTarget.x-x,fieldTarget.z-z)*c.k<24)selectedPlace=fieldTarget=null;
    else if(abs(x)<=172&&z>=-172-clamp(86-2*abs(x+16),0,42)&&z<=172)
      selectedPlace=fieldTarget={x,z,layer:c.layer,title:'我的路标'};
    else selectedPlace=null;
    drawMap();
  };
}
function drawMap(){
  const c=chartState,m=el('map'),g=m.getContext('2d'),w=m.width,h=m.height,k=c.k;
  const X=x=>w/2+(x-c.x)*k,Z=z=>h/2+(z-c.z)*k;
  if(!relief){
    relief=document.createElement('canvas');relief.width=800;relief.height=840;
    const r=relief.getContext('2d'),im=r.createImageData(800,840);
    for(let j=0;j<840;j++)for(let i=0;i<800;i++){
      const x=i*.5-200,z=j*.5-220,v=z< -113&&abs(x+16)<38?max(bed(x,z),alpinePoint(x,-119-z)):bed(x,z);
      const snow=z< -113&&v>29,land=v>0;
      const shade=.94+.16*clamp(bed(x+1,z+1)-v,-1,1)+.045*sin(i*70+j*117);
      let rgb=snow?[212,230,224]:land?[(x< -33?88:132)+v*2,155+v,106+v]:[40,147+max(-67,v*4),153+max(-52,v*3)];
      if(abs(v)<.45||land&&road(x,z)<1.12)rgb=[254,220,148];
      const l=4*(800*j+i);
      for(let t=0;t<3;t++)im.data[l+t]=rgb[t]*shade*(land&&v%5<.38?.8:1);
      im.data[l+3]=255;
    }
    r.putImageData(im,0,0);
    for(const [x,z,h,pine] of world.woods.roots){
      if(h<4)continue;
      r.fillStyle=pine?'#244d428c':'#30583466';
      const u=(x+200)*2,v=(z+220)*2;
      r.beginPath();r.moveTo(u,v-3);r.lineTo(u-2.1,v+2);r.lineTo(u+2.1,v+2);r.fill();
    }
  }
  g.fillStyle='#174759';g.fillRect(0,0,w,h);
  g.drawImage(relief,X(-200),Z(-220),400*k,420*k);
  function ink(text,x,y,size=27,color='#fff2c6'){
    g.textAlign='center';g.font='bold '+size+'px serif';g.lineJoin='round';g.lineWidth=6;g.strokeStyle='#16393ce0';g.strokeText(text,x,y);g.fillStyle=color;g.fillText(text,x,y)
  }
  function line(points,color,width){
    g.beginPath();for(const p of points)g.lineTo(X(p.x),Z(p.z));g.lineWidth=width;g.lineCap='round';g.strokeStyle=color;g.stroke();
  }
  if(c.layer===1){
    g.fillStyle='#071c2fe6';g.fillRect(0,0,w,h);
    const tunnel=Array.from({length:36},(_,i)=>({x:i-113,z:brook(i-113)}));
    line(tunnel,'#48726e',k*6);line(tunnel.map(p=>({...p,z:stream(p.x)})),'#7bd0ca',k);
  }else if(c.layer===2){
    g.fillStyle='#07354d99';g.fillRect(0,0,w,h);
    g.fillStyle='#a2e6de78';
    for(let j=0;j<h;j+=3)for(let i=0;i<w;i+=3){
      const x=c.x+(i-w/2)/k,z=c.z+(j-h/2)/k,v=bed(x,z);
      if(v<0&&floor(v/2)!==floor(bed(x+3/k,z+3/k)/2))g.fillRect(i,j,3,3);
    }
  }else{
    for(const [title,x,z] of regions){
      if(!c.known.has(title)){
        const fog=g.createRadialGradient(X(x),Z(z),0,X(x),Z(z),k*52);
        fog.addColorStop(0,'#e3e5ce96');fog.addColorStop(1,'#eeeace00');g.fillStyle=fog;g.fillRect(X(x)-52*k,Z(z)-52*k,104*k,104*k);
      }
    }
    line(trail,'#f7cf91',4);
    if(k>4)for(const [x,z] of currents)ink('≋',X(x),Z(z),26);
  }
  const path=previewPath||((escort?.target.layer||0)===c.layer&&escort?.path.slice(escort.at));
  if(path?.length){
    line(path,'#183836',10);g.setLineDash([12,7]);line(path,'#fff19f',6);g.setLineDash([]);
  }
  c.points=[];
  const near=(x,z,r)=>c.points.some(b=>hypot(x-X(b.x),z-Z(b.z))<r);
  for(const a of chartPoints().sort((a,b)=>Number(!!b.saved)-Number(!!a.saved))){
    const x=X(a.x),z=Z(a.z);
    if(x<10||z<12||x>w-10||z>h-10||x>w-112&&z>h-360||near(x,z,k>6?68:59))continue;
    c.points.push(a);
    g.beginPath();g.arc(x,z,23,0,TAU);g.fillStyle=a.saved?'#883f36':'#193c40';g.fill();g.strokeStyle='#ffd993';g.lineWidth=3;g.stroke();
    const house='M-13 0L0 -12L13 0M-9 -3V11H9V-3M0 11V5';
    const icon=({'⌂':house,'♨':'M-13 1Q0 24 13 1ZM-6 -3Q-10 -7 -6 -11M4 -3Q0 -7 4 -11','⌒':'M-14 10Q0 -32 14 10H5Q0 -8 -5 10Z','⚓':'M0 -12V12M-12 3Q0 20 12 3M-7 -5H7','⚑':'M-8 13V-12L11 -6L-8 1','♙':'M-11 11Q0 -6 11 11M-6 -6A6 6 0 1 0 6 -6A6 6 0 1 0 -6 -6','△':'M-13 10L0 -12L13 10ZM-6 0H6','≋':'M-12 -3Q-6 -10 0 -3T12 -3M-12 6Q-6 -1 0 6T12 6','♧':'M-11 -11L0 -5L11 -11L9 4L0 12L-9 4Z','◈':'M0 -12L12 0L0 12L-12 0ZM-4 0H4'})[a.icon];
    if(icon){
      g.save();g.translate(x,z);g.strokeStyle='#ffe7aa';g.lineWidth=3.4;g.stroke(new Path2D(icon));g.restore();
    }else ink(a.icon,x,z+10,30);
  }
  const taken=[];
  for(const a of c.points){
    if((k<4&&a.group!==3||k<14&&a.group===4)&&!a.saved)continue;
    const x=X(a.x),z=Z(a.z)-35;
    if(near(x,z-10,30)||taken.some(t=>abs(t.x-x)<152&&abs(t.z-z)<36))continue;
    taken.push({x,z});ink(a.title,x,z,24);
  }
  if(!c.layer&&k<4){ink('千  帆  海',X(-125),Z(104),31,'#c3e4dc');ink('雪  线',X(49),Z(-146),26)}
  const hit=selectedPlace||fieldTarget;
  if(hit&&(hit.layer||0)===c.layer)ink('◎',X(hit.x),Z(hit.z)+15,52,'#ffcb60');
  g.save();g.translate(X(s.x),Z(s.z));g.rotate(s.face);
  const arrow=new Path2D('M0 -23L15 16L0 8L-15 16Z');
  g.strokeStyle='#16383b';g.lineWidth=7;g.stroke(arrow);g.fillStyle='#fff';g.fill(arrow);g.restore();
  ink('↑ N',w-58,51);ink(Math.round(100/k)+' m',85,h-48,24);
  g.fillStyle='#ffedbb';g.fillRect(35,h-35,100,4);
  for(const [id,n] of [['layers',c.layer],['filters',c.group]])[...el(id).children].forEach((b,i)=>b.setAttribute('aria-pressed',i===n));
  el('filters').hidden=!!c.layer;
  chartInfo();
}

// Self-contained A*. Data snapshot uses metre samples and the current save's collision mask.
function walkSearch({w,h,height,cost,start,goal}){
  const heap=[],from=new Int32Array(h*w).fill(-1),score=new Float64Array(h*w).fill(Infinity);
  const x=i=>i%w,z=i=>Math.floor(i/w),dist=i=>Math.hypot(x(i)-x(goal),z(i)-z(goal));
  function offer(i,d,p){
    if(score[i]<=d)return;
    score[i]=d;from[i]=p;
    let j=heap.length;
    const item=[d+dist(i),i,d];
    while(j&&heap[(j-1)>>1][0]>item[0]){heap[j]=heap[(j-1)>>1];j=(j-1)>>1}
    heap[j]=item;
  }
  function pop(){
    const first=heap[0],last=heap.pop();
    if(heap.length){
      let i=0;
      while(2*i+1<heap.length){
        let j=i*2+1;
        if(j+1<heap.length&&heap[j+1][0]<heap[j][0])j++;
        if(heap[j][0]>=last[0])break;
        heap[i]=heap[j];i=j;
      }
      heap[i]=last;
    }
    return first;
  }
  if(!cost[start])return [];
  offer(start,0,-1);
  let end=-1,closest=3.15;
  while(heap.length){
    const [,i,d]=pop();
    if(d>score[i])continue;
    if(dist(i)<closest){end=i;closest=dist(i);if(closest<=1)break}
    const can=j=>cost[j]&&height[j]-height[i]<.87&&height[j]-height[i]>-2.52;
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
      if(!a&&!b||x(i)+a<0||x(i)+a>=w)continue;
      const j=i+a+b*w;
      if(!can(j)||a&&b&&(!can(i+a)||!can(i+b*w)))continue;
      offer(j,d+(a&&b?1.4143:1)*cost[j]+Math.abs(height[j]-height[i])*1.7,i);
    }
  }
  const result=[];
  while(end!==-1){result.push(end);end=from[end]}
  return result.reverse();
}
let walkTicket=0,pathWorker=null,escort=null,previewPath=null;
function forgetRoute(){
  walkTicket++;pathWorker?.cancel();pathWorker=null;
  previewPath=escort=null;el('windLine').hidden=true;el('halt').hidden=true;
}
async function walkPlan(a){
  const source={x:s.x,z:s.z},layer=a.layer||0;
  if(a.x< -172||a.x>172||a.z< -214||a.z>172)return [];
  if(layer===2||s.swimming||s.air||s.depth||trip||s.climb||s.vault||s.draft)return [];
  if(layer!==Number(!!inGrotto()))return [];
  // Snap elevated routes only when both endpoints share the same deck.
  if(!layer&&abs(trailFloor(s.x,s.z)-s.y)<.45&&Number.isFinite(trailFloor(a.x,a.z))){
    const line=[];
    for(const {a:p,b,i,length,dx,dz} of trailSteps.slice(0,13)){
      const count=Math.ceil(length/.6);
      for(let j=0;j<=count;j++){
        const d=j*length/count;
        line.push({x:p.x+d*dx,z:p.z+d*dz,y:elevation(i,d)});
      }
    }
    const closest=p=>line.reduce((best,t,i)=>hypot(t.x-p.x,t.z-p.z)<hypot(line[best].x-p.x,line[best].z-p.z)?i:best,0);
    const l=closest(s),r=closest(a);
    if(distanceTo(line[l])<1.32&&hypot(line[r].x-a.x,line[r].z-a.z)<1.32)
      return l<r?line.slice(l,r+1):line.slice(r,l+1).reverse();
    return [];
  }
  if(layer===0&&underVault(s.x,s.z)&&s.y<vaultTop(s.z)-.2)return [];
  const token=walkTicket,loX=max(-172,floor(min(s.x,a.x))-42),loZ=max(-214,floor(min(s.z,a.z))-42);
  const w=min(172,Math.ceil(max(s.x,a.x))+42)-loX+1,h=min(172,Math.ceil(max(s.z,a.z))+42)-loZ+1;
  const height=new Float32Array(w*h),cost=new Float32Array(w*h);
  const index=p=>Math.round(p.x)-loX+(Math.round(p.z)-loZ)*w;
  const start=index(s),goal=index(a);
  let stamp=performance.now();
  for(let j=0;j<h;j++){
    const z=loZ+j;
    for(let i=0;i<w;i++){
      const x=loX+i,k=i+j*w,b=bed(x,z);
      if(layer){
        if(x< -113||x> -78||abs(z-brook(x))>4||hillSolid(x,shelf(x,z),z,.38))continue;
        height[k]=shelf(x,z);cost[k]=1;continue;
      }
      if(z< -172-clamp(86-2*abs(x+16),0,42)||abs(x-ridgeX)<3&&abs(z-66)<12||underVault(x,z)||underHill(x,b,z))continue;
      const y=surface(x,z,b);
      if(y<.26||y-b>2.1||lodgeBlock(x,z)||purse.cabin&&abs(x-plot.x)<3&&abs(z-plot.z)<2.7)continue;
      if(purse.spire===2&&works.some(p=>abs(x-p.x)<1.6&&abs(z-p.z)<1.1))continue;
      height[k]=y;cost[k]=road(x,z)<1.32?1:1.24;
    }
    if(performance.now()-stamp>5){
      await new Promise(r=>setTimeout(r,0));
      if(token!==walkTicket)return [];
      stamp=performance.now();
    }
  }
  function block(x,z,rx,rz,round,bottom=-Infinity,top=Infinity){
    for(let j=max(0,Math.ceil(z-rz-loZ));j<=min(h-1,z+rz-loZ);j++)
      for(let i=max(0,Math.ceil(x-rx-loX));i<=min(w-1,x+rx-loX);i++){
        const k=i+j*w;
        if(height[k]>=bottom-.3&&height[k]<=top+.25&&(!round||hypot(x-loX-i,z-loZ-j)<=rx))cost[k]=0;
      }
  }
  if(!layer)for(const [x,z] of world.woods.roots)block(x,z,.83,.83,true);
  for(const p of barriers)block(p.x,p.z,(p.hx||p.r)+.54,(p.hz||p.r)+.54,!p.hx,p.bottom,p.top);
  if(!cost[start]&&abs(s.y-height[start])<.55)cost[start]=1.6;
  const data={w,h,height,cost,start,goal};
  const path=await new Promise(resolve=>{
    let worker,url;
    const finish=v=>{worker?.terminate();if(url)URL.revokeObjectURL(url);if(worker===pathWorker)pathWorker=null;resolve(v)};
    try{
      url=URL.createObjectURL(new Blob(['onmessage=e=>postMessage(('+walkSearch.toString()+')(e.data))'],{type:'text/javascript'}));
      worker=pathWorker=new Worker(url);
      worker.cancel=()=>finish([]);worker.onmessage=e=>finish(e.data);
      worker.onerror=e=>{e.preventDefault();finish(walkSearch(data))};
      worker.postMessage(data);
    }catch{finish(walkSearch(data))}
  });
  if(token!==walkTicket||distanceTo(source)>1||!path.length)return [];
  return path.map(i=>({x:loX+i%w,z:loZ+floor(i/w),y:height[i]}));
}
function navPanel(container,target){
  const choices=document.createElement('div');container.append(choices);
  const btn=(name,fn)=>packButton(choices,name,fn);
  if(escort)btn('结束导航',()=>{forgetRoute();fieldTarget=null;drawMap()});
  const info=document.createElement('div');container.append(info);
  btn('规划路线',async()=>{
    forgetRoute();const id=walkTicket;
    choices.replaceChildren();info.textContent='正在找路…';
    const path=await walkPlan(target);
    if(id!==walkTicket||selectedPlace!==target||el('atlas').hidden||el('panel').hidden)return;
    if(!path.length){
      info.textContent=s.swimming||target.layer===2?'潜水请手动控制，点追踪辨认方向':trip?'先结束当前活动':'没有安全步道，请手动攀爬、滑翔或换个落脚点';
      return;
    }
    const xx=path.map(p=>p.x),zz=path.map(p=>p.z);
    const left=min(...xx),right=max(...xx),top=min(...zz),bottom=max(...zz);
    Object.assign(chartState,{x:(left+right)/2,z:(top+bottom)/2,k:min(13,560/(right-left+1),500/(bottom-top+1))});
    previewPath=path;drawMap();el("landInfo").scrollIntoView({block:"nearest"});
  });
  if(!previewPath){
    if(!target.layer&&s.y-bed(target.x,target.z)>6&&distanceTo(target)>9)
      info.textContent='下坡可试着手动滑翔，注意体力和落脚点';
    return;
  }
  const path=previewPath;
  const length=path.reduce((d,p,i)=>i?d+hypot(p.x-path[i-1].x,p.z-path[i-1].z):0,0);
  choices.replaceChildren();
  info.textContent='步行约 '+Math.ceil(length)+' 米 · '+(length>20?'推摇杆接管':'到附近停下');
  function depart(auto){
    if(distanceTo(path[0])>1.5||trip||s.air||s.swimming){forgetRoute();drawMap();return}
    stopTrail();walkingTo=null;followLetter=false;fieldTarget=null;
    escort={path,at:0,auto,target,blocked:0,last:Infinity};
    previewPath=null;backToWorld();hud();
  }
  btn('风迹引路',()=>depart(false));btn('自动赶路',()=>depart(true));
}
function routePilot(dx,dz,dt){
  const r=escort;
  if(!r)return;
  if(trip||s.swimming||s.draft){forgetRoute();return}
  if(r.auto&&(hypot(dx,dz)>.04||s.air||s.climb||s.vault||s.tumble||sprint)){
    r.auto=false;message('已接管 · 保留风迹');return;
  }
  let p=r.path[r.at];
  if(!r.auto){
    for(let i=r.at+1;i<min(r.at+10,r.path.length);i++)if(distanceTo(r.path[i])<distanceTo(p))p=r.path[r.at=i];
  }
  while(p&&distanceTo(p)<(r.auto?.32:1.35)){p=r.path[++r.at];r.last=Infinity}
  if(!p){forgetRoute();message('已到附近 · '+r.target.title);return}
  if(!r.auto)return;
  const gap=distanceTo(p),a=Math.atan2(p.x-s.x,s.z-p.z);
  r.blocked=gap>=r.last-.002?r.blocked+dt:0;r.last=gap;
  const u=s.x+.34*sin(a),v=s.z-.34*cos(a),rise=surface(u,v,s.y)-s.y;
  if(rise>.34||rise<-.915||surface(u,v,s.y)<.16||r.blocked>.7||gap>2.6||
     !purse.encFawn&&hypot(s.x-shoreTales.fawn.x,s.z-shoreTales.fawn.z)<2.7){
    r.auto=false;message('前面需要你来走');return;
  }
  yaw=steer(yaw,a,dt*2.3);pitch=mix(pitch,.22,dt*3);
  const rate=rise<-.36?.52:.84;return [rate*sin(a-yaw),rate*cos(a-yaw)];
}
function windHud(){
  const r=escort,stop=el('halt');
  if(!r)return;
  stop.hidden=false;label('halt',r.auto?'停止赶路':'收起风迹');
  pointTo(r.path[min(r.path.length-1,r.at+2)],r.target.title);
  label('range',Math.ceil(distanceTo(r.target))+' m');
  const canvas=el('windLine'),g=canvas.getContext('2d');
  canvas.hidden=false;
  if(canvas.width!==innerWidth||canvas.height!==innerHeight){canvas.width=innerWidth;canvas.height=innerHeight}
  g.clearRect(0,0,canvas.width,canvas.height);
  camera.updateMatrixWorld();
  const v=new THREE.Vector3();
  g.shadowColor='#57441a';g.shadowBlur=3;
  let last=null;
  for(let i=r.at;i<min(r.path.length,r.at+15);i++){
    const p=r.path[i];if(distanceTo(p)<1.7)continue;
    const q=r.path[i+1]||r.path[i-1]||p;
    const drift=.63+.16*sin(s.time*3-i);
    v.set(p.x+(q.z-p.z)*drift,p.y+.49+.17*sin(s.time*3-i),p.z-(q.x-p.x)*drift).project(camera);
    if(abs(v.z)>1||abs(v.x)>.96||abs(v.y)>.92)continue;
    const x=(1+v.x)*innerWidth*.5,y=(1-v.y)*innerHeight*.5;
    if(last&&hypot(x-last.x,y-last.y)<90){
      g.strokeStyle='#ffeb9d9c';g.lineWidth=1.5;
      g.beginPath();g.moveTo(last.x,last.y);g.quadraticCurveTo((x+last.x)/2+4,(y+last.y)/2,x,y);g.stroke();
    }
    last={x,y};
    g.beginPath();g.ellipse(x,y,6,2.3,-.5,0,TAU);
    g.fillStyle='rgba(255,239,142,'+(.65+.35*sin(i-s.time*3))+')';g.fill();
  }
}

// Rank real opportunities, without creating a daily timer, reward or obligation.
let nextIdeas=0;
function dayIdeas(){
  const weather=uniforms.weather.value.x>.4,late=dusk||watchIndex()===3;
  const pool=[[],[],[]];
  function add(group,i,title,why,point,priority){
    const distance=distanceTo(point);
    const rank=priority+max(0,3-distance/24)+(didStudy(i)?0:1);
    pool[group].push({group,i,title,why,point,distance,rank});
  }
  const catchNow=catches.find(([key])=>purse[key]);
  if(catchNow)add(0,8,'一碗热鱼汤','背包里的'+catchNow[1]+'可以煮汤，吃完再去爬坡。',kitchen,10);
  if(purse.berry>=2)add(0,8,'做一罐果酱','已经有两颗红果，去食摊试试。',kitchen,6);
  if(!purse.cabin&&purse.wood>=2&&purse.sand)add(0,7,'今天盖小屋','两份木头和一份晶砂都齐了。',plot,11);
  if(purse.cabin&&purse.crop>=61)add(0,13,'麦子熟了','回小院收割，留点金麦烤面包。',plot,12);
  if(purse.cabin)add(0,37,'整理小院','回家看看花箱装在哪儿最合适。',plot,4);
  const resource=patches.filter(a=>!purse.regrow[a.id]&&a.kind===(!purse.cabin&&purse.wood>=2?'sand':'wood')).sort((a,b)=>distanceTo(a)-distanceTo(b))[0];
  if(resource&&packLoad()<packLimit())add(0,3,'去林间备料','顺路采一份'+items[resource.kind].name+'，留给家园。',resource,4);
  add(0,17,'看看今天的行情','到晴岬货栈看看海盐的价格。',depots[0],3);
  add(1,0,weather?'雨中的鱼讯':'去芦湾抛一竿',weather?'雨天鱼群会变化。试试不同的深浅。':'先看浮漂，钓到的鱼可以做船饭。',{x:-10,z:9},weather?11:4);
  if(purse.bond<3)add(1,4,'和小杏打招呼',purse.bond?'带上红果，靠近后停一停。':'轻轻走近，别急着追它。',petMeadow,purse.berry>=2?8:4);
  else add(1,21,'听小杏的回应','看耳朵和点头，试试一长一短的口哨。',petMeadow,4);
  add(1,28,late?'松帆灯下':'去驿站歇脚',late?'晚归了，看看今天谁来吃饭。':'认识村民，留意他们的回礼。',lodge,late?9:2);
  if(save.letter<2){
    const guest=world.people[save.letter];
    add(1,29,'麦穗来信','去找'+guest.title+(save.letter?'，把信交给他。':'，听听有什么心愿。'),guest,3);
  }
  for(const [i,a] of sites.entries())if(!lit(i))add(2,25,'唤醒'+a.title,'走近塔下敲铃，以后就可以传送回来。',a,6);
  if(!purse.snowFire)add(2,23,'红旗的方向','去松雪驿领火种，先认清上山的路。',snowPost,4);
  add(2,42,'北岸的回音','沿栈桥走进水帘，留意石壁上的光。',trail[0],save.echo===7?1:5);
  add(2,2,'借风远行','在启程坡起跳，朝金色飞絮展开翅膀。',spawn,weather?1:3);
  add(2,10,'轻雾里的归航','从渡口出发，记住返航的红旗。',ferry,purse.bento?8:2);
  return pool.map(group=>group.sort((a,b)=>b.rank-a.rank)[nextIdeas%group.length]);
}
function todayPage(){
  label('bookTitle','今天去哪儿');
  label('balance',periods[watchIndex()]+'　·　'+(uniforms.weather.value.x>.4?'雨中':dusk?'黄昏':'微风')+'　·　随时可以改主意');
  const list=el('entries');
  for(const a of dayIdeas()){
    const card=document.createElement('div'),target=a.point;
    card.className='idea';
    card.innerHTML='<small>'+['生活','相遇','远行'][a.group]+'　 /　'+Math.ceil(a.distance)+' 米</small><strong>'+a.title+'</strong><p>'+a.why+'</p>';
    const emblem=['M5 26L24 9L43 26M11 22V41H37V22M20 41V29H28V41M31 15V8H36V19','M6 9L17 16L24 14L31 16L42 9L39 29L24 42L9 29ZM15 24L19 26M29 26L33 24M22 33H26L24 35Z','M3 39L17 14L23 25L32 8L46 39ZM10 27L16 30L20 25M25 21L32 25L37 19'][a.group];
    card.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 48 48"><path d="'+emblem+'"/></svg>');
    list.append(card);
    packButton(card,'看地图',()=>{
      el('chart').click();
      Object.assign(chartState,{x:target.x,z:target.z,k:6,layer:0,group:0});
      selectedPlace={x:target.x,z:target.z,title:a.title,layer:0,note:a.why};drawMap();
      el('landInfo').scrollIntoView({block:'nearest'});
    },true);
    packButton(card,'教我玩',()=>{
      lessonIndex=a.i;lessonStep=0;lessonGroup=schoolGroups.findIndex(g=>g.includes(a.i));showBook(-11);
    });
    if(a.i===8&&!trip)packButton(card,'去下厨',()=>showBook(hearthBook));
  }
  entry('换一组',()=>{nextIdeas++;showBook(-12)});
}
