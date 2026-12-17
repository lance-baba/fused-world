item('bait','麦香饵',1);
const catches=[
  ['dace','银线鲦',4,90,360,'浅抛'],
  ['trout','霞鳍鳟',8,460,1880,'芦湾远投'],
  ['bass','金纹鲈',10,530,2150,'石滩远投'],
  ['carp','胭脂鲤',14,1300,3700,'黄昏远投'],
  ['jade','翡翠鳜',24,860,2200,'雨中远投'],
  ['king','银冠湖王',42,4600,9800,'麦香饵 · 极远投'],
  ['mullet','潮纹鲻',7,280,950,'海岸 · 短抛'],
  ['bream','青脊鲷',17,740,3240,'海岸 · 远投'],
  ['ray','暮光鳐',36,1800,9200,'海岸 · 雨天或黄昏远投'],
  ['loach','溪花鳅',6,65,305,'溪流缓滩 · 短抛'],
  ['rainbow','虹鳟',19,620,2900,'瀑上溪 · 跃鱼处深槽准投'],
  ['flying','飞鱼',21,280,1250,'东西海岸 · 跃鱼处深槽准投']
];
for(const [k,n,v] of catches){item(k,n,v);field('max'+k,0,10000)}
field('casts');field('expertFish',0,4095);field('trophies');
const runsByFish=[
 // first burst, duration, recovery, lateral speed
 [1.34,.37,.66,4.2],[1.05,.61,.83,3.4],[.88,.81,1.07,2.6],[1.42,1,.98,1.68],[.77,.55,.64,4],
 [1.18,1.12,.94,2.1],[1.24,.66,.81,3.69],[.99,.86,.92,3.04],[.94,1.2,.85,1.52],[.74,.31,.7,5.21],[.82,.65,1.19,3.82],[.64,.4,.88,5.6]
];field('released',0,4095);
const fisheries=['南岸芦湾','东侧石滩','外海沙滩','瀑上溪流'];
field('goldFish',0,4095);field('goldFree',0,4095);
for(let i=0;i<4;i++)field('bank'+i,0,7);
function goldLane(i){return !((watchIndex()+i+(purse.islandSeed>>>i))&1)}
function localFish(i,deep,bait=false){
  if(deep&&i===runBank()&&watchIndex()===2&&!bait)return migrant();
  const rain=uniforms.weather.value.x>.42;
  if(i===3)return deep?rain||runoff()||bait?4:1:9;
  if(i===2)return deep?rain||dusk||bait?8:7:6;
  return !deep?0:rain?4:dusk?3:1+i;
}
const fishing=chapter('湖畔垂钓','水情 · 金尾 · 鱼谱',()=>{
  ensureIsland();
  pageGroups(['抛竿','水情','鱼谱'])(()=>{
    guildCard('金尾鱼汛　'+marks(purse.goldFish)+' / '+catches.length,'看水情选渔场。瞄准绿区内的金线，浮漂下沉半秒内提竿。冲刺时放线，回气再收。');
    for(const [i,t] of fisheries.slice(0,2).entries()){
      entry(t+' · 普通钩',()=>travel(()=>angleFish(i,false)),'on');
      if(purse.bait)entry(t+' · 麦香饵 ×'+purse.bait,()=>travel(()=>angleFish(i,true)));
    }
    if(!trip)entry('远行船饭'+(purse.bento?' · '+boxName(purse.bento):' · 选鱼装盒'),()=>provisions());
    note('点蓄力再抛竿。按住收线，红区前松手。顺箭头反打两次也能卸力拿精选。移动或跳跃收竿。');
    note('麦香饵配深槽极远投可锁定湖王。放流三种后等待缩短四分之一。收竿后到群岛生活做船饭。');
  },()=>{
    guildCard(periods[watchIndex()]+'　'+(uniforms.weather.value.x>.42?'雨':dusk?'黄昏':'晴')+' · '+Math.ceil((600-purse.townTick%600)/10)+' 秒后换层','普通钩预报 · 金尾只在标记水层出没。浅钓、深钓、放流各留一印。');
    note(runForecast());
    if(runoff())note('瀑上溪流 · 远投找翡翠鳜，留意跃鱼和当季洄游');
    for(const [j,x,z] of [[10,-15.5,-69],[11,122,0]])if(!trip)
      entry(catches[j][1]+' · 普通钩深槽准投　指路 ›',()=>pointWalk({x,z},catches[j][1]));
    fisheries.forEach((title,i)=>{
      const deep=goldLane(i),stamp=purse['bank'+i];
      const [x,z]=[[-10,9],[0,6.7],[0,125],[-15.5,-69]][i];
      seaButton(title+'　'+(deep?'深槽':'浅滩')+' · '+catches[localFish(i,deep)][1],
        ['浅','深','放流'].map((t,j)=>(stamp>>j&1?'✓':'○')+t).join('　')+(trip?'':'　指路 ›'),()=>{
          if(!trip)pointWalk({x,z},title)
        },i).disabled=!!trip;
    });
    note('一印延长咬钩，两印放宽金尾准心，三印精准抛竿更快来鱼。每处单独计算。');
  },()=>{
    guildCard('金尾 '+marks(purse.goldFish)+'　精选 '+marks(purse.expertFish)+'　放流 '+marks(purse.released),'共 '+purse.casts+' 竿 · 精选 '+purse.trophies+' 尾。金尾放流仍留记录。');
    catches.forEach(([k,n,,, ,hint],i)=>{
      const bit=1<<i;
      const row=document.createElement('div');
      row.className='goods';row.style.borderBottom='1px solid var(--rule)';
      row.innerHTML=miniature(k)+'<span>'+n+'<small style="display:block;color:#9eccc1">'+hint+'</small></span><span style="margin-left:auto;text-align:right">'+(purse['max'+k]?purse['max'+k]+' 克':'未收录')+'<small style="display:block;color:var(--bronze)">'+(purse.goldFish&bit?'金尾 ':purse.expertFish&bit?'★ ':'')+(purse.released&bit?'放流':'')+'</small></span>';
      el('entries').append(row);
    });
  });
});
let tackle;
function metre(x,lo=0,hi=1,gold=0){
  const m=el('meter'),a=clamp(x*100,0,100);
  m.hidden=false;
  const mid=(lo+hi)*50;
  const stripe=gold?'#49bfa5 '+(mid-100*gold)+'%,#ffd468 '+(mid-100*gold)+'% '+(mid+100*gold)+'%,#49bfa5 '+(mid+100*gold)+'%,':'';
  m.style.background='linear-gradient(to right,transparent '+(a-1.5)+'%,#fff '+a+'%,transparent '+(a+1.5)+'%),linear-gradient(to right,#b06645 '+lo*100+'%,#49bfa5 '+lo*100+'%,'+stripe+'#49bfa5 '+hi*100+'%,#ce714a '+hi*100+'%)';
}
// Probe actual water, not proximity to a list of fishing spots. A cast
// along a narrow channel stays on one shelf for the full reel-in.
let shoreCache;
function shoreCast(){
  if(s.y<-.48||s.y>30||s.air||s.swimming||s.climb||s.vault||inGrotto()||atShop())return;
  if(shoreCache&&distanceTo(shoreCache)<.16&&abs(shoreCache.y-s.y)<.16&&abs(yaw-shoreCache.a)<.14)return shoreCache.hit;
  const cache=shoreCache={x:s.x,y:s.y,z:s.z,a:yaw};
  let score=-Infinity;
  if(s.z< -52&&s.z> -82&&s.x> -20&&s.x<0){
    for(let f=0;f<2;f++)for(const q of [-2,-1,0,1,2]){
      const z=clamp(s.z+q,-78,-57),x=streamPoint(f,z,0),y=channelBed(z)+.25;
      const d=hypot(x-s.x,z-s.z);
      if(d<1||d>5.2||abs(y-s.y)>2.7||lips.some(([edge])=>z>edge-.45&&z<edge+2.1))continue;
      const a=Math.atan2(x-s.x,s.z-z),rank=cos(a-yaw)-.16*d;
      if(rank>score){score=rank;cache.hit={a,x,y,z,kind:2,span:abs(streamPoint(f,z,1)-x)*.53}}
    }
    if(cache.hit)return cache.hit;
  }
  if(s.y>6.4)return;
  for(let j=0;j<24;j++){
    const a=yaw+PI*j/12,u=sin(a),v=-cos(a);
    let start=0,end=0;
    for(let d=.6;d<15;d+=.45){
      const x=s.x+d*u,z=s.z+d*v,h=bed(x,z);
      if(h>s.y+1.1||!start&&d>6.6)break;
      if(h<-.38){
        if(!start)start=d;
        end=d;
      }else if(start)break;
    }
    if(end-start<1.35)continue;
    const rank=cos(a-yaw)*2.2+.095*(end-start)-.17*start;
    if(rank>score){
      score=rank;
      const kind=hypot(s.x/68,(s.z+24)/61)>1?1:0;
      cache.hit={a,start:start+.45,end:end-.45,kind,y:0};
    }
  }
  return cache.hit;
}
function angleFish(site,lure,bank,practice=false){
  ensureIsland();
  const zone=bank?.kind?bank.kind+1:site,stampKey='bank'+zone;
  const shoal=bank&&world.leaps.find(a=>a.zone===zone&&hypot(s.x-a.u,s.z-a.v)<(zone===2?19:6));
  const mastery=()=>marks(purse[stampKey]);
  if(bank){yaw=s.face=bank.a;pace=ridgeWalk=false;visit=null}
  else arrive(site?0:-10,site?6.7:9);
  pitch=bank?clamp(.23+Math.atan2(s.y-bank.y,10)*.55,.2,.73):.35;
  const previous=zoom;
  // Keep the float outside the silhouette even on a portrait display.
  yaw-=.245;zoom=6.05;notice=0;boom=Infinity;
  pitch=max(pitch,.54);
  s.fishing=true;s.strain=s.rodLift=0;s.pickUntil=0;
  s.gripPoint=new V(.16,1.12,-.32);s.reelPoint=new V(-.18,-.033,.07);
  el('run').hidden=true;el('jump').hidden=false;
  if(!tackle){
    const g=batch(),bob=batch(),line=batch(),wake=batch();
    // The blank comes first. Each section has six pairs of rim vertices.
    const at=u=>[.32+.16*u,.93+1.3*u,-2.98*u];
    for(let i=0;i<10;i++)g.rod(at(i/10),at((i+1)/10),.044-.003*i,i===3||i===8?gold:0xb76631,.041-.003*i);
    g.rod([.31,.87,.13],[.34,1.11,-.4],.045,0x504334);
    for(let i=0;i<14;i++){
      const at=j=>[.245,1.018+.072*cos(j*TAU/14),-.235+.072*sin(j*TAU/14)];
      g.rod(at(i),at(i+1),.014,gold,.014,4);
    }
    g.rod([.175,1.018,-.235],[.34,1.018,-.235],.042,0x553825);
    bob.lathe(0,0,0,[[-.14,0],[-.05,.107],[.14,.08],[.23,0]],8,0xff6633);
    bob.rod([0,.12,0],[0,.46,0],.036,0xffdf82);
    line.rod([0,0,0],[0,1,0],.01,0xffecc2);
    wake.ring(0,0,0,1,.024,0xbefff9,0,24);
    const flash=batch();
    flash.orb(0,0,0,.125,.144,.41,0x539b99);
    for(const j of [-1,1]){
      flash.orb(j*.083,.036,.205,.03,.033,.03,0x122638,4,6);
      flash.face([j*.08,0,.08],[j*.23,-.085,-.08],[j*.08,-.04,-.13],null,0xb6b898);
      for(let i=-3;i<=2;i++)flash.orb(j*.12,.027,.057*i,.01,.017,.02,0xf5d089,3,4);
    }
    flash.orb(0,.034,.02,.094,.133,.32,0x265973);
    for(const j of [-1,1])flash.face([0,0,-.23],[0,j*.16,-.55],[0,0,-.45],null,0xd4834a);
    const aim=batch();
    aim.ring(0,0,0,1,.034,0xffd166,0,32);
    aim.ring(0,0,0,.72,.014,0xffefa1,0,32);
    tackle=[g,bob,line,wake,flash,aim].map(m=>m.mesh(scene));
    const fins=batch();
    for(const j of [-1,1])fins.face([0,0,-.19],[0,j*.21,-.61],[0,j*.07,-.54],null,0xffdb54);
    fins.mesh(tackle[4]);
    tackle[5].rotation.x=tackle[3].rotation.x=PI/2;
  }
  const [rod,bob,line,wake,flash,aim]=tackle;
  const pos=rod.geometry.attributes.position,base=rod.blank??=pos.array.slice(0,360);
  rod.visible=true;
  const heading=s.face,cs=cos(heading),sn=sin(heading);rod.rotation.y=-heading;
  let phase=0,t=0,power=0,fish,weight,delay,tension,left,rest=0,outcome='';
  const training=guildRank(1),scout=joined(2),guardLine=onDuty(2);
  const veteran=heart(2)>=4;
  let saved=false;
  function snapLine(text){
    if(!guardLine||saved)return end(text);
    saved=true;tension=veteran?.33:.52;hold=0;rest=.24;
    message('蓝哨压住了线 · 先放线');sound.cue('splash');
  }
  const tip=new V(),vec=new V(),up=new V(0,1,0),hand=new V();
  let hold=0,pull=0,lean=0,dart=0,landed=false;
  const strip=el('bite');
  let deepLane=true,fruit=false,accurate=false,fast=false,outplay=0,starred=false;
  let golden=false,depthBit=0;
  let beat=0,restUntil=0,profile,turn=0;
  const spot=()=>fruit?.82:deepLane?lure&&purse.bait?.942:.68+.13*sin(2.4*purse.casts):.23+.075*sin(1.2*purse.casts);
  const bullseye=()=>(mastery()>=2?.046:.029)+(runBank()===zone?.013:0);
  const radius=()=>deepLane&&lure&&purse.bait?.051:.088;
  function letRun(){
    if(phase!==4||beat!==2)return;
    hold=0;outplay+=2;left=min(1,left+.095);
    restUntil=t+.93;tension=max(.28,tension-.29);beat=3;sound.cue('splash');
  }
  const oppose=()=>-Math.sign(dart)*lean;
  const reward=catches.filter((_,i)=>purse.released&1<<i).length>=3;
  function shorten(){
    sound.cue('reel');
    const control=oppose();
    const surge=beat===2,tired=beat===3;
    tension+=(purse.rig===2?.18:.215)-.07*control+(surge?.102:tired?-.066:0)-(training===2?.028:0);rest=.14;
    if(control>.48)outplay++;
    if(tension>=1)return snapLine('绷断了线');
    left-=(.16+.072*control)*(surge?.51:tired?1.43:1)/(1+weight/8500);
    if(left>0)return;
    const key=fish[0],record='max'+key,first=!purse[record];
    starred=accurate&&fast&&outplay>=2;
    golden=golden&&starred;
    const extra={[record]:max(weight,purse[record]),[stampKey]:purse[stampKey]|depthBit};
    if(golden)extra.goldFish=purse.goldFish|1<<catches.indexOf(fish);
    if(starred)Object.assign(extra,{['q_'+key]:prime(key)+1,trophies:purse.trophies+1,
      expertFish:purse.expertFish|1<<catches.indexOf(fish)});
    const delta={[key]:1},before=heart(2);
    if(scout){
      extra.birdCatch=purse.birdCatch|1<<catches.indexOf(fish);
      if(starred){
        extra.birdStar=1;
        if(joined(1)&&packLoad()+2<=packLimit())delta.catchBox=1;
      }
    }
    if(!exchange(delta,extra))return end('满包 · 已放流');
    if(tour===5)tourSet(6);
    landed=true;ringBell(starred?3:2);end((golden?'金尾 · ':'')+(starred?'★ 精选 · ':first?'新鱼 · ':'')+fish[1]+' '+weight+' 克'+(delta.catchBox?' · 鱼干 +1':'')+closer(2,before));
  }
  function change(n){phase=n;t=0}
  function end(msg){hold=0;change(5);outcome=msg;message(msg);bob.visible=line.visible=wake.visible=false}
  // The lesson shares the rod, float, fish and controls. Never spend a cast,
  // resolve loot or let a clock outrun the child.
  let pulls=0;
  function tryReel(){
    if(beat===2||phase!==4)return;
    sound.cue('reel');hold=0;tension+=.22;left-=.19;
    if(++pulls===2)beat=2;
    if(pulls===5){end('钓到了！练习鱼游回家了');earnStar(0)}
  }
  function practiceTap(){
    if(phase===0)change(1);
    else if(phase===1&&power===spot()){change(2);sound.cue('splash')}
    else if(phase===3){
      change(4);beat=0;fish=catches[0];weight=470;tension=.31;left=1;dart=0;
    }else if(phase===4)tryReel();
    else if(phase===5){travel(()=>angleFish(site,false,bank));coachMode=fishing;hud();
    }
  }
  return {id:fishing,practice,site,bank,get advice(){
    return landed?'钓到了！可以收竿啦':outcome.includes('早')?'太早了，等浮漂沉下去':outcome.includes('跑')?'晚了一点，沉下去马上提':outcome.includes('脱')?'线松了，下次多收一点':outcome.includes('断')?'线太紧，下次早点松手':outcome
  },get lesson(){
    return phase===1&&power<spot()?1:phase===4?beat===2?6:pulls<2?5:7:[0,2,3,4,5,8][phase]
  },stationary:true,timed:true,get phase(){return phase},get tension(){return tension},
    get swoop(){return scout&&!guardLine&&phase===2&&t>delay-.49},
    lean(x){lean=clamp(x,-1,1)},
    alt(){
      if(practice)return phase===4&&beat===2?['放线',()=>{beat=3;tension=.21;hold=0;sound.cue('splash')}]:null;
      if(phase<=1||phase===5&&!landed){
        const scent=!deepLane&&purse.scentBait&&purse.berry;
        return [fruit?'改投深槽':deepLane?'改投浅滩':scent?'果香钩 · 红果 ×1':'改投深槽',()=>{
          if(fruit)fruit=false;
          else{fruit=!!scent;deepLane=!deepLane}
        }];
      }
      if(phase===4&&beat===2)return ['放线 · 诱它回气',letRun];
      if(!landed||!purse[fish[0]]||starred&&!prime(fish[0])||!starred&&purse[fish[0]]<=prime(fish[0]))return;
      return ['放流 · '+fish[1],()=>{
        if(!landed||starred&&!prime(fish[0])||!starred&&purse[fish[0]]<=prime(fish[0]))return;
        const bit=1<<catches.indexOf(fish),extra={['q_'+fish[0]]:prime(fish[0])-Number(starred),released:purse.released|bit};
        extra[stampKey]=purse[stampKey]|4;
        if(golden)extra.goldFree=purse.goldFree|bit;
        const delta={[fish[0]]:-1},before=heart(2);
        if(scout){
          extra.birdFree=purse.birdFree|bit;
          if(purse.along)delta.bait=1;
        }
        if(!exchange(delta,extra))return;
        landed=false;end((golden?'金尾归水 · 可做回游羹':delta.bait?'游回水中 · 麦香饵 +1':'游回了水中')+closer(2,before));sound.cue('splash');
      }];
    },
    reel(down){hold=down&&phase===4?.01:0},
    jump(){stopTrip();hud();return true},
    act(){
      if(practice)return practiceTap();
      if(phase===0||phase===5){
        if(packLoad()>=packLimit())return message('请先腾出一个空位');
        saved=landed=starred=accurate=fast=false;outplay=lean=power=0;notice=0;change(1);
      }else if(phase===1){
        const bait=!fruit&&lure&&purse.bait,offset=abs(power-spot());accurate=offset<=radius();
        const r=sequence(203+purse.casts*179);
        if(!exchange(fruit?{berry:-1}:bait?{bait:-1}:{},{casts:purse.casts+1})){
          fruit=false;return end('红果用完了');
        }
        const deep=power>.47;
        depthBit=deep?2:1;
        golden=deep===goldLane(zone)&&offset<=bullseye();
        const pick=shoal&&accurate&&deep&&!fruit&&!bait?shoal.fish:fruit&&accurate?(zone===2?8:4):
          zone<2&&bait&&power>.88&&(accurate||r()<.35)?5:localFish(zone,deep,bait&&(zone!==2||power>.9));
        profile=runsByFish[pick];fish=catches[pick];weight=Math.round(mix(fish[3],fish[4],accurate?.38+.62*r():r()));
        turn=weight*.013;
        delay=(1.25+r()*2.7)*(reward?.75:1)*(purse.works&2?.8:1)*(scout&&!guardLine?veteran?.6:.75:1);
        if(zone===runBank())delay*=.8;
        if(accurate&&mastery()===3)delay*=.7;
        fruit=false;change(2);sound.cue('splash');
      }else if(phase===2)end('提竿太早');
      else if(phase===3){
        fast=t<=.5;beat=restUntil=0;change(4);left=1;tension=.41;rest=0;sound.cue('splash');
      }else if(rest<=0)shorten();
    },
    step(dt){
      t+=dt;rest-=dt;
      if(practice){
        if(phase===1)power=min(spot(),t*.4);
        if(phase===2&&t>2){change(3);sound.cue('bite')}
        if(phase===4){
          dart=.55*sin(4*t);
          if(hold&&(hold+=dt)>.36){tryReel();hold=beat===2||phase!==4?0:.01}
        }
        return;
      }
      if(phase===1)power=.5-.5*cos(4*t);
      if(phase===2&&t>delay){change(3);sound.cue('bite')}
      if(phase===3&&t>1.12+(mastery()?.18:0)+(training?.22:0))end('鱼跑了');
      if(phase===4){
        const [first,duration,breath,rate]=profile;
        const cycle=t<first?t-first:(t-first)%(duration+breath+1.2);
        const next=t<restUntil?3:cycle<0?cycle>-.51?1:0:
          cycle<duration?2:cycle<duration+breath?3:cycle>duration+breath+.69?1:0;
        if(next===2&&beat!==2)sound.cue('splash');
        beat=next;
        dart=sin(t*rate+turn)*(beat===2?1.4:beat===3?.43:.9)+.18*sin(t*6);
        if(beat===2){
          tension+=dt*(.34+.09*(weight/9800)-.11*oppose());
          left=min(1,left+.096*dt);
          if(tension>=1)return snapLine('冲刺断线 · 放线卸力');
        }
        tension-=dt*(.29+.15*sin(t*5)+weight/62000+(bank?.08*sin(t*8+fish[2]):0));
        if(tension<=0)return end('鱼脱钩了');
        if(hold&&(hold+=dt)>.21&&rest<=0){shorten();if(hold)hold=.01}
      }
    },
    grip(dt){
      const winding=phase===4&&beat!==2,crank=winding?t*13:0;
      const tilt=phase===1?.48+.75*power:phase===2?-.31+max(0,1-t*8)*(power+.62)+.29*sstepGL(.1,.62,t):
        phase===4?.19+.52*tension+.095*sin(t*7)+.92*(1-sstepGL(.04,.43,t)):
        phase===5?.55*(1-sstepGL(.16,.78,t)):.023*sin(s.time*2);
      pull=mix(pull,tilt+(phase===4&&beat===2?.14:0),1-exp(-dt*19));
      s.rodLift=pull;
      const force=phase===4?.19+.74*tension+.09*sin(t*17)+.18*(1-sstepGL(0,.26,t)):
        phase===2?-.33*sin(20*t)*exp(-6*t):0;
      s.strain=mix(s.strain,force,1-exp(-dt*16));
      s.gripPoint.set(.16+.064*pull,1.12+.31*pull,-.36+.19*pull);
      s.reelPoint.set(-.177,-.06+.071*cos(crank),.105+.071*sin(crank)).applyAxisAngle(vec.set(1,0,0),pull);
      hand.copy(s.gripPoint).applyAxisAngle(up,-heading);hand.x+=s.x;hand.y+=s.y;hand.z+=s.z;
    },
    draw(dt){
      aim.visible=phase<=1;
      if(aim.visible){
        const d=bank?mix(bank.start,bank.end,spot()):6.3+7.3*spot();
        if(bank?.kind===2)aim.position.set(bank.x+(spot()-.5)*bank.span,bank.y+.1,bank.z);
        else aim.position.set(s.x+d*sn,.14,s.z-d*cs);
        aim.scale.setScalar(bank?.kind===2?.24:max(.35,radius()*(bank?bank.end-bank.start:7.3))+.034*sin(4*s.time));
      }
      rod.rotation.set(pull,-heading-(phase===4?lean*.23:0),0,'YXZ');
      rod.position.copy(hand).sub(vec.set(.34,1.078,-.34).applyQuaternion(rod.quaternion));
      // Integrate equal-length segments. Bend toward the float, never stretch.
      let y=0,z=0;
      for(let i=0;i<10;i++){
        const a=s.strain*((i+.5)/10)**1.6;
        const dy=.13*(cos(a)-1)-.298*sin(a),dz=.298*(1-cos(a))-.13*sin(a);
        for(let j=12*i;j<12*i+12;j++){
          pos.setY(j,base[3*j+1]+y+dy*(j%2));
          pos.setZ(j,base[3*j+2]+z+dz*(j%2));
        }
        y+=dy;z+=dz;
      }
      pos.clearUpdateRanges();pos.addUpdateRange(0,360);pos.patchBytes=1440;pos.needsUpdate=true;
      tip.set(.48,2.23+y,-2.98+z).applyQuaternion(rod.quaternion).add(rod.position);
      bob.visible=line.visible=wake.visible=phase>=2&&phase<=4;
      flash.visible=phase===4;
      if(!bob.visible)return;
      const reel=power*(phase===4?left:1),drift=phase===4?dart*min(.58,left*.96):0;
      const h=(bank?.y||0)+(phase===3?-.29:.11)+.063*sin(s.time*7);
      if(bank?.kind===2)bob.position.set(bank.x+(reel-.5)*bank.span+drift*.32,h,bank.z);
      else{
        const d=bank?mix(bank.start,bank.end,reel):6.3+7.3*reel;
        bob.position.set(s.x+cs*drift+d*sn,h,s.z+sn*drift-d*cs);
      }
      if(phase===2&&t<.32){
        const u=t/.32;bob.position.lerp(tip,1-u);bob.position.y+=4*u*(1-u);
      }
      if(phase===4){
        flash.children[0].visible=golden;
        flash.position.copy(bob.position);flash.position.y-=.16+.078*sin(t*10);
        flash.rotation.y=-heading+dart*1.1+.2*sin(t*19);
        const size=.59+Math.sqrt(weight/4000);
        const flat=fish[0]==='ray',round=fish[0]==='carp'||fish[0]==='bream';
        flash.scale.set(size*(flat?2.55:round?1.29:1),size*(flat?.58:round?1.46:1),size);
        flash.rotation.z=(beat===2?.43:.15)*sin(16*t);
      }
      line.position.copy(tip);vec.subVectors(bob.position,tip);
      line.scale.y=vec.length();line.quaternion.setFromUnitVectors(up,vec.normalize());
      wake.position.copy(bob.position);wake.position.y=(bank?.y||0)+.12;wake.visible=phase!==2||t>=.32;
      wake.scale.setScalar(.24+(t%1)*(phase===2?.18:.64));
    },
    hud(){
      label('jumpLabel','收竿');
      label('goal',[['湖畔垂钓','海岸垂钓','溪流垂钓'][bank?.kind||0]+(fruit?' · 红果':lure&&purse.bait?' · 麦香饵':''), '抛竿力度',scout?guardLine?'蓝哨 · 护线':'蓝哨 · 探水':'等浮漂下沉','咬钩了！',(dart>0?'←':'→')+(oppose()>.35?' 卸力 ':' 控竿 ')+'余 '+Math.ceil(100*(left||0))+'%',outcome][phase]);
      strip.hidden=false;
      const msg=phase<2?((fruit||deepLane)===goldLane(zone)?'金尾 · ':'')+(fruit?'果香钩':deepLane?'深槽':'浅滩')+(shoal&&deepLane&&!fruit&&!(lure&&purse.bait)?' · '+shoal.title:'')+' · 瞄准绿区 '+Math.round(100*spot())+'%':
        phase<4?(golden?'金尾 · ':accurate?'命中 · ':'')+(phase===2?'等沉漂':'现在提竿'):
        phase===5&&!landed?'点蓄力再试':(phase===5?(golden?'可放流学菜 · 或留作精选':starred?'★ 可做精选料理':!accurate?'下次瞄准绿区':!fast?'提竿再快些':'试试冲刺时放线'):
        ['平游','蓄力 · 缓收','冲刺 · 放线','回气 · 追收'][beat]+'　'+(accurate?'●':'○')+(fast?'●':'○')+(outplay>=2?'●':'○'));
      if(strip.textContent!==msg)strip.textContent=msg;
      const danger=phase===4&&beat===2?'1':'0';
      if(strip.dataset.rush!==danger)strip.dataset.rush=danger;
      if(phase===1)metre(power,spot()-radius(),spot()+radius(),(fruit||deepLane)===goldLane(zone)?bullseye():0);
      else if(phase===4)metre(tension,.16,.84);
      else el('meter').hidden=true;
      if(practice){
        strip.hidden=true;
        return ['蓄力',power===spot()?'抛竿':'','','快提竿',beat===2?'':'按住收线','去真钓'][phase];
      }
      return ['蓄力','抛竿','提竿','快提竿','按住收线','再来一竿'][phase];
    },
    stop(){strip.hidden=true;s.fishing=false;s.strain=0;zoom=previous;yaw+=.245;for(const m of tackle)m.visible=false}
  };
}
