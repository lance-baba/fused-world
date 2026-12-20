// Six exact footprints, clear of the doorway, chair sockets and the cooking fire.
const bedSlots=[{x:-17,z:17},{x:-17,z:19.1},{x:-14.9,z:24},{x:-12.9,z:24},{x:-9.4,z:17.4},{x:-9.4,z:15.5}];
const beds=bedSlots.map(p=>({x:p.x+dxBay,z:p.z+dzBay}));
const patio=['空地','花箱','路灯','展台','星仪'];
const recipes=[null,{wood:1,berry:1},{wood:1,sand:1},{wood:1,star:1},{disc:1,pearl:1}];
const costText=cost=>Object.entries(cost).map(([k,v])=>items[k].name+'×'+v).join(' ');
for(let i=0;i<6;i++)field('lamp'+i,0,19);
for(let i=0;i<2;i++){
  field('watered'+i,0,1);field('fungus'+i,0,1);field('companions'+i,0,20);field('trim'+i,0,1);
  field('plant'+i,0,2);field('growth'+i,0,70);field('soil'+i,0,2);field('wet'+i,0,1);
}
const produce=['','wheat','berry'];
function yardPage(i=0,msg=''){
  spread(villageHome,'我的庭院',msg);
  if(distanceTo(plot)>=10||!purse.cabin)return;
  const name='lamp'+i,v=purse[name],k=v>>2;
  note('上北下南 · 点选位置。拆除返还全部用料。');
  const map=document.createElement('div');map.className='yard';
  for(const j of [0,5,1,4,2,3]){
    const b=packButton(map,(purse['yardPin'+j]?'自定 '+(j+1):['西北','西窗','南左','南右','东窗','东北'][j])+' · '+patio[purse['lamp'+j]>>2],()=>yardPage(j),i===j);
    b.style.gridColumn=j===0||j===1||j===2?'1':'2';
  }
  el('entries').append(map);
  function change(value,cost={}){
    if(!map.isConnected)return;
    const changes={[name]:value};
    if(!k&&value){
      const spot=yardPoint(i);
      if(beds.some((_,j)=>purse['lamp'+j]&&hypot(spot.x-yardPoint(j).x,spot.z-yardPoint(j).z)<1.69)){
        yardPage(i,'原位已占用，先移开附近摆设');return;
      }
    }
    const success=exchange(cost,changes);
    yardPage(i,success?'已更新庭院':'材料或背包空位不足');
    if(success)sound.cue('stone');
  }
  if(k){
    entry('自由规划 · 拖动'+patio[k],()=>yardPlan(i),'on');
    entry('旋转 · 目前朝'+['南','东','北','西'][v%4],()=>change(k*4+(v+1)%4));
    entry('拆除 · '+costText(recipes[k]),()=>change(0,recipes[k]));
  }else for(let j=1;j<=4;j++)entry('安放'+patio[j]+' · '+costText(recipes[j]),()=>{
    change(j*4,Object.fromEntries(Object.entries(recipes[j]).map(([k,n])=>[k,-n])));
  });
  note('田畦在庭院东侧，换种多收 2 份。星仪和展台可陈列打捞与寻宝成果。');
  if(trip?.id===villageHome)entry('走进庭院',abandon,'on');
}
const plots=[{x:-7.2,z:18},{x:-7.2,z:20.6}];
const scions=['','夏蜜','秋霞'];
for(let i=0;i<2;i++){
  field('tree'+i,0,2);field('rootDay'+i,0,360001);field('pickTerm'+i,0,120001);field('prune'+i,0,1);
}
function fruitStage(i){
  const age=townDay()-purse['rootDay'+i];
  return !age?1:purse['pickTerm'+i]===seasonIndex(townDay())+1?2:3;
}
function orchard(i,msg='',direct=false){
  if(!direct)spread(villageHome,(i?'南':'北')+'畦 · 果园',msg);
  if(!purse.cabin||distanceTo(plot)>10)return;
  const tree='tree'+i,n=purse[tree],day=townDay(),root='rootDay'+i,age=day-purse[root],cut='prune'+i,pick='pickTerm'+i;
  function doIt(label,cost,next){
    if(direct){
      if(label.startsWith(direct))farmWork(plots[i].sap,direct==='采红果'?'fruit':'wool',cost,next);
      return;
    }
    const b=entry(label,()=>{
      if(!b.isConnected||!paused||day!==townDay()||distanceTo(plot)>10)return;
      orchard(i,exchange(cost,next)?'已完成 · '+label:'请检查材料与背包空位');
    });
  }
  if(!direct)note('隔天初果，此后每季采一次。夏蜜夏季、秋霞秋季多结两颗。每满一年多一颗，最多加两颗。');
  if(!n){
    for(const j of [1,2])doIt('栽下'+scions[j]+' · 红果和木料各一',{berry:-1,wood:-1},{[tree]:j,[root]:day});
  }else{
    const stage=fruitStage(i),q=purse[cut],size=3+min(2,floor(age/12))+2*Number(gardenSeason()===n)-q;
    if(!direct)guildCard(scions[n]+' · '+(age+1)+' 日龄',['','明早结果','已采 · 下季再来','果熟'][stage]+(q?' · 已修枝':''));
    if(stage===2)doIt('嫁接'+scions[3-n]+' · 1 木，保留树龄',{wood:-1},{[tree]:3-n});
    if(!q)doIt('修枝 · 下次少收一颗，换两颗精选',{},{[cut]:1});
    if(stage===3)doIt('采红果 ×'+size+' · ★ '+2*q,{berry:size},{[pick]:seasonIndex(day)+1,[cut]:0,harvests:purse.harvests+1,q_berry:prime('berry')+2*q});
  }
  for(const [a,b] of [['berry','jam'],['wheat','loaf']])doIt('加工 · '+items[a].name+' ×2 → '+items[b].name,{[a]:-2,[b]:1},{});
}
function farmWork(a,k,cost,next){
  if(!exchange(cost,next))return message('检查材料和行囊空位');
  if(k==='water'||k==='sow'||k==='fruit'||k==='grain')fieldBurst={a,k,start:s.time};
  gesture(k,a);sound.cue(k==='water'?'water':'grass');hud();
}
function tend(i,msg='',quick=false){
  if(!quick)spread(villageHome,(i?'南':'北')+'畦 · '+(purse['works']&1?'水车灌溉':'靠雨滋养'),msg);
  const plant='plant'+i,n=purse[plant],growth='growth'+i,soil='soil'+i,wet='wet'+i;
  const together='companions'+i,trim='trim'+i;
  if(!quick)entry('果园与加工 · '+(scions[purse['tree'+i]]||'栽树'),()=>orchard(i));
  if(!quick)note('当季 · '+items[seasonCrop()].name+'每五秒多长一点');
  const rotated=j=>purse[soil]&&purse[soil]!==j;
  const rank=guildRank(0);
  const count=j=>3+(rotated(j)?2+Number(rank===2):0)+Number(rank>0)-purse[trim];
  const paired=purse[together]===20,log='fungus'+i;
  if(!quick)note('两畦分种金麦、红果，同时生长 20 秒各得 1 件精选。疏苗少收 1 件，其余全为精选。精选食材可做招牌菜。');
  function use(cost,changes,text){
    if(quick)return farmWork(plots[i],n===1?'grain':'fruit',cost,changes);
    if(!exchange(cost,changes))return tend(i,'检查种料和行囊空位');
    backToWorld();sound.cue('grass');message(text);hud();
  }
  if(!n){
    if(quick){
      const j=quick==='播金麦'?1:2;
      return farmWork(plots[i],'sow',{[j===1?'seed':'berry']:-1},{[plant]:j,[growth]:1,[wet]:0,[together]:0,[trim]:0,['watered'+i]:0});
    }
    note('上季 · '+(items[produce[purse[soil]]]?.name||'休耕')+'　换种能让土地恢复肥力。');
    for(const j of [1,2]){
      const seed=j===1?'seed':'berry',crop=items[produce[j]].name;
      entry('种下'+crop+' · 需 1 '+items[seed].name+' · 预计收 '+count(j),()=>use({[seed]:-1},{[plant]:j,[growth]:1,[wet]:0,[together]:0,[trim]:0,['watered'+i]:0},crop+'已栽好'));
    }
  }else if(purse[growth]<70){
    if(quick)return farmWork(plots[i],quick==='浇水'?'water':'wool',{},quick==='浇水'?{['watered'+i]:1,[growth]:min(70,purse[growth]+12)}:{[trim]:1});
    note((purse[growth]<22?'萌芽':purse[growth]<48?'展叶':n===1?'灌浆':'挂果')+' · 生长 '+purse[growth]+'/70 · 雨天或水车灌溉速度翻倍');
    note('伴种 '+purse[together]+'/20 秒 · '+(purse[trim]?'已疏苗':paired?'已授粉':'可在成熟前疏苗'));
    if(purse.nursery&&!purse[trim]){
      if(purse[log])note('菌床养护中 · 丰收时另得松露。');
      else if(paired)entry('埋菌木 · 用木料 1 换收获时松露 1',()=>use({wood:-1},{[log]:1},'埋下菌木'));
      else note('伴种满 20 秒可埋菌木，保留枝叶，不能疏苗。');
    }
    if(!purse[trim]&&!purse[log])entry('疏苗 · 改收 ★ '+(count(n)-1)+' 件',()=>use({},{[trim]:1},'留足养分'));
    if(!purse[wet])entry('铺草保湿 · 1 木 · 生长 +25',()=>use({wood:-1},{[wet]:1,[growth]:min(70,purse[growth]+25)},'铺好杉叶'));
  }else{
    const crop=produce[n],size=count(n),quality=purse[trim]?size:Number(paired)+Number(rank===2&&rotated(n));
    function harvest(saveSeed){
      const total=size-saveSeed,q=min(quality,total);
      use({[crop]:total,seed:saveSeed*2,truffle:purse[log]},{[log]:0,[plant]:0,[growth]:0,[trim]:0,[together]:0,[soil]:n,
        ['q_'+crop]:prime(crop)+q,harvests:purse.harvests+1},'丰收 '+total+' 件 · 精选 '+q+(purse[log]?' · 松露':'')+(saveSeed?' · 麦种 ×2':''));
    }
    if(quick)return harvest(0);
    entry('收获'+items[crop].name+' ×'+size+'　含 ★ '+quality,()=>harvest(0),'on');
    if(n===1)entry('留种 · 金麦 ×'+(size-1)+' 和麦种 ×2',()=>harvest(1));
  }
}
const flock=['鸡','牛','羊'].map((name,i)=>{
  for(const k of ['born','care','yield','fond'])field(k+i,0,360001);
  return {name,i,x:-13+i*3,z:29.3,home:-13+i*3,t:-5};
});
const churn={x:-4,z:29.3};
function pastureActions(near,list){
  for(const a of flock)if(near(a,1.8)){
    const {name,i}=a,b='born'+i,c='care'+i,h='fond'+i,y='yield'+i,d=townDay();
    const care=purse[c]!==d,ready=purse[b]&&purse[b]<d&&!care&&purse[y]!==d;
    if(!care&&(!ready||a.t+1.5>s.time))continue;
    const id=['egg','milk','wool'][i],n=purse[h]>=3?2:1;
    list.unshift([care?(purse[b]?'轻抚':'领养')+name:['捡蛋','挤奶','剪毛'][i],()=>{
      if(!near(a,1.8)||townDay()!==d||a.t+1.5>s.time||(!care?purse[y]===d:purse[c]===d))return;
      if(!exchange(care?{}:{[id]:n},care?{[b]:purse[b]||d,[c]:d,[h]:purse[h]+1}:{[y]:d}))return message('背包已满');
      gesture(care?'pet':id,a);a.t=s.time;a.love=care;
      ringBell(care?1:2);message(care?(purse[b]===d?'明天长大':'♥ '+min(3,purse[h])+'/3'):items[id].name+' ×'+n);
    }]);
  }
  if(near(churn,1.6))for(const [label,cost] of [['烤蛋奶糕',{egg:-1,milk:-1,cake:1}],['纺毛线',{wool:-1,yarn:1}]]){
    if(Object.keys(cost).some(k=>cost[k]<0&&!purse[k]))continue;
    list.unshift([label,()=>{if(near(churn,1.6)&&exchange(cost)){gesture(cost.yarn?'yarn':'pan',churn);ringBell(2);message(label+' · 可寄售')}}]);
  }
}
function grazer(a){
  const {i}=a,{part,root,finish}=animalRig(scene),bird=!i,cow=i===1,dark=0x382932,red=0xf35233,white=0xffedd1;
  const ball=(g,x,y,z,r,c)=>g.orb(x,y,z,r,r,r,c,0,5);
  const body=part(root,0,.64,0,g=>{
    g.orb(0,0,0,.39,.41,bird?.43:.65,white,0,7);
    for(const j of [-1,1])ball(g,j*.29,.08,.1,.2,bird?0xf8ab4b:cow?dark:white);
    if(cow){
      ball(g,0,.21,-.21,.27,dark);
      for(const j of [-1,1])ball(g,j*.26,.07,-.24,.144,dark);
    }
  });
  const head=part(body,0,.18,bird?-.32:-.57,g=>{
    ball(g,0,.07,-.12,.31,i===2?dark:white);
    for(const j of [-1,1]){
      ball(g,.158*j,.13,-.37,.055,dark);
      if(!bird)g.orb(j*.31,.2,-.09,.17,.085,.09,dark,0,5);
      if(cow)g.rod([j*.19,.25,0],[j*.26,.5,0],.069,white,.01,5);
    }
    if(bird)for(let k=0;k<3;k++)ball(g,0,.39,-.21+k*.12,.095,red);
    g.orb(0,-.04,-.42,bird?.11:.23,.13,.14,bird?0xffac27:cow?0xff968a:0xbd8375,0,6);
  });
  const legs=Array.from({length:bird?2:4},(_,k)=>part(body,k%2?.18:-.18,-.16,bird?0:k<2?.33:-.33,g=>{
    g.box(0,-.23,0,.12,.48,.12,bird?0xf9a42e:dark);
  }));
  const fleece=part(body,0,0,0,g=>{
    for(let k=0;k<9;k++)ball(g,.3*sin(k*2.4),.19,.12*(k-4),.265,white);
  });
  const heart=part(root,0,1.6,0,g=>{
    for(const j of [-1,1])ball(g,j*.08,0,0,.105,red);
    ball(g,0,-.095,0,.07,red);
  });
  const goods=part(root,.58,0,0,g=>{
    if(cow)g.lathe(0,0,0,[[0,.15],[.36,.21],[.37,0]],8,0x91c5d3);
    else if(bird)g.orb(0,.14,0,.18,.23,.18,white);
    else ball(g,0,.16,0,.22,white);
  });
  const {mesh,skin}=finish(3);
  a.mesh=mesh;
  a.pose=()=>{
    const age=townDay()-purse['born'+i],adult=purse['born'+i]&&age>0;
    const now=s.time,t=now-a.t,dt=clamp(now-(a.last??now),0,.1);
    a.last=now;
    const close=distanceTo(a)<2.2;
    const friendly=close&&purse['fond'+i]>=3&&distanceTo(a)>1.12;
    const f=a.phase=(a.phase??i*2)+(close?0:dt*[1.3,.54,.85][i]),walk=!close&&abs(cos(f))>.38;
    const k=1-exp(-dt*4);
    a.x+=(a.home+.72*sin(f)-a.x)*k;
    a.z+=(churn.z+.38*cos(f)-a.z)*k;
    if(friendly){
      a.x+=clamp(s.x-a.x,-1,1)*k*.33;
      a.z+=clamp(s.z-a.z,-1,1)*k*.33;
    }
    const size=(bird?.57:cow?1.18:.84)*(adult?1:.67);
    mesh.position.set(a.x,bed(a.x,a.z),a.z);
    mesh.scale.setScalar(size);
    mesh.rotation.y=steer(mesh.rotation.y,close?-bearing(a,s):cos(f)>0?-1.57:1.57,dt*(close?10:4));
    body.position.y=.64+.045*abs(sin(f*6))+.19*max(0,1-t)*abs(sin(t*8));
    head.rotation.x+=((close?.21*sin(t*8):walk?0:-.96+.16*sin(f*10))-head.rotation.x)*k;
    legs.forEach((l,k)=>l.rotation.x=walk?.54*sin(f*6)*(k===1||k===2?-1:1):0);
    const unpicked=purse['yield'+i]!==townDay();
    fleece.scale.setScalar(i===2&&unpicked?1:.001);
    goods.scale.setScalar(adult&&unpicked&&purse['care'+i]===townDay()&&t>1?1:.001);
    heart.position.y=1.48+clamp(t,0,1.5)*.38;heart.rotation.y=Math.atan2(camera.position.x-a.x,camera.position.z-a.z)-mesh.rotation.y;heart.scale.setScalar(t<1.5&&a.love?1:.001);
    skin();
  };
}

function yardOptions(nearAt,list){
  if(!purse.cabin)return;
  if(bay)siteActions(nearAt,list);
  pastureActions(nearAt,list);
  marketActions(nearAt,list);
  if(nearAt({x:plot.x,z:plot.z+3.11},1.08))list.unshift(['进屋 · 风铃小屋',()=>travel(openLoft)]);
  const oven=farmOven;
  if(nearAt(oven,.85))for(const [label,k,v] of [['烤面包','wheat','loaf'],['熬果酱','berry','jam']]){
    if(purse[k]>=2)list.unshift([label,()=>farmWork(oven,'pan',{[k]:-2,[v]:1},{})]);
  }
  for(const [i,a] of plots.entries()){
    if(nearAt(a,1.28)){
      const n=purse['plant'+i],g=purse['growth'+i];
      if(bay&&!n&&purse.seed&&purse.berry){
        for(const [icon,key] of [['🍓','种红果'],['🌾','播金麦']])list.unshift([icon,()=>tend(i,'',key)]);
        continue;
      }
      list.unshift([bay?'⚙':(i?'南畦':'北畦')+' · 规划',()=>tend(i)]);
      const label=!n?purse.seed&&(!purse.berry||purse['soil'+i]!==1)?'播金麦':'种红果':
        g===70?'收'+items[produce[n]].name:!purse['watered'+i]?'浇水':!purse['trim'+i]&&!purse['fungus'+i]?'除草疏苗 · 少收换精选':'';
      if(label)list.unshift([bay?(!n?'🌱':g===70?'🧺':!purse['watered'+i]?'💧':'✂️'):label,()=>tend(i,'',label)]);
    }else if(a.sap&&nearAt(a.sap,1.2)){
      const label=!purse['tree'+i]?'栽下'+scions[i+1]:fruitStage(i)===3?'采红果':!purse['prune'+i]?'修枝':'';
      if(label)list.unshift([bay?(!purse['tree'+i]?'🌳':fruitStage(i)===3?'🧺':'✂️'):label,()=>orchard(i,'',label)]);
    }
  }
}
const farmOven={x:-5.74,z:19.3};
const yardWalk={...plot};
let fieldBurst;
events.push({draw(){
  if(!fieldBurst)return;
  const {a,k,start}=fieldBurst,t=(s.time-start)/.93;
  if(t<0||t>=1){
    if(fieldBurst.mesh)fieldBurst.mesh.visible=false;
    fieldBurst=null;return;
  }
  const pouring=k==='water'||k==='sow';
  const m=fieldBurst.mesh=decorate(yardDust,k==='water'?158:k==='sow'?159:160,()=>{
    const g=batch();
    for(let j=0;j<12;j++)g.orb(.52*sin(j*6.74),.25*sin(j*13),.45*cos(j*5.84),.032,k==='water'?.082:.044,.032,k==='water'?0x80efff:0xffdd72,0,4);
    return g.mesh(scene);
  });
  m.position.set(a.x,bed(a.x,a.z)+.3+(pouring?1-t:t),a.z);
  m.scale.setScalar(sin(t*PI));
},reset(){if(yardDust.mesh)yardDust.mesh.visible=false;fieldBurst=null}});
const yardDust={...plot};
let gardenTime=0;
function ornament(k){
  const g=batch(),oak=0x8f512e,gold=0xffbc54;
  if(k===1){
    g.box(0,.22,0,1.36,.58,.68,oak);
    for(const side of [-1,1])g.box(0,.47,side*.35,1.44,.13,.07,gold);
    for(let j=0;j<9;j++){
      const x=.54*sin(j*3.56),z=.21*cos(j*4),y=.87+.13*sin(j*7);
      g.rod([x,.41,z],[x,y,z],.04,0x569849);
      for(let a=0;a<5;a++)g.orb(x+.083*cos(1.257*a),y+.086*sin(1.257*a),z,.074,.083,.06,j%2?0xf78983:0xffdb74);
      g.orb(x,y,z+.04,.065,.071,.066,0xfffee7);
    }
  }else{
    g.lathe(0,0,0,[[-.48,.46],[.26,.36],[.36,.25],[.84,.17],[.9,.39],[1,.4]],8,0x537780);
    if(k===2){
      g.rod([0,1,0],[0,2.48,0],.085,oak);
      g.rod([0,2.42,-.2],[0,2.57,.69],.083,oak);
      g.orb(0,2.09,.52,.26,.37,.26,0xffb452);
      for(const y of [1.75,2.42])g.box(0,y,.52,.31,.077,.31,gold);
    }else{
      g.ring(0,1.69,0,.65,.061,gold,0,28);
      if(k===4)g.ring(0,1.69,0,.46,.064,0x82dedc,0,24);
      g.lathe(0,1.19,0,[[0,0],[.49,.28],[1,0]],6,k===3?0xab89fe:0x54fff2);
    }
  }
  return g.mesh(scene);
}
const gardenGeo={};
function decorate(a,n,build){
  if(a.mesh)a.mesh.visible=false;
  if(!n)return;
  if(!a.mesh||a.kind!==n){
    const geo=gardenGeo[n];
    a.mesh=(a.stock??={})[n]??=geo?object(scene,geo):build(n);
    gardenGeo[n]=a.mesh.geometry;a.kind=n;
  }
  a.mesh.visible=true;a.mesh.position.set(a.x,bed(a.x,a.z),a.z);
  return a.mesh;
}
events.push({
  step(dt){
    if(!purse.cabin||(gardenTime+=dt)<1)return;
    gardenTime--;
    if(purse.plant0&&purse.plant1&&purse.plant0!==purse.plant1&&purse.growth0<70&&purse.growth1<70){
      const bloomed=purse.companions0===19||purse.companions1===19;
      for(const k of ['companions0','companions1'])if(purse[k]<20)purse[k]++;
      if(bloomed){
        if(distanceTo(plot)<12&&!trip)message('伴种授粉 · 丰收时有精选');
        bank();
      }
    }
    for(let i=0;i<2;i++){
      const k='growth'+i;
      if(!purse['plant'+i]||purse[k]>=70)continue;
      purse[k]=min(70,purse[k]+(purse.works&1||uniforms.weather.value.x>.42?2:1));
      if(purse[k]===70)message((i?'南畦':'北畦')+' · 可以收获了');
      if(purse[k]%10<2)bank();
    }
  },
  draw(){
    const show=purse.cabin&&distanceTo(plot)<29;
    for(const a of flock){
      if(show&&!a.mesh)grazer(a);
      if(a.mesh){
        a.mesh.visible=!!show;
        if(show)a.pose();
      }
    }
    decorate(churn,show?44:0,()=>{
      const g=batch();
      g.box(0,.42,0,1.25,.84,.8,0x935734);
      g.lathe(0,.84,0,[[0,.28],[.24,.4],[.29,.32]],9,0x454347);
      g.ring(.46,1.19,0,.29,.046,0xe4ad57,0,12);
      return g.mesh(scene);
    });
    if(!show&&!plots[0].mesh?.visible)return;
    if(bay)decorate(yardWalk,show?156:0,()=>{
      const g=batch();
      for(let i=0;i<18;i++){
        const x=.9+.32*i;
        g.box(x,.034,4+.18*sin(i),.41,.058,.78,0xd1b383,.13*sin(i*2));
        if(i<11)g.box(4.6,.025,4.8+i,.92,.05,.69,0xc8a575,.1*cos(i));
      }
      for(const side of [-1,1]){
        for(let i=0;i<8;i++){
          const x=side<0?-4.8:10.4,z=6+i*1.43;
          g.box(x,.49,z,.14,1.05,.14,0x926039);
          if(i<7)for(const y of [.36,.76])g.box(x,y,z+.71,.09,.13,1.45,0xe9bb76);
          if(i%3===0)g.orb(x,1.14,z,.16,.22,.16,0xffc253);
        }
      }
      return g.mesh(scene);
    });
    beds.forEach((a,i)=>{
      const v=purse['lamp'+i],m=decorate(a,show?v>>2:0,ornament);
      if(m){
        if(purse['yardPin'+i]){
          const p=yardPoint(i);m.position.set(p.x+dxBay,bed(p.x+dxBay,p.z+dzBay),p.z+dzBay);
        }
        m.rotation.y=v%4*PI*.5;
      }
    });
    decorate(farmOven,show?45:0,()=>{
      const g=batch();
      g.lathe(0,0,0,[[-.2,.34],[.54,.36],[.56,.21],[.8,.36],[.81,0]],10,0x894832);
      g.ring(0,.8,0,.35,.035,0xffbc54,0,12);
      return g.mesh(scene);
    });
    plots.forEach((a,i)=>{
      const tree=purse['tree'+i],stage=show&&tree?fruitStage(i):0;
      const sap=decorate(a.sap??={x:a.x+1.46,z:a.z},stage?10*tree+stage:show?48:0,()=>{
        const g=batch();
        if(!tree){g.box(0,.12,0,.12,.65,.12,0xad6133);g.box(0,.44,0,.46,.14,.08,0xffcf69);return g.mesh(scene)}
        g.rod([0,-.22,0],[0,1.5,0],.14,0x72462c,.07);
        for(let j=0;j<7;j++){
          const x=.51*sin(j*2.4),z=.51*cos(j*2.4),y=1.23+.13*j;
          g.rod([0,y*.65,0],[x,y,z],.05,0x72462c);
          g.orb(x,y,z,.49,.48,.49,tint(tree===1?0x74a638:0xb78936,.67+.1*j),0,5);
          if(stage===3)g.orb(x*1.6,y-.35,z*1.6,.14,.16,.14,tree===1?0xffac31:0xe94426,0,5);
        }
        return g.mesh(scene);
      });
      if(sap)sap.scale.setScalar(stage===1?.49:1+.06*min(2,floor((townDay()-purse['rootDay'+i])/12)));
      const growing=purse['plant'+i]&&purse['growth'+i]<70;
      decorate(a,show?growing&&purse['watered'+i]?purse['trim'+i]?9:8:5:0,k=>{
        const g=batch();
        for(let j=-2;j<=2;j++)g.box(0,-.04,.34*j,1.65,.25,.31,k===5?0x944a29:0x593327);
        if(k===8)for(let j=-2;j<=2;j++)g.rod([.68,0,.3*j],[.8,.45,.3*j],.08,0x658324,.01);
        return g.mesh(scene);
      });
      const m=decorate(a.plants??={x:a.x,z:a.z},show&&purse['plant'+i]?5+purse['plant'+i]+(growing?purse['growth'+i]<20?120:purse['growth'+i]<48?130:140:0):0,k=>{
        const g=batch();
        for(let j=0;j<16;j++){
          const x=(j%4-1.5)*.37,z=(floor(j/4)-1.5)*.37;
          for(const d of [-1,1])g.face([x,.06,z],[x+.08*d,.28,z+.08],[x+.17*d,.49,z],[x+.08*d,.33,z-.08],d<0?0x76ae39:0x97cd50);
          if(k===126||k===127)continue;
          g.rod([x,0,z],[x,.6,z],.03,0x739d3f);
          if(k>140)g.orb(x,.61,z,.085,k===146?.18:.08,.085,k===146?0xb7c758:0xffb1ad);
          else if(k>40)g.orb(x,.48,z,.11,.12,.1,0x83b539);
          else g.orb(x,.61,z,.12,k===6?.23:.12,.12,k===6?0xffc95c:0xec3634);
          if(k===7)g.orb(x,.42,z,.21,.16,.21,0x478538);
        }
        return g.mesh(scene);
      });
      if(m){
        m.scale.y=.15+purse['growth'+i]*.014;
        const rich=purse['trim'+i]||purse['companions'+i]===20;
        m.scale.x=m.scale.z=rich?1.12:1;
      }
    });
  },
  reset(){gardenTime=0;for(const a of flock)a.t=-5}
});

// A quarter-metre plan, north up. Unmoved ornaments retain their exact legacy sockets.
for(let i=0;i<6;i++)field('yardPin'+i,0,1681);
function yardPoint(i){
  const n=purse['yardPin'+i]-1;
  return n<0?bedSlots[i]:{x:-18+n%41/4,z:15+floor(n/41)/4};
}
function yardPlan(i){
  spread(villageHome,'庭院规划');
  const v=purse['lamp'+i];
  if(!v||!purse.cabin||distanceTo(plot)>=10)return;
  let pos=yardPoint(i),pin=purse['yardPin'+i];
  const board=document.createElement('div');
  board.id='yardPlan';
  const coord=a=>('left:'+(a.x+18)*10+'%;top:'+(a.z-15)*10+'%');
  board.innerHTML='<span>北　·　花径</span><strong>风铃小屋</strong><em>田畦</em><u>留出小路</u>';
  el('entries').append(board);
  let focus;
  for(let j=0;j<6;j++)if(purse['lamp'+j]){
    const b=document.createElement('b');board.append(b);
    b.textContent=patio[purse['lamp'+j]>>2];
    b.style=coord(yardPoint(j));
    if(j===i)focus=b;
  }
  const save=entry('确认位置',()=>{
    if(!save.isConnected||blocked()||purse['lamp'+i]!==v)return;
    exchange({},{['yardPin'+i]:pin});yardPage(i,'摆设已移好');
  },'on');
  // Chromium can suppress the synthesized click immediately after a touch drag.
  let down;
  save.onpointerdown=e=>down=e;
  save.onpointerup=e=>{
    if(e.pointerType==='touch'&&down?.pointerId===e.pointerId&&hypot(e.clientX-down.clientX,e.clientY-down.clientY)<9)save.click();
    down=null;
  };
  entry('取消',()=>yardPage(i));
  function blocked(){
    const {x,z}=pos;
    if(x< -17.5||x> -9||z<15.5||z>24.5)return '超出庭院';
    if(z>21&&z<24||z>=24&&x> -11.75)return '留出小路';
    if(z>16&&x> -16.5&&x< -9.75||z>20&&x< -15)return '靠近小屋或长椅';
    if(z<16&&x> -12&&x< -9)return '溪口方向';
    for(let j=0;j<6;j++)if(j!==i&&purse['lamp'+j]){
      const a=yardPoint(j);
      if(hypot(x-a.x,z-a.z)<1.69)return '摆设重叠';
    }
    return '';
  }
  function paint(){
    const error=blocked();
    focus.style=coord(pos)+';background:'+(error?'#b73e31':'#ffc763;color:#183835')+';z-index:1';
    save.textContent=error||'确认位置 · '+patio[v>>2];
    save.disabled=!!error;
  }
  function shift(e){
    const r=board.getBoundingClientRect();
    const cell=(a,w)=>clamp(Math.round(a*40/w),0,40);
    const a=cell(e.clientX-r.left,r.width),b=cell(e.clientY-r.top,r.height);
    pos={x:-18+a/4,z:15+b/4};pin=1+a+b*41;paint();
  }
  board.onpointerdown=e=>{board.setPointerCapture(e.pointerId);shift(e)};
  board.onpointerup=board.onpointermove=e=>{if(board.hasPointerCapture(e.pointerId))shift(e)};
  paint();
}
// Three beds keep their planted species through a season change.
const petals=[0xff8953,0x91bc49,0xf88319,0xfff8dc,0xed3841,0x8bcc63,0x884dba,0xffa12f,0xfffaf1,0xffca24,0xf87798,0xd82e55];
const marketBeds=[0,1,2,3,4,5].map(i=>{
  field('pollen'+i,0,1);
  field('sown'+i,0,12);field('ripe'+i,0,864000400);field('tend'+i,0,1);
  return i<3?{x:-12.7+i*2.55,z:34}:{x:-16,z:23+(i-3)*2.4};
});
const stand={x:-4.7,z:34},arch={x:-5.4,z:24.2};
field('fame');field('florist',0,2);field('offer',0,12);field('ask',0,1);field('visitor',0,864000040);
const displayTray={...stand};
const buyer={x:-3.52,z:34,phase:0,face:-1.57,glance:0,land:0,bank:0,ring:0};
const wants=()=>townDay()%3;
const wanted=()=>['时蔬','鲜果','花卉'][wants()];
function marketActions(near,list){
  for(const [i,a] of marketBeds.entries())if(openBed(i)&&near(a,1.19)){
    const plant='sown'+i,end='ripe'+i,care='tend'+i,n=purse[plant],id=n?n-1:i%3*4+gardenSeason(),key='bud'+id;
    const name=varieties[id],left=purse[end]-purse.townTick,q=purse[care]+purse['pollen'+i];
    if(!n)list.unshift([bay?'🌱':'种'+name,()=>farmWork(a,'sow',{},{[plant]:id+1,['pollen'+i]:0,[end]:purse.townTick+360,[care]:0})]);
    else if(left<=0)list.unshift([bay?'🧺':'收'+(q?'★':'')+name,()=>farmWork(a,'fruit',{[key]:2},{[plant]:0,['q_'+key]:prime(key)+q,harvests:purse.harvests+1})]);
    else if(!purse[care])list.unshift([bay?'💧':'浇水育优 · '+name,()=>farmWork(a,'water',{},{[care]:1,[end]:purse[end]-100})]);
    else if(!bay)list.unshift([name+' · '+Math.ceil(left/10)+'秒',()=>message('等到结出果实或开花再来')]);
  }
  if(!near(stand,1.6))return;
  const lvl=purse.florist,id=purse.offer-1;
  if(id>=0){
    list.unshift(['撤下'+varieties[id],()=>exchange({},{offer:0})]);
    return;
  }
  const need=[3,7][lvl];
  if(purse.fame>=need&&s.z>stand.z+.5){
    list.unshift([lvl?'建村口花廊 · 2木':'搭遮阳棚 · 2木',()=>{
      if(!exchange({wood:-2},{florist:lvl+1}))return message('还需要香杉木');
      gesture('build',stand);message(lvl?'松帆驿前开花了 · 每单再加 1 币':'摊位升级 · 每单加 1 币');
    }]);
    return;
  }
  const next=varieties.findIndex((_,j)=>purse['bud'+j]&&floor(j/4)===wants());
  const j=next<0?varieties.findIndex((_,k)=>purse['bud'+k]):next;
  if(j<0){list.unshift(['今日求购'+wanted(),()=>pointWalk(marketBeds[wants()],'彩田')]);return}
  const extra=prime('bud'+j)?3:0;
  for(const price of [1,0])list.unshift([(price?next<0?'非急需 ':'求购 ':'')+varieties[j]+' · '+((price?10:6)+extra+lvl)+'币',()=>{
    if(purse.offer||!purse['bud'+j]||!near(stand,1.6))return;
    gesture('give',stand);
    exchange({},{offer:j+1,ask:price,visitor:purse.townTick+36});
    message('客人想买'+wanted()+' · 合意才肯付高价');
  }]);
}
function serveStand(){
  const j=purse.offer-1;
  if(j<0||purse.townTick<purse.visitor)return;
  const key='bud'+j,fits=floor(j/4)===wants();
  const pay=(purse.ask?10:6)+purse.florist+(prime(key)?3:0);
  const fame=purse.fame+(fits&&!purse.ask?2:1);
  if((fits||!purse.ask)&&exchange({[key]:-1,coins:pay},{offer:0,fame,['q_'+key]:max(0,prime(key)-1)})){
    ringBell(1);message('成交 +'+pay+' 币 · 人气 '+fame+(fame>=[3,7][purse.florist]?' · 到摊后用 2 木升级':''));
  }else{
    exchange({},{offer:0});message(purse[key]?'想买'+wanted()+'，能便宜些吗？':'货品已不在背包');
  }
}
function patchArt(k){
  const g=batch(),id=(k-51)%12,kind=floor(id/4),stage=floor((k-51)/12),star=stage===3;
  for(let r=-1;r<=1;r++){
    g.box(0,-.24,r*.47,1.83,.72,.43,stage===1||star?0x573423:0x91492a);
    for(let j=-1;j<=1;j++){
      const x=j*.52+.07*sin(r*3+j),z=r*.47,y=.43+kind*.2+.08*cos(j+r);
      const color=petals[id];
      if(stage<2){for(const d of [-1,1])g.orb(x+.085*d,.26,z,.105,.086,.07,0x91bf49,0,5);continue}
      g.rod([x,0,z],[x,y,z],.023,0x679339,.016,4);
      for(const d of [-1,1]){
        const u=x+.12*d,v=y-.13;
        g.face([x,v-.08,z],[u,v,z+.1],[x+.26*d,v+.06,z],[u,v+.03,z-.1],d<0?0x4d973b:0x90bd46);
      }
      if(stage===4)continue;
      if(stage===5){g.orb(x,y,z,.095,.12,.085,kind===2?color:0xa7ce48,0,5);continue}
      if(kind===2){
        const count=[7,10,8,5][id-8],radius=id===9?.23:.18;
        for(let h=0;h<count;h++){
          const a=h*TAU/count,c=cos(a),d=sin(a),p=x+radius*c,q=y+radius*d;
          g.face([x,y,z],[p*.68+x*.32-.07*d,q*.68+y*.32+.07*c,z+.05],[p,q,z+.09],[p*.68+x*.32+.07*d,q*.68+y*.32-.07*c,z+.05],color);
        }
        g.orb(x,y,z+.05,.08,.08,.068,id===9?0x763e20:0xffae32,0,5);
      }else if(id===6){
        for(let h=0;h<6;h++)g.orb(x+.08*sin(h*2.4),y-.052*h,z+.08*cos(h*2.4),.076,.083,.076,color,0,5);
      }else if(id===0||id===4){
        g.lathe(x,y,z,[[-.2,0],[.02,.13],[.12,.098],[.14,0]],7,color);
        g.orb(x,y+.15,z,.088,.042,.08,0x56912c,0,5);
      }else{
        g.orb(x,y,z,.191,id===2?.13:.176,.17,color,0,7);
        g.rod([x,y+.1,z],[x+.028,y+.21,z],.028,0x4d8128);
        if(id===1||id===5)g.ring(x,y,z,.18,.018,0xc0e77e,0,7);
      }
      if(star&&j===0)g.face([x,y+.37,z],[x+.065,y+.27,z],[x,y+.16,z],[x-.065,y+.27,z],0xffd85d);
    }
  }
  return g.mesh(scene);
}
events.push({
  step(){if(purse.offer)serveStand()},
  draw(dt){
    const show=purse.cabin&&distanceTo(stand)<19;
    if(!show&&!stand.mesh?.visible&&!arch.mesh?.visible&&!(purse.florist===2&&distanceTo(arch)<22))return;
    for(const [i,a] of marketBeds.entries()){
      const n=purse['sown'+i],left=purse['ripe'+i]-purse.townTick;
      const m=decorate(a,!show||!openBed(i)?0:n?50+n+12*(left<=0?2+purse['tend'+i]:left<100?5:left<215?4:purse['tend'+i]):50,k=>{
        if(k!==50)return patchArt(k);
        const g=batch();
        for(let j=-1;j<=1;j++)g.box(0,-.24,j*.47,1.83,.72,.43,0x9f5632);
        g.box(.71,.26,0,.1,.62,.1,0x804021);
        g.box(.71,.53,0,.4,.2,.075,0xffde99);
        return g.mesh(scene);
      });
      if(m)m.scale.y=n&&left>0?.48+.49*(1-clamp(left/360,0,1)):1;
    }
    const lvl=purse.florist;
    decorate(arch,lvl===2&&distanceTo(arch)<22?105:0,()=>{
      const g=batch();
      for(const x of [-1.7,1.7])g.rod([x,-1,0],[x,3,0],.13,0x8e4927);
      g.box(0,2.97,0,4,.22,.37,0x955527);
      for(let j=-9;j<=9;j++){
        g.orb(.2*j,3,.14,.24,.28,.23,0x458346);
        g.orb(.2*j,2.77+.12*sin(j*4),.31,.14,.15,.12,petals[8+abs(j)%4]);
      }
      return g.mesh(scene);
    });
    decorate(stand,show?100+lvl:0,()=>{
      const g=batch();
      g.box(0,.32,0,1,1.12,1.72,0xa05a30);
      g.box(0,.86,0,1.14,.12,1.86,0xc58f52);
      g.box(-.5,.68,0,.05,.33,1.65,0x188380);
      for(const z of [-.6,0,.6])g.box(-.535,.68,z,.035,.14,.14,0xffd87a);
      for(const z of [-.76,.76])g.rod([0,0,z],[0,lvl?2.12:1,z],.06,0x714223);
      if(lvl)for(let i=-3;i<=3;i++)g.box(0,2.14,i*.32,1.88,.16,.32,i%2?0x178987:0xffe8ae);
      if(lvl===2)for(const z of [-.78,.78])g.orb(-.54,1.79,z,.14,.22,.14,0xffbc38);
      return g.mesh(scene);
    });
    decorate(displayTray,show&&purse.offer?110+purse.offer:0,()=>{
      const g=batch();
      g.lathe(0,.89,0,[[0,.26],[.14,.39],[.16,0]],9,0xd79649);
      for(let i=0;i<6;i++)g.orb(.21*cos(i*1.047),1.1,.21*sin(i*1.047),.12,.12,.12,petals[purse.offer-1],0,5);
      return g.mesh(scene);
    });
    const active=show&&purse.offer&&distanceTo(stand)<11;
    if(active&&!buyer.rig)buyer.rig=makeTraveller(scene,bed,2,false,false,true);
    if(!buyer.rig)return;
    buyer.rig.mesh.visible=!!active;
    if(!active){buyer.rig.contact.visible=false;return}
    const t=clamp((purse.visitor-purse.townTick)/36,0,1);
    buyer.z=stand.z+max(0,t-.25)*3;buyer.y=bed(buyer.x,buyer.z);
    buyer.face=t>.25?0:-1.57;buyer.motion=t>.25?.52:0;
    buyer.phase=(1-t)*13;buyer.time=s.time;buyer.wave=t<.25?1:0;
    buyer.rig.pose(buyer,dt);
  }
});

// Hit-test only on a short tap. Each physical bed uses the same transaction
// as its controller action, including seed costs and full-pack rejection.
if(bay){
  for(const p of [...plots,...flock,churn,farmOven,...marketBeds,stand,buyer,displayTray]){
    p.x+=dxBay;p.z+=dzBay;
    if(p.home!==undefined)p.home+=dxBay;
  }
}
function tapField(e,b){
  if(arranging()){deckTap(e,b);return true}
  if(!purse.cabin||distanceTo(plot)>36||s.climb||s.vault||s.fishing)return false;
  let best=1,hit;
  function test(a,h,work){
    if(!a||distanceTo(a)>3.15)return;
    const p=new THREE.Vector3(a.x,bed(a.x,a.z)+h,a.z).project(camera);
    if(abs(p.z)>=1)return;
    const radius=clamp(b.height*.085,34,82);
    const d=hypot(e.clientX-b.left-(1+p.x)*b.width/2,e.clientY-b.top-(1-p.y)*b.height/2)/radius;
    if(d<best){best=d;hit=work}
  }
  if(benchRest){
    const a=nearTea(benchRest.a);
    if(a)test(a,5.32-bed(a.x,a.z),pourTea);
    if(hit)hit();
    return true;
  }
  for(const [i,a] of plots.entries()){
    const n=purse['plant'+i],g=purse['growth'+i];
    const tendHere=()=>{
      if(!n&&!purse.seed&&!purse.berry)return message('先备一粒麦种或一颗红果');
      const label=!n?purse.seed&&(!purse.berry||purse['soil'+i]!==1)?'播金麦':'种红果':
        g>=70?'收获':!purse['watered'+i]?'浇水':'';
      if(label)tend(i,'',label);
      else message('等麦穗变金黄或果实变红');
    };
    for(const z of [-.45,0,.45])test({x:a.x,z:a.z+z},.12+g*.006,tendHere);
    if(a.sap){
      const tree=purse['tree'+i],stage=tree&&fruitStage(i);
      const pick=()=>{
        if(!tree&&(!purse.berry||!purse.wood))return message('栽树需要一颗红果和一份木料');
        if(!tree||stage===3)orchard(i,'',tree?'采红果':'栽下'+scions[i+1]);
        else message(stage===1?'明早来看果子':'下季再来采果');
      };
      test(a.sap,.42,pick);
      if(tree)test(a.sap,stage===1?.84:1.54,pick);
    }
  }
  for(const [i,a] of marketBeds.entries()){
    if(!openBed(i))continue;
    const work=()=>{
      const options=[];
      marketActions(p=>p===a,options);
      if(options.length)options[0][1]();
    };
    for(const x of [-.55,0,.55])test({x:a.x+x,z:a.z},.32,work);
  }
  test({x:plot.x+3.7,z:plot.z+1},.34,()=>{
    const n=purse.crop;
    if(n&&n<61)return message('麦子还在长');
    farmWork({x:plot.x+3.7,z:plot.z+1},n?'grain':'sow',n?{wheat:3}:{seed:-1},
      n?{crop:0,harvests:purse.harvests+1}:{crop:1});
  });
  if(s.z>97&&canFurnish())for(const a of deckItems)if(a.k>=3&&distanceTo(a)<2.4)
    test(a,(a.k>=5?5.24:5.52)-bed(a.x,a.z),()=>soundDeck(a));
  if(bay&&s.z>95)for(const a of estateLots)if(estateNear(a))test(a,5.34-bed(a.x,a.z),()=>useLot(a));
  if(bay)for(const site of worksites)if(!built(site)||site.bit===2)test(site,.65,()=>siteWork(site));
  if(!hit)return false;
  if(trip)stopTrip();
  hit();return true;
}

// Permanent additions belong to the estate. Leaving the bay pauses their use.
field('bayWorks',0,7);field('shift',0,1);
const worksites=[
  {x:-80,z:85,bit:1,title:'西园',wood:3},
  {x:-69,z:87,bit:2,title:'荷塘',wood:2},
  {x:-73,z:98,bit:4,title:'露台与码头',wood:5}
];
const built=a=>purse.cabin&&(purse.bayWorks&a.bit);
const openBed=i=>i<3||bay&&built(worksites[0]);
const pierY=z=>4.69-.44*clamp(z-101,0,8);
function siteWork(a){
  if(!built(a)){
    if(!exchange({wood:-a.wood},{bayWorks:purse.bayWorks|a.bit}))return message(a.title+'需要 '+a.wood+' 份木料');
    gesture('build',a);ringBell(2);message(a.title+'建好了');
  }else if(a.bit===2){
    if(!purse.shift&&!team().length)return message('先在伙伴页邀请一位同行');
    exchange({},{shift:1-purse.shift});
    message(purse.shift?'小杏浇水 · 栗团采收 · 蓝哨授粉':'伙伴收工');
  }
  hud();
}
function siteActions(near,list){
  estateActions(list);
  for(const a of worksites)if(near(a,2.15)&&(!built(a)||a.bit===2))
    list.unshift([built(a)?purse.shift?'伙伴收工':'伙伴开工':a.title+' · '+a.wood+'木',()=>siteWork(a)]);
}
function farmDuty(role,f,dt){
  if(!bay||!purse.shift||!built(worksites[1])||trip||s.air||s.swimming||s.running||distanceTo(stand)>21){
    f.job=null;return;
  }
  for(const [i,a] of marketBeds.entries()){
    const n=purse['sown'+i],end='ripe'+i,wet='tend'+i,pollen='pollen'+i;
    if(!openBed(i)||!n||distanceTo(a)>6)continue;
    const ripe=purse[end]<=purse.townTick;
    if(role===1?!ripe||packLoad()+2>packLimit():ripe||purse[role?pollen:wet])continue;
    if(f.job!==a){f.job=a;f.wait=0}
    if(hypot(f.x-a.x,f.z-a.z)<1.02){
      f.wait+=min(dt,.12);
      if(f.wait>.74){
        const key='bud'+(n-1);
        const change=role===0?{[wet]:1,[end]:purse[end]-100}:role===2?{[pollen]:1}:
          {['sown'+i]:0,['q_'+key]:prime(key)+purse[wet]+purse[pollen],harvests:purse.harvests+1};
        if(exchange(role===1?{[key]:2}:{},change)){
          fieldBurst={a,k:['water','fruit','sow'][role],start:s.time};
          sound.cue(role?'grass':'water');
          if(role===1)message('栗团收好'+items[key].name+' ×2');
        }
        f.job=null;
      }
    }else f.wait=0;
    a.scent=true;return a;
  }
  f.job=null;
}
function annexArt(a,done){
  const g=batch(),oak=0x874525,honey=0xce8544,leaf=0x609440;
  if(!done){
    g.box(0,.55,0,.12,1.28,.12,oak);
    g.box(0,.96,0,1,.48,.1,honey);
    g.box(0,.99,.06,.48,.08,.04,0xffedab,.0);
    g.box(0,.99,.06,.08,.37,.04,0xffedab);
  }else if(a.bit===1){
    for(const d of [-1,1])for(let i=0;i<22;i++){
      const z=-1+i*.33,x=d*1.31;
      g.orb(x,.19,z,.24,.26,.22,leaf,0,5);
      g.orb(x,.43+.08*sin(i*5),z,.126,.12,.12,petals[8+i%4],0,5);
    }
  }else if(a.bit===2){
    g.lathe(0,0,0,[[0,1.7],[.15,1.62],[.16,0]],28,0x2abbb0);
    for(let i=0;i<20;i++){
      const x=sin(i*PI/10),z=cos(i*PI/10);
      g.orb(x*1.64,.11,z*1.64,.34,.22+.06*sin(i),.31,i%2?0x91897b:0x827362,0,6);
      if(i%3)continue;
      g.orb(x,.19,z,.32,.038,.27,0x468345);
      for(let j=0;j<5;j++)g.orb(x+.108*sin(j*1.257),.29,z+.108*cos(j*1.257),.083,.099,.083,0xffbacc,0,5);
      g.orb(x,.34,z,.08,.08,.08,0xffcb43);
    }
  }else{
    for(let i=0;i<30;i++){
      const z=.25+i*.5,y=pierY(98+z)-bed(a.x,a.z),w=z<3?3:z>12?1.8:1.18;
      g.box(0,y-.13,z,w*2,.26,.484,i%2?honey:0xb66a38);
      if(i%4===1)for(const d of [-1,1]){
        const x=d*(w-.09);
        g.box(x,y-2,z,.19,5.42,.19,oak);
        g.box(x,y+.59,z,.215,.13,.215,0xffc462);
        if(i%8===1)g.orb(x,y+.87,z,.145,.225,.145,0xffe193);
      }
    }
    for(const x of [-2.22,2.22]){
      g.box(x,.64,1.45,.61,.14,1.89,honey);
      for(const z of [.75,2.15])g.box(x,.36,z,.4,.59,.17,oak);
    }
  }
  return g.mesh(scene);
}
events.push({draw(){
  if(!bay)return;
  for(const a of worksites){
    const done=built(a);
    decorate(a,purse.cabin&&distanceTo(a)<(a.bit===4?48:28)?170+a.bit+(done?8:0):0,()=>annexArt(a,done));
  }
}});

// The terraces share a walkable lip with the yard, leaving the central
// landing and the water below free for boats and swimming.
const westPlots=[[-88,101],[-83,101],[-78.6,101],[-88,106],[-83,106],[-78.6,106]];
const estateLots=[...westPlots,[-66,97],[-67,102],[-63,107]].map(([x,z],i)=>({x,z,i,y:i===6?4.55:4.64}));
field('eastPier',0,1);field('bayTables');field('bayServed');field('bayBatch',0,3);field('bayReady',0,864001000);
for(let i=0;i<6;i++){
  field('rowKind'+i,0,3);field('rowDue'+i,0,864001000);field('rowWet'+i,0,1);
}
function onTerrace(x,z){
  return bay&&purse.cabin&&z>=98&&z<112&&(x>=-92&&x< -76||purse.eastPier&&x>=-70&&x< -60);
}
function estateSolid(x,z,eye=0){
  if(x< -93||x> -59)return false;
  for(const a of deckItems)if(a.k>=2&&abs(x-a.x)<.42&&abs(z-a.z)<.42&&eye<(a.k===3||a.k===4?6.08:5.78))return true;
  for(const a of estateLots){
    if(a.i===6||(a.i<6?!purse['rowKind'+a.i]:!purse.eastPier))continue;
    if(abs(x-a.x)<1.34&&abs(z-a.z)<.82&&eye<(a.i>6?7.3:purse['rowKind'+a.i]===2?6.72:5.98))return true;
  }
  return false;
}
function estateNear(a){
  return bay&&purse.cabin&&!trip&&!s.swimming&&!s.air&&!s.climb&&
    abs(s.y-a.y)<.75&&distanceTo(a)<2.42&&(a.i<6||!!purse.eastPier===(a.i>6));
}
const terraceNames=['选地','麦畦','果架','花圃'],bayMeals=['','loaf','jam','cake'];
const bayOrder=()=>1+(townDay()-1)%3;
function lotLabel(a){
  const i=a.i,k=purse['rowKind'+i];
  if(i===6)return '搭东台 · 4木';
  if(i===7)return !purse.bayBatch?'海风工坊':purse.bayReady<=purse.townTick?'取出'+items[bayMeals[purse.bayBatch]].name:'烘制中 · '+Math.ceil((purse.bayReady-purse.townTick)/10)+'秒';
  if(i===8)return purse.bayServed===townDay()?'今日已招待':'海客想吃'+items[bayMeals[bayOrder()]].name;
  return !k?'选地 · 搭建':purse.townTick>=purse['rowDue'+i]?'采收 · '+terraceNames[k]:
    !purse['rowWet'+i]?'浇水 · '+terraceNames[k]:'生长中 · '+Math.ceil((purse['rowDue'+i]-purse.townTick)/10)+'秒';
}
function estateActions(list){
  if(!bay||s.z<94||!purse.cabin)return;
  if(benchRest){
    list.unshift(['起身',riseBench]);
    if(nearTea(benchRest.a))list.splice(1,0,[purse.bayTea===townDay()?'今日茶香':'沏果茶 · 1红果',pourTea]);
    return;
  }
  if(arranging()){list.unshift(["结束布置",endStreet]);return}
  if(canFurnish()){
    list.unshift(['布置',()=>deckMenu()]);
    const bell=deckItems.find(a=>a.k===4&&distanceTo(a)<1.96);
    if(bell)list.unshift(['敲潮音铃',()=>soundDeck(bell)]);
  }
  let best;
  for(const a of estateLots)if(estateNear(a)&&(!best||distanceTo(a)<distanceTo(best)))best=a;
  if(canFurnish()){
    const chair=closestSeat(s,1.88);
    if(chair&&!best){list.unshift(['坐下',()=>takeSeat(chair)]);return}
  }
  if(best){
    if(list[0]?.[0]==='敲潮音铃')list.shift();
    list.unshift([lotLabel(best),()=>useLot(best)]);
  }
}
function useLot(a){
  if(!estateNear(a))return;
  const i=a.i,id='rowKind'+i,k=purse[id],due='rowDue'+i,wet='rowWet'+i;
  const work=(pose,cost,changes,msg)=>{
    if(!estateNear(a))return;
    if(!exchange(cost,changes))return message('材料不足或行囊已满，东西还在原处');
    gesture(pose,a);sound.cue(pose==='water'?'water':'wood');message(msg);hud();
  };
  if(i===6)return work('build',{wood:-4},{eastPier:1},'东台建好 · 工坊在左，海客在灯下');
  if(i===7){
    if(purse.bayBatch){
      if(purse.bayReady>purse.townTick)return message(lotLabel(a));
      const food=bayMeals[purse.bayBatch];
      return work('give',{[food]:2},{bayBatch:0,bayReady:0},items[food].name+' ×2');
    }
    return streetLine(a,'海风工坊 · 一炉两份，约 30 秒',choice=>{
      for(const [j,label,cost] of [[1,'金麦 ×3 → 面包',{wheat:-3}],[2,'红果 ×3 → 果酱',{berry:-3}],[3,'蛋奶各一 → 蛋糕',{egg:-1,milk:-1}]])
        choice(label,()=>{if(!purse.bayBatch)work('pan',cost,{bayBatch:j,bayReady:purse.townTick+300},'已入炉 · 可以先去田里走走')});
    },()=>estateNear(a));
  }
  if(i===8){
    if(purse.bayServed===townDay())return message('明天还有客人来 · 已招待 '+purse.bayTables+' 桌');
    const day=townDay(),order=bayOrder(),food=bayMeals[order],pay=items[food].value+10+min(10,purse.bayTables*2);
    return streetLine(a,'渡船客 · 想尝尝今天的'+items[food].name,choice=>{
      for(const flowers of [0,1]){
        const bloom=['bud8','bud9','bud10','bud11'].find(b=>purse[b]>prime(b));
        if(flowers&&!bloom)continue;
        const price=pay+flowers*8;
        choice((flowers?'鲜花配餐':'上菜')+' +'+price+'币',()=>{
          if(day!==townDay()||purse.bayServed===day)return;
          if(purse[food]<=prime(food))return message('请带一份普通'+items[food].name);
          work('give',{[food]:-1,coins:price,...flowers?{[bloom]:-1}:{}},{bayServed:day,bayTables:purse.bayTables+1},'谢谢款待 · +'+price+' 风币');
        });
      }
    },()=>estateNear(a)&&day===townDay());
  }
  if(!k){
    if(abs(s.x-a.x)<1.4&&abs(s.z-a.z)<.88)return message('退到木桩旁，再动手搭建');
    return streetLine(a,'这块地想种什么？收获后可改种。',choice=>{
      for(const [j,label,cost] of [[1,'麦畦 · 1木1麦种',{wood:-1,seed:-1}],[2,'果架 · 1木1红果',{wood:-1,berry:-1}],[3,'花圃 · 1木',{wood:-1}]])
        choice(label,()=>{if(!purse[id]&&(abs(s.x-a.x)>=1.4||abs(s.z-a.z)>=.88))work('build',cost,{[id]:j,[due]:purse.townTick+620,[wet]:0},'搭好了 · 浇水可提前收获')});
    },()=>estateNear(a));
  }
  if(purse[due]<=purse.townTick){
    const out=k===1?'wheat':k===2?'berry':'bud'+(8+gardenSeason()),n=(k===3?1:3)+purse[wet];
    return work(k===1?'grain':'fruit',{[out]:n,wood:1},{[id]:0,[due]:0,[wet]:0,harvests:purse.harvests+1},items[out].name+' ×'+n+' · 收回木料');
  }
  if(!purse[wet])return work('water',{},{[wet]:1,[due]:max(purse.townTick,purse[due]-220)},'浇透了 · 多收一份');
  message(lotLabel(a));
}

const bayBoards=[{x:-84,z:105,y:4.64},{x:-65,z:105,y:4.64}],seaGuest={phase:0,face:PI,glance:0,land:0,bank:0,ring:0,motion:0,serving:true,x:-63,z:105.95,y:4.64};
const terracePieces=bayBoards.concat(estateLots),rowModels=new Map();
function terraceArt(a,key){
  if(a.active!==key){
    if(a.part)a.part.visible=false;
    a.active=key;
    a.parts??=new Map();
    a.part=a.parts.get(key);
    if(!a.part&&a.i<6&&rowModels.has(key)){
      a.part=object(scene,rowModels.get(key));
      a.part.position.set(a.x,a.y,a.z);a.parts.set(key,a.part);
    }
    if(!a.part){
      const g=batch(),oak=0x865034,pine=0xd99a55,light=0xffdf83,cream=0xffedbd,teal=0x288583,red=0xe95d38;
      const post=(x,z,h)=>g.box(x,h/2,z,.12,h,.12,oak);
      const ball=(x,y,z,r,c)=>g.orb(x,y,z,r,r,r,c,0,5);
      const i=a.i;
      if(i===undefined){
        const w=a.x===-84?16:10;
        for(let j=0;j<40;j++)g.box(0,-.078,j*.35-6.825,w,.156,.342,[0xc68951,0xca925d,0xbf834f][j%3]);
        for(let x=.14-w/2;x<w/2;x+=(w-.28)/4){
          g.box(x,-.3,0,.3,.42,14,oak);
          for(let z=-6.8;z<7;z+=3.4)g.box(x,-3,z,.31,6,.31,oak);
          post(x,6.8,1.04);ball(x,1.14,6.8,.155,light);
        }
        for(const h of [.42,.87])g.box(0,h,6.8,w,.1,.12,pine);
        const side=w===16?-7.85:4.85;
        for(let j=0;j<4;j++)post(side,j*3.4-6.8,.96);
        g.box(side,.86,0,.12,.11,13.6,pine);
        for(const x of [-1.5,1.5])post(x,-6.8,2.96);
        g.box(0,2.91,-6.8,3.65,.18,.25,teal);
        for(let j=-4;j<=4;j++)g.box(j*.33,2.65+.009*j*j,-6.8,.25,.38-.018*j*j,.05,[cream,red,light][(j+6)%3]);
      }else if(!key){
        post(-1,0,.6);g.box(-1,.55,0,.55,.31,.08,teal);
        for(const z of [-.67,.67])for(let j=-2;j<=2;j++)g.box(j*.45,.02,z,.32,.035,.06,cream);
      }else if(i<6){
        const k=key%4,t=floor(key/4)%4;
        g.box(0,.13,0,2.28,.26,1.19,oak);
        g.box(0,.265,0,2.12,.05,1.05,key>=16?0x593329:0x995536);
        for(const z of [-.58,.58])g.box(0,.27,z,2.34,.11,.09,pine);
        if(k===2){
          for(const x of [-1,1])post(x,0,1.88);
          for(const h of [.81,1.28,1.81])g.box(0,h,0,2.48,.09,.1,pine);
        }
        for(let j=0;j<18;j++){
          const x=(j%6-2.5)*.342,z=(floor(j/6)-1)*.31,h=.34+(k===2?.41:.22)*t+(.13+t*.06)*sin(j*4)**2;
          g.rod([x,.27,z],[x+.08,h,z],.034,k===1&&t===3?pine:0x638439);
          if(k===2&&t>0)g.orb(x+.075,h*.64,z,.18,.21,.17,0x458438,0,5);
          g.orb(x,h-.07,z,k===2?.24:.14,k===2?.27:.12,k===2?.21:.113,j%2?0x62a449:0x94bb41,0,5);
          if(t!==3)continue;
          if(k===1)g.orb(x+.09,h+.12,z,.083,.2,.075,light,0,5);
          else if(k===2)ball(x+.08,h-.24,z+.13,.12,j%3?red:0xf88d31);
          else{
            for(let n=0;n<5;n++)ball(x+.094*cos(n*1.257),h+.06,z+.094*sin(n*1.257),.076,j%2?cream:0xff8593);
            ball(x,h+.11,z,.068,light);
          }
        }
      }else{
        const shop=i===7;
        for(const x of [-1.12,1.12])post(x,-.44,2.5);
        for(let j=-4;j<=4;j++){
          const c=j%2?cream:shop?teal:red;
          g.box(j*.32,2.5,0,.322,.11,1.74,c);
          g.box(j*.32,2.34,.84,.322,.24,.08,c);
        }
        g.box(0,.75,0,2.52,.13,1.2,pine);
        for(const x of [-.9,.9])g.box(x,.35,0,.16,.7,.8,oak);
        ball(.96,2.07,.41,.19,light);
        if(shop){
          g.box(-.54,1.18,0,1.1,.77,.92,0xb44e34);
          g.box(-.54,1.14,.47,.81,.45,.05,key===2?light:0x50292a);
          g.box(-.54,1.6,0,1.17,.1,.99,cream);
        }
        if(key===(shop?3:2))for(let j=0;j<2;j++){
          const x=.35+j*.43;
          g.orb(x,.84,.22,.24,.04,.24,cream,0,7);
          ball(x,.97,.22,.157,pine);
        }
        if(!shop)for(let j=0;j<key+1;j++)ball(-.93+.12*j,1+.16*(j%2),0,.12,j%2?red:light);
      }
      a.part=g.mesh(scene);if(i<6)rowModels.set(key,a.part.geometry);a.part.position.set(a.x,a.y,a.z);a.parts.set(key,a.part);
    }
  }
  a.part.visible=true;
}
let terraceShown=false;
events.push({draw(dt){
  const show=bay&&purse.cabin&&abs(s.x+76)<34&&abs(s.z-105)<32&&s.depth<1;
  if(!show&&!terraceShown)return;
  terraceShown=!!show;
  const east=show&&purse.eastPier,served=purse.bayServed===townDay();
  for(const a of terracePieces){
    const i=a.i;
    if(!show||(a===bayBoards[1]||i>6?!east:i===6&&east)){
      if(a.part)a.part.visible=false;
      continue;
    }
    const k=purse['rowKind'+i],left=purse['rowDue'+i]-purse.townTick;
    terraceArt(a,i===undefined?1:i===7?!purse.bayBatch?1:purse.bayReady>purse.townTick?2:3:
      i===8?1+served:i===6||!k?0:k+4*(left<=0?3:left<=200?2:left<=400?1:0)+16*purse['rowWet'+i]);
  }
  const a=seaGuest;
  if(east&&!a.rig)a.rig=makeTraveller(scene,bed,2,false,true);
  if(!a.rig)return;
  a.rig.mesh.visible=!!east;
  if(!east){a.rig.contact.visible=false;return}
  a.time=s.time;a.wave=!served&&distanceTo(a)<5?.36+.24*sin(s.time*3):0;
  if(served&&!a.bowl){
    const g=batch();
    g.lathe(0,0,0,[[0,.074],[.117,.16],[.12,0]],10,0xffedbd);
    g.orb(0,.122,0,.139,.024,.139,0xef9d47);
    a.bowl=g.mesh(a.rig.mesh);a.bowl.position.set(0,.9,-.38);
  }
  if(a.bowl)a.bowl.visible=served;
  a.carry=+served;a.trayW=.15;a.trayY=1;a.trayZ=.38;a.rig.pose(a,dt);
}});

// Half-metre anchors on the existing deck. One save slot per built piece,
// never debit for a preview. Rotations also select the chime's note.
const decorNames=['石径','矮篱','花箱','船灯','潮音铃','海风椅','茶桌'],deckSlots=Array.from({length:32},(_,i)=>'deck'+i);
for(const key of deckSlots)field(key,0,131071,n=>{
  if(!Number.isSafeInteger(n)||n<8192||n>131071)return 0;
  const {x,z,k}=deckRead(n);
  return k>=0&&k<=6&&z>=99&&z<=111&&(x>=-91&&x<=-77||x>=-69&&x<=-61)?n:0;
});
const canFurnish=()=>!trip&&!photo&&!paused&&!s.air&&!s.swimming&&!s.climb&&!s.vault&&abs(s.y-4.64)<.28&&onTerrace(s.x,s.z);
const arranging=()=>streetTalk?.deck;
let deckMesh,ghost,remake=true;
const deckItems=[];
let bloomSeason;
function soundDeck(a){
  if(!canFurnish()||distanceTo(a)>=2.4)return;
  if(a.k>=5)return takeSeat(a.k===5?a:closestSeat(a,2.12));
  if(a.k===4){
    s.ring=1;s.face=bearing(s,a);ringBell(a.r);
    world.chime.strike({...a,y:5.06,ink:0x94ffeb},s.time);
  }else{
    if(!exchange({},{[a.key]:deckCode({...a,lit:!a.lit})}))return;
    gesture('give',a);sound.cue('wood');remake=true;
  }
}
function deckRead(n){
  return {x:(n&63)/2-92,z:((n>>6)&31)/2+98,r:n>>11&3,k:((n>>13)&7)-1,lit:!(n&65536)};
}
function deckCode(p){
  return (p.x+92)*2|((p.z-98)*2)<<6|p.r<<11|(p.k+1)<<13|(p.lit===false?65536:0);
}
function deckBlock(p){
  const {x,z}=p;
  if(distanceTo(p)>5.5)return '走近一些再摆放';
  if(!onTerrace(x,z)||z<99||z>111||x< -91||x> -77&&x< -69||x> -61)return '留出木台边缘';
  if(z<100&&(abs(x+84)<1.95||abs(x+65)<1.95))return '给门廊留条路';
  if(estateLots.some(a=>a.i!==6&&abs(a.x-x)<1.95&&abs(a.z-z)<(a.i===8?1.8:1.45)))return '离田畦或摊位太近';
  if(p.k&&distanceTo(p)<.8)return '离自己太近';
  for(const key of deckSlots)if(key!==p.key&&purse[key]){
    const a=deckRead(purse[key]);
    if(abs(x-a.x)<1&&abs(z-a.z)<1)return '已有摆设';
  }
}
function deckDrop(m){
  if(m){scene.remove(m);renderer.releaseLocal?.(m.geometry);m.geometry.dispose()}
}
function deckShape(g,{x,z,k,r,lit=true},edge){
  const a=r*PI/2,c=cos(a),d=sin(a),oak=0x88442b,honey=0xe7a755,sea=0x288379;
  const slab=(u,y,v,w,h,l,col)=>g.box(x+c*u+d*v,y,z-d*u+c*v,w,h,l,col,a);
  const bud=(u,y,v,w,h,col)=>g.orb(x+c*u+d*v,y,z-d*u+c*v,w,h,w,col,0,5);
  const streamer=(u,y,h,col)=>{
    const pin=(t,v)=>g.point(x+c*(u+v),y-h*t,z-d*(u+v),col,19+.086*t);
    g.quad(pin(0,-.046),pin(0,.046),pin(1,.034),pin(1,-.034));
    g.quad(pin(0,.046),pin(0,-.046),pin(1,-.034),pin(1,.034));
  };
  if(edge)for(const i of [-.48,.48]){
    slab(i,.075,0,.045,.06,1,edge);slab(0,.075,i,1,.06,.045,edge);
  }
  if(!k){
    for(const i of [-1,0,1])slab(0,.025,i*.31,.93,.05,.285,i?0xc3ae89:0xe8cf9b);
    slab(.29,.056,0,.13,.015,.13,sea);
  }else if(k===1){
    for(const i of [-.39,.39]){
      slab(i,.32,0,.11,.64,.12,oak);slab(i,.66,0,.15,.08,.16,honey);
    }
    for(const h of [.22,.5])slab(0,h,0,.98,.082,.086,honey);
    slab(0,.49,.07,.17,.2,.06,sea);bud(0,.5,.102,.046,.046,0xffd77b);
  }else if(k===2){
    slab(0,.18,0,.82,.33,.49,oak);
    slab(0,.33,0,.9,.09,.56,honey);
    for(const u of [-.32,.32])slab(u,.18,0,.055,.32,.51,sea);
    for(let i=-2;i<3;i++){
      const h=.53+.05*sin(i*4);
      bud(i*.154,h-.1,0,.14,.17,0x6d9f37);
      bud(i*.154,h+.08,.08,.105,.1,i%2?0xffe29c:[0xff708c,0xff643e,0xf89723,0x8bcfff][gardenSeason()]);
      bud(i*.154,h+.06,.16,.046,.04,0xffb321);
    }
  }else if(k>=5){
    const chair=k===5,h=chair?.408:.56;
    for(const u of [-.39,.39]){
      for(const v of [-.22,.22])slab(u,h/2,v,.084,h,.086,oak);
      slab(u,.17,0,.065,.06,.54,honey);
    }
    slab(0,h,0,.98,.097,.65,honey);
    if(chair){
      if(edge){
        const at=(u,v)=>[x+c*u+d*v,.083,z-d*u+c*v];
        for(const i of [-.16,.16])g.rod(at(i,.56),at(0,.73),.031,edge);
      }
      for(const u of [-.41,.41]){
        slab(u,.69,-.27,.082,.64,.084,oak);
        bud(u,1.03,-.27,.065,.069,honey);
      }
      for(const y of [.71,.89])slab(0,y,-.27,.96,.142,.073,sea);
      slab(0,.476,.02,.91,.066,.52,0x336e82);
      for(const u of [-.35,.35])slab(u,.511,.02,.032,.008,.5,0xffcf71);
    }else{
      slab(0,.617,0,.54,.018,.67,sea);
      for(let j=0;j<4;j++)if(purse.teaColors>>j&1)
        slab((j-1.5)*.108,.63,-.236,.082,.008,.074,[0xff8b90,0x82ebb5,0xffb04a,0xc6f8ff][j]);
      if(purse.teaColors===15)for(const i of [-.28,.28])slab(i,.617,0,.024,.018,.67,0xffda6b);
      bud(0,.744,0,.144,.12,0xf5d5a1);
      bud(0,.852,0,.102,.034,sea);
      bud(0,.891,0,.028,.033,honey);
      for(const u of [-.26,.26]){
        bud(u,.646,.15,.105,.022,0xfcdb9a);
        bud(u,.694,.15,.067,.058,sea);
        bud(u,.742,.15,.054,.012,0xffad4b);
      }
    }
  }else{
    slab(-.23,.61,0,.1,1.22,.1,oak);
    slab(0,1.25,0,.79,.09,.12,honey);
    slab(-.23,.11,0,.28,.22,.28,sea);
    slab(-.23,1.135,0,.123,.106,.13,sea);
    slab(-.23,.25,0,.156,.064,.16,honey);
    bud(-.23,1.34,0,.08,.1,0xffbe57);
    if(k===3){
      const X=x+c*.12,Z=z-d*.12;
      g.lathe(X,0,Z,[[.69,.104],[.765,.181],[.91,.204],[1.062,.181],[1.13,.104]],8,lit?0xffca62:0x46545c,lit?4:0);
      for(const h of [.77,1.05])g.lathe(X,h,Z,[[0,.19],[.017,.19]],8,0xb64c30);
      for(let j=0;j<4;j++){
        const t=a+j*PI/2;
        g.rod([X+.185*cos(t),.77,Z+.185*sin(t)],[X+.185*cos(t),1.06,Z+.185*sin(t)],.011,oak,.011,4);
      }
      for(const h of [.66,1.16])slab(.12,h,0,.29,.08,.29,sea);
      streamer(.12,.63,.24,0xf45d38);
    }else{
      for(let i=0;i<3;i++){
        const u=i*.15;
        slab(u,1.08,0,.021,.27,.021,oak);
        const X=x+c*u,Z=z-d*u,b=.77-i*.093;
        g.lathe(X,b,Z,[[-.04,.068],[.018,.044],[1-b,.044],[1.02-b,.024]],7,[0x76dbcf,0xffc03b,0xf57152][i]);
        g.lathe(X,b,Z,[[-.048,.069],[-.032,.07]],7,honey);
        bud(u,b-.06,0,.028,.034,0xffcd63);
      }
      slab(.15,1.16,0,.48,.052,.14,sea);
      slab(.15,.55,0,.012,.12,.012,oak);
      bud(.15,.5,0,.044,.052,0xffbf4c);streamer(.15,.47,.31,sea);
    }
  }
}
function deckMenu(p={},note=''){
  if(!canFurnish())return;
  const editing=p.k!=null,old=!!p.key,mat=p.k?'wood':'sand',why=editing&&p.x!=null?deckBlock(p):'';
  const hint=editing?decorNames[p.k]+' · '+(why||(p.x==null?(p.k===6?'点椅子两米内的空地':'轻点木台选位置'):old?'点别处可搬移':p.k?'用 1 木':'用 1 砂')):
    '选新物或轻点旧物 · '+deckSlots.filter(key=>purse[key]).length+'/32';
  function commit(remove){
    const key=p.key||deckSlots.find(k=>!purse[k]);
    if(!key)return deckMenu(p,'木台已满 · 先收回一件');
    if(old&&purse[key]!==p.was||!remove&&deckBlock(p))return deckMenu(p);
    if(!exchange({[mat]:remove?1:old?0:-1},{[key]:remove?0:deckCode(p)}))
      return deckMenu(p,remove?'行囊已满 · 原物保留':p.k?'需要一份木料':'需要一份晶砂');
    gesture(remove?'give':'build',p);sound.cue('wood');remake=true;
    deckMenu({},remove?'已收回材料':p.k===5?'完成后点椅子坐下':p.k===6?'坐下后点茶桌沏果茶':'已摆好 · 点旧物可调整');
  }
  streetLine(p,note||hint,choice=>{
    if(!editing){
      decorNames.forEach((name,k)=>choice(k===4&&purse.bayTables<3?'铃 · '+purse.bayTables+'/3':name,()=>{
        if(k===4&&purse.bayTables<3)return deckMenu({},'招待三桌海客即可做潮音铃');
        deckMenu({k,r:0});
      }));
      choice('完成',()=>{});
    }else{
      if(p.x!=null&&!why)choice(old?'放好':'搭建',()=>commit(false));
      choice('旋转',()=>deckMenu({...p,r:(p.r+1)%4}));
      if(old)choice('回收',()=>commit(true));
      choice('取消',()=>deckMenu());
    }
  },canFurnish);
  const menu=streetTalk;
  for(const b of menu.node.querySelectorAll('button')){
    b.style.minWidth='64px';b.style.fontWeight='600';
    if(['搭建','放好'].includes(b.textContent)){b.style.background='#ffe4ae';b.style.color='#153738'}
  }
  menu.node.style.top='11%';menu.deck=p;menu.until=Infinity;
  menu.restore=()=>{menu.node.remove();deckDrop(ghost);ghost=null;if(old)remake=true};
  if(old)remake=true;
  if(p.x!=null&&onTerrace(p.x,p.z)){
    const g=batch();deckShape(g,p,why?0xff4229:0x69ffe4);
    ghost=g.mesh(scene);ghost.position.y=4.65;
  }
}
function deckTap(e,b){
  if(!stayClose())return endStreet();
  const p=arranging(),eye=camera.position,v=new V(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height,.5).unproject(camera).sub(eye);
  if(v.y>=0)return;
  v.multiplyScalar((4.64-eye.y)/v.y).add(eye);
  if(p.k!=null){
    if(!onTerrace(v.x,v.z))return deckMenu(p,'请点已经建好的木台');
    return deckMenu({...p,x:Math.round(v.x*2)/2,z:Math.round(v.z*2)/2});
  }
  let best=1,hit;
  for(const key of deckSlots)if(purse[key]){
    const a=deckRead(purse[key]);
    if(distanceTo(a)>5.5)continue;
    for(const h of [0,.38,.9]){
      if(h>(a.k===0?0:a.k<3?.7:1.4))break;
      const t=new V(a.x,4.64+h,a.z).project(camera);
      if(abs(t.z)>1)continue;
      const dist=hypot((1+t.x)*b.width/2+b.left-e.clientX,(1-t.y)*b.height/2+b.top-e.clientY)/clamp(b.height*.05,25,49);
      if(dist<best){best=dist;hit={...a,key,was:purse[key]}}
    }
  }
  deckMenu(hit,hit?'':'先选一种摆设，再点木台');
}
events.push({
  reset(){remake=true},
  draw(){
    if(!terraceShown){if(deckMesh)deckMesh.visible=false;return}
    if(remake||bloomSeason!==gardenSeason()){
      bloomSeason=gardenSeason();
      deckDrop(deckMesh);deckMesh=null;remake=false;
      const g=batch();
      deckItems.length=0;
      for(const key of deckSlots)if(purse[key]){
        const a={...deckRead(purse[key]),key};
        deckItems.push(a);if(key!==arranging()?.key)deckShape(g,a);
      }
      if(g.count()){deckMesh=g.mesh(scene);deckMesh.position.y=4.64}
    }
    if(deckMesh)deckMesh.visible=true;
  }
});

// The travel position stays at the front of the seat, on walkable boards.
// Only the visible seated pose settles back onto the cushion.
field('bayTea',0,360001);field('teaColors',0,15);
let benchRest,teaCup;
function closestSeat(p,r){
  let best;
  for(const a of deckItems)if(a.k===5){
    const d=hypot(a.x-p.x,a.z-p.z);
    if(d<r){best=a;r=d}
  }
  return best;
}
function nearTea(p){
  return deckItems.find(a=>a.k===6&&hypot(a.x-p.x,a.z-p.z)<2.12);
}
function takeSeat(a){
  if(!canFurnish()||benchRest)return;
  if(!a||distanceTo(a)>2.4)return message('走近茶桌旁的海风椅');
  const angle=a.r*PI/2,u=sin(angle),v=cos(angle),x=a.x+u*.54,z=a.z+v*.54;
  if(!onTerrace(x,z)||estateSolid(x,z)||deckItems.some(b=>b!==a&&b.k&&hypot(x-b.x,z-b.z)<.43))
    return message('椅子前面要留空 · 试试旋转');
  // Try the near end of the seat first. Sample the swept path before moving.
  const side=(s.x-a.x)*v-(s.z-a.z)*u>=0?1:-1;
  const aim={x,z},routes=[[aim]];
  for(const sign of [side,-side]){
    const corner=t=>({x:a.x+.68*v*sign+t*u,z:a.z-.68*u*sign+t*v});
    routes.push([corner(0),aim],[corner(-.57),corner(.57),aim]);
  }
  const route=routes.find(points=>points.every((to,i)=>{
    const from=i?points[i-1]:s,n=Math.ceil(hypot(to.x-from.x,to.z-from.z)*8);
    for(let j=1;j<=n;j++){
      const X=mix(from.x,to.x,j/n),Z=mix(from.z,to.z,j/n);
      if(!onTerrace(X,Z)||estateSolid(X,Z))return false;
    }
    return true;
  }));
  if(!route)return message('请从坐垫前方靠近');
  endGesture();stopTrail();forgetRoute();endStreet();
  benchRest={a,route,u,v,start:s.time,drink:-10,yaw,pitch};
  sound.cue('wood');
}
function riseBench(){
  benchRest=null;s.seated=s.serving=false;s.carry=0;s.idle=0;
  if(teaCup)teaCup.visible=false;
}
function pourTea(){
  if(!benchRest||!s.seated||!nearTea(benchRest.a))return;
  const day=townDay(),color=1<<gardenSeason();
  if(purse.bayTea===day)return message('今日已品茶 · 四季杯 '+marks(purse.teaColors)+'/4');
  if(purse.berry<=prime('berry')||!exchange({berry:-1},{bayTea:day,teaColors:purse.teaColors|color}))return message('留好精选 · 需要一颗普通红果');
  s.energy=1;fed=max(fed,90);remake=true;benchRest.drink=s.time;
  sound.cue('water');message('果茶 · 90 秒赶路省力 · 四季杯 '+marks(purse.teaColors)+'/4');
}
events.push({
  reset:riseBench,
  step(dt){
    const b=benchRest;
    if(!b)return;
    if(!canFurnish()||s.tumble||s.fishing||s.gesture||hypot(touch.x,touch.y)>.04||
       ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].some(k=>keys.has(k))||
       distanceTo(b.a)>2.41||!purse[b.a.key])return riseBench();
    const to=b.route[0],d=distanceTo(to),k=min(1,dt*3.7/max(.001,d));
    s.x=mix(s.x,to.x,k);s.z=mix(s.z,to.z,k);
    if(k===1&&b.route.length>1){b.route.shift();return}
    s.face=steer(s.face,k<1?bearing(s,to):PI-b.a.r*PI/2,min(1,dt*16));
    s.idle=0;
    if(k<1){b.start=s.time;s.phase+=dt*17;s.motion=.7;return}
    s.motion=0;
    // Ease the camera towards the chosen view only until the player drags.
    if(s.time-b.start<1.22&&yaw===b.yaw&&pitch===b.pitch){
      b.yaw=yaw=steer(yaw,PI-b.a.r*PI/2,dt*3.2);
      b.pitch=pitch=mix(pitch,.275,min(1,dt*4));
    }
    if(s.time-b.start<.22)return;
    s.seated=s.serving=true;
    const t=s.time-b.drink,lift=sstepGL(.02,.9,t)*sstepGL(2.8,1.9,t);
    const cup=b.cup=sstepGL(0,.3,t)*sstepGL(3,2.63,t);
    s.carry=sstepGL(.22,.55,s.time-b.start);
    s.trayW=.164-.085*cup;s.trayY=.68+.16*cup+.41*lift;s.trayZ=.31+.128*cup-.177*lift;
  },
  draw(){
    if(!benchRest||!s.seated)return;
    const b=benchRest,f=sstepGL(.22,.54,s.time-b.start);
    traveller.mesh.position.set(s.x-.455*b.u*f,s.y-.193*f,s.z-.455*b.v*f);
    const shadow=traveller.contact,feet=shadow.material.uniforms;
    shadow.position.set(traveller.mesh.position.x,s.y,traveller.mesh.position.z);
    feet.slope.value.set(0,0);feet.left.value.z=feet.right.value.z=1;
    if(b.cup&&!teaCup){
      const g=batch();
      g.lathe(0,0,0,[[0,.047],[.104,.09],[.106,.074]],9,0xffde95);
      g.orb(0,.102,0,.073,.009,.073,0xab452b);
      teaCup=g.mesh(traveller.mesh);
    }
    if(teaCup){teaCup.visible=b.cup>.24;teaCup.position.set(0,s.trayY,-s.trayZ);teaCup.rotation.x=.33*sstepGL(1.17,1.25,s.trayY)}
  }
});
