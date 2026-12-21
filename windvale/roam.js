// Visible resources and local interactions are independent of the chapter list.
// Stable keys make regeneration survive warp and reload. Time only advances in play.
const stallArt=[],patches=[],patchCells=new Map(),patchModels={},outdoors=[];
let neighbourhood=[],lastCell='',lastBeat=0,fieldPrimary=false,fieldSecondary=false,fieldTarget=null;
const walkFlags=[{x:4.4,z:48.2},{x:8.6,z:46.8}];
const scrollSite={x:-4.6,z:45.5},ferry={x:-13.6,z:7.9},kitchen={x:-16.6,z:22.2};
const keysOfPatch=['wood','berry','sand'];
field('regrow',{},0,v=>{
  const valid={};
  if(v&&typeof v==='object')for(const key in v)
    if(/^\d{1,4}$/.test(key)&&Number.isInteger(v[key])&&v[key]>0&&v[key]<=150)valid[key]=v[key];
  return valid;
});
function nearbyPatches(){
  const cellX=floor(s.x/12),cellZ=floor(s.z/12),id=cellX+','+cellZ;
  if(lastCell!==id){
    lastCell=id;neighbourhood=[];
    for(let u=cellX-1;u<=cellX+1;u++)for(let v=cellZ-1;v<=cellZ+1;v++)
      neighbourhood.push(...patchCells.get(u+','+v)||[]);
  }
  return neighbourhood;
}
function populate(){
  function add(x,z,kind,trail=false){
    const y=bed(x,z);
    if(!trail&&(y<.12||abs(bed(x+.42,z)-bed(x-.42,z))>1.22||abs(bed(x,z+.42)-bed(x,z-.42))>1.22))return;
    const id=floor(x/12)+','+floor(z/12);
    if(!patchCells.has(id))patchCells.set(id,[]);
    const a={x,y,z,kind,id:patches.length};
    if(trail)guidedSupplies.push(a);
    patches.push(a);patchCells.get(id).push(a);
  }
  add(1.24,49.6,'berry');add(-1.54,48.1,'wood');add(1.54,47.2,'sand');
  for(let i=0;i<3;i++)add(9,52.4-4*i,keysOfPatch[i],true);
  const rng=sequence(93373);
  for(let z=16;z<88;z+=5.3){
    if(z>42&&z<59)continue;
    add(2.1*sin((z-54)*.175)+(rng()<.5?-1.48:1.48),z,keysOfPatch[floor(rng()*3)]);
  }
  for(let i=1;i<=10;i++){
    const x=-5*i;
    add(x,14+3*sin(x*.16)+(i%2?-1.65:1.65),keysOfPatch[i%3]);
  }
  for(let x=-145;x<155;x+=9)for(let z=-135;z<=135;z+=9){
    const u=x+rng()*6,v=z+rng()*6,kind=keysOfPatch[floor(rng()*3)];
    if(hollows.some(a=>hypot(a.x-u,a.z-v)<8)||abs(u)<12&&v>36&&v<63||road(u,v)<3||hypot(u-plot.x,v-plot.z)<8||
      cottages.some(([a,b])=>hypot(a-u,b-v)<5)||goals.some(a=>hypot(a.x-u,a.z-v)<5))continue;
    add(u,v,bed(u,v)<1.55?'sand':kind);
  }
}
function pickPatch(a){
  if(purse.regrow[a.id]||distanceTo(a)>2.2||abs(s.y-a.y)>2.1)return;
  const fruit=a.kind==='berry'&&palGift(2),star=fruit&&charm(2);
  const hare=joined(1),old=hare&&heart(1),bonus=hare&&!onDuty(1)?1:0;
  const n=min(packLimit()-packLoad(),yieldSize()+(fruit?1:0)+bonus);
  if(!n)return message('背包已满 · 点背包寄售');
  const extra={regrow:{...purse.regrow,[a.id]:a.kind==='sand'?120:75}};
  if(star)extra.q_berry=prime('berry')+1;
  let progress='';
  if(hare){
    const bit=1<<keysOfPatch.indexOf(a.kind);
    extra.hareKinds=purse.hareKinds|bit;
    if(!purse.hareSprint){
      if(!trailKinds)trailTime=45;
      trailKinds|=bit;
      if(trailKinds===7)extra.hareSprint=1;
      progress=trailKinds===7?' · 栗团三味齐了':' · 栗团 '+marks(trailKinds)+'/3 '+Math.ceil(trailTime)+' 秒';
    }
  }
  if(!exchange({[a.kind]:n},extra))return;
  if(tour===3)tourSet(4);
  picked=a;
  s.pickUntil=s.time+.64;
  s.pickSide=cos(s.face)*(a.x-s.x)+sin(s.face)*(a.z-s.z)<0?-1:1;
  if(hare)progress=closer(1,old)||progress;
  if(a.mesh)a.mesh.visible=false;
  sound.cue('stone');message((star?'★ ':'')+items[a.kind].name+' ×'+n+'　·　'+packLoad()+'/'+packLimit()+progress);
}
function fieldMarker(tag){
  const g=batch();
  if(tag.port){
    // The first two quads and last three quads are independently unlockable.
    for(const z of [-.02,.02])
      g.face([-.49,3.04,z],[.22,3.04,z],[.09,2.91,z],[-.49,2.78,z],0xffbc38);
    const wood=0x99512f,trim=0xf4be70;
    g.rod([-.5,-.45,0],[-.5,3.05,0],.065,wood);
    g.rod([-.64,2.67,0],[.54,2.67,0],.05,trim);
    g.face([-.4,2.65,0],[.42,2.65,0],[.42,1.28,0],[-.4,1.28,0],tag.port.color);
    for(const side of [-1,1]){
      const z=.02*side;
      g.face([0,2.35,z],[.26*side,2,z],[0,1.65,z],[-.26*side,2,z],0xffefb9);
    }
    for(const x of [-.29,.4]){
      const h=x<0?.7:.47;
      g.box(x,h/2-.09,.31,.66,h+.16,.63,wood);
      for(const y of [.08,h-.05])g.box(x,y,.31,.7,.07,.67,trim);
    }
    if(tag.port.key==='pot'){
      for(const x of [-.42,-.14])g.lathe(x,.7,.32,[[0,.08],[.18,.14],[.29,.07],[.34,.09]],8,0xb95027);
    }else if(tag.port.key==='herbs'){
      for(let j=0;j<9;j++)g.rod([-.29,.7,.3],[-.29+.24*cos(j*2),1+.12*sin(j*5),.3+.2*sin(j*2)],.055,0x74a844);
    }else if(tag.port.key==='salt'){
      g.lathe(-.29,.7,.3,[[0,.28],[.1,.28],[.23,.23],[.29,.26]],10,0xc19661);
      g.orb(-.29,1,.3,.23,.13,.23,0xfff4cb,7,5);
    }else for(let j=0;j<3;j++)g.orb(-.3,.74,.13+.17*j,.25,.074,.07,0xb3ced0,6,4);
    // Start the adjustable range with three ribbons. Reveal one quad per route.
    for(let i=-1;i<=1;i++){
      const x=.24*i;
      g.face([x-.068,1.32,.03],[x+.068,1.32,.03],[x+.068,.99,.03],[x-.068,.91,.03],0xffc653);
    }
    return g.mesh(scene);
  }
  if(tag==='plot'||tag==='chart'){
    g.rod([0,-.17,0],[0,1.38,0],.073,0x7b4636);
    g.box(0,1,0,1.24,.75,.16,0x94552e);
    g.box(0,1,.09,1.08,.6,.04,0xffdf99);
    if(tag==='plot'){
      g.box(0,.96,.13,.43,.33,.05,0x267566);
      g.face([-.4,1.07,.17],[0,1.26,.17],[.4,1.07,.17],null,0xa95f37);
    }else for(const j of [-1,1])g.rod([-.23,1+.2*j,.14],[.23,1-.2*j,.14],.04,0xad3e31);
  }else if(tag==='kitchen'){
    for(let i=0;i<9;i++)g.orb(.61*sin(i*.698),.11,.61*cos(i*.698),.23,.16,.2,0x776957);
    g.lathe(0,0,0,[[.12,.34],[.46,.45],[.58,.4],[.61,.47]],10,0x26444d);
    g.lathe(0,.56,0,[[0,.4],[.02,0]],10,0xffb349);
    for(const j of [-1,1])g.rod([j*.61,0,0],[j*.61,1.34,0],.06,0x874425);
    g.rod([-.74,1.2,0],[.74,1.2,0],.056,0x79482d);
    g.ring(0,.59,0,.31,.024,0xdba456);
  }else{
    g.rod([0,-.5,0],[0,2.6,0],.056,0x72402a);
    const c=tag==='ferry'?0xe34d32:tag?0x49b6b8:0xffad43;
    g.face([0,2.52,0],[1.42,2.16,0],[.9,2.02,0],[0,1.84,0],Number(c));
    g.ring(0,1.34,0,.37,.04,0xffe196);
    if(tag===1)g.ring(0,.89,0,.22,.034,0xffe196);
  }
  return g.mesh(scene);
}
function buildField(){
  populate();
  for(const [origin,a] of depots.entries())outdoors.push({a,tag:{port:a,origin}});
  for(const [a,tag] of [[plot,'plot'],[scrollSite,'chart'],[ferry,'ferry'],[kitchen,'kitchen'],[walkFlags[0],0],[walkFlags[1],1]])
    outdoors.push({a,tag});
}
const visiblePatches=[],harvest={};
let picked=null,held=null;
// Reuse a single prop per type. The glove frame is local to the posed mesh.
function gatherPose(){
  if(held)held.visible=false;
  const u=1-(s.pickUntil-s.time)/.64;
  if(u>=1){picked=held=null;return}
  const {kind,x,y,z}=picked;
  if(!harvest[kind]){
    const g=batch();
    if(kind==='berry'){
      g.orb(0,0,0,.105,.108,.1,0xfa3823);
      g.orb(.036,.1,0,.084,.028,.048,0x9acd41);
    }else if(kind==='wood')g.rod([-.29,0,0],[.29,0,0],.067,0xb26f42,.048);
    else g.lathe(0,0,0,[[-.13,.062],[.068,.089],[.16,0]],5,0x59f2e7);
    harvest[kind]=g.mesh(scene);
  }
  held=harvest[kind];
  held.visible=traveller.mesh.visible;
  const l=traveller.limbs.find(l=>l.side===s.pickSide),p=held.position;
  const take=sstepGL(.05,.49,u),stow=sstepGL(.62,1,u);
  p.set(0,-.34,0).applyMatrix4(l.elbow.matrixWorld);
  p.set(mix(p.x,.18*s.pickSide,stow),mix(p.y,1.21,stow),mix(p.z,.24,stow));
  p.applyQuaternion(traveller.mesh.quaternion).add(traveller.mesh.position);
  p.set(mix(x,p.x,take),mix(y+.3,p.y,take)+.18*sin(PI*take)+.24*sin(PI*stow),mix(z,p.z,take));
  held.rotation.set(0,-s.face,.52-u);held.scale.setScalar(1-.88*stow);
}
events.push({
  step(dt){
    lastBeat+=dt;
    if(trip?.id===hunting&&distanceTo((trip.pillars||trip.points)[0])>29){stopTrip();message('已离开石阵')}
    if(trip?.id===racing&&trip.result&&!s.air)stopTrip();
    if(lastBeat<1)return;
    lastBeat--;
    let saveNow=false;
    for(const id in purse.regrow){
      const lush=patches[id]?.kind==='berry'&&runoff()&&gardenSeason()<3;
      const n=purse.regrow[id]=max(0,purse.regrow[id]-(lush?2:1));
      if(!n)delete purse.regrow[id];
      if(n%15===0)saveNow=true;
    }
    if(saveNow)bank();
  },
  draw(){
    if(picked)gatherPose();
    for(const a of visiblePatches)a.mesh.visible=false;
    visiblePatches.length=0;
    for(const a of nearbyPatches()){
      const d=hypot(a.x-s.x,a.z-s.z,a.y-s.y);
      if(d>=10||purse.regrow[a.id])continue;
      if(!a.mesh){
        const pool=patchModels[a.kind]??=[];
        const spare=pool.find(m=>!m.visible);
        if(spare)spare.owner.mesh=null;
        else pool.push(pool.length?object(scene,pool[0].geometry):gatheringModel(a.kind));
        a.mesh=spare||pool.at(-1);a.mesh.owner=a;
      }
      if(a.kind==='wood'){
        // Place both ends against the slope, aligned diagonally across the verge.
        const h=a.id*.91+.13;
        const dy=bed(a.x+.4*cos(h),a.z-.4*sin(h))-bed(a.x-.4*cos(h),a.z+.4*sin(h));
        a.mesh.rotation.set(0,h,Math.atan2(dy,.8),'YXZ');
      }
      a.mesh.position.set(a.x,a.y-(a.kind==='wood'?.01:.06),a.z);
      a.mesh.scale.setScalar(.84*(1-sstepGL(6.8,10,d)));
      a.mesh.visible=true;visiblePatches.push(a);
    }
    if(distanceTo(kitchen)<16&&purse.counter){
      if(!stallArt.length){
        const g=batch(),lamps=batch();
        g.box(0,.82,-.84,2.9,.13,.64,0xb96d3a);
        for(const j of [-1,1]){
          g.rod([1.18*j,-.35,-.84],[1.18*j,2.55,-.84],.067,0x733a23);
          lamps.orb(j,1.97,-.84,.21,.34,.21,0xffb043);
          lamps.rod([j,1.85,-.84],[j,2.42,-.84],.045,0x954323);
        }
        g.rod([-1.35,2.49,-.84],[1.35,2.49,-.84],.072,0x733a23);
        for(const j of [g,lamps]){
          const m=j.mesh(scene);
          m.position.set(kitchen.x,bed(kitchen.x,kitchen.z),kitchen.z);stallArt.push(m);
        }
      }
    }
    stallArt.forEach((m,i)=>m.visible=purse.counter>i&&distanceTo(kitchen)<16);
    drawCaravan();
    for(const o of outdoors){
      const {a,tag}=o,d=distanceTo(a);
      const range=tag.port?8:16;
      if(d>range||tag==='plot'&&purse.cabin||tag==='chart'&&trip?.id===hunting){if(o.m)o.m.visible=false;continue}
      o.m??=fieldMarker(tag);o.m.visible=true;
      if(tag.port){
        const geo=o.m.geometry;
        const start=sailRank()===4?0:12;
        geo.setDrawRange(start,geo.index.count-start-6*(3-routeCount(tag.origin)));
      }
      o.m.position.set(a.x,bed(a.x,a.z),a.z);
      o.m.scale.setScalar(1-sstepGL(range*.75,range,d));
    }
  },
  reset(){lastBeat=0;fieldTarget=null;shoreCache=null}
});
function guideEntry(id){
  const dest=[walkFlags[0],patches.filter(a=>!purse.regrow[a.id]).sort((a,b)=>distanceTo(a)-distanceTo(b))[0],{x:-10,z:9},scrollSite,plot,purse.bond>=3?petHome:petMeadow,kitchen,windGate,ferry,seals[0]][id];
  if(id===friendship&&petPage||!dest||distanceTo(dest)<2)return;
  entry('沿途指引 · '+Math.round(distanceTo(dest))+' m',()=>{
    fieldTarget={...dest,title:chapters[id].title};backToWorld();hud();
  });
}
function localPatch(){
  let best,dist=2.2;
  for(const a of nearbyPatches()){
    if(purse.regrow[a.id]||abs(s.y-a.y)>2.1)continue;
    const d=distanceTo(a);
    if(d<dist){best=a;dist=d}
  }
  return best;
}
function approach(){
  if(s.air||s.vault||s.climb||trip)return [];
  const portCall=moonVault.near()||moonVault.outside()||marine.offer();
  if(portCall)return portCall;
  if(s.swimming){
    if(s.depth>4&&hypot(distanceTo(seals[0]),s.y-seals[0].y)<4.3)return [['潜探 · 沉星盘',()=>travel(()=>salvage(true))]];
    return [];
  }
  if(inGrotto()||atShop())return [];
  const options=[];
  function nearAt(a,r){return a&&distanceTo(a)<r&&abs(s.y-(a.y??bed(a.x,a.z)))<2.4}
  if(nearAt(windGate,2.1))options.push([['架梁 · 2 木','点亮 · 1 砂 6 币','乘风过湖'][purse.spire],()=>siteTrip(true).act()]);
  if(pal?.mesh.visible&&distanceTo(pal)<2.6&&pal.mode!=='flee'&&!s.running){
    if(purse.bond<3)options.push([purse.bond?'喂小杏':'轻抚小杏',()=>meetPal(true).act()]);
    else if(!purse.along&&!purse.escorts)options.push(['小杏 · 同行',()=>{exchange({},{along:1});message('小杏跟上了')}]);
  }
  const {guest,meal}=serviceOrder();
  if(nearAt(guest,2.7)&&purse[meal])options.push(['交付'+items[meal].name,()=>delivery(true).act()]);
  if(nearAt(kitchen,2.2))options.push(['野炊 · 开摊',()=>showBook(hearthBook)]);
  if(purse.cabin&&nearAt({x:plot.x+3.7,z:plot.z+1},2.05)){
    const ripe=purse.crop===61,growing=purse.crop>0;
    options.push([ripe?'收割金麦':growing?'红果施肥':'播种金麦',()=>{
      const delta=ripe?{wheat:3}:growing?{berry:-1}:{seed:-1};
      const extra=ripe?{crop:0,harvests:purse.harvests+1}:{crop:growing?min(61,purse.crop+20):1};
      if(!exchange(delta,extra))return message(ripe?'需要 3 格空位':growing?'需要红果':'在背包购买麦种');
      sound.cue('grass');message(ripe?'金麦 ×3':growing?'麦苗长高了':'种下金麦');
    }]);
  }
  if(nearAt(plot,4.75))options.push([purse.cabin?'打理小院':'勘察地基',purse.cabin?tendYard:()=>showBook(villageHome)]);
  if(nearAt(scrollSite,2.25))options.push(['读残卷',()=>travel(()=>seekGem(chartFor(purse.maps),true))],['星盘解谜',()=>travel(()=>starHunt(true))]);
  for(const [j,a] of walkFlags.entries())if(nearAt(a,2.05))options.push(['试飞 · '+circuits[j].name,()=>travel(()=>startCircuit(j,true))],['逐风技巧赛',()=>travel(()=>startCircuit(j,true,true))]);
  if(nearAt(ferry,2.25))options.unshift(['出航 · 迷雾岛',()=>travel(()=>landfall(false,true))],['浓雾 · 双倍运费',()=>travel(()=>landfall(true,true))]);
  localActions(nearAt,options);
  const node=localPatch();
  if(node)options.unshift(['采集 · '+items[node.kind].name,()=>pickPatch(node)]);
  const tree=world.traces.near.find(b=>b.root.id&&nearAt(b.root.fruit||b,1.94)&&!purse.regrow[b.root.id]);
  if(tree){
    const {root}=tree,fruit=root.fruit;
    if(!fruit)options.push(['摇树',()=>{
      tree.hit=tree.scare=s.time;tree.sign=1;
      const x=tree.x+tree.u,z=tree.z+tree.v;
      root.fruit={x,z,y:bed(x,z),t:s.time,id:root.id,kind:'berry'};
      sound.cue('grass');
    }]);
    else if(s.time-fruit.t>.64&&nearAt(fruit,2.2))options.unshift(['捡红果',()=>{pickPatch(fruit);if(purse.regrow[root.id])delete root.fruit}]);
  }
  const bank=shoreCast();
  if(bank)options.push([['湖钓','海钓','溪钓'][bank.kind]+' · 拿竿',()=>travel(()=>angleFish(+(s.x>-4),!!purse.hook,bank))]);
  coastOptions(options,nearAt);
  villageActions(options,nearAt);snowAction(options);
  const depot=depots.find(a=>nearAt(a,2.5)&&hereAt(a));
  if(depot){
    if(purse.islandSeed&&atCaravan())options.unshift(['行商 · 岑舟',()=>showBook(-9)]);
    options.unshift([depot.title+'货栈',visitDepot]);
  }
  wildAction(options);
  const counter=guildSites[floor((purse.guildOrder-1)/4)];
  const order=counter&&nearAt(counter,2.55)?signedGuild():null;
  if(order){
    if(readyGuild(order))options.unshift(['交付'+order.name,()=>settleGuild(order,true)]);
    else options.unshift(['查看商单 · '+order.name,()=>showBook(-6)]);
  }
  return options;
}
function fieldHud(){
  el('extra').hidden=true;fieldPrimary=fieldSecondary=false;
  if(trip){
    const alt=trip.alt?.();
    if(alt){fieldSecondary=alt[0];label('extra',alt[0]);el('extra').hidden=false;return}
    // The guide can point to a stone or plot while a nearby harvest remains available.
    if(!trip.timed&&trip.id!==stallsBook&&!s.air&&!s.swimming&&!s.climb){
      const a=localPatch();
      if(a){fieldSecondary=a;label('extra','采集 · '+items[a.kind].name);el('extra').hidden=false}
    }
    return;
  }
  if(fieldTarget){
    if(fieldTarget.caravan){
      const port=depots[traderStop()];
      fieldTarget.x=port.x;fieldTarget.z=port.z;fieldTarget.title='岑舟 · '+port.title;
    }
    if(fieldTarget.neighbour){
      const a=fieldTarget.tracking?trailDeer():fieldTarget.neighbour;
      if(fieldTarget.tracking)fieldTarget.title=distanceTo(a)<9?(a.mode==='flee'?'受惊 · 稍候':distanceTo(a)<4?'退后几步':'面向鹿停步'):a.title;
      fieldTarget.x=a.x;fieldTarget.z=a.z;
    }
    if(fieldTarget.companion&&hereAt(fieldTarget))el('heading').hidden=true;
    else if(!fieldTarget.companion&&!fieldTarget.tracking&&distanceTo(fieldTarget)<2.1)fieldTarget=null;
    else pointTo(fieldTarget,fieldTarget.title);
  }
  if(s.glide&&!s.draft&&s.windBank>0){
    label('goal','掠风 '+floor(100*s.windBank)+'% · '+Math.round(s.airspeed*3.6)+' km/h');
    if(s.windBank>=1){
      label('action','借风拔高');el('action').hidden=false;
      fieldSecondary='借风平冲';label('extra',fieldSecondary);el('extra').hidden=false;
    }
  }
  const list=approach();
  if(el('action').hidden&&list.length){
    fieldPrimary=list.shift()[0];label('action',fieldPrimary);el('action').hidden=false;
  }
  if(list.length&&el('rest').hidden){
    fieldSecondary=list[0][0];label('extra',fieldSecondary);el('extra').hidden=false;
  }
}
function useField(second){
  const name=second?fieldSecondary:fieldPrimary;
  if(!name||paused)return false;
  if(name==='借风平冲'&&!trip&&s.glide&&s.windBank>=1){
    s.windBank=0;s.jet=charm(3)?1.85:1.25;s.airspeed=max(18,s.airspeed);ringBell(1);hud();return true;
  }
  if(trip){
    const alt=trip.alt?.();
    if(alt&&alt[0]===name){alt[1]();if(!paused)hud();return true}
    if(typeof name==='object'&&name===localPatch()){pickPatch(name);hud()}
    return false;
  }
  const act=approach().find(([title])=>title===name);
  if(act)act[1]();
  if(!paused)hud();
  return true;
}
