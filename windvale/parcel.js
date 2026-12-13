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
let supplies;
function gatheringModel(k){
  const g=batch();
  for(let j=0;j<3;j++){
    const a=j*2.094,x=.2*cos(a),z=.2*sin(a);
    if(k==='wood'){
      const h=j===2?.42:.16;
      g.rod([-.55,h,z],[.55,h,z],.156,0x884230);
      for(const u of [-1,1])g.rod([.55*u,h,z],[.557*u,h,z],.124,0xe4ae66);
    }else if(k==='sand')g.lathe(x,0,z,[[0,.16],[.35+j*.13,.125,.125,x],[.5+j*.13,0,0,x]],5,0x5ffbda);
    else{
      g.orb(x,.28,z,.28,.34,.28,0x428439);
      for(let n=0;n<4;n++)g.orb(x+.22*cos(n),.51+.06*sin(n),z+.22*sin(n),.082,.09,.08,0xfd5340);
    }
  }
  return g.mesh(scene);
}
function gather(){
  arrive(9,54);
  const kinds=['wood','berry','sand'];
  supplies??={nodes:kinds.map(gatheringModel),pin:marker()};
  let i=0;
  const {nodes,pin}=supplies;
  const row=nodes.map((m,j)=>{
    const x=9,z=52.4-4*j;
    m.position.set(x,bed(x,z),z);m.visible=true;
    return {x,z};
  });
  function select(){beacon(pin,row[i])}
  select();
  return {id:stallsBook,
    hud(){
      label('goal','采集　'+i+' / 3');pointTo(row[i],items[kinds[i]].name);
      return distanceTo(row[i])<=2.2&&!s.air?'采集 ×2':'';
    },
    act(){
      if(s.air||distanceTo(row[i])>2.2)return;
      if(!exchange({[kinds[i]]:2})){message('行囊已满');return}
      message(items[kinds[i]].name+' ×2');sound.cue('stone');
      nodes[i++].visible=false;
      if(i===3){stopTrip();showBook(stallsBook,'林间采集完成')}else select();
    },
    stop(){for(const m of nodes)m.visible=false;pin.visible=false}
  };
}
