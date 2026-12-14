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
    note('寻踪 '+purse.trails+' 次 · 紧跟足迹。停在小杏身边等片刻，再交互辨认。第三次起双份松露。');
    if(purse.along&&!trip)entry('让小杏寻踪',()=>travel(followScent));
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
    if(trip?.scent||!purse.along||purse.bond<3||!pal||s.air||s.swimming||distanceTo(pal)>5){footprint=null;return}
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
    pal.dam=walking?(trip?.scent||s):null;pal.shy=taming&&!trip?.scent;
    if(!trip?.scent)pal.update(s,dt);
  },
  reset(){pal?.hide();footprint=null}
});

field('trails');
let tracks;
function followScent(){
  if(!purse.along||!pal?.mesh.visible||distanceTo(pal)>5||s.swimming||s.air)return message('到陆地上靠近小杏');
  const path=[],r=sequence(45+purse.trails*713);
  let a=s;
  // A short walkable corridor matters more than the nearest radial sample.
  for(let j=0;j<3;j++){
    const phase=r()*TAU;
    for(let i=0;i<20;i++){
      const u=phase+i*2.4,v={x:a.x+6*sin(u),z:a.z-6*cos(u),scent:true};
      if(distanceTo(v)<4+j*2||path.some(b=>hypot(v.x-b.x,v.z-b.z)<4))continue;
      let y=bed(a.x,a.z),good=true;
      for(let k=1;k<=6;k++){
        const x=mix(a.x,v.x,k/6),z=mix(a.z,v.z,k/6),h=bed(x,z);
        if(h<.7||abs(h-y)>.64||cabinWall(x,z)||barriers.some(b=>hypot(b.x-x,b.z-z)<b.r+1)){good=false;break}
        y=h;
      }
      if(good){path.push(v);a=v;break}
    }
  }
  if(path.length<3){message('气味散了 · 到启程坡开阔处试试');return}
  notice=0;
  if(!tracks){
    const g=batch();
    for(const j of [-1,1]){
      g.orb(.09*j,.05,0,.075,.035,.16,0xffe781);
      g.orb(.12*j,.05,.19,.044,.028,.049,0xffe781);
    }
    const geo=g.geometry();tracks=[0,1,2,3].map(()=>object(scene,geo));
  }
  let gait=0,i=0,left=36+6*(purse.bond-3),wait=0;
  const near=()=>!s.air&&!s.swimming&&!s.running&&distanceTo(path[i])<2&&pal.mesh.visible&&distanceTo(pal)<3;
  return {id:friendship,timed:true,path,get scent(){return path[i]},
    hud(){
      label('goal','寻踪 '+(i+1)+'/3 · '+Math.ceil(left)+' 秒');
      pointTo(path[i],near()?'守候':s.running?'放慢脚步':'跟上小杏');
      if(near()&&wait>=.7)return i===2?'挖出松露':'辨认足印';
      return '';
    },
    draw(){
      const a=path[i],v=i?path[i-1]:pal,angle=Math.atan2(a.x-v.x,v.z-a.z);
      tracks.forEach((m,j)=>{
        const x=a.x-.5*j*sin(angle),z=a.z+.5*j*cos(angle);
        m.visible=distanceTo(a)<5+purse.bond;m.rotation.y=-angle;
        m.position.set(x,bed(x,z)+.036,z);
      });
    },
    step(dt){
      gait+=dt;
      if(gait>=1/30){pal.dam=path[i];pal.shy=false;pal.update(s,gait);gait=0}
      left-=dt;wait=near()?wait+dt:0;
      if(left<0||!purse.along||s.swimming||distanceTo(path[i])>23){stopTrip();message('气味散了 · 可以再试')}
    },
    act(){
      if(!near()||wait<.7)return;
      if(i<2){wait=0;i++;sound.cue('grass');return}
      const count=purse.trails>=2?2:1;
      if(!exchange({truffle:count},{bond:min(5,purse.bond+1),trails:purse.trails+1,sniff:0}))return message('需 '+count+' 格空位');
      stopTrip();ringBell(2);message('松露 ×'+count+' · 寻踪 '+purse.trails+' 次');
    },
    stop(){tracks.forEach(m=>m.visible=false)}
  };
}
