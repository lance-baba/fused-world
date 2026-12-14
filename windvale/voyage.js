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
  lightLedger();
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
function pageOf(id=-1,text=''){
  bookPage=id;
  const page=chapters[id];
  label('bookTitle',page?.title||(id===-2?'旅人的背包':'旅记 · 地点与挑战'));
  const tabs=el('folio');tabs.replaceChildren();
  packButton(tabs,'背包',()=>showBook(-2),id===-2);
  packButton(tabs,'旅记',()=>showBook(),id===-1);
  if(trip)packButton(tabs,'当前活动',()=>showBook(trip.id),id===trip.id);
  if(purse.bond>=3&&!trip)packButton(tabs,'小杏',()=>showBook(friendship),id===friendship);
  packButton(tabs,'印记 '+lightCount,recordPage,id===-3);
  label('balance','◇ '+purse.coins+' 枚风币'+(locked||volatile?' · 仅本次有效':''));
  el('entries').replaceChildren();
  el('bookPage').classList.toggle('satchel',id===-2);
  label('bookNote',text);
  if(id===-4)return villagePage();
  if(id===-3){label('bookTitle','山海风物 · '+lightCount+' / 10');return stampsPage()}
  if(id===-2)return inventory();
  if(page){
    entry('‹  全部玩法',()=>showBook(),'indexLink');
    if(!trip)guideEntry(id);
    page.render();
    if(trip?.id===id)entry('结束本次活动',abandon);
  }else{
    if(trip)entry('结束 · '+chapters[trip.id].title,abandon,'on');
    entry('村讯 · '+townDay()+' 日　'+periods[watchIndex()]+(locals.some(jobReady)?'　有回礼':''),()=>showBook(-4),'townLink');
    for(const [i,c] of chapters.entries()){
      const b=entry(c.title,()=>showBook(i),'tile');
      const hint=document.createElement('small');hint.textContent=c.subtitle;b.append(hint);
    }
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
