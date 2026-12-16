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
  g.box(0,.27,0,1.36,.51,.87,0x8b4426);
  for(const x of [-.52,.52])g.box(x,.27,0,.12,.53,.91,0xffb643);
  g.box(0,.53,0,1.4,.08,.94,0xebae48);
  g.box(0,.49,.49,.24,.26,.06,0xffda64);
  g.orb(0,.53,.54,.083,.081,.06,0x48e8c1);
  const box=g.mesh(scene),lid=batch();
  lid.box(0,.12,.435,1.36,.24,.87,0x8b4426);
  for(const x of [-.52,.52])lid.box(x,.13,.435,.12,.26,.91,0xffb643);
  lid.mesh(box).position.set(0,.55,-.435);
  return box;
}
let puzzle;
const hunting=chapter('遗失的藏宝图','谜语 · 藏品',()=>{
  if(trip?.chart)return trip.journal();
  const map=chartFor(purse.maps);
  note('残卷 '+(purse.maps+1)+'　·　'+map.order.map(j=>riddles[j][1]).join('。')+'。');
  note('逐句解读日、海、叶，按顺序奏响三石。答错可以重来。');
  if(trip?.id!==hunting)entry('前往石阵',()=>travel(()=>seekGem(map)),'on');
  entry((purse.dial?'续解':'挑战')+'星盘 · '+dialTitles[purse.folios%3],()=>travel(()=>starHunt()));
  note('星盘 '+purse.folios+' 卷 · '+dialTitles.map((name,i)=>(purse.clean&1<<i?'◆':'◇')+name).join('　')+'。三石联动，再按步数找宝。各卷首次巧解另加 20 币。');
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
  endGesture();box.children[0].rotation.x=0;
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
        stopTrip();gesture('gem',points[3],box,riddles[prize][2]);showBook(hunting,'获得'+jewels[prize]+'和 18 风币');ringBell(3);return;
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

// A dial is a ternary digit. Each book uses a different invertible set
// of moves over Z/3. The search order is stable across interruptions.
field('folios');field('dial',0,27);field('turns',0,999);field('clue',0,1);
field('rewound',0,1);field('tries',0,65535);field('clean',0,7);field('undoDial',0,27);
const stones=['日','海','叶'],dialTitles=['同升','回潮','倒影'];
const cellName=n=>'甲乙丙丁'[n%4]+(floor(n/4)+1);
const cipherValue=a=>1+a[0]*9+a[1]*3+a[2];
function chartPuzzle(n){
  const kind=n%3,r=sequence(59176+11229*n),raw=()=>floor(r()*3);
  const moves=[[[1,1,0],[0,1,1],[1,0,1]],[[1,0,2],[2,1,0],[0,1,1]],[[1,2,0],[0,1,2],[1,0,1]]][kind];
  const start=[raw(),raw(),raw()];
  const apply=(a,j)=>a.map((v,i)=>(v+moves[j][i])%3);
  let target=start;
  // Reject trivial rolls. Later books may omit a pillar entirely.
  let count;
  do count=[raw(),raw(),raw()];while(count.reduce((a,b)=>a+b)<(kind===2?4:3));
  for(let i=0;i<3;i++)for(let j=0;j<count[i];j++)target=apply(target,i);
  const cell=floor(r()*16);
  return {start,target,apply,kind,moves,cell};
}
function solveDial(board,from){
  const q=[{v:from,path:[]}],seen=new Set();
  for(const {v,path} of q){
    const id=cipherValue(v);
    if(id===cipherValue(board.target))return path;
    if(seen.has(id))continue;
    seen.add(id);
    for(let j=0;j<3;j++)q.push({v:board.apply(v,j),path:path.concat(j)});
  }
}
let orrery;
function starHunt(local=false){
  const n=purse.folios,board=chartPuzzle(n),{start,target,apply,kind,moves,cell}=board;
  notice=0;if(!local)arrive(0,53);
  const pillars=[{x:-5,z:49},{x:0,z:46},{x:5,z:49}];
  const cells=Array.from({length:16},(_,i)=>({x:i%4*3-4.5,z:49+3*floor(i/4)}));
  const read=id=>id?[floor((id-1)/9),floor((id-1)/3)%3,(id-1)%3]:start;
  const gold=cipherValue(target);
  let state=read(purse.dial),pin=-1;
  const solved=()=>cipherValue(state)===gold;
  const names=a=>a.map((v,j)=>stones[j]+v).join(' ');
  const effect=j=>moves[j].map((v,i)=>v?stones[i]+(v===1?'↑':'↓'):'').join('');
  const near=()=>s.air||s.swimming?-1:(solved()?cells:pillars).findIndex(p=>distanceTo(p)<(solved()?1.43:2));
  const x=cell%4,z=floor(cell/4),range='距甲1 '+(x+z)+' 步 · 距丁1 '+(3-x+z)+' 步';
  if(!orrery){
    const towers=riddles.map(([,,color])=>{
      const g=batch();
      g.lathe(0,0,0,[[-.8,.58],[.17,.6],[.27,.34],[1.09,.25],[1.2,.5],[1.29,.48]],8,0x456358);
      g.ring(0,2,0,.68,.066,0xffcf71,0,20);
      for(let i=-1;i<=1;i++)g.orb(i*.524,2.64-.19*abs(i),0,.091,.12,.091,color,4,7);
      const arm=batch();
      arm.rod([0,0,0],[0,.83,0],.098,color,.027);
      arm.orb(0,0,0,.19,.19,.19,color);
      return [g.mesh(scene),arm.mesh(scene)];
    });
    const g=batch();
    for(const a of cells){
      const h=bed(a.x,a.z);
      g.lathe(a.x,h,a.z,[[-.4,.23],[.45,.16],[.64,0]],6,0xffc456);
      g.ring(a.x,h+.77,a.z,.23,.033,0xfff6a3,0,12);
    }
    orrery={towers,grid:g.mesh(scene)};
  }
  const {towers,grid}=orrery;
  function sync(){
    grid.visible=solved();
    towers.forEach(([m,arm],j)=>{
      const a=pillars[j];
      m.visible=arm.visible=!solved();
      m.position.set(a.x,bed(a.x,a.z),a.z);
      arm.position.copy(m.position);arm.position.y+=2;
      arm.rotation.z=.95*(1-state[j]);
    });
  }
  sync();
  const pick=j=>{pin=j;backToWorld();hud()};
  function journal(){
    label('bookTitle','星盘 · '+dialTitles[kind]);
    if(!solved()){
      note('当前 '+names(state)+'　目标 '+names(target));
      note('↑ 加一，↓ 减一。0、1、2 循环。到石柱前转动，按钮显示受影响的两根指针。');
      for(let j=0;j<3;j++)entry('指向'+stones[j]+'柱　'+effect(j)+' → '+names(apply(state,j)),()=>pick(j));
      const free=charm(1)&&!purse.rewound;
      if(purse.undoDial)entry('撤回上一步'+(free?' · 日珀免步数':''),()=>{
        if(!purse.undoDial)return;
        state=read(purse.undoDial);
        exchange({},{dial:cipherValue(state),undoDial:0,...(free?{turns:max(0,purse.turns-1),rewound:1}:{})});
        sync();hud();again(free?'日珀 · 本次不计步':'撤回不退步数');
      });
      entry('提示一步 · 本卷不计巧解',()=>{
        const j=solveDial(board,state)[0];
        exchange({},{clue:1});again('下一步试试转'+stones[j]+'柱。');
      });
    }else{
      note(range+'。每走一格算一步，不能斜走。北在上，选格只标路，需到现场试挖。');
      const block=document.createElement('div');block.className='sandGrid';
      el('entries').append(block);
      for(let j=0;j<16;j++){
        const miss=purse.tries&1<<j;
        packButton(block,miss?'×':cellName(j),()=>pick(j),j===pin).disabled=!!miss;
      }
      if(!purse.clue&&!palGift(1))entry('查看列提示 · 本卷不计巧解',()=>{exchange({},{clue:1});again('')});
      if(purse.clue||palGift(1))note('列线索 · 在「'+cellName(cell)[0]+'」列。');
    }
    note('已转 '+purse.turns+' 次 · 最少 '+solveDial(board,start).length+' 次。一挖命中、不看提示、步数最少，获得巧解印。');
  }
  return {id:hunting,chart:true,pillars,cells,journal,
    hud(){
      const j=near(),dig=solved(),row=dig?cells:pillars;
      label('goal',dig?'测距 · 横竖计步':'目标 '+names(target));
      fieldRibbon(dig?range:'当前 '+names(state)+'　已转 '+purse.turns+' 次');
      const dest=pin>=0?pin:j>=0?j:0;
      pointTo(row[dest],dig?cellName(dest):stones[dest]+'柱');
      return j<0?'':dig?(purse.tries&1<<j?'已勘察 ':'试挖 ')+cellName(j):'转'+stones[j]+' · '+effect(j);
    },
    alt(){return [solved()?'查看方格图':'推演 · 撤回',()=>showBook(hunting)]},
    act(){
      const j=near();if(j<0)return;
      if(!solved()){
        const old=cipherValue(state);
        state=apply(state,j);
        exchange({},{dial:cipherValue(state),turns:min(999,purse.turns+1),undoDial:solved()?0:old});
        sync();pin=-1;ringBell(j);
        if(solved())message('石柱沉下 · 展开方格图');
        return;
      }
      if(j!==cell){
        exchange({},{tries:purse.tries|1<<j});
        return message('空穴 · '+(x===j%4?'同列':x>j%4?'向东':'向西')+(z===floor(j/4)?'同排':z>floor(j/4)?'向南':'向北'));
      }
      const pure=!purse.clue&&!purse.tries&&purse.turns===solveDial(board,start).length;
      const bonus=pure&&!(purse.clean&1<<kind);
      if(!exchange({['gem'+kind]:1,coins:bonus?32:12},{folios:n+1,clean:purse.clean|(pure?1<<kind:0),
        dial:0,turns:0,tries:0,rewound:0,clue:0,undoDial:0,pattern:purse.pattern|1<<kind}))return message('腾出一格再挖');
      stopTrip();gesture('gem',null,null,riddles[kind][2]);ringBell(3);showBook(hunting,(pure?'巧解 · ':'')+jewels[kind]+'　+'+(bonus?32:12)+' 币');
    },
    stop(){foldRibbon();grid.visible=false;for(const m of towers.flat())m.visible=false}
  };
}
