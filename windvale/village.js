// A four-minute local day. Travel is measured along the path in decimetres.
// Only simulation ticks advance the ledger, never wall time or render passes.
const lodge={x:-5.4,z:25.82,title:'松帆驿'},periods=['早市','午市','巡访','晚归'];
const locals=[
  {title:'清梨',job:'育苗人',dest:'东田',pay:'berry',gift:'seed',fine:'wheat',bit:1,
   road:[[-5.97,18.45],[-5.87,21.32],[-4.91,23.3],[-4.58,25.24],[-5.91,23.65],[-8.4,22.53],[-11.66,22.79],[-14.75,22.74]],stop:3},
  {title:'汐生',job:'摆渡人',dest:'渡口',pay:'wood',gift:'bait',fine:'pearl',bit:2,
   road:[[-12.76,9.37],[-12.83,13.24],[-14.77,14.3],[-16.42,15.5],[-16.29,17.9],[-16.28,20.31],[-15.5,21.37],[-15.85,22.61],[-14.03,23.08],[-10.71,23.11],[-8.27,24.31],[-6.32,25.21]],stop:11}
];
const laneTime=2400;
field('townTick',0,864000000);
field('guestDay');
field('sunClock',0,1);
field('soundings',0,1);field('oiled',0,1);field('dinners');field('lastDinner');field('courses',0,31,v=>[1,2,4,8,16].includes(v)?v:0);
for(const a of locals){
  const k=a.bit;
  field('help'+k);field('errand'+k,0,4);field('since'+k);field('trust'+k,0,9);
  field('stride'+k,0,4096);field('labour'+k,0,50);
}
field('rainEnd',0,864001000);
const runoff=()=>purse.rainEnd>purse.townTick;
function rainCycle(){
  if(shower){
    purse.rainEnd=purse.townTick+900;
    if(purse.cabin&&purse.townTick%20===0)for(let i=0;i<6;i++){
      const end='ripe'+i,wet='tend'+i;
      if(openBed(i)&&purse['sown'+i]&&!purse[wet]&&purse[end]>purse.townTick){
        purse[wet]=1;purse[end]=max(0,purse[end]-100);
      }
    }
  }else if(purse.rainEnd===purse.townTick+899&&!trip&&!s.diving)message('雨歇 · 瀑上溪流有翡翠鳜');
}
let villageRemainder=0,shower=false;
function townDay(){return floor(purse.townTick/laneTime)+1}
function watchIndex(){return floor(purse.townTick/600)%4}
// Keep paid loads on the courier until arrival. Supper consumes both lots
// together, never on opening a panel or advancing the calendar offline.
for(const id of ['cargoMask','counterMask','innDish'])field(id,0,3);
for(const id of ['soldGrain','soldFish','innDay','heldloaf','heldsoup','heldgrill','localTrade','innRank','traderDay'])field(id);
const kitchenHand={phase:0,face:PI,glance:0,land:0,bank:0,ring:0};
const innGuest={...kitchenHand,serving:true,x:lodge.x+1.36,z:lodge.z+1.94,face:0};
const guestOpen=()=>purse.innRank>=5&&watchIndex()===3&&!shower;
const dishOf=()=>dishes[[0,0,2,4][purse.innDish]];
function supplyKey(a){
  if(shower||watchIndex()>1||a.guest||a.visit||jobState(a)||promised(a)||
     (purse.cargoMask|purse.counterMask)&a.bit||purse[a.bit===1?'soldGrain':'soldFish']===townDay())return;
  if(a.bit===1)return purse.wheat>prime('wheat')?'wheat':null;
  return fishList.find(k=>purse[k]>prime(k));
}
function heldDish(){
  return purse['held'+dishOf()]?dishOf():['loaf','soup','grill'].find(k=>purse['held'+k]);
}
function innActions(options,a){
  if(guestOpen()&&purse.townTick%600>=40&&hereAt(innGuest)&&purse.traderDay!==townDay()){
    const k=dishOf();
    if(purse[k]>prime(k))options.unshift(['行商收'+items[k].name+' +'+(items[k].value+9),()=>{
      if(guestOpen()&&purse.townTick%600>=40&&hereAt(innGuest)&&purse.traderDay!==townDay()&&purse[k]>prime(k)&&
        exchange({[k]:-1,coins:items[k].value+9},{traderDay:townDay()})){
        ringBell(3);message('行商带走了松帆驿的招牌菜');
      }
    }]);
  }
  if(hereAt(lodge)&&heldDish()){
    const k=heldDish(),key='held'+k;
    options.unshift(['盛一份 · '+items[k].name,()=>{
      if(!hereAt(lodge)||!purse[key])return;
      if(!exchange({[k]:1},{[key]:purse[key]-1}))return message('腾出一格，饭菜替你留着');
      ringBell(2);message('收好'+items[k].name+'，路上吃');
    }]);
  }
  if(!a)return;
  const k=supplyKey(a);
  if(!k)return;
  const pay=items[k].value+2+min(3,purse.innRank)+(gardenSeason()%2===a.bit-1?3:0);
  options.unshift(['供货 · '+items[k].name+' +'+pay,()=>{
    if(!hereAt(a)||supplyKey(a)!==k)return;
    if(!exchange({[k]:-1,coins:pay},{cargoMask:purse.cargoMask|a.bit,[a.bit===1?'soldGrain':'soldFish']:townDay()}))return;
    gesture('give',a);a.greet=0;chooseVisit(a);ringBell(1);message(a.title+' · 一起去松帆驿吧，今晚加菜！');
  }]);
}
// Conversations stay in the live world. Only an explicit request opens the ledger.
let streetTalk,windSteps,steamPlume,nextSimmer=0;
const groveLift={x:-38,z:-68.8,y:3.37,title:'林庭 · 金色风阶'};
function endStreet(){
  if(!streetTalk)return;
  const {node,restore}=streetTalk;
  streetTalk=null;
  if(restore)restore();else node.remove();
}
function stayClose(){
  return streetTalk&&!paused&&!photo&&(streetTalk.near?streetTalk.near():hereAt(streetTalk.a));
}
// Short nonverbal calls share the effects bus. No sample loads or audio
// graph in the frame loop. Each source releases its nodes after its tail.
let replyAfter=0,petReply=null,salute,projected;
function nearTone(a,hz,end,level,span,delay=0){
  const c=sound?.context;
  if(!c||!sound.enabled.effects||c.state!=='running'||s.diving||trip||paused||photo)return;
  const d=distanceTo(a),volume=level*(1-sstepGL(1,7,d));
  if(volume<.001)return;
  const start=c.currentTime+delay,o=c.createOscillator(),g=c.createGain(),pan=c.createStereoPanner();
  pan.pan.value=clamp(((a.x-s.x)*cos(yaw)+(a.z-s.z)*sin(yaw))/max(1,d),-.85,.85);
  o.type=hz<120?'triangle':'sine';
  o.frequency.setValueAtTime(hz,start);o.frequency.exponentialRampToValueAtTime(end,start+span);
  g.gain.setValueAtTime(.0001,start);g.gain.linearRampToValueAtTime(volume,start+.022);
  g.gain.exponentialRampToValueAtTime(.0001,start+span);
  o.connect(g);g.connect(pan);pan.connect(sound.output);
  o.onended=()=>{pan.disconnect();g.disconnect();o.disconnect()};
  o.start(start);o.stop(start+span+.01);
}
function neighbourCall(a){
  const pitch=a.bit===1?312:205;
  nearTone(a,pitch,pitch*1.32,.067,.21);
  nearTone(a,pitch*1.26,pitch*.94,.057,.29,.135);
  nearTone(a,pitch*2.52,pitch*1.88,.016,.21,.14);
}
function callFriend(i,f){
  if(petReply||s.time<replyAfter)return;
  replyAfter=s.time+2;
  s.face=bearing(s,f);s.ring=1;
  nearTone(s,965,1440,.042,.23);
  nearTone(s,1318,1120,.031,.24,.16);
  petReply={i,f,at:s.time+.53};
}
function answerable(a){
  return !paused&&!trip&&!photo&&!shower&&!s.air&&!s.swimming&&!s.climb&&!streetTalk&&
    known(a)&&!a.speed&&!a.visit&&!a.guest&&!tradeBeat&&!jobState(a)&&abs(a.y-s.y)<1.95;
}
function respond(a){
  if(!a||!answerable(a)||distanceTo(a)>5.6||s.time<a.nextReply)return;
  s.face=bearing(s,a);s.ring=1;
  a.replyAt=s.time+.22;a.nextReply=s.time+12;
  salute.hidden=true;
}
function responseHud(){
  let best=null,r=5.6;
  for(const a of locals){
    if(!a.noticed||s.time<a.nextReply||!answerable(a))continue;
    const d=distanceTo(a);
    if(d>2.72&&d<r){best=a;r=d}
  }
  if(!best){if(salute&&!salute.hidden)salute.hidden=true;return}
  // Only probe a nearby, eligible person. Reuse the camera's building
  // bounds, with a short cache to avoid a second camera sweep every frame.
  if(!(s.time<best.probeUntil)){
    const eye=camera.position,dx=eye.x-best.x,dz=eye.z-best.z,dy=eye.y-best.y-1.63;
    const span=max(.01,hypot(dx,dy,dz));
    best.obscured=viewRange(span,best.x,best.y+1.63,best.z,dx/span,dy/span,dz/span,.04)<span-.24;
    best.probeUntil=s.time+.16;
  }
  if(best.obscured){if(salute)salute.hidden=true;return}
  projected??=new THREE.Vector3();
  const p=projected.set(best.x,best.y+2.2,best.z).project(camera);
  if(abs(p.x)>.68||abs(p.y)>.62||abs(p.z)>1){if(salute)salute.hidden=true;return}
  if(!salute){
    salute=document.createElement('button');salute.id='salute';
    salute.style.cssText='position:fixed;transform:translate(-50%,-100%);border-radius:24px;min-height:44px;padding:0 14px;background:#123236da;border:1px solid #edcf8ea6;color:#fff0c4;font-size:14px;pointer-events:auto;z-index:5';
    el('hud').append(salute);
    salute.onclick=()=>respond(salute.person);
  }
  if(salute.person!==best){salute.person=best;salute.textContent='招呼 · '+best.title}
  salute.hidden=false;
  salute.style.left=(50+50*p.x)+'%';salute.style.top=(50-50*p.y)+'%';
}
function petMoment(i){
  const f=i?friends[i]:pal;
  if(f?.mesh.visible&&joined(i)&&distanceTo(f)>2.68)return callFriend(i,f);
  if(!f?.mesh.visible||distanceTo(f)>2.68)return message('再靠近'+petNames[i]+'一点');
  if(!joined(i))return seePet(i);
  gesture('pet',f);
  streetLine(f,petNames[i]+'　'+(i===2?'歪着头望向你。':i?'在你身边停下来。':'凑过来让你摸摸。'),choice=>{
    choice('呼唤',()=>callFriend(i,f));
    choice('再摸摸',()=>gesture('pet',f));
    choice('回家等我',()=>{if(joined(i))partySet(i,false,true)});
    choice('伙伴手册',()=>seePet(i),'petDetails');
  },()=>!trip&&joined(i)&&f.mesh.visible&&!s.air&&!s.swimming&&distanceTo(f)<2.75);
}
function streetLine(a,text,custom,near){
  endStreet();
  const node=document.createElement('div'),line=document.createElement('div');
  node.id='streetLine';
  node.style.cssText='position:fixed;z-index:18;left:50%;transform:translateX(-50%);top:18%;width:min(94vw,440px);text-align:center;pointer-events:none;color:#fff7d6;font:600 15px/1.6 system-ui;text-shadow:0 2px 5px #102c31,0 0 3px #092122';
  line.style.cssText='padding:5px 18px;background:linear-gradient(90deg,transparent,#112b31b8 16% 84%,transparent)';
  line.textContent=text||a.title+'　'+(a===lodge?seasonLine():localStory(a));
  node.append(line);document.body.append(node);
  streetTalk={node,a,near,until:s.time+12};
  function choice(text,fn,id){
    const b=document.createElement('button');b.textContent=text;
    if(id)b.id=id;
    b.style.cssText='pointer-events:auto;min-height:43px;margin:5px 3px;padding:0 13px;border:1px solid #e9d9a677;border-radius:23px;background:#123436e6;color:#fff2ca;font-size:14px';
    b.onclick=()=>{if(streetTalk?.node!==node)return;const ok=stayClose();endStreet();if(ok)fn()};
    node.append(b);
  }
  if(custom)return custom(choice);
  if(a===lodge){
    const parcel=locals.find(jobReady);
    if(parcel)choice('取'+parcel.title+'的回礼',()=>{
      const {k,n}=goodsFor(parcel);
      if(jobReady(parcel)&&exchange({[k]:n},{['errand'+parcel.bit]:0,['trust'+parcel.bit]:min(9,known(parcel)+1)})){
        ringBell(1);message(items[k].name+' ×'+n);
      }else message('腾出背包后再来吧');
    });
    choice('去风阶',()=>{fieldTarget={...groveLift};message('往西北穿过秘径，到林庭乘风')});
    choice('村讯与晚餐',()=>showBook(-4));
  }else{
    a.greet=1.8;
    if(!jobState(a)&&!(purse.cargoMask&a.bit)&&purse['since'+a.bit]!==townDay())
      choice('托付'+items[a.pay].name,()=>purse[a.pay]?dispatchLocal(a):message('还缺一份'+items[a.pay].name));
    if(known(a)&&!jobState(a)&&!purse['promise'+a.bit]&&purse['metDay'+a.bit]!==townDay()){
      const pay=a.bit===1?'wheat':'wood';
      if(purse[pay])choice('用'+items[pay].name+'约明早',()=>{
        if(!purse['promise'+a.bit]&&!jobState(a)&&purse['metDay'+a.bit]!==townDay()&&
          exchange({[pay]:-1},{['promise'+a.bit]:1,['metDay'+a.bit]:townDay()})){
          ringBell(1);message(a.title+' · 明早松帆驿见！');
        }
      });
    }
    choice('约定与委托',()=>talkTo(a),'streetDetails');
    choice('再见',()=>{a.greet=1.4});
  }
}
function seasonLine(){
  const fish=gardenSeason()%2===1;
  return ['春日麦香','夏夜鲜鱼','秋收新麦','冬日鱼汤'][gardenSeason()]+' · 今天收'+(fish?'鲜鱼':'金麦')+'多付 3 风币。';
}
function canRide(){
  return !trip&&!s.air&&!s.swimming&&!s.climb&&hypot(s.x+38,s.z+68.8,s.y-3.37)<2.49;
}
function takeLift(){
  if(!canRide())return;
  stopTrail();forgetRoute();fieldTarget=null;followLetter=false;pace=false;
  s.draft={time:0,x:s.x,z:s.z};s.air=s.glide=true;s.vy=16;s.energy=1;exhausted=false;
  ringBell(2);message('松开摇杆，顺风飞往云樱台');
}
function cloudStepArt(){
  const show=abs(s.x+38)<39&&abs(s.z+68.8)<42&&s.depth<1;
  if(!show){if(windSteps)windSteps.visible=false;return}
  if(!windSteps){
    const g=batch();
    for(let j=0;j<15;j++){
      const z=-69.5-j*.61,h=3.46+.38*j+.04*j*j,x=-38-.015*j*j;
      g.box(x,h,z,1.58,.055,.28,0xeeb353);
      for(const side of [-1,1])g.orb(x+side*.81,h+.06,z,.067,.09,.067,0xfff6ba,0,5);
    }
    windSteps=g.mesh(scene);
  }
  windSteps.visible=true;windSteps.position.y=.07*sin(2*s.time);
}
function simmer(near){
  const live=near&&kitchenHand.rig?.mesh.visible;
  if(!live){if(steamPlume)steamPlume.visible=false;return}
  if(!steamPlume){
    const g=batch();
    for(let k=-1;k<=1;k++){
      const w=i=>[k*.098+.041*sin(i*.57+k),i*.052,.025*cos(i*.42+k)];
      for(let i=0;i<12;i++)g.rod(w(i),w(i+1),.011+.004*sin(i*.46),0xffe7ba,.011+.004*sin((i+1)*.46),4);
    }
    steamPlume=g.mesh(scene);
  }
  steamPlume.visible=true;steamPlume.rotation.y=.65*sin(s.time*2);steamPlume.scale.y=.83+.18*sin(s.time*3);
  steamPlume.position.set(lodge.x,bed(lodge.x,lodge.z)+1.17+.084*sin(s.time*5),lodge.z+.35);
  if(s.time<nextSimmer||distanceTo(lodge)>7)return;
  nextSimmer=s.time+1.65;
  const ctx=sound.context;
  if(!ctx||!sound.enabled.effects||ctx.state!=='running')return;
  for(let i=0;i<5;i++){
    const o=ctx.createOscillator(),g=ctx.createGain(),at=ctx.currentTime+i*.068+i*i*.016;
    o.frequency.setValueAtTime(240+60*sin(i+s.time),at);
    o.frequency.exponentialRampToValueAtTime(480+40*i,at+.066);
    g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(.021*(1-distanceTo(lodge)/7),at+.012);
    g.gain.exponentialRampToValueAtTime(.0001,at+.083);
    o.connect(g);g.connect(sound.output);o.start(at);o.stop(at+.09);
  }
}

field('kitchenDay');field('servings',0,4);field('covers');
function innStep(){
  // The kitchen makes a separate small batch for customers. Reserved meals
  // in the player's basket can never be consumed by an NPC.
  if(watchIndex()===3&&!shower&&supperBeat>=40&&purse.kitchenDay!==townDay()&&
     (sharedDay===townDay()||purse.counterMask||purse.innRank)){
    purse.kitchenDay=townDay();purse.servings=purse.counterMask===3?4:2;
  }
  if(purse.servings&&purse.kitchenDay===townDay()&&!shower&&watchIndex()===3&&
     supperBeat>=180&&supperBeat%60===0){
    purse.servings--;purse.covers++;
    if(!trip&&distanceTo(lodge)<6)sound.cue('wood');
    return true;
  }
  let changed=false;
  for(const a of locals)if(purse.cargoMask&a.bit&&a.position===a.shelter&&!a.speed&&!a.guest&&!a.visit){
    purse.cargoMask^=a.bit;purse.counterMask|=a.bit;changed=true;
    if(!trip&&distanceTo(lodge)<10)message(a.title+'把'+(a.bit===1?'麦子':'鲜鱼')+'送到了灶边');
  }
  if(!shower&&purse.counterMask&&!purse.cargoMask&&supperBeat>=40&&purse.innDay!==townDay()){
    purse.innDay=townDay();purse.innDish=purse.counterMask;purse.counterMask=0;
    purse.innRank+=purse.innDish===3?2:1;
    purse['held'+dishOf()]+=purse.innDish===3?2:1;
    if(!trip&&distanceTo(lodge)<14){ringBell(3);message('开饭啦 · '+items[dishOf()].name+'，来桌边盛一份')}
    changed=true;
  }
  return changed;
}
function innArt(near,dt){
  const t=purse.townTick%600;
  const cooking=near&&!!(purse.counterMask||sharedDay===townDay()&&watchIndex()===2&&!shower);
  for(const a of [kitchenHand,innGuest]){
    const cook=a===kitchenHand;
    const active=cook?cooking:near&&guestOpen();
    if(active&&!a.rig)a.rig=makeTraveller(scene,bed,cook?1:2,false,!cook,cook);
    if(!a.rig)continue;
    a.rig.mesh.visible=!!active;
    if(!active){a.rig.contact.visible=false;continue}
    if(cook){
      a.x=lodge.x;a.z=lodge.z-.24;a.work=.94;
    }else{
      const eating=purse.kitchenDay===townDay()&&supperBeat>134&&supperBeat<341;
      if(eating&&!a.bowl){
        const g=batch();
        g.lathe(0,0,0,[[0,.074],[.117,.16],[.12,0]],10,ivory);
        g.orb(0,.122,0,.139,.024,.139,0xef9d47);
        a.bowl=g.mesh(a.rig.mesh);
      }
      const sip=eating?.5-.5*cos(TAU*(supperBeat-134)/60):0;
      if(a.bowl){a.bowl.visible=eating;a.bowl.position.set(0,.9+.38*sip,-.38+.16*sip)}
      a.carry=+eating;a.trayW=.15;a.trayY=1+.38*sip;a.trayZ=.38-.16*sip;
      a.x=lodge.x+1.36+max(0,40-t)*.083;
      a.motion=t<40?.83:0;a.phase=t*.42;a.face=t<40?-PI/2:0;
      a.wave=t>=40&&t<64?.65*sin((t-40)*PI/24):0;
    }
    a.y=bed(a.x,a.z);a.time=s.time;if(cook)a.motion=0;a.rig.pose(a,dt);
  }
}
function busyMarket(){return purse.innRank||purse.counterMask||purse.suppers||purse.tables||purse.orders||purse.shipments}
function jobState(a){return purse['errand'+a.bit]}
function jobReady(a){return jobState(a)>=3}
function known(a){return purse['trust'+a.bit]}
function lanternTime(){
  if(!purse.sunClock)return;
  dusk=watchIndex()===3;
  label('dusk',dusk?'切换白昼':'切换黄昏');
}
function locateLocal(a,n){
  const d=a.distances,points=a.road;
  let i=1;
  while(i<d.length-1&&n>d[i])i++;
  const u=clamp((n-d[i-1])/(d[i]-d[i-1]),0,1);
  a.x=mix(points[i-1][0],points[i][0],u);
  a.z=mix(points[i-1][1],points[i][1],u);
  a.y=bed(a.x,a.z);
}
let tradeBeat=0,sharedDay=0,supperBeat=0;
function startVillage(){
  replyAfter=0;petReply=null;if(salute)salute.hidden=true;
  endStreet();nextSimmer=0;tradeBeat=supperBeat=0;sharedDay=purse.localTrade;
  villageRemainder=0;shower=false;dinnerSong=-30;
  for(const a of locals){
    const d=[0];
    a.road.forEach(([x,z],i)=>{
      if(!i)return;
      const [u,v]=a.road[i-1];
      d.push(d[i-1]+Math.round(10*hypot(x-u,z-v,bed(x,z)-bed(u,v))));
    });
    a.distances=d;
    a.shelter=d[a.stop];a.market=d[7];
    const n=a.position=purse['stride'+a.bit]=min(d.at(-1),purse['stride'+a.bit]);
    locateLocal(a,n);
    Object.assign(a,{oldX:a.x,oldZ:a.z,oldY:a.y,bank:0,land:0,ring:0,phase:0,motion:0,
      probeUntil:0,noticed:false,helloAfter:0,nextReply:0,replyAt:0,hello:0,foot:0,guest:0,task:null,invited:0,visit:0,work:0,face:PI,glance:0,wave:0,heading:PI,speed:0,greet:0,chatting:false,phaseName:'',last:-1});
    chooseVisit(a);
  }
  lanternTime();
}
for(const k of [1,2]){
  field('promise'+k,0,2);field('metDay'+k,0,360001);field('kept'+k,0,15);
}
const promised=a=>purse['promise'+a.bit]&&purse['metDay'+a.bit]<townDay();
function promisePage(a,direct=false){
  const k=a.bit,day='metDay'+k,key='promise'+k,log='kept'+k,n=purse[key],mask=purse[log];
  if(!known(a))return;
  const labels=k===1?['留种','烤面包']:['编饵笼','捞雾珠'];
  const pay=k===1?'wheat':'wood';
  const goods=k===1?['seed','loaf']:['bait','pearl'];
  const tales=k===1?['我娘出海前，总在窗台留一把麦穗。','她说，肯分一半的人，明春就有邻居。','汐生小时候，总偷拿麦粒喂鱼。','今年我也想替渡口留一畦。']:
    ['我爹教我认潮，先教我听木板响。','从前夜里迷航，全靠东田窗前那点灯。','清梨送的麦子，引来第一群鱼。','等她家麦熟，我去接她娘回来。'];
  if(!direct)note(tales[min(3,marks(mask))]+'　四季之约 '+marks(mask)+'/4');
  if(n){
    if(!promised(a)||a.position!==a.shelter)return note(labels[n-1]+' · '+(promised(a)?'到松帆驿见':'明早带到松帆驿'));
    const id=goods[n-1],count=n===1?4:1,next=mask|1<<gardenSeason();
    const take=()=>{
      if(!hereAt(a)||!promised(a)||a.position!==a.shelter)return;
      if(!exchange({[id]:count,...next===15&&mask!==15?{gem0:1}:{}},{[key]:0,[log]:next,[day]:townDay(),['trust'+k]:min(9,known(a)+1)}))return talkTo(a,'腾出背包再来，我替你留着');
      if(!direct)backToWorld();gesture('fruit',a);ringBell(2);message(a.title+' · '+(next===15&&mask!==15?'四季之约 · '+items.gem0.name:items[id].name+' ×'+count));
    };
    if(direct)return take();
    entry('收下'+items[id].name+' ×'+count,take,'on');
  }else if(purse[day]!==townDay()&&!jobState(a)){
    labels.forEach((label,i)=>entry(label+' · '+items[pay].name+' ×1 → '+items[goods[i]].name+' ×'+(i?1:4),()=>{
      if(!hereAt(a)||purse[key]||purse[day]===townDay())return;
      if(!exchange({[pay]:-1},{[key]:i+1,[day]:townDay()}))return talkTo(a,'带一份'+items[pay].name+'来吧');
      backToWorld();gesture('give',a);ringBell(1);message('明早松帆驿见');
    }));
  }
}
function chooseVisit(a){
  const shift=watchIndex(),order=jobState(a);
  let stop=0,name=a.dest;
  if(shower){stop=a.shelter;name='避雨'}
  else if(order===1)name='备货 · '+a.dest;
  else if(order===2){stop=a.shelter;name='送回驿站'}
  else if(promised(a)&&shift<2){stop=a.shelter;name='赴约'}
  else if(purse.cargoMask&a.bit){stop=a.shelter;name=a.bit===1?'送麦':'送鱼'}
  else if(!shift&&a.bit===2&&townDay()%3===2&&!dusk&&purse.townTick%600<145){stop=a.distances[3];name='串门'}
  else if(!shift&&purse.townTick%600>330){stop=a.market;name='赶集'}
  else if(fairDay()&&shift>=2){stop=a.shelter;name='赴灯会'}
  else if(shift===2&&purse.cabin&&known(a)>=2&&townDay()%2===a.bit%2){stop=a.market;name='访友'}
  else if(shift===2&&gardenSeason()===1&&a.bit===2){stop=a.distances[1];name='看潮'}
  else if(shift===2&&gardenSeason()===2&&a.bit===1){stop=a.distances[1];name='收麦'}
  else if(shift===1&&gardenSeason()===3){stop=a.shelter;name='围炉'}
  else if(shift===3){stop=a.shelter;name=busyMarket()?'晚餐':'收工'}
  else if(shift===1&&busyMarket()){stop=a.market;name='食摊'}
  else if(shift===2&&a.bit===2&&purse.works&2){stop=a.distances[1];name='巡看鱼道'}
  else if(shift===2&&a.bit===1&&purse.works&1){stop=a.distances[1];name='照料南畦'}
  else if(shift!==0){
    stop=shift===1?a.shelter:a.distances[2];
    name=shift===1?'午歇':a.bit===1?'采花':'送信';
  }
  a.goal=stop;a.phaseName=name;
}
// Once per morning, neighbours at work can tend a planted bed or refill
// the refuge lamp. Wait for a real need and never stack reserve charges.
function morningHelp(a){
  const key='help'+a.bit;
  if(known(a)<3||purse[key]===townDay()||a.position||watchIndex()!==0||[1,2].includes(jobState(a)))return false;
  if(a.bit===1){
    if(!purse.cabin)return false;
    const growth=[0,1].filter(i=>purse['plant'+i]&&purse['growth'+i]<70)
      .map(i=>'growth'+i).sort((u,v)=>purse[u]-purse[v])[0];
    if(!growth)return false;
    purse[growth]=min(70,purse[growth]+15);
  }else{
    if(purse.oiled)return false;
    purse.oiled=1;
  }
  purse[key]=townDay();
  if(!trip&&distanceTo(a)<12)message(a.bit===1?'清梨替你照料了田畦':'汐生给避风灯添了油');
  return true;
}
// Siblings share one clear lane. Distance zero is the bakery doorstep.
// The younger one enters first. On the way out the older one leads.
function streetLife(inn){
  const kids=[0,1].map(i=>({i,face:0,phase:0,motion:0,ring:0,land:0,bank:0,
    scale:i?.62:.71,trayW:.155,trayZ:.42,trayY:1.05}));
  let ball,bun,last=-1,active=false,pass=0,bounce=0;
  const lane={kids,step,draw};
  function step(){
    const h=purse.townTick%600;
    const mode=watchIndex()===3||dusk?'home':shower?'rain':
      locals[1].visit===1?'visit':h>=256&&h<438&&!(watchIndex()===1&&busyMarket())?'shop':'play';
    const near=hypot(s.x+20,s.z-14,s.y-2)<15&&!s.depth;
    if(!near){active=lane.ready=false;lane.mode=null;inn.family=pass=bounce=0;return}
    lane.mode=mode;
    let ready=true;
    for(const a of kids){
      const i=a.i,to=mode==='home'?i?-2.49:-1.72:mode==='visit'?i?1.04:1.94:mode==='rain'?i?.42:1.34:
        mode==='shop'?i?6.32:7.3:i?2.62:4.86;
      if(!active){a.d=to;a.phase=0;a.x=undefined}
      a.prev=a.d;
      const rate=a.d>1.35&&a.d<2.68?.096:.17;
      a.d+=clamp(to-a.d,-rate,rate);
      if(i)a.d=min(a.d,kids[0].d-.76);
      if(abs(a.d-to)>.01)ready=false;
    }
    active=true;lane.ready=ready;
    if(ready&&mode==='play'){
      if(!bounce&&s.air&&!s.glide&&hypot(s.x+20.74,s.z-14.98)<3.4)bounce=32;
      if(bounce)bounce--;
      pass=(pass+1)%44;
      if(pass%22===18&&hypot(s.x+20.74,s.z-14.98)<4)sound.cue('grass');
    }else pass=bounce=0;
    lane.bounce=bounce;
    lane.pass=pass;
    inn.family=kids.some(a=>a.d> -1.65&&a.d<.22)?1:0;
  }
  function draw(){
    if(!active){
      if(last>=0){
        for(const a of kids)a.rig.mesh.visible=a.rig.contact.visible=false;
        ball.visible=bun.visible=false;last=-1;
      }
      return;
    }
    const t=s.time,dt=last<0?1:t-last;
    if(dt<.085&&distanceTo(inn)>10)return;
    last=t;
    if(!ball){
      const g=batch(),b=batch();
      g.orb(0,0,0,.134,.134,.134,0xe44732,0,10);
      g.lathe(0,0,0,[[-.037,.132],[0,.138],[.037,.132]],12,0xffe394);
      for(const d of [-1,1])g.orb(0,d*.122,0,.064,.02,.064,jade);
      b.orb(0,0,0,.143,.091,.087,0xe99133);
      for(const d of [-1,0,1])b.orb(d*.06,.074,0,.014,.019,.044,ivory);
      lane.ball=ball=g.mesh(scene);lane.bun=bun=b.mesh(scene);
    }
    const {mode,ready}=lane,play=ready&&mode==='play',shop=ready&&mode==='shop';
    const guest=ready&&mode==='visit',shelter=guest||ready&&mode==='rain';
    const u=clamp(villageRemainder*10,0,1),cycle=(pass+u)/22;
    const f=clamp((cycle%1-.25)/.57,0,1),arc=4*f*(1-f);
    const owner=floor(cycle)%2,from=kids[owner],to=kids[1-owner];
    const baker=world.people[0],sale=shop&&!baker.visiting&&s.gesture?.focus!==baker;
    const beat=purse.townTick%600+u,hand=sstepGL(308,325,beat);
    const share=sstepGL(358,373,beat),eat=sstepGL(387,414,beat);
    for(const a of kids){
      const {i,scale}=a,d=mix(a.prev,a.d,u);
      const dx=-max(0,d)+(i?1:-1)*1.18*sstepGL(-1.1,-1.72,d),z=12.92+min(0,d)+2.06*sstepGL(1.37,2.65,d);
      const x=-17+dx,y=shopFloor(x,z,2)??bed(x,z);
      const moved=a.x!==undefined?hypot(x-a.x,z-a.z):0;
      const close=hypot(s.x-x,s.z-z,s.y-y)<1.86;
      const waiting=mode==='rain'||mode==='home';
      let aim=moved>.001?Math.atan2(x-a.x,a.z-z):shop?0:
        play?(i?-1:1)*PI/2:waiting?PI:0;
      if(!a.rig){
        const r=a.rig=makeTraveller(scene,(x,z)=>shopFloor(x,z,2)??bed(x,z),i+1,false,false,2);
        for(const m of [r.mesh,r.contact]){m.scale.setScalar(scale);m.layers.enable(inn.layer)}
        castHero.include(r.mesh);
      }
      const catching=play&&(a===from?f<.58:f>.42);
      if(sale&&beat>348)aim=(i?-1:1)*PI/2;
      Object.assign(a,{x,y,z,time:t});
      if(play&&bounce>=19){
        const f=(31-bounce+u)/13;
        a.y+=.22*max(0,4*f*(1-f));
      }
      if(guest)aim=bearing(a,locals[1]);
      if(close&&waiting&&ready)aim=bearing(a,s);
      a.face=steer(a.face,aim,dt*8);
      a.phase+=moved*2.93/scale;
      a.motion=mix(a.motion,+!!(moved>.001),1-exp(-dt*14));
      const take=i?share*(1-eat):hand*(1-share);
      a.carry=mix(a.carry||0,catching||shelter&&!i?1:sale?take:0,1-exp(-dt*16));
      if(a.carry<.01)a.carry=0;
      a.trayY=1.06+(play?.31*arc:sale&&i?.35*eat:0);
      a.wave=!a.carry&&ready&&(close||bounce||guest&&i||sale&&hand===1&&i&&!share)?.63+.24*sin(t*7):0;
      a.glance=waiting?.42*sin(t*1.7+i):play&&close?.29*sin(t*2):0;
      a.rig.mesh.visible=true;a.rig.pose(a,dt);
      if(a.y>y+.03)a.rig.contact.visible=false;
    }
    ball.visible=play||shelter;bun.visible=sale&&eat<1;
    if(shelter){
      const a=kids[0];ball.position.set(a.x+.29*sin(a.face),a.y+.8,a.z-.29*cos(a.face));
    }
    if(play){
      const start=from.x+(owner?-.28:.28),end=to.x+(owner?.28:-.28);
      ball.position.set(mix(start,end,f),mix(from.y+1.17*from.scale,to.y+1.17*to.scale,f)+arc*(1.13+.62*sstepGL(0,12,bounce)),mix(from.z,to.z,f));
      ball.rotation.z=(owner?1:-1)*f*TAU;
    }
    if(sale){
      const [a,b]=kids;
      const x=mix(a.x+.29*sin(a.face),b.x+.26*sin(b.face),share);
      bun.position.set(x,mix(baker.y+1.09,a.y+.83,hand)+.22*sin(hand*PI)+share*(.16*eat-.08),
        mix(baker.z+.71,a.z-.29*cos(a.face),hand));
      bun.scale.setScalar(1-eat);
    }
  }
  return lane;
}

function villageStep(){
  purse.townTick++;
  if(purse.cabin&&purse.townTick%50===0)for(let i=0;i<2;i++){
    const k='growth'+i;
    if(produce[purse['plant'+i]]===seasonCrop()&&purse[k]<70&&++purse[k]===70)
      message((i?'南畦':'北畦')+' · 可以收获了');
  }
  if(purse.townTick%600===0){
    lanternTime();
    if(fairDay()&&!trip){
      if(!watchIndex())message(todayFair()[0]+' · 松帆驿开始收礼');
      if(watchIndex()===2)message(todayFair()[0]+' · 可以合灯了');
    }
  }
  const wet=uniforms.weather.value.x;
  const beforeRain=shower;
  shower=wet>(shower?.28:.51);rainCycle();
  const inn=world.inns[0];
  (inn.street??=streetLife(inn)).step();
  let saveNow=beforeRain!==shower||purse.townTick%200===0;
  for(const a of locals){
    chooseVisit(a);
    const k=a.bit,key='errand'+k;
    if(!shower&&!a.position&&a.goal&&morningHelp(a))saveNow=true;
    const near=!s.air&&!s.swimming&&hypot(s.x-a.x,s.z-a.z,s.y-a.y)<2.37;
    const d=hypot(s.x-a.x,s.z-a.z,s.y-a.y);
    if(d>6.4)a.noticed=false;
    a.hello=max(0,a.hello-.1);
    if(!a.noticed&&d<5.4&&answerable(a)){
      a.noticed=true;
      if(s.time>=a.helloAfter&&s.time>=replyAfter&&!s.running){
        a.hello=1.6;a.helloAfter=s.time+32;replyAfter=s.time+3;
        neighbourCall(a);
      }
    }
    if(a.replyAt&&s.time>=a.replyAt){
      a.replyAt=0;
      if(answerable(a)&&d<6){a.hello=1.6;neighbourCall(a)}
    }
    const foot=floor(a.phase/PI);
    if(foot!==a.foot&&a.speed&&d<6&&s.depth<1)nearTone(a,a.bit===1?101:85,48,.039,.115);
    a.foot=foot;
    a.greet=max(0,a.greet-.1);
    if(near&&!a.chatting)a.greet=1.8;
    if(near&&!a.chatting&&!trip&&!shower&&known(a)&&!jobState(a)&&a.invited!==townDay()&&(promised(a)||purse['metDay'+k]!==townDay())){
      a.invited=townDay();message(a.title+' · '+(promised(a)?'东西备好了，来驿站吧':k===1?'带麦子来，一起留种吧':'带木头来，我教你编饵笼'));
    }
    a.chatting=near;
    const pace=shower||a.phaseName==='串门'&&a.position>a.goal?2:1,dx=clamp(a.goal-a.position,-pace,pace);
    const before=a.position;
    a.oldX=a.x;a.oldZ=a.z;a.oldY=a.y;
    // A greeting pauses an idle worker. Orders continue even if the player
    // waits beside the workbench, and rain always takes priority.
    // The doorstep is a short spur. Retrace it before rejoining the saved road.
    a.task=null;
    const visit=a.phaseName==='访友'&&a.position===a.market;
    if(visit||a.guest){
      const prev=a.guest;
      // In the bay the path resumes at the garden gate.
      a.guest=clamp(prev+(visit?1:-pace),0,bay?80:22);
      locateLocal(a,a.position);
      if(bay&&a.guest){
        a.x=plot.x+4.6-max(0,a.guest-40)*.1;
        a.z=plot.z+8-min(40,a.guest)*.1;
      }else{
        a.x=mix(a.x,plot.x+.45,a.guest/22);
        a.z=mix(a.z,plot.z+4,a.guest/22);
      }
      a.y=bed(a.x,a.z);
      if(bay&&(!prev||!a.guest)){a.oldX=a.x;a.oldZ=a.z;a.oldY=a.y}
      a.speed=abs(a.guest-prev);
      a.heading=a.speed?Math.atan2(a.x-a.oldX,a.oldZ-a.z):PI;
      a.phase+=a.speed*.47;
      continue;
    }
    if(!a.position&&!a.goal&&!a.visit){
      a.task=floor(purse.townTick%150/50);
      a.phaseName=(k===1?['播种','浇苗','采摘']:['修船','撒网','分鱼'])[a.task];
    }
    const call=a.phaseName==='串门'&&a.position===a.goal;
    if(call||a.visit){
      const old=a.visit;
      a.visit=clamp(old+(call?1:-pace)/16,0,1);
      locateLocal(a,a.position);
      a.x-=.47*a.visit;a.z-=1.5*a.visit;a.y=bed(a.x,a.z);
      a.speed=abs(old-a.visit)*16;
      a.heading=a.speed?Math.atan2(a.x-a.oldX,a.oldZ-a.z):-1.14;
      a.phase+=a.speed*.47;
      continue;
    }
    if(dx&&(purse.cargoMask&k||!a.greet||shower||jobState(a)===1||jobState(a)===2||watchIndex()===3)){
      a.position+=dx;purse['stride'+k]=a.position;
      locateLocal(a,a.position);
      a.heading=Math.atan2(a.x-a.oldX,a.oldZ-a.z);
      a.phase+=.47*abs(dx);
    }
    a.speed=abs(a.position-before);
    if(shower||a.position!==a.goal)continue;
    if(purse.townTick%10===0&&morningHelp(a))saveNow=true;
    if(jobState(a)===1&&++purse['labour'+k]>=50){
      purse[key]=2;saveNow=true;
    }else if(jobState(a)===2){
      // Lock the yield at drop-off. A later repair cannot reprice old mail.
      purse[key]=(purse.works&k)?4:3;
      saveNow=true;
      if(!trip&&distanceTo(lodge)<24)message(a.title+'把回礼放进了松帆驿');
    }
  }
  const [a,b]=locals;
  const still=!a.speed&&!b.speed&&!a.chatting&&!b.chatting;
  const meeting=still&&!a.guest&&!b.guest&&a.position===a.market&&b.position===b.market&&!shower;
  if(watchIndex()!==3)supperBeat=0;
  else if(!shower&&a.position===a.shelter&&b.position===b.shelter&&!a.speed&&!b.speed)supperBeat++;
  if(innStep())saveNow=true;
  if(!meeting)tradeBeat=0;
  else if(++tradeBeat===65){sharedDay=purse.localTrade=townDay();saveNow=true}
  if(meeting&&!trip&&sharedDay!==townDay()&&distanceTo(a)<8){
    if(tradeBeat===6)message('清梨 · 刚摘的红果，留给你啦。');
    if(tradeBeat===36)message('汐生 · 那你尝尝新晒的鱼干！');
  }
  if(saveNow)bank();
}
// The seed tray and skiff belong to the workers. Never edit a player's crops.
function workArt(a,u){
  const farmer=a.bit===1,stage=a.task;
  const parts=a.tools??=[];
  for(const m of parts)if(m)m.visible=false;
  if(stage==null||a.speed||a.guest)return;
  const t=(purse.townTick%50+u)/50;
  function prop(i,make){
    let m=parts[i];
    if(!m){
      const g=batch();make(g);m=parts[i]=g.mesh(scene);
    }
    m.visible=true;
    m.position.set(a.x,a.y,a.z);
    m.rotation.y=farmer?PI/2:0;
    return m;
  }
  const oak=0x95502e,rim=0xe9b76a;
  prop(0,g=>{
    if(farmer){
      g.box(0,.14,-.55,.94,.18,.42,oak);
      g.box(0,.238,-.55,.9,.02,.39,0x563328);
      for(const z of [-.76,-.34])g.box(0,.23,z,1,.07,.04,rim);
    }else{
      for(let i=-4;i<=4;i++){
        const w=.49-.018*i*i;
        g.box(.21*i,.16,-.86,.21,.15,w*2,oak);
        for(const j of [-1,1])g.box(.21*i,.32+i*i*.006,-.86+j*w,.22,.21,.06,rim);
        if(abs(i)===2)g.box(.21*i,.36,-.86,.14,.07,w*2,rim);
      }
    }
  });
  const crop=prop(1,g=>{
    for(let i=-2;i<=2;i++){
      const x=i*.16;
      if(farmer){
        g.rod([x,0,0],[x,.32,0],.015,0x5f9632);
        for(const j of [-1,1])g.orb(x+.05*j,.16+j*.04,0,.084,.044,.07,0x86bc32,0,5);
        g.orb(x,.32,.02,.069,.08,.07,0xff6427,0,6);
      }else{
        g.orb(x,.06,0,.065,.068,.18,0x80c7d9,0,6);
        g.orb(x,.06,-.17,.083,.024,.057,0x44789b,0,5);
      }
    }
  });
  crop.position.y+=farmer?.25:.26;
  if(farmer)crop.position.x-=.55;else crop.position.z-=.86;
  crop.scale.y=stage===0?(farmer?.14*t:0):stage===1?(farmer?.14+.86*t:sstepGL(.72,1,t)):1-t;
  crop.visible=crop.scale.y>.01;
  if(a.chatting||a.hello>.25)return;
  const swing=sin(PI*t*8);
  if(farmer&&stage<2){
    if(stage===1){
      const can=prop(2,g=>{
        g.orb(0,0,0,.14,.15,.12,0x399aa1);
        g.rod([0,0,0],[.18,-.08,-.16],.037,0xffcd67);
      });
      can.position.x-=.38;can.position.y+=.92;can.position.z+=.18+.19*swing;
    }
    const drop=prop(3+stage,g=>{
      for(let j=0;j<7;j++)g.orb(.026*sin(j),-.064*j,0,.021,.032,.02,stage?0x80eaff:gold,0,5);
    });
    drop.position.set(a.x-.55,a.y+.79-.117*((t*16)%1),a.z+.2*swing);
  }else if(!farmer&&stage===1){
    const net=prop(2,g=>{
      for(let j=-5;j<=5;j++){
        const h=j*.2,r=Math.sqrt(1-h*h);
        for(const k of [0,1])g.rod(k?[h,0,-r]:[-r,0,h],k?[h,0,r]:[r,0,h],.009,ivory);
        g.orb(h,0,r,.033,.04,.033,gold);
      }
    });
    const arc=sin(t*PI);
    net.position.set(a.x,a.y+.9+.65*sin(2*PI*t),a.z-.4-1.65*arc);
    net.scale.setScalar(.11+arc*.82);net.rotation.y=t*PI;
  }else if(!farmer&&!stage){
    const hammer=prop(3,g=>{
      g.box(0,0,-.14,.044,.044,.31,oak);g.box(0,0,-.29,.1,.16,.09,0x526276);
    });
    hammer.position.set(a.x+.19,a.y+.81,a.z-.32);
    hammer.rotation.x=-.61+.56*swing;
  }else{
    const haul=prop(4,g=>g.orb(0,0,0,.082,.09,farmer?.08:.18,farmer?0xff6526:0x87d7eb));
    const h=abs(sin(t*5*PI));
    haul.position.set(a.x-(farmer?.52-.19*h:.3-.6*t),a.y+.38+.58*h,a.z-(farmer?.31-.6*t:.82-.45*h));
  }
}
function drawLocal(a,dt){
  const d=hypot(a.x-s.x,a.z-s.z,a.y-s.y);
  if(d>17||s.depth>1){
    if(a.tools)for(const m of a.tools)if(m)m.visible=false;
    if(a.dish)a.dish.visible=false;
    if(a.rig)a.rig.mesh.visible=a.rig.contact.visible=false;
    a.last=-1;return;
  }
  if(!a.rig){
    a.rig=makeTraveller(scene,bed,a.bit,false,false,true);
    castHero.include(a.rig.mesh);
  }
  a.rig.mesh.visible=true;
  if(a.last>=0&&d>10&&s.time-a.last<.09)return;
  const u=clamp(villageRemainder*10,0,1),v=a.pose??=Object.create(a);
  const greet=a.chatting&&!a.speed;
  workArt(a,u);
  const market=!a.guest&&a.position===a.market,meet=a.position===a.shelter||market;
  const friend=locals[2-a.bit],together=meet&&!friend.guest&&friend.position===(market?friend.market:friend.shelter)&&!a.speed&&!friend.speed;
  const angle=greet?Math.atan2(s.x-a.x,a.z-s.z):a.speed||a.visit||a.guest?a.heading:together?bearing(a,friend):meet?(a.bit===1?-1.96:2.03):a.bit===1?-1.57:0;
  const elapsed=a.last<0?1:s.time-a.last;a.last=s.time;
  a.face=steer(a.face,angle,min(1,elapsed*6));
  a.motion=mix(a.motion,min(1,a.speed),1-exp(-9*elapsed));
  a.work=mix(a.work,!meet&&!greet&&!a.speed&&!a.visit&&!a.guest?.92:0,1-exp(-elapsed*7));
  const toast=!market&&meet&&s.time>=dinnerSong&&s.time-dinnerSong<6;
  a.wave=toast?.59+.27*sin(s.time*4+a.bit):greet?sin(a.greet*PI/1.8):0;
  if(together&&!greet&&!toast){
    const turn=(s.time+3*a.bit)%6;
    a.wave=turn<1.66?.54*sin(PI*turn/1.66):0;
    a.ring=turn>3&&turn<4?turn-3:0;
  }else a.ring=0;
  if((a.visit===1||a.guest&&!a.speed)&&!greet)a.wave=.52+.28*sin(s.time*5);
  if(greet&&known(a)>=2)a.wave=min(1,a.wave*1.28);
  if(a.hello&&!greet&&!a.speed&&!meet&&!shower){
    const wave=sin(PI*a.hello/1.6);
    a.wave=.83*wave;a.work*=1-wave;
  }
  const look=d<5.8&&!trip&&!shower&&!together&&!greet?sin(bearing(a,s)-a.face):0;
  a.glance=mix(a.glance,look*.57+(meet?.22*sin(s.time*1.3+a.bit):0),min(1,elapsed*6));
  Object.assign(v,{x:mix(a.oldX,a.x,u),z:mix(a.oldZ,a.z,u),y:mix(a.oldY,a.y,u),time:s.time,phase:a.phase-(1-u)*a.speed*.47});
  // Put the goods down when the two neighbours meet.
  const laden=!!(purse.cargoMask&a.bit)||a.phaseName==='访友'&&purse.guestDay!==townDay()||a.phaseName==='赴约'||a.phaseName==='赶集'||jobState(a)===2;
  if(laden&&!a.basket){
    const b=batch();
    b.lathe(0,0,0,[[-.13,.17],[.07,.26],[.1,.26],[.1,0]],9,0xb5692d);
    for(let j=0;j<6;j++)b.orb(.14*cos(j),.11,.14*sin(j),.097,.096,.086,a.bit===1?0xf24c2d:0x72cdda,0,5);
    a.basket=b.mesh(a.rig.mesh);
  }
  v.serving=true;v.carry=+(laden&&!together);v.trayW=.23;v.trayY=.96;v.trayZ=.39;
  if(a.basket)a.basket.visible=laden;
  if(laden){
    const turn=together?bearing(a,friend)-a.face:0;
    const low=together?bed(a.x+.39*sin(a.face+turn),a.z-.39*cos(a.face+turn))+.14-a.y:0;
    a.basket.position.set(.39*sin(turn),together?low:.96+.026*sin(v.phase)*a.motion,-.39*cos(turn));
  }
  // Pass the two samples in turn. At supper lift a bowl, then lower it.
  const tick=supperBeat+u,meal=together&&!market&&!shower&&!toast&&tick>161&&tick<342;
  const hand=tradeBeat+u-(a.bit===2?32:0);
  const show=meal||tradeBeat&&hand>0&&hand<32;
  if(tradeBeat&&!show&&tradeBeat<=64){
    const take=(tradeBeat+u)%32;
    v.carry=sstepGL(9,17,take)*sstepGL(32,23,take);
    v.trayW=.14;a.wave=a.ring=0;
  }
  if(show&&!a.dish){
    const b=batch();
    b.lathe(0,0,0,[[-.07,.064],[.014,.143],[.034,.14],[.034,0]],10,ivory);
    for(let i=0;i<4;i++)b.orb(.068*sin(i*2),.04,.065*cos(i*2),.058,.06,.06,a.bit===1?0xe64d29:gold);
    a.dish=b.mesh(scene);
  }
  if(a.dish)a.dish.visible=!!show;
  if(show){
    const sip=meal?sstepGL(8,19,(tick+26*a.bit)%61)*sstepGL(41,28,(tick+26*a.bit)%61):0;
    const pass=meal?0:sstepGL(6,22,hand);
    v.trayW=.14;v.trayZ=.39-.19*sip;v.trayY=1+.42*sip;
    v.carry=meal?1:sstepGL(0,7,hand)*sstepGL(24,17,hand);
    a.wave=a.ring=0;
    const h=meal?1:sstepGL(0,8,hand)*sstepGL(32,23,hand);
    const x=mix(a.x,friend.x,pass),z=mix(a.z,friend.z,pass);
    const side=meal?a.face:bearing(a,friend);
    const reach=meal?v.trayZ:.39*(1-2*pass);
    a.dish.position.set(x+reach*sin(side),mix(a.y,friend.y,pass)+mix(.31,v.trayY,h)+.08*sin(PI*pass),z-reach*cos(side));
    a.dish.scale.setScalar(meal?min(1,(tick-161)/6,(342-tick)/6):h);
  }
  a.rig.pose(v,elapsed);
}
function townPass(){
  return purse.harvests||purse.shipments||purse.orders||purse.tables||purse.works||purse.dig;
}
function workerRound(i){
  // The counter opens on the east side at both stalls. Workers walk
  // through that gap, then follow the lane on the customer side.
  return !shower&&(i?purse.works&&watchIndex()===2:busyMarket()&&watchIndex()===1);
}
function villageGreeting(i){
  if(!i&&!busyMarket()&&world.inns[0].street?.mode==='play'&&!shower)return '看见那对兄妹了吗？站在彩球旁跳一下，他们会跟着跳。';
  if(!townPass())return '';
  if(shower)return i?'湿气重，陶坯要在棚下多晾一阵。':'雨急，清梨和汐生都会先去松帆驿躲雨。';
  if(i&&purse.dig>=3)return '你拼出的残图上有旧窑的印记。我照着画了一枚，托汐生挂在了驿站。';
  if(i&&purse.works)return '听见风轮的声音了。巡访时我会去摊外看风，试一试新烧的铃。';
  if(!i&&busyMarket())return '午市我要去摊前点货。傍晚带两样不同的菜去松帆驿吧，清梨和汐生会来。';
  if(!i&&purse.harvests)return '你的麦田收过一茬了。东田的清梨能帮忙育苗，给她一颗红果就好。';
  return '';
}
events.push({
  step(dt){
    if(streetTalk&&(s.time>streetTalk.until||!stayClose()))endStreet();
    if(petReply&&s.time>=petReply.at){
      const {i,f}=petReply;petReply=null;
      if(joined(i)&&f.mesh.visible&&distanceTo(f)<6&&!trip&&!s.swimming){
        const hz=[612,844,1630][i];
        nearTone(f,hz,hz*1.26,.049,.2);nearTone(f,hz*1.33,hz,.04,.18,.14);
        if(distanceTo(f)<2.68)gesture('pet',f);
      }
    }
    villageRemainder+=dt;
    while(villageRemainder>=.1){villageRemainder-=.1;villageStep()}
  },
  draw(dt){responseHud();cloudStepArt();for(const a of locals)drawLocal(a,dt);drawLodge(dt);drawFair();drawParade();world.inns[0].street?.draw()},
  reset(){startVillage()}
});

function manualSun(){
  if(purse.sunClock)exchange({},{sunClock:0});
}
function hereAt(a){return !trip&&!s.air&&!s.swimming&&!s.climb&&hypot(distanceTo(a),s.y-(a.y??bed(a.x,a.z)))<2.68}
function tendYard(){
  const door={x:plot.x,z:plot.z+2.45};
  const near=()=>!trip&&!s.air&&!s.swimming&&purse.cabin&&distanceTo(plot)<4.75;
  streetLine(door,'风铃小院　金麦 '+purse.wheat+' · 红果 '+purse.berry,(choice)=>{
    for(const [k,out,label] of [['wheat','loaf','烤面包'],['berry','jam','熬果酱']]){
      if(purse[k]>=2)choice(label+' · 2'+items[k].name,()=>farmWork(door,'pan',{[k]:-2,[out]:1},{}));
    }
    const k=['wood','sand','wheat','berry'].find(id=>purse[id]&&purse['box_'+id]<999);
    if(k)choice('存一份'+items[k].name,()=>{
      const box='box_'+k;
      if(!exchange({[k]:-1,[box]:1}))return message('仓箱放不下了');
      gesture('give',door);sound.cue('wood');message('已收好'+items[k].name);
    });
    choice('小院管理',()=>showBook(villageHome));
  },near);
}
function villageActions(options,near){
  if(streetTalk&&!stayClose())endStreet();
  if(canRide())options.unshift(['乘风 · 云樱台',takeLift]);
  const table=near(lodge,2.64)&&hereAt(lodge);
  if(table)options.unshift([locals.some(jobReady)?'松帆驿 · 取件':watchIndex()===3&&busyMarket()?'驿站晚餐':'松帆驿',()=>streetLine(lodge)]);
  if(table&&fairDay()&&purse.fairLit!==townDay())options.unshift([todayFair()[0]+' · 灯会',()=>showBook(-10)]);
  const a=locals.filter(hereAt).sort((a,b)=>distanceTo(a)-distanceTo(b))[0];
  forestActions(options,a);
  innActions(options,table?null:a);
  paradeAction(options);
  if(a){
    const ready=()=>a.phaseName==='访友'&&a.guest&&!a.speed&&purse.guestDay!==townDay()&&hereAt(a);
    if(ready())options.unshift(['接礼 · '+a.title,()=>{
      if(!ready())return;
      if(!exchange({[a.gift]:1},{guestDay:townDay()}))return message('背包满了，腾个位置再来吧');
      gesture('give',a);a.greet=1.8;ringBell(2);message(a.title+'送来了'+items[a.gift].name);
    }]);
    const greet=['交谈 · '+a.title,()=>streetLine(a)];
    if(options[0]?.[0].startsWith('供货 · '))options.splice(1,0,greet);else options.push(greet);
    if(promised(a)&&a.position===a.shelter)options.unshift(['收下 · '+a.title,()=>{if(promised(a)&&hereAt(a)&&a.position===a.shelter)promisePage(a,true)}]);
  }
}
function statusOf(a){
  if(shower)return a.position===a.shelter?'在驿站避雨':'正赶去避雨';
  if(a.position!==a.goal||a.guest&&a.speed)return '前往'+a.phaseName;
  return a.phaseName;
}
function parcelText(a){
  const state=jobState(a);
  if(state===1||state===2)return shower?'等雨停':state===1?'备货中':'送货中';
  if(state>=3)return '回礼已到';
  return purse['since'+a.bit]===townDay()?'明日再约':'可托付';
}
function goodsFor(a){
  const k=jobState(a)===4?a.fine:a.gift;
  const n=(k==='pearl'?1:2)+Number(known(a)>=2)+Number(purse.dinners>=2);
  return {k,n};
}
function dispatchLocal(a){
  const k=a.bit;
  if(!hereAt(a)||purse.cargoMask&k||jobState(a)||purse['since'+k]===townDay())return;
  if(!exchange({[a.pay]:-1},{['errand'+k]:1,['since'+k]:townDay(),['labour'+k]:0}))
    return talkTo(a,'还缺一份'+items[a.pay].name);
  if(paused)backToWorld();gesture('give',a);a.greet=0;chooseVisit(a);
  sound.cue('wood');message(shower?'雨停后就去':'去'+a.dest+'备货了');hud();
}
function receiveLocal(a){
  if(!hereAt(lodge)||!jobReady(a))return;
  const {k,n}=goodsFor(a);
  if(!exchange({[k]:n},{['errand'+a.bit]:0,['trust'+a.bit]:min(9,known(a)+1)}))
    return again('请腾出 '+n+' 格，包裹会为你保留。');
  ringBell(1);again(a.title+'送来'+items[k].name+' ×'+n+'，亲近 '+known(a)+'/9');
}
function localStory(a){
  if(jobReady(a))return '我把东西留在松帆驿了，看见桌边那只系着缎带的木箱了吗？';
  if(shower)return a.bit===1?'这场雨能浇透田了。等雨小一点，我再带着种子出门。':'山雨一来，木板就滑。我先把货放在棚下，晴了再走。';
  if(jobState(a))return jobState(a)===1?'等我五秒，把手头的活干完。':'正要去松帆驿，顺路一起走吧。';
  if(purse['kept'+a.bit]===15)return a.bit===1?'渡口那畦麦子发芽了。等麦熟，咱们三个一起烤面包。':'清梨在渡口种了麦。船一靠岸，我就知道到家了。';
  if(a.visit)return '我来看看兄妹俩。今天潮低，捡了两枚一样大的贝壳。';
  if(sharedDay===townDay()&&watchIndex()!==3)return a.bit===1?'汐生拿鱼干换了一碗红果。晚上去驿站尝尝吧。':'今晚的鱼干配清梨的红果，酸甜的，正好。';
  if(watchIndex()===3&&busyMarket())return purse.lastDinner===townDay()?'吃饱了。明天也想在这里见到你。':'我留了座，带两道不同的菜来吧。';
  if(known(a)>=3&&purse['help'+a.bit]===townDay())return a.bit===1?'早上发现有一畦长得慢，我去松了松土。':'出船记得去蓝灯下歇脚，今天添的油能让它多亮一会儿。';
  if(watchIndex()===3&&locals.every(b=>b.position===b.shelter))return a.bit===1?'汐生刚教我打了个水手结。明早我就拿它绑番茄架。':'清梨说，等番茄熟了，头一篮要送到渡口。';
  if(known(a)>=2&&watchIndex()===0&&!(purse.works&a.bit))return a.bit===1?'你来了！我把最饱满的麦种留给你了。':'今早潮水低，我多晒了些鱼饵，也给你留了一包。';
  if(a.bit===1){
    if(purse.works&1)return '你修好了水车，南畦也能引水了。给我一颗红果，这次能回赠金麦。';
    if(purse.harvests)return '田里的麦子已经收过了？留点地换种红果，明年土会更松。';
    return known(a)?'上次留给你的麦种，发芽了吗？':'我是清梨。东田那棵树，每年春天都会开一身白花。';
  }
  if(purse.works&2)return '鱼道通了，渔网里常能捞到雾珠。这次我替你留一份。';
  if(purse.relics||purse.dig>=3)return '你发现的旧花纹，我临摹了一份放在驿站。石盘上刻的是同一条航线。';
  return known(a)?'上次那捆木头，正好补了渡船的缺口。':'我叫汐生，天亮就去看船。带一份木头来，我能帮你备一包鱼饵。';
}
function talkTo(a,msg=''){
  if(!hereAt(a))return;
  showBook(-4,msg);el('entries').replaceChildren();
  label('bookTitle',a.title+' · '+a.job);
  note('第 '+townDay()+' 日 · '+statusOf(a)+'　亲近 '+known(a)+'/9');
  note('“'+localStory(a)+'”');
  promisePage(a);
  if(hereAt(lodge)&&supplyKey(a)){
    const deals=[];innActions(deals,a);
    for(const [title,act] of deals)if(title.startsWith('供货'))entry(title,()=>{backToWorld();act()});
  }
  if(purse.cargoMask&a.bit)note('正往松帆驿送食材，送到后再来托付吧。');
  else if(!jobState(a)&&purse['since'+a.bit]!==townDay()){
    entry('交给'+a.title+' · '+items[a.pay].name+' ×1',()=>dispatchLocal(a),'on');
    note('每天一次。备好货后会送到松帆驿。亲近达到 2 会多带一份。');
  }else note(parcelText(a));
  note('亲近 3 后，早市在岗时会'+(a.bit===1?'帮你照料一畦作物。':'替远征的避风灯添油。'));
  entry('查看村讯',()=>showBook(-4));
}
function townDate(){return '第 '+townDay()+' 日 · '+periods[watchIndex()]}
function cornerRoute(a){
  if(trip)return again('先结束当前活动再指路');
  const p={x:a.x,z:a.z,title:a.title};
  if(a.road)p.neighbour=a;
  if(a===trailDeer()){p.neighbour=a;p.tracking=true}
  fieldTarget=p;backToWorld();hud();
}
function supperReady(){
  return busyMarket()&&watchIndex()===3&&!shower&&purse.lastDinner!==townDay()&&
    locals.every(a=>a.position===a.shelter&&![1,2].includes(jobState(a)));
}
let dinnerSong=-30;
function contribute(i){
  if(!hereAt(lodge)||!supperReady()||purse.courses&1<<i)return;
  const key=dishes[i],first=!purse.courses;
  const pay=items[key].value;
  const extras=first?{courses:1<<i}:{lastDinner:townDay(),courses:0,dinners:purse.dinners+1};
  const total=first?0:pay+items[dishes[Math.log2(purse.courses)]].value+18+min(12,purse.dinners*2);
  if(!exchange({[key]:-1,coins:total},extras))return again('缺少这道菜');
  if(first){sound.cue('wood');again('已备好'+items[key].name+'，还差一道不同的菜。')}
  else{
    backToWorld();dinnerSong=s.time;ringBell(3);message('共餐 · +'+total+' 风币');hud();
  }
}
function tableMenu(){
  if(!busyMarket())return note('在食摊营业、完成一笔交货或村民订单，大家就会相约来吃晚餐。');
  const served=dishes.find((k,i)=>purse.courses&1<<i);
  note('共餐 '+purse.dinners+' 次 · '+(served?'已留菜 '+items[served].name:'备两道不同的成品')+'。第二次起两家的回礼各多一份。');
  if(purse.lastDinner===townDay())return note('今天的晚餐已结束。');
  if(!supperReady())return note(watchIndex()!==3?'晚归时开饭，已留的菜可带到下次。':shower?'等雨停再开饭。':'等两人送完货回到驿站。');
  for(const [i,k] of dishes.entries())if(purse[k]&&k!==served)
    entry('端上'+items[k].name,()=>contribute(i),'on');
  if(!dishes.some(k=>purse[k]&&k!==served))note('还没备齐。背包里点食材可以加工。');
}
function villagePage(){
  const at=hereAt(lodge);
  label('bookTitle',(at?'松帆驿':'村讯')+' · '+townDate());
  yearLink();
  if(at)for(const a of locals)if(jobReady(a)){
    const {k,n}=goodsFor(a);
    entry('取'+a.title+'的回礼 · '+items[k].name+' ×'+n,()=>receiveLocal(a),'on');
  }
  const row=document.createElement('div');row.className='shifts';
  periods.forEach((t,j)=>{
    const n=document.createElement('span');n.textContent=t;
    if(watchIndex()===j)n.className='now';row.append(n);
  });
  el('entries').append(row);
  note(seasonLine()+' 已招待 '+purse.covers+' 人次。');
  note('松帆小灶 · '+purse.innRank+' 点烟火。早午市找汐生卖普通鱼、清梨卖普通金麦。单送加 1 点，合送加 2 点。3 点添长凳，5 点晴晚行商收招牌菜。');
  if(purse.cargoMask||purse.counterMask||purse.innDish)note((purse.cargoMask?'送货途中 · ':'')+(purse.counterMask?'正在备菜 · ':'')+(purse.innDish?'招牌 '+items[dishOf()].name+' · 留饭 '+(purse.heldloaf+purse.heldsoup+purse.heldgrill)+' 份':'晚归来尝鲜'));
  if(!at)entry('前往松帆驿 · 指路'+(locals.some(jobReady)?' · 有回礼':''),()=>cornerRoute(lodge),'on');
  for(const a of locals){
    const near=hereAt(a);
    entry(a.title+' · '+statusOf(a)+'　'+(near?'交谈':'追踪 '+Math.ceil(distanceTo(a))+' m'),()=>near?talkTo(a):cornerRoute(a));
    note('♥ '+known(a)+'　'+parcelText(a)+'　'+items[a.pay].name+' 换 '+items[purse.works&a.bit?a.fine:a.gift].name);
  }
  if(purse.trust1>=3)note(purse.help1===townDay()?'清梨今早照看过田畦了。':'早市 · 清梨会照料生长最慢的一畦，生长 +15。');
  if(purse.trust2>=3)note(purse.oiled?'避风灯已添油，下次点灯多 3 秒。':'早市 · 汐生会补充一次避风灯油。');
  entry('松帆商会',()=>showBook(-6),'townLink');
  if(at)tableMenu();
  else note('村东田畦南侧有间凉棚。清梨负责东田，汐生照看渡船。请当面托付，回礼存放在驿站。'+(busyMarket()?'晚归时带两道不同的菜到驿站聚餐。':'完成村民订单、交货或开张后会有晚餐。'));
  if(purse.soundings)note('古航线已标记，迷雾岛浓潮时计时由 1.55 倍减至 1.18 倍。');
  else if(purse.relics||purse.dig>=3){
    if(at)entry('研读潮汐图 · 减缓浓潮计时',()=>{
      if(!hereAt(lodge)||purse.soundings)return;
      exchange({},{soundings:1});ringBell(2);again('记下了逆潮返航的水路。');
    },'on');
    else note('汐生把古航线的纹样陈列在松帆驿。去驿站读图，减缓远征的浓潮计时。');
  }else note('拼出残图或带回水下遗物后，来驿站找汐生留下的潮汐图。');
  note('本段还剩 '+Math.ceil((600-purse.townTick%600)/10)+' 秒。雨天避雨，晴后继续。暂停与离线不计时。');
  entry(purse.sunClock?'日光 · 跟随作息':'日光 · 手动',()=>{
    exchange({},{sunClock:1-purse.sunClock});lanternTime();again('');
  });
}

let lodgeParts;
function lodgeArt(){
  const frame=batch(),roof=batch(),post=batch(),ribbons=batch(),meal=batch(),chart=batch(),lights=batch(),cargo=batch(),glint=batch();
  const wood=0x7e4025,pine=0xb86f3b,tile=0x1b6265,cream=0xffe1a4,red=0xea683a;
  const rod=(a,b,r=.065,c=wood)=>frame.rod(a,b,r,c);
  for(const i of [-1,1]){
    for(const j of [-1,1]){
      const x=i*1.88,z=j*1.26;
      frame.lathe(x,0,z,[[-1.75,.21],[.16,.21],[.23,.15],[.28,.11],[2.42,.11],[2.57,.17],[2.68,.17]],8,wood);
      rod([x,1.84,z],[x-.55*i,2.55,z]);
      rod([x,1.94,z],[x,2.55,z-.55*j]);
      frame.lathe(x,0,z,[[.41,.119],[.49,.119]],8,gold);
      lights.orb(x*.8,2.01,z,.178,.249,.178,0xff9f43,4,8);
      lights.rod([x*.8,1.56,z],[x*.8,2.49,z],.038,red);
    }
    rod([-2.1,2.54,i*1.26],[2.1,2.54,i*1.26],.101,pine);
    rod([i*1.88,2.57,-1.63],[i*1.88,2.57,1.63],.093);
    for(let j=0;j<16;j++){
      const x=-2.24+j*.28;
      roof.face([x,3.42,0],[x+.28,3.42,0],[x+.28,2.59,1.7*i],[x,2.59,1.7*i],j%2?0x337d78:tile);
      roof.rod([x,3.44,0],[x,2.6,1.71*i],.027,0x79b99e);
    }
    roof.rod([-2.32,2.56,i*1.68],[2.32,2.56,i*1.68],.07,0xd6a25d);
  }
  roof.rod([-2.41,3.44,0],[2.41,3.44,0],.105,pine);
  for(let j=-3;j<=3;j++){
    const x=j*.366,h=2.4+.018*j*j;
    ribbons.face([x-.178,h,1.43],[x+.178,h,1.43],[x,h-.34,1.46],null,[cream,red,0x5bcbb9][(j+3)%3]);
    ribbons.orb(x,h-.1,1.48,.037,.037,.026,gold);
  }
  for(const j of [-1,1])frame.box(j*.75,.1,.49,.11,1.3,.44,wood);
  frame.box(0,.82,.49,2.12,.12,.8,pine);
  frame.box(0,.884,.49,.65,.018,.79,0x439489);
  for(let i=-1;i<=1;i++){
    meal.lathe(i*.66,.89,.5,[[0,.11],[.09,.2],[.102,.199],[.108,0]],10,ivory);
    for(let j=0;j<5;j++)meal.orb(i*.66+.102*sin(j*2.4),1+.024*j,.49+.071*cos(j*2.4),.069,.089,.067,i===1?red:i?gold:0x7bad49);
  }
  post.box(1.48,.47,.61,.64,.84,.57,wood);
  post.box(1.48,.92,.61,.71,.11,.66,pine);
  post.box(1.48,.68,.91,.4,.081,.026,cream);
  cargo.box(1.48,1.13,.61,.47,.31,.48,0xf7c781);
  cargo.box(1.48,1.14,.61,.087,.34,.5,red);
  cargo.box(1.48,1.14,.61,.5,.34,.082,red);
  chart.box(-1.84,1.46,.51,.09,1.54,1.12,wood);
  chart.box(-1.78,1.46,.51,.05,1.41,.95,cream);
  chart.ring(-1.44,1.48,1.16,.47,.056,gold,0,24);
  chart.lathe(-1.44,1.04,1.16,[[0,0],[.44,.27],[.88,0]],7,0x54d6ba);
  for(let j=0;j<38;j++){
    const u=j*2.4,d=.18+(j%6)*.24;
    glint.orb(d*sin(u),.042*j,d*cos(u),.022,.039,.022,gold,4,4);
  }
  const pot=batch(),grain=batch(),fish=batch(),terrace=batch(),sign=batch();
  pot.lathe(0,.89,.35,[[0,.15],[.12,.28],[.23,.29],[.24,.24],[.21,0]],12,0x34414a);
  pot.orb(0,1.112,.35,.237,.018,.237,0xffbc52);
  for(let i=-1;i<=1;i++){
    grain.orb(-.67,.983,.47+i*.17,.19,.09,.085,0xf5ab49,0,7);
    fish.orb(.67,.955,.47+i*.17,.18,.068,.08,0x6baabb,0,7);
    fish.orb(.87,.955,.47+i*.17,.05,.024,.089,0x286c89,0,5);
    sign.lathe(i*.65,2.06,1.59,[[0,.068],[.13,.15],[.26,.12],[.3,.05]],8,i?red:gold);
    sign.rod([i*.65,1.94,1.59],[i*.65,2.58,1.59],.022,gold);
  }
  for(const i of [-1,1]){
    terrace.box(i*.63,.46,1.36,.86,.09,.32,pine);
    for(const j of [-1,1])terrace.box(i*.63+.32*j,.14,1.36,.075,.64,.18,wood);
    terrace.box(i*.63,.52,1.36,.56,.045,.31,tile);
  }
  const parts=[frame,roof,post,ribbons,meal,chart,lights,cargo,glint,pot,grain,fish,terrace,sign].map(g=>g.mesh(scene));
  const h=bed(lodge.x,lodge.z);
  for(const m of parts)m.position.set(lodge.x,h,lodge.z);
  return parts;
}
function lodgeBlock(x,z){
  const u=x-lodge.x,v=z-lodge.z;
  if(abs(u)>2.34||abs(v)>1.72)return false;
  if(purse.innRank>=3&&abs(v-1.36)<.27&&abs(abs(u)-.63)<.48)return true;
  return abs(abs(u)-1.88)<.4&&abs(abs(v)-1.26)<.4||
    abs(v-.49)<.65&&(u>=-1.29&&u<=2.06||u< -1.29&&u> -2.1&&(purse.relics||purse.dig>=3));
}
function drawLodge(dt){
  const near=distanceTo(lodge)<18&&s.depth<1;
  if(near||kitchenHand.rig?.mesh.visible||innGuest.rig?.mesh.visible)innArt(near,dt);
  if(near||steamPlume?.visible)simmer(near);
  if(!near){
    if(lodgeParts?.[0].visible)for(const m of lodgeParts)m.visible=false;
    return;
  }
  lodgeParts??=lodgeArt();
  const [frame,roof,box,banner,meal,art,lights,cargo,glow,pot,grain,fish,terrace,sign]=lodgeParts;
  pot.visible=!!kitchenHand.rig?.mesh.visible;
  grain.visible=!!(purse.counterMask&1);
  fish.visible=!!(purse.counterMask&2);
  terrace.visible=purse.innRank>=3;sign.visible=purse.innRank>=1;
  frame.visible=box.visible=true;
  roof.visible=distanceTo(lodge)>3.5||camera.position.y<roof.position.y+2.51;
  lights.visible=watchIndex()===3||dusk;
  banner.visible=!!purse.dinners;
  cargo.visible=locals.some(jobReady);
  art.visible=!!purse.relics||purse.dig>=3;
  meal.visible=!pot.visible&&(purse.innDay===townDay()||locals.some(a=>a.dish?.visible&&a.position===a.shelter)||!!purse.courses||purse.lastDinner===townDay()&&watchIndex()===3);
  const age=s.time-dinnerSong;
  glow.visible=age>=0&&age<7;
  if(glow.visible){glow.rotation.y=age;glow.position.y=frame.position.y+.86+.16*age}
}

// Each season ends with a day at the lodge. Keep the calendar independent
// of wall time, weather changes and the player's manual sky preference.
field('fairGift',0,360001);field('fairLit',0,360001);field('fairBook',0,15);
const seasons=[
  ['花种会','berry',0,3,0xff887b],
  ['听潮夜','berry',2,0,0x40ccda],
  ['麦穗节','wheat',1,1,0xffb336],
  ['围炉祭','wheat',3,2,0x9caaff]
];
const todayFair=()=>seasons[gardenSeason()];
const seasonCrop=()=>todayFair()[1];
const fairDay=()=>townDay()%3===0;
const runBank=()=>todayFair()[2];
const migrant=()=>[3,8,4,4][gardenSeason()];
const seasonPrice=i=>(i===todayFair()[3]?(fairDay()?4:2):0)+Number(purse.fairBook===15);
const tradeForecast=()=>seasonName()+' · 异地售'+depots[todayFair()[3]].name+'每件多 '+(fairDay()?4:2)+' 币'+(purse.fairBook===15?' · 全货再加 1 币':'');
function runForecast(){
  const i=runBank();
  return fisheries[i]+'鱼汛 · 咬钩快两成，金线更宽。'+(goldLane(i)?'深槽':'浅滩')+'找金尾。巡访时深槽有'+catches[migrant()][1]+'。';
}
function yearLink(){
  entry('四时历 · '+seasonName()+'　'+(fairDay()?todayFair()[0]+'开场':'距灯会 '+(3-townDay()%3)+' 天'),()=>showBook(-10),'townLink');
}
// Long-lived dates use the village tick, not the sky or wall clock.
function islandDate(day=townDay()){
  const term=seasonIndex(day);
  return {year:floor(term/4)+1,term,season:term%4,date:(day-1)%3+1};
}
field('bound',0,14);field('volumes',0,30000);field('lastLeaf',0,120001);
const lampBonus=()=>2*min(3,purse.volumes);
function yearPage(){
  const {year,date,term,season}=islandDate();
  label('bookTitle','四时历 · '+seasonName()+' '+date+'/3');
  label('bookNote','第 '+year+' 年　'+periods[watchIndex()]+' · '+Math.ceil((laneTime-purse.townTick%laneTime)/10)+' 秒后明早');
  pageGroups(['今日','全年','岁时册'])(todayPageFair,()=>{
    for(const [i,[name,k,zone,goods]] of seasons.entries()){
      const n=(i-season+4)%4;
      guildCard(['春','夏','秋','冬'][i]+' · '+(n?'再过 '+(3*n-date+1)+' 天':'当季')+' · '+name,items[k].name+'长得快 · '+fisheries[zone]+'鱼汛 · '+depots[goods].name+'涨价');
    }
    note('每季三天，第三天办灯会。游玩四分钟过一天，打开旅册或离线时停表。');
  },()=>{
    const bit=1<<season,mask=purse.bound|bit,done=purse.bound&bit||purse.lastLeaf===term+1;
    const k='wild'+season,food=dishes[season],reward=mask===15?60:12;
    guildCard('已装订 '+purse.volumes+' 册 · '+marks(purse.bound)+'/4',seasons.map(([name],i)=>(purse.bound>>i&1?'✦':'◇')+name).join('　'));
    note('每册让合灯多得 2 币，最多 6 币。现已加 '+lampBonus()+' 币。');
    note('每季在松帆驿留一页。四季集齐再开新册，跨年保留。普通料理或野味任选一份，星级品会保留。');
    if(done)return note('本季已留页。可等缺页的季节再来。');
    guildCard(seasonName()+' · '+reward+' 风币','循鹿采'+forage[season]+'，或准备'+items[food].name+'。');
    if(!hereAt(lodge))return entry('前往松帆驿 · 指路',()=>cornerRoute(lodge));
    for(const id of [k,food]){
      const b=entry('留页 · '+items[id].name+' ×1',()=>{
        if(!b.isConnected||!paused||!hereAt(lodge)||term!==islandDate().term||purse.lastLeaf===term+1||purse[id]<=prime(id))return;
        if(exchange({[id]:-1,coins:reward},{lastLeaf:term+1,bound:mask===15?0:mask,volumes:purse.volumes+Number(mask===15)})){
          ringBell(2);again('留页');message('岁时册 +'+reward+' 风币');
        }
      });
      b.disabled=purse[id]<=prime(id);
    }
  });
}
function todayPageFair(){
  const day=townDay(),season=gardenSeason(),[name,crop,zone]=todayFair(),at=hereAt(lodge);
  const ready=purse.fairGift===day,lit=purse.fairLit===day;

  const row=document.createElement('div');row.className='shifts';
  for(const [i,a] of seasons.entries()){
    const b=document.createElement('span');
    b.textContent=(purse.fairBook>>i&1?'✦':'')+a[0];
    if(i===season)b.className='now';row.append(b);
  }
  el('entries').append(row);
  if(runoff()&&gardenSeason()<3)note('水土湿润 · 野生红果恢复加快');
  if(runoff())note(shower?'雨水浇灌彩田':'瀑上溪流 · 远投找翡翠鳜，余 '+Math.ceil((purse.rainEnd-purse.townTick)/10)+' 秒');
  const fish=localFish(zone,false);
  guildCard(name+'　·　'+townDate(),lit?'灯已亮。明天换季，灯印会留下。':ready?'礼物已挂好，巡访或晚归时来合灯。':
    (fairDay()?'今天':'再过 '+(3-day%3)+' 天')+'到松帆驿，带一份普通'+items[crop].name+'或'+fisheries[zone]+'浅钓的'+catches[fish][1]+'。');
  if(fairDay())note(paradeStage()<3?'驿前循金星 · '+paradeNames[season].join(' → '):'今日巡游已完成');
  const valid=b=>b.isConnected&&paused&&hereAt(lodge)&&day===townDay()&&fairDay()&&purse.fairLit!==day;
  if(!at)entry('前往松帆驿 · 指路',()=>cornerRoute(lodge),'on');
  else if(fairDay()&&!lit){
    if(!ready)for(const k of [crop,catches[fish][0]]){
      const count=purse[k]-prime(k),gift=k===crop?'bait':'seed';
      const b=entry('挂礼 · '+items[k].name+' ×1 → '+items[gift].name+'　余 '+count,()=>{
        if(!valid(b)||purse.fairGift===day||purse[k]<=prime(k))return;
        if(exchange({[k]:-1,[gift]:1,coins:items[k].value+4},{fairGift:day})){
          ringBell(1);again('收到'+items[gift].name+'和 '+(items[k].value+4)+' 币 · 今日还可合灯');
        }
      });b.disabled=count<1;
    }
    else if(watchIndex()>=2){
      const b=entry('合灯 · 领取灯印与 '+(16+lampBonus())+' 币',()=>{
        if(!valid(b)||watchIndex()<2||purse.fairGift!==day)return;
        if(exchange({coins:16+lampBonus()},{fairLit:day,fairBook:purse.fairBook|1<<season})){
          dinnerSong=s.time;ringBell(3);backToWorld();message(name+' · 灯火相传');
        }
      },'on');
    }else note('关闭旅册，再过 '+Math.ceil((1200-purse.townTick%2400)/10)+' 秒可合灯。');
  }
  if(lit)note('灯火会留到明早。');
  const chef=locals[season%2],deer=trailDeer();
  guildCard('循鹿寻味 · '+forage[season]+'　'+marks(purse.flavours)+'/4',purse.pickedDay===day?'今日已采，明早再来。食材可跨季存放。':
    ['西林','泉边','东坡','北岭'][season]+'找'+deer.title+'，距鹿四到八米，面向它停步，等它放松。每天一份。');
  if(purse.pickedDay!==day)entry('追踪鹿迹',()=>cornerRoute(deer));
  entry('找'+chef.title+'做★'+items[dishes[season]].name,()=>cornerRoute(chef));
  guildCard('田畦与渔场',items[crop].name+'每五秒多长一点。'+runForecast());
  entry('查看水情',()=>{showBook(fishing);el('entries').querySelector('.partitions').children[1].click()});
  entry(tradeForecast()+' ›',()=>showBook(-8));
  note(locals.map(a=>a.title+' · '+a.phaseName).join('　'));
  entry(purse.sunClock?'日光 · 跟随作息':'日光 · 手动',()=>{
    exchange({},{sunClock:1-purse.sunClock});lanternTime();again('');
  });
  note('每段一分钟，四段一天。第三天挂礼，当天合灯。灯印 '+marks(purse.fairBook)+'/4，集齐后异地售货每件再多一币。');
}
const fairArt=[];
function drawFair(){
  if(!fairDay()&&!fairArt.length)return;
  fairArt.forEach(m=>m.visible=false);
  if(!fairDay()||distanceTo(lodge)>18||s.depth>1)return;
  const bright=purse.fairLit===townDay(),key=gardenSeason()*2+Number(bright);
  if(!fairArt[key]){
    const g=batch(),c=todayFair()[4];
    for(const side of [-1,1]){
      const x=side*2.21;
      g.rod([x,-.6,1.5],[x,3.33,1.5],.054,0x83412b);
      for(let i=0;i<3;i++){
        const y=1.16+i*.86;
        g.orb(x,y,1.5,.31,.39,.31,bright?0xffc351:c,bright?18:0,10);
        for(const a of [-1,1])g.lathe(x,y+a*.35,1.5,[[0,.16],[.08,.16]],8,0x81361d);
      }
    }
    for(let i=-5;i<=5;i++){
      const x=i*.398,y=2.72+i*i*.017;
      g.rod([x-.2,y-.017*i,1.54],[x+.2,y+.017*i,1.54],.02,0x633320);
      g.face([x-.15,y,1.54],[x+.15,y,1.54],[x,y-.33,1.54],null,i%2?c:0xffeb99,bright?18:0);
    }
    const m=fairArt[key]=g.mesh(scene);m.position.set(lodge.x,bed(lodge.x,lodge.z),lodge.z);
  }
  fairArt[key].visible=true;
}

field('parade',0,1600000);
const paradeNames=['摘花 扎束 开市','拾贝 装筒 放烟花','割麦 捆麦 摆宴','团雪 堆雪人 点雪灯'].map(v=>v.split(' '));
const fairStalls=[-9,-5,-1].map(x=>({x,z:28.5}));
const paradeStage=()=>clamp(purse.parade-townDay()*4,0,3);
let finale=-20;
function paradeAction(options){
  if(!fairDay())return;
  const j=paradeStage(),a=fairStalls[j],day=townDay();
  if(!a||!hereAt(a)||distanceTo(a)>1.9)return;
  options.unshift(['✦ '+paradeNames[gardenSeason()][j],()=>{
    if(day!==townDay()||paradeStage()!==j||!hereAt(a))return;
    if(!exchange(j===2?{coins:8}:{},{parade:day*4+j+1}))return;
    gesture(j?'build':'fruit',a);ringBell(j+1);
    if(j===2){finale=s.time;message(todayFair()[0]+' · +8 风币')}
    else message('向东 · '+paradeNames[gardenSeason()][j+1]);
    hud();
  }]);
}
const star={},showerBits={};
function drawParade(){
  const on=fairDay()&&distanceTo(lodge)<23&&s.depth<1;
  if(!on&&!star.active)return;
  star.active=on;
  const k=gardenSeason(),c=todayFair()[4],j=paradeStage(),snow=k===3;
  fairStalls.forEach((a,i)=>decorate(a,on?210+k*3+i+(i<j?30:0):0,()=>{
    const g=batch(),wood=0x994824;
    for(const x of [-.84,.84]){
      g.box(x,.89,0,.09,2.79,.09,wood);
      g.orb(x,1.9,.24,.16,.25,.16,i<j?0xffac45:c,i<j?18:0);
    }
    for(let n=-3;n<=3;n++){
      const x=n*.31;
      if((!snow||!i)&&!(k===1&&i===2)){
        g.box(x,2.32,0,.31,.14,1.18,n%2?c:0xffecb5);
        g.orb(x,2.23,.55,.16,.16,.05,n%2?c:0xffecb5);
      }
      if(snow){
        if(n)continue;
        g.orb(0,.54,0,.56,.63,.56,0xedfaff);
        if(i){
          g.orb(0,1.36,0,.4,.4,.4,0xffffff);
          g.orb(0,1.06,0,.42,.11,.42,0xe84336);
          for(const d of [-1,1])g.orb(.14*d,1.42,.37,.05,.05,.05,wood);
          g.orb(0,1.32,.41,.06,.06,.16,0xff7733);
        }
      }else{
        g.box(x,.29,0,.31,.92,.78,wood);
        if(k===2&&i===2){
          g.box(x,.76,0,.31,.07,1.04,0xffdf96);
          if(j===3&&n%2){
            g.orb(x,.82,0,.26,.045,.3,0xffffea);
            for(let h=-1;h<=1;h++)g.orb(x+.08*h,.97,.13*h,.14,.15,.15,h?0xcf4224:0xea983c);
          }
        }else if(k===1&&!i)g.orb(x,.81,0,.14,.09,.21,n%2?0xffbaa3:0xffedcd);
        else if(k===1)g.lathe(x,.75,0,[[0,.1],[.32+.14*cos(n),.12]],8,n%2?0xe55639:c);
        else for(let l=-1;l<=1;l++){
          const y=1.17+.12*sin(n*7+l);
          g.rod([x,.73,l*.16],[x,y,l*.2],.025,k?c:0x578940);
          g.orb(x,y,l*.2,.105,k?.22:.11,.11,(l+n)%2?c:0xffdf72);
        }
      }
    }
    return g.mesh(scene);
  }));
  Object.assign(star,fairStalls[j]?{x:fairStalls[j].x,z:29}:{x:0,z:0});
  const m=decorate(star,on&&j<3?225:0,()=>{
    const g=batch();
    for(let i=0;i<2;i++)g.orb(0,0,0,i?.09:.27,i?.35:.08,.09,0xffdc43,18);
    return g.mesh(scene);
  });
  if(m)m.position.y+=1.65+.13*sin(s.time*4);
  const t=s.time-finale;
  showerBits.x=-1;showerBits.z=27;
  const b=decorate(showerBits,on&&t>=0&&t<6&&j===3?226+k:0,()=>{
    const g=batch();
    for(let i=0;i<52;i++){
      const r=.55+.45*cos(i*53);
      g.orb(r*cos(i*8),r*sin(i*8),.35*sin(i*19),.034,.052,.033,i%2?c:0xffda64,18,5);
    }
    return g.mesh(scene);
  });
  if(b){
    const u=t%1.5/1.5;
    b.position.y+=k===1?4.4-u*u:3-u*2;
    b.position.x+=sin(floor(t/1.5)*4);
    b.scale.setScalar(.1+2.2*sin(u*PI));b.rotation.y=t;
  }
}
