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
