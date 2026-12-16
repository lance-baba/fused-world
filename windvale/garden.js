// Six exact footprints, clear of the doorway, chair sockets and the cooking fire.
const beds=[{x:-17,z:17},{x:-17,z:19.1},{x:-14.9,z:24},{x:-12.9,z:24},{x:-9.4,z:17.4},{x:-9.4,z:15.5}];
const patio=['空地','花箱','路灯','展台','星仪'];
const recipes=[null,{wood:1,berry:1},{wood:1,sand:1},{wood:1,star:1},{disc:1,pearl:1}];
const costText=cost=>Object.entries(cost).map(([k,v])=>items[k].name+'×'+v).join(' ');
for(let i=0;i<6;i++)field('lamp'+i,0,19);
for(let i=0;i<2;i++){
  field('fungus'+i,0,1);field('companions'+i,0,20);field('trim'+i,0,1);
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
function orchard(i,msg=''){
  spread(villageHome,(i?'南':'北')+'畦 · 果园',msg);
  if(!purse.cabin||distanceTo(plot)>10)return;
  const tree='tree'+i,n=purse[tree],day=townDay(),root='rootDay'+i,age=day-purse[root],cut='prune'+i,pick='pickTerm'+i;
  function doIt(label,cost,next){
    const b=entry(label,()=>{
      if(!b.isConnected||!paused||day!==townDay()||distanceTo(plot)>10)return;
      orchard(i,exchange(cost,next)?'已完成 · '+label:'请检查材料与背包空位');
    });
  }
  note('隔天初果，此后每季采一次。夏蜜夏季、秋霞秋季多结两颗。每满一年多一颗，最多加两颗。');
  if(!n){
    for(const j of [1,2])doIt('栽下'+scions[j]+' · 红果和木料各一',{berry:-1,wood:-1},{[tree]:j,[root]:day});
  }else{
    const stage=fruitStage(i),q=purse[cut],size=3+min(2,floor(age/12))+2*Number(gardenSeason()===n)-q;
    guildCard(scions[n]+' · '+(age+1)+' 日龄',['','明早结果','已采 · 下季再来','果熟'][stage]+(q?' · 已修枝':''));
    if(stage===2)doIt('嫁接'+scions[3-n]+' · 1 木，保留树龄',{wood:-1},{[tree]:3-n});
    if(!q)doIt('修枝 · 下次少收一颗，换两颗精选',{},{[cut]:1});
    if(stage===3)doIt('采红果 ×'+size+' · ★ '+2*q,{berry:size},{[pick]:seasonIndex(day)+1,[cut]:0,harvests:purse.harvests+1,q_berry:prime('berry')+2*q});
  }
  for(const [a,b] of [['berry','jam'],['wheat','loaf']])doIt('加工 · '+items[a].name+' ×2 → '+items[b].name,{[a]:-2,[b]:1},{});
}
function tend(i,msg=''){
  spread(villageHome,(i?'南':'北')+'畦 · '+(purse['works']&1?'水车灌溉':'靠雨滋养'),msg);
  const plant='plant'+i,n=purse[plant],growth='growth'+i,soil='soil'+i,wet='wet'+i;
  const together='companions'+i,trim='trim'+i;
  entry('果园与加工 · '+(scions[purse['tree'+i]]||'栽树'),()=>orchard(i));
  note('当季 · '+items[seasonCrop()].name+'每五秒多长一点');
  const rotated=j=>purse[soil]&&purse[soil]!==j;
  const rank=guildRank(0);
  const count=j=>3+(rotated(j)?2+Number(rank===2):0)+Number(rank>0)-purse[trim];
  const paired=purse[together]===20,log='fungus'+i;
  note('两畦分种金麦、红果，同时生长 20 秒各得 1 件精选。疏苗少收 1 件，其余全为精选。精选食材可做招牌菜。');
  function use(cost,changes,text){
    if(!exchange(cost,changes))return tend(i,'检查种料和行囊空位');
    backToWorld();sound.cue('grass');message(text);hud();
  }
  if(!n){
    note('上季 · '+(items[produce[purse[soil]]]?.name||'休耕')+'　换种能让土地恢复肥力。');
    for(const j of [1,2]){
      const seed=j===1?'seed':'berry',crop=items[produce[j]].name;
      entry('种下'+crop+' · 需 1 '+items[seed].name+' · 预计收 '+count(j),()=>use({[seed]:-1},{[plant]:j,[growth]:1,[wet]:0,[together]:0,[trim]:0},crop+'已栽好'));
    }
  }else if(purse[growth]<70){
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
    entry('收获'+items[crop].name+' ×'+size+'　含 ★ '+quality,()=>harvest(0),'on');
    if(n===1)entry('留种 · 金麦 ×'+(size-1)+' 和麦种 ×2',()=>harvest(1));
  }
}
function yardOptions(nearAt,list){
  if(!purse.cabin)return;
  if(nearAt({x:plot.x,z:plot.z+3.11},1.08))list.unshift(['进屋 · 风铃小屋',()=>travel(openLoft)]);
  for(const [i,a] of plots.entries())if(purse['tree'+i]&&a.sap&&nearAt(a.sap,1.26))
    list.unshift([scions[purse['tree'+i]]+(fruitStage(i)===3?' · 采果':' · 果园'),()=>orchard(i)]);
  for(const [i,a] of plots.entries())if(nearAt(a,1.28)){
    const n=purse['plant'+i];
    list.unshift([(i?'南畦':'北畦')+' · '+(n?items[produce[n]].name:'播种'),()=>tend(i)]);
  }
}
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
    if(!show&&!plots[0].mesh?.visible)return;
    beds.forEach((a,i)=>{
      const v=purse['lamp'+i],m=decorate(a,show?v>>2:0,ornament);
      if(m){
        if(purse['yardPin'+i]){
          const p=yardPoint(i);m.position.set(p.x,bed(p.x,p.z),p.z);
        }
        m.rotation.y=v%4*PI*.5;
      }
    });
    plots.forEach((a,i)=>{
      const tree=purse['tree'+i],stage=show&&tree?fruitStage(i):0;
      const sap=decorate(a.sap??={x:a.x+1.46,z:a.z},stage?10*tree+stage:0,()=>{
        const g=batch();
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
      decorate(a,show?5:0,()=>{
        const g=batch();
        for(let j=-2;j<=2;j++)g.box(0,-.04,.34*j,1.65,.25,.31,0x944a29);
        return g.mesh(scene);
      });
      const m=decorate(a.plants??={x:a.x,z:a.z},show&&purse['plant'+i]?5+purse['plant'+i]:0,k=>{
        const g=batch();
        for(let j=0;j<16;j++){
          const x=(j%4-1.5)*.37,z=(floor(j/4)-1.5)*.37;
          g.rod([x,0,z],[x,.6,z],.04,0x739d3f);
          g.orb(x,.61,z,.12,k===6?.23:.12,.12,k===6?0xffc95c:0xec3634);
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
  reset(){gardenTime=0}
});

// A quarter-metre plan, north up. Unmoved ornaments retain their exact legacy sockets.
for(let i=0;i<6;i++)field('yardPin'+i,0,1681);
function yardPoint(i){
  const n=purse['yardPin'+i]-1;
  return n<0?beds[i]:{x:-18+n%41/4,z:15+floor(n/41)/4};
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
