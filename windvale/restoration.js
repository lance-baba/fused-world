field('spire',0,2);
const windGate={x:-8,z:8.3};
let ruins;
const restoration=chapter('重建家园','共筑 · 风门',()=>{
  note(['湖畔残垣　修补梁柱需要 2 香杉木。','重立门架　需 1 晶砂与 6 风币点亮风门。','风门已复苏。穿门可乘风横越青岚湖。'][purse.spire]);
  note(stock());
  if(purse.spire===2){
    if(purse.works&2)entry('溪口改建 · 渔市或灯塔',()=>quayPage(),'on');
    note('到齿轮标记处动工。把两轮都转向上方。左轮会反向牵动右轮。');
    works.forEach((a,i)=>entry(a.title+' · '+a.benefit+' · '+(purse.works&1<<i?'已通风':purse.beams&1<<i?'待校准':costText(a.cost)),()=>{
      if(trip)stopTrip();pointWalk(a,a.title);
    }));
  }
  entry(purse.spire===2?'前往风门':'前往工地',()=>travel(siteTrip),'on');
});
function makeGate(){
  const foundation=batch(),beam=batch(),light=batch();
  for(const side of [-1,1]){
    const x=side*2;
    foundation.lathe(x,0,0,[[-2,.78],[.48,.71],[.55,.61],[1.3,.46],[1.48,.57]],8,0x71887c);
    for(let j=0;j<5;j++)foundation.orb(x+.34*sin(j*2),.12,-.48*j,.36,.31,.26,0x8a9284);
    beam.lathe(x,1.42,0,[[0,.38],[2.65,.29],[2.94,.54]],8,0x883e27);
    beam.rod([x,3.41,0],[.95*side,4.52,0],.12,0xd4883e);
    beam.rod([0,4.48,0],[3.23*side,4.73,0],.27,0x326266,.134,8);
    for(let j=0;j<4;j++)light.ring(x,j*.49+2,0,.45,.033,0xffdc72,0,16);
    light.face([x-.24,4,0],[x+.24,4,0],[x+.27,1.52,0],[x,1.88,0],0x38abb5);
  }
  light.ring(0,3.97,0,.58,.078,0xffd947);
  light.lathe(0,3.43,0,[[0,0],[.53,.28],[1,0]],6,0x6cffee);
  const y=bed(windGate.x,windGate.z);
  return [foundation,beam,light].map(g=>{const m=g.mesh(scene);m.position.set(windGate.x,y,windGate.z);return m});
}
events.push({draw(){
  // The west column borders the angler's shelf. Cut away the arch
  // when it sits between the lens, rod tip and float.
  if(s.fishing&&distanceTo(windGate)<6||distanceTo(windGate)>44||(!purse.spire&&trip?.id!==restoration&&distanceTo(windGate)>18)){
    if(ruins)ruins.forEach(m=>m.visible=false);
    return;
  }
  ruins??=makeGate();
  ruins[0].scale.y=purse.spire?1:.46;
  ruins.forEach((m,j)=>m.visible=j<=purse.spire);
  ruins[2].position.z=windGate.z+sin(s.time*2)*.07;
}});
function siteTrip(local=false){
  if(!local)arrive(windGate.x,windGate.z+4.4);
  const close=()=>!s.air&&!s.swimming&&distanceTo(windGate)<2.1;
  return {id:restoration,
    hud(){
      label('goal','风门修复　'+purse.spire+' / 2');pointTo(windGate,'风门');
      return close()?['架梁','点亮','乘风'][purse.spire]:'';
    },
    act(){
      if(!close())return;
      if(purse.spire===2){
        stopTrip();
        arrive(windGate.x,windGate.z-1.2);
        s.air=s.glide=true;s.vy=20;s.tailwind=1.25;s.y=max(1,s.y);s.swimming=false;
        ringBell(3);message('借风横渡青岚湖');return;
      }
      if(!exchange(purse.spire?{sand:-1,coins:-6}:{wood:-2},{spire:purse.spire+1}))
        return message(purse.spire?'需 1 晶砂和 6 风币':'需要 2 份香杉木');
      gesture('build',windGate);message(purse.spire===2?'跨湖风路已开':'梁柱已修复');
    }
  };
}

field('works',0,7);field('beams',0,7);
const works=[
  {x:9,z:36,title:'东坡水车',benefit:'庭院灌溉',cost:{wood:3,sand:1}},
  {x:-10,z:12.8,title:'溪口鱼道',benefit:'缩短等鱼时间',cost:{wood:2,pearl:1}},
  {x:-7,z:65,title:'南岭风台',benefit:'高空起飞',cost:{amber:1,sand:2}}
];
function launchWheel(i){
  s.air=s.glide=true;s.vy=17;s.tailwind=i===2?2.1:.87;sound.cue('stone');
}
function worksOptions(near,list){
  if(purse.spire!==2)return;
  for(const [i,a] of works.entries())if(near(a,2.35)){
    const bit=1<<i,built=purse.works&bit,base=purse.beams&bit;
    list.unshift([built?'乘风 · '+a.title:base?'校准风轮':'重建 · '+a.title,()=>{
      if(built)return launchWheel(i);
      if(base){travel(()=>windLock(i));return}
      const delta=Object.fromEntries(Object.entries(a.cost).map(([k,n])=>[k,-n]));
      if(!exchange(delta,{beams:purse.beams|bit}))return message('需要 '+costText(a.cost));
      gesture('build',a);message('支架已修好 · 校准双轮');
    }]);
    if(i===1&&built)list.unshift(['溪口改建',()=>quayPage()]);
  }
}
function windLock(i){
  const a=works[i],arrows='↑→↓←';
  let l=i+1,r=(i+2)%4,moves=0;
  function turn(j){
    if(distanceTo(a)>2.4)return;
    // Turning the left wheel drives the right one in reverse.
    if(j)r=(r+1)%4;else{l=(l+1)%4;r=(r+3)%4}
    sound.cue('stone');
    if(!l&&!r){
      exchange({},{works:purse.works|1<<i});ringBell(3);stopTrip();message(a.benefit+' · 已开启');
    }else if(++moves===8){stopTrip();message('锁扣复位 · 先对齐左轮')}
  }
  return {id:restoration,
    hud(){label('goal','双轮朝上 · 余 '+(8-moves)+' 步');return '联动左轮 '+arrows[l]},
    alt(){return ['转右轮 '+arrows[r],()=>turn(1)]},
    draw(){a.art[1].rotation.z=-l*PI*.5;a.art[2].rotation.z=-r*PI*.5},
    act(){turn(0)},step(){if(s.air||distanceTo(a)>2.4)stopTrip()}
  };
}
function buildWheel(a,i){
  const g=batch(),w=batch();
  for(const j of [-1,1]){
    g.lathe(.68*j,0,0,[[-1,.34],[.52,.27],[.64,.21],[1.8,.1]],7,0x647579);
    g.rod([0,2.68,0],[j*1.55,2.2,0],.13,0x266466);
  }
  g.box(0,.8,0,1.85,.32,.65,0x93502b);
  w.ring(0,0,0,.61,.062,0xffcd6e,0,24);
  for(let j=0;j<8;j++){
    const u=j*PI/4;
    w.rod([0,0,0],[.56*sin(u),.56*cos(u),0],.047,j?0xbc7535:0xffe685,.105);
  }
  w.orb(0,0,.05,.18,.18,.12,[0x7ddabb,0x80cced,0xf49756][i]);
  const geo=w.geometry();
  const art=[g.mesh(scene),object(scene,geo),object(scene,geo)];
  art.forEach((m,j)=>m.position.set(a.x+(j?j===1?-.68:.68:0),bed(a.x,a.z)+(j?1.61:0),a.z+(j?.34:0)));
  return art;
}
events.push({draw(){
  if(purse.spire!==2&&!works[0].art&&!works[1].art&&!works[2].art)return;
  works.forEach((a,i)=>{
    const pier=i===1&&quayMode();
    const show=pier?showQuay(pier):purse.spire===2&&distanceTo(a)<28&&!betweenLens(a,1.55,2.72);
    if(show)a.art??=buildWheel(a,i);
    a.art?.forEach((m,j)=>{
      m.visible=!!(show&&(j?purse.beams&1<<i:!pier));
      if(i===1&&j&&show){
        m.position.z=a.z+(pier?1.03:.34);
        m.position.y=bed(a.x,a.z)+(pier?1.03:1.61);
      }
      if(j&&m.visible&&(purse.works&1<<i))m.rotation.z=s.time*(j===1?1:-1);
    });
  });
}});

// Two uses for one restored pier. Claim once per village day, even if the
// player changes the building. The turbines keep all their old functions.
field('quay',0,3);field('quayMode',0,2);field('quayDay',0,360001);
const quayNames=['溪口改建','溪口渔市','引航灯塔'];
const quayMode=()=>purse.spire===2&&purse.works&2&&purse.quay>>(purse.quayMode-1)&1?purse.quayMode:0;
function quayPage(msg=''){
  spread(restoration,'溪口改建',msg);
  const at=()=>purse.spire===2&&purse.works&2&&hereAt(works[1]);
  const mode=quayMode(),day=townDay();
  guildCard(quayNames[mode]+'　·　第 '+day+' 日','保留鱼道和风轮。两种设施都能造，切换免费。每天共用一次惠赠。');
  if(!at()){
    entry('到溪口动工 · 指路',()=>{if(trip)stopTrip();pointWalk(works[1],'溪口改建')},'on');
  }
  const eligible=b=>b.isConnected&&paused&&at()&&mode===quayMode()&&day===townDay();
  for(const j of [1,2]){
    const cost=j===1?{wood:2,sand:1}:{sand:2,pearl:1},bit=1<<(j-1),built=purse.quay&bit;
    const b=entry((j===mode?'使用中 · ':built?'换成':'建造')+quayNames[j]+(built?'':' · '+costText(cost)),()=>{
      if(!eligible(b)||j===mode||built!==(purse.quay&bit))return;
      const delta={};
      if(!built)for(const k in cost)delta[k]=-cost[k];
      if(!exchange(delta,{quay:purse.quay|bit,quayMode:j}))return quayPage('用料不足 · '+costText(cost));
      sound.cue('stone');quayPage('已启用'+quayNames[j]);
    });
    b.disabled=!at()||mode===j;
    note(j===1?'解锁潮汐鱼缸。每天可领鱼饵，或高价卖一尾鲜鱼。':'给远征蓝灯添油，多得 3 秒。已有灯油时可领一份晶砂。');
  }
  if(at())entry('乘风 · 溪口鱼道',()=>{if(at()){backToWorld();launchWheel(1)}});
  if(!at()||!mode)return;
  if(day===purse.quayDay)return note('今天已领过，明天再来。');
  function claim(name,delta,extra={}){
    const b=entry(name,()=>{
      if(!eligible(b)||day===purse.quayDay||extra.oiled&&purse.oiled)return;
      if(!exchange(delta,{...extra,quayDay:day}))return quayPage('请检查渔获和行囊空位');
      ringBell(2);quayPage(name+' · 已办妥');
    },'on');
  }
  if(mode===1){
    claim('领麦香饵 ×2',{bait:2});
    for(const [k,name,v] of catches)if(purse[k]>prime(k))claim('售普通'+name+' ×1 · +'+v*2+' 币',{[k]:-1,coins:v*2});
  }else if(purse.oiled)claim('领晶砂 ×1',{sand:1});
  else claim('添灯油 · 蓝灯 +3 秒',{},{oiled:1});
}
const quayArt=[];
function quayScene(n){
  const g=batch(),oak=0x85442d,gold=0xfec15e,sea=0x2b7375,red=0xb54c35,ivory=0xffe7ae;
  const a=works[1];
  // The west bank drops by more than three metres across the two wheels.
  for(let i=0;i<3;i++){
    const x=i-1,low=bed(a.x+x-.54,a.z-.96)-bed(a.x,a.z)-2.36;
    g.box(x,low/2,0,1,-low,1.91,0x5a6565);
    for(let j=1;j<-low/.37;j++)g.box(x,-j*.37,0,.984,.347,1.97,[0x798887,0x798380,0x899389][(j+i)%3]);
  }
  g.box(0,-.04,0,3.13,.24,2.04,oak);
  for(const x of [-1.34,0,1.34])g.box(x,-.84,.98,.12,1.68,.11,oak);
  if(n===1){
    for(const h of [-1,1]){
      g.rod([1.19*h,-.41,0],[1.19*h,2.87,0],.09,oak);
      g.orb(1.18*h,2.08,.54,.179,.29,.18,gold,18);
      for(const y of [1.79,2.37])g.box(h*1.18,y,.54,.21,.07,.21,red);
      g.rod([h*1.19,2.7,0],[h*1.18,2.37,.54],.024,oak);
    }
    for(let i=-5;i<=5;i++){
      const x=i*.29,c=i%2?sea:ivory;
      for(const h of [-1,1])g.face([x-.148,3.31,0],[x+.148,3.31,0],[x+.148,2.72,h],[x-.148,2.72,h],c,11);
      g.box(x,2.64,1,.28,.18,.05,c);
      g.orb(x,2.55,1,.144,.107,.04,c);
    }
    g.box(0,3.3,0,3.38,.14,.15,oak);
    g.box(0,.46,.41,2.6,.65,.71,sea);
    g.box(0,.81,.51,2.68,.11,.81,0xc58549);
    for(let j=-3;j<=3;j++){
      const x=.34*j,c=[0x8eb5bf,0xf47a46,0x70b8b9][(3+j)%3];
      g.orb(x,.94,.67,.132,.105,.312,c,11);
      g.face([x,.94,.41],[x+.138,1.08,.29],[x-.138,1.08,.29],null,c);
      g.orb(x+.07,.986,.882,.032,.03,.03,0x172338);
      g.box(x,.42,.78,.23,.41,.034,oak);
    }
    g.box(0,2.46,1.05,.96,.39,.09,oak);
    g.orb(.07,2.46,1.13,.227,.107,.031,gold);
    g.face([-.09,2.46,1.12],[-.3,2.61,1.12],[-.3,2.31,1.12],null,gold);
  }else{
    g.lathe(0,0,-.29,[[0,1.02],[.48,1.04],[2.7,.79],[4.25,.6]],12,ivory);
    for(const [y,w] of [[.44,1.05],[2.94,.79],[4.01,.74]])g.lathe(0,y,-.29,[[0,w],[.31,w-.02]],12,red);
    g.lathe(0,4.15,-.29,[[0,.76],[.26,1.02],[.43,1.03],[.43,0]],12,sea);
    g.orb(0,5.17,-.29,.51,.64,.51,0xffb64a,18,14);
    for(let i=0;i<8;i++){
      const u=i*PI/4,x=sin(u),z=cos(u);
      g.rod([x*.66,4.47,z*.66-.29],[x*.66,5.85,z*.66-.29],.054,oak);
      g.rod([x,4.5,z-.29],[x,4.96,z-.29],.035,oak);
      g.rod([x,4.96,z-.29],[sin(u+PI/4),4.96,cos(u+PI/4)-.29],.036,gold);
    }
    g.lathe(0,5.74,-.29,[[0,1],[.21,.88],[.91,.13]],12,sea);
    g.rod([0,6.53,-.29],[0,7.52,-.29],.047,oak);
    g.face([0,7.47,-.29],[1.25,7.24,-.29],[0,6.96,-.29],null,red);
    g.orb(0,7.54,-.29,.1,.13,.1,gold);
    g.orb(0,3.56,.42,.175,.25,.05,0x274553);
  }
  const m=g.mesh(scene);m.position.set(a.x,bed(a.x,a.z)+1.94,a.z);return m;
}
function showQuay(mode){
  return distanceTo(works[1])<44&&!s.fishing&&!betweenLens(works[1],1.64,mode===1?5.32:9.54);
}
events.push({draw(){
  const mode=quayMode();
  if(!mode&&!quayArt.length)return;
  const visible=mode&&showQuay(mode);
  if(visible)quayArt[mode]??=quayScene(mode);
  quayArt.forEach((m,i)=>m.visible=!!visible&&i===mode);
}});
