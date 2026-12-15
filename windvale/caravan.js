// Standing is derived from completed work. A repeated sale on a familiar
// route cannot grant another mark. No second counter to migrate or reset.
const sailRanks=['见习','青帆','赤帆','银帆','金帆'],sailSteps=[0,2,8,16,24];
const drawings=[
  ['折叠秤',16,'进货每 3 件才涨 1 币',{pot:1,wood:2,sand:1}],
  ['漆封匣',32,'每站每卖 2 件才降 1 币',{herbs:1,salt:2,wood:3}],
  ['双港货印',54,'每天可交一份双港联单',{pot:2,catchBox:2,sand:3}]
];
field('drafts',0,7);field('fittings',0,7);
field('sampleDay',0,360001);field('samples',0,3);
field('sealDay',0,360001);field('sealCount');
function standing(){
  return routeCount()*2+min(8,purse.guildDone0+purse.guildDone1+purse.guildDone2);
}
function sailRank(){
  const value=standing();
  for(let i=4;i>0;i--)if(value>=sailSteps[i])return i;
  return 0;
}
function promotion(former){
  const rank=sailRank();
  if(rank<=former)return '';
  ensureIsland();
  return ' · 晋升'+sailRanks[rank]+(rank===1?'，岑舟在'+depots[traderStop()].title:'');
}
function traderStop(day=townDay()){
  const seed=purse.islandSeed;
  return (seed+2+((day-1)%4)*(seed%2?3:1))%4;
}
function charterLink(){
  const rank=sailRank();
  entry('行商 · '+sailRanks[rank]+'　'+standing()+' 声望'+(rank&&purse.islandSeed?' · '+depots[traderStop()].title:''),()=>showBook(-9),'townLink');
}
function kitReady(i){return !!(purse.drafts&purse.fittings&1<<i)}
function planNeeds(cost){
  return Object.entries(cost).map(([k,n])=>items[k].name+' '+purse[k]+'/'+n).join('　');
}
function assemble(i){
  if(trip||kitReady(i)||!(purse.drafts&1<<i))return;
  const [name,,,cost]=drawings[i],delta={};
  for(const [k,n] of Object.entries(cost))delta[k]=-n;
  if(!exchange(delta,{fittings:purse.fittings|1<<i}))return again('还缺材料 · 已保留图纸');
  ringBell(3);again(name+'已装好 · 永久生效');
}
function drawPlans(shop,local=false){
  const rank=sailRank(),day=townDay();
  for(const [i,[name,price,tip,cost]] of drawings.entries()){
    const bit=1<<i,owned=purse.drafts&bit;
    if(!shop&&!owned)continue;
    guildCard((kitReady(i)?'✓ ':owned?'待制 · ':sailRanks[i+1]+' · ')+name,tip);
    if(kitReady(i))continue;
    if(owned){
      note(planNeeds(cost));
      if(shop)entry('去工坊制作'+name,()=>{
        showBook(stallsBook);
        el('entries').querySelector('.partitions').children[2].click();
      });
      else entry('制作'+name,()=>assemble(i),'on').disabled=!!trip;
    }else if(rank<=i)note(sailSteps[i+1]+' 声望解锁');
    else{
      note('制作用料　'+planNeeds(cost));
      entry('购图 · '+name+'　−'+price+' 币',()=>{
        if(day!==townDay()||!atCaravan()||sailRank()<=i||purse.drafts&bit)return;
        trade({coins:-price},'图纸已收入工坊',{drafts:purse.drafts|bit});
      },local?'on':'').disabled=!local||purse.coins<price;
    }
  }
}
function atCaravan(){
  return sailRank()>0&&hereAt(depots[traderStop()]);
}
function charterBadge(rank){
  const ink=['#839087','#338485','#ba4931','#7c91a3','#edae39'][rank];
  const flag='<svg aria-hidden="true" viewBox="0 0 56 60" style="float:right;width:44px;margin-left:5px">'+
    '<circle cx="28" cy="28" r="26" fill="#163e40"/><circle cx="28" cy="28" r="24" stroke="#e2be7a" fill="none"/>'+
    '<path fill="'+ink+'" d="M29 8 11 34 29 31Z"/><path fill="#ffefc2" d="M32 14 43 32 32 30ZM10 36Q27 38 46 33L39 40 18 42Z"/>'+
    '<path stroke="#f8bd5d" fill="none" d="M16 45Q27 42 37 44"/></svg>';
  el('entries').lastElementChild.insertAdjacentHTML('afterbegin',flag);
}
function caravanPage(){
  ensureIsland();
  const day=townDay(),rank=sailRank(),j=traderStop(),stop=depots[j],local=atCaravan();
  const next=depots[traderStop(day+1)];
  label('bookTitle','行商 · 岑舟');
  const progress=rank<4?'　距'+sailRanks[rank+1]+'还差 '+(sailSteps[rank+1]-standing()):'　两份货样都可买';
  guildCard(sailRanks[rank]+'　'+standing()+' 声望'+progress,
    rank?'今日 '+stop.title+'　→　明日 '+next.title:'开通一条新商路得 2 点，完成商单每张 1 点，最多计 8 张。');
  charterBadge(rank);
  if(!rank){
    note('到 2 点时，岑舟会带着图纸在四处货栈巡行。先看看哪座岛在急收。');
    entry('查行情',()=>showBook(-8),'on');return;
  }
  if(!local)entry(trip?'结束活动后可拜访':'指路 · '+stop.title+'货栈',()=>{
    if(!trip)pointWalk({...stop,caravan:true},'岑舟 · '+stop.title);
  },'on').disabled=!!trip;
  pageGroups(['货样','图纸','联单'])(()=>{
    const taken=purse.sampleDay===day?purse.samples:0;
    const key=['mullet','wheat','trout','berry'][j],amount=[1,3,1,5][j];
    const bundles=[['远行包','麦香面包 ×1　麦香饵 ×3',10,{loaf:1,bait:3}],
      [stop.title+'精选篮','★ '+items[key].name+' ×'+amount,items[key].value*amount+5,{[key]:amount}]];
    const call=['早潮带来的鲻鱼，留给船队正合适。','晒透的金麦，做面包还是留种？',
      '这尾鳟鱼有晚霞的颜色。','红果甜透了，给小杏留一颗吧。'];
    note(local?'「'+call[j]+'」':stop.title+'货栈 · 到场可选购');
    note(rank===4?'金帆礼遇 · 每样各限一份':'每天挑一份，金帆可各买一份。');
    bundles.forEach(([name,info,price,goods],i)=>{
      const bit=1<<i,bought=taken&bit;
      const offer=entry('',()=>{
        if(!atCaravan()||townDay()!==day)return;
        const used=purse.sampleDay===day?purse.samples:0;
        if(used&bit||used&&sailRank()<4)return;
        const extra={samples:used|bit,sampleDay:day};
        if(i)extra['q_'+key]=prime(key)+amount;
        trade({coins:-price,...goods},'已收到'+name,extra);
      },'goods');
      const state=bought?'✓ 已带走':taken&&rank<4?'明日再来':'−'+price+' 币';
      offer.innerHTML=miniature(i?key:'loaf')+'<span>买'+name+'<small>'+info+'</small></span><b>'+state+'</b>';
      offer.disabled=!!(bought||!local||taken&&rank<4||purse.coins<price);
    });
    note('新商路 +2　商单 +1（已计 '+(standing()-routeCount()*2)+' / 8 点）');
    note('青帆 2 · 折叠秤　赤帆 8 · 漆封匣　银帆 16 · 双港货印　金帆 24 · 金旗与双份选购');
  },()=>drawPlans(true,local),()=>{
    const a=depots[(j+1)%4],b=depots[(j+2+floor((day-1)/4)%2)%4];
    const cargo={[a.key]:2,[b.key]:2};
    const gem='gem'+(purse.islandSeed+day)%3;
    guildCard(a.title+' × '+b.title,planNeeds(cargo));
    if(!kitReady(2))return note('银帆后可买双港货印图纸。制成后每天可交一单，选风币或伙伴坠饰用的宝石。');
    if(purse.sealDay===day)return note('✓ 今日已交付　累计 '+purse.sealCount+' 单');
    note('到'+stop.title+'交货，两份报酬选一份。次日换单。');
    for(const port of [a,b])if(purse[port.key]<2&&!trip){
      entry('补'+port.name+' · '+port.title+'指路',()=>pointWalk(port,port.title+'货栈'));
    }
    for(const coins of [64,34]){
      const jewel=coins===34;
      entry('交货 · '+coins+' 币'+(jewel?' ＋ '+items[gem].name:''),()=>{
        if(!atCaravan()||townDay()!==day||purse.sealDay===day||!kitReady(2))return;
        const delta={coins,[a.key]:-2,[b.key]:-2};
        if(jewel)delta[gem]=1;
        if(!exchange(delta,{sealDay:day,sealCount:min(9999999,purse.sealCount+1)}))return again('货物不足或无法收款 · 保留全部货物');
        ringBell(3);again('联单完成 · +'+coins+' 币'+(jewel?'　'+items[gem].name+' ×1':''));
      }).disabled=!local;
    }
  });
  entry('‹ 群岛商路 · 查行情',()=>showBook(-8),'indexLink');
}

// One articulated visitor, bound to the same stop as the local sales desk.
let caravanRig,brokerTime=-1,brokerStop=-1;
const broker={phase:0,motion:0,land:0,ring:0,bank:0};
function drawCaravan(){
  const j=traderStop(),a=depots[j],d=distanceTo(a);
  if(!purse.islandSeed||s.depth||d>7.8||!sailRank()){
    brokerStop=-1;
    if(caravanRig)caravanRig.mesh.visible=caravanRig.contact.visible=false;
    return;
  }
  caravanRig??=makeTraveller(scene,bed,1,false,true);
  const t=s.time,first=brokerStop!==j;
  if(!first&&d>5&&t-brokerTime<.08)return;
  const dt=first?.15:min(.15,t-brokerTime);
  if(first||d>4)broker.greeting=t;
  brokerTime=t;brokerStop=j;
  broker.x=a.x+1.18;broker.z=a.z+.22;
  broker.y=bed(broker.x,broker.z);
  broker.face=bearing(broker,s);broker.time=t;
  broker.wave=sin(PI*min(1,(t-broker.greeting)/2.2));
  caravanRig.mesh.visible=true;caravanRig.pose(broker,dt);
}
