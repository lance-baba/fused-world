// Render the satchel only when open. Keys are the same stable ids used by recipes.
const divisions=['全部','食材','渔获','物资','珍宝'];
const dishes=['loaf','jam','soup','pie','grill'];
const fishList=catches.map(row=>row[0]);
item('grill','炙海鱼',29);
const forage=['山樱','水薄荷','榛果','雪菇'];
forage.forEach((name,i)=>item('wild'+i,name,8));
field('pickedDay',0,360001);field('flavours',0,15);
const trailDeer=()=>world.deer[[2,6,3,4][gardenSeason()]];
function forestActions(options,a){
  const i=gardenSeason(),d=trailDeer(),key='wild'+i;
  if(purse.pickedDay!==townDay()&&!s.air&&!s.swimming&&!s.running&&s.motion<.2&&
    d.mesh.visible&&distanceTo(d)>3.6&&distanceTo(d)<9&&abs(s.y-bed(d.x,d.z))<3&&
    ['watch','graze','drink','shelter'].includes(d.mode)&&cos(s.face-bearing(s,d))>.38){
    options.unshift(['循鹿采'+forage[i],()=>{
      if(!exchange({[key]:1},{pickedDay:townDay()}))return message('背包留一格');
      if(fieldTarget?.tracking)fieldTarget=null;sound.cue('grass');message(forage[i]+' ×1 · 可请'+locals[i%2].title+'做菜');
    }]);
  }
  if(!a)return;
  for(let j=a.bit-1;j<4;j+=2){
    const k='wild'+j,meal=dishes[j];
    if(!purse[k])continue;
    options.unshift([a.title+' · '+forage[j]+'换'+items[meal].name,()=>{
      const first=!(purse.flavours>>j&1);
      if(exchange({[k]:-1,[meal]:1,coins:first?12:0},{flavours:purse.flavours|1<<j,['q_'+meal]:prime(meal)+1})){
        ringBell(1);message('★ '+items[meal].name+(first?' · 新风味 +12 币':''));
      }
    }]);
    break;
  }
}
for(const k in items)field('box_'+k,0,999);
// ★ is a subset of a stack, never an extra item. Commodity trades use
// ordinary units first. For recipes, storage and service take the best.
const graded=[...varieties.map((_,i)=>'bud'+i),'berry','wheat',...fishList,...dishes];
for(const k of graded){
  field('q_'+k,0,999);field('q_box_'+k,0,999);
}
function prime(k){return purse['q_'+k]||0}
function goldStar(k){return prime(k)?'★ ':''}
function gradeMove(delta,next){
  const cooking=dishes.find(k=>delta[k]===1);
  for(const k in delta){
    if(delta[k]>=0||!prime(k))continue;
    const other=k.startsWith('box_')?k.slice(4):'box_'+k;
    const key='q_'+k;
    if(delta[other]===1||cooking){
      const output='q_'+(cooking||other);
      if(!cooking||next[output]===undefined){
        next[key]=prime(k)-1;next[output]=purse[output]+1;
      }
    }
    next[key]=min(next[k],next[key]??prime(k));
  }
}
field('hook',0,1);field('suppers');field('counter',0,2);
let packType=0,selected='',storage=false;
function division(k){
  if(fishList.includes(k))return 2;
  if(/^bud[0-7]$/.test(k)||k.startsWith('wild')||['egg','milk','cake','berry','truffle','wheat',...dishes].includes(k))return 1;
  return ['wood','sand','seed','bait'].includes(k)||depots.some(a=>a.key===k)?3:4;
}
const art={
  salt:'<path fill="#69a6ad" d="M4 21 12 11 20 16 28 6 40 21 36 38H8Z"/><path fill="#fff6db" d="M4 21 12 11 20 16 28 6 40 21Z"/>',
  pot:'<path fill="#c96943" d="M14 5H30L27 13Q45 22 30 39H14Q-1 22 17 13Z"/><path d="M9 24H35M10 28H34M15 10H29"/>',
  herbs:'<path fill="#78ba79" d="M22 40Q0 23 5 8Q23 12 22 30Q20 8 37 4Q42 26 22 40Z"/><path d="M11 29 32 31M14 33 28 35" stroke-width="3"/>',
  wood:'<path fill="#b76737" d="M5 28 29 6Q40 6 40 17L17 39Z"/><circle cx="11" cy="33" r="8" fill="#f6bd74"/><path d="M9 35q-4-7 4-5m6-12 13-10M16 21l8 7" fill="none"/>',
  berry:'<path fill="#80c552" d="M22 18Q7 20 7 4Q21 4 22 15Q28 1 40 6Q38 19 22 18"/><g fill="#ed5345"><circle cx="13" cy="25" r="9"/><circle cx="31" cy="23" r="9"/><circle cx="23" cy="32" r="9"/></g><path d="M10 22l2-1m16-1 2-1m-11 11 2-1" stroke="white" stroke-width="3"/>',
  wheat:'<path d="M8 40 34 4" stroke="#e6bb54" stroke-width="3"/><path fill="#ffcd59" d="M25 17Q24 7 35 3L34 11L26 17Q32 13 41 16Q32 24 23 21Q12 18 19 8ZM16 30Q20 21 34 25Q26 34 16 30Q6 26 11 17Z"/>',
  soup:'<path fill="#84ddd4" d="M3 20H41Q39 39 22 39T3 20"/><ellipse cx="22" cy="20" rx="19" ry="6" fill="#f2a442"/><path d="M14 12q-5-4 1-9m7 9q6-4 0-9m12 14 6-11" stroke="#fff1ca" stroke-width="3" fill="none"/>',
  loaf:'<path fill="#e39840" d="M4 32V20Q6 8 22 8T40 20V32Q20 41 4 32"/><path d="M10 14l4 7m3-11 5 9m5-8 4 7" stroke="#ffda87" stroke-width="4"/>',
  jam:'<rect x="8" y="10" width="28" height="30" rx="7" fill="#b32f49"/><path d="M7 6H37V14H7ZM9 21H35V33H9Z" fill="#ffdea0"/><circle fill="#d34134" cx="22" cy="27" r="4"/>',
  seed:'<path fill="#d8a858" d="M14 4H30L27 13Q47 40 22 40T17 13Z"/><path d="M14 13H30M22 33Q16 21 28 20Q30 31 22 33" fill="#83b64c"/>',
  disc:'<circle cx="22" cy="22" r="18" fill="#227e86"/><circle cx="22" cy="22" r="13" fill="#164b54"/><path d="m22 8 4 10 10 4-10 4-4 10-4-10-10-4 10-4Z" fill="#f9c65a"/>',
  pearl:'<circle fill="#b9efe6" cx="22" cy="22" r="16"/><circle fill="white" cx="16" cy="16" r="6"/>'
};
function miniature(k){
  let body=art[k];
  if(k.startsWith('bud')){
    const i=+k.slice(3),c='#'+petals[i].toString(16).padStart(6,'0');
    body='<path fill="#88c55d" d="M20 17Q8 16 9 4Q21 5 22 14Q23 4 36 6Q33 18 20 17"/>'+
      (i<8?'<ellipse cx="22" cy="26" rx="13" ry="12" fill="'+c+'"/>':Array.from({length:6},(_,j)=>'<ellipse cx="22" cy="14" rx="6" ry="9" transform="rotate('+60*j+' 22 24)" fill="'+c+'"/>').join('')+'<circle cx="22" cy="24" r="6" fill="#ffbd44"/>');
  }
  if(fishList.includes(k)||k==='grill'||k==='catchBox'){
    const colors=['#9adce3','#f18f66','#ecc050','#ec646f','#56d49e','#d3e3fb','#5daee4','#55cbbd','#ac90da','#e8bdaa','#ec94a3','#70e8f4'];
    body='<g fill="'+(colors[fishList.indexOf(k)]||'#dd873b')+'"><path d="M19 16 27 6 33 17M5 22Q14 4 32 19L41 12 39 22 41 32 32 26Q14 40 5 22"/><path d="M16 17q4 5 0 10M24 15l1 5m4-2 1 4" fill="none" stroke="#215963"/><circle cx="12" cy="21" r="2" fill="#0a252e"/></g>';
  }
  if(['truffle','bait','pie'].includes(k))body='<path d="M5 29Q0 13 17 11Q34 3 39 24Q43 38 23 38Q6 40 5 29" fill="'+(k==='pie'?'#ca7b38':k==='bait'?'#c39257':'#775445')+'"/><path d="M12 24l3-3m5-3 3 3m4 8 4-6m-13 8 3-5"/>';
  const c=({sand:'#69e9cd',gem0:'#ffbf49',gem1:'#4bceff',gem2:'#98d668',star:'#d48efa'})[k]||'#f2944a';
  return '<svg viewBox="0 0 44 44" aria-hidden="true">'+(body||'<path fill="'+c+'" d="M4 17 14 6H30L40 17 22 40Z"/><path d="M4 17H40M14 6 22 40 30 6" fill="none"/>')+'</svg>';
}
function packButton(parent,text,fn,active=false){
  const b=document.createElement('button');
  b.textContent=text;b.onclick=fn;parent.append(b);
  b.setAttribute('aria-pressed',active);
  return b;
}
function inventory(){
  const box=el('entries'),home=purse.cabin&&distanceTo(plot)<10&&!s.air&&!s.swimming;
  if(!home)storage=false;
  const key=k=>storage?'box_'+k:k;
  const owned=Object.keys(items).filter(k=>purse[key(k)]>0);
  const stock=owned.filter(k=>!packType||division(k)===packType);
  if(!stock.includes(selected))selected=stock[0];
  const line=cls=>{const n=document.createElement('div');n.className=cls;box.append(n);return n};
  const title=line('satHead'),load=packLoad(),limit=packLimit();
  title.innerHTML=storage?'<b>木屋仓箱 · '+owned.length+' 种</b>':
    '<div>随身 <b>'+load+'</b> / '+limit+'<i style="--fill:'+load/limit*100+'%"></i></div>';
  if(home)packButton(title,storage?'查看背包':'打开仓箱',()=>{storage=!storage;packType=0;again('')});
  packButton(title,'行装　›',()=>{
    box.replaceChildren();
    packButton(line('satHead'),'‹　返回物品',()=>again(''));
    equipment(line);
  });
  const tabs=line('satTabs');
  divisions.forEach((n,i)=>packButton(tabs,n,()=>{packType=i;again('')},packType===i));
  const tray=line('tray');
  function refresh(msg=''){
    const pos=tray.scrollTop;
    again(msg);
    const grid=box.querySelector('.tray'),active=grid.querySelector('[aria-pressed=true]');
    grid.scrollTop=pos;
    active?.scrollIntoView({block:'nearest'});
  }
  for(const k of stock){
    const b=packButton(tray,'',()=>{selected=k;refresh()},selected===k);
    b.className='slot';
    b.innerHTML=(prime(key(k))?'<em>★</em>':'')+miniature(k)+'<b>'+purse[key(k)]+'</b><span>'+items[k].name+'</span>';
    b.setAttribute('aria-label',items[k].name+' × '+purse[key(k)]);
  }
  if(!stock.length)tray.classList.add('empty');
  if(!owned.length&&!storage&&!packType){
    const tools=line('kit');
    tools.innerHTML='<span><svg viewBox="0 0 48 40"><path d="M6 35Q15 8 37 4L37 29" stroke="#eed192" stroke-width="2"/><circle cx="37" cy="27" r="3.6" fill="#ed7146"/><circle cx="12" cy="29" r="4" fill="#579590"/></svg>鱼竿</span><span><svg viewBox="0 0 48 40"><path d="M3 20 24 5 45 20 24 16Z" fill="#d88d43"/><path d="M6 20 24 35 42 20M24 5V35" stroke="#ffdd94"/></svg>风筝翼</span>';
  }
  const k=selected;
  if(!k)note(storage?'这里还没存放物品。':packType?'暂未携带这类物品。':'走近路边的果丛就能采摘。靠岸拿竿，起跳后再按跳跃展开风筝翼。');
  else{
    const {name,value}=items[k],n=purse[key(k)],fish=catches.find(f=>f[0]===k);
    const uses={egg:'到牧场东边配鲜奶烤蛋奶糕',milk:'到牧场东边配鸡蛋烤蛋奶糕',wool:'到牧场东边纺毛线',...Object.fromEntries(forage.map((_,i)=>['wild'+i,'交给'+locals[i%2].title+'做成★'+items[dishes[i]].name])),wood:'搭屋、长椅与湖边风门',sand:'搭屋、风门与气囊',seed:'在风车村小院播种',wheat:'烘焙或搓成鱼饵',berry:'喂小杏、做果酱、随时补充体力',truffle:'与金麦一起烤松露派',bait:'装上后每次抛竿消耗一份',pearl:'加固气囊或寄售',disc:'打捞出的沉星遗物'};
    const detail=line('detail'),q=prime(key(k));
    const goods=depots.find(a=>a.key===k);
    const info=k.startsWith('bud')?'彩田东边开摊 · ★ 更值钱':goods?goods.title+'特产 · 运往外地货栈':fish?fish[5]+' · 最重 '+purse['max'+k]+' 克':uses[k]||
      (dishes.includes(k)?'恢复全部体力 · 90 秒内体力消耗减半':k.startsWith('gem')?'可镶嵌小杏的坠饰，强化同行本领':'收藏或寄售');
    detail.innerHTML=miniature(k)+'<div><strong>'+name+'</strong><small>'+info+'</small></div><div>◇ '+value+' / 件'+(q?'<small>★ 精选 '+q+'</small>':'')+'</div>';
    const row=line('satOps');
    const op=(t,delta,msg,extra,after)=>packButton(row,t,()=>{
      if(!exchange(delta,extra))return label('bookNote','材料不足或背包已满');
      if(dishes.some(k=>delta[k]>0))gesture('pan');
      after?.();refresh(msg);
    });
    const crate='box_'+k;
    function storeStack(count){
      const moved=storage?min(count,packLimit()-packLoad()):min(count,999-purse[crate]);
      if(!moved)return label('bookNote','空间不足');
      const from=key(k),to=storage?k:crate,stars=min(q,moved);
      const extra=stars?{['q_'+from]:q-stars,['q_'+to]:prime(to)+stars}:{};
      if(!exchange({[from]:-moved,[to]:moved},extra))return label('bookNote','空间不足');
      refresh((storage?'取回':'存入')+name+' ×'+moved);
    }
    const bulk=home&&k==='wheat';
    function manage(){
      row.replaceChildren();
      packButton(row,'返回',()=>refresh());
      if(bulk)packButton(row,'存一件',()=>storeStack(1));
      if(home&&n>1)packButton(row,'存整叠',()=>storeStack(n));
      op('卖一件 +'+value,{[k]:-1,coins:value},'已寄售'+name);
      if(n>1)packButton(row,'全部寄售',()=>{
        row.replaceChildren();
        packButton(row,'取消',()=>refresh());
        op('确定卖 '+n+' 件 · +'+n*value,{[k]:-n,coins:n*value},'已寄售 '+n+' 件');
      });
    }
    if(storage){
      packButton(row,'取回一件',()=>storeStack(1));
      if(n>1)packButton(row,'尽量取回',()=>storeStack(n));
    }else{
      if(goods)packButton(row,'查行情',()=>showBook(-8));
      if(dishes.includes(k)||k==='berry')op('食用',{[k]:-1},'吃掉了'+name,{},()=>{
        if(k==='berry')s.energy=min(1,s.energy+.32);else{s.energy=1;fed=90}
      });
      if(fish){
        op('炖鱼汤',{[k]:-1,soup:1},'浓汤出锅');
        if(['mullet','bream','ray','flying'].includes(k))op('加金麦炙烤',{[k]:-1,wheat:-1,grill:1},'炙海鱼出炉');
      }
      if(k==='bait')op(purse.hook?'卸下鱼饵':'装上鱼饵',{},'钓具已调整',{hook:1-purse.hook});
      if(k==='wheat')op('制饵 ×3',{wheat:-1,bait:3},'搓好麦香饵');
      for(const [dish,,cost] of meals)if(cost[k])op('做'+items[dish].name,{...cost,[dish]:1},'做好了'+items[dish].name);
      if(home&&!bulk)packButton(row,'存一件',()=>storeStack(1));
      packButton(row,bulk||home&&n>1?'管理':'寄售',manage);
    }
  }
  tray.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
}
function equipment(line){
  const bar=line('satTools');
  // Dense sites can have more local actions than fit under the two thumb prompts.
  const nearby=approach();
  if(nearby.length>1){
    for(const [name] of nearby)packButton(bar,name,()=>{
      const action=approach().find(a=>a[0]===name);
      if(action){backToWorld();action[1]();if(!paused)hud()}
    });
  }
  if(!trip&&dishes.some(k=>purse[k])){
    if(distanceTo(kitchen)<3)packButton(bar,'开摊 · 选菜单',()=>showBook(hearthBook));
    else packButton(bar,'指路 · 食摊',()=>pointWalk({...kitchen,title:'食摊'}));
  }
  packButton(bar,'工坊 · '+rigs[purse.rig],()=>{
    showBook(stallsBook);el('entries').querySelector('.partitions').children[2].click();
  });
  packButton(bar,'买卖与扩容',()=>showBook(stallsBook));
  fishIndex(bar);
  packButton(bar,'食谱与委托',()=>showBook(hearthBook));
}
function fishIndex(bar){
  return packButton(bar,'鱼谱 '+catches.filter(([k])=>purse['max'+k]).length+'/'+catches.length,()=>{showBook(fishing);el('entries').querySelector('.partitions').children[2].click()});
}
