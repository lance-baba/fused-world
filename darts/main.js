import {defaultConfig,valid,presets,hit,totals,rank,decision,wrap,omega,eye,radii} from './rules.js';
import {createStage,fallback} from './stage.js';
import {soundEnabled,unlock,cue} from './audio.js';
const $=id=>document.getElementById(id);
const game=$('game'),board=$('board'),button=$('throw'),sheet=$('sheet'),content=$('content'),foot=$('foot');
const svg=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
function add(tag,parent,text='',cls=''){
  const e=document.createElement(tag);e.className=cls;e.textContent=text;parent.append(e);return e;
}
function action(parent,title,fn,cls=''){
  const b=add('button',parent,title,cls);b.type='button';b.onclick=fn;return b
}
let toastTimer;
function notify(s){
 const box=$('toast');(sheet.open?sheet:document.body).append(box);box.hidden=false;box.textContent=s;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.hidden=true,2400);
}
const key='golden-darts-1';
let config=structuredClone(defaultConfig),shots=[],records=[],sound=true,mode='boot',phase=0,projectile,stage,gesture,hitTime,delay=0,last=0,dirty=true,frameAt=0;
try{
 const d=JSON.parse(localStorage.getItem(key));
 if(valid(d?.config)){
  config=d.config;
  sound=d.sound!==false;
  if(Array.isArray(d.records))records=d.records.slice(0,50);
  if(Array.isArray(d.shots)&&d.shots.length<=config.count*config.rounds){
    const checked=d.shots.map(s=>hit(s.x,s.y,s.phase,config.options.length));
    if(checked.every(s=>s&&Number.isFinite(s.score)))shots=checked
  }
 }
}catch{}
function save(){
 try{localStorage.setItem(key,JSON.stringify({config,shots,records,sound}))}
 catch{notify('当前浏览器仅能保存本次游戏')}
}
const change=m=>{mode=game.dataset.phase=m;dirty=true};
const idx=()=>shots.length%config.count;
const done=()=>shots.length===config.count*config.rounds;
function playerIndex(){
 return mode==='result'&&shots.length?(shots.length-1)%config.count:idx()
}
function soundIcon(){
 soundEnabled(sound);$('sound').innerHTML=svg(sound?'vol':'mute');
 $('sound').setAttribute('aria-label',sound?'关闭声音':'开启声音');
}
soundIcon();
$('sound').onclick=()=>{sound=!sound;soundIcon();unlock();cue('click');save()};
function update(){
 let summary='';
 const i=playerIndex(),n=config.count,finished=mode==='result'&&done();
 const scores=totals(config,shots),leader=[...scores].sort(rank)[0];
 $('question').textContent=config.title;
 $('question').parentElement.classList.toggle('long',Array.from(config.title).length>11);
 $('count').textContent=['单人局','双人局','三人局'][n-1]+' · '+config.rounds+' 轮';
 const roster=$('roster');roster.replaceChildren();
 for(const p of scores){
   const active=finished?!rank(leader,p):p.i===i;
   const row=add('div',roster,'','row'+(active?' active':''));
   row.style.setProperty('--p',['#ffcc70','#f87b66','#62cfb8'][p.i]);
   row.innerHTML=svg(finished&&active?'trophy':'dart');
   add('span',row,p.name);add('b',row,p.points)
 }
 $('turn').textContent=finished?'本局结束':('第 '+(1+Math.floor(Math.max(0,shots.length-(mode==='result'?1:0))/n))+' 轮　·　'+config.names[i]);
 if(mode==='result'){
   const s=shots.at(-1);
   $('outcome').textContent=config.options[s.slot];
   $('verdict').textContent=config.names[i]+'　+'+s.score+' 分';
   if(finished&&shots.length>1){
     const {winner,best,tied}=decision(config,shots);
     $('turn').textContent=n===1?'本局最佳　·　总分 '+winner.points:
      (tied.length===1?winner.name+' 获胜':'并列获胜')+'　·　'+winner.points+' 分';
     $('outcome').textContent=config.options[best.slot];
     $('verdict').textContent='最佳一镖 · '+winner.name+'　+'+best.score+' 分';
     summary=config.names[i]+' 最后一镖「'+config.options[s.slot]+'」　+'+s.score+' 分';
     if(best!==s){
       phase=best.phase;
       projectile={from:[0,-.3,8],to:[best.x,best.y],t:1,duration:.28,age:.72};
     }
   }
 }
 $('result').hidden=mode!=='result';
 button.disabled=mode==='boot'||mode==='fly'||mode==='landed';
 const [icon,text,tip]=mode==='result'?[finished?'again':'dart',finished?'再来一局':'下一镖',finished?(n===1?'这一镖，就这么定了':'总分最高者的最佳一镖决定结果'):'下一位 · '+config.names[idx()]]:
 mode==='aim'?['aim','松开投镖','拖动调整准星　·　松开出手']:
 mode==='fly'||mode==='landed'?['dart','投掷中','']:
 mode==='boot'?['dart','准备中','']:['aim','按住瞄准','拖动瞄准，松开投镖'];
 button.innerHTML=svg(icon);add('span',button,text);$('tip').textContent=summary||tip;
}
function fresh(){
 shots=[];projectile=null;gesture=null;phase=0;delay=0;
 change('ready');update();save();
}
function next(){
 if(mode!=='result')return;
 unlock();cue('click');
 if(done())fresh();
 else{projectile=null;change('ready');update();save()}
}
function finish(){
 change('result');update();save();
 if(done())cue('win')
}
function impact(){
 const [x,y]=projectile.to;
 const s=hit(x,y,phase,config.options.length);
 projectile.t=1;projectile.age=0;
 change('landed');delay=.72;
 if(s){
   records.unshift({date:Date.now(),title:config.title,name:config.names[idx()],option:config.options[s.slot],round:1+Math.floor(shots.length/config.count),score:s.score});
   records.length=Math.min(50,records.length);
   shots.push(s);hitTime=true;save();cue('hit');
   if(done()&&shots.length>1){
     delay=1.45;$('tip').textContent='命中「'+config.options[s.slot]+'」　+'+s.score+' 分'
   }
 }else{hitTime=false;cue('miss');notify('脱靶了，再投一次')}
 navigator.vibrate?.(22);
}
function locate(){
 const box=board.getBoundingClientRect(),r=box.width/2;
 return {x:box.left+r,y:box.top+r,r}
}
function aimAt(x,y){
 const k=Math.max(1,Math.hypot(x,y)/1.04);
 gesture.to=[x/k,y/k];
 $('reticle').style.left=(1+x/k)*50+'%';$('reticle').style.top=(1-y/k)*50+'%';
}
function drift(){
 const a=gesture.time;
 aimAt(.58*Math.sin(a*2.15+.56),.53*Math.cos(a*1.7+.56))
}
function start(e){
 if(mode!=='ready'||sheet.open||e&&(!e.isPrimary||e.button!==0))return;
 unlock();cue('click');
 const direct=e?.currentTarget===board;
 if(e){e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId)}
 gesture={id:e?.pointerId??-1,box:locate(),direct,sx:e?.clientX,sy:e?.clientY,time:0,manual:direct};
 change('aim');
 if(direct)move(e);else drift();
 update()
}
function move(e){
 if(mode!=='aim'||gesture.id!==e.pointerId)return;
 const {box,direct,sx,sy}=gesture;
 if(direct){aimAt((e.clientX-box.x)/box.r,(box.y-e.clientY)/box.r);return}
 const dx=e.clientX-sx,dy=sy-e.clientY;
 if(!gesture.manual&&Math.hypot(dx,dy)<5)return;
 if(!gesture.manual){gesture.manual=true;gesture.origin=gesture.to}
 const gain=1/Math.min(140,box.r*.7);
 aimAt(gesture.origin[0]+dx*gain,gesture.origin[1]+dy*gain)
}
function cancel(){
 if(mode==='aim'){gesture=null;change('ready');update()}
}
function release(e){
 if(mode!=='aim'||gesture.id!==(e?.pointerId??-1))return;
 if(e)move(e);
 const {box,to,time}=gesture;
 const hand=$('hand').getBoundingClientRect();
 const z=eye-2.25,k=(1-z/eye)/box.r;
 const from=[(hand.x+.072*hand.width-box.x)*k,(box.y-hand.y-.10*hand.height)*k,z];
 // A held throw reaches 8.7 m/s, a quick flick stays near 6.1 m/s.
 projectile={from,to,t:0,duration:z*.2255/(6.1+Math.min(time,1)*2.6),age:0};
 gesture=null;change('fly');cue('throw');update()
}
for(const el of [board,button]){
 el.onpointerdown=start;el.onpointermove=move;el.onpointerup=release;
 el.onlostpointercapture=el.onpointercancel=e=>{if(e.pointerId===gesture?.id)cancel()};
 el.oncontextmenu=e=>e.preventDefault();
}
button.onclick=e=>{if(mode==='result')next();else if(!e.detail&&mode==='ready'){start();release()}};
window.addEventListener('keydown',e=>{
 if(sheet.open)return;
 if(e.key==='Escape')cancel();
 if(e.code==='Space'&&(document.activeElement===document.body||document.activeElement===button||mode==='aim')){
  e.preventDefault();if(e.repeat)return;
  if(mode==='result')next();else start()
 }
 if(mode==='aim'&&e.key.startsWith('Arrow')){
  e.preventDefault();gesture.manual=true;
  const [x,y]=gesture.to;
  aimAt(x+.05*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),y+.05*((e.key==='ArrowUp')-(e.key==='ArrowDown')))
 }
});
window.addEventListener('keyup',e=>{if(e.code==='Space'&&!sheet.open){e.preventDefault();release()}});
window.addEventListener('blur',cancel);
document.addEventListener('visibilitychange',()=>{cancel();last=0});
function animate(now){
 requestAnimationFrame(animate);
 if(document.hidden||sheet.open){last=0;return}
 const dt=last?Math.min(.15,(now-last)/1000):0;last=now;
 const speed=omega(config.speed);
 if(mode==='ready'||mode==='aim'){
   phase=wrap(phase+dt*speed);
   if(gesture){gesture.time+=dt;if(!gesture.manual)drift();
     const choice=hit(...gesture.to,phase,config.options.length);
     const hint=choice?'当前准星 · '+config.options[choice.slot]:'已离开得分区';
     if($('tip').textContent!==hint)$('tip').textContent=hint;
   }
 }else if(mode==='fly'){
   const step=Math.min(dt,(1-projectile.t)*projectile.duration);
   phase=wrap(phase+step*speed);projectile.t+=step/projectile.duration;
   if(projectile.t>=.999999)impact();
 }else if(mode==='landed'){
   delay-=dt;projectile.age+=dt;
   if(delay<=0){
     if(hitTime)finish();else{projectile=null;change('ready');update()}
   }
 }else if(!dirty)return;
 if(!dirty&&mode==='ready'&&now-frameAt<31)return;
 dirty=false;frameAt=now;stage.render(phase,projectile);
}
function panel(title){
 if(!stage||['fly','landed'].includes(mode))return false;
 cancel();unlock();cue('click');$('toast').hidden=true;
 $('sheetTitle').textContent=title;content.replaceChildren();foot.replaceChildren();
 if(!sheet.open)sheet.showModal();
 content.scrollTop=0;return true
}
$('close').onclick=()=>sheet.close();
sheet.onclick=e=>{if(e.target===sheet){const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close()}};
sheet.onclose=()=>{$('toast').hidden=true;last=0};
function choices(labels,i,on){
 const div=add('div',content,'','choices');
 labels.forEach((s,j)=>action(div,s,()=>{
   for(const b of div.children)b.classList.toggle('chosen',b===div.children[j]);on(j)
 },i===j?'chosen':''));
 return div
}
function field(s){add('div',content,s,'field')}
function input(p,value,max,title){
 const e=add('input',p);e.maxLength=max;e.value=value;e.placeholder=title;e.setAttribute('aria-label',title);return e
}
function apply(draft){
 if(!valid(draft)){notify('请填好题目和每个选项');return}
 if(new Set(draft.options).size!==draft.options.length){notify('选项有重复，请换一个');return}
 if(new Set(draft.names.slice(0,draft.count)).size!==draft.count){notify('请为每位玩家取不同的名字');return}
 if(JSON.stringify(draft)!==JSON.stringify(config)){
   if(shots.length&&!done()&&!confirm('应用后将重新开局，已投记录会保留。继续吗？'))return;
   config=draft;stage.setup(config.options);fresh()
 }
 sheet.close()
}
$('editor').onclick=()=>{
 if(!panel('编辑选项'))return;
 const d=structuredClone(config);
 const presetsRow=choices(presets.map(p=>p[0]),presets.findIndex(p=>p[1]===d.title&&p.slice(2).join()===d.options.join()),i=>{
   title.value=presets[i][1];d.options=presets[i].slice(2);render()
 });
 field('今天想决定什么？');
 const title=input(content,d.title,24,'输入题目');
 field('镖盘选项 · 2 至 12 项，每项最多 10 字');
 const items=add('div',content,'','');items.id='items';
 function custom(){for(const b of presetsRow.children)b.classList.remove('chosen')}
 title.oninput=custom;
 function render(){
   items.replaceChildren();
   d.options.forEach((s,i)=>{
    const row=add('label',items),v=input(row,s,10,'选项 '+(i+1));
    v.oninput=()=>{custom();d.options[i]=v.value};
    if(d.options.length>2){
      const remove=action(row,'',()=>{custom();d.options.splice(i,1);render()});
      remove.innerHTML=svg('x');remove.setAttribute('aria-label','删除选项 '+(i+1))
    }
   });
   append.disabled=d.options.length>=12;
 }
 const append=action(content,'',()=>{custom();d.options.push('');render();items.lastElementChild.firstChild.focus()},'add');
 append.innerHTML=svg('plus')+'添加选项';render();
 action(foot,'清空选项',()=>{custom();d.options=['',''];render();items.firstElementChild.firstChild.focus()},'secondary');
 action(foot,'应用到镖盘',()=>{d.title=title.value.trim();d.options=d.options.map(v=>v.trim());apply(d)},'gold')
};
$('players').onclick=()=>{
 if(!panel('比赛设置'))return;
 const d=structuredClone(config);
 field('同屏玩家');choices(['1 人','2 人','3 人'],d.count-1,i=>{d.count=i+1;render()});
 field('玩家名称');const names=add('div',content,'','names');
 function render(){
   names.replaceChildren();d.names.slice(0,d.count).forEach((v,i)=>{
     const row=add('label',names);add('span',row,'P'+(i+1));
     const box=input(row,v,8,'玩家 '+(i+1));box.oninput=()=>d.names[i]=box.value
   })
 }
 render();field('比赛轮数 · 每人每轮一镖');choices(['1 轮','3 轮','5 轮'],[1,3,5].indexOf(d.rounds),i=>d.rounds=[1,3,5][i]);
 field('镖盘转速');choices(['慢速','标准','快速'],d.speed,i=>d.speed=i);
 action(foot,'重新开局',()=>{if(!shots.length||done()||confirm('确定重开当前比赛？')){fresh();sheet.close()}},'secondary');
 action(foot,'保存设置',()=>{d.names=d.names.map((v,i)=>v.trim()||'玩家 '+(i+1));apply(d)},'gold')
};
$('records').onclick=()=>{
 if(!panel('投镖记录'))return;
 if(!records.length)add('p',content,'还没有记录。投出第一镖，看看今天的答案。');
 for(const r of records){
  const row=add('div',content,'','record');
  add('small',row,new Date(r.date).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+'　'+r.title);
  add('span',row,r.name+' · '+r.option);add('b',row,r.score+' 分');
 }
 if(records.length)action(foot,'清空记录',()=>{if(confirm('清空这台设备上的投镖记录？')){records=[];save();sheet.close()}},'secondary');
 action(foot,'回到酒馆',()=>sheet.close(),'gold')
};
$('guide').onclick=()=>{
 if(!panel('玩法说明'))return;
 for(const [h,p] of [
 ['一镖决定','点「编辑选项」换题目、选模板或写自己的答案。按住盘面直接瞄准，也能按住下方按钮跟随移动的准星。拖动可微调，松开投镖。'],
 ['看准提前量','镖盘在飞行时还会转动。按住稍久，镖飞得更快。镖尖触盘时，沿落点从靶心向外看，所在的大扇区就是答案。脱靶可以重来。'],
 ['和朋友一起玩','点计分牌上方的人数，设置 1 至 3 人、轮数和转速。共用设备，每人每轮一镖。总分高者获胜，以赢家分数最高的一镖决定答案。单人多轮选最高分的一镖。同分看离靶心最近的一镖，完全相同取先投者的答案。'],
 ['飞镖计分','每个选项的面积相同。分数按最外圈的 20 个数字区计算。外侧红绿环双倍，内侧红绿环三倍，绿心 25，红心 50。'],
 ['键盘与存档','空格按住瞄准，方向键微调，松开空格投镖。Esc 取消瞄准。设置、当局与最近 50 镖保存在本机浏览器。']
 ]){add('b',content,h);add('p',content,p)}
 add('small',content,'金镖酒馆　0.1.0　·　Three.js　/　'+stage.backend);
 action(foot,'知道了',()=>sheet.close(),'gold')
};
async function boot(){
 stage=fallback($('stage'));
 game.dataset.renderer=stage.backend;stage.setup(config.options);
 if(shots.length){
   const s=shots.at(-1);phase=s.phase;projectile={from:[0,-.3,8],to:[s.x,s.y],t:1,duration:.28,age:1};
   change('result')
 }else change('ready');
 update();
 new ResizeObserver(()=>{cancel();stage.resize();dirty=true}).observe(board);
 stage.render(phase,projectile);
 requestAnimationFrame(animate);
 const gpu=await createStage($('stage'));
 gpu.setup(config.options);gpu.resize();gpu.render(phase,projectile);
 stage=gpu;game.dataset.renderer=gpu.backend;dirty=true;
}
boot().catch(e=>{console.error(e);if(!stage)$('tip').textContent='未能启动，请刷新后再试'});
