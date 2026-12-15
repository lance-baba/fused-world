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
const roomKey=i=>'chair'+i;
field('feastDay',0,360001);
field('annex',0,1);
for(const k of ['bakeDay','potDay','callDay','tankDay'])field(k,0,360001);
const located=(v,wing)=>v<2?v:Math.floor(v/20000)===wing?v-wing*20000:0;
const madeCount=(level=2)=>furnishings.filter((_,i)=>purse[roomKey(i)]>=level).length;
const packPose=({x,z,r})=>2+((Math.round(z*10)+27)*73+Math.round(x*10)+36)*4+r;
function poseOf(v){
  const n=floor((v-2)/4);
  return {x:(n%73-36)/10,z:(floor(n/73)-27)/10,r:(v-2)%4};
}
function furnitureSize(i,p){
  const a=furnishings[i];
  return p.r%2?[a[2],a[1]]:[a[1],a[2]];
}
function bump(i,p,until=furnishings.length,wing=0){
  const [w,d]=furnitureSize(i,p);
  if(abs(p.x)+w/2>3.51||abs(p.z)+d/2>2.61)return '超出地板';
  if(p.x+w/2>1.59&&p.z+d/2>.99)return '给来客留个位置';
  for(let j=0;j<until;j++){
    const v=located(purse[roomKey(j)],wing);
    if(j===i||v<2)continue;
    const q=poseOf(v),[a,b]=furnitureSize(j,q);
    if(abs(q.x-p.x)<(w+a)/2+.03&&abs(q.z-p.z)<(d+b)/2+.03)return '碰到'+furnishings[j][0];
  }
  return '';
}
furnishings.forEach((_,i)=>field(roomKey(i),0,36061,v=>{
  if(!Number.isInteger(v)||v<0||v>36061)return 0;
  const wing=Number(v>16061);
  if(wing&&(!purse.annex||v<20002))return 1;
  return v>1&&bump(i,poseOf(located(v,wing)),i,wing)?1:v;
}));
field('teaDay',0,360001);field('welcomes',0,7);field('lining',0,3);
const fabrics=[
  ['青岚',0x397977,0x9f4536,0xffce81],
  ['秋杏',0xa64a32,0x3b6365,0xffdc96],
  ['春芽',0x698542,0x914051,0xf9e49c],
  ['星夜',0x305282,0x316156,0xffba75]
];
function pineRoom(stage,theme,wing){
  const g=batch(),[,pine,rust,cream]=fabrics[theme];
  const oak=0x733d27,brass=0xe79742,ink=0x422929;
  const plank=(x,y,z,w,h,d,c,r=0,k=11)=>g.box(x,y,z,w,h,d,c,r,k);
  // Exposed joists, bevelled edges and staggered seams.
  plank(0,-.21,0,7.5,.34,5.74,oak);
  for(let i=0;i<16;i++){
    const z=(i-7.5)*.346;
    const joint=-2.8+(i*17%29)*.2;
    for(const [x,w] of [[(joint-3.64)/2,3.64+joint],[(joint+3.64)/2,3.64-joint]])
      plank(x,-.048,z,w-.014,.096,.338,[0xc1804b,0xb97444,0xce8b50][i%3]);
  }
  for(const side of [-1,1]){
    plank(3.7*side,-.17,0,.17,.38,5.76,pine);
    plank(0,-.16,2.83*side,7.52,.14,.11,brass);
    for(let j=-3;j<=3;j++)plank(j*1.08,-.13,2.9*side,.1,.1,.04,cream);
  }
  // Open on two sides like a cutaway, with a pair of mountain windows.
  plank(0,1.53,-2.76,7.36,3.1,.15,0xf1cf92);
  plank(-3.63,1.53,0,.15,3.1,5.55,0xf5db9d);
  for(let j=-10;j<=10;j++)plank(.34*j,.45,-2.64,.33,.9,.1,pine);
  for(let j=-7;j<=7;j++)plank(-3.51,.45,.35*j,.1,.9,.34,pine);
  for(const y of [.08,.95,3.12]){
    plank(0,y,-2.64,7.5,.14,.21,oak);
    plank(-3.53,y,0,.21,.14,5.68,oak);
    plank(0,y+.08,-2.55,7.42,.03,.08,brass);
  }
  for(const x of [-3.56,0,3.56])plank(x,1.6,-2.62,.19,3.23,.24,oak);
  for(const z of [0,2.66])plank(-3.52,1.6,z,.21,3.23,.18,oak);
  for(const x of [-1.86,1.78]){
    plank(x,1.92,-2.62,2.18,1.72,.1,oak);
    plank(x,1.92,-2.55,2,1.53,.04,0x9fdfe7,0,18);
    g.orb(x+.41,2.31,-2.5,.21,.21,.026,0xffeba2,18,14);
    for(let j=0;j<7;j++){
      const u=x-.84+j*.28;
      g.face([u-.16,1.2,-2.51],[u,1.69+sin(j*2.4)*.29,-2.51],[u+.16,1.2,-2.51],null,0x437277,11);
    }
    for(const h of [-1,1]){
      plank(x+h*.37,1.92,-2.47,.05,1.57,.06,oak);
      for(let j=0;j<3;j++)plank(x+h*(1.03+j*.12),1.91,-2.46+.04*(j%2),.14,1.84,.09,j%2?rust:pine);
      plank(x+h*1.14,1.67,-2.38,.4,.1,.05,cream);
    }
    plank(x,2,-2.46,2.1,.076,.07,oak);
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
  return g.mesh(stage);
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
  }else{
    legs(.6);b(0,.61,0,1.59,.21,.79,wood);
    for(let j=-7;j<=7;j++){
      const x=j*.096;
      b(x,.76,.16,.088,.08,.47,ivory);
      if(j%3)b(x,.82,.04,.051,.05,.25,0x302029);
      g.rod([x,.67,-.28],[x,1.56+.42*cos(j*.32),-.28],.04,honey);
    }
  }
  if(purse.suite)for(const u of [-1,1]){
    const x=u*(w/2-.12);
    for(let j=0;j<3;j++)o(x,.13+j*.062,d/2-.11,.083,.042,j===1?red:honey);
  }
  const m=g.mesh(stage);
  const shade=object(m,new THREE.PlaneGeometry(1.8,2.7),material('animalShade',{transparent:true,depthWrite:false,forceSinglePass:true}));
  shade.position.set(.03,.069,.052);shade.scale.set(w*1.28,1,d*.92);
  return m;
}

let loft;
function makeLoft(){
  const stage=new THREE.Scene(),lens=new THREE.PerspectiveCamera(29,1,.1,160);
  stage.position.y=64;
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
  return {stage,lens,mat,borders,shells:[],pieces:[],guests:[],time:0};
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
  let page=0,selected=-1,trial,held,guest=-1,mode=0,turn=.47,zoomIn=1;
  let wing=0,choices=readTrim(purse.facade);
  const here=i=>located(purse[roomKey(i)],wing);
  const blocked=(i,p)=>bump(i,p,furnishings.length,wing);
  const day=townDay(),caller=locals[(day-1)%2];
  const knocking=()=>purse.callDay!==day&&madeCount()>=2;
  const panel=document.createElement('section');
  panel.id='loft';
  panel.innerHTML='<header><button>‹ 出屋</button><strong>风铃小屋</strong><button>赏景</button></header><footer><nav></nav><div></div><p></p></footer>';
  document.body.append(panel);el('hud').hidden=true;
  const [top,desk]=panel.children,[tabs,list,tip]=desk.children;
  const enlarge=packButton(panel,'＋ 拉近',()=>{
    zoomIn=zoomIn===1?1.47:1;
    enlarge.textContent=zoomIn===1?'＋ 拉近':'－ 还原';
  });
  enlarge.hidden=true;
  const prev=renderer.getClearColor(new THREE.Color()),alpha=renderer.getClearAlpha();
  renderer.setClearColor(new THREE.Color(.049,.151,.166),1);
  renderer.resetHistory?.();
  function leave(){if(trip?.room===room){stopTrip();hud()}}
  top.firstChild.onclick=leave;
  top.lastChild.onclick=()=>{
    mode=1-mode;desk.hidden=!!mode;enlarge.hidden=!mode;zoomIn=1;turn=.47;top.lastChild.textContent=mode?'布置':'赏景';
    selected=-1;held=null;redraw();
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
    guest=i;
    if(satisfied(i)&&!(purse.welcomes>>i&1)){
      exchange({},{welcomes:purse.welcomes|1<<i});ringBell(3);
    }
    redraw();
  }
  function pick(i){
    const [name,w,d,cost,hint,known,x,z]=furnishings[i];
    const v=here(i);
    if(!v&&purse[roomKey(i)]){tip.textContent="先去"+(wing?"主屋":"花房")+"收起"+name;return}
    if(!v&&!known()){tip.textContent=name+' · '+hint;return}
    selected=i;page=0;
    trial=v>1?poseOf(v):{x,z,r:0};
    if(v<2&&blocked(i,trial)){
      search:for(let j=-2;j<=2;j+=.5)for(let l=-3;l<=3;l+=.5){
        const q={x:l,z:j,r:0};
        if(!blocked(i,q)){trial=q;break search}
      }
    }
    redraw();
  }
  function commit(store){
    const i=selected;
    if(i<0||trip?.room!==room)return;
    const key=roomKey(i),v=purse[key],[,,,cost,,known]=furnishings[i];
    if(store?v<2:blocked(i,trial)||!v&&!known())return;
    const delta={};
    if(!v)for(const k in cost)delta[k]=-cost[k];
    if(!exchange(delta,{[key]:store?1:wing*20000+packPose(trial)}))return tip.textContent='还缺材料 · '+needs(cost);
    if(i===9)ringBell(3);else sound.cue('stone');
    selected=-1;held=null;redraw();
  }
  function needs(cost){
    return Object.entries(cost).map(([k,n])=>(prime(k)&&purse[k]-prime(k)<n?'用★':'')+(items[k]?.name||'风币')+' '+purse[k]+'/'+n).join('　');
  }
  function check(){
    const fail=blocked(selected,trial);
    const name=furnishings[selected][0],cost=furnishings[selected][3];
    tip.textContent=fail?fail+' · 拖到空处':!here(selected)?'点地板定位 · '+needs(cost):name+' · 拖动或点地板，确认后保存';
    list.lastChild.disabled=!!fail;
  }
  function redraw(){
    tabs.replaceChildren();list.replaceChildren();tip.textContent='';
    top.children[1].textContent=wing?'窗上花房':'风铃小屋';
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
      if(wing&&placed(2)&&(page!==5||focus===2))task((prime('berry')&&prime('berry')===purse.berry?'★':'')+'育种 · 1 果换 3 种','potDay',{berry:-1,seed:3},'新苗可在田畦播种');
    }
    if(page===5){
      lifeMenu(button);
      if(!steps.length&&[2,5,6].includes(focus)){
        chores();
        if(list.children.length===1&&!(focus===2&&!wing))tip.textContent='今天已经用过，明天再来。';
      }
      return;
    }
    if(editing){
      const owned=here(selected);
      tabs.textContent=furnishings[selected][0]+'　·　'+(owned?'调整位置':'按图制作');
      button('取消',()=>{selected=-1;redraw()});
      if(owned>1)button('收起',()=>commit(true));
      button('旋转',()=>{trial.r=(trial.r+1)%4;check()});
      button(owned?'放好':'制作并摆放',()=>commit(false),true);
      check();return;
    }
    ['家具','做客','换装',knocking()?'家事 •':'家事','外观'].forEach((n,j)=>packButton(tabs,n,()=>{page=j;choices=readTrim(purse.facade);if(guest===3&&j===1)guest=-1;redraw()},page===j));
    if(!page){
      furnishings.forEach(([name,,,cost,,known],i)=>{
        const v=here(i);
        const b=button(name,()=>pick(i));
        const sub=document.createElement('small');
        sub.textContent=v>1?'已摆':v?'收纳':purse[roomKey(i)]?(wing?'主屋':'花房'):known()?'制作':'图纸';
        b.append(sub);b.className=v>1?'made':!v&&!known()?'sealed':'';
      });
      tip.textContent='点家具试摆　·　图纸 '+furnishings.filter((a,i)=>here(i)||purse[roomKey(i)]||a[5]()).length+' / 10　·　已摆 '+furnishings.filter((_,j)=>here(j)>1).length;
    }else if(page===1){
      petNames.forEach((name,i)=>button((purse.welcomes>>i&1?'✧ ':'')+name,()=>{
        if(seen(i))invite(i);
        else tip.textContent=i?'先在森林伙伴里结识'+name:'先和小杏成为三心伙伴';
      },i===guest));
      tip.textContent=guest<0?'点名字邀请 · 实现心愿后再邀请，收下新配色。':
        homeWishes[guest][Number(satisfied(guest))]+(purse.welcomes>>guest&1?'　已留印':'');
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
      button(purse.annex?(wing?'回主屋':'去花房'):'扩建花房 · 3 木 2 砂',()=>{
        if(!purse.annex&&!exchange({wood:-3,sand:-2},{annex:1}))return tip.textContent='还缺材料 · '+needs({wood:3,sand:2});
        wing=1-wing;guest=-1;page=0;redraw();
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
    const v=new V(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2,.5).unproject(lens);
    const a=lens.position;
    return v.sub(a).multiplyScalar((64-a.y)/v.y).add(a);
  }
  function drag(e){
    if(held?.id!==e.pointerId||selected<0)return;
    const p=ground(e);
    trial.x=Math.round((p.x+held.x)*10)/10;trial.z=Math.round((p.z+held.z)*10)/10;
    check();
  }
  panel.onpointerdown=e=>{
    if(held||e.target!==panel)return;
    panel.setPointerCapture(e.pointerId);
    if(mode||page===4){held={id:e.pointerId,start:e.clientX,angle:turn};return}
    const p=ground(e);
    if(selected<0){
      const i=furnishings.findIndex((_,j)=>{
        const n=here(j);if(n<2)return false;
        const q=poseOf(n),[w,d]=furnitureSize(j,q);
        return abs(p.x-q.x)<w/2+.1&&abs(p.z-q.z)<d/2+.1;
      });
      if(page===5){walkTo(p,i);return}
      if(i<0)return;
      pick(i);
    }
    const [w,d]=furnitureSize(selected,trial);
    const offset=abs(p.x-trial.x)<w/2+.15&&abs(p.z-trial.z)<d/2+.15;
    held={id:e.pointerId,x:offset?trial.x-p.x:0,z:offset?trial.z-p.z:0};
    drag(e);
  };
  panel.onpointermove=e=>{
    if((mode||page===4)&&held?.id===e.pointerId)turn=clamp(held.angle+(e.clientX-held.start)*.006,.06,1.3);
    else drag(e);
  };
  panel.onpointerup=panel.onlostpointercapture=panel.onpointercancel=e=>{if(held?.id===e.pointerId)held=null};
  // Search a 20 cm lattice only on a new destination, never in the render loop.
  let walker,steps=[],rest=-1,focus=-1,meal,petTime=0;
  function stroll(){
    petTime=0;page=5;guest=-1;steps=[];rest=focus=-1;meal=null;
    walker={x:2.4,z:1.8,face:-2.3,time:0,phase:0,bank:0,land:0,ring:0,motion:0};
    redraw();
  }
  const objects=()=>furnishings.flatMap((_,j)=>{
    const n=here(j);if(n<2)return [];
    const p=poseOf(n),[w,d]=furnitureSize(j,p);
    return [{...p,w:w/2,d:d/2,j}];
  });
  const free=(a,x,z)=>abs(x)<=3.21&&abs(z)<=2.31&&a.every(b=>abs(x-b.x)>=b.w+.23||abs(z-b.z)>=b.d+.23);
  function walkTo(p,i){
    const a=objects(),b=a.find(o=>o.j===i);
    if(meal)return tip.textContent="聚餐中，先送客再走动";
    const queue=[{x:walker.x,z:walker.z}],seen=new Set();
    let best,score=Infinity;
    for(const from of queue){
      const x=from.x,z=from.z;
      const cost=b?hypot(max(0,abs(x-b.x)-b.w),max(0,abs(z-b.z)-b.d)):hypot(x-p.x,z-p.z);
      if(cost<score){score=cost;best=from}
      if(cost<(b?.4:.15))break;
      for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const l=Math.round(5*x)+u,r=Math.round(5*z)+v,k=l+64*r;
        if(seen.has(k)||!free(a,l/5,r/5))continue;
        seen.add(k);queue.push({x:l/5,z:r/5,from});
      }
    }
    if(score>(b?.53:.24))return tip.textContent='走不到那里，试试挪开家具';
    steps=[];rest=-1;meal=null;focus=i;
    while(best.from){steps.push(best);best=best.from}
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
  function lifeMenu(button){
    tabs.textContent=seasonName()+' · '+(wing?'花房':'主屋');
    button('返回布置',()=>{page=0;guest=-1;meal=null;redraw()});
    tip.textContent=steps.length?'正在走近…':'点地板走动 · 点家具底部使用';
    if(steps.length)return;
    const i=focus;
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
      tip.textContent=meal?'清梨和汐生来做客了 · 信任各加一，最高九心':i===8?'小睡中 · 恢复体力':'坐下歇脚 · 恢复体力';
    }else if(i===1||i===8)button(i===1?'坐下':'睡一会儿',()=>{rest=i;redraw()},true);
    else if(i===0){
      if(purse.feastDay===day)tip.textContent='今天已经聚过了';
      else{
        button('邀请聚餐',feast,true);
        tip.textContent='清梨和汐生 · 普通面包、果酱各一份';
      }
    }else if(i===9)button('弹奏',()=>ringBell(1+floor(house.time*2)%3));
    else if(i>=0)tip.textContent=furnishings[i][0]+' · '+(['','','花房里可以育种','窗边的灯会吸引蓝哨','和烤炉同屋能多烤一份','打开家事烘焙面包','打开家事取饵','从雾岛带回的星光'][i]);
  }
  function indoors(dt){
    const hero=house.hero??=makeTraveller(stage,()=>.09);
    const w=walker;
    w.time+=dt;
    const next=steps.at(-1);
    w.motion=mix(w.motion,next?1:0,min(1,dt*12));
    if(next){
      const dx=next.x-w.x,dz=next.z-w.z,d=hypot(dx,dz),k=min(d,dt*1.75);
      w.x+=dx*k/d;w.z+=dz*k/d;w.phase+=k*5;
      w.face=steer(w.face,Math.atan2(dx,-dz),min(1,dt*20));
      if(k===d){steps.pop();if(!steps.length)redraw()}
    }
    const target=focus<0?null:poseOf(here(focus));
    if(target&&!steps.length)w.face=steer(w.face,Math.atan2(target.x-w.x,w.z-target.z),min(1,dt*9));
    const lying=rest===8,sitting=rest===1;
    hero.mesh.visible=true;
    hero.pose({...w,y:.09,seated:sitting,sleeping:lying,work:meal?.54:0},dt);
    hero.mesh.rotation.x=0;
    if(rest>=0){
      const r=target.r*PI/2;
      hero.contact.visible=false;
      hero.mesh.rotation.set(lying?PI/2:0,r+PI,0,'YXZ');
      const offset=lying?.89:.25;
      hero.mesh.position.set(target.x+sin(r)*offset,lying?1.14:.01,target.z+cos(r)*offset);
      s.energy=min(1,s.energy+dt*(lying?.45:.16));
      if(s.energy>.25)exhausted=false;
      const text=(lying?'小睡中':'歇脚中')+' · 体力 '+Math.round(s.energy*100)+'%';
      if(tip.textContent!==text)tip.textContent=text;
    }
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
      const friends=petNames.map((_,i)=>i).filter(i=>seen(i)&&satisfied(i));
      if(friends.length)guest=friends[(friends.indexOf(guest)+1)%friends.length];
    }
  }
  function visitor(dt){
    for(const a of guests)if(a)a.hide();
    for(const a of house.people||[])if(a)a.mesh.visible=a.contact.visible=false;
    house.mat.visible=guest>=0;
    if(guest<0)return;
    const t=house.time;
    if(guest===3){
      house.mat.visible=false;
      const a=(house.people??=[])[caller.bit]??=makeTraveller(stage,()=>.1,caller.bit,false,false,true);
      a.mesh.visible=true;
      a.pose({...caller,x:2.54,y:.12,z:1.81,time:t,face:-2.17,motion:0,work:0,wave:.41+.4*sin(t*3)},dt);
      return;
    }
    // Stop ground visitors short of the first occupied footprint on the way to their favourite piece.
    const goal=here([2,1,3][guest]),bird=guest===2;
    let x=2.54,z=1.81,flight=0,face=-2.5;
    if(goal>1&&selected<0){
      const target=poseOf(goal),dx=target.x-x,dz=target.z-z;
      const distance=max(.01,hypot(dx,dz)),ux=dx/distance,uz=dz/distance;
      let reach=distance;
      if(!bird)for(let i=0;i<furnishings.length;i++){
        const n=here(i);if(n<2)continue;
        const q=poseOf(n),[w,d]=furnitureSize(i,q);
        const tx=(q.x-x)/(ux||1e-6),tz=(q.z-z)/(uz||1e-6);
        const rx=(w*.5+.57)/abs(ux||1e-6),rz=(d*.5+.57)/abs(uz||1e-6);
        const start=max(0,tx-rx,tz-rz);
        if(start<=min(tx+rx,tz+rz))reach=min(reach,start);
      }
      const cycle=t%14,u=clamp((cycle<7?cycle:14-cycle)/4,0,1);
      const step=u*u*(3-2*u);
      x+=ux*reach*step;z+=uz*reach*step;
      face=Math.atan2(ux,-uz)+(cycle>8&&cycle<13.9?PI:0);
      if(bird)flight=min(1,step*5)*1.65;
    }
    if(page===5&&!bird&&(meal||hypot(x-walker.x,z-walker.z)<.68)){
      house.mat.visible=false;return;
    }
    house.mat.position.set(x,.11,z);
    if(guest===0){
      const a=guests[0]??=makeDeer(stage,plot.x,plot.z,.76,-2.56,false,397);
      a.partner=true;a.signal=1+Number(t%14>8);
      a.update({x:plot.x+1,z:plot.z+2,y:bed(plot.x,plot.z),time:t},dt);
      a.mesh.position.set(x,.136,z);a.mesh.rotation.y=-face;
    }else{
      const j=guest+(rareCoat(guest)?2:0);
      const a=guests[j]??=littleRig(guest,rareCoat(guest),stage);
      a.mesh.visible=true;a.mesh.scale.setScalar(1.4);
      const leap=max(0,sin(t*3.1))**6;
      Object.assign(a,{x,z,y:bird?1.22+flight+.12*sin(t*4):.48+.18*leap,face:face+.17*sin(t*2)});
      a.pose(t,bird?0:leap,0,true);
    }
  }
  function room(dt){
    house.time+=dt;
    const outside=page===4;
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
    const theme=wing?4:purse.lining;
    shells[theme]??=pineRoom(stage,wing?2:theme,wing);
    shells.forEach((m,i)=>m.visible=i===theme);
    pieces.forEach(m=>m.visible=false);
    borders.forEach(m=>m.visible=false);
    for(let i=0;i<furnishings.length;i++){
      const v=here(i),focus=selected===i;
      if(!focus&&v<2){if(pieces[i])pieces[i].visible=false;continue}
      const m=pieces[i+10*purse.suite]??=buildFurnishing(stage,i);
      const p=focus?trial:poseOf(v);
      m.visible=true;m.position.set(p.x,0,p.z);m.rotation.y=p.r*PI/2;
      if(focus){
        const marker=borders[Number(!!blocked(i,p))],[w,d]=furnitureSize(i,p);
        marker.visible=true;marker.position.copy(m.position);marker.scale.set(w,1,d);
      }
    }
    if(house.food)house.food.visible=false;
    visitor(dt);
    if(page===5)indoors(dt);
    else if(house.hero)house.hero.mesh.visible=house.hero.contact.visible=false;
    }
    const wide=innerWidth>innerHeight*1.25;
    const width=innerWidth-(!mode&&wide?min(innerWidth*.39,340):0),height=innerHeight-(mode?58:wide?62:278);
    const dist=max(14,19.3*innerHeight/width,15.2*innerHeight/max(180,height))*(outside?1.43:1)/zoomIn;
    lens.aspect=innerWidth/innerHeight;
    lens.position.set(dist*.81*sin(turn),64.9+dist*.58,dist*.81*cos(turn));
    lens.lookAt(0,64.9,0);
    lens.setViewOffset(innerWidth,innerHeight,(innerWidth-width)/2,mode?-18:wide?-16:77,innerWidth,innerHeight);
    renderer.render(outside?house.yard:stage,lens);
  }
  function cancelEdit(){
    if(page===5&&!mode){page=0;guest=-1;redraw()}else if(selected>=0){selected=-1;redraw()}else leave();
  }
  if(knocking())ringBell(1);
  if(purse.welcomes){
    const friends=petNames.map((_,i)=>i).filter(i=>seen(i)&&satisfied(i));
    if(friends.length)guest=friends[day%friends.length];
  }
  redraw();
  return {id:villageHome,room,lens,hud(){return ''},cancelEdit,
    stop(){
      panel.remove();el('hud').hidden=false;renderer.setClearColor(prev,alpha);
      renderer.resetHistory?.();sound.cue('stone');
    }
  };
}
