// Row = origin, column = trading post. The diagonal is stock bought at source.
const depots=[
  {x:4,z:18,title:'晴岬',key:'salt',name:'海盐',cost:4,raw:'sand',color:0x49acbe},
  {x:57,z:-27,title:'赤陶岭',key:'pot',name:'陶壶',cost:6,raw:'wood',color:0xd96544},
  {x:-29,z:9,title:'青岚湖',key:'catchBox',name:'鱼干',cost:5,raw:'dace',color:0x5477ad},
  {x:-49,z:-25,title:'雾松林',key:'herbs',name:'松药',cost:4,raw:'berry',color:0x509671}
];
for(const a of depots)item(a.key,a.name,2);
field('islandSeed',0,4294967295);
field('marketDay',0,360001);
field('marketSky',0,2);
field('marketUse',[],0,v=>Array.from({length:16},(_,i)=>
  Array.isArray(v)&&Number.isInteger(v[i])&&v[i]>=0&&v[i]<=7?v[i]:0));
field('routeMarks',0,65535);
field('routeSales');field('routeSpend');

function ensureIsland(){
  if(!purse.islandSeed)exchange({},{islandSeed:crypto.getRandomValues(new Uint32Array(1))[0]||1});
}
function openMarketDay(){
  if(purse.islandSeed&&purse.marketDay===townDay())return;
  ensureIsland();
  const weather=uniforms.weather.value;
  exchange({},{
    marketDay:townDay(),marketSky:weather.x>.42?1:weather.y>.42?2:0,marketUse:Array(16).fill(0)});
}
function routeCount(origin){
  let marks=purse.routeMarks&0x7bde,count=0;
  if(origin!==undefined)marks=(marks>>(origin*4))&15;
  while(marks){count++;marks&=marks-1}
  return count;
}
function hotPort(i,day){
  // Each origin visits all three buyers over three days. Change the circuit
  // in the next cycle without touching the world-generation random stream.
  const cycle=floor((day-1)/3);
  const shift=cycle?floor(sequence(purse.islandSeed^Math.imul(cycle,104729))()*3):0;
  return (i+1+(purse.islandSeed+day+shift)%3)%4;
}
function portQuote(i,j){
  const index=i*4+j,used=purse.marketUse[index],source=i===j;
  const random=sequence(purse.islandSeed^Math.imul(townDay(),7919)^Math.imul(index,104729));
  const hot=hotPort(i,townDay())===j;
  const stock=(source?4+Number(routeCount()>=8):hot?4:2)+floor(random()*3);
  const weather=purse.marketSky;
  const boost=weather===1&&(i===0||i===3)||weather===2&&i===2;
  let base=depots[i].cost;
  if(source)base+=floor(random()*2);
  else base+=seasonPrice(i)+floor(random()*4)+(hot?6:1)+(boost?2:0);
  const stride=source?(kitReady(0)?3:2):(kitReady(1)?2:1);
  const bonus=!source&&!used&&onDuty(1)?heart(1)>=4?5:3:0;
  const price=n=>source?base+floor((used+n)/stride):max(2,base-floor((used+n)/stride))+(n?0:bonus);
  return {left:max(0,stock-used),index,hot,price,used,bonus};
}
function portDeal(i,j,quote,n,barter=false){
  if(!hereAt(depots[j])||purse.marketDay!==townDay()||![1,3].includes(n))return;
  if(purse.marketUse[quote.index]!==quote.used)return;
  const a=depots[i],buy=i===j,q=portQuote(i,j),uses=purse.marketUse.slice();
  if(q.left<n)return again('今日余量不足');
  const delta={[a.key]:buy?n:-n},extra={marketUse:uses};
  uses[q.index]+=n;
  let amount=0;
  for(let t=0;t<n;t++)amount+=q.price(t);
  if(barter){
    if(!buy||n!==1||purse[a.raw]<=prime(a.raw))return again('需要普通'+items[a.raw].name+'一件，精选会留在背包。');
    delta[a.raw]=-1;
  }else{
    delta.coins=buy?-amount:amount;
    const account=buy?'routeSpend':'routeSales';
    extra[account]=min(9999999,purse[account]+amount);
  }
  if(!buy&&joined(1))extra.hareStops=purse.hareStops|1<<j;
  if(!buy)extra.routeMarks=purse.routeMarks|1<<q.index;
  const opened=!buy&&extra.routeMarks!==purse.routeMarks;
  const former=sailRank(),before=heart(1);
  if(!exchange(delta,extra))return again('请检查风币、货物和背包余量。');
  ringBell(buy?1:2);
  const receipt=barter?'换得':buy?'−'+amount+' 币 · 买入':'+'+amount+' 币 · 售出';
  again(receipt+a.name+' ×'+n+(opened?' · 新商路':'')+(q.bonus?' · 含栗团运费 '+q.bonus:'')+closer(1,before)+promotion(former));
}
function portCounter(j){
  if(j<0)return note(trip?'结束活动后可到货栈交易。':'在行情中选一处货栈指路。走到彩旗木箱旁，就能买卖特产。');
  const port=depots[j],raw=items[port.raw].name;
  guildCard(port.title+'货栈','背包 '+packLoad()+' / '+packLimit()+'　·　风币 '+purse.coins);
  if(sailRank()&&traderStop()===j)entry('拜访行商 · 岑舟',()=>showBook(-9),'townLink');
  function line(i){
    const a=depots[i],q=portQuote(i,j),buy=i===j;
    const head=document.createElement('div');
    head.className='cargoLine';
    head.innerHTML=miniature(a.key)+'<b>'+a.name+' ×'+purse[a.key]+'</b><span>'+
      (buy?'存货 ':'收购 ')+q.left+' 件</span>';
    el('entries').append(head);
    if(!q.left)return;
    const buttons=document.createElement('div');buttons.className='yard';
    el('entries').append(buttons);
    for(const n of [1,3]){
      if(q.left<n)continue;
      let total=0;
      for(let t=0;t<n;t++)total+=q.price(t);
      const b=packButton(buttons,(buy?'买':'卖')+n+'件 · '+total+' 币',()=>portDeal(i,j,q,n));
      b.disabled=buy?purse.coins<total||packLimit()-packLoad()<n:purse[a.key]<n;
    }
    if(buy)entry('用普通'+raw+' ×1 换'+a.name+' ×1　余 '+(purse[port.raw]-prime(port.raw)),()=>portDeal(i,j,q,1,true));
  }
  for(let i=0;i<4;i++)if(i!==j&&purse[depots[i].key])line(i);
  line(j);
  note((kitReady(0)?'折叠秤 · 每进 3 件涨 1 币。':'每进 2 件涨 1 币。')+
    (kitReady(1)?'漆封匣 · 每卖 2 件降 1 币。':'每卖 1 件降 1 币。')+'次日补货。');
  entry('看行情 · 选下一站',()=>{
    el('entries').querySelector('.partitions').firstChild.click();
    el('sheetBody').scrollTop=0;
  });
}
function portBoard(local){
  const root=el('entries');
  const sky=['晴市','雨市 · 盐和药多收 2 币','雾市 · 鱼干多收 2 币'][purse.marketSky];
  note('第 '+townDay()+' 日　'+sky+'　·　'+Math.ceil((laneTime-purse.townTick%laneTime)/10)+' 秒后换市');
  note(tradeForecast());
  const board=document.createElement('table');
  board.className='cargoBoard';
  const head=board.insertRow();
  head.insertCell().textContent='每件';
  for(const a of depots)head.insertCell().textContent=a.title;
  for(const [i,a] of depots.entries()){
    const row=board.insertRow(),label=row.insertCell();
    label.innerHTML=miniature(a.key)+a.name;
    for(let j=0;j<4;j++){
      const q=portQuote(i,j),cell=row.insertCell();
      cell.className=i===j?'source':q.hot?'wanted':'';
      cell.innerHTML=q.left?(i===j?'买':'卖')+q.price(0)+'<small>余 '+q.left+'</small>':i===j?'售罄':'收满';
    }
  }
  root.append(board);
  const grid=document.createElement('div');grid.className='yard';root.append(grid);
  depots.forEach((a,i)=>{
    const b=packButton(grid,a.title+(local===i?' · 交易':' · '+Math.ceil(distanceTo(a))+' m'),()=>{
      if(local===i)root.querySelector('.partitions').children[1].click();
      else pointWalk(a,a.title+'货栈');
    },local===i);
    b.disabled=!!trip;
  });
  charterLink();
  note('横着读每行。绿色是产地进价，金色是急收价。点地名指路，天气按当天首次查看时结算。');
}
function portJournal(){
  const count=routeCount();
  guildCard('走通 '+count+' / 12 条商路','货款 '+purse.routeSales+' 币　进货 '+purse.routeSpend+' 币。只记货栈的风币收支。');
  note(count<4?'走通四条商路，能提前打听明日急收。':count<8?'走通八条商路，各站每天多备一件货。':'货栈每天多备一件货。');
  depots.forEach((a,i)=>{
    const stops=depots.map((b,j)=>i===j?'':(purse.routeMarks&1<<(i*4+j)?'✓':'○')+b.title).filter(Boolean);
    note(a.name+'　'+stops.join('　'));
  });
  if(count>=4)guildCard('明日急收',depots.map((a,i)=>depots[hotPort(i,townDay()+1)].title+'收'+a.name).join('，'));
  note('每走通一条商路，产地彩旗就会多一条金穗。群岛编号 '+purse.islandSeed);
}
function marketPage(){
  openMarketDay();
  label('bookTitle','群岛商路');
  const local=depots.findIndex(hereAt);
  pageGroups(['行情','货栈','商路志'])(()=>portBoard(local),()=>portCounter(local),portJournal);
}
function visitDepot(){
  showBook(-8);
  el('entries').querySelector('.partitions').children[1].click();
}
