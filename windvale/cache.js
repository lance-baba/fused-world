field('maps');field('pattern',0,7);
const riddles=[
  ['日','正午的光落在麦穗上',0xffb82a],
  ['海','潮声藏在蓝色贝壳里',0x3dd9ff],
  ['叶','春天第一次染绿树梢',0x96e555]
];
const jewels=['日珀','海萤石','叶玉'];
jewels.forEach((n,i)=>item('gem'+i,n,18+5*i));
function chartFor(n){
  const r=sequence(2376+n*13777),a=floor(r()*3),b=(a+1+floor(2*r()))%3;
  const order=[a,b,3-a-b];
  return {x:n%2?6:-6,z:53+floor(r()*3),order,prize:floor(r()*3),dx:r()*7-3.5};
}
function chestMesh(){
  const g=batch();
  g.box(0,.39,0,1.36,.75,.87,0x8b4426);
  for(const x of [-.52,.52])g.box(x,.42,0,.12,.81,.91,0xffb643);
  g.box(0,.53,0,1.4,.08,.94,0xebae48);
  g.box(0,.49,.49,.24,.26,.06,0xffda64);
  g.orb(0,.53,.54,.083,.081,.06,0x48e8c1);
  return g.mesh(scene);
}
let puzzle;
const hunting=chapter('遗失的藏宝图','谜语 · 藏品',()=>{
  const map=chartFor(purse.maps);
  note('残卷 '+(purse.maps+1)+'　·　'+map.order.map(j=>riddles[j][1]).join('。')+'。');
  note('逐句解读日、海、叶，按顺序奏响三石。答错可以重来。');
  if(trip?.id!==hunting)entry('前往石阵',()=>travel(()=>seekGem(map)),'on');
  note('古图残片 '+purse.dig%3+' / 3　复原 '+floor(purse.dig/3)+' 幅。每开一匣多一张拓片。');
  if(purse.dig<purse.maps){
    note('拓片画着'+digSite().title+'。在五米外、内各听一次砂声，循方位寻找埋点。方位以地图正北为准。');
    entry('指向附近地标',()=>pointWalk(scraps[purse.dig%3],'拓片地标'));
  }
  note('已发现　'+jewels.map((n,i)=>purse.pattern&1<<i?n:'？').join('　'));
});
function seekGem(map,local=false){
  const {x,z,order,dx,prize}=map;
  if(!local)arrive(x,z+2);
  puzzle??={pillars:riddles.map(([, ,c])=>{
    const g=batch();
    g.lathe(0,0,0,[[-.5,.47],[.18,.39],[.29,.25],[1,.29],[1.12,.42]],6,0x606d68);
    g.lathe(0,1.1,0,[[0,0],[.4,.34],[.93,0]],6,c);
    g.ring(0,1.54,0,.52,.036,0xffcf71,0,20);
    return g.mesh(scene);
  }),box:chestMesh(),lights:riddles.map(()=>marker())};
  const {pillars,box,lights}=puzzle;
  const points=[{x:x-3.4,z:z-1},{x,z:z-4.4},{x:x+3.4,z:z-1},{x:x+dx,z:z-9}];
  for(const [j,m] of [...pillars,box].entries()){
    const q=points[j];m.position.set(q.x,bed(q.x,q.z),q.z);m.visible=j<3;
  }
  let count=0;
  const here=()=>s.air?-1:points.findIndex(p=>distanceTo(p)<2);
  return {id:hunting,points,order,get count(){return count},
    hud(){
      const j=here();
      label('goal',count===3?'藏宝图 · 寻宝匣':['麦穗之光','潮声贝壳','初春树梢'][order[count]]+'　'+count+'/3');
      if(count===3)pointTo(points[3],'宝匣');
      return count===3?j===3?'开宝匣':'':j>=0&&j<3?'奏响 · '+riddles[j][0]:'';
    },
    act(){
      const j=here();
      if(count===3){
        if(j!==3)return;
        if(!exchange({coins:18,['gem'+prize]:1},{maps:purse.maps+1,pattern:purse.pattern|1<<prize}))return message('请先腾出空位');
        stopTrip();showBook(hunting,'获得'+jewels[prize]+'和 18 风币');ringBell(3);return;
      }
      if(j<0||j===3)return;
      if(j!==order[count]){
        count=0;lights.forEach(m=>m.visible=false);message('音序不对 · 从头开始');return;
      }
      beacon(lights[j],points[j],2.36);ringBell(j);
      if(++count===3)box.visible=true;
    },
    stop(){for(const m of [...pillars,...lights,box])m.visible=false}
  };
}

field('dig');field('bearings',0,3);
const scraps=[{x:9,z:44.4,title:'试飞坡 · 晶砂'},{x:-10,z:15,title:'村东 · 曲径'},{x:-7,z:53,title:'幼鹿草坡'}];
let digging;
function digSite(){
  const n=purse.dig;
  if(digging?.n===n)return digging;
  const base=scraps[n%3],r=sequence(7697+n*413);
  return digging={n,x:base.x+r()*3-1.5,z:base.z+r()*3-1.5,title:base.title};
}
function surveyFind(list){
  if(purse.dig>=purse.maps)return;
  const target=digSite(),d=distanceTo(target);
  if(d>19)return;
  const count=purse.bearings,ok=d<=1.6&&count===3;
  const bearing=Math.round(Math.atan2(target.x-s.x,s.z-target.z)*4/PI+8)%8;
  const arrow=['北','东北','东','东南','南','西南','西','西北'][bearing];
  const step=d<1.6?'脚下':arrow+Math.round(d)+'米';
  list.push([ok?'掘出残片':'听砂 · '+step,()=>{
    if(!ok){
      // Survey from the rim and the inner circle, in either order.
      const bits=count|(d>5?1:2);
      exchange({},{bearings:bits});
      ringBell(d>5?0:1);
      return message(bits===3?'两音相合 · 靠近后挖掘':bits===1?'再到五米以内听低音':'退到五米外听高音');
    }
    const n=purse.dig+1;
    if(!exchange(n%3?{sand:1}:{star:1,coins:24},{dig:n,bearings:0}))return message('需要一格空位');
    ringBell(3);message(n%3?'得到图版残片和晶砂':'古图合拢 · 雾岛星核与 24 币');
  }]);
}

// Crossed gold flakes are only visible after both echoes are heard.
let echoDust;
events.push({draw(){
  if(echoDust)echoDust.visible=false;
  if(trip||purse.bearings!==3||purse.maps<=purse.dig)return;
  const q=digSite();
  if(distanceTo(q)>6)return;
  if(!echoDust){
    const g=batch();
    for(let i=0;i<9;i++){
      const x=cos(i*2.4)*.37,z=sin(i*2.4)*.37;
      g.lathe(x,i*.099,z,[[0,0],[.093,.043],[.18,0]],4,0xffd664);
    }
    echoDust=g.mesh(scene);
  }
  echoDust.visible=true;echoDust.rotation.y=s.time*1.6;
  echoDust.position.set(q.x,bed(q.x,q.z)+.34+.13*sin(s.time*3),q.z);
}});
