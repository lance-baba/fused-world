// One optional thread at a time. Save milestones, never transient gestures.
let tour=0,tourFruit,tourStart,tourAction;
const tourKey='windvale-first';
function tourSet(i){
  tour=i;
  tourStart={x:s.x,z:s.z,yaw,pitch,soup:purse.soup};
  tourFruit=null;
  try{localStorage.setItem(tourKey,String(i))}catch{}
  el('tourGo').hidden=true;tourAction=null;
  endCoach();
}
function beginTour(){place(spawn);tourSet(1)}
function initTrailhead(args){
  el('tourGo').onclick=()=>tourAction?.();
  if([...args.keys()].some(k=>!['first','v','backend','inspect'].includes(k))||args.has('inspect')&&!args.has('first'))return;
  try{
    const step=localStorage.getItem(tourKey);
    if(step===null&&!localStorage.getItem(storeKey)&&!localStorage.getItem(journeyKey))beginTour();
    else if(/^[1-9]$/.test(step))tourSet(+step);
  }catch{}
}
function dismissTrailhead(){if(tour)tourSet(0)}
function teachStep(text,key,fn){
  const elKey=key&&el(key);
  if(elKey!==litKey){litKey?.classList.remove('showMe');elKey?.classList.add('showMe');litKey=elKey}
  const box=el('coach');
  box.hidden=false;tourAction=fn;el('tourGo').hidden=!fn;
  if(el('sayHint').textContent!==text){label('sayHint',text);speakHint(text,false)}
  return true;
}
function trailheadHud(){
  if(!tour)return false;
  if(trip){
    el('tourGo').hidden=true;
    if(trip.id===fishing){
      if(tour===6)return teachStep('鱼到手了！收竿去煮汤','jump',()=>{stopTrip();hud()});
      if(tour===5)coachMode=fishing;
    }else if(!trip.practice&&coachMode===null)return teachStep('先玩，回来再继续',null,()=>{stopTrip();hud()});
    return false;
  }
  if(tour===1){
    if(distanceTo(tourStart)<1.5)return teachStep('推左下圆盘，走几步','pad');
    tourSet(2);
  }
  if(tour===2){
    if(abs(yaw-tourStart.yaw)+abs(pitch-tourStart.pitch)<.12)return teachStep('拖动空白处，看看四周');
    tourSet(3);
  }
  if(tour===3){
    if(!tourFruit||purse.regrow[tourFruit.id])tourFruit=patches.filter(a=>a.kind==='berry'&&!purse.regrow[a.id]).sort((a,b)=>distanceTo(a)-distanceTo(b))[0];
    const k=['action','extra'].find(k=>!el(k).hidden&&el(k).textContent.includes('采集'));
    if(tourFruit)pointTo(tourFruit,'红果');
    return k?teachStep('点采集，收进背包',k):teachStep('跟着小杏，靠近红果','pad');
  }
  if(tour===4)return teachStep('看看刚捡到的东西','bag');
  if(tour===5)return teachStep('去湖边，先练一竿',null,()=>travel(()=>angleFish(0,false,null,true)));
  if(tour===6){
    if(!catches.some(([k])=>purse[k])){tourSet(5);return trailheadHud()}
    return teachStep('到食摊，炖湖鱼浓汤',null,()=>{
      arrive(kitchen.x,kitchen.z+2);showBook(hearthBook);
      const b=[...el('entries').querySelectorAll('button')].find(a=>a.textContent.startsWith('炖湖鱼'));
      if(b){b.classList.add('showMe');b.scrollIntoView({block:'center'});b.addEventListener('click',()=>{
        if(purse.soup>tourStart.soup){tourSet(7);backToWorld();hud()}
      })}
    });
  }
  if(tour===7){
    if(distanceTo(spawn)>9)return teachStep('汤做好了，去启程坡试飞',null,()=>{place(spawn);hud()});
    if(!s.glide)return teachStep(s.air?'再点一下，展开翅膀':'向前走，点一下跳跃','jump');
    tourSet(8);
  }
  if(tour===8)return teachStep('飞起来了！打开地图','quest');
  return teachStep('打开指南，自己选玩法',null,()=>{tourSet(0);openClass()});
}
