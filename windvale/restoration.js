field('spire',0,2);
const windGate={x:-8,z:8.3};
let ruins;
const restoration=chapter('重建家园','共筑 · 风门',()=>{
  note(['湖畔残垣　修补梁柱需要 2 香杉木。','重立门架　需 1 晶砂与 6 风币点亮风门。','风门已复苏。穿门可乘风横越青岚湖。'][purse.spire]);
  note(stock());
  if(purse.spire===2){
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
      sound.cue('stone');message(purse.spire===2?'跨湖风路已开':'梁柱已修复');
    }
  };
}

field('works',0,7);field('beams',0,7);
const works=[
  {x:9,z:36,title:'东坡水车',benefit:'庭院灌溉',cost:{wood:3,sand:1}},
  {x:-10,z:12.8,title:'溪口鱼道',benefit:'缩短等鱼时间',cost:{wood:2,pearl:1}},
  {x:-7,z:65,title:'南岭风台',benefit:'高空起飞',cost:{amber:1,sand:2}}
];
function worksOptions(near,list){
  if(purse.spire!==2)return;
  for(const [i,a] of works.entries())if(near(a,2.35)){
    const bit=1<<i,built=purse.works&bit,base=purse.beams&bit;
    list.unshift([built?'乘风 · '+a.title:base?'校准风轮':'重建 · '+a.title,()=>{
      if(built){
        s.air=s.glide=true;s.vy=17;s.tailwind=i===2?2.1:.87;
        sound.cue('stone');return;
      }
      if(base){travel(()=>windLock(i));return}
      const delta=Object.fromEntries(Object.entries(a.cost).map(([k,n])=>[k,-n]));
      if(!exchange(delta,{beams:purse.beams|bit}))return message('需要 '+costText(a.cost));
      message('支架已修好 · 校准双轮');
    }]);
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
    const show=purse.spire===2&&distanceTo(a)<28&&!betweenLens(a,1.55,2.72);
    if(show)a.art??=buildWheel(a,i);
    a.art?.forEach((m,j)=>{
      m.visible=!!(show&&(!j||purse.beams&1<<i));
      if(j&&m.visible&&(purse.works&1<<i))m.rotation.z=s.time*(j===1?1:-1);
    });
  });
}});
