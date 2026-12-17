// Positions in metres. Independent of story order and the optional chapter trips.
const shoreTales={
  fawn:{x:8,z:35,title:'藤绳里的幼鹿'},
  refuge:{x:7.8,z:32.7,title:'幼鹿的回声'},
  drift:[{x:27.5,z:9.7,title:'搁浅的漂流匣'},{x:33.8,z:-34.6,title:'搁浅的漂流匣'}],
  trader:[{x:4.5,z:28.7,title:'栖蒲'},{x:37.7,z:13.4,title:'栖蒲'},{x:38.6,z:30.5,title:'栖蒲'}],
  light:{x:33.3,z:11.4,title:'雨歇潮纹'},
  ruin:{x:36.1,z:31.3,title:'旧渡台'}
};
for(const [key,limit] of Object.entries({encSeen:31,encFawn:2,encRelease:864000000,encDrift:2,encTrade:360001,encLight:1,encRuin:4,encKeeper:1}))
  field(key,0,limit);
const quayStones=[[-1.9,.43,'芦叶'],[.16,-1.18,'归舟'],[1.88,.38,'灯火']];
let fawnRig,peddlerRig,netMesh,crateMesh,lightMesh,ruinMesh,seamMesh;
let driftSite,tradeSite,lastCoast=-1,calmFawn=0,soakedBank=false,lightUntil=0,freedAt=-20;
const coastActor={title:'栖蒲'};

function closeCoast(site,r){
  return hypot(s.x-site.x,s.z-site.z)<r&&abs(s.y-max(0,bed(site.x,site.z)))<2.4;
}
function coastRemember(bit){
  if(purse.encSeen&bit)return;
  exchange({},{encSeen:purse.encSeen|bit});
}
function coastArt(kind){
  const g=batch(),rope=0xb19861,iron=0x365f60,stone=0x777f76,goldInk=0xd6af58;
  if(kind==='net'){
    for(const x of [-.77,.77]){
      g.rod([x,-.24,-.45],[x,.67,-.45],.092,0x74523a,.067,6);
      for(const z of [-.43,.5])g.rod([x,.1,z],[0,.55,z*.96],.028,rope,.02,5);
    }
    for(let j=-2;j<=2;j++)g.rod([-.77,.13+j*.068,-.45],[.77,.45-j*.07,.56],.022,rope,.022,5);
    g.ring(.12,.54,.58,.096,.019,0xbb7540,4,10);
  }else if(kind==='drift'){
    g.box(0,.06,0,.94,.44,.65,0x9d6b41,.08,8);
    for(let j=-2;j<=2;j++)g.box(j*.175,.297,0,.165,.075,.67,0xc19259,.08,8);
    for(const x of [-.28,.29]){
      g.box(x,.345,0,.072,.033,.64,iron,.08,3);
      g.box(x,.062,.33,.072,.45,.027,iron,.08,3);
    }
    g.box(0,.25,.36,.17,.114,.059,goldInk,.08,3);
    g.rod([-.28,.34,.02],[.29,.35,-.28],.038,0x8e4339);
  }else if(kind==='light'){
    for(let row=0;row<3;row++)for(let i=0;i<19;i++){
      const a=i*.11-.97,r=.86+.57*row;
      const x=r*sin(a),z=r*cos(a)-1.09;
      g.orb(x,.26+.64*cos(a)+row*.19,z,.035,.037,.034,i%5===0?0xffedaf:0x92ecd9,4,5);
      if(i%3===0)g.orb(x*1.56,.47+row*.2,z-.48,.026,.025,.024,0xe0fff2,4,5);
    }
  }else if(kind==='ruin'){
    for(const side of [-1,1]){
      const x=1.36*side,z=-2.05,land=shoreTales.ruin;
      const y=bed(land.x+x,land.z+z)-bed(land.x,land.z);
      g.lathe(x,y,z,[[-.21,.49,.43],[.24,.41,.39],[.67,.33,.35],[1.24,.31,.29],
        [1.42,.38,.33]],7,stone,5,.23*side);
      g.box(x,y+1.43,z,.88,.21,.72,0x8d8f7e,.13*side,5);
    }
    g.box(0,1.58,-2.05,2.95,.35,.63,0xaaa58d,.04,5);
    g.rod([-.92,1.47,-1.71],[.89,1.47,-1.71],.025,iron);
    for(const [x,z] of [[-2.4,-.49],[.12,-2.14],[2.48,-.5]]){
      g.box(x,.08,z,1.45,.53,.84,stone,.26,5);
      g.box(x,.37,z,1.28,.16,.71,0x9b9a7c,.26,5);
    }
    quayStones.forEach(([x,z],i)=>{
      const y=bed(shoreTales.ruin.x+x,shoreTales.ruin.z+z)-bed(shoreTales.ruin.x,shoreTales.ruin.z);
      g.box(x,y+.43,z,.47,1.07,.43,stone,i*.21,5);
      g.box(x,y+.98,z,.55,.17,.52,0xb0a77b,i*.21,5);
      const p=(u,v)=>[x+u,y+v,z+.286];
      if(i===0){
        g.rod(p(0,.54),p(0,.91),.025,iron);
        for(const a of [-1,1])g.rod(p(0,.64),p(a*.13,.79),.025,iron);
      }else if(i===1){
        g.face(p(-.18,.74),p(.18,.74),p(.10,.61),p(-.10,.61),iron,3);
        g.face(p(.015,.9),p(.015,.76),p(-.11,.76),null,iron,3);
      }else{
        g.ring(x,y+.78,z+.282,.105,.022,iron,3,10);
        g.rod(p(0,.53),p(0,.64),.031,iron);
      }
    });
    g.rod([-2.7,.08,1.22],[-1.2,.23,1.41],.23,0x878674,.16,7,5);
  }else{
    g.ring(0,1.51,-1.73,.21,.027,goldInk,4,16);
    g.orb(0,1.51,-1.73,.1,.16,.08,0xffebb2,4);
    g.rod([0,.32,-1.74],[0,1.28,-1.74],.066,iron);
  }
  return g.mesh(scene);
}
function coatOf(site,mesh,y=bed(site.x,site.z)){
  mesh.position.set(site.x,y,site.z);mesh.visible=true;
}
function setCoastSite(current,sites,index){
  return current&&closeCoast(current,8)?current:sites[index];
}
field('wick',0,7);field('wickDay',0,360001);field('leadDeer',0,3);field('beacon',0,1);
const walks=[[7.4,39.6,8,35,'南坡'],[33.1,13.9,37.7,13.4,'东湾'],[5.2,30.5,7.8,32.7,'芦岸']].map(([x,z,u,v,name])=>({x,z,name,end:{x:u,z:v,scent:true}}));
function lostLamp(){
  if(purse.leadDeer)return walks[purse.leadDeer-1];
  if(purse.encFawn<2||townDay()<=max(purse.wickDay,1+floor(purse.encRelease/2400)))return;
  for(let j=0;j<3;j++){
    const i=(townDay()+purse.islandSeed+j)%3;
    if(!(purse.wick&1<<i))return walks[i];
  }
}
let wickArt,garland,glow,echoAt=-20;
field('answered',0,1);
function mothLights(){
  const g=batch();
  for(let j=0;j<55;j++){
    const r=1.4+1.5*sin(j*71)**2;
    g.orb(r*cos(j*5),.7*sin(j*17),r*sin(j*5),.034,.049,.034,j%3?0xffda57:0x78ffee,18,5);
  }
  return g.mesh(scene);
}
function lamps(n){
  const g=batch();
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*.68;
    g.orb(x,0,0,.17,.25,.17,[0xffb74c,0x6afae0,0xff8181][i],18);
    for(const y of [-.22,.22])g.box(x,y,0,.24,.06,.24,0x814833);
    g.ring(x,.34,0,.1,.02,0xebaa48);
    g.rod([x,-.26,0],[x,-.47,0],.03,0xc84225);
  }
  return g.mesh(scene);
}
// A permanent garden on each restored path. Harvest once per game day.
const groves=[{x:7.4,z:39.6},{x:37.7,z:17.4}];
for(const i of [0,1]){
  field('root'+i,0,2);field('bloomDay'+i,0,360001);field('petals'+i,0,15);
}
function livingShore(i){
  return i?purse.encRuin===4:purse.encFawn===2;
}
function groveStage(i){
  return purse['root'+i]?(townDay()>purse['bloomDay'+i]?2:1):0;
}
function groveArt(i,a){
  if(!livingShore(i)||s.depth||distanceTo(a)>22){if(a.mesh)a.mesh.visible=false;return}
  const stage=groveStage(i),fruit=purse['root'+i]===2,season=gardenSeason();
  const crown=purse['petals'+i]===15;
  const key=stage+(stage===2&&!fruit?3*season:0)+12*Number(fruit)+24*Number(crown);
  if(a.kind!==key){
    if(a.mesh)a.mesh.visible=false;
    a.kind=key;
    if(!(a.stock??={})[key]){
      const g=batch();
      for(let j=0;j<16;j++){
        const x=.8*cos(j*2.4),z=.8*sin(j*2.4),base=bed(a.x,a.z);
        const y=bed(a.x+x,a.z+z)-base,b=bed(a.x+x*.65,a.z+z*.65)-base;
        const h=max(y,b)+.44+.21*sin(j*4);
        g.orb(x,y+.03,z,.19,.16,.15,0xab8862,0,5);
        if(!stage)continue;
        g.orb(x*.65,b+.12,z*.65,.24,.21,.19,0x539343,0,5);
        if(stage===2){
          g.rod([x*.65,b+.12,z*.65],[x,h+.22,z],.023,0x80a848);
          if(!fruit)for(let k=0;k<5;k++)g.orb(x+.11*sin(k*1.257),h+.22,z+.11*cos(k*1.257),.087,.066,.087,[0xff93af,0xffda49,0xee7934,0xbfdeff][season],0,5);
          g.orb(x,h+.25,z,.1,.11,.1,fruit?0xe73134:0xffbd21,0,6);
        }
      }
      if(crown){
        g.rod([0,0,0],[0,1.2,0],.05,0x725533);
        g.orb(0,1.31,0,.15,.21,.15,0xffdf69,18);
      }
      a.stock[key]=g.mesh(scene);
    }
    a.mesh=a.stock[key];
  }
  coatOf(a,a.mesh);
}
function groveOptions(list,near){
  groves.forEach((a,i)=>{
    if(!livingShore(i)||!near(a,2.1))return;
    const root='root'+i,day='bloomDay'+i,log='petals'+i,stage=groveStage(i);
    if(!stage)for(const k of [2,1])list.unshift([k===1?'播花 · 麦种×1':'育果 · 红果×1',()=>{
      if(purse[root]||distanceTo(a)>2.2)return;
      gesture('sow',a);
      coastPlay(a,'明早回来看看',k===1?{seed:-1}:{berry:-1},{[root]:k,[day]:townDay()});
    }]);
    if(stage===2){
      const fruit=purse[root]===2,bit=1<<gardenSeason(),rare=(purse[log]|bit)===15&&purse[log]!==15;
      const n=2+Number(purse[i?'trust2':'trust1']>=3)+Number(!!purse.beacon);
      list.unshift([(fruit?'摘红果':'采花制饵')+' ×'+n+(rare?' +雾珠':''),()=>{
        if(groveStage(i)!==2||distanceTo(a)>2.2||bit!==1<<gardenSeason())return;
        gesture('fruit',a);
        coastPlay(a,rare?'四季齐了 · 雾珠与长明灯':'明日再生 · 四季 '+marks(purse[log]|bit)+'/4',{[fruit?'berry':'bait']:n,...rare?{pearl:1}:{}},{[day]:townDay(),[log]:purse[log]|bit});
      }]);
    }
  });
}
function drawCoast(dt){
  const t=s.time;
  if(t-lastCoast<.08)return;
  const elapsed=min(.2,lastCoast<0?dt:t-lastCoast);
  lastCoast=t;
  groves.forEach((a,i)=>groveArt(i,a));
  const {x:rain,y:fog,z:wet}=uniforms.weather.value;
  if(rain>.48&&wet>.29)soakedBank=true;
  if(soakedBank&&rain<.14){lightUntil=t+72;soakedBank=false}
  const clearWater=rain<.16&&(t<lightUntil||fog>.64);
  const {fawn,refuge,drift,trader,light,ruin}=shoreTales;
  const path=lostLamp(),target=purse.leadDeer?path.end:path;
  const night=purse.beacon&&(dusk||watchIndex()===3);
  const young=night?trader[2]:target||(purse.encFawn?refuge:fawn);
  if(glow)glow.visible=false;
  if(night&&!s.depth&&closeCoast(ruin,16)){
    const burst=max(0,1-(t-echoAt)/6);
    glow??=mothLights();coatOf(ruin,glow);
    glow.rotation.set(.18*sin(t),.36*t,.14*cos(t));
    glow.position.y+=1.56+.16*sin(2*t)+burst;
    glow.scale.setScalar(1+.36*burst);
    if(t-echoAt>.64&&t-echoAt<.84&&!glow.replied){glow.replied=true;ringBell(3)}
  }
  if(wickArt)wickArt.visible=false;
  if(garland)garland.visible=false;
  if(!s.depth&&target&&closeCoast(target,16)){
    wickArt??=lamps(1);coatOf(target,wickArt);
    wickArt.position.y+=.84+.07*sin(3*t);
    wickArt.position.x+=.57;
  }
  if(!s.depth&&purse.beacon&&closeCoast(ruin,25)){
    garland??=lamps(3);coatOf(ruin,garland);
    garland.position.y+=2.19;garland.position.z-=2;
    garland.rotation.z=.05*sin(t*2);
  }
  const moving=t-freedAt<6;
  if(netMesh)netMesh.visible=false;
  if(!s.depth&&closeCoast(moving?fawn:young,14)){
    if(!fawnRig){
      fawnRig=makeDeer(scene,young.x,young.z,.56,-.4,false,7591);
      fawnRig.partner=true;fawnRig.title='芦岸幼鹿';
    }
    if(!purse.encFawn){
      netMesh??=coastArt('net');coatOf(fawn,netMesh);
      fawnRig.recall(fawn.x,fawn.z);
    }else if(!moving&&!closeCoast(fawnRig,18)){
      fawnRig.recall(young.x,young.z);
    }
    if(!moving&&hypot(fawnRig.x-young.x,fawnRig.z-young.z)>9)fawnRig.recall(young.x,young.z);
    fawnRig.dam=purse.encFawn?young:null;
    fawnRig.update(s,elapsed);
  }else fawnRig?.hide();
  calmFawn=!purse.encFawn&&closeCoast(fawn,2.75)&&!s.air&&!s.swimming&&s.motion<.13?
    min(1.1,calmFawn+elapsed):0;
  driftSite=setCoastSite(driftSite,drift,+(watchIndex()>1));
  if(!purse.encDrift&&!s.depth&&closeCoast(driftSite,13)){
    crateMesh??=coastArt('drift');
    coatOf(driftSite,crateMesh,.07+.045*cos(2.6*t));
    crateMesh.position.z+=.38*sin(.69*t);
    crateMesh.rotation.set(.075*sin(2.6*t),.34+.25*sin(.63*t),.09*sin(2.1*t));
  }else if(crateMesh)crateMesh.visible=false;
  tradeSite=setCoastSite(tradeSite,trader,rain>.45||purse.encKeeper?2:watchIndex()%2);
  if(!s.depth&&closeCoast(tradeSite,14)){
    peddlerRig??=makeTraveller(scene,bed,2,false,true);
    coastActor.x=tradeSite.x;coastActor.z=tradeSite.z;coastActor.y=bed(tradeSite.x,tradeSite.z);
    Object.assign(coastActor,{face:bearing(tradeSite,s),time:t,phase:0,motion:0,land:0,ring:0,bank:0,wave:0});
    peddlerRig.mesh.visible=true;peddlerRig.pose(coastActor,elapsed);
  }else if(peddlerRig)peddlerRig.mesh.visible=peddlerRig.contact.visible=false;
  if(clearWater&&!s.depth&&closeCoast(light,16)){
    lightMesh??=coastArt('light');coatOf(light,lightMesh);
    lightMesh.rotation.y=.12*sin(t*.93);
    lightMesh.position.y+=.066*sin(1.6*t);
  }else if(lightMesh)lightMesh.visible=false;
  if(!s.depth&&closeCoast(ruin,16)){
    ruinMesh??=coastArt('ruin');coatOf(ruin,ruinMesh);
    if(purse.encRuin===4){seamMesh??=coastArt('lantern');coatOf(ruin,seamMesh)}
  }else{
    if(ruinMesh)ruinMesh.visible=false;
    if(seamMesh)seamMesh.visible=false;
  }
}
function coastPlay(site,text,delta,progress){
  if(!exchange(delta,progress))return message('行囊余量或材料不足');
  ringBell(2);world.chime.strike({...site,y:max(0,bed(site.x,site.z)),ink:0x8be7d2},s.time);
  message(text);
}
function coastOptions(list,near){
  const {fawn,refuge,light,ruin}=shoreTales;
  if(!purse.encFawn&&near(fawn,2.75))list.unshift(['解开藤绳',()=>{
    coastRemember(1);
    if(calmFawn<1.09)return message('把脚步放轻，停一下让幼鹿闻闻你');
    freedAt=s.time;
    coastPlay(fawn,'幼鹿钻出了藤绳',{}, {encFawn:1,encRelease:purse.townTick});
  }]);
  if(purse.encFawn===1&&purse.townTick>=purse.encRelease+250&&near(refuge,2.5))
    list.unshift(['看幼鹿留下的脚印',()=>coastPlay(refuge,'脚印绕过芦苇，去了东岸旧渡台',{coins:4},{encFawn:2})]);
  if(!purse.encDrift&&driftSite&&closeCoast(driftSite,2.85))list.unshift(['捞起漂流匣',()=>{
    coastRemember(2);coastPlay(driftSite,'匣盖刻着「栖蒲」二字',{}, {encDrift:1});
    if(crateMesh)crateMesh.visible=false;
  }]);
  if(tradeSite&&near(tradeSite,2.8))list.unshift(['交谈 · 旅商栖蒲',()=>{coastRemember(4);chat(coastActor)}]);
  if(lightMesh?.visible&&near(light,3.35)&&!purse.encLight)list.unshift(['静看潮纹',()=>{
    coastRemember(8);coastPlay(light,'三道光弧像是芦叶、船和灯',{}, {encLight:1});
  }]);
  groveOptions(list,near);
  const path=lostLamp();
  if(path){
    const i=walks.indexOf(path);
    if(!purse.leadDeer&&near(path,2.4))list.unshift(['跟上幼鹿',()=>{
      if(lostLamp()===path&&!purse.leadDeer)coastPlay(path,'跟着幼鹿去找渡灯',{}, {leadDeer:i+1});
    }]);
    if(purse.leadDeer&&near(path.end,2))list.unshift(['拾起渡灯',()=>{
      if(purse.leadDeer!==i+1)return;
      gesture('fruit',path.end);
      const wick=purse.wick|1<<i;
      coastPlay(path.end,wick===7?'带三盏灯回旧渡台':'渡灯 '+marks(wick)+'/3 · 明日再见',{}, {wick,wickDay:townDay(),leadDeer:0});
    }]);
  }
  if(!near(ruin,4.15))return;
  if(purse.wick===7&&!purse.beacon&&purse.encRuin===4)list.unshift(['挂上三盏渡灯',()=>{
    if(!purse.beacon)coastPlay(ruin,'旧渡台 · 三灯归航',{coins:18},{beacon:1});
  }]);
  if(glow?.visible&&s.time-echoAt>6)list.unshift(['回应鹿铃',()=>{
    echoAt=s.time;glow.replied=false;
    gesture('build',ruin);
    coastPlay(ruin,'萤火随铃声升起。幼鹿还记得你。',{}, {answered:1});
  }]);
  if(!purse.encRuin)list.unshift(['拂去渡台石碑的泥沙',()=>{
    coastRemember(16);exchange({},{encRuin:1});chat(shoreTales.ruin);
  }]);
  else if(purse.encRuin<4){
    const bits=quayStones.map(([x,z,name],i)=>({x:ruin.x+x,z:ruin.z+z,name,i}));
    const nearest=bits.sort((a,b)=>distanceTo(a)-distanceTo(b))[0];
    list.unshift(['重读渡台石碑',()=>chat(shoreTales.ruin)]);
    if(distanceTo(nearest)<1.64)list.unshift(['按下 · '+nearest.name,()=>{
      const order=purse.encRuin-1;
      if(order!==nearest.i)return coastPlay(ruin,'石片弹回原位 · 可重读石碑',{}, {encRuin:1});
      const done=order===2;
      coastPlay(ruin,done?'渡灯重新亮了起来':'石下回响 · '+(order+1)+' / 3',
        done?{coins:8}:{},{encRuin:purse.encRuin+1});
    }]);
  }else list.unshift(['查看旧渡灯',()=>chat(shoreTales.ruin)]);
}
function coastTalk(actor,close){
  const ruin=actor===shoreTales.ruin,returned=purse.encDrift===1;
  const epilogue=purse.encDrift===2&&purse.encRuin===4&&purse.encLight&&!purse.encKeeper;
  const traded=purse.encTrade===townDay();
  label('speaker',ruin?'旧渡台的石刻':'栖蒲 · 行脚商');
  label('words',ruin?purse.encRuin<4?'「芦叶牵住归舟，归舟赶上灯火。」三块石面刻着不同的图案。':
    '灯暖了碑上的字。「给赶夜路的人留盏灯。」旧渡台现在又能望见归舟。':
    returned?'这只匣子是我父亲留的。他以前在东湾守渡台。麻烦你把它交给我，我想把灯绳挂回去。':
    epilogue?'你看到了雨歇时的三道潮纹，也点亮了旧渡灯。父亲的渡口又有了归船的灯。':
    purse.encKeeper&&purse.answered?'每次你一敲铃，那孩子都会竖起耳朵。父亲以前也这样叫它。':
    purse.encKeeper?'渡台入夜就会亮。以后上岸，我在那一带歇脚。':
    traded?'今天交换过物资了。阵雨来时我去旧渡台。':
    '我沿水边走，晨间歇在南坡，午市到浅湾。愿用三份钓饵，换两根香杉木。');
  label('reply',ruin?'记下石刻':returned?'归还漂流匣':epilogue?'收下谢礼':traded||purse.encKeeper?'告别':'交换钓饵');
  el('later').hidden=ruin;
  el('reply').onclick=()=>{
    close();
    if(ruin||(!returned&&!epilogue&&(traded||purse.encKeeper)))return;
    if(returned)coastPlay(tradeSite,'栖蒲收起了父亲的灯绳',{coins:6},{encDrift:2});
    else if(epilogue)coastPlay(tradeSite,'风里又响起旧渡船的铃声',{coins:12},{encKeeper:1});
    else coastPlay(tradeSite,'换得钓饵 ×3',{wood:-2,bait:3},{encTrade:townDay()});
  };
}
function coastJournal(){
  entry('‹  全部玩法',()=>showBook(),'indexLink');
  if(purse.encFawn===2){
    const a=lostLamp();
    note(purse.beacon?purse.answered?'幼鹿每晚回来陪守灯人。':'黄昏去旧渡台听听鹿铃。':purse.wick===7?'修好旧渡台，挂上三盏灯。':a?a.name+'有鹿铃声，沿金灯找幼鹿。':'明日沿岸再会。');
  }
  groves.forEach((a,i)=>{
    if(livingShore(i))note((i?'东湾':'南坡')+' · '+(!purse['root'+i]?'石圈内可种花或红果，选定后常年保留':groveStage(i)===2?'可收获':'明日再来')+' · '+[...'春夏秋冬'].map((v,j)=>purse['petals'+i]&1<<j?'✦'+v:v).join(' '));
  });
  const rows=[
    [1,'芦岸幼鹿',purse.encFawn===2?'幼鹿已能自由跑动，沿岸脚印通往旧渡台。':
      purse.encFawn?'藤绳已经解开。过一会儿沿岸向北看看。':'靠近后停一会儿，再松开藤绳。'],
    [2,'漂流匣',purse.encDrift===2?'漂流匣已还给栖蒲。旧渡台是她父亲曾守的渡口。':
      '匣盖刻着「栖蒲」。找找在南坡或东岸歇脚的行脚商。'],
    [4,'行脚商栖蒲',purse.encKeeper?'旧渡台的灯有了新的守灯人。':
      '晨间在南坡，午后在浅湾，阵雨时在旧渡台歇脚。'],
    [8,'雨歇潮纹','雨初歇或雾浓时，东岸石滩显出芦、舟、灯三道光纹。'],
    [16,'旧渡台',purse.encRuin===4?'按石刻次序复原了渡灯。':'芦叶牵住归舟，归舟赶上灯火。']
  ];
  for(const [bit,title,text] of rows)if(purse.encSeen&bit){const card=document.createElement('div');
    card.className='paper';card.textContent=title;el('entries').append(card);note(text)}
  if(!purse.encSeen)note('散步时留心藤绳、浅滩浮木和雾里的灯光。靠近后，线索会记在这里。');
}
events.push({draw:drawCoast,reset(){
  echoAt=-20;lastCoast=-1;calmFawn=lightUntil=0;freedAt=-20;soakedBank=false;driftSite=tradeSite=null;
  fawnRig?.recall(shoreTales.fawn.x,shoreTales.fawn.z);
  if(seamMesh)seamMesh.visible=false;
}});
