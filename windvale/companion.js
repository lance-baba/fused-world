field('bond',0,5);field('along',0,1);field('sniff',0,40);
item('truffle','松露',13);
let pal,footprint=null;
const petMeadow={x:-7,z:53};
const petHome={x:plot.x+2,z:plot.z+3.4};
const friendship=chapter('森林伙伴','幼鹿 · 觅食',()=>{
  const known=purse.bond>=3;
  note('小杏　'+ '♥'.repeat(purse.bond)+'♡'.repeat(5-purse.bond));
  if(!known){
    note('不要跑。靠近幼鹿，伸手让它闻一闻，再喂两颗红果。');
    entry('去草坡见小杏',()=>travel(meetPal),'on');
  }else{
    note((purse.along?'正在同行':'正在小院等你')+'。每同行 '+(purse.bond===5?24:40)+' 米寻一次松露。水下与高空会暂时分开。');
    entry(purse.along?'回小院等我':'一起出发',()=>trade({},'小杏听见了你的口哨',{along:1-purse.along}),'on');
    if(purse.bond<5)entry('分享红果 · 亲密度 +1',()=>{
      if(!pal?.mesh.visible||distanceTo(pal)>4)return again('先靠近小杏');
      trade({berry:-1},'小杏蹭了蹭你的手',{bond:purse.bond+1});
    });
    note('嗅探足迹 '+purse.sniff+' 米');
  }
});
function recallPet(x,z){
  pal??=makeDeer(scene,x,z,.54,PI*.82,false,397);
  pal.title='小杏';pal.partner=true;pal.home.x=x;pal.home.z=z;
  pal.recall(x,z);pal.hide();
}
function meetPal(local=false){
  if(!local){
  arrive(petMeadow.x+1.35,petMeadow.z+4.6);
  recallPet(petMeadow.x,petMeadow.z);
  }
  const calm=()=>pal.mode!=='flee'&&!s.running&&!s.air&&distanceTo(pal)<2.6;
  return {id:friendship,
    hud(){
      label('goal','小杏　'+purse.bond+' / 3');pointTo(pal,pal.mode==='flee'?'受惊了':'轻轻走');
      return calm()?purse.bond?'喂红果':'轻抚':'';
    },
    act(){
      if(!calm())return;
      if(!exchange(purse.bond?{berry:-1}:{},{bond:purse.bond+1,along:+(purse.bond===2)}))return message('需要一颗红果');
      ringBell(1);
      if(purse.along){stopTrip();message('小杏加入了旅途')}
      else message(purse.bond===1?'小杏放松下来了':'它还想吃一颗');
    }
  };
}
events.push({
  step(){
    if(!purse.along||purse.bond<3||!pal||s.air||s.swimming||distanceTo(pal)>5){footprint=null;return}
    if(!footprint)footprint={x:s.x,z:s.z};
    const d=distanceTo(footprint);
    if(d>2){footprint=null;return}
    if(d>=1){
      footprint.x=s.x;footprint.z=s.z;
      purse.sniff=min(40,purse.sniff+1);
      if(purse.sniff>=(purse.bond===5?24:40)&&exchange({truffle:1},{sniff:0}))message('小杏找到了松露');
    }
  },
  draw(dt){
    const taming=trip?.id===friendship||purse.bond<3&&distanceTo(petMeadow)<13,walking=purse.bond>=3&&purse.along;
    const home=taming?petMeadow:petHome;
    if(s.swimming||s.glide||abs(s.y-bed(s.x,s.z))>4||!taming&&!walking&&(purse.bond<3||distanceTo(home)>28)){
      pal?.hide();return;
    }
    if(!pal||!walking&&hypot(pal.home.x-home.x,pal.home.z-home.z)>1)recallPet(home.x,home.z);
    if(walking&&distanceTo(pal)>13){
      const x=s.x-1.8*sin(s.face),z=s.z+1.8*cos(s.face);
      if(bed(x,z)>.5&&!cabinWall(x,z))recallPet(x,z);
      else{pal.hide();return}
    }
    if(walking){pal.home.x=s.x;pal.home.z=s.z}
    pal.dam=walking?s:null;pal.shy=taming;
    pal.update(s,dt);
  },
  reset(){pal?.hide();footprint=null}
});
