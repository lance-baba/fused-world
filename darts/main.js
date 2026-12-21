import {defaultConfig,valid,presets,hit,totals,rank,decision,wrap,spin,distance,R,oche,scoreLabel,closeProgress,closeDuration,viewSize,seedMotion,orbit,sway} from './rules.js';
import {createStage,fallback} from './stage.js';
import {actors,armPose,windup} from './motion.js';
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
const cast=actors(game,cue);
let pending=null,music=true;
let config=structuredClone(defaultConfig),shots=[],records=[],sound=true,mode='boot',phase=0,projectile,stage,gesture,hitTime,delay=0,last=0,dirty=true,frameAt=0;
let calibration=null,randomTime=0,seed=seedMotion(),autoTarget;
const randomPlay=()=>config.style==='random';
const trail=Array.from({length:8},(_,i)=>{
 const dot=add('i',$('trail'));dot.style.width=dot.style.height=(2.5-i*.23)+'%';dot.style.opacity=.89-i*.105;return dot
});
function project(){
 const w=game.clientWidth,h=game.clientHeight;
 const metres=distance(config);
 const {diameter,limited,surround}=viewSize(w,h,calibration,metres);
 game.dataset.style=config.style;board.dataset.frame=String(surround);
 game.style.setProperty('--projection',diameter+'px');
 game.style.setProperty('--flight',Math.min(w*1.25,h*1.12)+'px');
 $('calibrate').hidden=randomPlay();
 $('calibrate').querySelector('span').textContent=metres.toFixed(2)+' m · '+(calibration?(limited?'已适配屏幕':'已校准'):'视距校准');
 stage.resize(metres/R);dirty=true
}
function setup(){
 stage.setup(config.options,config.style);project()
}
try{
 const d=JSON.parse(localStorage.getItem(key));
 if(d?.config)d.config={...defaultConfig,...d.config};
 if(valid(d?.config)){
  const c=d.calibration;
  if(c&&c.px>=40&&c.px<=300&&c.cm>=15&&c.cm<=120)calibration=c;
  config=d.config;
  sound=d.sound!==false;music=d.music??sound;
  if(Array.isArray(d.records))records=d.records.slice(0,50);
  if(Array.isArray(d.shots)&&d.shots.length<=config.count*config.rounds){
    const checked=d.shots.map(s=>hit(s.x,s.y,s.phase,config.options.length,config.style));
    if(checked.every(s=>s&&Number.isFinite(s.score)))shots=checked
  }
 }
}catch{}
function save(){
 try{localStorage.setItem(key,JSON.stringify({config,shots,records,sound,music,calibration}))}
 catch{notify('当前浏览器仅能保存本次游戏')}
}
const change=m=>{
 mode=game.dataset.phase=m;dirty=true;
 if(m!=='landed')endClose();
 if(m==='ready'||m==='result'){
   cast.rest();
   if(m==='ready')cast.reset()
 }
 if(m==='ready'&&randomPlay()){randomTime=0;seed=seedMotion();sweep()}
};
const idx=()=>shots.length%config.count;
const done=()=>shots.length===config.count*config.rounds;
function playerIndex(){
 return mode==='result'&&shots.length?(shots.length-1)%config.count:idx()
}
function soundIcon(){
 soundEnabled(sound,music);
 $('music').setAttribute('aria-pressed',String(music));
 $('music').setAttribute('aria-label',(music?'关闭':'开启')+'背景音乐 · 金色余韵');
 $('sound').setAttribute('aria-pressed',String(sound));
 $('sound').innerHTML=svg(sound?'vol':'mute');
 $('sound').setAttribute('aria-label',sound?'关闭音效':'开启音效');
}
soundIcon();
$('music').onclick=()=>{music=!music;soundIcon();unlock();save()};
$('sound').onclick=()=>{sound=!sound;soundIcon();unlock();cue('click');save()};
function update(){
 let summary='';
 const locked=['windup','fly','landed','aim'].includes(mode);
 for(const k of ['match','random']){
   $(k).setAttribute('aria-pressed',String(config.style===k));$(k).disabled=locked||config.style===k;
 }
 board.setAttribute('aria-label',randomPlay()?'随机旋转准星，点击投镖':'按住盘面瞄准，松开投镖');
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
 button.disabled=mode==='boot'||mode==='windup'||mode==='fly'||mode==='landed';
 const [icon,text,tip]=mode==='result'?[finished?'again':'dart',finished?'再来一局':'下一镖',finished?(n===1?'这一镖，就这么定了':'总分最高者的最佳一镖决定结果'):'下一位 · '+config.names[idx()]]:
 mode==='aim'?['aim','松开投镖','拖动调整准星　·　松开出手']:
 mode==='windup'||mode==='fly'||mode==='landed'?['dart','投掷中','']:
 mode==='boot'?['dart','准备中','']:randomPlay()?['dart','一键投镖','准星自动旋转，点击出手']:['aim','按住瞄准','拖动微调，松开投镖'];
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
 cast.react(shots.at(-1));
 if(done())cue('win')
}
function showClose(s,player){
 $('ring').textContent=scoreLabel(s,config.style);
 $('points').textContent='+'+s.score;
 $('picked').textContent=player+' · '+config.options[s.slot];
 game.dataset.close='true'
}
function endClose(){
 delete game.dataset.close;
 if(projectile)projectile.focus=0;
 dirty=true
}
const inspect=$('inspect');
function review(){
 if(mode!=='result'||!projectile)return;
 const final=done()&&shots.length>1;
 const s=final?decision(config,shots).best:shots.at(-1);
 showClose(s,config.names[shots.indexOf(s)%config.count]);
 projectile.focus=1;dirty=true
}
inspect.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 inspect.setPointerCapture(e.pointerId);review()
};
function endReview(){if(mode==='result')endClose()}
inspect.onpointerup=inspect.onpointercancel=inspect.onlostpointercapture=inspect.onblur=endReview;
inspect.onkeydown=e=>{if(['Space','Enter'].includes(e.code)){e.preventDefault();if(!e.repeat)review()}};
inspect.onkeyup=endReview;
window.addEventListener('blur',endReview);
function impact(){
 const [x,y]=projectile.to;
 const s=hit(x,y,phase,config.options.length,config.style);
 projectile.t=1;projectile.age=0;
 change('landed');delay=.72;
 if(s){
   showClose(s,config.names[idx()]);
   delay=closeDuration;
   records.unshift({date:Date.now(),style:config.style,title:config.title,name:config.names[idx()],option:config.options[s.slot],round:1+Math.floor(shots.length/config.count),score:s.score});
   records.length=Math.min(50,records.length);
   shots.push(s);hitTime=true;save();cue('hit',s);
 }else{hitTime=false;cue('miss');cast.react(null);notify('脱靶了，再投一次')}
 navigator.vibrate?.(22);
}
function locate(){
 const box=board.getBoundingClientRect(),r=box.width/2;
 return {x:box.left+r,y:box.top+r,r}
}
function point(el,[x,y]){
 el.style.left=(1+x)*50+'%';el.style.top=(1-y)*50+'%';
}
function sweep(){
 autoTarget=orbit(randomTime,seed);
 point($('reticle'),autoTarget);
 trail.forEach((el,i)=>point(el,orbit(randomTime-.0017*(i+1),seed)))
}
function tremble(){
 const [dx,dy]=sway(gesture.time,gesture.seed);
 gesture.to=[gesture.base[0]+dx,gesture.base[1]+dy];
 point($('reticle'),gesture.to);
 cast.move(armPose(gesture.time,0,-1,gesture.to));
 cast.watch(gesture.time)
}
function aimAt(x,y){
 const k=Math.max(1,Math.hypot(x,y)/1.04);
 gesture.base=[x/k,y/k];tremble();
}
let pressedResult=false;
function start(e){
 if(e?.currentTarget===button)pressedResult=mode==='result';
 if(mode!=='ready'||sheet.open||e&&(!e.isPrimary||e.button!==0))return;
 unlock();
 if(randomPlay()){
   // Freeze the last *displayed* point; no pointer coordinates or key nudges here.
   prepare(autoTarget,0);return
 }
 cue('lift');
 const direct=e?.currentTarget===board;
 if(e){e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId)}
 gesture={id:e?.pointerId??-1,box:locate(),direct,sx:e?.clientX,sy:e?.clientY,time:0,manual:direct,seed:seedMotion()};
 change('aim');
 if(direct)move(e);else aimAt(0,.19);
 update()
}
function move(e){
 if(mode!=='aim'||gesture.id!==e.pointerId)return;
 const {box,direct,sx,sy}=gesture;
 if(direct){aimAt((e.clientX-box.x)/box.r,(box.y-e.clientY)/box.r);return}
 const dx=e.clientX-sx,dy=sy-e.clientY;
 if(!gesture.manual&&Math.hypot(dx,dy)<5)return;
 if(!gesture.manual){gesture.manual=true;gesture.origin=gesture.base}
 const span=Math.max(48,Math.min(160,box.r*.92));
 // Keep the bottom double reachable even from a low thumb position.
 const vertical=dy<0?Math.min(span,Math.max(12,(innerHeight-sy)*.84)):span;
 aimAt(gesture.origin[0]+dx/span,gesture.origin[1]+dy/vertical)
}
function cancel(){
 if(mode==='aim'){gesture=null;change('ready');update()}
}
function release(e){
 if(mode!=='aim'||gesture.id!==(e?.pointerId??-1))return;
 if(e)move(e);
 prepare(gesture.to,gesture.time)
}
function prepare(to,held){
 if(randomPlay())cue('lift');
 pending={...windup(held),held,to};
 gesture=null;change('windup');update()
}
function launch(){
 const {to,held}=pending,time=randomPlay()?.52:held;
 pending=null;
 // Anchor the 3D tip at the exact rotated fingertip pose on the release frame.
 const tip=$('anchor').getBoundingClientRect(),box=locate();
 const eye=distance(config)/R,z=eye-2.25,k=(1-z/eye)/box.r;
 const from=[(tip.x-box.x)*k,(box.y-tip.y)*k,z];
 // A held throw reaches 8.7 m/s, a quick flick stays near 6.1 m/s.
 projectile={from,to,t:0,gripSpan:.89*$('hand').offsetWidth/box.r,duration:z*R/(6.1+Math.min(time,1)*2.6),age:0};
 change('fly');cue('throw');update()
}
for(const el of [board,button]){
 el.onpointerdown=start;el.onpointermove=move;el.onpointerup=release;
 el.onlostpointercapture=el.onpointercancel=e=>{if(e.pointerId===gesture?.id)cancel()};
 el.oncontextmenu=e=>e.preventDefault();
}
button.onclick=e=>{if(mode==='result'&&(pressedResult||!e.detail))next();else if(!e.detail&&mode==='ready'){start();release()}};
window.addEventListener('keydown',e=>{
 if(sheet.open)return;
 if(e.key==='Escape')cancel();
 if(e.code==='Space'&&(document.activeElement===document.body||document.activeElement===button||mode==='aim'||document.activeElement?.closest('.modes'))){
  e.preventDefault();if(e.repeat)return;
  if(mode==='result')next();else start()
 }
 if(mode==='aim'&&gesture.id===-1&&e.key.startsWith('Arrow')){
  e.preventDefault();gesture.manual=true;
  const [x,y]=gesture.base;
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
 const speed=spin(config);
 if(!game.dataset.close)cast.tick(dt);
 if(mode==='ready'||mode==='aim'){
   phase=wrap(phase+dt*speed);
   if(mode==='ready'&&randomPlay()){randomTime+=dt;sweep()}
   if(gesture){gesture.time+=dt;tremble();
     const choice=hit(...gesture.to,phase,config.options.length,config.style);
     const hint=choice?config.options[choice.slot]+'　·　'+choice.score+' 分':'已离开得分区';
     if($('tip').textContent!==hint)$('tip').textContent=hint;
   }
 }else if(mode==='windup'){
   const p=pending;
   const step=Math.min(dt,p.duration-p.elapsed);
   phase=wrap(phase+step*speed);p.elapsed+=step;
   cast.move(armPose(p.held+p.elapsed,p.elapsed-p.remaining,-1,p.to));
   cast.watch(p.held+p.elapsed);
   if(p.elapsed>=p.duration)launch()
 }else if(mode==='fly'){
   const step=Math.min(dt,(1-projectile.t)*projectile.duration);
   phase=wrap(phase+step*speed);projectile.t+=step/projectile.duration;
   if(projectile.t>0)cast.move(armPose(1,.19,projectile.t*projectile.duration,projectile.to));
   if(projectile.t>=.999999)impact();
 }else if(mode==='landed'){
   delay-=dt;projectile.age+=dt;
   if(hitTime){
     projectile.focus=closeProgress(projectile.age);
     // No new rendering while the close-up holds still.
     if(!dirty&&projectile.age>.65&&projectile.focus===1)return
   }
   if(delay<=0){
     if(hitTime)finish();else{projectile=null;change('ready');update()}
   }
 }else if(!dirty)return;
 // A fixed board needs no GPU submission while only the HTML sight moves.
 if(!dirty&&['ready','aim','windup'].includes(mode)&&(!speed||mode==='ready'&&now-frameAt<31))return;
 dirty=false;frameAt=now;stage.render(phase,projectile);
}
function panel(title){
 if(!stage||['windup','fly','landed'].includes(mode))return false;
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
   config=draft;setup();fresh()
 }
 sheet.close()
}
for(const style of ['match','random']){
 $(style).onclick=()=>{
   if(!stage||!['ready','result'].includes(mode)||style===config.style)return;
   unlock();apply({...config,style});
   button.focus({preventScroll:true})
 }
}
$('calibrate').onclick=()=>{
 if(!panel('竞技视距校准'))return;
 const data=calibration?{...calibration}:{px:Math.round(Math.min(content.clientWidth*.48,160)),cm:innerWidth<700?35:60};
 const metres=distance(config);
 add('p',content,'比赛镖盘直径 45.1 厘米，当前投掷线距盘面 '+metres.toFixed(2)+' 米。用直尺和你平常的观看距离，让屏幕上的盘看起来一样大。');
 field('① 调节滑块，让下方横线实际长 3 厘米');
 const meter=add('i',add('div',content,'','measure'));
 function slider(k,min,max,name){
   const e=add('input',content);e.type='range';e.min=min;e.max=max;e.value=data[k];e.setAttribute('aria-label',name);
   e.oninput=()=>{data[k]=+e.value;show()};data[k]=+e.value
 }
 slider('px',40,Math.min(300,content.clientWidth-50),'校准线长度');
 const width=game.clientWidth,height=game.clientHeight;
 const dist=add('div',content,'','field');
 slider('cm',15,120,'眼睛到屏幕的距离');
 const details=add('p',content);
 function show(){
   meter.style.width=data.px+'px';
   dist.textContent='② 眼睛到屏幕的距离　'+data.cm+' 厘米';
   const view=viewSize(width,height,data,metres);
   details.textContent='目标直径 '+(data.cm*2*R/metres).toFixed(1)+' 厘米。'+(view.limited?'当前屏幕放不下，已缩至可用大小。':'外圈选项牌不计入直径。')+'更换设备或浏览器缩放后请重新校准。'
 }
 function commit(value){calibration=value;sheet.close();project();save()}
 show();action(foot,'恢复默认',()=>commit(null),'secondary');action(foot,'应用校准',()=>commit(data),'gold')
};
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
 if(d.style==='match'){
   field('竞技镖盘 · 正式比赛固定 20 分区朝上');
   choices(['固定','慢速','标准','快速'],d.matchSpeed+1,i=>{d.matchSpeed=i-1;range.hidden=i!==0});
   const range=add('div',content);
   add('div',range,'固定靶投掷距离','field');
   range.append(choices(['标准 2.37 米','远距 3 米'],d.range===oche?0:1,i=>d.range=i===0?oche:3));
   range.hidden=d.matchSpeed!==-1;
 }else{field('镖盘转速');choices(['慢速','标准','快速'],d.speed,i=>d.speed=i)}
 action(foot,'重新开局',()=>{if(!shots.length||done()||confirm('确定重开当前比赛？')){fresh();sheet.close()}},'secondary');
 action(foot,'保存设置',()=>{d.names=d.names.map((v,i)=>v.trim()||'玩家 '+(i+1));apply(d)},'gold')
};
$('records').onclick=()=>{
 if(!panel('投镖记录'))return;
 if(!records.length)add('p',content,'还没有记录。投出第一镖，看看今天的答案。');
 for(const r of records){
  const row=add('div',content,'','record');
  add('small',row,new Date(r.date).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+'　'+(r.style==='match'?'竞技 · ':r.style==='random'?'随机 · ':'')+r.title);
  add('span',row,r.name+' · '+r.option);add('b',row,r.score+' 分');
 }
 if(records.length)action(foot,'清空记录',()=>{if(confirm('清空这台设备上的投镖记录？')){records=[];save();sheet.close()}},'secondary');
 action(foot,'回到酒馆',()=>sheet.close(),'gold')
};
$('guide').onclick=()=>{
 if(!panel('玩法说明'))return;
 for(const [h,p] of [
 ['随机 · 抓时机','准星以原先的 10 倍转速自动绕圈，时快时慢、忽远忽近。点击盘面任意位置或「一键投镖」，也可以按空格。出手只取当时的准星位置，不能手动瞄准。'],
 ['竞技 · 稳住手','默认固定靶距离 3 米。在人数设置里可改回标准 2.37 米，或选择旋转靶。按住盘面或底部按钮，拖动微调，松开出手。呼吸和手抖会影响准星，持镖过久更难稳住。落点按实际准星计算。'],
 ['视距与选项','竞技模式点盘下方可按屏幕和观看距离校准。外面一圈是选项牌，不计分。屏幕不足时隐藏选项牌，瞄准时仍会显示选项和分数。点「编辑选项」换题目。'],
 ['看准提前量','选择旋转靶时，飞行中镖盘仍在转。竞技模式持镖一秒可达到最高镖速。镖尖触盘时，沿落点从靶心向外看，所在的大扇区就是答案。脱靶可以重来。命中后自动拉近看分数，按住结果牌可再看一次特写。'],
 ['和朋友一起玩','点计分牌上方的人数，设置 1 至 3 人、轮数和转速。共用设备，每人每轮一镖。总分高者获胜，以赢家分数最高的一镖决定答案。单人多轮选最高分的一镖。同分看离靶心最近的一镖，完全相同取先投者的答案。'],
 ['飞镖计分','每个选项的面积相同。分数按最外圈的 20 个数字区计算。外侧红绿环双倍，内侧红绿环三倍，绿心 25，红心 50。'],
 ['酒馆之声','原创曲《金色余韵》。右上角音符控制音乐，扬声器控制投镖、掌声和酒馆环境音。首次操作后开始播放。'],
 ['键盘与存档','竞技模式按住空格瞄准，方向键微调，松开空格投镖。Esc 取消瞄准。设置、当局与最近 50 镖保存在本机浏览器。']
 ]){add('b',content,h);add('p',content,p)}
 add('small',content,'金镖酒馆　1.0.0　·　Three.js　/　'+stage.backend);
 action(foot,'知道了',()=>sheet.close(),'gold')
};
async function boot(){
 stage=fallback($('stage'));
 game.dataset.renderer=stage.backend;setup();
 if(shots.length){
   const s=shots.at(-1);phase=s.phase;projectile={from:[0,-.3,8],to:[s.x,s.y],t:1,duration:.28,age:1};
   change('result')
 }else change('ready');
 update();
 new ResizeObserver(()=>{cancel();project()}).observe(game);
 stage.render(phase,projectile);
 requestAnimationFrame(animate);
 const gpu=await createStage($('stage'));
 gpu.setup(config.options,config.style);gpu.resize(distance(config)/R);gpu.render(phase,projectile);
 stage=gpu;game.dataset.renderer=gpu.backend;dirty=true;
}
boot().catch(e=>{console.error(e);if(!stage)$('tip').textContent='未能启动，请刷新后再试'});
