// Pins are waypoints, never warps. Distances are measured in world metres.
function markPath(e){
  const m=el('map'),r=m.getBoundingClientRect();
  const x=((e.clientX-r.left)/r.width-.5)*m.width/1.55;
  const z=((e.clientY-r.top)/r.height-.5)*m.height/1.55;
  fieldTarget=fieldTarget&&hypot(x-fieldTarget.x,z-fieldTarget.z)<12?null:{x,z,title:'我的路标'};
  drawMap();
}
function crosswind(){
  if((!trip||trip.relay)&&s.glide&&!s.draft&&s.windBank>=1){
    s.windBank=0;s.gust=.65;s.airspeed+=4.5;ringBell(1);return true;
  }
}
function localActions(nearAt,options){
  if(lightCount&&nearAt(festival,2.6)){
    if(lightCount>=10)options.unshift(['灯门起飞',gateLift]);
    if(lightCount>=4)options.unshift(['山海接力',()=>travel(lanternRelay)]);
    else options.push(['风物印记 · '+lightCount,recordPage]);
  }
  surveyFind(options);
  yardOptions(nearAt,options);
  worksOptions(nearAt,options);
  if(nearAt(kitchen,2.2)){
    options.push(['村口交货',deliverLot]);
    if(dishes.some(k=>purse[k])){
      const guided=purse.tables||dishes.filter(k=>purse[k]).length>=4;
      const run=['连续营业',()=>travel(rushHour)];
      if(guided)options.unshift(run);else options.push(run);
    }
  }
}
function pointWalk(p,title){
  fieldTarget={...p,title};backToWorld();hud();
}
function spread(page,name,msg=''){
  showBook(page,msg);el('entries').replaceChildren();
  label('bookTitle',name);
  entry('‹ '+chapters[page].title,()=>showBook(page),'indexLink');
}

// The lantern arch is built from permanent milestones, including old saves.
// No separate claim queue. Entries stay lit after spending or remodelling.
field('stamps',0,1023);
field('relayBest',0,90000);
const festival={x:-8,z:29,title:'山海灯门'};
const ink=[
  ['穿云','青环三连','star'],['山货','交付一批村货','wood'],
  ['逐鳞','放流一种鱼','trout'],['听砂','复原一幅古图','gem0'],
  ['四季','两次丰收','wheat'],['结伴','寻完三串足印','truffle'],
  ['百味','三桌完美连单','soup'],['引风','校准一座风轮','sand'],
  ['归帆','三色契约返航','pearl'],['沉星','双珠出水','disc']
];
let lightCount=0;
function lightLedger(){
  const p=purse;
  const milestones=[max(p.chain0,p.chain1)>=3,p.shipments,p.released,p.dig>=3,p.harvests>=2,
    p.trails,p.runBest>=3,p.works,p.vaults,p.twin];
  lightCount=0;
  for(let i=0;i<10;i++){
    if(milestones[i])p.stamps|=1<<i;
    if(p.stamps&1<<i)lightCount++;
  }
}
function recordPage(){
  showBook(-3);
}
function stampsPage(){
  const list=el('entries');
  note('每枚印记点亮村南一盏灯。四盏可跑山海接力，七盏后起跑可直接乘风，十盏齐明可在灯门随时起飞。');
  const grid=document.createElement('div');grid.className='starPads';list.append(grid);
  ink.forEach(([name,task,id],i)=>{
    const b=packButton(grid,'',()=>showBook(i),!!(purse.stamps&1<<i));
    b.innerHTML=miniature(id)+'<span>'+name+'<small>'+task+'</small></span>';
  });
  entry('指向村南灯门'+(purse.relayBest?' · '+(purse.relayBest/1000).toFixed(2)+' 秒':''),()=>{
    if(trip)return again('请先结束当前活动');
    pointWalk(festival,festival.title);
  },'on');
  note('限时 90 秒。按喜欢的顺序穿过四盏路灯，回到灯门。每处补充体力，可切换追踪方向。首次完赛 +30 币，跑进 32 秒和 22 秒各再奖 15 币。');
}
let festivalArt,lanterns;
function lanternGate(){
  const g=batch(),lights=batch();
  for(const j of [-1,1]){
    g.lathe(j*2.25,0,0,[[-1,.42],[.32,.42],[.47,.31],[3.85,.15],[4.22,.28],[4.45,0]],8,0x9f4933);
    g.rod([j*2.25,2.35,0],[j*.94,3.55,0],.117,0xe4aa54);
    g.rod([0,4.2,0],[j*2.94,3.84,0],.26,0x287168,.16,8);
    g.face([j*2.21,3.37,.04],[j*1.54,3.37,.04],[j*1.55,1.54,.04],[j*2.21,1.18,.04],0x329687);
  }
  g.rod([-2.65,3.52,0],[2.65,3.52,0],.12,0xb36a33);
  lights.lathe(0,0,0,[[-.29,.09],[-.19,.19],[.12,.22],[.26,.14],[.29,0]],8,0xff9a41);
  lights.rod([0,-.51,0],[0,-.22,0],.04,0xc24d29);
  const m=g.mesh(scene);m.position.set(festival.x,bed(festival.x,festival.z),festival.z);
  const geo=lights.geometry();
  return [m,...Array.from({length:10},(_,i)=>{
    const o=object(scene,geo);
    o.position.set(festival.x+(i-4.5)*.435,m.position.y+3.22,festival.z+.18);
    return o;
  })];
}
events.push({draw(){
  const near=lightCount&&distanceTo(festival)<36&&!betweenLens(festival,2.85,4.45);
  if(near)festivalArt??=lanternGate();
  if(festivalArt)festivalArt.forEach((m,i)=>m.visible=!!near&&i<=lightCount);
}});
function gateLift(){
  s.air=s.glide=true;s.tailwind=.86;s.vy=13;ringBell(1);
}
function lanternRelay(){
  const targets=[{x:-6,z:45,title:'石阵'},{x:1,z:58,title:'草坡'},{x:9,z:43,title:'东林'},{x:2,z:24,title:'湖畔'}];
  if(!lanterns){
    const g=batch();
    g.ring(0,2.37,0,2.16,.073,0xffd971,0,32);
    for(const j of [-1,1]){
      g.rod([j*2,0,0],[j*2,3.1,0],.074,0x8c5633);
      g.orb(j*2,3.14,0,.33,.46,.33,0xff8651);
    }
    const geo=g.geometry();lanterns=targets.map(()=>object(scene,geo));
  }
  targets.forEach((q,i)=>{
    const m=lanterns[i];m.visible=true;
    m.position.set(q.x,bed(q.x,q.z),q.z);
  });
  let left=targets.slice(),time=0,aim=0,launch=lightCount>=7;
  function finish(){
    const ms=Math.round(time*1000),last=purse.relayBest;
    const bonus=(last?0:30)+15*[32000,22000].filter(n=>ms<=n&&(!last||last>n)).length;
    if(!last||ms<last)exchange({coins:bonus},{relayBest:ms});
    stopTrip();message('接力 '+time.toFixed(2)+' 秒'+(bonus?' · +'+bonus+' 币':''));ringBell(3);
  }
  return {id:racing,timed:true,relay:true,targets,
    hud(){
      pointTo(left[aim]||festival,(left[aim]||festival).title);
      label('goal','接力 '+(4-left.length)+'/4 · '+(90-time).toFixed(1)+'s');
      return launch?'乘风起跑':s.windBank>=1?'借风拔高':'';
    },
    act(){if(launch){launch=false;gateLift()}else crosswind()},
    alt(){if(left.length>1)return ['换方向',()=>aim=(aim+1)%left.length]},
    step(dt){
      time+=dt;
      if(time>=90){stopTrip();message('接力超时 · 再试一次');return}
      if(distanceTo(festival)>3||s.air)launch=false;
      if(!left.length){if(distanceTo(festival)<2.85&&abs(s.y-bed(festival.x,festival.z))<4)finish();return}
      for(const [i,p] of left.entries()){
        if(distanceTo(p)>2.45||abs(s.y-bed(p.x,p.z)-1.75)>3.35)continue;
        lanterns[targets.indexOf(p)].visible=false;left.splice(i,1);
        s.energy=min(1,s.energy+.38);ringBell(1);aim=0;
        for(let j=1;j<left.length;j++)if(distanceTo(left[j])<distanceTo(left[aim]))aim=j;
        break;
      }
    },
    draw(){for(const m of lanterns)if(m.visible)m.rotation.y=-yaw},
    stop(){for(const m of lanterns)m.visible=false}
  };
}

// Test the oblique sight line against each structure's shallow facade.
// No frame allocations and no geometry changes on the original route.
function betweenLens(a,width,height){
  const lens=camera.position,dx=lens.x-s.x,dz=lens.z-s.z;
  const t=abs(dz)>.05?(a.z-s.z)/dz:-1;
  if(t<.04||t>1.12||abs(s.x+dx*t-a.x)>width)return false;
  const y=mix(s.y+1.15,lens.y,min(t,1))-bed(a.x,a.z);
  return y>-.6&&y<height;
}

// The three notes still open the ordinary lift. Only the far seal diverts it.
field('chord',0,6);
let heldSeal=-1,atCourt=false,streamers,lastStarZ;
events.push({step(){
  const n=purse.chord,prev=lastStarZ;lastStarZ=s.glide&&!trip?s.z:null;
  if(n===6||trip)return;
  function soundSeal(next,text){
    purse.chord=next;bank();message(text);ringBell(min(3,next-1));
    world.chime.strike({x:s.x,y:s.y+.16,z:s.z,ink:0x83ffed},s.time);
  }
  if(n<2){
    const a=relics[n];
    if(!s.air&&(save.echo&a.bit)&&hypot(s.x-a.x,s.z-a.z,s.y-a.y)<1.24)
      soundSeal(n+1,n?'岩音亮一点 · 去林中找第三印':'泉音亮两点 · 去萤石洞听岩音');
    return;
  }
  if(n===5&&s.glide){
    if(s.draft){
      if(starLift(s.draft)&&s.draft.time>=4){
        s.draft=null;message('顺风滑翔 · 从晶石旁穿过星环');
      }
    }else if(s.z<=-117&&prev!=null&&prev> -117&&hypot(s.x+46,s.y-43)<3.7)
      soundSeal(6,'穿过星环 · 找到信使的流星翼穗');
    return;
  }
  const near=save.echo===7&&!s.air&&hypot(s.x+38,s.z+68.8,s.y-3.37)<2.6;
  if(!near){heldSeal=-1;atCourt=false;return}
  const hint=['按泉、岩、林的顺序踩星点','再踩一点、三点','最后踩三点','站在三点印上乘风穿环'][n-2];
  if(!atCourt)message(hint);
  atCourt=true;
  const i=starPads.findIndex(([x,z])=>hypot(s.x-x,s.z-z)<.56);
  if(i===heldSeal)return;
  heldSeal=i;
  if(i<0)return;
  if(n===5){if(i===2)message(hint);return}
  if(i===n-2)soundSeal(n+1,['泉音 · 再找一点','岩音 · 再找三点','旧信使的航道 · 在此乘风穿环'][i]);
  else if(i!==n-3)soundSeal(2,'重奏 · 两点、一点、三点');
},draw(){
  if(purse.chord===6&&s.glide&&!streamers){
    const b=batch();
    for(const k of [-1,1]){
      b.rod([.74*k,.22,1.14],[.98*k,-.49,2.27],.078,0x52ecea,.011,5,12);
      for(let i=0;i<3;i++)b.orb(k*(.88+i*.05),-.205-i*.14,1.82+i*.22,.076,.076,.13,gold,4,4);
    }
    streamers=b.mesh(wing.mesh);
  }
  if(streamers){
    streamers.visible=purse.chord===6;
    streamers.rotation.x=.038*sin(s.time*6);
  }
},reset(){lastStarZ=null;atCourt=false;heldSeal=-1}});

field('blossom',0,1);
events.push({step(){
  if(!save.bloom||purse.blossom||trip||s.air||hypot(s.x+42.4,s.z+118.6,s.y-53)>1.56)return;
  const coins=min(8,9999999-purse.coins);
  if(exchange({coins},{blossom:1})){
    ringBell(3);world.chime.strike({x:-42.4,y:53,z:-118.6,ink:gold},s.time);
    message('风送花开 · 风币 +'+coins);
  }
}});
