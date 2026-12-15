item('pearl','雾珠',14);item('amber','潮珀',27);item('star','雾岛星核',51);
field('vaults');field('voyages');field('landings');field('haul');
field('northBells');field('seaSeals',0,7);field('seaPrints',0,4095);
const outpost={x:144,z:-62};
// Local offsets east and north from the return flag. Last pair marks the golden sail.
const passages=[
  ['白沙东湾','带回两颗雾珠',18,[4,5, 8,9, 4,13, -5,10, 6,18, 8,13]],
  ['暮松西岭','点亮蓝灯，带回两块潮珀',28,[-4,5, 4,7, -5,12, -7,16, -2,19, -8,8]],
  ['落星北岬','到访金帆，带回星核',38,[4,5, -4,8, 5,12, -4,15, 0,22, 6,17]]
];
const imprints=[
  ['疾行','陆地疾跑加快 28%'],['轻羽','疾跑恢复体力'],['归帆','带货往红旗跑时计时减半'],
  ['锁潮','浓潮不再加速计时'],['灯芯','点灯多得 7 秒，已点也补发'],['回澜','余时不足 8 秒时计时减半'],
  ['轻舱','第一件货物不计负重'],['并蒂','带回同类两件，加赏 26 币'],['星引','取到星核时补 8 秒'],
  ['踏风','平跑加快 35%，无须疾跑'],['澄海','浓潮时计时减半，雾气变淡'],['千帆','每件货物多赚 9 币']
];
const seaWays=['风','潮','伴'],seaEncounters=[
  ['风筝匠','放飞风筝 · 补 6 秒','带回线轴 · 返航加 25 币'],
  ['搁浅的邮舟','拆下浮木 · 减一件负重','捎信 · 耗 3 秒，返航加 40 币'],
  ['拾星人','借星光 · 重燃一次蓝灯','代送星砂 · 有星核加 48 币']
];
let camp;
const seaSigils=[
  'M5 12H23C39 12 25-4 21 6 M2 18H32C49 18 36 3 32 11 M8 24H25C39 24 28 38 23 30',
  'M2 17Q11 17 16 9Q24 0 34 10Q25 7 25 16Q26 21 38 21 M2 24Q9 29 18 22Q30 31 38 26 M5 31Q11 35 18 30Q28 36 34 32',
  'M19 4V29M14 9H24M4 20Q6 33 19 34Q33 33 35 20L30 24M4 20L9 23M14 28L19 34L24 28',
  'M1 23Q13 13 21 22T39 22M3 28Q13 19 21 27T38 27M11 15A8 8 0 0 1 27 14',
  'M2 30L13 10L19 18L25 4L38 30ZM18 20L14 28M26 11L29 17L22 17',
  'M21 2L24 13L37 16L25 20L21 34L17 20L4 16L17 13Z M3 30L9 26M33 4L38 2'
];
function seaButton(title,hint,fn,k){
  const b=entry(title,fn);
  const sub=document.createElement('small');sub.textContent=hint;b.append(sub);
  const ink=['#c2ed96','#84dbfc','#ffbd76'][k%3];
  b.style.borderLeft='4px solid '+ink;
  b.insertAdjacentHTML('afterbegin','<svg style="float:left;width:38px;margin:3px 13px 0 2px" aria-hidden="true" viewBox="0 0 44 44"><circle cx="22" cy="22" r="21" fill="'+ink+'"/><path transform="translate(6 7) scale(.82)" d="'+seaSigils[k]+'" stroke="#214541" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.4" fill="none"/></svg>');
  return b;
}
function crewTip(){
  return [purse.along?'小杏 · 金帆补 4 秒':'',joined(1)?'栗团 · 分担半件负重':'',joined(2)?'蓝哨 · 浓潮推迟 2 秒':''].filter(Boolean).join('　');
}
const misty=chapter('迷雾远征','三航 · 风印 · 返航',()=>{
  if(trip?.id===misty)return trip.journal();
  if(!el('bookNote').textContent)guildCard('雾岛三航　'+marks(purse.seaSeals)+' / 3','红旗下可选航路。开箱两次，各选一枚风印。回到红旗交货才入包。');
  entry('登岛 · 轻雾 46 秒',()=>travel(()=>landfall(false)),'on');
  entry('登岛 · 浓雾 22 秒 / 双倍运费',()=>travel(()=>landfall(true)));
  if(!trip)entry(purse.bento?boxName(purse.bento)+' · 登岛换航路时开饭':'远行船饭 · 行前备餐',()=>provisions());
  if(crewTip())note(crewTip());
  pageGroups(['航印','风印录','船长手记'])(()=>{
    passages.forEach(([name,goal,pay],k)=>note((purse.seaSeals>>k&1?'✓ ':'◇ ')+name+' · '+goal+'　+'+pay+' 币'));
    note(purse.seaSeals===7?'北岬钟门 · 成功 '+purse.northBells+' 次。浓雾中带星核去钟门，绿区鸣钟。回程更紧，可多带一颗宝石。':'每条航路初次达标解锁新风印。集齐三枚航印，开启浓雾北岬钟门。');
  },()=>{
    note('已带回 '+marks(purse.seaPrints)+' / 12 · 同系双印可共鸣。');
    imprints.forEach(([name,tip],i)=>note((purse.seaPrints>>i&1?'✓ ':'◇ ')+name+' · '+(i<9||purse.seaSeals>>(i-9)&1?tip:'完成'+passages[i-9][0]+'解锁')));
  },()=>{
    note('带回 '+purse.landings+' 次 · 最高货值 '+purse.haul+' 币 · 三色契约 '+purse.vaults+' 次');
    note('每 12 秒一轮，浓潮计时 ×'+(purse.soundings?'1.18':'1.55')+'。蓝灯可补时。先拿雾珠、潮珀，再取星核，返航加赏 30 币。完成两次，雾灯再多 3 秒。');
    note('携货越多，时间流逝越快。超时只捞回一份晶砂，主动退出不保留收获。');
  });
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
  const gaff=batch();
  gaff.rod([0,-.5,0],[0,4.2,0],.069,0x713e23);
  gaff.rod([-1.12,1.33,0],[1.12,1.33,0],.07,0x63372b);
  for(const h of [-1,1]){
    for(let i=0;i<5;i++){
      const p=t=>[h*(t*.21+.019),3.94-t*.51,.4*sin(PI*t/5)];
      const q=t=>[h*.02,3.94-t*.51,.4*sin(PI*t/5)];
      gaff.face(...(h>0?[q(i),q(i+1),p(i+1),p(i)]:[p(i),p(i+1),q(i+1),q(i)]),i===3?0xfff4c4:0xffaa22);
    }
    gaff.rod([0,.22,0],[h*1.28,.64,0],.19,0x953d23,.085);
  }
  gaff.orb(0,4.18,0,.15,.16,.15,0xffe68b);
  return {pole,crates,hut,sail:gaff.mesh(scene)};
}
function northBelfry({x,z}){
  const g=batch(),bronze=0xd4852d,teal=0x155051,edge=0xffce65,y=bed(x,z);
  const posts=[-1,1].map(h=>{
    const a=batch();
    a.box(0,1.18,0,.24,6,.24,0x733a21);
    for(const u of [.44,3.51,4.15])a.box(0,u,0,.32,.22,.32,bronze);
    a.box(0,-.67,0,.53,2.05,.53,teal);
    for(const w of [-.56,.56])g.rod([0,4.85,w],[h*1.94,4.12,w],.128,teal,.089);
    for(let k=0;k<7;k++){
      const t=(k+.5)/7;
      g.box(1.93*h*t,4.86-.74*t,0,.33,.16,1.22,k%2?teal:0x28645b);
    }
    g.rod([h*1.21,3.22,0],[h*.65,3.81,0],.083,bronze);
    const mesh=a.mesh(scene);
    mesh.position.set(x+h*1.21,y,z);
    return {x:mesh.position.x,z,r:.18,hx:.18,hz:.18,top:y+4.18,mesh};
  });
  g.box(0,3.81,0,3.44,.23,.3,0x693e26);
  for(let k=-1;k<=1;k+=2){

    g.orb(k*1.87,4.29,0,.15,.15,.15,edge);
  }
  const c=batch();
  c.lathe(0,-1.62,0,[[0,.79],[.15,.77],[.31,.58],[1.1,.45],[1.4,.21],[1.65,.055]],16,bronze);
  c.rod([0,-1.77,0],[0,-1.27,0],.055,teal);
  c.orb(0,-1.71,0,.18,.18,.18,edge);
  for(const [dy,r] of [[-1.52,.79],[-1.23,.59],[-.59,.49]])c.lathe(0,dy,0,[[-.053,r-.035],[-.034,r+.022],[.04,r+.015],[.055,r-.035]],16,edge);
  const cap=g.mesh(scene),bell=c.mesh(scene);
  cap.position.set(x,y,z);bell.position.set(x,y+3.79,z);
  return {
    enter(){
      cap.visible=bell.visible=true;bell.rotation.z=0;
      for(const p of posts){p.mesh.visible=true;barriers.push(p)}
    },
    draw(swing){
      bell.rotation.z=swing;
      const v=camera.position,dx=v.x-s.x,dz=v.z-s.z;
      const w2=max(.001,dx*dx+dz*dz),f=((x-s.x)*dx+(z-s.z)*dz)/w2;
      const line=mix(s.y+1.15,v.y,f)-y;
      bell.visible=!(f>0&&f<1.1&&line>1.62&&line<4&&hypot(x-s.x-f*dx,z-s.z-f*dz)<1);
      for(const p of posts){
        const u=p.x-s.x,w=p.z-s.z,t=(u*dx+w*dz)/w2;
        p.mesh.visible=!(t>0&&t<1.1&&hypot(u-t*dx,w-t*dz)<.54&&mix(s.y+1.1,v.y,t)<p.top);
      }
    },
    leave(){
      cap.visible=bell.visible=false;
      for(const p of posts){p.mesh.visible=false;const j=barriers.indexOf(p);if(j>=0)barriers.splice(j,1)}
    }
  };
}
function landfall(hard,fromFerry=false){
  const returnAt=()=>fromFerry?arrive(ferry.x,ferry.z):arrive(-8,12);
  const free=packLimit()-packLoad();
  if(!free){showBook(stallsBook,'请先腾出行囊空间');return}
  ensureIsland();
  arrive(outpost.x+1.2,outpost.z+1.25);
  const cap=min(3,free),goods=[],picked=[];
  camp??=makeCamp();
  const {pole,hut,sail}=camp,shelter={x:144,z:-73};
  pole.visible=hut.visible=sail.visible=true;
  hut.position.set(144,bed(144,-73),-73);
  const round=purse.voyages;
  exchange({},{voyages:(round+1)%10000000});
  const seed=purse.islandSeed,block=floor(round/3);
  const dice=sequence(seed^Math.imul(7919,round+1));
  const encounter=(round+floor(seed/7)+block)%3;
  const bell=hard&&purse.seaSeals===7?{x:138,z:-79.6}:null;
  if(bell){
    camp.bell??=northBelfry(bell);camp.bell.enter();
  }
  let lunch=0;
  let swing=0,rung=false,cool=0,spare=0,ready=0;
  const striking=()=>bell&&!rung&&at(bell)&&goods.includes('star');
  const beat=()=>.5+.5*sin(time*3.5);
  const event=seaEncounters[encounter],side={};
  const cargo=camp.crates.map(({m,pin},i)=>({m,pin,item:i===4?'star':i>=2?'amber':'pearl'}));
  let course,track,opened=0,used=false,lit=false,branch=-1,closed=false,offer=null;
  let left=(hard?22:46)+(purse.rig===3?purse.vaults>=2?8:5:0),time=0;
  const tide=()=>time%12>(joined(2)?10:8);
  const at=(a,r=2)=>!s.air&&!s.swimming&&distanceTo(a)<r;
  const inside=()=>at(shelter,1.92),port=()=>at(outpost,2.2);
  const near=()=>{
    let closest;
    for(const q of cargo)if(q.m.visible&&at(q)&&(!closest||distanceTo(q)<distanceTo(closest)))closest=q;
    return closest;
  };
  const canPlan=()=>port()&&!opened&&!lit&&branch<0;
  const has=i=>picked.includes(i);
  const family=i=>i<9?floor(i/3):i-9;
  const pair=k=>picked.length===2&&family(picked[0])===k&&family(picked[1])===k;
  const trio=()=>goods.join(',')==='pearl,amber,star';
  const twins=()=>goods.some((k,i)=>goods.indexOf(k)<i);
  const matched=()=>course===2?branch>=0&&goods.includes('star'):
    (!course||lit)&&goods.filter(k=>k===(course?'amber':'pearl')).length>=2;
  const lightest=()=>goods.reduce((a,k)=>items[a].value<items[k].value?a:k);
  function bonuses(){
    return [
      ['船费',goods.length*(hard?10:5)],['千帆',has(11)?9*goods.length:0],
      ['共鸣',pair(2)?24:0],['三色',trio()?30:0],['并蒂',has(7)&&twins()?26:0],
      ['航路',matched()?passages[course][2]:0],['金帆',branch===1?[25,40,goods.includes('star')?48:0][encounter]:0],
      ['钟门',rung&&goods.includes('star')?48:0]
    ].filter(([,n])=>n);
  }
  const freight=()=>bonuses().reduce((v,b)=>v+b[1],0);
  function route(k){
    course=k;track=null;
    const rng=sequence(seed^Math.imul(65747,round+1)^k);
    const xy=passages[k][3];
    [...cargo,side].forEach((q,i)=>{
      q.x=144+xy[i*2]+(rng()-.5)*1.4;q.z=-62-xy[i*2+1]+(rng()-.5)*1.4;
      const m=q.m||sail;m.position.set(q.x,bed(q.x,q.z),q.z);m.visible=true;
      if(q.pin)beacon(q.pin,q,1.85);
    });
    sail.rotation.y=k===1?.6:-.45;
  }
  route(cap===1?2:(round+seed)%3);
  message(passages[course][0]+' · '+passages[course][1]);
  function drop(){
    if(closed||!goods.length)return;
    const k=lightest();goods.splice(goods.indexOf(k),1);
    message('丢下'+items[k].name+' · 负重减轻');
  }
  function next(){
    if(track&&(!rung||track!==bell)&&(!track.m||track.m.visible)&&(track!==side||branch<0)&&(track!==shelter||!used))return track;
    if(bell&&!rung&&goods.includes('star')&&left>10)return bell;
    if(matched()||goods.length===cap)return outpost;
    if(course===2&&branch<0)return side;
    if(course===1&&!lit&&goods.includes('amber'))return shelter;
    const goal=['pearl','amber','star'][course];
    return cargo.find(q=>q.item===goal&&q.m.visible)|| (goods.length?outpost:cargo.find(q=>q.m.visible))||outpost;
  }
  const title=q=>q===bell?'北岬钟门':q===outpost?'返航旗':q===shelter?'蓝灯':q===side?'金帆':items[q.item].name;
  function finish(info){
    if(closed)return;
    const legend=picked.map(i=>imprints[i][0]).join(' × ');
    stopTrip();returnAt();showBook(misty,info+(legend?'　'+legend:''));
  }
  function settle(){
    if(closed||!port()||!goods.length)return;
    const delta={coins:freight()};
    let haul=0;
    for(const key of goods){delta[key]=(delta[key]||0)+1;haul+=items[key].value}
    const reward=rung&&goods.includes('star'),gem='gem'+course;
    if(reward){
      if(packLoad()+goods.length<packLimit())delta[gem]=1;
      else delta.coins+=items[gem].value;
    }
    const seals=purse.seaSeals|(matched()?1<<course:0);
    const unlocked=seals!==purse.seaSeals?' · 解锁'+imprints[9+course][0]:'';
    if(!exchange(delta,{vaults:purse.vaults+Number(trio()),landings:purse.landings+1,haul:max(haul,purse.haul),
      northBells:purse.northBells+Number(reward),seaSeals:seals,seaPrints:picked.reduce((m,i)=>m|1<<i,purse.seaPrints)}))return message('行囊已满 · 请先寄售');
    ringBell(2);
    finish(passages[course][0]+(matched()?' ✓':'')+'　+'+delta.coins+' 币'+unlocked);
    const result=el('bookNote');
    const line=document.createElement('small');
    line.style.cssText='display:block;line-height:1.6;margin-top:5px';
    line.textContent=goods.map(k=>items[k].name).join(' · ')+'　货值 '+haul+
      '  /  '+bonuses().map(([k,n])=>k+' '+n).join(' + ')+(reward?' · '+items[gem].name+(delta[gem]?' ×1':'折现 '+items[gem].value):'');
    result.append(line);
  }
  function resume(msg){ready=time+.22;track=null;backToWorld();message(msg);hud()}
  function drawOffer(){
    const options=[0,1,2].map(k=>{
      const pool=[3*k,3*k+1,3*k+2];
      if(purse.seaSeals>>k&1)pool.push(9+k);
      const start=(round+picked.length+k+floor(seed/(13+k))+floor(block*dice()*7))%pool.length;
      return pool.slice(start).concat(pool.slice(0,start)).find(i=>!has(i));
    });
    offer=options;
    showBook(misty,'已暂停计时 · 选一枚本航程生效');
  }
  function journal(){
    const [name,task,prize]=passages[course];
    if(offer){
      const choices=offer;
      guildCard('风印　'+(picked.length+1)+' / 2',picked.length?
        imprints[picked[0]][0]+' · 同系共鸣，异系补 3 秒':name+' · '+task);
      choices.forEach((i,k)=>{
        const same=picked.length&&family(picked[0])===k;
        const extra=same?['疾跑时不计负重','浓潮中时间停止','返航运费再加 24 币'][k]:'';
        seaButton(seaWays[k]+'　'+imprints[i][0]+(same?' · 共鸣':''),imprints[i][1]+(same?'，'+extra:''),()=>{
          if(closed||offer!==choices)return;
          picked.push(i);offer=null;
          if(lunch===4)left+=4;
          if(picked.length===2&&!same)left+=3;
          if(i===4&&lit)left+=7;
          if(i===8&&!cargo[4].m.visible)left+=8;
          ringBell(k);resume(imprints[i][0]+' · '+(extra||imprints[i][1]));
        },k);
      });
      return;
    }
    if(canPlan()){
      guildCard('雾岛三航','选定后从旗边出发。达标有额外运费，也可以只取一件就回来。');
      const box=purse.bento;
      if(!lunch&&box){
        const eat=entry('开饭 · '+boxName(box),()=>{
          const tip=boxEffect(box),hot=purse.sear===2;
          if(!eat.isConnected||!paused||closed||trip?.journal!==journal||!canPlan()||lunch||purse.bento!==box||!exchange({},{bento:0,sear:0}))return;
          lunch=1+(box-1)%4;
          left+=(lunch===1?purse.along?7:5:0)+(box>4?3:0)+(hot?2:0);
          ringBell(1);again(boxName(box)+' · '+tip);
        },'on');
        note(boxEffect(box)+'。仅本航有效。');
      }
      passages.forEach(([t,goal,n],k)=>seaButton((k===course?'◆ ':'')+t+'　+'+n+' 币',goal,()=>{
        if(closed||!canPlan())return;
        route(k);resume(t+' · '+goal);
      },k+3).disabled=cap<2&&k!==2);
      if(bell)note('带星核去北岬钟门，绿区敲钟。错拍扣 2 秒，成功后计时 ×1.42。带回星核再得 48 币和一颗宝石，满包折现。');
      if(cap<2)note('仅一格空位，北岬可以单件达标。');
    }else if(at(side)&&branch<0){
      guildCard(event[0],['风断了线。他把最后一只纸鸢交给你。','舱里还剩一封写着「平安」的家书。','她在沙里捧出一小把星光。'][encounter]+'　只能选一次。');
      event.slice(1).forEach((t,k)=>entry(t,()=>{
        if(closed||branch>=0||!at(side)||k&&encounter===1&&left<=3)return;
        branch=k;sail.visible=false;
        if(!k&&!encounter)left+=6;
        if(k&&encounter===1)left-=3;
        if(!k&&encounter===2){if(used)used=false;else spare=1;hut.rotation.y=0}
        if(purse.along)left+=4;
        ringBell(1);resume(t+(purse.along?' · 小杏 +4 秒':''));
      },k?'':'on').disabled=!!(k&&encounter===1&&left<=3));
    }else{
      guildCard(name+'　'+(matched()?'✓':'+'+prize+' 币'),task+' · 暂存 '+(goods.map(k=>items[k].name).join('、')||'空'));
      if(picked.length)note(picked.map(i=>imprints[i][0]).join(' × ')+(pair(0)?' · 疾跑免负重':pair(1)?' · 浓潮停时':pair(2)?' · 返航加 24 币':''));
      if(branch>=0)note(event[0]+' · '+event[branch+1]);
      const points=[outpost,shelter,side,bell,...cargo].filter(q=>q&&!(q.m&&!q.m.visible||q===side&&branch>=0||q===shelter&&used||q===bell&&rung));
      seaChart(points,title,next());
      note('选目标指路 · 金帆是可绕行的奇遇');
      const row=document.createElement('div');row.className='yard';el('entries').append(row);
      for(const q of points){
        packButton(row,title(q)+' '+Math.ceil(distanceTo(q))+' m',()=>{track=q;backToWorld();hud()},q===next());
      }
    }
    if(lunch)note(shipMenu[lunch-1][0]+' · '+mealEffect(lunch));
    if(crewTip())note(crewTip());
  }
  return {id:misty,timed:true,cancel:returnAt,goods,cargo,shelter,side,picked,journal,
    get course(){return course},get left(){return left},
    get march(){return s.running?has(0)?1.28:1:has(9)?1.35:1},
    get mist(){return (hard?.56:.2)+.31*(1-min(1,left/23))+(tide()?.16:0)-(has(10)?.17:0)},
    draw(){
      hut.visible=!betweenLens(shelter,1.25,3.21);
      if(bell)camp.bell.draw(rung?.47*sin((time-swing)*6)*exp(swing-time):.045*sin(time*2));
    },
    alt(){
      if(inside()&&!used)return ['点蓝灯 +'+((purse.oiled?9:6)+(has(4)&&!lit?7:0))+' 秒',()=>{
        if(closed||used||!inside())return;
        left+=(purse.oiled?9:6)+(has(4)&&!lit?7:0);lit=true;used=!spare;spare=0;track=null;
        if(purse.oiled)exchange({},{oiled:0});
        hut.rotation.y=used?PI/4:0;ringBell(1);
      }];
      if(goods.length&&!port())return ['舍弃'+items[lightest()].name,drop];
    },
    step(dt){
      time+=dt;cool=max(0,cool-dt);
      if(has(1)&&s.running)s.energy=min(1,s.energy+.16*dt);
      const weight=max(0,goods.length-(lunch===2?joined(1)?1.5:1:0)-(has(6)?1:0)-(joined(1)?.5:0)-(branch===0&&encounter===1?1:0));
      let speed=inside()?.68:1;
      if(tide()){
        if(pair(1))speed=0;
        else if(has(10))speed=.5;
        else if(!inside()&&!has(3))speed=purse.soundings?1.18:1.55;
        if(lunch===3)speed=min(speed,joined(2)?.4:.6);
      }
      if(has(5)&&left<=8)speed*=.5;
      if(has(2)&&goods.length&&s.running&&cos(bearing(s,outpost)-s.face)>.74)speed*=.5;
      left-=dt*(rung?1.42:1)*(1+(pair(0)&&s.running?0:.39*weight))*speed;
      if(left<=0||distanceTo(outpost)>39){
        const saved=left<=0&&goods.length&&exchange({sand:1});
        finish((left<=0?'错过末班船':'驶出雾区')+' · 未带回货物'+(saved?' · 打捞晶砂 ×1':''));
      }
    },
    hud(){
      const weather=inside()?'避风':tide()?pair(1)?'停潮':'浓潮':rung?'钟响':'薄雾';
      label('goal',weather+' '+Math.ceil(left)+' 秒 · '+goods.length+'/'+cap+(matched()?' ✓':''));
      const dest=next();pointTo(dest,title(dest));
      el('meter').hidden=true;
      if(striking()){
        pointTo(bell,'北岬钟门');
        metre(beat(),.32,.68);
        return cool?'等回声':'绿区鸣钟';
      }
      if(port()&&goods.length)return (trio()?'契约返航':'带回货物')+' +'+freight();
      if(offer)return '选风印';
      if(canPlan())return passages[course][0]+' · 换航路';
      if(at(side)&&branch<0)return event[0];
      const q=near();
      if(q)return (goods.length===cap?'换入':'取')+items[q.item].name;
      if(port())return '空船返航';
      return time<ready?'':'航图';
    },
    act(){
      if(closed)return;
      if(striking()){
        if(cool)return;
        if(abs(beat()-.5)>.18){cool=.75;left-=2;return message('错拍 · 扣 2 秒')}
        rung=true;swing=time;track=outpost;ringBell(3);return message('钟响 · 计时 ×1.42，护送星核返航');
      }
      if(port()&&goods.length)return settle();
      if(offer||canPlan()||at(side)&&branch<0)return showBook(misty);
      const q=near();
      if(!q&&time<ready)return;
      if(!q)return port()?finish('空船返航'):showBook(misty);
      if(goods.length===cap)drop();
      q.m.visible=q.pin.visible=false;goods.push(q.item);track=null;
      if(q.item==='star'&&has(8))left+=8;
      sound.cue('stone');message(items[q.item].name+' · 暂存');
      if(++opened<=2)drawOffer();
    },
    stop(){closed=true;if(bell)camp.bell.leave();hut.rotation.y=0;sail.visible=hut.visible=pole.visible=false;for(const {m,pin} of cargo)m.visible=pin.visible=false}
  };
}

// North is up. Trace the actual island at three heights only while reading the chart.
function seaChart(points,name,dest){
  const map=document.createElement('canvas');
  map.width=640;map.height=470;
  map.style.cssText='width:100%;border-radius:12px;margin-top:10px';
  map.setAttribute('aria-label','迷雾岛航图，白色箭头表示你的位置');
  const c=map.getContext('2d'),xy=q=>[320+14*(q.x-144),235+14*(q.z+73)];
  c.fillStyle='#144350';c.fillRect(0,0,640,470);
  for(const [height,color] of [[-2,'#28616a'],[0,'#ecd698'],[2,'#91b486'],[7,'#5e967b'],[10,'#467b65']]){
    c.beginPath();
    for(let j=0;j<=90;j++){
      const u=cos(TAU*j/90),v=sin(TAU*j/90);
      let a=0,b=21;
      for(let k=0;k<8;k++){
        const r=(a+b)/2;
        if(bed(144+r*u,-73+r*v)>height)a=r;else b=r;
      }
      c.lineTo(320+a*u*14,235+a*v*14);
    }
    c.fillStyle=color;c.fill();
  }
  c.font='bold 22px sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.fillStyle='#ffe5a3';c.fillText('↑ 北',568,43);
  c.strokeStyle='#fff3b2';c.lineWidth=4;c.beginPath();c.setLineDash([7,8]);c.moveTo(...xy(s));c.lineTo(...xy(dest));c.stroke();c.setLineDash([]);
  for(const q of points){
    const [x,y]=xy(q);
    c.fillStyle=q===dest?'#fff1ad':'#10383a';const w=name(q).length*11+9;
    c.beginPath();c.roundRect(x-w,y-16,w*2,32,10);c.fill();
    c.fillStyle=q===dest?'#194639':'#fff0ca';c.fillText(name(q),x,y);
  }
  const [x,y]=xy(s);
  c.translate(clamp(x,16,624),clamp(y,16,454));c.rotate(s.face);
  c.fillStyle='white';c.strokeStyle='#36616a';c.beginPath();c.moveTo(0,-17);c.lineTo(12,13);c.lineTo(0,7);c.lineTo(-12,13);c.closePath();c.fill();c.stroke();
  el('entries').append(map);
}
