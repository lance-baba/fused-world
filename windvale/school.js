// Stable star positions. Each row is icon, title, destination, and guided
// choices. Only the real game behind the exit can spend materials.
field('studyStars',0,2147483647);
field('studyMore',0,2147483647);
function starKey(i){return i<31?'studyStars':'studyMore'}
function didStudy(i){return purse[starKey(i)]&1<<(i%31)}
const lessonsBook=[
 ['🐟','钓第一条鱼',fishing],
 ['👣','走路和跳跃','walk',
  '🕹️|左手推小圆盘，向前走|⬆️ 推上去|✋ 松手',
  '🏃|想跑快点，边走边按住疾跑|🏃 疾跑|🎒 旅册',
  '🪨|碰到矮石头，向前推着走|⬆️ 爬上去|⬇️ 往回走'],
 ['🪁','展开翅膀','fly',
  '🦘|先跳起来|🦘 跳跃|🏃 疾跑',
  '🪽|脚离地，再点同一个键|🪽 滑翔|🗺️ 地图',
  '🍃|飞累了，落回地面歇一歇|🌱 落地|⛰️ 爬山'],
 ['🍓','采果子',stallsBook,
  '🌳|跟着箭头，走到发光的果子旁|👣 走近|🏠 回家',
  '🍓|看见采集，就点它|🖐️ 采集|🦘 跳跃',
  '🎒|果子收好了。去旅册看背包|🎒 旅册|🗺️ 地图'],
 ['🦊','和小杏做朋友',friendship,
  '🐾|小杏胆子小，慢慢走近|👣 轻轻走|🏃 疾跑',
  '🦊|它停下来啦，先摸摸它|🤚 轻抚|🏃 追它',
  '❤️|再喂两次，一次一颗红果|🍓 红果|🪵 木头'],
 ['💎','石头藏宝图',hunting,
  '🌾|阳光照麦穗，找黄色的太阳|☀️ 日|🌊 海',
  '🐚|贝壳里的声音，找蓝色的大海|🌊 海|🍃 叶',
  '🌱|树长新芽，找绿叶。真玩时看上面的提示换顺序|🍃 叶|☀️ 日'],
 ['⭕','飞过金环',racing,
  '⭕|先选晴岬顺风。金环在左边，轻推左边|⬅️ 向左|➡️ 向右',
  '🎯|对准了，松开小圆盘|✋ 松手|↩️ 重飞',
  '🪽|飞偏了？点重飞再来|↩️ 重飞|🎒 旅册'],
 ['🏡','盖小屋',villageHome,
  '🪵|在林间找两份木头|🪵🪵 两份|🪵 一份',
  '✨|再找一份晶砂|💎 晶砂|🌾 金麦',
  '🏠|回到小院，点打理小院，再搭建|🏡 搭建木屋|👣 离开'],
 ['🍯','做果酱',hearthBook,
  '🍓|做一罐果酱要两颗红果|🍓🍓 两颗|🍓 一颗',
  '🥣|打开群岛生活，把红果做成果酱|🍯 做果酱|🥖 做面包',
  '😋|肚子饿了，点吃掉果酱|🥄 吃掉|📦 寄售'],
 ['🛠️','修风门',restoration,
  '🪵|带两份木头去工地，先架梁|🪵 架梁|💡 点亮',
  '💡|再用一份晶砂和六枚风币点亮|💡 点亮|🪵 架梁',
  '🪁|门开了，乘风过湖|🪽 乘风|🏃 疾跑'],
 ['⛵','迷雾小岛',misty,
  '🚩|先选轻雾。记住红旗，回来要找它|🚩 红旗|🌲 松树',
  '📦|跟着箭头找货物，走近了取一件|📦 取货|⛵ 空船返航',
  '⏳|时间快到了，回红旗旁带回货物|🚩 返航|📦 再找找'],
 ['🤿','水下找星盘',recovery,
  '🫧|跟着箭头游，先碰南门的光圈|🟠 南门|🟡 北门',
  '🟡|再去北门，靠近光圈点唤醒|✨ 唤醒纹印|⬆️ 上浮',
  '🪩|到祭坛拿星盘。拿好才上浮|🪩 取回星盘|⬆️ 先上浮'],
 ['🎒','整理背包',-2,
  '🎒|点旅册打开背包，点一件东西看看|🍓 选物品|🗺️ 地图',
  '📦|想放回家里？到小院打开仓箱|📦 仓箱|🪙 寄售'],
 ['🌾','种麦子',villageHome,
  '🌱|先在集市买麦种|🌱 麦种|🍓 红果',
  '🏡|有木屋后，回小院打理，点播种|🌱 播种|🌾 收割',
  '🌾|麦子长大后再收割|🌾 收割|🍓 施肥'],
 ['🪑','摆家具',villageHome,
  '🚪|盖好木屋，进屋选家具|🪑 家具|🍎 做客',
  '🔄|选好位置，想换方向就点旋转|🔄 旋转|❌ 取消',
  '🪑|选好啦，把它放好|🪑 放好|📦 收起'],
 ['🥖','送餐',hearthBook,
  '📋|看今日委托，先做好客人要吃的菜|🥣 做菜|🍴 吃掉',
  '📦|接单后跟着箭头走，到身边交给他|🎁 交给客人|🎒 留着'],
 ['🍽️','开晚席',-7,
  '📋|看看背包里有什么，选一份菜单|📋 预约|🚪 走开',
  '🏮|带齐菜，跟着指路去食摊|🍽️ 开席|❌ 改订菜单'],
 ['🪙','集市买卖',stallsBook,
  '🛍️|买一颗红果会花掉风币|🛍️ 买入|🪙 寄售',
  '🪙|把多的东西换成风币，先选寄售|🪙 寄售|🛍️ 买入'],
 ['📜','商会接单',-6,
  '📜|先看需要什么。能送到，再接单|📜 接单|❌ 撤单',
  '📦|带齐东西，按指路走到交货地|📦 交付|❌ 撤单'],
 ['🛒','跑商',-8,
  '🗺️|看同一件货，先去便宜的地方买|🪙 低价买|💰 高价买',
  '📦|带到出价高的货栈再卖|💰 高价卖|🪙 低价卖'],
 ['🐿️','栗团和蓝哨',friendship,
  '🐿️|选栗团，跟着指路。停下来，给它普通红果|🍓 红果|🪱 鱼饵',
  '🐦|蓝哨喜欢麦香饵|🪱 麦香饵|🍓 红果'],
 ['🎵','小杏听哨',friendship,
  '🦊|和小杏成为朋友后练习。看到点头，吹短哨|🎵 短哨|🎶 长哨',
  '👂|耳朵竖起来，吹长哨|🎶 长哨|🎵 短哨',
  '🐾|跟到脚印旁，停一停再辨认|✋ 停步|🏃 跑走'],
 ['🧭','转星盘',hunting,
  '✨|先看哪几根柱子会一起动，再去转一根|🔄 转石柱|⛏️ 试挖',
  '🗺️|亮对了看方格图，按步数找地方挖|⛏️ 试挖|🔄 再转'],
 ['🏔️','雪山点火','snow',
  '🚩|跟红旗走到松雪驿，先拿火种|🔥 领取火种|🪵 架梁',
  '⛺|沿小溪上山，到帐篷旁点火|🔥 点燃营火|⬇️ 下山'],
 ['📷','拍照片','photo',
  '📷|在设置里点定格旅拍，拖动画面找角度|👆 拖动|🚪 退出',
  '📸|对准喜欢的画面，点拍照|📸 拍照|🚪 退出',
  '🖼️|在手机上长按照片保存|👆 长按|↩️ 返回'],
 ['🔔','找风铃塔','map',
  '🧭|打开地图，看任务。跟箭头去风铃塔|🗺️ 地图|🎒 背包',
  '🔔|站在塔下点敲铃，点亮三座塔|🔔 敲铃|🦘 跳跃'],
 ['🌊','游泳潜水','lake',
  '🫧|游到深水里，点下潜|⬇️ 下潜|🏃 疾跑',
  '🐠|看完小鱼，出洞后点上浮|⬆️ 上浮|⬇️ 下潜'],
 ['🦌','找小鹿',-10,
  '🦌|四时历里追踪鹿迹。慢慢靠近，别碰到它|👣 慢走|🏃 追赶',
  '👀|还差四到八米，面对小鹿站好|✋ 停步|🏃 追赶'],
 ['🏘️','找村民',-4,
  '💬|在村讯中，点名字跟着箭头走|👣 追踪|🗺️ 乱走',
  '🎁|走到身边说说话。帮忙后去松帆驿取回礼|🏠 松帆驿|⛰️ 山顶']
,
 ['✉️','送一封信','map',
  '🌾|去地图的任务里找麦穗来信，先找风车村的穗禾|🌾 穗禾|🏺 陶伯',
  '🏺|拿到信后，送给赤陶岭的陶伯|🏺 陶伯|🌾 穗禾'],
 ['🐾','救幼鹿',-5,
  '🦌|小鹿被藤绳缠住了，站在旁边等一等|✋ 停步|🏃 快跑',
  '🌿|它不怕你了，帮它解开藤绳|🌿 解开藤绳|👣 走开'],
 ['🪵','海边的匣子',-5,
  '🌊|浅滩上有漂流匣，走近捞起来|📦 捞起漂流匣|🏃 离开',
  '🏮|遇见提灯的栖蒲，把匣子还给她|🎁 归还|🪙 卖掉'],
 ['🧗','风绳岭','ridge',
  '🪨|对准前面的石头，往前推住|⬆️ 向前|⬇️ 后退',
  '🔔|往山顶走，到铃旁边点一下|🔔 敲响山铃|⬇️ 下山'],
 ['🏮','四季灯会',-10,
  '🌾|第三天，带当季作物或鱼到松帆驿|🎁 挂礼|🏠 回家',
  '🌇|等到巡访或晚归，回来点亮灯|🏮 合灯|🌙 等明天'],
 ['⭐','钓金尾鱼',fishing,
  '🟡|先看水情选深浅，白线到金线再抛|🎯 抛竿|✋ 提竿',
  '🐟|浮漂沉下去，马上提竿|🎣 快提竿|✋ 等一等',
  '💦|鱼冲出去就放线，回气再收|🧵 放线|💪 一直拉'],
 ['🍱','做船饭',hearthBook,
  '🐟|先钓一条鱼，收竿。点远行船饭选食谱和鱼|🍱 装盒|🐟 放流',
  '⛵|登岛后在红旗旁换航路，选开饭|🍱 开饭|⛵ 返航'],
 ['🍳','食摊掌勺',hearthBook,
  '📋|备好菜，到食摊连续营业，先看客人要什么|🥘 选对菜|🎲 随便选',
  '🟢|白线到了绿色，就点起锅|🍳 起锅|🔄 换菜'],
 ['🌻','布置庭院',villageHome,
  '🏡|回小院，选布置庭院，把花箱安放好|🌻 安放|📦 拆除',
  '👆|点自由规划，拖动金色标记，再确认|👆 拖动|📦 拆除'],
 ['⚙️','转齿轮',restoration,
  '🪵|先点亮风门，带齐材料到齿轮旁动工|🛠️ 动工|🏃 离开',
  '⚙️|左边会带动右边。先把左边转到朝上|⬆️ 朝上|⬇️ 朝下',
  '⚙️|再单独转右边，也让它朝上|⬆️ 朝上|⬇️ 朝下'],
 ['🎒','工坊做行装',stallsBook,
  '📜|在集市打开工坊，先看需要什么|🛠️ 工坊|🪙 寄售',
  '🎒|备齐材料。想多采一份，做背篓|🎒 背篓|🏮 雾灯'],
 ['🌬️','逐风技巧赛',racing,
  '⭕|选逐风，穿过环心。青环连穿能蓄力|🔵 青环|⬇️ 落地',
  '⚡|蓄满了，点冲刺|⚡ 冲刺|↩️ 重飞']
,
 ['🥐','面包房','bread',
  '🚪|走进面包房，找店主说话|💬 交谈|🚪 离开',
  '🥐|闻到香味了，等面包烤好再尝|🥖 尝尝面包|🏃 跑走'],
 ['💧','水帘秘径','trail',
  '👣|在栈桥上点循迹前行|👣 循迹前行|⬇️ 返回',
  '👂|到了有回音的地方，停下来听。一路找齐三处|👂 聆听|🏃 跑走'],
 ['🌸','花朵寻宝','flower',
  '🌺|风铃坡上先采绯羽花|🌺 采集|🪵 伐木',
  '🪶|留心羽片，按顺序敲铃，再去开宝匣|🔔 敲铃|🦘 跳跃'],
 ['🌌','树海暗河','cave',
  '🌊|先找到潮纹和叶纹，走近摸一摸|✋ 触摸|⬇️ 返回',
  '🌠|巨根让开了，去北边星殿转动星盘|✨ 转动星盘|🚪 离开'],
 ['🗺️','拓片寻宝',hunting,
  '📜|石阵开过宝匣后，点指向附近地标|🧭 找地标|🔄 转柱子',
  '👂|先隔五米多听一听，再走近听，找金砂|👂 听砂声|🏃 跑远'],
 ['💎','双泉取珠',recovery,
  '🫧|唤醒北门后，看看两边的泉眼|👀 看两边|⬆️ 上浮',
  '🟢|到泉眼旁，白线进绿区再取珠。别忘了留气上浮|💎 绿区取珠|🏃 离开']
];
let lessonIndex=-1,lessonStep=0,lessonGroup=0,voiceOn=false,reading=null,coachMode=null,litKey=null;
const schoolGroups=[[0,1,2,3,4,5,6,7,8,9,10,11],[12,13,14,15,16,17,18,19,20,21,22],[23,24,25,26,27,28,29,30,31,32,33,41,42,43,44],[34,35,36,37,38,39,40,45,46]];
function earnStar(i){
  if(!didStudy(i)){purse[starKey(i)]|=1<<(i%31);bank()}
}
// Lesson clips share the game graph. iOS system speech can take audio focus
// without ever reporting start/end, so reserve it for uncatalogued prompts.
const lessonAudio=[];
function hush(){
  const r=reading;
  if(!r)return;
  reading=null;
  clearTimeout(r.timer);
  if(r.node){r.node.onended=null;try{r.node.stop()}catch{}r.node.disconnect()}
  if(r.system)try{window.speechSynthesis.cancel()}catch{}
  sound.restore();
}
function loadLessons(key){
  let id=0;
  for(const c of key)id=(id+c.charCodeAt(0))%12;
  if(!lessonAudio[id]){
    const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),12000);
    lessonAudio[id]=fetch('audio/lesson-1071-'+id+'.json',{signal:ctl.signal})
      .then(r=>{if(!r.ok)throw Error();return r.json()})
      .catch(()=>lessonAudio[id]=null).finally(()=>clearTimeout(timer));
  }
  return lessonAudio[id];
}
async function speakHint(text,manual=true){
  if(manual)voiceOn=true;
  if(!voiceOn||!text||document.hidden)return;
  hush();
  const r=reading={};
  function finish(failed=false){
    if(reading!==r)return;
    hush();
    if(!failed)return;
    voiceOn=false;
    el('muteLesson')?.remove();
    if(bookPage===-11&&!el('panel').hidden)label('bookNote','暂时听不到声音，跟着金边做吧。可再点一次重试');
    else message('跟着金边做吧');
  }
  function watch(ms){
    clearTimeout(r.timer);
    r.timer=setTimeout(()=>finish(true),ms);
  }
  try{
    watch(15000);
    const ctx=sound.prepareLesson();
    const key=text.replace(/^没关系。/,'').replace(/[^一-鿿0-9]/g,'');
    const clips=window.windvaleLessons||await loadLessons(key);
    if(reading!==r)return;
    if(clips?.[key]){
      const bytes=Uint8Array.from(atob(clips[key]),c=>c.charCodeAt(0));
      const buffer=await ctx.decodeAudioData(bytes.buffer);
      if(reading!==r)return;
      if(ctx.state!=='running')await ctx.resume();
      if(reading!==r)return;
      const node=r.node=ctx.createBufferSource();
      node.buffer=buffer;node.connect(sound.narration);
      node.onended=()=>finish();
      node.start();watch(buffer.duration*1000+2000);
      return;
    }
    const synth=window.speechSynthesis,line=new SpeechSynthesisUtterance(text);
    line.lang='zh-CN';line.rate=.91;
    const voice=synth.getVoices().find(v=>/^zh[-_]CN/i.test(v.lang));
    if(voice)line.voice=voice;
    r.system=line;
    line.onerror=()=>finish(true);
    line.onend=()=>finish();
    line.onstart=()=>{if(reading===r)watch(20000)};
    watch(3200);
    if(synth.paused)synth.resume();
    synth.speak(line);
  }catch{finish(true)}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)hush()});
window.addEventListener('pagehide',hush);
function openClass(id){
  lessonIndex=id===undefined?-1:lessonsBook.findIndex(a=>a[2]===id);
  lessonStep=0;
  lessonGroup=max(0,schoolGroups.findIndex(a=>a.includes(lessonIndex)));
  showBook(-11);
}
function classroom(){
  const i=lessonIndex,item=lessonsBook[i],list=el('entries');
  const grid=()=>{const a=document.createElement('div');a.className='lessonGrid';list.append(a);return a};
  const tile=(row,icon,name,fn)=>{
    const b=packButton(row,'',fn);
    b.innerHTML='<i aria-hidden="true">'+icon+'</i>'+name;
    return b;
  };
  label('balance','★ '+(marks(purse.studyStars)+marks(purse.studyMore))+' / '+lessonsBook.length+'　练习星');
  if(!item){
    label('bookTitle','玩法指南');
    guideShelf(list);
    if(!trip)entry(tour?'继续初来群岛':'重走初来群岛',()=>{backToWorld();if(!tour)beginTour();hud()});
    const tabs=document.createElement('div');tabs.className='satTabs';list.append(tabs);
    ['先学这些','村里生活','去探险','进阶'].forEach((name,j)=>packButton(tabs,name,()=>{lessonGroup=j;again('')},j===lessonGroup));
    const row=grid();
    for(const j of schoolGroups[lessonGroup]){
      const [icon,title]=lessonsBook[j],done=didStudy(j);
      const b=tile(row,icon,(done?'★ ':'')+title,()=>{lessonIndex=j;lessonStep=0;again('')});
      if(done)b.className='done';
    }
    return;
  }
  const [icon,title,id,...steps]=item,finished=i!==0&&lessonStep===steps.length;
  label('bookTitle',title);
  const [picture,words,right,wrong]=i===0?[icon,'想练钓鱼？点下面的金边按钮。']:
    finished?['⭐','学会啦！来试试真的吧。']:steps[lessonStep].split('|');
  const card=document.createElement('div');card.className='chalk';list.append(card);
  card.innerHTML='<small>'+(i===0?'练习鱼会等你，不花鱼饵':finished?'收好一颗练习星':(lessonStep+1)+' / '+steps.length+'　跟着金边做')+'</small><strong>'+picture+'</strong>'+words;
  packButton(card,'🔊 听一听',()=>{
    speakHint(words);
    if(voiceOn&&!el('muteLesson'))mute();
  });
  function mute(){entry('关闭朗读',()=>{hush();voiceOn=false;again('')}).id='muteLesson'}
  if(i===0||finished){
    const busy=trip&&!(i===0&&trip.id===fishing&&(trip.phase===0||trip.phase===5));
    if(busy){
      note('还有活动没结束。先回去，练习星会留着。');
      entry('回到活动',backToWorld,'showMe');
    }else{
      const target=typeof id==='number'&&chapters[id]?.title;
      const start=i===0?trip?'在这里练钓鱼':'到湖边练钓鱼':target?'去'+target:'去试一试';
      entry(start,()=>startLesson(i,id),'showMe');
      if(i===0)note('真钓时，走到水边点湖钓、溪钓或海钓。白线进绿色就抛，浮漂一沉马上提。');
    }
    if(finished)entry('再练一次',()=>{lessonStep=0;again('')});
  }else{
    const row=grid();
    for(const answer of (lessonStep+i)%2?[wrong,right]:[right,wrong]){
      const [pic,name]=answer.split(' ');
      const b=tile(row,pic,name,()=>{
        if(answer!==right){
          label('bookNote','没关系，再试试金边的按钮');
          speakHint('没关系。'+words,false);return;
        }
        if(++lessonStep===steps.length)earnStar(i);
        again('');
      });
      if(answer===right)b.className='showMe';
    }
  }
  const lesson=document.createElement('details');
  lesson.className='fieldNote';lesson.innerHTML='<summary>进阶 · '+(didStudy(i)?'已练习':'小杏的建议')+'</summary><p>'+hintsByLesson[i]+'</p>';
  list.append(lesson);
  if(voiceOn)mute();
  entry('‹ 全部课程',()=>{lessonIndex=-1;again('')});
  speakHint(words,false);
}
function startLesson(i,id){
  dismissTrailhead();
  endCoach();
  if(i===0){
    const from=trip;
    travel(()=>angleFish(from?.site||0,false,from?.bank,true));
    return;
  }
  if(id==='map'){
    el('chart').click();document.querySelector('[data-show=taskView]').click();return;
  }
  if(id==='photo'){el('compose').click();return}
  if(typeof id==='string'){
    backToWorld();
    if(id==='bread')visitShop(0);
    if(id==='trail')enterTrail();
    if(id==='flower')expedition(0);
    if(id==='cave')rootEntry(0);
    if(id==='snow')snowEntry();
    if(id==='ridge')enterRidge();
    if(id==='lake')lakeTrip(false);
    coachMode=id;hud();return;
  }
  if(id===friendship)petPage=0;
  showBook(id);
  const need=(n,t)=>n?'还差'+n+t:'';
  const lack={4:need(max(0,2-purse.berry),'颗红果'),7:purse.cabin?'':need(max(0,2-purse.wood),'份香杉木')||need(+!purse.sand,'份晶砂'),
    8:need(max(0,2-purse.berry),'颗红果'),9:!purse.spire?need(max(0,2-purse.wood),'份香杉木'):'',
    13:purse.cabin?'':'先盖一间木屋',14:purse.cabin?'':'先盖一间木屋',21:purse.bond<3?'先和小杏做朋友':'',37:purse.cabin?'':'先盖一间木屋'}[i];
  if(lack){
    const help=entry(lack+' · '+(lack.includes('还差')?'去采集':'教我做'),()=>{
      if(lack.includes('还差'))startLesson(3,stallsBook);
      else openClass(i===21?friendship:villageHome);
    },'showMe');
    el('entries').prepend(help);
    return;
  }
  const first={3:'去林间采集',4:'去草坡',5:'前往石阵',6:'晴岬顺风',7:'回到小院',8:'做果酱',9:'前往',10:'登岛 · 轻雾',11:'潜入',13:'回到小院',14:'回到小院',15:'接单去',17:'寄售',18:'接单 ·',19:'行情',20:'栗团',21:'默契训练',22:'星盘 · ',27:'追踪鹿迹',34:'水情',35:'远行船饭',37:'回到小院',39:'工坊',40:'逐风 · ',45:'指向附近地标',46:'潜入'}[i];
  if(!first)return;
  const b=[...el('entries').querySelectorAll('button')].find(b=>!b.closest('[hidden]')&&b.textContent.includes(first));
  if(!b)return;
  b.classList.add('showMe');b.scrollIntoView({block:'center'});
  b.addEventListener('click',()=>{
    if(trip?.id===id&&[3,4,5,6,7,9,10,11,13,14,15,37,40,46].includes(i)){coachMode=id;hud()}
  });
}
const fishTips=['先点蓄力','等白线走到绿色','到绿色了！点抛竿','看小浮漂，先别点','沉下去啦！快提竿','按住收线，鱼会游过来','鱼在冲！松开，点放线','它累了，再按住收线','⭐ 钓到啦！点去真钓'];
function endCoach(){
  coachMode=null;hush();
  litKey?.classList.remove('showMe');litKey=null;
  el('coach').hidden=true;el('coach').classList.remove('practice');
  label('sayHint','');
}
function lessonHud(){
  const practice=trip?.practice;
  const invite=coachMode!==fishing&&trip?.id===fishing&&!practice&&(trip.phase===0||trip.phase===5);
  if(el('teachFish').hidden===Boolean(invite))el('teachFish').hidden=!invite;
  if(!practice&&coachMode===null)return;
  if(trip&&typeof coachMode==='string')return endCoach();
  const box=el('coach'),a=el('action'),word=a.hidden?'':a.textContent;
  let target=word?'action':'pad',text=word?'点「'+word+'」':'推小圆盘，跟箭头走';
  if(practice){
    const k=trip.lesson;
    text=fishTips[k];target=k===6?'extra':word?'action':null;
  }else if(coachMode===fishing&&trip?.id===fishing){
    const k=trip.lesson;
    if(k===8){
      text=trip.advice;target='action';
    }else if(trip.phase===4){
      const run=!el('extra').hidden,wait=trip.tension>.66;
      text=run?'松手！点放线':wait?'线太紧，松手等一等':'按住收线';
      target=run?'extra':wait?null:'action';
    }else{
      text=trip.phase===1?'白线进绿区就点抛竿':fishTips[k];
      target=trip.phase===2?null:'action';
    }
  }else if(coachMode==='bread'&&/中$|停步/.test(word)){
    text='等面包出炉，先不用点';target=null;
  }else if(coachMode==='trail'&&word==='停步'){
    text='跟着小路走，听到回音再点';target=null;
  }else if(!word&&coachMode==='cave'){
    const g=glyphs.find((a,j)=>!(save.roots&1<<j));
    if(g){pointTo(g,g.title);text='找'+g.title+'，走到发光的地方'}
    else{text='星殿醒了！沿河出洞'}
  }else if(coachMode==='flower'&&!word){
    text='看羽片，按顺序敲铃';
  }else if(coachMode==='ridge'){
    if(!word){text='推住圆盘向山上走';target='pad'}
  }else if(coachMode==='walk'){
    text=s.motion>.1?'会走啦！点跳跃':'推左下角的小圆盘';
    target=s.motion>.1?'jump':'pad';
    if(s.air){text='跳起来啦！';target=null}
  }else if(coachMode==='fly'){
    text=s.glide?'轻推圆盘，左右转弯':s.air?'再点一下，展开翅膀':'先跳，再点一次滑翔';
    target=s.glide?'pad':'jump';
  }else if(coachMode==='lake'){
    target='jump';text=s.diving?'点上浮，回水面':'到深水处点下潜';
  }else if(coachMode==='snow'){
    if(!/松雪驿|营火/.test(word)){text=purse.snowFire?'沿溪上山找帐篷':'顺着红旗找小屋';target='pad'}
  }else if(typeof coachMode==='number'&&trip?.id!==coachMode){endCoach();return}
  else if(coachMode===hunting&&trip.points&&trip.count<3){
    const j=trip.order[trip.count];
    pointTo(trip.points[j],['太阳','大海','绿叶'][j]);
    if(!word.includes(riddles[j][0])){text=['找黄石头','找蓝石头','找绿石头'][j];target='pad'}
  }else if(coachMode===racing&&!word)text='轻轻左右推，对准金环';
  else if(coachMode===restoration&&word==='点亮'&&(!purse.sand||purse.coins<6)){
    text='点亮要一份晶砂和六枚风币';target='bag';
  }else if(coachMode===friendship&&!word)text='慢慢走近，别吓跑它';
  else if(coachMode===misty&&(!word||/空船|航图|航路/.test(word))){
    text=trip.goods.length?'拿到了，回红旗旁返航':'跟着箭头去拿货物';target='pad';
    if(trip.goods.length)pointTo(outpost,'红旗');
  }
  const key=target&&el(target);
  if(key!==litKey){litKey?.classList.remove('showMe');key?.classList.add('showMe');litKey=key}
  if(box.hidden||el('sayHint').textContent!==text){
    box.hidden=false;box.classList.toggle('practice',!!practice);
    label('sayHint',text);speakHint(text,false);
  }
}
