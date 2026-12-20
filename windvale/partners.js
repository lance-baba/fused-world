// The original deer keeps its save fields. Bit 1 is the rabbit, bit 2 the bird.
const dens=[null,{x:-19,z:34,title:'栗团',food:'berry',coat:'雪栗',gift:'pie'},
  {x:-6,z:8,title:'蓝哨',food:'bait',coat:'霞羽',gift:'grill'}];
const petNames=['小杏','栗团','蓝哨'],friends=[null,null,null];
for(const k of ['metPets','escorts','jobs','sharedDish','petCoats'])field(k,0,3);
for(const [k,n] of Object.entries({hareKinds:7,hareStops:15,hareSprint:1,scoutKind:3,birdCatch:4095,birdFree:4095,birdStar:1}))field(k,0,n);
let petPage=0,trailTime=0,trailKinds=0;
function marks(n){let count=0;while(n){n&=n-1;count++}return count}
function heart(i){
  if(!i)return purse.bond;
  if(!(purse.metPets&i))return 0;
  return 1+Number(!!(purse.sharedDish&i))+(i===1?
    Number(purse.hareKinds===7)+Number(marks(purse.hareStops)>=2)+purse.hareSprint:
    Number(marks(purse.birdCatch)>=3)+Number(marks(purse.birdFree)>=2)+purse.birdStar);
}
function closer(i,old){
  const n=heart(i);
  return n>old?' · '+petNames[i]+' ♥'+n+' '+['','','新本领','可结伴','本领强化','异色'][n]:'';
}
function joined(i){return i?!!(purse.escorts&i):!!purse.along}
function team(){return [0,1,2].filter(joined)}
function onDuty(i){return joined(i)&&!!(purse.jobs&i)&&heart(i)>=2}
function bornRare(i){return !!purse.islandSeed&&((purse.islandSeed>>>(i*5))&7)===0}
function rareCoat(i){return bornRare(i)!==!!(purse.petCoats&i)}
function cleanParty(){
  purse.escorts&=purse.metPets;
  if(team().length>1){
    if(heart(0)<3)purse.along=0;
    for(const i of [1,2])if(heart(i)<3)purse.escorts&=~i;
    if(team().length>2)purse.escorts=1;
  }
  for(const i of [1,2])if(heart(i)<5&&!bornRare(i))purse.petCoats&=~i;
}
function partySet(i,add=false,live=false){
  if(trip||heart(i)<(i?1:3))return;
  const old=team(),out=joined(i);
  if(add&&(out||old.length!==1||heart(old[0])<3||heart(i)<3))return;
  const keep=add||out;
  const along=i?(keep?purse.along:0):Number(!out);
  const escorts=(keep?purse.escorts:0)^i;
  if(!exchange({},{along,escorts}))return;
  if(!(escorts&1))trailTime=trailKinds=0;
  footprint=null;
  (live?message:again)(out?petNames[i]+'回小院了':team().map(k=>petNames[k]).join('和')+'一起出发');
}
function partyControl(i){
  if(trip)return;
  const active=team();
  if(joined(i)){
    entry('回小院等我',()=>partySet(i));
  }else{
    entry(active.length?'只带'+petNames[i]+'出发':'一起出发',()=>partySet(i),'on');
    if(active.length===1&&heart(active[0])>=3&&heart(i)>=3)
      entry('和'+petNames[active[0]]+'结伴',()=>partySet(i,true),'on');
  }
}
function companionTabs(){
  const row=document.createElement('div');row.className='satTabs partitions';
  el('entries').append(row);
  petNames.forEach((name,i)=>packButton(row,name+(joined(i)?' ◆':''),()=>seePet(i),petPage===i));
}
function seePet(i){petPage=i;showBook(friendship)}
function meetWild(i){
  const a=dens[i],f=friends[i];
  if(heart(i)||trip||!hereAt(a)||!f?.mesh.visible||s.running||f.trust<1)return;
  if(purse[a.food]<=prime(a.food)){
    const hint='需要普通'+items[a.food].name+' ×1';
    return el('panel').hidden?message(hint):again(hint);
  }
  const extra={metPets:purse.metPets|i};
  if(!purse.along&&!purse.escorts)extra.escorts=i;
  if(exchange({[a.food]:-1},extra)){
    if(fieldTarget?.companion===i)fieldTarget=null;
    ringBell(2);petPage=i;
    showBook(friendship,a.title+'记住了你'+(joined(i)?' · 正在同行':' · 可选择带它出发'));
  }
}
function wildAction(options){
  for(const i of [1,2]){
    const f=friends[i],a=dens[i];
    if(purse.metPets&i||!f?.mesh.visible||!hereAt(a))continue;
    const label=f.trust<1?'停步等'+a.title:'给'+a.title+items[a.food].name;
    const slot=fieldTarget?.companion===i?0:options.length;
    options.splice(slot,0,[label,()=>f.trust<1?message('在它身边停一秒'):meetWild(i)]);
  }
}
function petRecord(i){
  const a=dens[i],rabbit=i===1,n=heart(i),treat=a.gift;
  const card=document.createElement('div');card.className='deerCard';
  const rare=rareCoat(i)&&purse.islandSeed;
  const face=rabbit?
    '<path fill="'+(rare?'#fffefa':'#c67c47')+'" d="M23 41Q-1 -13 21 6Q31 14 34 36H43Q52 -9 65 5Q72 12 56 41A29 22 0 1 1 23 41"/><path stroke="#f4ad95" stroke-width="5" stroke-linecap="round" d="M24 29 17 12M52 29 60 12"/><ellipse cx="39" cy="60" rx="16" ry="9" fill="white"/><path fill="#c47972" d="M33 55H45L39 61Z"/>':
    '<circle cx="40" cy="39" r="31" fill="'+(rare?'#bb5872':'#267c93')+'"/><ellipse cx="40" cy="53" rx="25" ry="18" fill="#ffe9b9"/><path fill="#e68c38" d="M24 47 40 39 56 47 40 58Z"/>';
  const y=rabbit?49:34;
  card.innerHTML='<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="38" fill="#c2d7bd"/>'+face+
    [24,55].map(x=>'<circle cx="'+x+'" cy="'+y+'" r="5" fill="#302738"/><circle cx="'+(x+1)+'" cy="'+(y-2)+'" r="1.6" fill="white"/>').join('')+
    '</svg><div>'+a.title+'　'+'♥'.repeat(n)+'♡'.repeat(5-n)+'<small>'+(rabbit?'棉尾兔 · 胆小，爱翻草丛':'翠鸟 · 好奇，总盯着水面')+'</small></div>';
  el('entries').append(card);
  if(!n){
    note((rabbit?'村南草坡':'青岚湖南岸')+'。慢慢靠近，停一秒。轻点它或在这里送一份普通'+items[a.food].name+'。精选会留在背包。');
    if(hereAt(a)&&friends[i]?.mesh.visible){
      const ready=friends[i].trust>=1;
      entry(ready?'给'+a.title+items[a.food].name:'回到身边停一秒',()=>ready?meetWild(i):backToWorld(),'on');
    }else if(!trip)entry('去找'+a.title+' · 指路',()=>pointWalk({...a,companion:i},a.title),'on');
    entry('去集市备料',()=>showBook(stallsBook));return;
  }
  const tasks=rabbit?[
    ['采齐木、砂、红果',marks(purse.hareKinds),3],['送特产到不同货栈',marks(purse.hareStops),2],
    ['45 秒内采齐三种物资',purse.hareSprint,1]]:
    [['钓到不同鱼种',marks(purse.birdCatch),3],['亲手放流不同鱼种',marks(purse.birdFree),2],['钓到精选鱼',purse.birdStar,1]];
  const jobs=rabbit?['寻物 · '+(n>=4?12:8)+' 米内找物，采集多一件','驮货 · 每条商路每天首件多卖 '+(n>=4?5:3)+' 币']:
    ['探水 · 等鱼时间缩短 '+(n>=4?40:25)+'%','护线 · 每竿替你化解一次断线'];
  pageGroups(['同行','培养','搭档'])(()=>{
    partyControl(i);
    note((joined(i)?'同行中':'在小院')+' · 两心解锁第二项本领，四心强化本领。');
    for(const [k,title] of jobs.entries()){
      const button=entry(title,()=>{if(!trip&&(!k||heart(i)>=2))trade({},'已换本领',{jobs:k?purse.jobs|i:purse.jobs&~i})},
        !!(purse.jobs&i)===!!k?'on':'');
      button.disabled=!!trip||k===1&&n<2;
    }
    if(rabbit&&!(purse.jobs&1)){
      const row=document.createElement('div');row.className='yard';el('entries').append(row);
      ['就近','找木','找果','找砂'].forEach((v,k)=>packButton(row,v,()=>trade({},'栗团记住气味了',{scoutKind:k}),purse.scoutKind===k));
    }
    if(!rabbit&&!(purse.jobs&2))note('蓝哨俯身时准备，等浮漂沉下再提竿。');
    if(!rabbit&&purse.jobs&2)note(n>=4?'护线后会多留一段松弛的鱼线。':'冲刺时也能护线。');
  },()=>{
    note('带着'+a.title+'一起完成，每项加一心。');
    if(rabbit&&trailTime>0&&!purse.hareSprint)note('还剩 '+Math.ceil(trailTime)+' 秒 · 缺'+keysOfPatch.filter((_,k)=>!(trailKinds>>k&1)).map(k=>items[k].name).join('、'));
    for(const [goal,value,need] of tasks)note((value>=need?'✓ ':'◇ ')+goal+'　'+min(value,need)+' / '+need);
    if(purse.sharedDish&i)note('✓ 一起吃过'+items[treat].name);
    else entry('分享'+items[treat].name+' ×1　持有 '+purse[treat],()=>{
      if(!joined(i)||!friends[i]?.mesh.visible||distanceTo(friends[i])>4)return again('在陆地上靠近同行伙伴');
      if(!(purse.sharedDish&i))trade({[treat]:-1},a.title+'很喜欢这道菜',{sharedDish:purse.sharedDish|i});
    }).disabled=!!trip;
    if(n===5||bornRare(i))entry((rare?'✓ '+a.coat:'原色')+' · 换颜色',()=>{
      if(!trip)trade({},'换上了另一种颜色',{petCoats:purse.petCoats^i});
    }).disabled=!!trip;
    else note('满心解锁异色「'+a.coat+'」');
  },()=>{
    note('双方都达到三心后，先选一只出发，再选另一只结伴。最多两只。');
    for(const [code,desc] of [[1,'小杏 × 栗团 · 找松露只需一半路程'],[2,'小杏 × 蓝哨 · 放流带回一份麦香饵'],[3,'栗团 × 蓝哨 · 钓起精选鱼另得一份鱼干']]){
      note((team().length===2&&purse.escorts===code?'✓ ':'◇ ')+desc);
    }
    note('当前同行　'+(team().map(k=>petNames[k]).join('、')||'独行'));
  });
}

// One skinned batch for each visible animal. Both plumages are cached on demand.
const petSkins=[],yards=[null,...[-1.3,1.3].map(dx=>({x:petHome.x+dx,z:petHome.z}))];
function littleRig(i,rare,stage=scene){
  const {root,part,finish}=animalRig(stage),bird=i===2,sides=[-1,1];
  const fur=bird?(rare?0xba4661:0x167d95):(rare?0xe2e5de:0xb9683d);
  const dark=bird?(rare?0x742653:0x14385f):(rare?0x817d93:0x703720);
  const cream=0xffedca,glint=bird?(rare?0xffcf7b:0x63ede1):0xffceb1;
  const body=part(root,0,0,0,b=>{
    b.orb(0,0,.034,.206,.216,.303,fur,3,11);
    b.orb(0,-.051,-.061,.19,.174,.218,bird?0xf1a24a:cream,3,10);
    if(bird){
      for(const h of [-1,0,1])b.rod([0,.04,.22],[h*.08,.121,.51],.069,dark,.028,6,3);
      b.orb(0,.115,.19,.105,.093,.168,glint,3,8);
    }else{
      b.orb(0,.057,.311,.104,.097,.111,cream,3,9);
      b.ring(0,.078,-.17,.204,.024,0x2f8878,3,14);
      b.orb(0,-.028,-.271,.043,.053,.041,0xfcca50,4,7);
    }
  });
  const head=part(body,0,.155,-.17,b=>{
    b.orb(0,0,0,.196,.195,.188,fur,3,12);
    b.orb(0,-.047,-.066,.182,.129,.148,cream,3,10);
    if(bird){
      b.rod([0,.011,-.142],[0,-.023,-.461],.068,0x372f40,.002,7,3);
      b.rod([0,-.043,-.15],[0,-.021,-.414],.038,0xec732b,.003,6,3);
      for(let j=-2;j<=2;j++)b.rod([j*.035,.164,-.04],[j*.054,.201,.14],.03,glint,.006,5,3);
    }else{
      b.orb(0,-.032,-.223,.025,.019,.017,0xc96256,3,7);
      for(const h of sides)for(let j=-1;j<=1;j++)b.rod([h*.05,-.055,-.21],[h*.234,-.053+.033*j,-.204],.003,cream,.001,4);
    }
    for(const h of sides){
      if(bird)b.orb(h*.143,.011,-.049,.058,.064,.107,dark,3,9);
      b.orb(h*.133,.016,-.135,.036,.043,.033,0x201a28,3,9);
      b.orb(h*.134,.028,-.166,.011,.011,.009,ivory,4,6);
      b.orb(h*.145,-.037,-.123,.027,.012,.021,bird?glint:0xf49978,3,6);
    }
  });
  const limbs=sides.map(h=>{
    const blade=part(bird?body:head,h*(bird?.15:.08),bird?.09:.121,0,b=>{
      if(bird){
        b.orb(.135*h,0,.048,.21,.071,.173,fur,3,8);
        for(let j=0;j<6;j++){
          const u=.592-j*j*.011,z=.012+.052*j;
          b.rod([.185*h,0,z-.083],[u*h,-.035,z],.058,j<2?glint:dark,.013,6,3);
        }
      }else{
        b.lathe(0,0,0,[[0,.04],[.16,.072,.047],[.302,.051,.034],[.35,.01]],9,fur,3);
        b.lathe(0,0,-.03,[[.052,.013],[.187,.045,.027],[.311,.004]],8,0xed9686,3);
      }
    });
    const leg=part(body,.125*h,-.047,.119,b=>{
      if(!bird)b.orb(0,-.056,.012,.111,.139,.133,fur,3,9);
      b.orb(0,-.186,-.069,.063,.046,.146,bird?0xf58938:cream,3,8);
    });
    const paw=bird?null:part(body,.081*h,-.117,-.117,b=>b.orb(0,-.091,-.036,.043,.072,.083,cream,3,8));
    return {h,blade,paw,leg};
  });
  const {mesh,skin}=finish(1.5);
  const shade=object(stage,new THREE.PlaneGeometry(1.02,1.23),material('animalShade',{transparent:true,depthWrite:false,forceSinglePass:true}));
  const f={i,mesh,title:petNames[i]+(rare?' · '+dens[i].coat:''),size:1,face:PI,trust:0,
    hide(){mesh.visible=shade.visible=false;f.trust=0;f.hop=0;f.seek=null}};
  f.pose=(t,lift,tilt,watch,indoor=false)=>{
    const flight=indoor&&bird?lift:1;
    const beat=sin(t*30),nod=watch?.35+.24*sin(t*8):.07*sin(t*2.8);
    body.rotation.x=tilt;head.rotation.set(-nod,.19*sin(1.8*t),.11*sin(3*t));
    for(const {h,blade,leg,paw} of limbs){
      blade.rotation.z=bird?h*(.16+beat*.92)*flight:-h*(.27+.1*sin(t*3+h));
      if(bird)blade.rotation.y=-h*1.36*(1-flight);
      blade.rotation.x=bird?.18:.18+lift*.86+.091*sin(t*5+h);
      leg.rotation.x=bird?-.84*flight:-lift*.94;
      if(paw)paw.rotation.x=.24+lift*.77;
    }
    mesh.position.set(f.x,f.y,f.z);mesh.rotation.y=-f.face;
    const ground=indoor?0:bed(f.x,f.z);
    shade.visible=ground>.05;shade.position.set(f.x,ground+.048,f.z);
    shade.scale.setScalar(bird?.42:.9-lift*.31);
    skin();
  };
  f.hide();return f;
}
function rabbitLand(x,z,from){
  const h=bed(x,z);
  return h>.16&&abs(h-from)<1.16&&!cabinWall(x,z)&&!barriers.some(b=>b.bottom!==Infinity&&abs(x-b.x)<b.r+.2&&hypot(x-b.x,z-b.z)<b.r+.2);
}
function clearHop(f,x,z,y,d){
  const steps=Math.ceil(d/.34);
  for(let k=1;k<=steps;k++){
    const u=mix(f.x,x,k/steps),v=mix(f.z,z,k/steps);
    if(!rabbitLand(u,v,y))return false;
    y=bed(u,v);
  }
  return true;
}
function seekPatch(){
  let best,d=heart(1)>=4?12:8;
  for(const a of nearbyPatches()){
    if(purse.regrow[a.id]||purse.scoutKind&&a.kind!==keysOfPatch[purse.scoutKind-1])continue;
    const gap=distanceTo(a);
    if(gap<d&&abs(s.y-a.y)<3.5){best=a;d=gap}
  }
  return best;
}
function stepFriend(i,dt){
  const bird=i===2,active=joined(i),wild=!(purse.metPets&i),a=dens[i];
  const home=wild?a:yards[i];
  let f=friends[i];
  if(!active&&distanceTo(home)>10||s.swimming||s.glide||abs(s.y-bed(s.x,s.z))>4||atShop()||inGrotto()){
    if(f?.mesh.visible)f.hide();
    return;
  }
  if(!purse.islandSeed)ensureIsland();
  const rare=rareCoat(i),slot=i*2+Number(rare),rig=petSkins[slot]??=littleRig(i,rare);
  if(f!==rig){f?.hide();friends[i]=f=rig}
  const t=s.time,gap=distanceTo(home);
  if(!f.mesh.visible||f.active!==active||active&&distanceTo(f)>14){
    f.hide();f.active=active;f.scan=0;
    f.x=active?s.x+(bird?-1:1)*cos(s.face):home.x;
    f.z=active?s.z+(bird?-1:1)*sin(s.face):home.z;
    if(active&&!bird&&!rabbitLand(f.x,f.z,s.y)){f.x=s.x;f.z=s.z}
    f.y=bed(f.x,f.z)+(bird?1.72:.28);f.mesh.visible=true;
  }
  const shy=wild&&gap<4&&s.running;
  let x=home.x,z=home.z;
  if(active){
    const side=bird?-1.05:1.14;
    x=s.x+side*cos(s.face)-.8*sin(s.face);z=s.z+side*sin(s.face)+.8*cos(s.face);
  }else if(shy){x+=.9;z-=1}
  const duty=active&&farmDuty(i,f,dt);
  if(duty){x=duty.x;z=duty.z}
  if(bird){
    const diving=active&&s.fishing&&tackle?.[1].visible;
    const float=diving?tackle[1].position:null;
    const warn=float&&trip?.swoop;
    if(float){x=float.x-1.08*cos(s.face);z=float.z-1.08*sin(s.face)}
    const y=max(bed(x,z)+.6,float?float.y+(warn?.39:.91):active?s.y+1.47:bed(x,z)+(shy?2.65:1.72))+.106*sin(t*4);
    const speed=1-exp(-dt*(float?6:4));
    const d=hypot(x-f.x,z-f.z);
    f.face=steer(f.face,bearing(f,d>.45?{x,z}:float||s),dt*8);
    f.x=mix(f.x,x,speed);f.z=mix(f.z,z,speed);f.y=max(bed(f.x,f.z)+.52,mix(f.y,y,speed));
    f.pose(t,0,warn?-.58:-.18*min(1,d),diving);return;
  }
  if(active){
    const lead=s.motion*(1.1+.56*s.gait);
    x+=lead*sin(s.face);z-=lead*cos(s.face);
  }
  if(active&&!duty&&!trip&&!s.running&&!onDuty(1)){
    if(t>=f.scan){f.seek=seekPatch();f.scan=t+.38}
    const near=f.seek;
    if(near&&!purse.regrow[near.id]&&(s.motion<.25||distanceTo(near)<5&&cos(bearing(s,near)-s.face)>.3)){
      x=near.x+.34;z=near.z+.4;
    }
  }else f.seek=null;
  const d=hypot(x-f.x,z-f.z),h=bed(f.x,f.z);
  if(!f.hop&&d>.57){
    const heading=bearing(f,{x,z}),dist=min(d,active?1.52+.47*s.gait:.85);
    for(const angle of [0,.64,-.64,1.33,-1.33]){
      const u=f.x+dist*sin(heading+angle),v=f.z-dist*cos(heading+angle);
      if(!clearHop(f,u,v,h,dist))continue;
      const end=bed(u,v);
      const span=active?max(abs(h-end)*.093,clamp(.32-.058*d-.042*s.gait,.16,.32)):.33;
      Object.assign(f,{hop:.001,span,sx:f.x,sz:f.z,ex:u,ez:v,start:h,end,heading:heading+angle});
      break;
    }
  }
  let lift=0,pitch=0;
  if(f.hop){
    const u=min(1,f.hop+dt/f.span);
    f.x=mix(f.sx,f.ex,u);f.z=mix(f.sz,f.ez,u);
    lift=4*u*(1-u);pitch=.35*sin(TAU*u);
    f.y=.28+max(bed(f.x,f.z),mix(f.start,f.end,u)+.224*lift);
    f.face=steer(f.face,f.heading,dt*12);f.hop=u===1?0:u;
  }else{
    f.y=h+.28+.008*sin(t*4);f.face=steer(f.face,bearing(f,f.seek||s),dt*4);
  }
  f.pose(t,lift,pitch,!!f.seek&&d<1);
}
events.push({
  draw(dt){for(const i of [1,2])stepFriend(i,min(.15,dt))},
  step(dt){
    if(trailTime>0&&(trailTime-=dt)<=0)trailKinds=0;
    for(const i of [1,2]){
      const f=friends[i];
      if(!(purse.metPets&i)&&f?.mesh.visible)f.trust=s.motion<.1&&!s.running&&hereAt(dens[i])?min(1.2,f.trust+dt):0;
    }
  },
  reset(){petPage=trailTime=trailKinds=0;for(const f of friends)f?.hide()}
});
