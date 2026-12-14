const circuits=[
  {name:'晴岬顺风',x:9,z:41,y:37,r:4.9,offset:[0,2,1,-2,0,2,0],times:[6.44,6.95,7.4]},
  {name:'青岚折线',x:8,z:31,y:49,r:4.35,offset:[-2,-6,-8,-4,2,6,3,-2],times:[7.62,8.07,8.7]}
];
let flags,shade,outers;
function readTrail(v){
  return Array.isArray(v)&&v.length<=300&&v.every(p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&abs(n)<200))?v:[];
}
const medals=['传说','金','银','铜'];
function medal(c,t){return medals[c.times.filter(n=>t>n).length]}
for(let i=0;i<circuits.length;i++){
  field('chain'+i,0,8);
  field('best'+i,0,30000);
  field('trail'+i,[],0,readTrail);
}
const racing=chapter('追风者','穿环 · 竞速',()=>{
  note('从高空顺次穿过金环。摇杆左右转弯，松开回正。按住疾跑俯冲加速，松手短暂拉升。擦过环心可借风提速。');
  note('青环是险线。连穿两次蓄满冲刺，按交互释放。首度三连、全连再各奖 12 币。');
  circuits.forEach((c,i)=>{
    const t=purse['best'+i]/1000;
    entry(c.name+'　'+(t?medal(c,t)+' · '+t.toFixed(3)+' 秒':'起飞'),()=>travel(()=>startCircuit(i)),'on');
    note('最高青环连段 '+purse['chain'+i]+'　传说 / 金 / 银　'+c.times.join(' / ')+' 秒');
  });
  note('首次完赛每条路线奖励 15 风币，重飞可追逐最佳残影。');
});
function startCircuit(i,local=false){
  const c=circuits[i],best='best'+i,path='trail'+i,ghost=purse[path];
  if(!local){arrive(c.x,c.z);s.y=c.y}
  else{stopTrail();s.y+=.16;s.energy=1;exhausted=false;s.face=yaw=Math.atan2(c.x-s.x,s.z-c.z);sound.cue('stone')}
  const startX=s.x,startZ=s.z,startY=s.y,span=hypot(c.x-s.x,s.z-c.z);
  let lift=local?1.55:0;
  s.air=s.glide=true;s.vy=-1.5;pitch=.185;
  if(!flags){
    const g=batch();
    g.ring(0,0,0,1,.026,0xffba38,0,36);
    for(let j=0;j<12;j++){
      const a=j*TAU/12;
      g.rod([cos(a),sin(a),0],[.90*cos(a),.90*sin(a),0],.041,0xfff5bd,.002);
    }
    const geo=g.geometry();
    flags=Array.from({length:8},()=>object(scene,geo));
    const arc=batch();
    arc.ring(0,0,0,2.35,.12,0x45ffe9,0,28);
    for(const j of [-1,1])arc.rod([0,2.32*j,0],[0,1.71*j,0],.13,0xfff1c0,.01);
    const side=arc.geometry();
    outers=flags.map(()=>object(scene,side));
    const h=batch();
    for(const k of [-1,1])h.face([0,0,-.9],[1.85*k,.14,.51],[.41*k,0,.26],[0,0,.61],0x69ffdf);
    shade=h.mesh(scene);shade.visible=false;
  }
  const gates=c.offset.map((dx,k)=>({x:c.x+dx,y:c.y+.65-1.47*(k+1),z:c.z-14*(k+1)}));
  const side='chain'+i;
  let chain=0,recordChain=0,stored=0,sprint=0;
  // Keep the short route on the left. Cross inside the two sharp bends on the long one.
  const risky=gates.map((a,k)=>({...a,x:a.x+(c.r+1.67)*(i===0?-1:k<4||k===7?1:-1)}));
  flags.forEach((m,k)=>{
    const r=risky[k];outers[k].visible=!!r;
    if(r)outers[k].position.set(r.x,r.y,r.z);
    const a=gates[k];m.visible=!!a;
    if(a){m.position.set(a.x,a.y,a.z);m.scale.setScalar(c.r)}
  });
  let t=0,k=0,boost=0,energy=0,trace=[],result='',sink=-1.52;
  function finish(won){
    if(result)return;
    if(won){
      const ms=Math.round(t*1000),record=!purse[best]||purse[best]>ms;
      result=medal(c,ms/1000)+' · '+(ms/1000).toFixed(3)+' 秒';
      if(record){
        result+=purse[best]?' · 新纪录':' · +15';
        exchange({coins:purse[best]?0:15},{[best]:ms,[path]:trace});
      }
      if(recordChain>purse[side]){
        const bonus=[3,gates.length].filter(n=>purse[side]<n&&recordChain>=n).length*12;
        exchange({coins:bonus},{[side]:recordChain});
        result+=' · 青环 '+recordChain+(bonus?' +'+bonus:'');
      }
      ringBell(2);
    }else result='错过风环';
    shade.visible=false;flags.concat(outers).forEach(m=>m.visible=false);
    message(result);
  }
  return {id:racing,gates,risky,get chain(){return chain},get result(){return result},
    fly(dt,x,dive){
      if(result)return;
      if(lift>0){
        const phase=1-lift/1.55;
        const rate=(phase<.5?4*phase:4*(1-phase))/1.55;
        yaw=Math.atan2(c.x-startX,startZ-c.z);
        pitch=mix(.07,.185,phase);
        return {speed:span*rate,sink:(c.y-startY)*rate};
      }

      yaw=mix(yaw,clamp(x,-1,1)*.68,1-exp(-6*dt));
      sprint=max(0,sprint-dt);
      energy=clamp(energy+(dive?1:-.9)*dt,0,1);
      boost=max(0,boost-dt);
      sink=mix(sink,dive?-4.8:energy>.08?2.25:-1.52,1-exp(-dt*11));
      pitch=mix(pitch,dive?.34:.17,dt*5);
      return {speed:12+(sprint?5:0)+4.1*energy+boost*4.5,sink,dip:clamp((-sink-1.52)/3.28,0,1),flare:max(0,sink/2.25)};
    },
    step(dt){
      if(result)return;
      if(lift>0){lift=max(0,lift-dt);if(!lift){yaw=0;local=false}return}
      t+=dt;
      if(!s.glide||t>=25)return finish(false);
      if(t>=trace.length*.1)trace.push([s.x,s.y,s.z].map(v=>Math.round(v*100)/100));
      const a=gates[k];
      if(s.z>a.z)return;
      const off=hypot(s.x-a.x,s.y+.65-a.y);
      const risk=hypot(s.x-risky[k].x,s.y+.65-a.y)<=2.35;
      if(!risk&&off>c.r)return finish(false);
      chain=risk?chain+1:0;
      if(risk){recordChain=max(chain,recordChain);if(chain%2===0)stored=1;ringBell(1)}
      outers[k].visible=flags[k++].visible=false;boost=risk?1.25:off<c.r*.66?1:.58;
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
      if(lift>0){label('goal','乘风 · 准备穿环');label('jumpLabel','重飞');return ''}
      label('goal',result||'追风　'+k+'/'+gates.length+' · '+t.toFixed(2)+' s');
      if(!result){
        pointTo(gates[k],chain?'青环 ×'+chain:'风环');label('runLabel','俯冲');label('jumpLabel','重飞');
      }
      if(result)label('jumpLabel','重飞');
      return result?'再飞一次':stored?'冲刺':'';
    },
    jump(){travel(()=>startCircuit(i));return true},
    act(){if(result)travel(()=>startCircuit(i));else if(stored){stored=0;sprint=.94;ringBell(2)}},
    stop(){flags.concat(outers).forEach(m=>m.visible=false);shade.visible=false}
  };
}

// The free wing steers continuously. Camera orbit is a target heading,
// never an instant change to the direction of travel.
function clearSoar(){
  s.windBank=s.gust=0;s.airspeed=10.6;s.roll=s.dip=s.flare=s.brake=s.reserve=0;s.course=null;
}
function soar(dt,x,z,dive){
  if(s.course==null)s.course=s.face;
  const input=abs(x)<.08?0:clamp(x,-1,1);
  s.roll=mix(s.roll,input,1-exp(-dt*7.6));
  yaw+=s.roll*dt*1.91*(1-.25*s.dip);
  s.course=steer(s.course,yaw,dt*(2.72-.76*s.dip));
  const clearance=s.y-max(0,bed(s.x,s.z));
  s.gust=max(0,s.gust-dt);
  if((!trip||trip.relay)&&!s.gust&&clearance<5.4&&clearance>.2&&s.airspeed>9.6)
    s.windBank=min(1,s.windBank+dt*min(1.6,s.airspeed*.135));
  const diving=dive&&clearance>1.7&&!(s.tailwind>0);
  s.brake=mix(s.brake,clamp(-z,0,1),1-exp(-dt*5.3));
  s.dip=mix(s.dip,diving?sstepGL(1.7,5,clearance):0,1-exp(-dt*(diving?5.8:10)));
  // A pull-up can only spend speed earned by actually descending.
  if(diving&&s.vy<0)s.reserve=min(1,s.reserve-dt*s.vy*.18);
  s.flare=mix(s.flare,diving?0:s.reserve,1-exp(-dt*10));
  if(!diving)s.reserve=max(0,s.reserve-dt*.94);
  const target=10.6+9.5*s.dip+max(0,z)*1.4-5.2*s.brake-.63*abs(s.roll);
  s.airspeed=mix(s.airspeed,target,1-exp(-dt*(diving?2.55:s.brake>.3?4.7:1.72)));
}
