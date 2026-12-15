// Offer IDs are stable. Each pair addresses the same delivery point but a
// different supply chain. A signed day locks the demand bonus.
const guildSites=[lodge,{...ferry,title:'渡口'},{...kitchen,title:'食摊'}];
const guildNames=['园圃','渔业','料理'];
const guildStock=[
  [['果铺补货',{berry:4}],['水磨坊晨篮',{wheat:3,berry:2}]],
  [['溪湾净鲜',{dace:2,loach:1}],['渡船鲜货',{trout:1,mullet:1}]],
  [['驿站早点',{jam:1,loaf:1}],['船队热食',{soup:1,jam:1}]]
];
const licenseCosts=[[14,30],[17,34],[20,40]];
const licenseNames=[['改良种盘','轮作选种'],['软梢竿','弹力线'],['温盘台','保温柜']];
const licenseNotes=[
  ['两畦每次多收一件','换种再多收一件，并多一件精选'],
  ['沉漂后的提竿窗口加 0.22 秒','每次收线增加的张力少 0.028'],
  ['营业时每桌多等 1.5 秒','每桌再多等 1.5 秒，普通营业的火候绿区更宽']
];
field('guildOrder',0,12);
field('guildDay',0,360001);
field('guildSales',0,9999999);
field('guildSpend',0,9999999);
for(let i=0;i<3;i++){
  field('guildDone'+i,0,360001);
  field('guildLast'+i,0,360001);
  field('guildRank'+i,0,2);
}
function guildRank(i){return purse['guildRank'+i]}
function guildOffer(id,day){
  if(!id||!day||day>townDay())return;
  const line=floor((id-1)/4),special=(id-1)%2===1;
  const [name,stock]=guildStock[line][floor((id-1)%4/2)];
  const subtotal=Object.entries(stock).reduce((sum,[k,n])=>sum+items[k].value*n,0);
  const extra=(day-1)%3===line?3:0;
  const pay=subtotal+Math.ceil(subtotal*(special?.68:.36))+(special?5:0)+extra;
  return {id,day,line,name,stock,pay,special,extra};
}
function signedGuild(){return guildOffer(purse.guildOrder,purse.guildDay)}
function canIssueGuild(line){
  return !trip&&!purse.guildOrder&&purse['guildLast'+line]!==townDay();
}
function signGuild(id){
  const offer=guildOffer(id,townDay());
  if(!offer||!canIssueGuild(offer.line)||offer.special&&!guildRank(offer.line))return;
  exchange({},{guildOrder:id,guildDay:offer.day});
  again('已接单 · 报酬锁定，可随时交货或撤单');
}
function guildAmount(key,offer){return offer.special?prime(key):purse[key]}
function guildDescription(offer){
  return Object.entries(offer.stock).map(([k,n])=>(offer.special?'★ ':'')+items[k].name+' '+guildAmount(k,offer)+' / '+n).join('　');
}
function readyGuild(offer){
  return Object.entries(offer.stock).every(([k,n])=>guildAmount(k,offer)>=n);
}
function settleGuild(offer,local=false){
  const active=signedGuild(),line=offer.line;
  if(!active||active.id!==offer.id||active.day!==offer.day||!hereAt(guildSites[line])||
    purse['guildLast'+line]===townDay())return;
  const delta={coins:offer.pay};
  const extra={guildOrder:0,guildDay:0,guildSales:min(9999999,purse.guildSales+offer.pay),
    ['guildLast'+line]:townDay(),['guildDone'+line]:purse['guildDone'+line]+1};
  for(const [k,n] of Object.entries(offer.stock)){
    if(guildAmount(k,offer)<n)return again('货还未备齐 · 已保留这张单');
    delta[k]=-n;
    if(offer.special)extra['q_'+k]=prime(k)-n;
  }
  const former=sailRank();
  if(!exchange(delta,extra))return again('结算失败 · 货物与商单均保留');
  ringBell(2);
  const text='已交付 · +'+offer.pay+' 风币'+promotion(former);
  if(local){message(text);hud()}else again(text);
}
function licenseGuild(i){
  const rank=guildRank(i),done=purse['guildDone'+i],cost=licenseCosts[i][rank];
  if(rank>=2||trip||!hereAt(lodge)||done<(rank?3:1))return;
  if(!exchange({coins:-cost},{['guildRank'+i]:rank+1,guildSpend:min(9999999,purse.guildSpend+cost)}))
    return again('还差 '+max(0,cost-purse.coins)+' 风币');
  ringBell(3);again('已置办'+licenseNames[i][rank]);
}
function guildCard(title,text){
  const card=document.createElement('div');card.className='paper';
  const h=document.createElement('h3'),p=document.createElement('p');
  h.textContent=title;p.textContent=text;
  card.append(h,p);el('entries').append(card);
}
function guildPage(){
  label('bookTitle','松帆商会');
  entry('群岛商路 · 查价与跑商',()=>showBook(-8),'townLink');
  charterLink();
  const active=signedGuild(),day=townDay();
  pageGroups(['商单','专精','账簿'])(()=>{
    if(active){
      const site=guildSites[active.line];
      const ready=readyGuild(active);
      guildCard(active.name+' · '+active.pay+' 风币',guildDescription(active)+' · '+site.title+'交货');
      note((ready?'货已备齐。':'商单会一直保留。')+' 第 '+active.day+' 日签下的报酬保持不变。');
      if(hereAt(site))entry('交付'+active.name,()=>settleGuild(active),'on');
      else entry('前往'+site.title+' · 指路',()=>{if(!trip)pointWalk(site,site.title)},'on');
      entry('撤单',e=>{
        const button=e.currentTarget;
        button.textContent='确认撤单 · 货物留在背包';
        button.onclick=()=>{exchange({},{guildOrder:0,guildDay:0});again('已撤单')};
      });
    }else{
      if(purse.guildOrder){entry('清除不可读的商单',()=>{exchange({},{guildOrder:0,guildDay:0});again('已恢复接单')});return}
      note('第 '+day+' 日 · '+guildNames[(day-1)%3]+'受欢迎，加价 3 币。每行每天可交一单。');
      for(let i=0;i<3;i++){
        const id=1+4*i+2*((day+i+1)%2),offer=guildOffer(id,day);
        guildCard(guildNames[i]+' · '+offer.name,guildDescription(offer)+' · '+guildSites[i].title+'交付');
        if(!canIssueGuild(i)){note(trip?'当前活动结束后可以接单。':'今天已交付，次日再接。');continue}
        entry('接单 · '+offer.pay+' 风币',()=>signGuild(id));
        if(guildRank(i)){
          const primeOffer=guildOffer(id+1,day);
          entry('接精选单 · '+primeOffer.pay+' 风币',()=>signGuild(id+1));
          note(guildDescription(primeOffer)+' · 精选单只收带星货物。');
        }
      }
    }
  },()=>{
    for(let i=0;i<3;i++){
      const rank=guildRank(i),done=purse['guildDone'+i],need=rank?3:1;
      guildCard(guildNames[i]+' · '+rank+' / 2',
        rank?licenseNotes[i].slice(0,rank).join('。'):'完成首单后可置办工具，开放本行精选单。');
      if(rank===2)continue;
      const prompt=licenseNames[i][rank]+' · '+licenseCosts[i][rank]+' 币';
      note(licenseNotes[i][rank]+' · 本行交付 '+done+' / '+need+' 单');
      if(done>=need&&hereAt(lodge))entry('置办'+prompt,()=>licenseGuild(i),'on');
      else if(done>=need)entry('去松帆驿置办'+licenseNames[i][rank],()=>{if(!trip)pointWalk(lodge,lodge.title)});
    }
  },()=>{
    guildCard('商单货款 '+purse.guildSales+' 风币',
      '工具投入 '+purse.guildSpend+' 风币。原料购入和食摊散卖按原方式结算。');
    guildNames.forEach((name,i)=>note(name+' · 已交付 '+purse['guildDone'+i]+' 单'));
  });
}
