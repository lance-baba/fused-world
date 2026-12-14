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
  ['ray','暮光鳐',36,1800,9200,'海岸 · 雨暮远投'],
  ['loach','溪花鳅',6,65,305,'溪流缓滩 · 短抛']
];
for(const [k,n,v] of catches){item(k,n,v);field('max'+k,0,10000)}
field('casts');field('released',0,1023);
const fishing=chapter('湖畔垂钓','抛竿 · 鱼谱',()=>{
  note('点蓄力，指针越靠右抛得越远。等浮漂下沉再提竿。按住收线，接近红区时放手。太紧会断线，太松会脱钩。移动或跳跃收竿。');
  note('上钩后顺箭头反打摇杆能卸力。收线成功可以放流，放流三种以上，等待时间缩短四分之一。');
  note('放流 '+catches.filter((_,i)=>purse.released&1<<i).length+' / 10');
  for(const [i,t] of ['南岸芦湾','东侧石滩'].entries()){
    entry(t+' · 普通钩',()=>travel(()=>angleFish(i,false)),'on');
    if(purse.bait)entry(t+' · 麦香饵 ×'+purse.bait,()=>travel(()=>angleFish(i,true)));
  }
  note('鱼谱　'+catches.filter(([k])=>purse['max'+k]).length+' / '+catches.length+'　·　抛竿 '+purse.casts+' 次');
  for(const [k,n,,, ,hint] of catches)note((purse.released&1<<fishList.indexOf(k)?'≈ ':'')+n+'　'+(purse['max'+k]?purse['max'+k]+' 克':'未收录')+'　'+hint);
});
let tackle;
function metre(x,lo=0,hi=1){
  const m=el('meter'),a=clamp(x*100,0,100);
  m.hidden=false;
  m.style.background='linear-gradient(to right,transparent '+(a-1.5)+'%,#fff '+a+'%,transparent '+(a+1.5)+'%),linear-gradient(to right,#b06645 '+lo*100+'%,#49bfa5 '+lo*100+'% '+hi*100+'%,#ce714a '+hi*100+'%)';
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
function angleFish(site,lure,bank){
  if(bank){yaw=s.face=bank.a;pace=ridgeWalk=false;visit=null}
  else arrive(site?0:-10,site?6.7:9);
  pitch=bank?clamp(.23+Math.atan2(s.y-bank.y,10)*.55,.2,.73):.35;
  const previous=zoom;
  // Keep the float outside the silhouette even on a portrait display.
  yaw-=.245;zoom=6.05;notice=0;boom=Infinity;
  pitch=max(pitch,.54);
  s.fishing=true;
  el('run').hidden=true;el('jump').hidden=false;
  if(!tackle){
    const g=batch(),bob=batch(),line=batch(),wake=batch();
    g.rod([.32,.93,0],[.48,2.23,-2.98],.044,0xd89f55,.015);
    g.rod([.31,.87,.13],[.34,1.11,-.4],.045,0x504334);
    bob.lathe(0,0,0,[[-.14,0],[-.05,.107],[.14,.08],[.23,0]],8,0xff6633);
    bob.rod([0,.12,0],[0,.46,0],.036,0xffdf82);
    line.rod([0,0,0],[0,1,0],.01,0xffecc2);
    wake.ring(0,0,0,1,.024,0xbefff9,0,24);
    const flash=batch();
    flash.orb(0,0,0,.125,.144,.41,0x539b99);
    flash.orb(0,.034,.02,.094,.133,.32,0x265973);
    for(const j of [-1,1])flash.face([0,0,-.23],[0,j*.16,-.55],[0,0,-.45],null,0xd4834a);
    tackle=[g,bob,line,wake,flash].map(m=>m.mesh(scene));
    tackle[3].rotation.x=PI/2;
  }
  const [rod,bob,line,wake,flash]=tackle;
  rod.visible=true;
  const heading=s.face,cs=cos(heading),sn=sin(heading);rod.rotation.y=-heading;
  let phase=0,t=0,power=0,fish,weight,delay,tension,left,rest=0,outcome='';
  const tip=new V(),vec=new V(),up=new V(0,1,0),hand=new V(s.x+.34*cs+.34*sn,s.y+1.078,s.z+.34*sn-.34*cs);
  let hold=0,pull=0,lean=0,dart=0,landed=false;
  const oppose=()=>-Math.sign(dart)*lean;
  const reward=catches.filter((_,i)=>purse.released&1<<i).length>=3;
  function shorten(){
    const control=oppose();
    tension+=(purse.rig===2?.18:.215)-.07*control;rest=.14;
    if(tension>=1)return end('绷断了线');
    left-=(.16+.072*control)/(1+weight/8500);
    if(left>0)return;
    const key=fish[0],record='max'+key,first=!purse[record];
    if(!exchange({[key]:1},{[record]:max(weight,purse[record])}))return end('满包 · 已放流');
    landed=true;ringBell(2);end((first?'新鱼 · ':'')+fish[1]+' '+weight+' 克');
  }
  function change(n){phase=n;t=0}
  function end(msg){hold=0;change(5);outcome=msg;message(msg);bob.visible=line.visible=wake.visible=false}
  return {id:fishing,stationary:true,timed:true,get phase(){return phase},get tension(){return tension},
    lean(x){lean=clamp(x,-1,1)},
    alt(){
      if(!landed||!purse[fish[0]])return;
      return ['放流 · '+fish[1],()=>{
        if(!exchange({[fish[0]]:-1},{released:purse.released|1<<catches.indexOf(fish)}))return;
        landed=false;end('游回了水中');sound.cue('splash');
      }];
    },
    reel(down){hold=down&&phase===4?.01:0},
    jump(){stopTrip();hud();return true},
    act(){
      if(phase===0||phase===5){
        if(packLoad()>=packLimit())return message('请先腾出一个空位');
        landed=false;lean=0;change(1);
      }else if(phase===1){
        const bait=lure&&purse.bait;
        const r=sequence(203+purse.casts*179);
        if(!exchange(bait?{bait:-1}:{},{casts:purse.casts+1}))return;
        const rain=uniforms.weather.value.x>.42,deep=power>.47;
        const pick=bank?.kind===2?(deep?rain||bait?4:1:9):
          bank?.kind===1?(deep?(rain||dusk||bait&&power>.9?8:7):6):
          bait&&power>.88&&r()<.35?5:!deep?0:rain?4:dusk?3:1+site;
        fish=catches[pick];weight=Math.round(mix(fish[3],fish[4],r()));
        delay=(1.25+r()*2.7)*(reward?.75:1)*(purse.works&2?.8:1);
        change(2);sound.cue('splash');
      }else if(phase===2)end('提竿太早');
      else if(phase===3){
        change(4);left=1;tension=.41;rest=0;sound.cue('splash');
      }else if(rest<=0)shorten();
    },
    step(dt){
      t+=dt;rest-=dt;
      if(phase===1)power=.5-.5*cos(4*t);
      if(phase===2&&t>delay){change(3);sound.cue('splash')}
      if(phase===3&&t>1.12)end('鱼跑了');
      if(phase===4){
        dart=sin(t*(2.25+weight/6500)+fish[2])+.26*sin(t*6);
        tension-=dt*(.29+.15*sin(t*5)+weight/62000+(bank?.08*sin(t*8+fish[2]):0));
        if(tension<=0)return end('鱼脱钩了');
        if(hold&&(hold+=dt)>.21&&rest<=0){shorten();hold=.01}
      }
    },
    draw(dt){
      const tilt=phase===1?.22+.49*power:phase===2?.71*power*max(0,1-t*6):phase===4?.24*tension+.065*sin(t*7):.023*sin(s.time*2);
      pull=mix(pull,tilt,1-exp(-dt*15));
      rod.rotation.set(pull,-heading-(phase===4?lean*.23:0),0,'YXZ');
      rod.position.copy(hand).sub(vec.set(.34,1.078,-.34).applyQuaternion(rod.quaternion));
      tip.set(.48,2.23,-2.98).applyQuaternion(rod.quaternion).add(rod.position);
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
        flash.position.copy(bob.position);flash.position.y-=.16+.078*sin(t*10);
        flash.rotation.y=-heading+dart*1.1+.2*sin(t*19);
        flash.scale.setScalar(.59+Math.sqrt(weight/4000));
      }
      line.position.copy(tip);vec.subVectors(bob.position,tip);
      line.scale.y=vec.length();line.quaternion.setFromUnitVectors(up,vec.normalize());
      wake.position.copy(bob.position);wake.position.y=(bank?.y||0)+.12;wake.visible=phase!==2||t>=.32;
      wake.scale.setScalar(.24+(t%1)*(phase===2?.18:.64));
    },
    hud(){
      label('jumpLabel','收竿');
      label('goal',[['湖畔垂钓','海岸垂钓','溪流垂钓'][bank?.kind||0]+(lure&&purse.bait?' · 麦香饵':''), '抛竿力度','等浮漂下沉','咬钩了！',(dart>0?'←':'→')+(oppose()>.35?' 卸力 ':' 控竿 ')+'余 '+Math.ceil(100*(left||0))+'%',outcome][phase]);
      if(phase===1)metre(power);
      else if(phase===4)metre(tension,.16,.84);
      else el('meter').hidden=true;
      return ['蓄力','抛竿','提竿','快提竿','按住收线','再来一竿'][phase];
    },
    stop(){s.fishing=false;zoom=previous;yaw+=.245;for(const m of tackle)m.visible=false}
  };
}
