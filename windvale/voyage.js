// Registered chapters share the same transaction and activity boundaries.
const chapters=[],fields={},events=[],items={},purse={},journeyKey='windvale-voyage';
let trip=null,bookPage=-1,showBook,backToWorld,volatile=false,locked=false;
function chapter(title,subtitle,render){
  const id=chapters.length;
  chapters.push({title,subtitle,render});
  return id;
}
function field(id,initial=0,limit=9999999,read){
  fields[id]=v=>read?read(v):Number.isSafeInteger(v)&&v>=0&&v<=limit?v:initial;
}
function loadPurse(reset){
  let data={};
  if(!reset)try{
    const raw=JSON.parse(localStorage.getItem(journeyKey));
    locked=raw?.schema>1;
    if(raw?.schema===1)data=raw;
  }catch{volatile=true}
  for(const [k,read] of Object.entries(fields))purse[k]=read(data[k]);
  // Quarantine inconsistent inventory sizes without trapping the player
  // in a full pack where even selling a single item would fail.
  if(packLoad()>packLimit()){
    for(const k of Object.keys(items))purse[k]=0;
    volatile=true;
  }
  for(const k of graded){
    purse['q_'+k]=min(prime(k),purse[k]);
    purse['q_box_'+k]=min(prime('box_'+k),purse['box_'+k]);
  }
  if(purse.bond<3)purse.along=0;
  cleanParty();
  lightLedger();
  if(!purse.islandSeed&&sailRank())ensureIsland();
}
function bank(){
  if(!locked&&!volatile)try{localStorage.setItem(journeyKey,JSON.stringify({...purse,schema:1}))}
  catch{volatile=true}
}
field('coins',12);
function item(key,name,value){
  items[key]={name,value};
  field(key,0,999);
}
function exchange(delta,extra={}){
  const next={...extra};
  for(const [k,n] of Object.entries(delta)){
    const v=purse[k]+n;
    if(!fields[k]||!Number.isSafeInteger(v)||v<0||fields[k](v)!==v)return false;
    next[k]=v;
  }
  if(packLoad(next)>packLimit())return false;
  gradeMove(delta,next);
  Object.assign(purse,next);lightLedger();bank();return true;
}
function resetJourney(){
  stopTrip();volatile=false;loadPurse(true);bank();
  for(const e of events)e.reset?.();
}
function stopTrip(){
  const previous=trip;
  trip=null;
  previous?.stop?.();
  if(previous||coachMode!==null)endCoach();
  el('meter').hidden=true;
  el('run').hidden=el('jump').hidden=false;
}
function arrive(x,z,angle=0){
  place({x,z:z-3.6});
  yaw=s.face=angle;pitch=.2;
}
function travel(run){
  stopTrip();
  backToWorld();
  fieldTarget=null;
  const next=run();
  if(next)trip=next;
  hud();
}
function distanceTo(p){return hypot(s.x-p.x,s.z-p.z)}
function pointTo(p,title){
  label('dest',title);label('range',Math.ceil(distanceTo(p))+' m');
  el('heading').hidden=false;
  el('bearing').style.transform='rotate('+(Math.atan2(p.x-s.x,s.z-p.z)-yaw)+'rad)';
}
function abandon(){
  const cancel=trip?.cancel;
  stopTrip();cancel?.();backToWorld();hud();
}
function journeyHud(){
  if(!trip)return;
  el('heading').hidden=true;el('rest').hidden=true;
  const prompt=trip.hud();
  el('action').hidden=!prompt;
  if(prompt)label('action',prompt);
}
function journeyStep(dt){
  trip?.step?.(dt);
  for(const e of events)e.step?.(dt);
}
function journeyDraw(dt){
  trip?.draw?.(dt);
  for(const e of events)e.draw?.(dt);
}
function entry(text,fn,style=''){
  const button=document.createElement('button');
  button.className='wide '+style;button.textContent=text;button.onclick=fn;
  el('entries').append(button);
  return button;
}
function note(text){
  const p=document.createElement('p');p.textContent=text;el('entries').append(p);
}
function again(text){showBook(bookPage,text)}
// Only the open sheet owns this navigation state. Never change the world on tab selection.
function pageGroups(names){
  const root=el('entries'),bar=document.createElement('div');
  root.append(bar);bar.className='satTabs partitions';
  const blocks=names.map(()=>document.createElement('div'));
  function select(i){
    root.dataset.leaf=i;
    blocks.forEach((b,j)=>{b.hidden=j!==i;bar.children[j].setAttribute('aria-pressed',i===j)});
  }
  names.forEach((title,i)=>packButton(bar,title,()=>select(i)));
  return (...draw)=>{
    draw.forEach((fn,i)=>{
      const mark=root.childElementCount;fn();
      blocks[i].append(...Array.from(root.children).slice(mark));
      root.append(blocks[i]);
    });
    select(blocks[root.dataset.leaf]?Number(root.dataset.leaf):0);
  };
}
function bookNav(id){
  const tabs=el('folio');tabs.replaceChildren();
  packButton(tabs,'背包',()=>showBook(-2),id===-2);
  packButton(tabs,'旅记',()=>showBook(),id!==null&&id!==-2);
  if(trip)packButton(tabs,'当前活动',()=>showBook(trip.id),id===trip.id);
  if((purse.metPets||purse.bond>=3)&&!trip)packButton(tabs,purse.metPets?'伙伴':'小杏',()=>seePet(team()[0]??(purse.metPets?petPage:0)),id===friendship);
  packButton(tabs,'印记 '+lightCount,recordPage,id===-3);
}
function pageOf(id=-1,text=''){
  const list=el('entries'),page=chapters[id];
  if(bookPage!==id||!text)list.dataset.leaf=0;
  if(id===-2)delete list.dataset.section;
  bookPage=id;
  label('bookTitle',page?.title||(id===-2?'背包':'旅记'));
  bookNav(id);
  label('balance','◇ '+purse.coins+' 风币'+(locked||volatile?' · 仅本次有效':''));
  el('entries').replaceChildren();
  el('bookPage').classList.toggle('satchel',id===-2);
  label('bookNote',text);
  el('teach').hidden=id===-11;
  el('teach').onclick=()=>openClass(page?id:undefined);
  label('teach','✦ 玩法指南');regionalClass(id);
  if(id===-13)return marine.chart();
  if(id===-12)return todayPage();
  if(id===-11)return classroom();
  if(id===-10)return yearPage();
  if(id===-4)return villagePage();
  if(id===-6)return guildPage();
  if(id===-8)return marketPage();
  if(id===-9)return caravanPage();
  if(id===-7)return supperPage();
  if(id===-5){label('bookTitle','沿岸见闻');return coastJournal()}
  if(id===-3){label('bookTitle','山海风物 · '+lightCount+' / 10');return stampsPage()}
  if(id===-2)return inventory();
  if(page){
    entry('‹  全部玩法',()=>showBook(),'indexLink');
    if(!trip){
      guideEntry(id);
      if(list.lastChild!==list.firstChild)list.lastChild.classList.add('direct');
    }
    page.render();
    if(trip?.id===id)entry('结束本次活动',abandon);
  }else{
    if(trip)entry('结束 · '+(chapters[trip.id]?.title||'掌舵'),abandon,'on');
    else if(fieldTarget)entry('正在追踪 · '+fieldTarget.title+'　'+Math.ceil(distanceTo(fieldTarget))+' m',()=>el('chart').click(),'on');
    entry('今天去哪儿　›',()=>{nextIdeas=0;showBook(-12)},'ideaLink');
    entry('栖风号 · 航海图',()=>showBook(-13));
    entry('松帆商会 · 商单与专精',()=>showBook(-6));
    entry('预约晚席 · 菜单与熟客',()=>showBook(-7));
    if(purse.encSeen)entry('沿岸见闻',()=>showBook(-5),'townLink');
    entry('村讯 · '+townDay()+' 日　'+periods[watchIndex()]+(locals.some(jobReady)?'　有回礼':''),()=>showBook(-4),'townLink');
    const filter=document.createElement('div');
    filter.className='satTabs partitions';list.append(filter);
    const deck=document.createElement('div');deck.className='chapters';list.append(deck);
    const groups=[1,2,2,1,2,2,2,3,3,3];
    ['全部','探索','生活','远行'].forEach((title,k)=>packButton(filter,title,()=>{
      list.dataset.section=k;
      Array.from(filter.children).forEach((b,i)=>b.setAttribute('aria-pressed',k===i));
      Array.from(deck.children).forEach((b,i)=>b.hidden=!!k&&groups[i]!==k);
    },!k));
    const icons=['M3 10 12 4 21 10 12 9ZM6 12 12 20 18 12M12 5V20','M4 20V9Q4 6 8 6H16Q20 6 20 9V20ZM9 6V3H15V6M4 12H20M10 13H14',
      'M2 12Q8 3 17 11L22 7V17L17 13Q8 21 2 12ZM8 12H9','M12 2 21 10 12 22 3 10ZM3 10H21M12 2 8 10 12 22 16 10Z',
      'M2 12 12 3 22 12M5 10V21H19V10M10 21V15H14V21','M4 7 12 12 20 7M7 11Q12 27 17 11M8 9 5 4M15 9 19 4',
      'M3 12H21Q20 21 12 21T3 12M8 9 7 5M12 9V3M16 9 18 6','M4 20V8M20 20V8M2 15H22M4 9Q12 19 20 9',
      'M3 15H21L17 21H7ZM12 3V15M12 3 4 12H12M15 6 20 12H15','M3 4Q12 10 21 4M2 9Q12 15 22 9M12 13V21M8 17 12 21 16 17'];
    for(const [i,c] of chapters.entries()){
      const b=entry(c.title,()=>showBook(i),'tile');
      deck.append(b);b.dataset.group=groups[i];b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i]+'"/></svg><span>'+c.title+'<small>'+c.subtitle+'</small></span>';
      if(trip?.id===i)b.classList.add('on');
    }
    if(list.dataset.section)filter.children[list.dataset.section]?.click();
  }
}
function marker(c=0xffc955){
  const g=batch();
  g.lathe(0,0,0,[[-.31,0],[0,.18],[.13,.13],[.33,0]],6,c);
  g.ring(0,.01,0,.33,.016,0xffecaa,0,16);
  const m=g.mesh(scene);m.visible=false;return m;
}
function beacon(m,p,h=1.55){
  m.visible=true;m.position.set(p.x,(p.y??bed(p.x,p.z))+h+.12*sin(s.time*3),p.z);
  m.rotation.y=-yaw;
}
