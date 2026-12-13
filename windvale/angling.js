item('bait','麦香饵',1);
const catches=[
  ['dace','银线鲦',4,90,360,'浅抛'],
  ['trout','霞鳍鳟',8,460,1880,'芦湾远投'],
  ['bass','金纹鲈',10,530,2150,'石滩远投'],
  ['carp','胭脂鲤',14,1300,3700,'黄昏远投'],
  ['jade','翡翠鳜',24,860,2200,'雨中远投'],
  ['king','银冠湖王',42,4600,9800,'麦香饵 · 极远投']
];
for(const [k,n,v] of catches){item(k,n,v);field('max'+k,0,10000)}
field('casts');
const fishing=chapter('湖畔垂钓','抛竿 · 鱼谱',()=>{
  note('点蓄力，指针越靠右抛得越远。等浮漂下沉再提竿。间隔点收线，张力过高会断，太松会脱钩。');
  for(const [i,t] of ['南岸芦湾','东侧石滩'].entries()){
    entry(t+' · 普通钩',()=>travel(()=>angleFish(i,false)),'on');
    if(purse.bait)entry(t+' · 麦香饵 ×'+purse.bait,()=>travel(()=>angleFish(i,true)));
  }
  note('鱼谱　'+catches.filter(([k])=>purse['max'+k]).length+' / '+catches.length+'　·　抛竿 '+purse.casts+' 次');
  for(const [k,n,,, ,hint] of catches)note(n+'　'+(purse['max'+k]?purse['max'+k]+' 克':'未收录')+'　'+hint);
});
let tackle;
function metre(x,lo=0,hi=1){
  const m=el('meter'),a=clamp(x*100,0,100);
  m.hidden=false;
  m.style.background='linear-gradient(to right,transparent '+(a-1.5)+'%,#fff '+a+'%,transparent '+(a+1.5)+'%),linear-gradient(to right,#b06645 '+lo*100+'%,#49bfa5 '+lo*100+'% '+hi*100+'%,#ce714a '+hi*100+'%)';
}
function angleFish(site,lure){
  arrive(site?0:-10,site?6.7:9);
  pitch=.35;
  const previous=zoom;zoom=4.8;
  s.fishing=true;
  el('run').hidden=el('jump').hidden=true;
  if(!tackle){
    const g=batch(),bob=batch(),line=batch(),wake=batch();
    g.rod([.32,.93,0],[.48,2.23,-2.98],.044,0xd89f55,.015);
    g.rod([.31,.87,.13],[.34,1.11,-.4],.045,0x504334);
    bob.lathe(0,0,0,[[-.14,0],[-.05,.107],[.14,.08],[.23,0]],8,0xff6633);
    bob.rod([0,.12,0],[0,.46,0],.036,0xffdf82);
    line.rod([0,0,0],[0,1,0],.01,0xffecc2);
    wake.ring(0,0,0,1,.024,0xbefff9,0,24);
    tackle=[g,bob,line,wake].map(m=>m.mesh(scene));
    tackle[3].rotation.x=PI/2;
  }
  const [rod,bob,line,wake]=tackle;
  rod.visible=true;rod.position.set(s.x,s.y,s.z);
  let phase=0,t=0,power=0,fish,weight,delay,tension,left,rest=0,outcome='';
  const tip=new V(s.x+.48,s.y+2.23,s.z-2.98),vec=new V(),up=new V(0,1,0);
  function change(n){phase=n;t=0}
  function end(msg){change(5);outcome=msg;message(msg);bob.visible=line.visible=wake.visible=false}
  return {id:fishing,stationary:true,timed:true,get phase(){return phase},get tension(){return tension},
    jump(){return true},
    act(){
      if(phase===0||phase===5){
        if(packLoad()>=packLimit())return message('请先腾出一个空位');
        change(1);
      }else if(phase===1){
        const bait=lure&&purse.bait;
        const r=sequence(203+purse.casts*179);
        if(!exchange(bait?{bait:-1}:{},{casts:purse.casts+1}))return;
        const pick=bait&&power>.88&&r()<.35?5:power<.47?0:uniforms.weather.value.x>.42?4:dusk?3:1+site;
        fish=catches[pick];weight=Math.round(mix(fish[3],fish[4],r()));
        delay=1.25+r()*2.7;
        change(2);sound.cue('splash');
      }else if(phase===2)end('提竿太早');
      else if(phase===3){
        change(4);left=1;tension=.41;rest=0;sound.cue('splash');
      }else if(rest<=0){
        tension+=.215;rest=.14;
        if(tension>=1)return end('绷断了线');
        left-=.16/(1+weight/8500);
        if(left<=0){
          const key=fish[0],record='max'+key;
          if(!exchange({[key]:1},{[record]:max(weight,purse[record])}))return end('满包 · 已放流');
          ringBell(2);end(fish[1]+' · '+weight+' 克');
        }
      }
    },
    step(dt){
      t+=dt;rest-=dt;
      if(phase===1)power=.5-.5*cos(4*t);
      if(phase===2&&t>delay){change(3);sound.cue('splash')}
      if(phase===3&&t>1.12)end('鱼跑了');
      if(phase===4){
        tension-=dt*(.29+.15*sin(t*5)+weight/62000);
        if(tension<=0)end('鱼脱钩了');
      }
    },
    draw(){
      bob.visible=line.visible=wake.visible=phase>=2&&phase<=4;
      if(!bob.visible)return;
      const drift=phase===4?sin(5*t)*.55:0;
      bob.position.set(s.x+.48+drift,(phase===3?-.29:.11)+.063*sin(s.time*7),s.z-6.3-7.3*power*(phase===4?left:1));
      line.position.copy(tip);vec.subVectors(bob.position,tip);
      line.scale.y=vec.length();line.quaternion.setFromUnitVectors(up,vec.normalize());
      wake.position.copy(bob.position);wake.position.y=.12;
      wake.scale.setScalar(.24+(t%1)*(phase===2?.18:.64));
    },
    hud(){
      label('goal',['湖畔垂钓', '抛竿力度','等浮漂下沉','咬钩了！','张力 · 余 '+Math.ceil(100*(left||0))+'%',outcome][phase]);
      if(phase===1)metre(power);
      else if(phase===4)metre(tension,.16,.84);
      else el('meter').hidden=true;
      return ['蓄力','抛竿','提竿','快提竿','收线','再来一竿'][phase];
    },
    stop(){s.fishing=false;zoom=previous;for(const m of tackle)m.visible=false}
  };
}
