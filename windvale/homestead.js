item('seed','麦种',1);item('wheat','金麦',4);
field('cabin',0,1);field('seat',0,3);field('crop',0,61);
field('harvests');
const plot={x:-13,z:19};
let estate,seasonTime=0;
const villageHome=chapter('风铃小屋','建造 · 耕种',()=>{
  const near=distanceTo(plot)<10;
  entry('回到小院',()=>travel(()=>{
    arrive(plot.x,plot.z+6.5);
    return {id:villageHome,hud(){label('goal','风铃小屋');pointTo(plot,'小院');return distanceTo(plot)<10?'打理小院':''},
      act(){if(distanceTo(plot)<10)showBook(villageHome)}};
  }),'on');
  note('物资　'+stock());
  if(!near){note('到小院后可动工。木料可在行囊采购或采集。');return}
  if(!purse.cabin){
    entry('搭建木屋 · 2 木 + 1 砂',()=>{
      if(!exchange({wood:-2,sand:-1},{cabin:1}))return again('需要两份香杉木与一份晶砂');
      if(cabinWall(s.x,s.z))arrive(plot.x,plot.z+3.42);
      again('木屋落成');
    });
    if(purse.wood<2||!purse.sand){
      entry('去林间采集',()=>travel(gather));
      entry('去集市补料',()=>showBook(stallsBook));
    }
    return;
  }
  if((!trip||trip.id===villageHome)&&!s.air&&!s.swimming)entry('进屋 · 家具与做客',()=>travel(openLoft),'on');
  entry('布置庭院 · 花箱和藏品',()=>yardPage());
  entry('去东侧田畦 · 轮作',()=>{if(trip)stopTrip();pointWalk(plots[0],'北畦')});
  entry('整理仓箱',()=>{storage=true;packType=0;showBook(-2)});
  if(!purse.seat)entry('制作长椅 · 1 木',()=>trade({wood:-1},'已放在廊前',{seat:1}));
  else entry('挪动长椅 · '+['廊前','西窗','田边'][purse.seat-1],()=>trade({},'换个角度看看',{seat:1+purse.seat%3}));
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
