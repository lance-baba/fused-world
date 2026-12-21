// Each plan owns one piece. Coordinates use decimetres, centred on the rug.
// A packed value is either unmade (0), stored (1) or a pose with quarter turns.
const furnishings=[
  ['松木茶几',1.6,1,{wood:1},'落成赠图',()=>1,0,.35],
  ['云绒榻',2.1,1,{wood:2},'落成赠图',()=>1,-2.3,.3],
  ['铃兰盆栽',1,1,{berry:1},'落成赠图',()=>1,-2.8,-1.9],
  ['蜜灯',.7,.7,{sand:1},'落成赠图',()=>1,2.9,-2],
  ['海风书柜',1.6,.8,{wood:2,sand:1},'收获一次，或制成三件',()=>purse.harvests||madeCount(1)>=3,1.5,-2.2],
  ['麦穗烤炉',1.4,1,{wood:1,sand:2},'食摊招待一桌或掌火成功',()=>purse.tables||purse.suppers||purse.fireMarks,-1.7,-2],
  ['潮汐鱼缸',1.7,.9,{wood:1,pearl:1},'钓到精选鱼，或建好渔市',()=>purse.expertFish||purse.quay&1,2.5,-.5],
  ['星环仪',1.2,1.2,{star:1},'从雾岛带货返航',()=>purse.landings,2.6,-1.9],
  ['彩帆床',1.6,2.3,{wood:2,coins:6},'跑通商路，或完成两张村民订单',()=>routeCount()||purse.orders>=2,-2.6,.7],
  ['风铃琴',1.6,.9,{wood:1,amber:1},'集齐三位伙伴的来客印',()=>purse.welcomes===7,0,-2]
];
// Stable slot indices keep copies movable between rooms without duplicating stock.
const rooms=[
  ['起居',0,1,8,16,17,20],['隔间',10,11,12,13,14,15],
  ['厨卫',5,18,19,21,22,23],['陈设',2,3,4,6,7,9],['小物',24,25,26,27,28,29]
];
for(const [i,name,w,d,x,z] of [
  [10,'花格屏',1.8,.32,-3,1.7],[11,'花格屏',1.8,.32,-1,1.7],
  [12,'木隔墙',2,.32,-2,-1.4],[13,'木隔墙',2,.32,.1,-1.4],
  [14,'矮书墙',1.6,1,1.4,-.6],[15,'矮书墙',1.6,1,-1.4,-.6],
  [16,'藤椅',.88,.86,-.6,1.5],[17,'藤椅',.88,.86,.6,1.5],
  [18,'备餐台',1.8,.86,0,-1.4],[19,'汤锅灶',1.2,.9,-1.6,-1.4],
  [20,'松木衣柜',1.6,.8,-2,-2],[21,'碗碟柜',1.4,.8,2,-1.4],
  [22,'洗漱台',1.24,.88,-2,1],[23,'香柏浴桶',1.6,1.6,1.4,-1.4],
  [24,'果篮',.78,.78,.7,-.5],[25,'绣球花',.94,.94,1.3,-1.3],
  [26,'落地灯',.72,.72,-1.5,1.7],[27,'靠垫',.76,.76,0,1.4],
  [28,'蔓藤架',1.24,.64,-2,0],[29,'陶罐',.72,.72,1.2,.4]
])furnishings[i]=[name,w,d,i===25||i===24?{berry:1}:i===29||i===26?{sand:1}:{wood:1},'',()=>1,x,z];
// Starter pieces occupy only the new perimeter. Old layouts remain untouched.
// Each additional storey owns its own set, using the same meshes and plans.
const houseKit=[
  [19,-6,-4],[18,-7.6,-4],[20,-6.6,2.4,1],[23,8,-6.7],
  [16,-2,-7.6],[4,-3.6,-8],[26,-.9,-7.7],[10,6.6,-6.4,1],
  [22,10,-7],[28,-9.4,-4],[11,8.5,-5],[17,1.9,-7.6],
  [12,-6.8,.1],[13,-8.9,.1],[21,-10.9,-4],[25,-5.7,2.4],
  [27,-6,5.4],[14,-6,6.6],[15,3.6,6.6],[1,1.2,6.6,2],
  [26,4.9,6.6],[28,10,5.2,1],[25,10,6.3],[17,-1.1,6.6,2]
];
// Upper floors have distinct, editable starting arrangements, never reset
// on a visit. The first floor keeps the exact layout the player brought.
const floorPlans={
  2:[[0,-.2,.3],[1,-.2,-1],[16,-1.8,.3,1],[17,1.4,.3,3],[18,-3.6,-3],[19,-2,-3],[21,-.5,-3],[25,2,-2.7],[26,-2,-1],[24,0,1.6],[14,1.5,-3],[29,1.5,-3],[28,-3.9,.7,1],[10,-3.7,2.5],[11,-1.7,2.5]],
  3:[[1,-.4,.2],[4,-.4,-1],[10,-2.1,-.3,1],[11,1.5,-.3,1],[14,-3.4,-3.3],[15,-1.5,-3.3],[16,1.8,-6.4],[17,-1,-6.4],[25,2.7,-2.6],[26,-1.8,1.2],[27,.6,1.5],[28,3.8,.2,3],[20,-4.9,.5,1],[29,-1.5,-3.3]],
  4:[[23,0,0],[22,-1.8,-1],[10,-.4,-1.7],[11,1.6,-1.7],[12,2.5,-.3,1],[25,-1.7,.5],[27,-.4,1.6],[28,1.6,-.4,1],[26,-2.5,1.6],[16,-3,-2],[1,-3.8,.6,1],[29,-1.3,1.5],[20,.2,-3.4],[18,3.5,.3,1]]
};
const styleSlot=[],copies=[];
const fixture=i=>styleSlot[i]??houseKit[i-30]?.[0]??i;
const fitted=['配套'];
houseKit.forEach(([i,x,z],j)=>{
  furnishings.push([...furnishings[i].slice(0,3),{},'',()=>1,x,z]);fitted.push(j+30);
});
// Stable extra slots do not disturb any prior layout.
const hearth=furnishings.length;
furnishings.push(['赤陶壁炉',2,.92,{},'',()=>1,1,-4],[...furnishings[8].slice(0,3),{},'',()=>1,-9,5]);
houseKit.push([hearth,1,-4],[8,-9,5]);
fitted.push(hearth,hearth+1);
rooms.push(fitted);
field('embers',0,31);
// Stable lots. The catalogue shows a single card per design and offers the
// first stored copy before making a new one. Every placed copy has its own pose.
const studio=['家什'];
rooms.push(studio);
function designs(row,name,w,d,n,cost={wood:1}){
  const first=furnishings.length;
  row.push(first);copies[first]=[];
  for(let j=0;j<n;j++){
    styleSlot[first+j]=first;copies[first].push(first+j);
    furnishings.push([name,w,d,cost,'',()=>1,0,0]);
  }
  return first;
}
const panelWall=designs(rooms[1],'杉木隔断',1.96,.26,12);
const slideDoor=designs(rooms[1],'双开移门',3.56,.34,3,{wood:2});
rooms[1].splice(1,0,...rooms[1].splice(-2));
const deskTop=designs(studio,'长书桌',1.86,.96,3);
const sideboard=designs(studio,'餐边柜',1.64,.96,2);
const shoeRack=designs(studio,'玄关鞋架',1.34,.64,2);
const lookingGlass=designs(studio,'落地镜',.91,.65,1,{sand:1});
const tallClock=designs(studio,'摆钟',.84,.6,1);
const artEasel=designs(studio,'山水画架',1.27,.76,1);
const bookStack=designs(studio,'旅行书卷',.6,.46,3,{});
const teaSet=designs(studio,'青瓷茶盘',.78,.53,3,{});
const lanternSet=designs(studio,'双烛台',.52,.38,3,{sand:1});
const inkSet=designs(studio,'羽笔墨水',.63,.53,3,{});
const jarSet=designs(studio,'香料罐',.67,.44,3,{});
const posy=designs(studio,'野花瓶',.49,.49,3,{berry:1});
const divider=i=>[panelWall,slideDoor].includes(fixture(i));
const topHeight=i=>fixture(i)===deskTop?.83:fixture(i)===sideboard?1.01:1.1;
const surfaceNames=[['蜂蜜松木','白蜡木','烟熏橡木','青石砖'],['奶油白','鼠尾草','赤陶花','深海蓝']];
for(let j=0;j<5;j++)field('decor'+j,0,15);
const roomKey=(i,wing=0)=>(wing>1?'level'+wing:'')+'chair'+i;
for(let i=0;i<3;i++)field('nest'+i,0,499);
field('pagesRead',0,15);
const hallX=12.1,hallZ=9.1;
const stairs={x:6.6,z:.3,w:1.03,d:2.2,j:-2};

field('feastDay',0,360001);
field('annex',0,1);
for(const k of ['bakeDay','potDay','callDay','tankDay'])field(k,0,360001);
// v122 uses a 73 x 55 grid per wing. Keep reading the old values verbatim.
const wingOf=v=>v>=200000?floor(v/200000)-1:v>=40000?+(v>=80000):+(v>=20002);
const located=(v,wing)=>v<2||wingOf(v)===wing?v:0;
const madeCount=(level=2)=>furnishings.slice(0,30).filter((_,i)=>purse[roomKey(i)]>=level).length;
const packPose=({x,z,r},wing)=>200000*(1+wing)+((Math.round(z*10)+91)*243+Math.round(x*10)+121)*4+r;
function poseOf(v){
  if(v>=200000){
    const n=floor(v%200000/4);
    return {x:(n%243-121)/10,z:(floor(n/243)-91)/10,r:v%4};
  }
  const old=v<40000,w=old?73:109,k=old?v%20000-2:v%40000,n=floor(k/4);
  return {x:(n%w-floor(w/2))/10,z:(floor(n/w)-(old?27:40))/10,r:k%4};
}
function furnitureSize(i,p){
  const a=furnishings[i];
  return p.r%2?[a[2],a[1]]:[a[1],a[2]];
}
// One centred surface socket per low shelf. The common x/z is also the
// save link. Both wings keep their own supports, without new inventory fields.
const shelfItem=i=>i===24||i===25||i===29||i>=bookStack;
const ledges=[14,15,47,48,...copies[deskTop],...copies[sideboard]];
const lowShelf=j=>ledges.includes(j);
function bump(i,p,until=furnishings.length,wing=0,skip=-1){
  const [w,d]=furnitureSize(i,p);
  if(abs(p.x)+w/2>hallX||abs(p.z)+d/2>hallZ)return '超出地板';
  if(wing!==1&&abs(p.x-stairs.x)<w/2+1.1&&abs(p.z-.86)<d/2+2.8)return '留出楼梯口';
  if(p.x+w/2>1.59&&p.z+d/2>.99&&p.x-w/2<3.35&&p.z-d/2<2.7)return '给来客留个位置';
  for(let j=0;j<until;j++){
    const v=located(purse[roomKey(j,wing)],wing);
    if(j===i||j===skip||v<2)continue;
    const q=poseOf(v),[a,b]=furnitureSize(j,q);
    if(q.x===p.x&&q.z===p.z&&(shelfItem(i)&&lowShelf(j)||until===i&&shelfItem(j)&&lowShelf(i)))continue;
    const gap=divider(i)&&divider(j)?-.001:.03;
    if(abs(q.x-p.x)<(w+a)/2+gap&&abs(q.z-p.z)<(d+b)/2+gap)return '碰到'+furnishings[j][0];
  }
  return '';
}
for(const level of [0,2,3,4])furnishings.forEach((_,i)=>field(roomKey(i,level),0,1199999,v=>{
  const initial=i>=30?houseKit[i-30]:floorPlans[level]?.find(a=>a[0]===i);
  if(v===undefined&&initial){
    const [,x,z,r=0]=initial;
    v=packPose({x,z,r},level);
  }
  if(!Number.isInteger(v)||v<0||v>1199999)return 0;
  if(v<2)return v;
  const wing=wingOf(v);
  if(level!==(wing===1?0:wing)||wing===1&&!purse.annex)return 1;
  if(v<40000&&(v%20000>16061||v%20000<2)||v>=40000&&v<200000&&(v%40000>=109*81*4||v>=120000))return 1;
  return bump(i,poseOf(v),i,wing)?1:v;
}));
field('teaDay',0,360001);field('welcomes',0,7);field('lining',0,3);
const fabrics=[
  ['青岚',0x397977,0x9f4536,0xffce81],
  ['秋杏',0xa64a32,0x3b6365,0xffdc96],
  ['春芽',0x698542,0x914051,0xf9e49c],
  ['星夜',0x305282,0x316156,0xffba75]
];
const timber=material('timber');
const joinery=(stage,g)=>object(stage,g.geometry(),timber);
function pineRoom(stage,theme,wing,decor){
  const paper=decor>>2,tiles=decor%4;
  const wall=[0xf1cf92,0x87b097,0xe5a186,0x315a76][paper],stripe=[0,0xbad2a7,0xbc6356,0x5f96a3][paper];
  let g=batch();const [,pine,rust,cream]=fabrics[theme];
  const oak=0x733d27,brass=0xe79742,ink=0x422929;
  const plank=(x,y,z,w,h,d,c,r=0,k=11)=>g.box(x,y,z,w,h,d,c,r,k);
  // Exposed joists, bevelled edges and staggered seams.
  plank(0,-.21,0,7.5,.34,5.74,oak);
  if(tiles===3){
    for(let i=-6;i<=6;i++)for(let j=-5;j<=5;j++)
      plank(i*.56,-.048,j*.506,.552,.096,.498,(i+j)%2?0x78928f:0x627c80);
  }else for(let i=0;i<38;i++){
    const z=(i-18.5)*.146;
    const joint=-2.8+(i*17%29)*.2;
    for(const [x,w] of [[(joint-3.64)/2,3.64+joint],[(joint+3.64)/2,3.64-joint]])
      plank(x,-.048,z,w-.014,.096,.144,[[0xc1804b,0xb97444,0xce8b50],[0xe9ca98,0xe2c39b,0xf5ddaf],[0x744539,0x65372e,0x804d38]][tiles][i%3]);
  }
  for(const side of [-1,1]){
    plank(3.7*side,-.17,0,.17,.38,5.76,pine);
    plank(0,-.16,2.83*side,7.52,.14,.11,brass);
    for(let j=-3;j<=3;j++)plank(j*1.08,-.13,2.9*side,.1,.1,.04,cream);
  }
  const floorMesh=joinery(stage,g);
  floorMesh.scale.set(3.51,1,3.5);
  // Opposing walls use the same geometry. Cut away only the near side.
  const walls=[];
  function pair(){
    const m=joinery(stage,g);
    // Three repeated bays along each wall keep the original window height.
    const side=walls.length>0;
    for(const sign of [1,-1])for(let j=-1;j<=1;j++){
      const item=j===-1&&sign===1?m:object(stage,m.geometry,timber);
      item.scale.set(side?1.5:1.16,1,side?1.16:1.5);
      item.position.set(side?-7.23*sign:8.45*j,0,side?6.38*j:-5.48*sign);
      if(sign<0)item.rotation.y=PI;
      walls.push(item);
    }
    g=batch();
  }
  g=batch();
  // Open bays with real depth between the rails.
  for(const [x,y,w,h] of [[0,.54,7.36,1.16],[0,2.93,7.36,.35],[-3.25,1.92,.86,1.7],[0,1.92,1.8,1.7],[3.21,1.92,.96,1.7]])
    plank(x,y,-2.76,w,h,.15,wall);
  if(paper)for(const x of [-3.3,-.59,-.34,.34,.59,3.3]){
    plank(x,2,-2.678,.024,2,.016,stripe);
    for(const y of [1.36,1.99,2.62])g.orb(x,y,-2.666,.071,.12,.012,stripe,11,6);
  }
  for(let j=-10;j<=10;j++)plank(.34*j,.45,-2.64,.33,.9,.1,pine);
  for(const y of [.08,.95,3.12]){
    plank(0,y,-2.64,7.5,.14,.21,oak);
    plank(0,y+.08,-2.55,7.42,.03,.08,brass);
  }
  for(const x of [-3.56,0,3.56])plank(x,1.6,-2.62,.19,3.23,.24,oak);
  for(const x of [-1.86,1.78]){
    for(const j of [-1,1])plank(x,1.92+j*.805,-2.62,2.18,.11,.18,oak);
    for(const h of [-1,1]){
      plank(x+h*.37,1.92,-2.47,.05,1.57,.06,oak);
      for(let j=0;j<3;j++)plank(x+h*(1.03+j*.12),1.91,-2.46+.04*(j%2),.14,1.84,.09,j%2?rust:pine);
      plank(x+h*1.14,1.67,-2.38,.4,.1,.05,cream);
    }
    plank(x,2.34,-2.46,2.1,.076,.07,oak);
    plank(x,1.1,-2.5,2.39,.12,.32,oak);
    plank(x,2.89,-2.49,2.84,.085,.17,brass);
    // Copper bells and a braided cord at the corners of the eaves.
    const u=x+1.27;
    g.rod([u,2.98,-2.32],[u,2.45,-2.32],.018,oak);
    g.lathe(u,2.18,-2.32,[[0,.14],[.068,.14],[.16,.084],[.24,.011]],9,brass,11);
    g.orb(u,2.14,-2.32,.044,.052,.044,cream,18);
    for(let j=-2;j<=2;j++){
      const X=x+.3*j;
      g.lathe(X,1.14,-2.36,[[0,.082],[.19,.124],[.21,.104]],9,j%2?rust:brass);
      for(let k=-1;k<2;k++){
        g.orb(X+.068*k,1.4+.05*cos(j+k),-2.34,.073,.134,.08,k?0x87a744:0x56954a);
        g.orb(X+.072*k,1.51+.05*cos(j+k),-2.33,.056,.065,.06,j%2?cream:0xff8676,11);
      }
    }
  }
  for(let i=0;i<16;i++){
    const x=i*.43-3.21,h=3.22-.38*abs(sin(i*PI/7.5));
    g.face([x-.19,h,-2.28],[x+.19,h,-2.28],[x,h-.32,-2.28],null,[cream,rust,pine][i%3],11);
    if(i)g.rod([x-.43,3.22-.38*abs(sin((i-1)*PI/7.5)),-2.28],[x,h,-2.28],.017,oak);
  }
  pair();
  plank(-3.63,1.53,0,.15,3.1,5.55,paper?wall:0xf5db9d);
  if(paper)for(let j=-14;j<=14;j++)plank(-3.547,2,.183*j,.014,2,.044,stripe);
  for(let j=-7;j<=7;j++)plank(-3.51,.45,.35*j,.1,.9,.34,pine);
  for(const y of [.08,.95,3.12])plank(-3.53,y,0,.21,.14,5.68,oak);
  for(const z of [0,2.66,-2.66])plank(-3.52,1.6,z,.21,3.23,.18,oak);
  for(const z of [-1.35,1.33]){
    for(const [w,h,c,x] of [[1.54,1.24,oak,-3.52],[1.42,1.12,cream,-3.48],[1.27,.99,pine,-3.44]])
      plank(x,1.97,z,.075,h,w,c);
    g.orb(-3.38,2.16,z+.23,.05,.19,.19,cream,18,12);
    for(let i=-1;i<=1;i++)g.face([-3.36,1.54,z+i*.33-.27],[-3.36,2.08-.16*abs(i),z+i*.33],[-3.36,1.54,z+i*.33+.27],null,0x83b5a0);
  }
  for(const z of [-2.5,0,2.48]){
    g.rod([-3.59,3.16,z],[-3.14,3.08,z],.046,oak);
    g.rod([-3.16,3.08,z],[-3.16,2.67,z],.023,brass);
    g.lathe(-3.16,2.09,z,[[0,.11],[.13,.188],[.42,.188],[.51,.114]],10,0xffb354,18);
    for(const y of [2.06,2.64])plank(-3.16,y,z,.31,.093,.31,oak);
    g.orb(-3.16,1.93,z,.04,.122,.04,rust);
  }
  pair();
  // Woven rug, stepped edging, individual knots and diamond motifs.
  for(const [y,w,d,c] of [[.006,3.94,2.73,ink],[.013,3.88,2.68,rust],[.02,3.55,2.37,cream],[.027,3.42,2.25,pine]])
    plank(-.21,y,.43,w,.006,d,c);
  for(const side of [-1,1]){
    for(let j=-9;j<=9;j++)plank(-.21+side*2,.031,.43+j*.131,.2,.015,.04,cream);
    for(let j=-6;j<=6;j++)plank(-.21+j*.24,.036,.43+.94*side,.124,.009,.124,cream,.785);
  }
  for(const x of [-1.21,-.21,.79])for(const [w,y,c] of [[.69,.04,rust],[.5,.047,cream],[.37,.054,pine],[.17,.061,brass]])
    plank(x,y,.43,w,.006,w,c,.785);
  for(const [r,y,c] of [[.8,.023,oak],[.73,.046,cream],[.67,.069,rust],[.53,.092,brass]])
    g.lathe(2.54,0,1.81,[[y-.024,r],[y,r],[y,0]],32,c,11);
  if(wing){
    for(let i=-3;i<=3;i++){
      const x=i*1.14;
      g.rod([x,3.12,-2.69],[x,3.82,-1.61],.053,oak);
      if(i<3)g.rod([x,3.82,-1.61],[x+1.14,3.82,-1.61],.06,brass);
      const h=2.81+.36*sin(i*7);
      g.rod([x,3.82,-1.61],[x,h,-1.61],.014,oak);
      g.lathe(x,h-.25,-1.61,[[0,.11],[.25,.22],[.25,0]],10,0xad5332);
      for(let j=0;j<9;j++){
        const a=j*2.4;
        g.orb(x+.19*sin(a),h+.05*sin(j*3),-1.61+.15*cos(a),.106,.19,.096,j%2?0x85aa43:0x317a5a);
        if(j%3===0)g.orb(x+.2*sin(a),h+.18,-1.61+.15*cos(a),.083,.08,.08,i%2?cream:0xff7668);
      }
    }
  }
  const rug=joinery(stage,g);
  const display=(show,x,z)=>{
    rug.visible=floorMesh.visible=show;
    for(let i=0;i<12;i++)walls[i].visible=show&&(floor(i/3)%2?1:-1)*(i<6?z:x)<(i<6?hallZ:hallX);
  };
  display.decor=decor;
  display.drop=()=>{
    const group=[...walls,rug,floorMesh];
    stage.remove(...group);
    for(const geo of new Set(group.map(m=>m.geometry))){renderer.releaseLocal?.(geo);geo.dispose()}
  };
  return display;
}
const suites=['松木','青瓷','莓果'];
function buildFurnishing(stage,i){
  const g=batch(),[wood,honey,red,blue,ivory]=[
    [0x8a492d,0xd28b45,0xb64b35,0x307276,0xffe1a1],
    [0x18455e,0x77d9cf,0xf1b93a,0x338aa4,0xfff6df],
    [0x682835,0xf7b078,0xda405e,0xa9405e,0xffe4cc]
  ][purse.suite];
  const b=(x,y,z,w,h,d,c,a=0,k=11)=>g.box(x,y,z,w,h,d,c,a,k);
  const o=(x,y,z,r,h,c,k=11)=>g.orb(x,y,z,r,h,r,c,k,10);
  const [name,w,d]=furnishings[i];

  const legs=y=>{
    for(const u of [-1,1])for(const v of [-1,1])b(u*(w*.5-.13),y/2,v*(d*.5-.12),.13,y,.13,wood);
  };
  if(!i){
    legs(.52);
    b(0,.48,0,1.44,.12,.86,wood);b(0,.56,0,1.6,.09,1,honey);b(-.25,.62,0,.52,.03,1,blue);
    for(const x of [-.6,.58])o(x,.69,.2,.097,.11,ivory);
    o(-.21,.77,-.06,.21,.18,red);o(-.21,.95,-.06,.092,.04,ivory);
    g.ring(-.42,.79,-.06,.125,.03,wood,0,12);
    g.rod([-.06,.76,-.06],[.12,.89,-.06],.077,red,.049);
    for(let j=0;j<4;j++)o(.32+.12*sin(j*2),.67+.054*j,-.16+.073*cos(j*4),.114,.1,j%2?red:0x82ac4a);
  }else if(i===1||i===8){
    legs(.4);
    b(0,.34,0,w,.19,d,wood);
    b(0,.56,0,w-.1,.29,d-.04,ivory);
    b(0,.97,.09-d/2,w,.69,.13,blue);
    if(i===8){
      b(0,.72,.3,1.58,.16,1.63,blue);
      for(let j=0;j<3;j++)b(0,.81,.41+j*.15,1.55,.017,.076,j===1?red:ivory);
      for(let j=0;j<3;j++)b(0,1.56+j*.09,-1.08,1.58-j*.23,.12,.15,honey);
    }
    for(const u of [-1,1]){
      const z=i===1?-.14:-.78;
      g.orb(u*.38,.84,z,.37,.24,.245,u<0?red:0xeeaf47,11,11);
      if(i===1)b(.98*u,.69,0,.13,.47,.94,honey);
      else b(.73*u,1.06,-1.06,.094,1.64,.09,wood);
    }
  }else if(i===2){
    g.lathe(0,.04,0,[[0,.23],[.36,.34],[.42,.38],[.5,.37],[.5,0]],12,red);
    o(0,.36,0,.35,.072,ivory);
    for(let j=0;j<11;j++){
      const a=j*2.4,x=.32*sin(a),z=.32*cos(a),y=.95+.28*sin(j*5);
      g.rod([0,.43,0],[x,y,z],.028,0x4d7837);
      g.orb(x,.69,z,.13,.24,.11,j%2?0x88ad47:0x498851);
      o(x,y,z,.111,.13,j%2?ivory:0xff9781);
    }
  }else if(i===3){
    g.lathe(0,0,0,[[0,.33],[.17,.29],[.26,.1],[1.37,.046],[1.42,.28]],12,wood);
    for(let j=0;j<6;j++)o(0,1.51+.109*j,0,.34-.022*(j-2.5)**2,.109,0xffb439,18);
    o(0,2.15,0,.23,.08,wood);o(0,2.24,0,.09,.1,honey);
  }else if(i===4){
    b(0,1,-.31,1.52,2,.14,wood);
    for(const h of [-1,1])b(h*.74,1,0,.09,2,.77,wood);
    for(let j=0;j<4;j++){
      const y=.18+j*.59;
      b(0,y,0,1.6,.1,.8,honey);
      if(j<3)for(let l=0;l<9;l++){
        const h=.31+.15*abs(sin(l*2+j));
        b((l-4)*.15,y+.05+h/2,.05,.136,h,.45,[blue,red,ivory,0x67476b][(l+j)%4]);
        b((l-4)*.15,y+.15,.28,.12,.042,.02,honey);
      }
    }
  }else if(i===5){
    b(0,.78,0,1.3,1.49,.95,red);b(0,1.6,-.32,.7,1.62,.28,wood);
    b(0,.67,.47,.94,1,.04,0x422726);
    for(let j=-2;j<=2;j++)o(j*.16,.43,.51,.115,.19+.27*cos(j*3),0xff941e,18);
    for(let j=0;j<7;j++)b(0,1.36+j*.095,0,1.4-j*.125,.095,1-j*.103,honey);
    for(const y of [.21,1.22,2.4])b(0,y,0,1.39,.12,1,wood);
  }else if(i===6){
    legs(.57);b(0,1,-.38,1.62,.95,.11,0x398a9e);
    for(const y of [.48,1.51])b(0,y,0,1.7,.14,.9,wood);
    for(const x of [-.78,.78])for(const z of [-.38,.38])b(x,1,z,.07,1,.07,honey);
    for(let j=-4;j<=4;j++)o(j*.171,.53,.15*sin(j),.122,.16+.082*cos(j*2),0x85ad54);
    for(let j=-1;j<2;j++){
      const x=j*.38,y=.99+.24*cos(j*4+1);
      g.orb(x,y,0,.19,.105,.076,j?0xff963a:ivory,18);
      g.face([x-.12,y,.02],[x-.31,y+.119,.02],[x-.31,y-.12,.02],null,honey);
      o(x+.094,y+.026,.07,.023,.021,wood);
    }
  }else if(i===7){
    g.lathe(0,0,0,[[0,.54],[.23,.41],[.61,.12],[.67,.3]],10,blue);
    for(let j=0;j<3;j++)g.ring(0,1.29,0,.58-j*.114,.027,j===1?ivory:honey,0,30);
    o(0,1.29,0,.25,.25,0x66eddf,18);o(.36,1.74,0,.09,.09,ivory);
  }else if(i===9){
    legs(.6);b(0,.61,0,1.59,.21,.79,wood);
    for(let j=-7;j<=7;j++){
      const x=j*.096;
      b(x,.76,.16,.088,.08,.47,ivory);
      if(j%3)b(x,.82,.04,.051,.05,.25,0x302029);
      g.rod([x,.67,-.28],[x,1.56+.42*cos(j*.32),-.28],.04,honey);
    }
  }else if(i<16){
    const h=i<12?2.15:i<14?2.93:1.12;
    for(const u of [-1,1]){
      b(u*(w/2-.05),h/2,0,.1,h,d,wood);
      b(0,h/2+u*(h/2-.08),0,w,.13,d,honey);
    }
    if(i<14){
      b(0,h/2,0,w-.14,h-.18,.08,ivory);
      for(const u of [-1,1]){
        b(0,.46,u*.055,w-.19,.65,.045,blue);
        for(let j=-2;j<=2;j++)b(.29*j,h/2,u*.094,.04,h-.22,.045,wood);
        for(const y of [.72,1.53,h-.31])b(0,y,u*.09,w,.05,.051,wood);
        b(0,.43,u*.1,.36,.36,.04,honey);
      }
    }else{
      b(0,.56,0,w,.05,d,wood);
      for(let j=-5;j<=5;j++)for(const y of [.15,.59]){
        const h=.31+.06*cos(7*j+y);
        b(j*.125,y+h/2,0,.116,h,.34,[red,ivory,blue,honey][(j+5)%4]);
        b(j*.125,y+.06,0,.116,.024,.355,wood);
      }
    }
  }else if(i<18||i===27){
    const y=i===27?.16:.54;
    if(i!==27){
      legs(.5);b(0,.44,0,w,.13,d,wood);
      for(let j=-3;j<=3;j++)b(.112*j,.8,-.36,.06,.81,.08,honey);
      b(0,1.21,-.36,w,.1,.14,wood);
    }
    b(0,y,0,w-.04,.19,d-.06,blue);b(0,y+.096,0,.36,.02,.36,ivory,.785);
    o(0,y+.11,0,.081,.023,red);
  }else if(i<=22){
    const h=i===20?2.1:i===21?1.6:.89;
    legs(.23);
    b(0,h/2,0,w-.11,h-.19,d-.13,wood);b(0,h,0,w,.12,d,honey);
    for(const u of [-1,1]){
      b(u*w*.22,h/2,d/2-.05,w*.407,h-.3,.08,blue);
      b(u*w*.22,h/2,d/2,w*.32,h-.43,.021,i===21?ivory:wood);
      o(u*.116,h/2,.5*d+.03,.049,.057,honey);
    }
    if(i===18){
      b(-.28,1,0,.74,.05,.47,ivory);
      for(let j=0;j<4;j++)o(j*.13-.49,1.1,0,.083,.08,j%2?red:0x77a449);
      for(let j=0;j<3;j++)o(.46,1.02+.086*j,0,.23,.084,ivory);
    }else if(i===19||i===22){
      o(0,1.08,0,.39,.193,i===19?red:ivory);
      o(0,1.25,0,.34,.04,i===19?honey:blue);
      if(i===19)o(0,1.34,0,.09,.07,wood);
      else g.ring(0,1.81,-.38,.37,.053,honey,11,16);
    }else if(i===21)for(let j=-2;j<=2;j++)o(j*.21,h+.15,0,.103,.136,j%2?red:ivory);
  }else if(i===panelWall||i===slideDoor){
    const door=i===slideDoor;
    b(0,2.78,0,w,.42,d,wood);
    for(const y of [2.54,2.94])b(0,y,0,w,.085,d+.04,honey);
    for(const u of [-1,1]){
      const x=u*(w/2-.47);
      b(x,1.29,0,.95,2.5,.14,ivory);
      b(x,.38,0,.94,.76,.18,blue);
      for(const dx of [-.42,.42])b(x+dx,1.3,0,.09,2.6,.24,wood);
      for(const y of [.15,.76,2.28])b(x,y,0,.96,.086,.2,honey);
      for(let j=-1;j<=1;j++)b(x+.19*j,1.49,0,.031,1.48,.157,wood);
    }
    if(!door)b(0,1.28,0,.16,2.56,.24,wood);
  }else if(i===deskTop||i===sideboard||i===shoeRack){
    const y=i===shoeRack?.79:topHeight(i);
    legs(y-.09);b(0,y-.05,0,w,.1,d,honey);
    if(i===sideboard)b(0,.49,-.05,w-.15,.83,d-.19,wood);
    for(const u of [-1,1]){
      if(i===shoeRack){
        b(0,.26+u*.16,0,w-.12,.048,d-.04,wood);
        for(const x of [-.39,-.14,.14,.39]){
          const y=.38+u*.16;
          g.orb(x,y,0,.104,.08,.215,x<0?red:blue,11,8);
          g.orb(x,y+.07,-.068,.08,.066,.085,ivory,11,8);
        }
      }else for(let j=0;j<(i===deskTop?1:3);j++){
        const h=y-.203-j*.266;
        b(u*w*.218,h,d*.5-.11,w*.42,.233,.14,blue);
        o(u*w*.218,h,d*.5-.025,.044,.046,honey);
      }
    }
  }else if(i===lookingGlass||i===artEasel||i===tallClock){
    const clock=i===tallClock;
    for(const u of [-1,1]){
      b(u*w*.36,.08,0,.11,.15,d,wood);
      b(u*w*.36,1,0,.092,1.9,.14,honey);
    }
    b(0,1.18,0,w-.08,i===artEasel?1:1.61,.13,wood);
    b(0,1.18,.08,w-.19,i===artEasel?.85:1.48,.05,clock?blue:0x92d2cb);
    if(clock){
      g.orb(0,1.59,.137,.257,.257,.065,ivory,11,16);
      b(0,1.67,.216,.027,.19,.02,wood);
      b(.058,1.59,.216,.153,.028,.02,red);
      b(0,.96,.142,.026,.59,.03,honey);
      o(0,.65,.132,.116,.112,honey);
    }else if(i===artEasel){
      g.orb(.23,1.42,.117,.114,.115,.014,ivory);
      for(let j=-2;j<=2;j++){
        const x=j*.17,z=.14+j*.005;
        g.face([x-.194,.83,z],[x,1.22+.18*cos(j*3),z],[x+.194,.83,z],null,j%2?blue:0x3f7e61,11);
      }
      b(0,.862,.173,w-.19,.2,.033,blue);
    }else for(const x of [-.12,-.03])g.rod([x-.08,.99,.12],[x+.11,1.48,.12],.014,ivory);
  }else if(i===teaSet){
    b(0,.03,0,.76,.06,.51,wood);
    for(const x of [-.253,0,.253]){
      o(x,x?.12:.18,0,x?.08:.156,x?.084:.144,blue);
      o(x,x?.179:.32,0,x?.064:.099,.026,ivory);
    }
    g.ring(.129,.2,0,.1,.019,honey,0,12);
    g.rod([-.089,.2,0],[-.22,.31,0],.044,blue,.027);
  }else if(i===bookStack||i===inkSet){
    for(let j=0;j<(i===inkSet?1:4);j++){
      b(0,.086*j+.04,0,.5,.08,.34,ivory,j*.18);
      for(const y of [0,.08])b(0,.086*j+y,0,.53,.017,.37,[red,blue,wood,honey][j],j*.18);
    }
    if(i===inkSet){
      o(-.14,.158,0,.08,.079,blue);
      g.rod([-.14,.18,0],[.09,.61,0],.013,wood);
      for(let j=0;j<7;j++)o(.048-j*.014,.56-j*.023,0,.062,.063,ivory);
    }
  }else if(i===posy){
    g.lathe(0,0,0,[[0,.12],[.18,.178],[.34,.083],[.39,.093]],12,blue,11);
    for(let j=0;j<9;j++){
      const x=.173*sin(2.4*j),z=.168*cos(2.4*j),y=.54+.044*(j%4);
      g.rod([0,.35,0],[x,y,z],.013,0x457846);
      o(x,y,z,.076,.066,j%2?ivory:red);
    }
  }else if(i===lanternSet||i===jarSet){
    const candle=i===lanternSet;
    for(const u of candle?[-1,1]:[-1,0,1]){
      const x=u*(candle?.105:.214),h=.21+u*.067;
      g.lathe(x,0,0,[[0,.09],[h,.087],[h,.065],[h+.04,.064],[h+.04,0]],10,candle?ivory:blue,11);
      o(x,h+.071,0,candle?.031:.08,candle?.069:.055,honey,candle?18:11);
    }
  }else if(i===hearth){
    b(0,.9,-.32,1.86,1.8,.14,0x371f29);
    for(let j=0;j<8;j++)for(const side of [-1,1])
      b(side*(j<6?.79:.445),.22+j*.208,0,j<6?.36:.874,.196,.72,j%2?0xb05332:0x954432);
    b(0,.08,0,2,.16,.92,wood);b(0,1.86,0,2,.14,.91,honey);
    for(let j=-1;j<=1;j++){
      b(0,.24,.19*j,1.12,.145,.15,wood);
      o(.56*j,2.07,0,.136,.16,j?ivory:blue);
    }
  }else if(i===23){
    g.lathe(0,.04,0,[[0,.61],[.79,.76],[.79,.68],[.61,.66]],18,honey,11);
    for(const y of [.14,.66])g.lathe(0,y,0,[[0,.623+y*.2],[.06,.639+y*.2]],18,wood,11);
    o(0,.69,0,.67,.04,0x63cacf);
    for(let j=0;j<5;j++)o(.31*cos(j),.74,.37*sin(j),.068,.012,ivory);
  }else if(i===26){
    o(0,.12,0,.32,.097,wood);b(0,.9,0,.067,1.6,.067,honey);
    g.lathe(0,1.36,0,[[0,.33],[.53,.19],[.53,0]],12,ivory,18);
    for(const y of [1.33,1.92])o(0,y,0,y<1.4?.34:.2,.05,red);
  }else if(i===28){
    legs(1.35);
    for(const y of [.32,.88,1.43]){
      b(0,y,0,w,.1,d,honey);
      for(const x of [-.35,0,.35]){
        o(x,y+.18,0,.15,.17,red);
        for(let j=0;j<4;j++)o(x+.084*cos(j*2),y+.35,.113*sin(j*2),.086,.143,j%2?0x789635:0x417347);
      }
    }
  }else{
    o(0,.32,0,.34,i===29?.32:.24,i===24?honey:blue);
    o(0,.55,0,i===29?.17:.33,.071,ivory);
    if(i===29)o(0,.62,0,.15,.11,honey);
    else for(let j=0;j<11;j++){
      const x=.214*cos(2.4*j),z=.21*sin(2.4*j),y=.66+j*(i===24?.014:.058);
      if(i===25)g.rod([0,.49,0],[x,y,z],.017,0x609449);
      o(x,y,z,.136,.132,i===24?j%2?red:honey:j%2?0xed87a6:ivory);
    }
  }
  if(purse.suite)for(const u of [-1,1]){
    const x=u*(w/2-.12);
    for(let j=0;j<3;j++)o(x,.13+j*.062,d/2-.11,.083,.042,j===1?red:honey);
  }
  const m=joinery(stage,g);
  if(i===slideDoor){
    m.leaves=[];
    for(const u of [-1,1]){
      const leaf=batch();
      leaf.box(0,1.25,0,.82,2.48,.061,blue);
      for(const side of [-1,1]){
        leaf.box(.376*side,1.25,0,.067,2.5,.088,wood);
        leaf.box(0,1.54,.04*side,.68,1.18,.04,ivory);
        for(let j=-1;j<=1;j++)leaf.box(.189*j,1.54,.076*side,.033,1.18,.03,honey);
        leaf.box(-u*.255,1,.106*side,.053,.26,.045,wood);
      }
      for(const y of [.19,.92,1.54,2.16,2.34])leaf.box(0,y,0,.77,.067,.169,honey);
      const panel=joinery(m,leaf);
      panel.position.set(u*.41,0,.166);m.leaves.push(panel);
    }
    m.open=0;
  }
  return m;
}

// One draw for all contact shadows, retaining each Gaussian's local coordinates.
function roomShadows(stage){
  const g=batch(),corners=[[-.9,-1.35],[.9,-1.35],[.9,1.35],[-.9,1.35]];
  for(let i=0;i<furnishings.length;i++){
    const n=i*4;
    for(const [x,z] of corners)g.point(0,0,0,[x,z,0]);
    g.quad(n,n+1,n+2,n+3);
  }
  const geo=g.geometry(false),attr=geo.attributes.position;
  const m=object(stage,geo,material('roomShade',{transparent:true,depthWrite:false,forceSinglePass:true}));
  m.frustumCulled=false;
  let count=0,dirty=false;
  return {
    add(i,p,y){
      const [,w,d]=furnishings[i],a=p.r*PI/2,c=cos(a),s=sin(a);
      let n=4*count++;
      for(const [u,v] of corners){
        const x=.03+u*w*1.28,z=.052+v*d*.92;
        const tx=Math.fround(p.x+c*x+s*z),tz=Math.fround(p.z+c*z-s*x),ty=Math.fround(y+.069);
        if(attr.getX(n)!==tx||attr.getY(n)!==ty||attr.getZ(n)!==tz){
          attr.setXYZ(n,tx,ty,tz);dirty=true;
        }
        n++;
      }
    },
    finish(){
      if(dirty)attr.needsUpdate=true;
      m.visible=count>0;geo.setDrawRange(0,count*6);count=0;dirty=false;
    }
  };
}

// Draw catalogue thumbnails from the same coloured triangles as the preview.
// No extra renderer, textures or network requests. Cache only the active suite.
function swatch(m){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.width=144;canvas.height=100;
  const {attributes:{position,paint},index}=m.geometry;
  const points=[],faces=[];
  let l=Infinity,r=-l,t=l,b=r;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    const u=x*.87-z*.5,v=(x*.5+z*.87)*.45-y*.89;
    points.push([u,v,x*.5+z*.87+y*.5]);
    l=min(l,u);r=max(r,u);t=min(t,v);b=max(b,v);
  }
  const k=min(132/(r-l),90/(b-t));
  ctx.translate(72,50);ctx.scale(k,k);ctx.translate(-(l+r)/2,-(b+t)/2);
  for(let i=0;i<index.count;i+=3){
    const j=index.getX(i),a=points[j],b=points[index.getX(i+1)],c=points[index.getX(i+2)];
    faces.push([a[2]+b[2]+c[2],j,a,b,c]);
  }
  ctx.lineWidth=.58/k;
  for(const [,j,a,b,c] of faces.sort((a,b)=>a[0]-b[0])){
    ctx.fillStyle=ctx.strokeStyle='rgb('+[0,1,2].map(i=>Math.round(255*paint.array[4*j+i])).join(',')+')';
    ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);
    ctx.closePath();ctx.fill();ctx.stroke();
  }
  return canvas;
}
let loft;
function makeLoft(){
  const stage=new THREE.Scene(),lens=new THREE.PerspectiveCamera(29,1,.1,160);
  stage.position.y=64;
  // Meadow and paved apron below the cutaway, batched once per loft.
  const g=batch();
  g.box(0,-.72,0,34,.5,34,0x7d984e);
  g.box(0,-.41,0,27,.12,21,0x986139);
  for(let i=-25;i<=25;i++)g.box(.52*i,-.34,0,.503,.044,21,i%3?0xb97841:0xc78e54);
  for(let j=0;j<104;j++){
    const x=sin(j*7)*15,z=cos(17*j)*15;
    if(abs(x)<14.6&&abs(z)<11.6)continue;
    const h=min(.78+.22*sin(j),max(abs(x)-13.7,abs(z)-10.7));
    g.orb(x,h-.54,z,h,h*1.2,h,j%2?0x688939:0x9bb34f,11,7);
    if(h<1.4)for(let i=-1;i<=1;i++)g.orb(x+.22*i,.29,z+.16*sin(i),.097,.12,.1,j%3?0xffb759:0xffece1,11,5);
  }
  g.mesh(stage);
  const sky=object(stage,new THREE.SphereGeometry(1,24,14),material('sky',{depthWrite:false}));
  sky.frustumCulled=false;sky.renderOrder=5;
  // Sample the actual island once. Only the two window-facing strips are needed.
  const coast=[],h0=bed(plot.x,plot.z);
  for(const side of [-1,1]){
    const view=batch();
    for(let j=12;j<136;j+=4)for(let i=-108;i<108;i+=4){
      const v=(x,z)=>[x,mix(-.65,max(0,bed(plot.x+x,plot.z+side*z))-h0,sstepGL(12,58,z)),side*z];
      const a=v(i,j),h=a[1]+h0;
      view.face(a,v(i+4,j),v(i+4,j+4),v(i,j+4),h>16?0x88a2ae:h>1?0x709d50:h>0?0xffd788:0x279cab);
      if(j>23&&abs(i)<j+14&&h>1&&h<15&&cos(i*9+j*17)>.55){
        view.box(i,a[1],side*j,.24,2.3,.24,0x643522);
        for(let b=0;b<3;b++)view.lathe(i,a[1]+.61+b*.89,side*j,[[0,1.29-.21*b],[1.72+.36*sin(i),0]],7,[0x184737,0x35724a,0x619557][b]);
      }
    }
    coast.push(view.mesh(stage));
  }
  const fire=batch();
  for(let j=-2;j<=2;j++){
    const x=.18*j,h=.89-.15*abs(j)+.13*sin(j*2);
    fire.lathe(x,0,0,[[0,.15],[h*.33,.18],[h,.008]],7,0xff5a14,18);
    fire.lathe(x,0,.103,[[0,.126],[.14,.125],[h*.64,0]],7,0xffcf54,18);
  }
  const flame=joinery(stage,fire);
  const flight=batch();
  for(let j=0;j<14;j++){
    const z=2.33-.31*j,y=.19+j*.212;
    flight.box(6.6,y/2,z,1.86,y,.312,0x723c27);
    flight.box(6.6,y,z,1.94,.075,.32,0xe6a24f);
    for(const u of [5.69,7.51]){
      if(j%3===0)flight.box(u,y+.43,z,.108,.91,.108,0x26565a);
      flight.rod([u,y+.84,z],[u,y+1.052,z-.31],.068,0x924229);
      if(j%3===0)flight.orb(u,y+.92,z,.094,.12,.094,0xffca63,18,7);
    }
  }
  const stairMesh=flight.mesh(stage);
  const mat=object(stage,new THREE.PlaneGeometry(1.8,2.7),material('animalShade',{transparent:true,depthWrite:false,forceSinglePass:true}));
  mat.position.set(2.54,.11,1.81);
  const borders=[0x82fbd5,0xff6946].map(c=>{
    const g=batch();
    for(const j of [-1,1]){
      g.box(.5*j,.083,0,.035,.025,1,c,0,18);
      g.box(0,.083,.5*j,1,.025,.053,c,0,18);
    }
    return g.mesh(stage);
  });
  return {stage,lens,mat,flame,coast,stairMesh,shades:roomShadows(stage),borders,shells:[],pieces:[],guests:[],time:0};
}
const homeWishes=[
  ['茶几旁边放一盆铃兰吧。','小杏嗅了嗅铃兰，在茶几旁打了个盹。',0,2],
  ['我想在榻上看书，书柜要挨着榻。','栗团把一本旅行记摊在了软榻上。',1,4],
  ['给窗边挂盏灯，让我能望见湖面。','蓝哨学着灯下的风铃，唱了三声。',3]
];
function openLoft(){
  if(!purse.cabin||distanceTo(plot)>=10||s.air||s.swimming)return;
  const house=loft??=makeLoft();
  const {stage,lens,borders,pieces,shells,guests}=house;
  let page=0,selected=-1,trial,held,guest=-1,plan=false,turn=.77,category=0,panX=0,panZ=0,pet,undo;
  let scroll=0,carried=-1,decor=0,wallMode=0;
  const linked=i=>lowShelf(i)&&i>=deskTop?furnishings.findIndex((_,j)=>shelfItem(j)&&here(j)>1&&support(j,poseOf(here(j)))===i):-1;
  const paired=()=>selected>=deskTop&&carried>=0;
  const carriedPose=()=>({...trial,r:(poseOf(here(carried)).r+trial.r-poseOf(here(selected)).r+4)%4});
  let wing=0,choices=readTrim(purse.facade);
  const slot=i=>roomKey(i,wing);
  const here=i=>located(purse[slot(i)],wing);
  function support(i,p){
    if(shelfItem(i))for(const j of ledges)if(here(j)>1){
      const q=poseOf(here(j));
      if(p.x===q.x&&p.z===q.z)return j;
    }
    return -1;
  }
  const loaded=i=>lowShelf(i)&&i<deskTop&&furnishings.some((_,j)=>shelfItem(j)&&here(j)>1&&support(j,poseOf(here(j)))===i);
  const blocked=(i,p)=>bump(i,p,furnishings.length,wing,i===selected?carried:-1);
  let day=townDay(),caller=locals[(day-1)%2];
  const knocking=()=>purse.callDay!==day&&madeCount()>=2;
  const panel=document.createElement('section');
  panel.id='loft';
  panel.innerHTML='<header><button>‹ 出屋</button><button>主屋</button><button>全屋</button><button>布置</button></header><footer><nav></nav><div></div><p></p></footer>';
  document.body.append(panel);el('hud').hidden=true;
  const [top,desk]=panel.children,[tabs,list,tip]=desk.children;
  const pad=el('pad'),padPlace=pad.nextSibling;
  panel.append(pad);
  function releasePad(){
    padID=null;touch.x=touch.y=0;keys.clear();el('knob').style.transform='';
  }
  let fixtures,climbing,activity,nearby=-1;
  const landing={x:6.6,z:3.2};
  top.children[1].onclick=()=>{
    if(climbing||wing===1)return;
    if(page!==5)stroll();
    walkTo(landing,-1);
  };
  function changeFloor(n,walking){
    wing=n;guest=-1;pet=walker=undo=climbing=activity=null;nearby=-1;
    selected=-1;page=panX=panZ=0;meal=null;rest=focus=-1;steps=[];
    if(walking){
      stroll();Object.assign(walker,landing);walker.face=-1.57;turn=1.08;redraw();
      ringBell(2);
    }else redraw();
  }
  const shelf=document.createElement('nav');
  tabs.after(shelf);
  const piece=i=>pieces[i+furnishings.length*purse.suite]??=buildFurnishing(stage,fixture(i));
  const view=top.children[2];
  view.onclick=()=>{
    if(plan&&selected>=0){panX=trial.x;panZ=trial.z}
    plan=!plan;redraw();
  };
  const stops=[[8,'卧床'],[hearth,'壁炉'],[19,'灶台'],[20,'衣柜'],[23,'沐浴'],[16,'读书']].map(([kind,label])=>{
    const b=packButton(panel,label,()=>{
      if(!b.place)return;
      plan=false;walkTo(b.place,b.place.j);
    });
    b.className='place';b.hidden=true;
    return {kind,b};
  });
  const prev=renderer.getClearColor(new THREE.Color()),alpha=renderer.getClearAlpha();
  renderer.setClearColor(new THREE.Color(.54,.81,.92),1);
  renderer.resetHistory?.();
  function leave(){if(trip?.room===room){stopTrip();hud()}}
  top.firstChild.onclick=leave;
  top.lastChild.onclick=()=>{
    if(climbing)return;
    if(page===5){
      panX=walker.x;panZ=walker.z;page=0;meal=null;rest=focus=-1;steps=[];redraw();
    }else stroll();
  };
  const seen=i=>i?!!(purse.metPets&i):purse.bond>=3;
  function satisfied(i){
    const [,,a,b]=homeWishes[i];
    const v=here(a),u=here(b);
    if(!(v>1))return false;
    const p=poseOf(v);
    if(i===2)return p.z< -1.35;
    if(!(u>1))return false;
    const q=poseOf(u);
    return hypot(p.x-q.x,p.z-q.z)<(i?2.42:1.99);
  }
  function invite(i){
    if(!seen(i))return;
    guest=i;pet=null;
    if(satisfied(i)&&!(purse.welcomes>>i&1)){
      exchange({},{welcomes:purse.welcomes|1<<i});ringBell(3);
    }
    redraw();
  }
  function pick(i){
    const [name,w,d,cost,hint,known,x,z]=furnishings[i];
    const v=here(i);
    if(!v&&purse[slot(i)]){tip.textContent="先去"+(wing?"主屋":"花房")+"收起"+name;return}
    if(!v&&!known()){tip.textContent=name+' · '+hint;return}
    if(loaded(i)){tip.textContent='先把柜上的小物搬下来';return}
    selected=i;carried=linked(i);page=0;
    trial=v>1?poseOf(v):{x,z,r:0};
    if(v<2&&!plan)trial={x:Math.round(panX*10)/10,z:Math.round(panZ*10)/10,r:0};
    if(v<2&&blocked(i,trial)){
      let best=Infinity,origin=trial;
      for(let j=-3.5;j<=3.5;j+=.5)for(let l=-5;l<=5;l+=.5){
        const q={x:l,z:j,r:0},d=hypot(l-origin.x,j-origin.z);
        if(d<best&&!blocked(i,q)){trial=q;best=d}
      }
    }
    panX=trial.x;panZ=trial.z;
    redraw();
  }
  function commit(store){
    const i=selected;
    if(i<0||trip?.room!==room)return;
    const key=slot(i),v=purse[key],[,,,cost,,known]=furnishings[i];
    if(loaded(i))return;
    if(store?v<2:blocked(i,trial)||!v&&!known())return;
    const delta={};
    if(!v)for(const k in cost)delta[k]=-cost[k];
    const after={[key]:store?1:packPose(trial,wing)},before={[key]:v||1};
    if(paired()){
      const id=slot(carried);
      after[id]=store?1:packPose(carriedPose(),wing);before[id]=purse[id];
    }
    if(!exchange(delta,after))return tip.textContent='还缺材料 · '+needs(cost);
    undo=before;pet=null;
    if(i===9)ringBell(3);else sound.cue('stone');
    selected=-1;held=null;redraw();
  }
  function needs(cost){
    return Object.entries(cost).map(([k,n])=>(prime(k)&&purse[k]-prime(k)<n?'用★':'')+(items[k]?.name||'风币')+' '+purse[k]+'/'+n).join('　');
  }
  function check(){
    const fail=blocked(selected,trial);
    const name=furnishings[selected][0],cost=furnishings[selected][3];
    tip.textContent=fail?fail+' · 拖到空处':!here(selected)&&Object.keys(cost).length?'点地板定位 · '+needs(cost):name+' · 拖动或点地板，确认后保存';
    if(!fail&&paired())tip.textContent='连同'+furnishings[carried][0]+'一起搬动或收起';
    if(!fail&&divider(selected))tip.textContent=fixture(selected)===slideDoor?'靠近自动开门 · 两侧可接隔断':'靠近门框或墙端自动对齐';
    if(!fail&&shelfItem(selected))tip.textContent=support(selected,trial)>=0?'摆上'+furnishings[support(selected,trial)][0]:'拖到桌面或矮柜上';
    list.lastChild.disabled=!!fail;
    if(!fail&&!here(selected)&&Object.keys(cost).length)tip.textContent=needs(cost)+' · '+(divider(selected)?'靠近端点自动拼接':shelfItem(selected)?'可放在桌上':'确认才用料');
    if(!fail&&plan)tip.textContent=tip.textContent.replace('拖动或点地板，确认后保存','箭头微调 10 厘米');
  }
  function redraw(){
    if(list.className==="plans")scroll=list.scrollLeft;
    desk.querySelector('.nudge')?.remove();
    tabs.replaceChildren();list.replaceChildren();tip.textContent='';
    top.children[1].textContent=wing===1?'花房':(wing||1)+' 楼 ↕';
    top.children[1].disabled=wing===1;
    if(page!==5){releasePad();activity=null;nearby=-1}
    view.hidden=page===4;
    view.textContent=plan?'近看':'全屋';
    top.lastChild.textContent=page===5?'布置':'漫步';
    panel.className=page===5?'living':'';
    shelf.replaceChildren();shelf.hidden=!!page||selected>=0;
    const editing=selected>=0;
    list.className=editing?'turns':page?'visits':'plans';
    const button=(name,fn,on=false)=>packButton(list,name,e=>{
      if(e.currentTarget.isConnected&&trip?.room===room)fn();
    },on);
      const placed=i=>here(i)>1;
      function task(label,key,cost,msg){
        if(purse[key]===day)return;
        button(label,()=>{
          if(purse[key]===day)return;
          if(!exchange(cost,{[key]:day}))return tip.textContent='检查材料和背包空位';
          ringBell(2);redraw();tip.textContent=msg;
        }).className='chore';
      }
    function chores(){
      if(placed(5)&&(page!==5||focus===5)){
        const n=placed(4)?2:1;
        task((prime('wheat')&&prime('wheat')===purse.wheat?'★':'')+'1 麦烤面包 ×'+n,'bakeDay',{wheat:-1,loaf:n},'面包出炉 ×'+n+(n===2?' · 书柜食谱加成':' · 配书柜能多烤一份'));
      }
      if(placed(6)&&(page!==5||focus===6))task('鱼缸取饵 ×2','tankDay',{bait:2},'麦香饵已放入背包');
      if(wing===1&&placed(2)&&(page!==5||focus===2))task((prime('berry')&&prime('berry')===purse.berry?'★':'')+'育种 · 1 果换 3 种','potDay',{berry:-1,seed:3},'新苗可在田畦播种');
    }
    if(page===5){
      lifeMenu(button);
      if(!steps.length&&[2,5,6].includes(focus)){
        chores();
        if(list.children.length===1&&!(focus===2&&wing!==1))tip.textContent='今天已经用过，明天再来。';
      }
      return;
    }
    if(editing){
      const owned=here(selected);
      tabs.textContent=furnishings[selected][0]+'　·　'+(owned?'调整位置':'按图制作');
      button('取消',()=>{selected=-1;redraw()});
      if(plan){
        const row=document.createElement('div');
        for(const [label,u,v] of [['←',-1,0],['↑',0,-1],['↓',0,1],['→',1,0]])
          packButton(row,label,()=>{trial.x=Math.round(trial.x*10+u)/10;trial.z=Math.round(trial.z*10+v)/10;check()});
        list.before(row);row.className='nudge';
      }
      if(owned>1)button(paired()?'一起收起':'收起',()=>commit(true));
      button('旋转',()=>{trial.r=(trial.r+1)%4;check()});
      button(owned?'放好':'制作并摆放',()=>commit(false),true);
      check();return;
    }
    ['家具','墙地','做客','换装',knocking()?'家事 •':'家事','外观'].forEach((n,j)=>{
      const id=[0,6,1,2,3,4][j];
      packButton(tabs,n,()=>{
        page=id;choices=readTrim(purse.facade);
        if(id===6){decor=purse['decor'+wing];wallMode=1;plan=false}
        if(guest===3&&id===1)guest=-1;
        redraw();
      },page===id);
    });
    if(!page){
      rooms.forEach(([label],i)=>packButton(shelf,label,()=>{category=i;list.scrollLeft=0;redraw()},i===category));
      for(const kind of rooms[category].slice(1)){
        const group=copies[kind];
        const i=group?.find(j=>here(j)===1)??group?.find(j=>!purse[slot(j)])??group?.find(j=>here(j)>1)??kind;
        const [name,,,cost,,known]=furnishings[i],v=here(i);
        const b=button(name,()=>pick(i));
        const sub=document.createElement('small');
        sub.textContent=v>1?'已摆':v?'收纳':purse[slot(i)]?(wing?'主屋':'花房'):known()?Object.entries(cost).map(([k,n])=>(items[k]?.name||'风币')+n).join(' '):'图纸';
        const m=piece(i);
        if(group){
          const count=group.filter(j=>here(j)>1).length;
          const price=Object.keys(cost).map(k=>cost[k]+items[k].name).join(' ')||'免费';
          sub.textContent=count===group.length?'已摆满':count+'/'+group.length+' · '+(v?'已制':price);
        }
        b.planId=i;
        b.prepend(m.icon??=swatch(m));
        b.append(sub);b.className=v>1?'made':!v&&!known()?'sealed':'';
      }
      list.scrollLeft=scroll;
      if(undo)packButton(tip,'撤回上次摆放',()=>{if(exchange({},undo)){undo=null;pet=null;redraw()}});
      else tip.textContent='左右选物 · 向上拖入房间 · 点旧物搬动';
    }else if(page===6){
      list.className='visits finish';
      for(const [i,row] of surfaceNames.entries()){
        const k=4**i;
        const b=button(i?'墙纸':'地板',()=>{wallMode=i;plan=false;redraw()},i===wallMode);
        b.className='finishTab';
        if(i!==wallMode)continue;
        row.forEach((text,j)=>{
          const old=floor(decor/k)%4;
          const tile=button(text,()=>{decor+=k*(j-old);redraw()},old===j);
          tile.style.setProperty('--sample','#'+[['ba7347','f0dcb9','76483a','698583'],['f1cf92','87b097','e5a186','315a76']][i][j]);
          tile.className='tile';
        });
      }
      button('取消',()=>{page=0;redraw()}).className='apply';
      button('铺好本层',()=>{
        const id='decor'+wing;
        if(exchange({},{[id]:decor})){sound.cue('wood');page=0;redraw()}
      },true).className='apply';
      tip.textContent='先看效果 · 确认后只改当前房间';
    }else if(page===1){
      petNames.forEach((name,i)=>button((purse.welcomes>>i&1?'✧ ':'')+name,()=>{
        if(seen(i))invite(i);
        else tip.textContent=i?'先在森林伙伴里结识'+name:'先和小杏成为三心伙伴';
      },i===guest));
      tip.textContent=guest<0?'点名字邀请 · 实现心愿后再邀请，收下新配色。':
        homeWishes[guest][Number(satisfied(guest))]+(purse.welcomes>>guest&1?'　已留印':'');
      if(guest>=0){
        const j=nestFor(guest);
        tip.textContent+=(j>=0?' · 留位在'+furnishings[j][0]:' · 漫步时靠近座椅、花草或灯可留位');
      }
      if(guest>=0&&satisfied(guest)){
        const [food,gift]=[['jam','truffle'],['pie','amber'],['grill','pearl']][guest];
        if(here(0)<2)tip.textContent+='　摆好茶几就能待客。';
        else if(purse.teaDay===townDay())tip.textContent+='　今天已招待过。';
        else{
          const ordinary=purse[food]-prime(food);
          const b=button('请吃普通'+items[food].name+' ×1（有 '+ordinary+'） · 回礼 '+items[gift].name,()=>{
            if(purse.teaDay===townDay()||purse[food]<=prime(food))return;
            if(!exchange({[food]:-1,[gift]:1},{teaDay:townDay()}))return;
            ringBell(3);redraw();
            tip.textContent=petNames[guest]+'留下了'+items[gift].name+'，明天再聚吧。';
          });
          b.disabled=ordinary<=0;b.className='treat';
        }
      }
    }else if(page===3){
      button('屋内漫步',stroll,true).className='chore';
      button(purse.annex?(wing===1?'回主屋':'去花房'):'扩建花房 · 3 木 2 砂',()=>{
        if(!purse.annex&&!exchange({wood:-3,sand:-2},{annex:1}))return tip.textContent='还缺材料 · '+needs({wood:3,sand:2});
        changeFloor(wing===1?0:1,false);
      }).className='chore';
      tip.textContent='烤炉烘焙 · 鱼缸取饵 · 花房盆栽育苗';
      if(knocking()){
        if(guest!==3)button(caller.title+'来敲门',()=>{guest=3;redraw()},true).className='chore';
        else{
          const grow=caller.bit===1,ideal=grow?placed(2):placed(6);
          const amount=ideal?3:1;
          const gift=items[caller.gift].name+' ×'+amount;
          tip.textContent=caller.title+'说，'+(grow?ideal?'铃兰开了！带些种子再种一畦吧。':'我下次还想看铃兰。':ideal?'鱼缸养得真好，试试我的饵。':'下回摆个鱼缸吧。');
          task('收下'+gift,'callDay',{[caller.gift]:amount},caller.title+'留下了'+gift);
        }
      }
      chores();
    }else if(page===4){
      trimNames.forEach((name,i)=>button(name+' · '+finishes[i][choices[i]],()=>{
        choices[i]=(choices[i]+1)%3;redraw();
      },choices[i]>0).className='chore');
      button('撤销',()=>{choices=readTrim(purse.facade);redraw()});
      button('应用外观',()=>{
        exchange({},{facade:choices.reduce((a,n,i)=>a+n*3**i,0)});
        tip.textContent='已应用 · 门灯随黄昏亮起';ringBell(1);
      },true);
      tip.textContent=seasonName()+' · 点部位轮换 · 拖动转向 · 切页放弃未应用的更改';
    }else{
      fabrics.forEach(([name],i)=>button(name,()=>{
        if(i&&!(purse.welcomes>>(i-1)&1)){tip.textContent='完成'+petNames[i-1]+'的心愿后解锁';return}
        exchange({},{lining:i});redraw();
      },purse.lining===i));
      button('家具 · '+suites[purse.suite]+'　›',()=>{
        exchange({},{suite:(purse.suite+1)%3});redraw();
      }).className='treat';
      tip.textContent='墙裙、窗帘和编织毯　·　来客印 '+marks(purse.welcomes)+' / 3';
    }
  }
  function ground(e){
    const a=lens.position,v=new V(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2,.5).unproject(lens).sub(a);
    if(v.y>=0)return null;
    return v.multiplyScalar((64-a.y)/v.y).add(a);
  }
  // Intersect the full item rather than requiring taps at its feet.
  function hit(p){
    let index=-1,best=Infinity;
    const a=lens.position;
    for(const box of objects()){
      let {x,z,w,d,j}=box;
      if(fixture(j)===slideDoor){
        const pos=poseOf(here(j));x=pos.x;z=pos.z;
        if(pos.r%2)d=1.78;else w=1.78;
      }
      if(j===-2)continue;
      const m=piece(j);
      if(!m.visible)continue;
      const g=m.geometry;
      if(!g.boundingBox)g.computeBoundingBox();
      const u=p.x-a.x||1e-6,v=p.z-a.z||1e-6;
      const l=(x-a.x)/u,h=(z-a.z)/v,r=(w+.04)/abs(u),s=(d+.04)/abs(v);
      const t=max(l-r,h-s,1-(m.position.y+g.boundingBox.max.y)/(a.y-64));
      if(t>=0&&t<best&&t<=min(l+r,h+s,1)){index=j;best=t}
    }
    return index;
  }
  function drag(p){
    if(!p)return;
    const [w,d]=furnitureSize(selected,trial);
    trial.x=Math.round(clamp(p.x+held.x,-hallX+w/2,hallX-w/2)*10)/10;
    trial.z=Math.round(clamp(p.z+held.z,-hallZ+d/2,hallZ-d/2)*10)/10;
    if(divider(selected)){
      let best=.43,match;
      for(let j=panelWall;j<deskTop;j++)if(j!==selected&&here(j)>1){
        const q=poseOf(here(j)),[a,b]=furnitureSize(j,q);
        for(const sign of [-1,1]){
          for(const [x,z] of [[q.x+sign*(a+w)/2,q.z],[q.x,q.z+sign*(b+d)/2]]){
            const gap=hypot(x-trial.x,z-trial.z);
            const snapped={x:Math.round(x*10)/10,z:Math.round(z*10)/10,r:trial.r};
            if(gap<best&&!blocked(selected,snapped)){best=gap;match=snapped}
          }
        }
      }
      if(match)trial=match;
    }
    if(shelfItem(selected))for(const j of ledges)if(here(j)>1){
      const q=poseOf(here(j));
      if(hypot(q.x-trial.x,q.z-trial.z)<.58||hit(p)===j){
        trial.x=q.x;trial.z=q.z;break;
      }
    }
    check();
  }
  panel.onpointerdown=e=>{
    if(climbing||held)return;
    const item=e.target.closest('.plans button');
    if(item&&item.planId!==undefined){
      // Let the browser own horizontal swipes. Capture only a deliberate lift.
      held={id:e.pointerId,start:e.clientX,y:e.clientY,card:item.planId};
      return;
    }
    if(e.target!==panel)return;
    panel.setPointerCapture(e.pointerId);
    const p=ground(e);
    held={id:e.pointerId,start:e.clientX,y:e.clientY,angle:turn,u:panX,v:panZ,p};
    if(page===4||page===5||page===6||!p)return;
    if(selected<0){
      const i=hit(p);
      if(i<0)return;
      const x=panX,z=panZ;
      pick(i);panX=x;panZ=z;if(selected<0){held=null;return}
      held.x=trial.x-p.x;held.z=trial.z-p.z;
    }else{
      held.x=held.z=0;drag(p);
    }
  };
  panel.onpointermove=e=>{
    if(held?.id!==e.pointerId)return;
    const dx=e.clientX-held.start,dz=e.clientY-held.y;
    if(held.card!==undefined){
      if(abs(dx)>12&&abs(dx)>abs(dz)){held=null;return}
      if(dz> -12)return;
      const id=held.card;
      panel.setPointerCapture(e.pointerId);
      held={id:e.pointerId,start:e.clientX,y:e.clientY,x:0,z:0,lift:true,moved:true};
      const old=plan;plan=true;pick(id);
      if(selected<0){plan=old;held=null;return}
      room(0);
    }
    if(held.lift){
      drag(ground({clientX:e.clientX,clientY:e.clientY-30}));
      return;
    }
    if(!held.moved&&hypot(dx,dz)<6)return;
    held.moved=true;
    if(page===4||page===5){if(!plan||page===4)turn=held.angle-dx*.008;return}
    if(page===6)return;
    if(!held.p)return;
    const p=ground(e);
    if(selected>=0)drag(p);
    else if(!plan&&p){
      const scale=8.33/innerHeight;
      panX=clamp(held.u-scale*(dx*cos(turn)+dz*sin(turn)/sin(.92)),-hallX,hallX);
      panZ=clamp(held.v-scale*(dx*-sin(turn)+dz*cos(turn)/sin(.92)),-hallZ,hallZ);
    }
  };
  panel.onpointerup=panel.onlostpointercapture=panel.onpointercancel=e=>{
    if(held?.id!==e.pointerId||e.type==='lostpointercapture'&&e.target!==panel&&held.lift)return;
    if(held.lift){
      if(e.type!=='pointerup'||e.clientY>desk.getBoundingClientRect().top){
        held=null;selected=-1;redraw();return;
      }
      drag(ground({clientX:e.clientX,clientY:e.clientY-30}));
    }
    if(selected>=0&&held.moved){panX=trial.x;panZ=trial.z}
    if(e.type==='pointerup'&&page===5&&!held.moved&&held.p)walkTo(held.p,hit(held.p));
    held=null;
  };
  // Search a 20 cm lattice only on a new destination, never in the render loop.
  let walker,steps=[],rest=-1,focus=-1,meal,petTime=0;
  function stroll(){
    fixtures=objects();nearby=-1;activity=null;
    plan=false;selected=-1;held=null;petTime=guest>=0?Infinity:0;page=5;if(guest===3)guest=-1;steps=[];rest=focus=-1;meal=null;
    if(guest<0)guest=petNames.findIndex((_,i)=>seen(i)&&nestFor(i)>=0);
    if(!walker||!free(fixtures,walker.x,walker.z))walker={x:2.4,z:1.8,face:-.77,time:0,phase:0,bank:0,land:0,ring:0,motion:0};
    redraw();
  }
  const objects=()=>furnishings.flatMap((_,j)=>{
    const n=here(j);if(n<2)return [];
    const p=poseOf(n),[w,d]=furnitureSize(j,p);
    if(fixture(j)===slideDoor){
      // Two solid pockets leave the same walkable opening at any rotation.
      return [-1,1].map(u=>p.r%2?{...p,z:p.z+u*1.31,w:w/2,d:.47,j}:{...p,x:p.x+u*1.31,w:.47,d:d/2,j});
    }
    return [{...p,w:w/2,d:d/2,j}];
  }).concat(wing===1?[]:[stairs]);
  const free=(a,x,z,r=.23)=>abs(x)<=hallX-r&&abs(z)<=hallZ-r&&a.every(b=>abs(x-b.x)>=b.w+r||abs(z-b.z)>=b.d+r);
  function route(start,p,i,r){
    const a=objects(),b=a.find(o=>o.j===i);
    if(start!==walker&&walker&&guest!==2)a.push({x:walker.x,z:walker.z,w:.26,d:.26});
    const grid=new Uint8Array(128*96),origin=48*128+64;
    const sx=floor((hallX-r)*5),sz=floor((hallZ-r)*5);
    for(const o of a){
      const lo=floor((o.x-o.w-r)*5)+1,hi=Math.ceil((o.x+o.w+r)*5);
      for(let z=floor((o.z-o.d-r)*5)+1;z<(o.z+o.d+r)*5;z++){
        const offset=origin+z*128;grid.fill(1,offset+lo,offset+hi);
      }
    }
    const queue=[{x:start.x,z:start.z}];
    let best,score=Infinity;
    for(const from of queue){
      const x=from.x,z=from.z;
      const cost=b?hypot(max(0,abs(x-b.x)-b.w),max(0,abs(z-b.z)-b.d)):hypot(x-p.x,z-p.z);
      if(cost<score){score=cost;best=from}
      if(cost<(b?r+.18:.15))break;
      for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){
        const l=Math.round(5*x)+u,h=Math.round(5*z)+v,k=origin+l+128*h;
        if(abs(l)>sx||abs(h)>sz||grid[k]||u*v&&(grid[k-u]===1||grid[k-128*v]===1))continue;
        grid[k]=2;queue.push({x:l/5,z:h/5,from});
      }
    }
    if(score>(b?r+.31:.24))return null;
    const path=[];
    while(best.from){path.push(best);best=best.from}
    return path;
  }
  function walkTo(p,i){
    if(meal)return tip.textContent="聚餐中，先送客再走动";
    if(wing!==1&&abs(p.x-stairs.x)<1.06&&abs(p.z-stairs.z)<2.2){p=landing;i=-1}
    if(fixture(i)===slideDoor){
      const q=poseOf(here(i)),along=q.r%2?'x':'z';
      q[along]+=walker[along]<q[along]?1.25:-1.25;
      p=q;i=-1;
    }
    const r=p.r*PI/2;
    const path=i===hearth&&route(walker,{x:p.x-.56*cos(r)+1.18*sin(r),z:p.z+.56*sin(r)+1.18*cos(r)},-1,.23)||route(walker,p,i,.23);
    if(!path)return tip.textContent='走不到那里，试试挪开家具';
    steps=path;rest=nearby=-1;meal=activity=null;focus=i;
    redraw();
  }
  function feast(){
    if(meal||purse.feastDay===day)return;
    if(['loaf','jam'].some(k=>purse[k]<=prime(k)))return tip.textContent='需要普通面包和果酱各一份，精选会留下';
    const a=objects(),t=a.find(b=>b.j===0);
    const places=[];
    for(let j=0;j<16;j++){
      const u=j*PI/8,x=t.x+(t.w+.49)*sin(u),z=t.z+(t.d+.49)*cos(u);
      if(free(a,x,z)&&hypot(x-walker.x,z-walker.z)>.85&&places.every(p=>hypot(x-p.x,z-p.z)>1.16))
        places.push({x,z,face:Math.atan2(t.x-x,z-t.z)});
    }
    if(places.length<2)return tip.textContent='茶几旁还要留两位客人的位置';
    if(!exchange({loaf:-1,jam:-1},{feastDay:day,trust1:min(9,purse.trust1+1),trust2:min(9,purse.trust2+1)}))return;
    meal=places;meal.line=0;ringBell(2);redraw();
  }
  const nestFor=i=>{
    const code=purse['nest'+i],j=code%100-1;
    return floor(code/100)===wing&&j>=0&&j<furnishings.length&&here(j)>1?j:-1;
  };
  const bookPages=[
    '春 · 把两颗红果熬到挂勺。那是奶奶带上渡船的第一瓶春天。',
    '夏 · 清梨说，鱼汤冒第一个泡时就搅一圈，别让鲜味跑了。',
    '秋 · 衣柜里的干麦穗，留给冬夜第一炉面包。',
    '冬 · 松露埋在麦皮下，慢慢焖。读完四页，灶上可做松露派。'
  ];
  function begin(kind,data={}){
    activity={kind,t:0,...data};
    if(kind==='book'||kind==='bath'||kind==='sleep'){rest=focus;turn=poseOf(here(focus)).r*PI/2+.57}
    if(kind==='cook'||kind==='cabinet')turn=-walker.face+.65;
    if(kind==='warm')turn=poseOf(here(focus)).r*PI/2+.22;
    plan=false;redraw();
  }
  function tasks(button){
    const a=activity;
    if(a.kind==='view'){
      button('回身',()=>{activity=null;redraw()});return;
    }
    if(a.kind==='sleep'||a.kind==='warm'){
      tip.textContent=a.kind==='sleep'?'天色在变 · 走动取消':townDate()+' · 炉边回暖';
      button('起身',()=>{rest=-1;activity=null;redraw()});return;
    }
    if(a.kind==='cook'){
      const [k,,cost]=a.recipe;
      const ready=a.t>1;
      tip.textContent=items[k].name+' · '+(ready?a.stir?'香气飘出来了':'沿锅边轻轻转一圈':'等锅里冒泡…');
      button(a.stir?'盛出':'搅拌',()=>{
        if(!a.stir){a.stir=true;a.t=0;redraw();return}
        if(!exchange({...cost,[k]:1}))return tip.textContent='检查背包和食材';
        activity=null;ringBell(2);redraw();tip.textContent='做好了 · '+items[k].name;
      },true).disabled=!ready;
    }else if(a.kind==='book'){
      tip.textContent=bookPages[a.page];
      button('翻页',()=>{
        const pages=purse.pagesRead|1<<a.page;
        exchange({},{pagesRead:pages});
        a.t=0;a.page=(a.page+1)%4;redraw();sound.cue('grass');
        if(pages===15)tip.textContent='四季食记已读完 · 松露派火候已记下';
      });
    }else if(a.kind==='cabinet'){
      const available=Object.keys(items).filter(k=>purse[k]||purse['box_'+k]);
      const n=available.length,k=available[a.index],box='box_'+k;
      if(n){
        const move=(from,to)=>{
          const count=min(purse[from],to===box?999-purse[box]:packLimit()-packLoad());
          const stars=min(prime(from),count);
          if(!count||!exchange({[from]:-count,[to]:count},stars?{['q_'+from]:prime(from)-stars,['q_'+to]:prime(to)+stars}:{}))return tip.textContent='空间不足';
          a.t=0;redraw();sound.cue('stone');
        };
        for(const h of [-1,1])button(h<0?'上一件':'下一件',()=>{a.index=(a.index+n+h)%n;redraw()});
        if(purse[k])button('存整叠',()=>move(k,box),true);
        if(purse[box])button('取回',()=>move(box,k));
        tip.innerHTML=miniature(k)+items[k].name+' · 随身 '+goldStar(k)+purse[k]+' · 柜中 '+goldStar(box)+purse[box];
      }else tip.textContent='随身和柜里都空着';
    }else tip.textContent=a.t>5?'泡暖了 · 出门后 90 秒省力':'泡一会儿，慢慢恢复体力';
    button(({book:'合书',bath:'出浴',cook:'停火',cabinet:'关柜'})[a.kind],()=>{activity=null;rest=-1;redraw()});
  }
  function homeActions(button,i){
    const j=fixture(i);
    if(j===hearth){
      button(litFire()?'熄火':'生火',()=>{
        exchange({},{embers:purse.embers^1<<wing});sound.cue('wood');redraw();
      },true);
      if(litFire())button('烤火',()=>begin('warm'));
    }
    if(j===8){
      button('睡一会儿',()=>{rest=i;redraw()},true);
      for(const [label,night] of [['歇到黄昏',1],['睡到明早',0]])
        if(!night||watchIndex()!==3)button(label,()=>begin('sleep',{night}));
    }
    if(j===23)button('泡澡',()=>begin('bath'),true);
    if(j===20||j===21||j===sideboard)button('整理',()=>begin('cabinet',{index:0}),true);
    if(j===19){
      const fish=fishList.find(k=>purse[k]);
      const recipes=meals.filter(([k])=>k!=='pie'||purse.pagesRead===15);
      if(fish)recipes.unshift(['soup','鱼汤 · '+items[fish].name,{[fish]:-1}]);
      for(const recipe of recipes){
        const [k,name,cost]=recipe,available=Object.keys(cost).every(u=>purse[u]>=-cost[u]);
        if(available)button((Object.keys(cost).some(u=>prime(u))?'★ ':'')+name,()=>begin('cook',{recipe}),true);
      }
      tip.textContent='带一条鱼、两粒麦或两颗红果来煮 · 盛出才用料';
    }
    if([1,16,17,27].includes(j)){
      button('坐下',()=>{rest=i;redraw()},true);
      if(abs(poseOf(here(i)).z)>=6){
        button('窗边读书',()=>begin('book',{page:gardenSeason()}));
        button('看窗外',()=>begin('view',{angle:turn}));
      }
    }
    if(guest>=0&&guest<3&&[1,2,3,4,16,17,25,26,27,28].includes(j)){
      const key='nest'+guest,on=nestFor(guest)===i;
      button(on?'取消留位':'留给'+petNames[guest],()=>{
        exchange({},{[key]:on?0:wing*100+i+1});pet=null;redraw();ringBell(1);
      });
    }
  }
  function lifeMenu(button){
    if(activity)return tasks(button);
    if(climbing){tip.textContent=climbing.up?'上楼中':'下楼中';return}
    if(!steps.length&&rest<0&&!meal&&wing!==1&&hypot(walker.x-landing.x,walker.z-landing.z)<1.25){
      const climb=up=>{releasePad();climbing={up,t:0};turn=.52;redraw()};
      if(wing<4)button('上楼',()=>climb(true),true);
      if(wing>1)button('下楼',()=>climb(false));
      tip.textContent=['一楼 · 晴湾客厅','','二楼 · 暖灯食堂','三楼 · 藏书阁','四楼 · 星夜浴室'][wing];
      return;
    }
    if(!steps.length&&focus>=0&&rest<0&&!meal&&!activity)button('搬动',()=>{panX=walker.x;panZ=walker.z;pick(focus)});
    tip.textContent=steps.length?'正在走近…':'左手走 · 右手环顾 · 点楼层找楼梯';
    if(steps.length)return;
    const i=focus;
    if(i>=0&&rest<0&&!meal)homeActions(button,i);
    if(rest>=0||meal){
      if(meal)button('聊聊',()=>{
        tip.textContent=[
          '清梨：“'+['春天来了，窗前的铃兰也醒了。','夏雨落进田里，今晚就不用浇水啦。','这花篱金灿灿的，像刚收的麦子。','外面结霜了，来烤点热面包吧。'][gardenSeason()]+'”',
          '汐生：“等鱼道通风了，咱们去溪口卖鱼吧。”',
          '清梨：“金麦和红果各种一畦，一起开花更香。”',
          '汐生：“我记得这扇窗。起雾的晚上，隔着水也能看见灯。”'
        ][meal.line++%4];
      });
      button(meal?'送客':'起身',()=>{meal=null;rest=focus=-1;redraw()});
      tip.textContent=meal?'清梨和汐生来做客了 · 信任各加一，最高九心':fixture(i)===8?'小睡中 · 恢复体力':'坐下歇脚 · 恢复体力';
    }else if(fixture(i)===8)tip.textContent=townDate();
    else if(i===0){
      if(purse.feastDay===day)tip.textContent='今天已经聚过了';
      else{
        button('邀请聚餐',feast,true);
        tip.textContent='清梨和汐生 · 普通面包、果酱各一份';
      }
    }else if(i===9)button('弹奏',()=>ringBell(1+floor(house.time*2)%3));
    else if(fixture(i)===26||i===3)button(piece(i).dim?'点亮':'熄灯',()=>{
      const m=piece(i);
      if(!m.other){
        m.other=m.geometry.clone();
        const a=m.other.attributes.paint.array;
        for(let j=3;j<a.length;j+=4)if(a[j]===18){
          a[j]=11;for(let k=1;k<=3;k++)a[j-k]*=.4;
        }
      }
      m.dim=!m.dim;
      [m.geometry,m.other]=[m.other,m.geometry];redraw();
    });
    else if(fixture(i)===19)return;
    else if(fixture(i)===tallClock)tip.textContent=townDate();
    else if(fixture(i)===slideDoor)tip.textContent='靠近移门会自动打开';
    else if(i>=10)tip.textContent=furnishings[i][0];
    else if(i>=0)tip.textContent=furnishings[i][0]+' · '+(['','','花房里可以育种','窗边的灯会吸引蓝哨','和烤炉同屋能多烤一份','打开家事烘焙面包','打开家事取饵','从雾岛带回的星光'][i]);
  }
  function indoors(dt){
    const hero=house.hero??=makeTraveller(stage,()=>.09);
    const w=walker;
    w.time+=dt;
    if(climbing){
      const c=climbing;
      c.t=min(1,c.t+dt*.49);
      const f=c.up?c.t:1-c.t;
      w.z=3.2-5*f;w.x=6.6;w.face=c.up?0:PI;w.phase+=dt*12;
      w.y=max(0,3.49*f-.34);
      hero.mesh.visible=true;hero.pose({...w,motion:1},dt);hero.contact.visible=false;
      if(c.t>=1)changeFloor(c.up?(wing||1)+1:wing===2?0:wing-1,true);
      return;
    }
    const key=c=>+keys.has(c);
    const u=touch.x+key('KeyD')+key('ArrowRight')-key('KeyA')-key('ArrowLeft');
    const v=touch.y+key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown');
    const span=hypot(u,v),manual=span>.03,next=steps.at(-1);
    let moved=0;
    if(manual){
      const reset=steps.length||rest>=0||meal||activity;
      steps.length=0;rest=-1;meal=activity=null;
      const a=plan?0:turn,dx=(u*cos(a)-v*sin(a))/span,dz=(-u*sin(a)-v*cos(a))/span;
      const distance=min(dt,.12)*3.52*min(1,span),count=Math.ceil(distance/.11);
      const x=w.x,z=w.z;
      for(let j=0;j<count;j++){
        const tx=w.x+dx*distance/count,tz=w.z+dz*distance/count;
        if(free(fixtures,tx,w.z))w.x=tx;
        if(free(fixtures,w.x,tz))w.z=tz;
      }
      moved=hypot(w.x-x,w.z-z);
      w.face=steer(w.face,Math.atan2(dx,-dz),dt*12);
      let best=.94,index=-1;
      for(const o of fixtures){
        const d=hypot(max(0,abs(w.x-o.x)-o.w),max(0,abs(w.z-o.z)-o.d));
        if(d<best&&o.j>=0){best=d;index=o.j}
      }
      const atStairs=wing!==1&&hypot(w.x-landing.x,w.z-landing.z)<1.25;
      if(reset||focus!==index||nearby!==+atStairs){focus=index;nearby=+atStairs;redraw()}
    }else if(next){
      const dx=next.x-w.x,dz=next.z-w.z,d=hypot(dx,dz),k=min(d,dt*2.7);
      moved=k;
      if(d){w.x+=dx*k/d;w.z+=dz*k/d}
      w.face=steer(w.face,Math.atan2(dx,-dz),dt*12);
      if(k===d){steps.pop();if(!steps.length)redraw()}
    }
    w.phase+=moved*4.65;
    w.motion=mix(w.motion,min(1,moved/max(.001,dt*2)),min(1,dt*12));
    const target=focus<0?null:poseOf(here(focus));
    if(target&&!steps.length&&!manual)w.face=steer(w.face,Math.atan2(target.x-w.x,w.z-target.z),min(1,dt*9));
    const lying=rest>=0&&fixture(rest)===8,sitting=rest>=0&&!lying;
    const a=activity;
    if(a){
      const t=a.t;a.t+=dt;
      if(a.kind==='warm'){s.energy=min(1,s.energy+dt*.24);if(s.energy>.25)exhausted=false}
      if(a.kind==='sleep'&&a.t>=4){
        const tick=(day-a.night)*laneTime+1800*a.night;
        if(tick<=864000000&&exchange({},{townTick:tick})){
          day=townDay();caller=locals[(day-1)%2];dusk=!!a.night;
          label('dusk',dusk?'切换白昼':'切换黄昏');s.energy=1;ringBell(1);
        }
        activity=null;rest=-1;redraw();tip.textContent=townDate();
        return;
      }
      if(a.kind==='cook'&&t<=1&&a.t>1)redraw();
      if(a.kind==='bath'&&t<=5&&a.t>5){fed=max(fed,90);redraw()}
    }
    hero.mesh.visible=true;
    hero.pose({...w,y:.09,seated:sitting,sleeping:lying,homeAction:a?.kind,work:meal?.54:a?.kind==='warm'?.64:a?.kind==='cabinet'?.85:0},dt);
    hero.mesh.rotation.x=0;
    if(rest>=0){
      const r=target.r*PI/2;
      hero.contact.visible=false;
      hero.mesh.rotation.set(lying?PI/2:0,r+PI,0,'YXZ');
      const offset=lying?.89:fixture(rest)===1?.25:a?.kind==='bath'?-.06:.08;
      hero.mesh.position.set(target.x+sin(r)*offset,lying?1.074:a?.kind==="bath"?-.31+.018*sin(w.time*3):fixture(rest)===27?-.42:fixture(rest)===1?.01:-.065,target.z+cos(r)*offset);
      s.energy=min(1,s.energy+dt*(lying?.45:.16));
      if(s.energy>.25)exhausted=false;
      const text=(lying?'小睡中':'歇脚中')+' · 体力 '+Math.round(s.energy*100)+'%';
      if(!a&&tip.textContent!==text)tip.textContent=text;
    }
    if(lying)props({kind:'sleep',t:w.time},target);
    else if(a&&(sitting||a.kind==='cook'||a.kind==='cabinet'))props(a,target);
    if(meal){
      if(!house.food){
        const g=batch();
        g.orb(.31,.63,.24,.24,.024,.175,0xffebbf);
        for(let j=-1;j<=1;j++)g.orb(.3+.099*j,.69,.24,.074,.089,.12,0xe69843);
        g.lathe(-.56,.62,-.19,[[0,.085],[.19,.085],[.2,.106],[.24,.106],[.24,0]],10,0xc5323a);
        g.orb(-.56,.86,-.19,.109,.034,.109,0xffdd88);
        house.food=g.mesh(stage);
      }
      house.food.visible=true;house.food.position.set(target.x,0,target.z);house.food.rotation.y=target.r*PI/2;
      locals.forEach((a,i)=>{
        const m=(house.people??=[])[a.bit]??=makeTraveller(stage,()=>.09,a.bit,false,false,true);
        m.mesh.visible=true;
        m.pose({...a,...meal[i],time:w.time,y:.09,phase:0,motion:0,work:.6+.3*sin(w.time*3+i),wave:0},dt);
      });
    }
    if(w.time>petTime){
      petTime=w.time+12;
      const friends=petNames.map((_,i)=>i).filter(i=>seen(i)&&(nestFor(i)>=0||satisfied(i)));
      if(guest<0&&friends.length)guest=friends[day%friends.length];
    }
  }
  const litFire=()=>!!(purse.embers&1<<wing)&&here(hearth)>1;
  function visitor(dt){
    for(const a of guests)if(a)a.hide();
    for(const a of house.people||[])if(a)a.mesh.visible=a.contact.visible=false;
    house.mat.visible=guest>=0;
    if(guest<0||meal){house.mat.visible=false;return}
    const t=house.time;
    if(guest===3){
      house.mat.visible=false;
      const a=(house.people??=[])[caller.bit]??=makeTraveller(stage,()=>.1,caller.bit,false,false,true);
      a.mesh.visible=true;
      a.pose({...caller,x:2.54,y:.12,z:1.81,time:t,face:-2.17,motion:0,work:0,wave:.41+.4*sin(t*3)},dt);
      return;
    }
    const bird=guest===2,r=guest===0?.49:.32;
    if(!pet||pet.id!==guest){
      const a=objects();
      const start=[{x:1.6,z:2.6},{x:3.2,z:1.2},{x:3.4,z:2.2},{x:2.4,z:1.8}].find(p=>free(a,p.x,p.z,r)&&(!walker||hypot(walker.x-p.x,walker.z-p.z)>.86));
      if(!start){house.mat.visible=false;return}
      pet={...start,id:guest,face:-.84,distance:0,pause:0,speed:0,path:[]};
    }
    const p=pet;
    if(!p.next){
      const saved=nestFor(guest);
      // Between visits to a favourite corner, follow the light and warmth.
      const stay=litFire()&&guest!==2?hearth:dusk?36:saved===34?41:34;
      const j=p.home&&here(stay)>1?stay:saved>=0?saved:[[2,45,39],[1,46,49],[3,36,50]][guest].find(i=>here(i)>1);
      const target=j!==undefined?poseOf(here(j)):null;
      p.next=target||{x:-.6,z:1.6};
      p.path=route(p,p.next,target?j:-1,r)||[];
      p.home=!p.home;
    }
    const q=p.path.at(-1),dest=q||p.next;
    const u=dest.x-p.x,v=dest.z-p.z,d=hypot(u,v),heading=Math.atan2(u,-v);
    if(d>.001)p.face=steer(p.face,heading,dt*(bird?5:3.8));
    if(q&&!bird&&page===5&&hypot(q.x-walker.x,q.z-walker.z)<.76&&hypot(q.x-walker.x,q.z-walker.z)<hypot(p.x-walker.x,p.z-walker.z)){
      p.speed=0;
      if(!steps.length){p.path=[];p.next=null}
    }else if(q){
      const speed=(bird?1.45:guest?.89:1.06)*max(0,cos(heading-p.face));
      const step=min(d,dt*speed*min(1,.28+p.path.length*.22),dt*(p.speed+dt*5));
      if(d>.001){p.x+=step*u/d;p.z+=step*v/d}
      p.distance+=step;p.speed=step/max(.001,dt);
      if(d-step<.001)p.path.pop();
    }else{
      p.speed=max(0,p.speed-5*dt);p.pause+=dt;
      if(p.pause>(p.home?(nestFor(guest)>=0?13:5):2.4)){p.next=null;p.pause=0}
    }
    house.mat.position.set(p.x,.106,p.z);
    house.mat.scale.setScalar(bird?.34:guest?.53:.88);
    if(guest===0){
      const a=guests[0]??=makeDeer(stage,p.x,p.z,.76,p.face,false,397);
      a.indoor(p,t,dt);
    }else{
      const j=guest+(rareCoat(guest)?2:0);
      const a=guests[j]??=littleRig(guest,rareCoat(guest),stage);
      a.mesh.visible=true;a.mesh.scale.setScalar(1.25);
      const leap=sin(p.distance*PI/.61)**2*min(1,p.speed*1.3);
      if(bird)p.lift=mix(p.lift??1,+(!p.pause||p.pause>(p.home?4.5:1.9)),1-exp(-dt*4.6));
      Object.assign(a,{x:p.x,z:p.z,y:bird?.43+p.lift*(1.4+.076*sin(t*4)):.406+.21*leap,face:p.face});
      a.pose(t,bird?p.lift:leap,bird?-.12*p.speed:0,false,true);
    }
  }
  // Small, local props follow the actor or socket. Built once on first use.
  function props(a,p){
    const name=a.kind,t=a.t;
    function part(id,build){
      const all=house.props??={};
      if(!all[id]){const g=batch();build(g);all[id]=joinery(stage,g)}
      const item=all[id];item.visible=true;item.position.set(p.x,0,p.z);item.rotation.y=p.r*PI/2;
      return item;
    }
    if(name==='sleep'){
      const cover=part('quilt',g=>{
        g.box(0,.969,.48,1.58,.39,1.32,0x265766);
        for(let j=-4;j<=4;j++)g.orb(j*.17,1.135,.48,.148,.14,.69,j%2?0x348783:0x3b918d,11,12);
        g.orb(0,1.18,-.09,.81,.096,.14,0xffdda1,11,18);
        g.orb(0,1.188,.89,.81,.182,.236,0xd18745,11,20);
      });
      cover.scale.y=1+.012*sin(t*2.1);
    }else if(name==='book'){
      const book=part('book',g=>{
        for(const u of [-1,1]){
          g.box(.115*u,0,0,.23,.044,.31,0x12645f);
          g.box(.11*u,.032,0,.21,.033,.283,0xffe9bf);
          for(let j=-3;j<4;j++)g.box(.11*u,.05,j*.032,.14,.006,.008,0x935738);
        }
        g.box(0,.04,.08,.018,.01,.2,0xd74430);
      });
      book.translateZ(.48);book.position.y=1+.021*sin(t*3);book.rotation.x=-.48;
      const leaf=part('leaf',g=>g.box(.11,.054,0,.206,.008,.28,0xffe4b3));
      leaf.position.copy(book.position);leaf.rotation.copy(book.rotation);
      leaf.rotateZ(PI*min(1,t*2));leaf.visible=t<.5;
    }else if(name==='cabinet'){
      const drawer=part('drawer',g=>{
        g.box(0,.74,.49,1.29,.32,.4,0x793b22);
        g.box(0,.76,.71,1.38,.39,.06,0xe19e57);
        for(const u of [-1,1])g.orb(.36*u,.76,.76,.067,.053,.06,0xffcb58);
        for(let j=-2;j<=2;j++)g.box(.232*j,.926,.45,.202,.14,.31,j%2?0xffedbd:0x479590);
      });
      drawer.translateZ(.22*min(1,t*3));
    }else{
      const bath=name==='bath';
      const mist=part(bath?'foam':'steam',g=>{
        for(let i=0;i<19;i++){
          const r=bath?.48+.092*cos(i*4):.25,h=bath?.84+.055*cos(i*3):1.41+i*.024;
          g.orb(r*sin(i*2.4),h+.04*cos(i),r*cos(i*2.4),bath?.091+.03*sin(i):.03,.055,bath?.106:.03,bath?0xe9ffff:0xfff2ca,11,6);
        }
      });
      mist.rotation.y=t*.35;mist.position.y=.04*sin(t*4);
      if(bath){
        const robe=part('robe',g=>{
          g.lathe(0,.61,0,[[0,.28,.22],[.27,.28,.21],[.36,.245,.192],[.45,.138,.132]],18,0x68b8b3,11);
          for(const u of [-1,1]){
            g.rod([u*.115,1.055,.098],[-u*.068,.85,.226],.044,0xfff1cb);
            g.orb(u*.199,.937,0,.131,.116,.126,0xfdf1d4,11,9);
          }
          for(let j=0;j<14;j++){
            const q=2.4*j;
            g.orb(.41*cos(q),.823+.062*sin(j),.4*sin(q),.122,.096,.126,0xfaf6d4,11,7);
          }
        });
        robe.position.y=.018*sin(walker.time*3);robe.translateZ(-.06);
      }else{
        const pot=part('stir',g=>{
          g.orb(0,1.287,0,.323,.064,.323,0xff8e23);
          for(let j=0;j<8;j++)g.orb(.21*cos(j*3),1.34,.21*sin(j*3),.059,.039,.063,j%2?0x83b645:0xffdfa1);
          g.rod([.12,1.29,0],[.38,1.84,.11],.036,0x74351c);
        });
        pot.rotation.y+=min(1,t)*(a.stir?TAU:1.2);
      }
    }
  }
  function advanceRoom(dt){
    house.time+=dt;
    if(house.props)for(const k in house.props)house.props[k].visible=false;
    if(page===4)return;
    if(purse.sunClock&&page===5&&activity?.kind!=='sleep'){
      villageRemainder+=dt;
      while(villageRemainder>=.1){villageRemainder-=.1;villageStep()}
      if(day!==townDay()){day=townDay();caller=locals[(day-1)%2];redraw()}
    }
    if(house.food)house.food.visible=false;
    visitor(dt);
    if(page===5)indoors(dt);
    else if(house.hero)house.hero.mesh.visible=house.hero.contact.visible=false;
  }
  function room(dt){
    advanceRoom(dt);
    const outside=page===4;
    const wide=innerWidth>innerHeight*1.25,walking=page===5;
    const width=innerWidth-(wide&&!walking?min(innerWidth*.39,340):0);
    const space=innerHeight-(wide?0:desk.offsetHeight+88);
    const full=plan&&!outside;
    const preview=page===6&&!full;
    const a=full||preview?0:turn,tilt=full?1.55:preview?wallMode?.25:.99:outside?.62:walking?rest>=0&&fixture(rest)===8?.72:.44:.92;
    const dist=full?max(26.4*innerHeight/width,20.7*innerHeight/max(100,space)):
      preview?wallMode?5.5:7.2:outside?max(14,15*innerHeight/width):walking?(activity?.kind==='warm'?5.65:activity?4.45:6.15):8;
    const centre=walking&&(rest>=0||activity?.kind==='warm')?poseOf(here(focus)):walker;
    if(activity?.kind==='warm'){
      centre.x=mix(centre.x,walker.x,.44);centre.z=mix(centre.z,walker.z,.44);
    }
    const x=preview?2.9:outside||full?0:walking?centre.x:panX,z=preview?wallMode?-8.1:-3:outside||full?0:walking?centre.z:panZ;
    const y=preview&&wallMode?65.42:full?64:walking?64.93+(climbing?walker.y||0:0):64.4;
    lens.fov=55;
    lens.position.set(x+dist*cos(tilt)*sin(a),y+dist*sin(tilt),z+dist*cos(tilt)*cos(a));
    lens.lookAt(x,y,z);
    if(!full&&activity?.kind==='view'){
      const p=poseOf(here(focus)),d=p.z>0?1:-1;
      const u=clamp(floor(p.x/4.225),-3,2)*4.225+2.11;
      lens.position.set(u,65.92,d*7.92);
      lens.lookAt(u+d*clamp(turn-activity.angle,-.77,.77),65.85,d*9.45);
    }
    lens.setViewOffset(innerWidth,innerHeight,(innerWidth-width)/2,walking?0:wide?0:(desk.offsetHeight-46)/2,innerWidth,innerHeight);
    lens.updateMatrixWorld();
    const showStops=full&&walking&&!climbing&&!meal&&!steps.length&&!activity;
    for(const {kind,b} of stops){
      if(!showStops){if(!b.hidden)b.hidden=true;continue}
      const place=fixtures.find(o=>o.j>=0&&fixture(o.j)===kind&&(kind!==16||abs(o.z)>=6));
      b.hidden=!place;
      if(!place)continue;
      b.place=place;
      const pt=new V(place.x,64,place.z).project(lens);
      b.style.left=(pt.x+1)*50+'%';b.style.top=(1-pt.y)*50+'%';
    }
    if(outside){
      const yard=house.yard??=new THREE.Scene();
      if(!house.lawn){
        const g=batch();
        for(let i=-10;i<10;i++)for(let j=-7;j<13;j++){
          const at=(a,b)=>[plot.x+a/2,bed(plot.x+a/2,plot.z+b/2),plot.z+b/2];
          const edge=(a,b)=>{
            const sink=(v,d)=>[v[0],v[1]-d,v[2]];
            for(const [l,r,c] of [[0,.18,0x547934],[.18,.76,0xa15d38],[.76,.89,0xe8ac5b],[.89,1.03,0x673a27]])
              g.face(sink(a,l),sink(b,l),sink(b,r),sink(a,r),c);
          };
          if(i===9||i===-10){const x=i===9?10:-10;edge(at(x,j),at(x,j+1))}
          if(j===12||j===-7){const z=j===12?13:-7;edge(at(i,z),at(i+1,z))}
          g.face(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j),(i+j)%2?0x749347:0x79994a);
        }
        house.lawn=g.mesh(yard);house.models=[];house.layers=[];
        yard.position.set(-plot.x,63-bed(plot.x,plot.z),-plot.z-1.4);
      }
      const t=purse.lining;
      if(!house.models[t]){
        const art=houses[t]??=makeCabin(t);
        if(estate!==art)art.forEach(m=>m.visible=false);
        const m=house.models[t]=object(yard,art[0].geometry);
        m.position.copy(art[0].position);
      }
      house.models.forEach((m,i)=>m.visible=i===t);
      dressHouse(yard,house.layers,choices,true);
    }else{
    house.stairMesh.visible=wing!==1;
    const theme=wing===1?4:wing>1?(wing-1+purse.lining)%4:purse.lining;
    const finish=page===6?decor:purse['decor'+wing];
    if(shells[theme]?.decor!==finish){
      shells[theme]?.drop();
      shells[theme]=pineRoom(stage,wing===1?2:theme,wing===1,finish);
    }
    shells.forEach((show,i)=>show(i===theme,lens.position.x,lens.position.z));
    pieces.forEach(m=>m.visible=false);
    borders.forEach(m=>m.visible=false);
    for(let i=0;i<furnishings.length;i++){
      const v=here(i),focus=selected===i;
      if(!focus&&v<2)continue;
      const m=piece(i);
      const attached=paired()&&i===carried;
      const p=focus?trial:attached?carriedPose():poseOf(v);
      const base=attached?selected:support(i,p);
      m.visible=true;m.position.set(p.x,base>=0?topHeight(base):0,p.z);m.rotation.y=p.r*PI/2;
      if(m.leaves){
        const close=o=>o&&hypot(p.x-o.x,p.z-o.z)<2.36;
        const target=+(!!(walking&&close(walker)||guest>=0&&close(pet)));
        m.open=mix(m.open,target,1-exp(-11*dt));
        m.leaves.forEach((leaf,k)=>leaf.position.x=(2*k-1)*(.41+.86*m.open));
      }
      if(walking&&!full&&i!==rest){
        // Keep the actor readable behind a placed wall, even in a tight room.
        const [w,d]=furnitureSize(i,p);
        // Clip the camera-to-subject segment against both footprint axes.
        // A wall edge can obscure the player even when its centre is behind the camera.
        if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();
        const tall=divider(i)||i>=10&&i<16;
        const obscures=(px,pz,h)=>{
          const dx=lens.position.x-px||1e-7,dz=lens.position.z-pz||1e-7;
          const rx=(p.x-px)/dx,rz=(p.z-pz)/dz,margin=tall?.32:.19;
          const sx=(w*.5+margin)/abs(dx),sz=(d*.5+margin)/abs(dz);
          const near=max(0,rx-sx,rz-sz);
          return near<min(1,rx+sx,rz+sz)&&m.position.y+m.geometry.boundingBox.max.y>h+near*(lens.position.y-64-h);
        };
        if((i!==focus||tall)&&(obscures(x,z,tall?.48:1.04)||tall&&guest>=0&&pet&&obscures(pet.x,pet.z,.46)))m.visible=false;
      }
      if(base>=0&&!piece(base).visible&&base<i&&!focus)m.visible=false;
      if(m.visible)house.shades.add(i,p,m.position.y);
      if(focus){
        const marker=borders[Number(!!blocked(i,p))],[w,d]=furnitureSize(i,p);
        marker.visible=true;marker.position.copy(m.position);marker.scale.set(w,1,d);
      }
    }
    house.shades.finish();
    }
    if(outside)return renderer.render(house.yard,lens);
    const fire=house.flame,lit=litFire()&&selected!==hearth&&piece(hearth).visible;
    fire.visible=lit;
    const time=house.time,k=.91+.13*sin(time*9)+.08*sin(time*17);
    if(lit){
      const m=piece(hearth);
      fire.position.copy(m.position);fire.rotation.y=m.rotation.y;
      fire.translateZ(.14);fire.position.y=.34;fire.scale.set(.97+.06*sin(time*5),k,1);
    }
    // Skip the strip entirely behind the viewing cone, including its corners.
    const cone=1/Math.sqrt(1+1/(.272*(1+(innerWidth/innerHeight)**2)));
    house.coast.forEach((m,i)=>{
      m.position.y=-max(0,wing-1)*3.2;
      m.visible=!full&&(!walking||lens.matrixWorld.elements[10]*(2*i-1)<cone||lens.position.z*(2*i-1)>12);
    });
    const {wakeDir,uTime,evening}=uniforms;
    const last=uTime.value,wake=wakeDir.value;
    uTime.value=s.time+time;
    const night=activity?.kind==='sleep'?(activity.night||activity.t<2):dusk;
    evening.value=mix(evening.value,+night,min(1,dt*3));
    wakeDir.value=(house.light??=new V()).set(fire.position.x,lit?2.05*k:0,fire.position.z);
    try{renderer.render(stage,lens)}finally{uTime.value=last;wakeDir.value=wake}
  }
  function cancelEdit(){
    if(plan){view.click()}else if(selected>=0){selected=-1;redraw()}else leave();
  }
  if(knocking())ringBell(1);
  if(purse.welcomes||[0,1,2].some(i=>nestFor(i)>=0)){
    const friends=petNames.map((_,i)=>i).filter(i=>seen(i)&&(nestFor(i)>=0||satisfied(i)));
    if(friends.length)guest=friends.find(i=>nestFor(i)>=0)??friends[day%friends.length];
  }
  stroll();
  return {id:villageHome,room,lens,advanceRoom,get level(){return wing||1},get doorSlide(){return piece(slideDoor).open},get visitor(){return pet},get walker(){return walker},hud(){return ''},cancelEdit,
    stop(){
      releasePad();el('hud').insertBefore(pad,padPlace);
      panel.remove();el('hud').hidden=false;renderer.setClearColor(prev,alpha);
      renderer.resetHistory?.();sound.cue('stone');
    }
  };
}
