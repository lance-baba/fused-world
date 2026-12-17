field('bond',0,5);field('along',0,1);field('sniff',0,40);
item('truffle','松露',13);
let pal,footprint=null;
const petMeadow={x:-7,z:53};
const petHome={x:plot.x+2,z:plot.z+3.4};
const friendship=chapter('森林伙伴','小杏 · 栗团 · 蓝哨',()=>{
  companionTabs();
  if(petPage)return petRecord(petPage);
  const known=purse.bond>=3;
  const card=document.createElement('div');card.className='deerCard';
  card.innerHTML='<svg viewBox="0 0 80 72" aria-hidden="true"><path fill="#955033" d="M27 34Q4 32 2 9Q19 7 32 25M53 34Q76 32 78 9Q61 7 48 25"/><path fill="#d99350" d="M16 36Q16 11 40 11T64 36Q62 63 40 68Q18 63 16 36"/><path fill="#ffe4b1" d="M18 31Q34 35 37 48H43Q46 35 62 31Q65 58 40 68Q15 58 18 31"/><path fill="#302833" d="M33 50Q40 47 47 50Q40 64 33 50"/><g fill="#302833"><circle cx="26" cy="38" r="4"/><circle cx="54" cy="38" r="4"/></g><path stroke="#ffe5b4" stroke-width="4" d="M40 21v1m-7 4v1m14-1v1"/></svg><div>小杏　'+ '♥'.repeat(purse.bond)+'♡'.repeat(5-purse.bond)+'<small>'+(known?(purse.along?'同行中':'在小院')+' · 默契 '+purse.lessons+' 趟'+(purse.talent?' · '+talents[purse.talent-1].slice(0,2):''):'启程坡的幼鹿')+'</small></div>';
  el('entries').append(card);
  if(!known){
    note('不要跑。靠近幼鹿，伸手让它闻一闻，再喂两颗红果。');
    entry('去草坡见小杏',()=>travel(meetPal),'on');
  }else{
    pageGroups(['同行','本领','训练手记'])(()=>{
      if(purse.along&&!trip){
        entry('默契训练 · 第 '+(purse.lessons+1)+' 趟',()=>travel(()=>followScent(true)),'on');
        entry('让小杏寻踪',()=>travel(followScent));
      }
      note((purse.along?'正在同行':'正在小院等你')+'。每同行 '+(purse.bond===5?24:40)/(joined(1)?2:1)+' 米自动收好一份松露。水下与高空会暂时分开。');
      partyControl(0);
      if(!trip&&pal?.mesh.visible&&distanceTo(pal)<2.6)entry('轻抚小杏',()=>{backToWorld();gesture('pet',pal)});
      if(purse.bond<5)entry('分享红果 · 亲密度 +1',()=>{
        if(!pal?.mesh.visible||distanceTo(pal)>4)return again('先靠近小杏');
        trade({berry:-1},'小杏蹭了蹭你的手',{bond:purse.bond+1});
      });
    },()=>{
      note('已掌握 '+min(3,purse.lessons)+' / 3 项 · 同行时启用一项');
      talents.forEach((v,i)=>{
        if(purse.lessons>i)entry(v,()=>trade({},'同行本领已更换',{talent:i+1}),purse.talent===i+1?'on':'');
        else note('第 '+(i+1)+' 趟训练解锁 · '+v.split(' · ')[0]);
      });
      if(purse.talent&&purse.talent<=purse.lessons){
        const i=purse.talent-1,j=[0,2,1][i],bit=1<<i;
        note(['每卷首次撤回不计步','每处采到一颗精选红果','低空平冲延长到 1.85 秒'][i]+' · 激活对应本领时生效');
        if(purse.charms&bit)note('已镶嵌 · '+jewels[j]);
        else entry('镶嵌'+jewels[j]+' ×1 · 强化'+talents[i].slice(0,2),()=>{
          if(!(purse.charms&bit))trade({['gem'+j]:-1},'小杏戴上了新的坠饰',{charms:purse.charms|bit});
        });
      }
    },()=>{
      note('寻踪 '+purse.trails+' 次 · 紧跟足迹。停在小杏身边等片刻，再交互辨认。第三次起双份松露。');
      note('默契 '+purse.lessons+' 趟 · 无误 '+purse.flawless+' 趟。记动作顺序，点头回短哨，竖耳回长哨。答对后跟它慢走，按足迹守候。前三趟各学一项本领，同行时选一项。');
    });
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
      if(!exchange(purse.bond?{berry:-1}:{},{bond:purse.bond+1,along:+(purse.bond===2&&!purse.escorts)}))return message('需要一颗红果');
      gesture('pet',pal);ringBell(1);
      if(purse.bond>=3){stopTrip();message(purse.along?'小杏加入了旅途 · 轻点它互动':'小杏在小院等你')}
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
      if(purse.sniff>=(purse.bond===5?24:40)/(joined(1)?2:1))exchange({truffle:1},{sniff:0});
    }
  },
  draw(dt){
    if(tour===3&&tourFruit&&purse.bond<3&&!trip){
      if(!pal)recallPet(s.x-1,s.z-2);
      const gap=distanceTo(tourFruit),lead=min(1,3/max(.1,gap));
      pal.home.x=mix(s.x,tourFruit.x,lead)-1;pal.home.z=mix(s.z,tourFruit.z,lead);
      pal.dam=pal.home;pal.shy=false;pal.update(s,dt);return;
    }
    const taming=trip?.id===friendship||purse.bond<3&&distanceTo(petMeadow)<13,walking=purse.bond>=3&&purse.along;
    const home=taming?petMeadow:petHome;
    if(s.swimming||s.glide||abs(s.y-pawGround(s.x,s.z))>4||!taming&&!walking&&(purse.bond<3||distanceTo(home)>28)){
      pal?.hide();return;
    }
    if(!pal||!walking&&hypot(pal.home.x-home.x,pal.home.z-home.z)>1)recallPet(home.x,home.z);
    if(walking&&!trip?.scent&&distanceTo(pal)>13){
      const x=s.x-1.8*sin(s.face),z=s.z+1.8*cos(s.face);
      if(pawGround(x,z)>.5&&!cabinWall(x,z))recallPet(x,z);
      else{pal.hide();return}
    }
    if(walking){pal.home.x=s.x;pal.home.z=s.z}
    pal.dam=walking?(trip?.scent||farmDuty(0,pal,dt)||s):null;pal.shy=taming&&!trip?.scent;
    if(!trip?.scent)pal.update(s,dt);
  },
  reset(){pal?.hide();footprint=null}
});

field('trails');field('lessons');field('flawless');field('talent',0,3);field('charms',0,7);
function charm(n){return palGift(n)&&!!(purse.charms&1<<(n-1))}
const talents=['认土 · 星盘标出宝藏所在列','拾果 · 采红果时多一颗','迎风 · 野外掠地蓄风快四成'];
function palGift(n){return purse.along&&purse.talent===n&&purse.lessons>=n}
let tracks;
function followScent(school=false){
  if(!purse.along||!pal?.mesh.visible||distanceTo(pal)>5||s.swimming||s.air)return message('到陆地上靠近小杏');
  const path=[],r=sequence(45+purse.trails*713+(school?97*(purse.lessons+1):0));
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
  // A response is only accepted once, after the whole gesture is visible.
  // Taking off too early loses the call, never the training already completed.
  if(school){
    const a=Math.atan2(pal.x-s.x,s.z-pal.z);
    yaw=a+(sin(yaw-a)<0?-1:1)*clamp(1.15/max(1,distanceTo(pal)),.42,1.1);pitch=.36;
  }
  let listening=school,watch=0,answer=0,miss=0;
  const calls=school?path.map((v,j)=>Array.from({length:min(4,1+j+floor(purse.lessons/2))},()=>r()<.5?1:2)):[];
  const quiet=()=>pal.mesh.visible&&!s.running&&!s.air&&!s.swimming&&distanceTo(pal)<3.7;
  const beat=()=>floor(watch/.94)-1;
  const respond=()=>listening&&quiet()&&beat()>=calls[i].length;
  function whistle(n){
    if(!respond())return;
    ringBell(n);
    if(n!==calls[i][answer]){
      watch=answer=0;miss++;message('小杏歪了歪头 · 再听一次');return;
    }
    if(++answer===calls[i].length){
      listening=false;watch=answer=pal.signal=0;message('跟上小杏 · 足迹旁稍候');
    }
  }
  const near=()=>!s.air&&!s.swimming&&!s.running&&distanceTo(path[i])<2&&pal.mesh.visible&&distanceTo(pal)<3;
  return {id:friendship,timed:true,path,get scent(){return listening?pal:path[i]},
    alt(){if(respond())return ['长哨 · 竖耳',()=>whistle(2)]},
    hud(){
      if(school){
        label('goal','默契 '+(i+1)+'/3 · '+(miss?'重听 '+miss:'无误'));
        if(listening){
          const j=beat(),seq=calls[i];
          pointTo(pal,respond()?'回应 '+(answer+1)+'/'+seq.length:'看小杏');
          fieldRibbon(!quiet()?'慢走靠近小杏':j<0?'点头短哨 · 竖耳长哨':respond()?'按刚才的顺序吹哨':'第 '+(j+1)+' 拍 · '+(seq[j]===1?'点头':'竖耳'));
          return respond()?'短哨 · 点头':'';
        }
        fieldRibbon(near()?'等它嗅完足迹':'沿足迹慢走 · 不要跑');
        pointTo(pal,'跟上小杏');
      }else{
      label('goal','寻踪 '+(i+1)+'/3 · '+Math.ceil(left)+' 秒');
      pointTo(path[i],near()?'守候':s.running?'放慢脚步':'跟上小杏');
      }
      if(near()&&wait>=.7)return i===2?'挖出松露':'辨认足印';
      return '';
    },
    draw(){
      const a=path[i],v=i?path[i-1]:pal,angle=Math.atan2(a.x-v.x,v.z-a.z);
      tracks.forEach((m,j)=>{
        const x=a.x-.5*j*sin(angle),z=a.z+.5*j*cos(angle);
        m.visible=!listening&&distanceTo(a)<5+purse.bond;m.rotation.y=-angle;
        m.position.set(x,bed(x,z)+.036,z);
      });
    },
    step(dt){
      if(listening){
        if(quiet())watch+=dt;
        else watch=answer=0;
        pal.signal=calls[i][beat()]||0;
      }
      gait+=dt;
      if(gait>=1/30){pal.dam=this.scent;pal.shy=false;pal.update(s,gait);gait=0}
      if(!school)left-=dt;
      wait=!listening&&near()?wait+dt:0;
      if(left<0||!purse.along||s.swimming||distanceTo(path[i])>23){stopTrip();message('气味散了 · 可以再试')}
    },
    act(){
      if(listening)return whistle(1);
      if(!near()||wait<.7)return;
      if(i<2){wait=0;i++;listening=school;sound.cue('grass');return}
      if(school){
        const lessons=purse.lessons+1;
        if(!exchange({truffle:1,coins:miss?0:6},{lessons,flawless:purse.flawless+(miss?0:1),bond:min(5,purse.bond+1),
          talent:lessons===1?1:purse.talent,sniff:0}))return message('腾一格再挖');
        stopTrip();ringBell(2);showBook(friendship,'松露 ×1'+(miss?'':' · 无误 +6 币')+(lessons<=3?' · 学会'+talents[lessons-1].slice(0,2):''));return;
      }
      const count=purse.trails>=2?2:1;
      if(!exchange({truffle:count},{bond:min(5,purse.bond+1),trails:purse.trails+1,sniff:0}))return message('需 '+count+' 格空位');
      stopTrip();ringBell(2);message('松露 ×'+count+' · 寻踪 '+purse.trails+' 次');
    },
    stop(){if(school){pal.signal=0;foldRibbon()}tracks.forEach(m=>m.visible=false)}
  };
}
