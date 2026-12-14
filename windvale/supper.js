// Booking IDs also index the six permanent menu stamps.
const supperHouses=[
  {title:'穗禾的归田晚席',goal:'甜咸配餐',target:2,bonus:10,
    hint:'三份菜都要上对。让甜、咸、甜依次完美出锅，两次配餐才算数。',
    story:'穗禾记下了这份菜单。下次收工，她还想带着邻居来吃。',
    menus:[['jam','loaf','jam'],['pie','soup','jam']]},
  {title:'汐生的渡船晚席',goal:'精选出餐',target:1,bonus:14,
    hint:'三份菜都要上对，至少一份带 ★ 的菜要在绿区起锅。带星成品会优先上桌。',
    story:'汐生把菜单抄进了航海记。下次靠岸，他会留出时间来吃饭。',
    menus:[['soup','jam','grill'],['grill','pie','soup']]},
  {title:'松帆驿的长桌席',goal:'完美出餐',target:4,bonus:20,
    hint:'先招待赶路的客人。前两桌最急，四份菜都要上对且在绿区起锅。',
    story:'驿站把你的菜单摆上了公用长桌。赶路的人会专门在这里停一站。',
    menus:[['loaf','pie','soup','jam'],['jam','grill','pie','loaf']]}
];
field('supperBooking',0,6);
field('supperLast',0,360001);
field('supperMarks',0,63);
function supperAccess(){
  return (purse.supperMarks&3)!==0&&(purse.supperMarks&12)!==0;
}
function supperOffer(id){
  if(!id)return;
  const lane=(id-1)>>1,house=supperHouses[lane];
  const row=house.menus[(id-1)%2],stock={};
  for(const k of row)stock[k]=(stock[k]||0)+1;
  return {id,lane,house,row,stock,marked:!!(purse.supperMarks&(1<<(id-1)))};
}
function supperName(offer){return offer.row.map(k=>items[k].name).join('、')}
function reservedStockReady(offer){
  return Object.entries(offer.stock).every(([k,n])=>purse[k]>=n);
}
function supperNearby(){return hereAt(kitchen)}
function supperSign(id){
  if(trip||purse.supperBooking||purse.supperLast===townDay()||id>=5&&!supperAccess())return;
  exchange({},{supperBooking:id});again('已留好菜单。备齐以后到食摊开席。');
}
function supperStart(){
  const offer=supperOffer(purse.supperBooking);
  if(!offer||trip||!supperNearby()||!reservedStockReady(offer)||purse.supperLast===townDay())return;
  travel(()=>rushHour(false,offer.row,offer));
}
function supperPage(){
  label('bookTitle','预约晚席');
  pageGroups(['备宴','熟客札记'])(()=>{
    const offer=supperOffer(purse.supperBooking);
    if(!offer){
      if(trip||purse.supperLast===townDay()){
        note(trip?'忙完手头的活动，就能预约下一席。':'今天的晚席已结束，次日可再预约。');
        return;
      }
      note('一天可开一席。先选菜单，随时备货，到食摊再开席。');
      supperHouses.forEach((house,i)=>{
        if(i===2&&!supperAccess()){
          guildCard(house.title,'为穗禾和汐生各做成一次目标，就会收到松帆驿邀请。');
          return;
        }
        guildCard(house.title,house.hint+' 达成加赏 '+house.bonus+' 币。');
        for(let j=0;j<2;j++){
          const choice=supperOffer(1+2*i+j);
          entry((choice.marked?'重做 · ':'预约 · ')+supperName(choice),()=>supperSign(choice.id));
        }
      });
      return;
    }
    guildCard(offer.house.title,offer.house.hint);
    note('席次 · '+supperName(offer)+'。达成加赏 '+offer.house.bonus+' 币'+(offer.marked?'。':'，首次另有 6 币与菜单印。'));
    note(Object.entries(offer.stock).map(([k,n])=>items[k].name+' '+purse[k]+' / '+n+
      (prime(k)?'（★ '+prime(k)+'）':'')).join('　'));
    if(offer.lane===1&&!Object.keys(offer.stock).some(k=>prime(k)))note('想拿精选加赏，先用带 ★ 的食材做一份菜单上的菜。');
    if(!reservedStockReady(offer))note('备菜后即可开席。可在背包里选食材加工。');
    if(!trip&&supperNearby()&&reservedStockReady(offer)){
      note('开席后占用当天名额。未上桌的菜会保留。');
      entry('开席 · '+offer.row.length+' 桌',supperStart,'on');
    }
    if(!trip&&!supperNearby())entry('前往食摊 · 指路',()=>pointWalk(kitchen,'食摊'));
    if(!trip)entry('改订菜单',()=>{exchange({},{supperBooking:0});again('已取消预约，菜品都在背包里。')});
  },()=>{
    supperHouses.forEach((house,i)=>{
      const marks=(purse.supperMarks>>(i*2))&3;
      guildCard(house.title+' · '+(Number(!!(marks&1))+Number(!!(marks&2)))+' / 2',marks?house.story:'做成一席，收下这位客人的留言。');
      if(marks)note('熟客会多等 '+(marks===3?2:1)+' 秒。');
      for(let j=0;j<2;j++){
        const offer=supperOffer(1+2*i+j);
        note((offer.marked?'已盖印 · ':'待完成 · ')+supperName(offer));
      }
    });
  });
}
