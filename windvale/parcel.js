item('wood','香杉木',3);item('berry','红果',2);item('sand','晶砂',5);
field('pack',0,4);
function packLoad(delta={}){
  let n=0;
  for(const k in items)n+=delta[k]??purse[k];
  return n;
}
function packLimit(){return 48+16*purse.pack}
function trade(delta,text,extra={}){
  if(!exchange(delta,extra))return again('请检查余额、材料和背包余量');
  if(!delta.coins&&dishes.some(k=>delta[k]>0))gesture('pan');
  if(extra.bond)gesture('pet',pal);
  if(extra.seat===1&&delta.wood)gesture('build');
  again(text);
}
function stock(){
  return Object.entries(items).filter(([k])=>purse[k]).map(([k,v])=>v.name+' ×'+purse[k]).join('　')||'暂无物品';
}
const stallsBook=chapter('风车村集市','采集 · 贸易',()=>{
  function supply(k,buy){
    const v=items[k],price=(buy?-2:1)*v.value;
    const b=entry('',()=>trade({[k]:buy?1:-1,coins:price},(buy?'已买入':'已寄售')+v.name), 'goods');
    b.setAttribute('aria-label',(buy?'买入 ':'卖出 ')+v.name+' · '+abs(price)+' 风币');
    b.innerHTML=miniature(k)+'<span>'+(buy?'买入 ':'卖出 ')+v.name+'<small>持有 '+purse[k]+' 件</small></span><b>'+(buy?'−':'+')+abs(price)+' 币</b>';
  }
  const status=document.createElement('div');status.className='storeState paper';
  status.innerHTML='<strong>行囊 '+packLoad()+' / '+packLimit()+'</strong><meter aria-label="行囊占用" min="0" max="'+packLimit()+'" value="'+packLoad()+'"></meter>';
  el('entries').append(status);
  pageGroups(['买入','寄售','工坊'])(()=>{
    for(const k of ['wood','berry','sand','seed','bait'])supply(k,true);
    if(purse.pack<4)entry('增加 16 格　−30 币',()=>trade({coins:-30},'行囊已扩充',{pack:purse.pack+1}));
    entry('去林间采集',()=>travel(gather),'on');
  },()=>{
    note(packLoad()?'每次寄售一件，优先卖出普通品。':'背包里还没有可寄售的物品。');
    for(const k in items)if(purse[k])supply(k,false);
  },workbench);
});
const guidedSupplies=[];
let supplyPin;
function gatheringModel(k){
  const g=batch();
  for(let j=0;j<3;j++){
    const a=j*2.094,x=.2*cos(a),z=.2*sin(a);
    if(k==='wood'){
      const h=j===2?.232:.115,w=(j-1)*.145,d=.48-.04*j;
      g.rod([-d,h,w],[d,h,w],.082,0x955335,.068);
      for(const u of [-1,1])g.rod([d*u,h,w],[(d+.01)*u,h,w],.057,0xf2bb71);
      g.rod([.1,h,w],[.22,h+.113,w+.081],.031,0xa96538,.019);
      if(j===2)for(const u of [-.2,.2]){
        g.rod([u,.055,-.23],[u,.31,.14],.024,0xffc879);
        g.rod([u,.31,.14],[u,.095,.23],.024,0xffc879);
      }
    }else if(k==='sand')g.lathe(x,0,z,[[0,.16],[.35+j*.13,.125,.125,x],[.5+j*.13,0,0,x]],5,0x5ffbda);
    else{
      g.orb(x,.28,z,.28,.34,.28,0x428439);
      for(let n=0;n<4;n++)g.orb(x+.22*cos(n),.51+.06*sin(n),z+.22*sin(n),.082,.09,.08,0xfd5340);
    }
  }
  return g.mesh(scene);
}
function gather(){
  const row=guidedSupplies.filter(a=>!purse.regrow[a.id]);
  if(!row.length){showBook(stallsBook,'这片林地刚采过，沿路还有更多物资');return}
  arrive(9,54);
  supplyPin??=marker();
  let i=0;
  function select(){beacon(supplyPin,row[i])}
  select();
  return {id:stallsBook,
    hud(){
      label('goal','采集　'+i+' / '+row.length);pointTo(row[i],items[row[i].kind].name);
      return distanceTo(row[i])<=2.2&&!s.air?'采集 ×'+yieldSize():'';
    },
    act(){
      if(s.air||distanceTo(row[i])>2.2)return;
      pickPatch(row[i]);
      if(!purse.regrow[row[i].id])return;
      if(++i===row.length){stopTrip();showBook(stallsBook,'林间采集完成')}else select();
    },
    stop(){supplyPin.visible=false}
  };
}

field('shipments');field('rig',0,3);field('crafted',0,7);
const rigs=['空手','藤编背篓','缓冲轮','雾灯'];
const rigTips=['采集多一份','收线时张力上升更缓','出航多 5 秒'];
function yieldSize(){return min(purse.rig===1?3:2,packLimit()-packLoad())}
function lot(){
  const n=purse.shipments,season=n%4;
  const order=[{berry:3,wood:2},{wheat:3,sand:2},{soup:1,jam:1},{truffle:1,wood:3}][season];
  const title=['果园','水磨坊','船队','林场'][season];
  const cost={},parts=[];
  let pay=9+min(n,12);
  for(const [key,count] of Object.entries(order)){
    cost[key]=-count;parts.push(items[key].name+' '+purse[key]+'/'+count);
    pay+=items[key].value*count;
  }
  return {title,info:title+' · '+parts.join('　')+'　+'+pay+' 币',cost:{...cost,coins:pay}};
}
function deliverLot(){
  if(s.air||s.swimming||distanceTo(kitchen)>2.5)return;
  const {info,cost}=lot();
  if(!exchange(cost,{shipments:purse.shipments+1}))return message(info);
  gesture('give',kitchen);ringBell(1);message('已交货 · +'+cost.coins+' 币');
}
function workbench(){
  if(purse.drafts){
    note('松帆图纸 · 成品永久生效，不占装备位');
    drawPlans(false);
    entry('回到行商',()=>showBook(-9),'townLink');
  }
  note('村口集货 · 已交 '+purse.shipments+' 批');
  note(lot().info);
  const here=distanceTo(kitchen)<2.5&&!s.air&&!s.swimming;
  entry(here?'交付这批货':'带货去食摊 · 指路',()=>{
    if(!here)return pointWalk(kitchen,'村口交货');
    backToWorld();deliverLot();hud();
  });
  note('工坊 · 每件 1 木 1 砂 4 币，随身只能装备一件。');
  rigTips.forEach((desc,i)=>{
    const worn=purse.rig===i+1,owned=purse.crafted&1<<i;
    entry((worn?'✓ ':owned?'换上':'制作')+rigs[i+1]+' · '+desc,()=>{
      if(!worn)trade(owned?{}:{wood:-1,sand:-1,coins:-4},'已换装备',{crafted:purse.crafted|1<<i,rig:i+1});
    },worn?'on':'');
  });
}
