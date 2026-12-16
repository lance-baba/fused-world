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
  field('lines'+i,0,7);field('style'+i);field('shadow'+i,[],0,readTrail);
  field('chain'+i,0,8);
  field('best'+i,0,30000);
  field('trail'+i,[],0,readTrail);
}
field('trimWing',0,2);
function fieldRibbon(text){
  const b=el('bite');b.classList.add('route');b.hidden=false;b.dataset.rush=0;
  if(b.textContent!==text)b.textContent=text;
}
function foldRibbon(){const b=el('bite');b.hidden=true;b.classList.remove('route')}
function wingMarks(i){
  return ['完赛','三青','四心'].map((v,j)=>(purse['lines'+i]&1<<j?'●':'○')+v).join(' ');
}
const racing=chapter('追风者','穿环 · 竞速',()=>{
  note('从高空顺次穿过金环。摇杆左右转弯，松开回正。按住疾跑俯冲加速，松手短暂拉升。擦过环心可借风提速。');
  note('青环是险线。连穿两次蓄满冲刺，按交互释放。首度三连、全连再各奖 12 币。');
  circuits.forEach((c,i)=>{
    const t=purse['best'+i]/1000;
    entry(c.name+'　'+(t?medal(c,t)+' · '+t.toFixed(3)+' 秒':'起飞'),()=>travel(()=>startCircuit(i)),'on');
    entry('逐风 · '+c.name+'　'+purse['style'+i]+' 分',()=>travel(()=>startCircuit(i,false,true)));
    note(wingMarks(i)+' · 完成六环、穿三个青环、四次命中环心。');
    note('最高青环连段 '+purse['chain'+i]+'　传说 / 金 / 银　'+c.times.join(' / ')+' 秒');
  });
  note('逐风赛 · 箭头是吹向。金环 60 分，青环 110，穿环心得 50 额外分。连续穿环每段多 20%。漏环只清未存分。存分换冲刺，留到最后则自动入账。穿六环才结算，10 秒内每快一秒加 75 分。每枚新标记奖 9 币。');
  note('野外掠地蓄风，满后可选择拔高或平冲。逐风完赛解锁长翼，三青或四心解锁短翼。仅改变自由滑翔。');
  const marks=purse.lines0|purse.lines1;
  ['标准翼','长翼 · 滑得远，转向慢','短翼 · 急弯快，掉高多'].forEach((v,j)=>{
    if(!j||marks&(j===1?1:6))entry(v,()=>trade({},'已调整翼面',{trimWing:j}),j===purse.trimWing?'on':'');
  });
  note('计时赛首次完赛每条路线奖励 15 风币，重飞可追逐最佳残影。');
});
// Openwork feather vanes face the incoming wing. Both lanes keep their
// original clear radius and share one geometry per colour.
function windPortal(blue){
  const g=batch(),r=blue?2.35:1;
  const gilt=blue?0x72eedd:0xffbb43,pale=blue?0xbbfff8:0xffedaa;
  const pt=(a,d,z=0)=>[r*d*cos(a),r*d*sin(a),r*z];
  for(let i=0;i<48;i++){
    const a=i*TAU/48,b=a+TAU/48;
    if(i%12<10){
      const k=i%12;
      const w=.037+.043*sin(k*PI/10);
      g.face(pt(a+.12,1),pt(b+.12,1),pt(b+.12,1+w),pt(a+.12,1+w),gilt,4);
      g.face(pt(a+.12,1+w),pt(b+.12,1+w),pt(b+.12,1+w,.038),pt(a+.12,1+w,.038),0x946034,17);
    }
    if(i%3)g.face(pt(a,.962),pt(b,.962),pt(b,.973),pt(a,.973),pale,4);
    if(i%12===0){
      const v=pt(a,1.04,.1);
      for(const side of [-1,1]){
        const k=pt(a+side*.072,1.04);
        g.face(pt(a,.9),k,v,null,pale,4);
        g.face(v,k,pt(a,1.23),null,gilt,4);
      }
    }
  }
  for(const d of [-1,1]){
    const w=(x,y,z)=>[d*x*r,y*r,z*r];
    for(let j=0;j<5;j++){
      const a=w(1.02,-.22+.085*j,.01),tip=w(1.17+.067*j,.041*j+.022*j*j,.03);
      const spine=w(1.13+.028*j,-.15+.094*j,.08);
      g.face(a,spine,tip,w(1.02,-.135+.085*j,0),j%2?pale:gilt,4);
      g.face(a,w(1.1,-.18+.081*j,.02),spine,null,0x268881,17);
    }
    for(let j=0;j<3;j++){
      const x=.71+j*.087,y=-.74+.095*j;
      g.face(w(x,y,0),w(x+.043,y+.042,0),w(x+.05,y-.16,.02),w(x-.018,y-.29+j*.06,.05),j===1?gilt:pale,4);
    }
  }
  return g.geometry();
}
function startCircuit(i,local=false,style=false){
  const c=circuits[i],best='best'+i,path=(style?'shadow':'trail')+i,ghost=purse[path];
  if(!local){arrive(c.x,c.z);s.y=c.y}
  else{stopTrail();s.y+=.16;s.energy=1;exhausted=false;s.face=yaw=Math.atan2(c.x-s.x,s.z-c.z);sound.cue('stone')}
  const startX=s.x,startZ=s.z,startY=s.y,span=hypot(c.x-s.x,s.z-c.z);
  let lift=local?1.55:0;
  s.air=s.glide=true;s.vy=-1.5;pitch=.185;
  if(!flags){
    const geo=windPortal(false),side=windPortal(true);
    flags=Array.from({length:8},()=>object(scene,geo));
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
  const winds=i?[1,-1,-1,1,1,-1,1,-1]:[0,-1,1,1,-1,0,-1];
  if(style)for(const [j,a] of risky.entries()){
    // Side lines have a lower entry. Pull up after a dive to rejoin gold.
    a.x=gates[j].x+(c.r+1.63)*((j<3||j===6)?-1:1);
    a.y-=j%3===1?1.66:.82;
  }
  flags.forEach((m,k)=>{
    const r=risky[k];outers[k].visible=!!r;
    if(r)outers[k].position.set(r.x,r.y,r.z);
    const a=gates[k];m.visible=!!a;
    if(a){m.position.set(a.x,a.y,a.z);m.scale.setScalar(c.r)}
  });
  let t=0,k=0,boost=0,energy=0,trace=[],result='',sink=-1.52;
  let points=0,pot=0,multi=0,hits=0,blue=0,core=0,sign='',until=0;
  function collect(){
    if(!pot)return;
    points+=pot;pot=multi=0;stored=1;sound.cue('wood');
  }
  function finish(won){
    if(result)return;
    if(style){
      if(won&&hits>=6){
        collect();
        const score=points+max(0,Math.round((10-t)*75));
        const k='lines'+i,key='style'+i,marks=1|(blue>=3?2:0)|(core>=4?4:0);
        const bonus=[1,2,4].filter(n=>marks&n&&!(purse[k]&n)).length*9;
        result=score+' 分 · '+blue+' 青 '+core+' 心'+(score>purse[key]?' · 新高':'');
        exchange({coins:bonus},{[k]:purse[k]|marks,...(score>purse[key]?{[key]:score,[path]:trace}:{})});
        ringBell(2);
      }else result='只穿过 '+hits+' 环 · 需六环';
    }else if(won){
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
  return {id:racing,gates,risky,timed:true,get pending(){return pot},get banked(){return points},get passed(){return hits},
    alt(){
      if(style&&!result&&pot)return ['存 '+pot+' 分'+(stored?'':' · 蓄冲刺'),collect];
      if(result)return [style?'改飞竞速':'挑战逐风',()=>travel(()=>startCircuit(i,false,!style))];
    },get chain(){return chain},get result(){return result},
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
      return {drift:style?winds[k]*2.1:0,speed:12+(sprint?5:0)+4.1*energy+boost*4.5,sink,dip:clamp((-sink-1.52)/3.28,0,1),flare:max(0,sink/2.25)};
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
      const edge=hypot(s.x-risky[k].x,s.y+.65-risky[k].y),risk=edge<=2.35;
      if(style){
        if(!risk&&off>c.r){
          sign='漏环 −'+pot;multi=pot=boost=0;sound.cue('grass');
        }else{
          hits++;if(risk)blue++;
          const center=risk?edge<=1.14:off<=1.72;
          if(center)core++;
          const gain=Math.round(((risk?110:60)+(center?50:0))*(1+.2*multi++));
          pot+=gain;sign=(risk?'青':'金')+(center?'心':'环')+' +'+gain;
          boost=center?1:.54;ringBell(risk?2:1);
        }
        until=t+.65;
        outers[k].visible=flags[k++].visible=false;
        if(k===gates.length)finish(true);
        return;
      }
      if(!risk&&off>c.r)return finish(false);
      chain=risk?chain+1:0;
      if(risk){recordChain=max(chain,recordChain);if(chain%2===0)stored=1;ringBell(1)}
      outers[k].visible=flags[k++].visible=false;boost=risk?1.25:off<c.r*.66?1:.58;
      if(k===gates.length)return finish(true);
      sound.cue('stone');
    },
    draw(){
      for(let n=k;n<gates.length;n++){
        const wave=sin(2.21*t+n*1.74);
        flags[n].rotation.z=.065*wave;outers[n].rotation.z=-.097*wave;
      }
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
      if(style){
        if(result)fieldRibbon(wingMarks(i));
        else{
          const wind=w=>w>0?'→':w<0?'←':'平';
          label('goal',hits+' 环 · 已存 '+points);
          pointTo(gates[k],'第 '+(k+1)+' 环');
          fieldRibbon((until>t?sign:'连穿 ×'+multi)+'　风 '+wind(winds[k])+(k+1<winds.length?' / 下环 '+wind(winds[k+1]):''));
        }
      }
      if(result)label('jumpLabel','重飞');
      return result?'再飞一次':stored?'冲刺':'';
    },
    jump(){travel(()=>startCircuit(i,false,style));return true},
    act(){if(result)travel(()=>startCircuit(i,false,style));else if(stored){stored=0;sprint=.94;ringBell(2)}},
    stop(){if(style)foldRibbon();flags.concat(outers).forEach(m=>m.visible=false);shade.visible=false}
  };
}

// The free wing steers continuously. Camera orbit is a target heading,
// never an instant change to the direction of travel.
function clearSoar(){
  s.jet=s.windBank=s.gust=0;s.airspeed=10.6;s.steerInput=s.roll=s.dip=s.flare=s.brake=s.reserve=0;s.course=null;
}
function soar(dt,x,z,dive){
  if(s.course==null)s.course=s.face;
  const input=abs(x)<.08?0:clamp(x,-1,1);
  s.steerInput=mix(s.steerInput,input,1-exp(-dt*9));
  s.jet=max(0,s.jet-dt);
  yaw+=s.steerInput*dt*[1.91,1.59,2.48][purse.trimWing]*(1-.25*s.dip);
  const error=Math.atan2(sin(yaw-s.course),cos(yaw-s.course));
  const limit=[2.72,2.2,4.1][purse.trimWing]-.76*s.dip;
  const turn=clamp(error*(1-exp(-dt*6.6)),-limit*dt,limit*dt);
  s.course+=turn;
  s.roll=mix(s.roll,clamp(turn/(dt*limit),-1,1),1-exp(-dt*8));
  const clearance=s.y-max(0,bed(s.x,s.z));
  s.gust=max(0,s.gust-dt);
  if((!trip||trip.relay)&&!s.gust&&!s.jet&&clearance<5.4&&clearance>.2&&s.airspeed>9.6)
    s.windBank=min(1,s.windBank+dt*(palGift(3)&&!trip?1.4:1)*min(1.6,s.airspeed*.135));
  const diving=dive&&clearance>1.7&&!(s.tailwind>0);
  s.brake=mix(s.brake,clamp(-z,0,1),1-exp(-dt*5.3));
  s.dip=mix(s.dip,diving?sstepGL(1.7,5,clearance):0,1-exp(-dt*(diving?5.8:10)));
  // A pull-up can only spend speed earned by actually descending.
  if(diving&&s.vy<0)s.reserve=min(1,s.reserve-dt*s.vy*.18);
  s.flare=mix(s.flare,diving?0:s.reserve,1-exp(-dt*10));
  if(!diving)s.reserve=max(0,s.reserve-dt*.94);
  const target=10.6+(s.jet?11:0)+9.5*s.dip+max(0,z)*1.4-5.2*s.brake-.63*abs(s.roll);
  s.airspeed=mix(s.airspeed,target,1-exp(-dt*(diving?2.55:s.brake>.3?4.7:1.72)));
}
