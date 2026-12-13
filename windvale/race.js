const circuits=[
  {name:'晴岬顺风',x:9,z:41,y:37,r:4.9,offset:[0,2,1,-2,0,2,0],times:[6.44,6.95,7.4]},
  {name:'青岚折线',x:8,z:31,y:49,r:4.35,offset:[-2,-6,-8,-4,2,6,3,-2],times:[7.62,8.07,8.7]}
];
let flags,shade;
function readTrail(v){
  return Array.isArray(v)&&v.length<=300&&v.every(p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&abs(n)<200))?v:[];
}
const medals=['传说','金','银','铜'];
function medal(c,t){return medals[c.times.filter(n=>t>n).length]}
for(let i=0;i<circuits.length;i++){
  field('best'+i,0,30000);
  field('trail'+i,[],0,readTrail);
}
const racing=chapter('追风者','穿环 · 竞速',()=>{
  note('从高空顺次穿过金环。摇杆左右转弯，松开回正。按住疾跑俯冲加速，松手短暂拉升。擦过环心可借风提速。');
  circuits.forEach((c,i)=>{
    const t=purse['best'+i]/1000;
    entry(c.name+'　'+(t?medal(c,t)+' · '+t.toFixed(3)+' 秒':'起飞'),()=>travel(()=>startCircuit(i)),'on');
    note('传说 / 金 / 银　'+c.times.join(' / ')+' 秒');
  });
  note('首次完赛每条路线奖励 15 风币，重飞可追逐最佳残影。');
});
function startCircuit(i){
  const c=circuits[i],best='best'+i,path='trail'+i,ghost=purse[path];
  arrive(c.x,c.z);
  s.y=c.y;s.air=s.glide=true;s.vy=-1.5;pitch=.185;
  if(!flags){
    const g=batch();
    g.ring(0,0,0,1,.026,0xffba38,0,36);
    for(let j=0;j<12;j++){
      const a=j*TAU/12;
      g.rod([cos(a),sin(a),0],[.90*cos(a),.90*sin(a),0],.041,0xfff5bd,.002);
    }
    const geo=g.geometry();
    flags=Array.from({length:8},()=>object(scene,geo));
    const h=batch();
    for(const k of [-1,1])h.face([0,0,-.9],[1.85*k,.14,.51],[.41*k,0,.26],[0,0,.61],0x69ffdf);
    shade=h.mesh(scene);shade.visible=false;
  }
  const gates=c.offset.map((dx,k)=>({x:c.x+dx,y:c.y+.65-1.47*(k+1),z:c.z-14*(k+1)}));
  flags.forEach((m,k)=>{
    const a=gates[k];m.visible=!!a;
    if(a){m.position.set(a.x,a.y,a.z);m.scale.setScalar(c.r)}
  });
  let t=0,k=0,boost=0,energy=0,trace=[],result='';
  function finish(won){
    if(result)return;
    if(won){
      const ms=Math.round(t*1000),record=!purse[best]||purse[best]>ms;
      result=medal(c,ms/1000)+' · '+(ms/1000).toFixed(3)+' 秒';
      if(record){
        result+=purse[best]?' · 新纪录':' · +15';
        exchange({coins:purse[best]?0:15},{[best]:ms,[path]:trace});
      }
      ringBell(2);
    }else result='错过风环';
    shade.visible=false;flags.forEach(m=>m.visible=false);
    message(result);
  }
  return {id:racing,gates,get result(){return result},
    fly(dt,x,dive){
      if(result)return;
      yaw=mix(yaw,clamp(x,-1,1)*.68,1-exp(-6*dt));
      energy=clamp(energy+(dive?1:-.9)*dt,0,1);
      boost=max(0,boost-dt);
      const sink=dive?-4.8:energy>.08?2.25:-1.52;
      pitch=mix(pitch,dive?.34:.17,dt*5);
      return {speed:12+4.1*energy+boost*4.5,sink};
    },
    step(dt){
      if(result)return;
      t+=dt;
      if(!s.glide||t>=25)return finish(false);
      if(t>=trace.length*.1)trace.push([s.x,s.y,s.z].map(v=>Math.round(v*100)/100));
      const a=gates[k];
      if(s.z>a.z)return;
      const off=hypot(s.x-a.x,s.y+.65-a.y);
      if(off>c.r)return finish(false);
      flags[k++].visible=false;boost=off<c.r*.66?1:.58;
      if(k===gates.length)return finish(true);
      sound.cue('stone');
    },
    draw(){
      const j=floor(t*10);
      if(result||!ghost[j+1]){shade.visible=false;return}
      shade.visible=true;
      shade.position.set(...ghost[j].map((v,k)=>mix(v,ghost[j+1][k],t*10-j)));
      shade.position.y+=1.5;
    },
    hud(){
      label('goal',result||'追风　'+k+'/'+gates.length+' · '+t.toFixed(2)+' s');
      if(!result){
        pointTo(gates[k],'风环');label('runLabel','俯冲');label('jumpLabel','重飞');
      }
      if(result)label('jumpLabel','重飞');
      return result?'再飞一次':'';
    },
    jump(){travel(()=>startCircuit(i));return true},
    act(){if(result)travel(()=>startCircuit(i))},
    stop(){flags.forEach(m=>m.visible=false);shade.visible=false}
  };
}
