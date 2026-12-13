item('wood','香杉木',3);item('berry','红果',2);item('sand','晶砂',5);
field('pack',0,4);
function packLoad(delta={}){
  let n=0;
  for(const k in items)n+=delta[k]??purse[k];
  return n;
}
function packLimit(){return 12+8*purse.pack}
function trade(delta,text,extra={}){
  again(exchange(delta,extra)?text:'请检查余额、材料和背包余量');
}
function stock(){
  return Object.entries(items).filter(([k])=>purse[k]).map(([k,v])=>v.name+' ×'+purse[k]).join('　')||'暂无物品';
}
const stallsBook=chapter('旅行者的行囊','采集 · 贸易',()=>{
  note('路边也能直接采集。营地有野炊摊，建屋后可储物。');
  note('随身 '+packLoad()+' / '+packLimit()+'　'+stock());
  entry('去林间采集',()=>travel(gather),'on');
  if(purse.pack<4)entry('增加 8 格　−30 币',()=>trade({coins:-30},'行囊已扩充',{pack:purse.pack+1}));
  note('风车村寄售行 · 随地交割，每次一件');
  for(const [k,v] of Object.entries(items)){
    if(purse[k])entry('卖出 '+v.name+'　+'+v.value+' 币　余 '+purse[k],()=>trade({coins:v.value,[k]:-1},'已寄售'));
    if(['wood','berry','sand','seed','bait'].includes(k))
      entry('买入 '+v.name+'　−'+2*v.value+' 币',()=>trade({coins:-2*v.value,[k]:1},'已装入行囊'));
  }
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
      return distanceTo(row[i])<=2.2&&!s.air?'采集 ×'+min(2,packLimit()-packLoad()):'';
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
