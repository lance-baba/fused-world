item('seed','麦种',1);item('wheat','金麦',4);
field('cabin',0,1);field('seat',0,3);field('crop',0,61);
field('harvests');
item('egg','鸡蛋',4);item('milk','鲜奶',6);item('wool','羊毛',7);item('cake','蛋奶糕',18);item('yarn','毛线',12);
const varieties='春萝 卷心菜 蜜南瓜 雪芜菁 草莓 甜瓜 紫葡萄 霜橙 雏菊 向日葵 秋菊 山茶'.split(' ');
varieties.forEach((name,i)=>item('bud'+i,name,4));
const bayKey='windvale-bay';
let bay=true;
try{bay=localStorage.getItem(bayKey)!=='0'}catch{}
const dxBay=bay?-64:0,dzBay=bay?62:0;
const plot={x:-13+dxBay,z:19+dzBay};
function moveYard(){
  bank();
  if(locked||volatile)return again('进度尚未写入，请先检查存储空间');
  try{
    localStorage.setItem(bayKey,bay?'0':'1');
    const url=new URL(location.href);url.searchParams.set('farm','arrive');
    location.replace(url);
  }catch{again('无法保存选址')}
}
function goField(a){
  travel(()=>{arrive(a.x,a.z+(a===worksites[1]?1.98:1.14));pitch=.58;zoom=4.2;return null});
}
let estate,seasonTime=0;
const villageHome=chapter('风铃小屋','建造 · 耕种',()=>{
  const near=distanceTo(plot)<10;
  entry("群岛人生 · "+bellCount()+"/15",lifeBells);
  entry(bay?'搬回风车村 · 保留家当':'搬到晴湾平原 · 免费保留家当',moveYard);
  if(purse.cabin)entry('到田里 · 轻触泥土或作物',()=>goField(plots[0]),'on');
  entry('回到小院',()=>travel(()=>{
    arrive(plot.x,plot.z+6.5);
    if(purse.cabin&&bay)return null;
    return {id:villageHome,hud(){label('goal','风铃小屋');pointTo(plot,'小院');return distanceTo(plot)<10?'打理小院':''},
      act(){if(distanceTo(plot)<10)showBook(villageHome)}};
  }),'on');
  note('物资　'+stock());
  if(purse.cabin)entry('去彩田 · '+seasonName()+' · 村庄人气 '+purse.fame,()=>goField(marketBeds[0]));
  if(bay&&purse.cabin)for(const a of worksites)entry((built(a)?'去':'扩建 · ')+a.title,()=>goField(a));
  if(bay&&purse.cabin)entry("晴湾庄园 · 西台种植，东台待客",()=>goField({x:-83,z:95}));
  if(bay)entry('回风车村集市',()=>travel(()=>{arrive(-7,23);return null}));
  if(purse.cabin)entry('去牧场 · 抚摸幼崽，隔天收获',()=>pointWalk(flock[1],'小院牧场'));
  if(!near){note('到小院后可动工。木料可在行囊采购或采集。');return}
  if(!purse.cabin){
    entry('搭建木屋 · 2 木 + 1 砂',()=>{
      if(!exchange({wood:-2,sand:-1},{cabin:1}))return again('需要两份香杉木与一份晶砂');
      if(cabinWall(s.x,s.z))arrive(plot.x,plot.z+3.42);
      gesture('build');again('木屋落成');
    });
    if(purse.wood<2||!purse.sand){
      entry('去林间采集',()=>travel(gather));
      entry('去集市补料',()=>showBook(stallsBook));
    }
    return;
  }
  if((!trip||trip.id===villageHome)&&!s.air&&!s.swimming)entry('进屋 · 家具与做客',()=>travel(openLoft),'on');
  entry('布置庭院 · 花箱和藏品',()=>yardPage());
  for(const i of [0,1])entry('走到'+(i?'南':'北')+'畦 · '+(scions[purse['tree'+i]]||'果园'),()=>goField({x:plots[i].x+1.46,z:plots[i].z}));
  entry('去东侧田畦 · 轮作',()=>{if(trip)stopTrip();pointWalk(plots[0],'北畦')});
  entry('整理仓箱',()=>{storage=true;packType=0;showBook(-2)});
  if(!purse.seat)entry('制作长椅 · 1 木',()=>trade({wood:-1},'已放在廊前',{seat:1}));
  else entry('挪动长椅 · '+['廊前','西窗','田边'][purse.seat-1],()=>trade({},'换个角度看看',{seat:1+purse.seat%3}));
  if(bay){entry('买麦种 · 2 币',()=>trade({coins:-2,seed:1},'种子已放入行囊'));return}
  if(!purse.crop){
    entry('播种 · 1 麦种',()=>trade({seed:-1},'种下金麦',{crop:1}));
    entry('买麦种 · 2 币',()=>trade({coins:-2,seed:1},'种子已放入行囊'));
  }else if(purse.crop<61){
    note('麦田还需 '+(61-purse.crop)+' 秒游戏时间。可先去别处探险。');
    entry('施肥 · 1 红果 · 提前 20 秒',()=>trade({berry:-1},'已施肥',{crop:min(61,purse.crop+20)}));
  }else entry('收割 · 金麦 ×3',()=>trade({wheat:3},'金麦归仓',{crop:0,harvests:purse.harvests+1}),'on');
  note('累计丰收 '+purse.harvests+' 次');
});
const houses=[];
function makeCabin(theme){
  const g=batch(),chair=batch(),crop=batch(),timber=0x78412b;
  const base=bed(plot.x,plot.z),[,paint,trim,cream]=fabrics[theme];
  g.box(0,-.56,0,5,1.48,4,0x857966);
  g.box(0,1.6,0,4.72,2.84,3.86,0xf1d198);
  for(let j=-2;j<=2;j++){
    g.box(j*1.16,1.55,1.96,.13,2.94,.12,timber);
    if(j!==0&&abs(j)<2){
      g.box(j*1.56,1.54,2,.86,1.15,.13,timber);
      for(const a of [-1,1])for(const b of [-1,1])g.box(j*1.56+a*.175,1.55+b*.23,2.07,.29,.4,.05,0xffc457);
    }
  }
  if(theme)for(const h of [-1,1]){
    const x=1.61*h;
    g.box(x,.98,2.22,1.26,.28,.48,trim);
    g.box(x,1.1,2.22,1.36,.071,.54,cream);
    for(let j=0;j<7;j++){
      const u=x+.177*(j-3),y=1.23+.104*sin(j*4);
      g.orb(u,1.18,2.33,.132,.148,.131,0x5a923c);
      g.orb(u,y+.081,2.41,.104,.108,.097,j%2?cream:0xff8359,11);
    }
    g.rod([h*.84,2.83,2.42],[h*.84,2.32,2.42],.03,timber);
    g.orb(.84*h,2.25,2.42,.16,.236,.16,0xffb64b,18);
    for(const y of [2.02,2.48])g.box(.84*h,y,2.42,.2,.06,.21,timber);
  }
  g.box(0,1.18,2,1.32,2.25,.17,theme?paint:0x30585b);
  g.orb(.42,1.14,2.14,.09,.09,.09,0xffc047);
  for(const side of [-1,1]){
    g.face([-2.54,2.88,side*2],[0,4.6,side*2],[2.54,2.88,side*2],null,0xd39759);
    for(let j=0;j<9;j++){
      const x=.33*j,q=4.67-.65*x;
      g.face([side*x,q,-2.41],[side*x,q,2.41],[side*(x+.4),q-.25,2.42],[side*(x+.4),q-.25,-2.41],theme?tint(paint,j%2?.87:1.08):j%2?0x346a6c:0x427f7d);
    }
    g.rod([0,4.68,2.41],[side*3,2.75,2.41],.111,timber);
  }
  g.rod([0,4.68,-2.5],[0,4.68,2.5],.136,0xc38854);
  g.box(1.4,3.99,-1,.6,1.71,.58,0xa55939);
  g.box(1.4,4.89,-1,.79,.18,.74,timber);
  g.ring(0,3.47,2.04,.36,.046,0xffc94c);
  g.orb(0,3.47,2.05,.18,.23,.18,0x44c6bc);
  for(let i=0;i<3;i++)g.box(0,.14-i*.13,2.21+i*.32,1.87,.25,.35,timber);
  for(const side of [-1,1])chair.box(.71*side,.16,0,.14,.71,.42,timber);
  chair.box(0,.52,0,1.94,.14,.64,0xd99048);chair.box(0,.86,-.27,1.91,.56,.1,0x3d8b84);
  for(let i=0;i<24;i++){
    const x=(i%6-2.5)*.33,z=(floor(i/6)-1.5)*.39;
    crop.rod([x,0,z],[x+.12,.68,z],.035,0x76a344);
    crop.orb(x+.12,.69,z,.092,.22,.09,0xffbe46);
  }
  const house=g.mesh(scene);house.position.set(plot.x,base,plot.z);
  const dirt=batch();
  for(let j=-2;j<=2;j++)dirt.box(0,-.02,j*.38,2.25,.19,.32,0x905236);
  return [house,chair.mesh(scene),crop.mesh(scene),dirt.mesh(scene)];
}
function cabinWall(x,z){
  if(z>98&&z<112&&bay&&purse.cabin&&s.y>=4&&s.y<5.6&&estateSolid(x,z))return true;
  return purse.cabin&&abs(x-plot.x)<2.67&&abs(z-plot.z)<2.32&&s.y<bed(plot.x,plot.z)+4.6;
}
events.push({
  step(dt){
    if(!purse.crop||purse.crop>=61)return;
    seasonTime+=dt;
    if(seasonTime>=1){
      seasonTime-=1;purse.crop++;
      if(purse.crop%10===1)bank();
      if(purse.crop===61)message('小院 · 金麦已熟');
    }
  },
  draw(){
    if(!purse.cabin||distanceTo(plot)>46){
      if(estate)for(const m of estate)m.visible=false;
      return;
    }
    if(estate!==houses[purse.lining]||!estate){
      if(estate)for(const m of estate)m.visible=false;
      estate=houses[purse.lining]??=makeCabin(purse.lining);
    }
    const [house,seat,plant,field]=estate;field.visible=true;
    house.visible=true;seat.visible=!!purse.seat;plant.visible=!!purse.crop;
    const [dx,dz]=[[0,0],[-1.7,3.2],[-3.6,1],[2.8,4]][purse.seat];
    const x=plot.x+dx,z=plot.z+dz;
    seat.position.set(x,bed(x,z),z);
    plant.position.set(plot.x+3.7,bed(plot.x+3.7,plot.z+1),plot.z+1);
    field.position.copy(plant.position);
    plant.scale.y=.14+.017*purse.crop;
  },
  reset(){seasonTime=0}
});

// Four independent trim layers. The scale model shares the outdoor meshes.
const trimNames=['屋顶','小径','围栏','花境'];
const finishes=[['原木','风车','钟楼'],['草地','石板','红砖'],['敞开','白栅','青篱'],['留白','蔷薇','星菊']];
field('facade',0,80);
field('suite',0,2);
const readTrim=n=>trimNames.map((_,i)=>floor(n/3**i)%3);
const seasonIndex=day=>floor((day-1)/3);
const gardenSeason=()=>seasonIndex(townDay())%4;
const seasonName=()=>['春芽','盛夏','金秋','冬霜'][gardenSeason()];
const trims=[];
function craftTrim(i,n){
  const g=batch(),oak=0x713b25,gilt=0xfbc25a,white=0xffebc1,red=0xba4438,sea=0x235869;
  const h=(x,z)=>bed(plot.x+x,plot.z+z)-bed(plot.x,plot.z);
  if(!i){
    if(n===1){
      for(let j=0;j<4;j++){
        const a=.44+j*PI/2,u=sin(a),v=cos(a);
        g.rod([0,3.69,2.56],[u*1.22,3.69+v*1.22,2.56],.05,oak);
        for(let k=1;k<=4;k++){
          const l=.25+k*.23;
          const blade=(d,w)=>[u*d+v*w,3.69+v*d-u*w,2.58];
          g.face(blade(l-.22,0),blade(l,0),blade(l,.31*l),blade(l-.22,.31*(l-.22)),k===4?red:white);
        }
      }
      g.orb(0,3.69,2.65,.22,.22,.17,gilt);
      for(const s of [-1,1])for(let j=0;j<10;j++)
        g.orb((.18+j*.29)*s,4.59-j*.19,2.45,.165,.17,.11,j%2?red:white);
    }else{
      g.lathe(0,4,0,[[0,.84],[1.46,.84],[1.54,1.06],[1.71,1.06],[2.85,.11]],8,sea);
      for(const y of [4.79,5.5,5.7])g.lathe(0,y,0,[[0,.91],[.087,.91]],8,gilt);
      g.orb(0,5.14,.82,.35,.35,.06,white);
      for(const p of [[.16,5.23,.9],[0,5.4,.9]])g.rod([0,5.14,.9],p,.028,oak);
      g.orb(0,6.86,0,.16,.21,.16,gilt);
      g.face([0,6.87,0],[0,6.35,0],[1.23,6.57,0],null,red);
    }
  }else if(i===1){
    for(let j=0;j<10;j++)for(let k=-1;k<=1;k++){
      const z=3.04+j*.32,x=k*.51+.24*sin(j*.44);
      g.box(x,h(x,z)-.09,z,.485,.36,.308,n===1?[0xb2b1a2,0xe3d1ad,0xab9586][(j+k+3)%3]:j%3?0xba5d3b:0xe79e64);
    }
  }else if(i===2){
    for(const s of [-1,1])for(let j=0;j<8;j++){
      const x=s*(1.32+j*.42),z=5.77,y=h(x,z),c=n===1?white:sea;
      g.box(x,y+.36,z,.22,1.22,.16,c);
      g.lathe(x,y+.96,z,[[0,.19],[.22,0]],4,n===1?red:gilt);
      if(j)for(const a of [.36,.78])g.rod([x,y+a,z],[x-s*.42,h(x-s*.42,z)+a,z],.079,c);
    }
  }else if(i===3){
    for(const s of [-1,1])for(let j=0;j<27;j++){
      const x=s*(1.27+j*.113),z=6.15+.135*cos(j*4),y=h(x,z),l=.84+.21*sin(j*2.4);
      g.rod([x,y-.2,z],[x,y+l,z],.024,0x406330);
      g.orb(x,y+.32,z,.19,.39,.18,[j%2?0x57853b:0x376448,0x287960,0x926532,0x94a8ad][gardenSeason()],0,6);
      for(let k=0;k<5;k++)g.orb(x+.12*cos(k*1.257),y+l+.116*sin(k*1.257),z+.08,.099,.108,.09,[n===1?j%2?0xff847f:red:j%2?white:0xac98ff,n===1?0xff5273:0x5d9dff,j%2?0xffad25:0xdb5424,j%2?white:0xcdeeff][gardenSeason()],0,5);
      g.orb(x,y+l,z+.136,.066,.069,.068,gilt,0,5);
    }
  }else{
    for(const s of [-1,1]){
      const x=s*1.11,z=5.76,y=h(x,z);
      g.box(x,y+.44,z,.19,1.4,.19,oak);
      g.lathe(x,y+1,z,[[0,.21],[.1,.27],[.55,.22],[.57,.31],[.82,.04]],8,sea);
      g.orb(x,y+1.34,z,.31,.31,.31,n===1?white:0xffba34,n===1?0:18);
      if(n===2)for(let j=1;j<=3;j++)g.box(x,y+1.18+j*.074,z+.298,.13,.04,.04,0xfff596,0,18);
    }
    if(n===2)for(const s of [-1,1])for(const j of [-1,1])for(const k of [-1,1])
      g.box(s*1.56+j*.175,1.55+k*.23,2.107,.29,.4,.04,0xffad43,0,18);
  }
  return g.geometry();
}
function dressHouse(parent,pool,choices,visible){
  pool.forEach(m=>m.visible=false);
  if(!visible)return;
  for(let i=0;i<5;i++){
    const n=i===4?(choices.some(Boolean)?1+Number(dusk):0):choices[i];
    if(!n)continue;
    if(parent===scene&&i>=2&&abs(camera.position.z-plot.z-5.86)<1.27&&
      camera.position.y<bed(camera.position.x,camera.position.z)+2.46)continue;
    const k=i*3+n+(i===3?15*gardenSeason():0);
    const m=pool[k]??=object(parent,trims[k]??=craftTrim(i,n));
    m.position.set(plot.x,bed(plot.x,plot.z),plot.z);m.visible=true;
  }
}
const outdoor=[];
events.push({draw(){
  if(!purse.facade&&!outdoor.length)return;
  const show=purse.facade&&purse.cabin&&distanceTo(plot)<34;
  if(show||outdoor.active)dressHouse(scene,outdoor,readTrim(purse.facade),show);
  outdoor.active=show;
}});

const keepsake={x:plot.x,z:plot.z+5};
const lifeGoals=[[1,12,50],[1,4,10],[1,10,30],[1,2,4],[1,2,3]];
const lifeScore=i=>[purse.harvests,marks(purse.goldFish),purse.fame,marks(purse.fairBook),purse.volumes][i];
const bellRank=i=>lifeGoals[i].filter(n=>lifeScore(i)>=n).length;
const bellCount=()=>lifeGoals.reduce((v,_,i)=>v+bellRank(i),0);
function lifeBells(){
  spread(villageHome,'群岛人生 · '+bellCount()+'/15');
  if(purse.cabin)entry('去纪念门',()=>travel(()=>{arrive(plot.x,plot.z+7);pitch=.17;return null}),'on');
  note('从左到右，铜、银、金各一阶。十五阶集齐，门上开出金冠。');
  lifeGoals.forEach((row,i)=>{
    const r=bellRank(i);
    guildCard(['丰收次数','金尾鱼种','村庄人气','四季灯印','岁时册卷数'][i]+'　'+lifeScore(i),['未点亮','铜铃','银铃','金铃'][r]+(r<3?' · 下一阶 '+row[r]:' · 已圆满'));
  });
}
const pendants=lifeGoals.map((_,i)=>({x:plot.x+(i-2)*.66,z:keepsake.z}));
let chimeAt=-8;
events.push({draw(){
  const on=purse.cabin&&distanceTo(keepsake)<24;
  if(!on&&!keepsake.active)return;
  keepsake.active=on;
  if(on&&(!keepsake.ranks||abs(s.time-keepsake.tick)>.4)){
    keepsake.tick=s.time;
    keepsake.ranks=pendants.map((_,i)=>bellRank(i));
    keepsake.total=keepsake.ranks.reduce((a,b)=>a+b,0);
  }
  const top=on&&keepsake.total===15;
  decorate(keepsake,on?260+Number(top):0,()=>{
    const g=batch(),oak=0x8e4525;
    for(const d of [-1,1]){
      g.box(d*1.72,1.25,0,.2,3.94,.2,oak);
      g.box(d*1.72,2.8,0,.27,.24,.26,0xffbd52);
    }
    g.box(0,3,0,4,.19,.29,oak);
    g.box(0,3.17,0,4.26,.17,.58,0x287476);
    if(top)for(let n=-3;n<=3;n++)g.orb(n*.22,3.32,0,.16,.58-abs(n)*.11,.14,0xffb829,18);
    return g.mesh(scene);
  });
  pendants.forEach((a,i)=>{
    const r=keepsake.ranks[i];
    const m=decorate(a,on?270+4*i+r:0,()=>{
      const g=batch();
      g.rod([0,0,0],[0,-.42,0],.022,0x783325);
      g.orb(0,-.35,0,.078,.078,.078,0xffad47);
      if(r){
        g.lathe(0,-.74,0,[[0,.24],[.09,.19],[.3,.15],[.38,0]],12,[0,0xcd7338,0xc2ecff,0xffbf22][r]);
        g.orb(0,-.78,0,.08,.09,.08,0x844421);
        const ribbon=[0x77bf42,0x35bbdf,0xff7231,0xed405d,0xa178ee][i];
        g.box(0,-.99,0,.14,.29,.025,ribbon);
        for(let h=0;h<r;h++)g.box(0,-.92-.07*h,.016,.11,.025,.01,0xffefb2);
      }
      return g.mesh(scene);
    });
    if(m){
      m.position.y=bed(keepsake.x,keepsake.z)+3;
      m.rotation.z=sin(s.time*4+i)*(.08+.5*clamp(1-(s.time-chimeAt)/2,0,1));
    }
  });
  if(on&&distanceTo(keepsake)<1.24&&!trip&&!s.air){
    if(!keepsake.inside&&keepsake.total){
      chimeAt=s.time;ringBell(min(3,floor(keepsake.total/5)));
    }
    keepsake.inside=true;
  }else keepsake.inside=false;
  if(!on)keepsake.ranks=null;
}});
