// One articulated mesh plus its shadow. Animate local frames, then pack only
// positions and normals into the same lit vertex format as the floatplane.
function makeTraveller(scene,depth,env,shadows){
  const rig=new THREE.Group(),parts=[],indices=[],paint=[];
  function joint(parent,x,y,z){
    const node=new THREE.Group();node.position.set(x,y,z);parent.add(node);return node;
  }
  let outfit=0;
  const ball=new THREE.SphereGeometry(1,12,9),small=new THREE.SphereGeometry(1,8,6);
  function form(node,color,x,y,z,w,h,d,tilt=0,taper=0){
    const src=w+h+d<.24?small:ball,offset=paint.length/4,c=new THREE.Color(color);
    const p=src.attributes.position.array.slice(),n=src.attributes.normal.array.slice();
    const co=Math.cos(tilt),si=Math.sin(tilt);
    for(let i=0;i<p.length;i+=3){
      const r=1+taper*p[i+1],a=p[i]*w*r,b=p[i+1]*h,e=p[i+2]*d*r;
      p[i]=x+a;p[i+1]=y+b*co-e*si;p[i+2]=z+e*co+b*si;
      const u=n[i]/w,v=n[i+1]/h,l=n[i+2]/d,len=Math.hypot(u,v,l);
      n[i]=u/len;n[i+1]=(v*co-l*si)/len;n[i+2]=(l*co+v*si)/len;
      paint.push(c.r,c.g,c.b,0);
    }
    for(const k of src.index.array)indices.push(k+offset);
    parts.push({node,p,n,outfit,offset:offset*3});
  }
  const skin=0xc58961,hair=0x35201c,coat=0xc55c25,trim=0xf0cd88,denim=0x253848,
    leather=0x503327,canvas=0x496562,sole=0x282525;
  const body=joint(rig,0,0,0),head=joint(body,0,.612,0);
  form(rig,denim,0,-.01,0,.177,.132,.124);
  form(body,coat,0,.278,0,.224,.346,.145,0,.12);
  form(body,coat,0,.46,0,.259,.123,.119);
  form(body,coat,0,.093,0,.18,.116,.136);
  form(body,leather,0,.025,0,.18,.046,.133);
  form(body,trim,0,.56,0,.135,.072,.126);
  form(body,skin,0,.61,0,.078,.1,.075);
  form(head,skin,0,.112,-.018,.111,.145,.114,0,.13);
  form(head,hair,0,.145,.035,.122,.151,.103);
  form(head,skin,0,.095,-.127,.02,.029,.021);
  form(head,0x854534,0,.054,-.118,.028,.004,.005);
  form(head,0x49322a,0,.164,-.108,.085,.017,.011);
  outfit=1;
  form(head,0xd6ae6b,0,.218,0,.198,.024,.203,.04);
  form(head,0xbb8c4d,0,.248,0,.139,.091,.151);
  form(head,leather,0,.239,0,.142,.032,.153);
  // Roll-top pack, bedroll and webbing.
  form(body,canvas,0,.294,.181,.169,.236,.103);
  form(body,0x304e50,0,.223,.25,.124,.1,.049);
  form(body,trim,0,.469,.215,.203,.063,.066);
  outfit=2;
  form(head,0x17505c,0,.202,.002,.129,.104,.144);
  form(head,0x163244,0,.123,-.012,.126,.021,.123);
  for(const i of [-1,1]){
    form(head,0x152636,i*.05,.122,-.122,.059,.04,.024);
    form(head,0x599caa,i*.05,.122,-.139,.048,.03,.016);
    form(body,0xd38129,i*.112,.34,.111,.036,.216,.06);
  }
  outfit=0;
  form(body,0xeac999,0,.277,-.143,.006,.246,.006);
  const limbs=[];
  for(const side of [-1,1]){
    const x=side*.106;
    form(head,hair,side*.046,.122,-.122,.011,.008,.006);
    form(head,skin,side*.11,.103,0,.02,.032,.022);
    form(head,hair,side*.089,.189,-.04,.035,.06,.068);
    outfit=1;
    form(body,leather,x,.385,-.087,.023,.166,.044,-.14);
    form(body,leather,x,.398,.243,.019,.147,.04,.22);
    outfit=0;
    const arm=joint(body,side*.21,.491,0),elbow=joint(arm,0,-.301,0);
    form(arm,coat,0,-.132,0,.078,.218,.081,0,.07);
    form(elbow,coat,0,-.084,0,.065,.174,.071,0,.21);
    form(elbow,trim,0,-.212,0,.054,.034,.059);
    form(elbow,skin,0,-.288,0,.043,.083,.052);
    form(elbow,skin,-side*.027,-.28,-.04,.016,.036,.018);
    const hip=joint(rig,x,-.021,0),knee=joint(hip,0,-.418,0),foot=joint(knee,0,-.406,0);
    form(hip,denim,0,-.191,0,.094,.285,.11,0,.12);
    form(knee,denim,0,-.149,0,.076,.246,.081,0,.18);
    form(knee,leather,0,-.349,0,.073,.108,.075);
    form(foot,leather,0,-.01,-.045,.079,.078,.145);
    form(foot,sole,0,-.059,-.049,.083,.038,.15);
    limbs.push({side,arm,elbow,hip,knee,foot});
  }
  const g=new THREE.BufferGeometry(),size=paint.length/4*3;
  const pos=new THREE.BufferAttribute(new Float32Array(size),3),norm=new THREE.BufferAttribute(new Float32Array(size),3);
  g.setAttribute('position',pos);g.setAttribute('normal',norm);
  g.setAttribute('paint',new THREE.Float32BufferAttribute(paint,4));g.setIndex(indices);
  const cloth=outdoorMaterial(env,shadows);
  cloth.fragmentShader=cloth.fragmentShader.replace('(.14+.62*tint.a)','(.012+.08*tint.a)')
    .replace('.04+.08*fresnel','.008+.02*fresnel');
  const mesh=new THREE.Mesh(g,cloth);
  const caster=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,colorWrite:false,
    vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'void main(){gl_FragColor=vec4(0.);}'}));
  scene.add(mesh);depth.add(caster);
  mesh.frustumCulled=caster.frustumCulled=false;
  function pack(swim){
    rig.updateMatrixWorld(true);
    for(const {node,p,n,offset,outfit} of parts){
      if(outfit===(swim?1:2)){pos.array.fill(0,offset,offset+p.length);continue}
      const m=node.matrixWorld.elements;
      for(let i=0;i<p.length;i+=3){
        for(let j=0;j<3;j++){
          pos.array[offset+i+j]=m[j]*p[i]+m[j+4]*p[i+1]+m[j+8]*p[i+2]+m[j+12];
          norm.array[offset+i+j]=m[j]*n[i]+m[j+4]*n[i+1]+m[j+8]*n[i+2];
        }
      }
    }
    pos.needsUpdate=norm.needsUpdate=true;
  }
  function pose(s,dt){
    const t=s.time,phase=s.phase,pace=s.running?1.37:1,m=s.motion;
    const swing=Math.sin(phase)*m,air=s.air?1:0,swim=s.swimming;
    const a=s.pose,seat=a==='垂足',wave=a==='挥手',sit=a==='坐下',squat=a==='蹲下',dance=a==='舞蹈',reach=a==='伸展';
    const kneel=a==='跪坐',rest=a==='躺下',clap=a==='鼓掌',pick=a==='拾取';
    const bob=Math.sin(t*5),dip=seat?.805:rest?.67:kneel?.64:sit?.73:squat||pick?.445:dance?.065*(1+bob):0;
    const follow=1-Math.exp(-dt*13);
    function rot(node,x=0,y=0,z=0){
      node.rotation.x+=(x-node.rotation.x)*follow;
      node.rotation.y+=(y-node.rotation.y)*follow;
      node.rotation.z+=(z-node.rotation.z)*follow;
    }
    const height=swim?-.19+.043*Math.sin(t*3):.94-dip-.052*Math.abs(swing)+.006*Math.sin(t*2);
    rig.position.y+=(height-rig.position.y)*follow;
    rot(rig,swim?(s.diving?-1.48:-.58-.46*m):rest?1.52:0);
    rot(body,swim?0:pick?-1.05:squat?-.55:a==='鞠躬'?-.98:-.09*m+.013*Math.sin(t*2),swing*.15,dance?.21*bob:0);
    rot(head,swim?.58:a==='仰望'?.55:0,a==='张望'?.94*Math.sin(2*t):.08*Math.sin(t),wave?.12:0);
    for(const {side,arm,elbow,hip,knee,foot} of limbs){
      const f=side*swing,cycle=phase+(side<0?Math.PI:0);
      let leg=f*.54*pace,bend=.06+.18*m+Math.max(0,-Math.cos(cycle))*m*(s.running?1.1:.62);
      let shoulder=-f*.59*pace-.16,curl=.29+.82*m*(pace-.5),spread=.11,hand=0;
      if(swim){
        leg=.32*Math.sin(cycle*1.5+t*1.65);bend=.28+.19*Math.cos(cycle*1.5+t*1.65);
        const stroke=t*1.9+phase*.255;
        shoulder=.68+.76*m+.39*Math.cos(stroke);spread=1.07+.46*Math.sin(stroke);
        curl=.36+.31*Math.cos(stroke);hand=-.27;
      }else if(air){
        leg=side>0?.84:-.14;bend=.89;spread=.94;shoulder=.21;
      }else if(rest){
        leg=0;bend=.08;shoulder=.23;spread=.47;
      }else if(kneel){
        leg=1.08;bend=2.69;shoulder=.43;curl=.74;
      }else if(pick){
        leg=1.34;bend=2.36;shoulder=1.38;curl=.15;
      }else if(clap){
        shoulder=1.13;curl=.82;spread=.32;hand=-.98-.28*Math.sin(t*8);
      }else if(seat){
        leg=1.54;bend=1.48+.16*side*Math.sin(t*1.9);shoulder=-.21;curl=.16;spread=.26;
      }else if(sit||squat){
        leg=sit?1.45:1.32;bend=sit?.15:2.36;shoulder=sit?.45:1.02;curl=.68;
      }else if(wave&&side===1){spread=1.78;hand=.95+.45*Math.sin(t*7);curl=.16}
      else if(reach){spread=2.8;curl=.12}
      else if(dance){spread=1.68+side*.84*bob;curl=.65;leg=.33;bend=.57+.34*bob}
      else if(a==='敬礼'&&side===1){spread=1.32;hand=1.97;curl=.36;shoulder=.61}
      const angle=swim||air||!a?leg+.4*bend:leg;
      rot(hip,angle);rot(knee,-bend);rot(foot,swim?-.94:rest||kneel?-.65:bend-angle);
      rot(arm,shoulder,0,spread*side);rot(elbow,curl,0,hand*side);
    }
    pack(swim);
    for(const o of [mesh,caster]){
      o.position.set(s.x,s.y,s.z);o.rotation.y=-s.face;
    }
  }
  return {mesh,pose,shift(dy){rig.position.y+=dy},show(on){mesh.visible=caster.visible=on}};
}

const TRAILHEADS={
  walk:[12,23,0],swim:[12,-62,0],trail:[76,376,0],lakeside:[-270,418.2,2.45],
  lotus:[-265,452,0],reef:[12,-62,0],pier:[138,376.6,0],catwalk:[42.6,39.4,-.07],burrow:[37.62,55.1,-.1],duckling:[75.95,26.25,-.04],
  vineyard:[-114,265,0],shrine:[280,541,0],rampart:[-108,503,Math.PI],
  waterfront:[148,395,-1.46],meadow:[38,48,-.32]
};
function createExplorer({navigation,life,scene,depth,env,shadows,camera,orbit,land,canvas,sound,noise,coast}){
  const $=id=>document.getElementById(id),keys=new Set(),look=new Map();
  const s={active:false},pad=$('pad'),menu=$('poses');
  let sequence=0,until=0,shoulder=0;
  const action=$('nearby');
  function nearby(){
    if(s.swimming||s.air)return '';
    if(s.pose==='垂足')return '起身';
    if(s.y>1.3&&s.z>375.48&&s.z<377.15&&Math.min(Math.abs(s.x-138),Math.abs(s.x-176))<1.15)return '坐看海湾';
    return companion()?'打招呼':'';
  }
  function companion(){
    const sites=s.z<100?life.wildlife.groups:land.regions?.sites;
    if(!sites)return;
    for(const group of sites){
      const site=group.site||group;
      if(Math.hypot(s.x-site.x,s.z-site.z)<(group.site?4.1:5.6)&&
         (s.z>=100||life.enabled.value))return site;
    }
  }
  function interact(){
    const choice=nearby();
    if(!choice)return;
    menu.hidden=true;
    if(choice==='起身'){s.pose='';return}
    if(choice==='坐看海湾'){
      s.pose='垂足';s.face=0;
    }else{
      const site=companion();
      s.face=Math.atan2(site.x-s.x,s.z-site.z);
      if(Math.cos(s.face-s.yaw)<.7)s.yaw=s.face;
      s.pose='挥手';s.greeting=++sequence;until=s.time+2.1;
    }
  }
  action.onclick=interact;
  let boom=0,focus=0,first=false;
  let dive,hero,stick=null,dx=0,dz=0,sprint=false,hold='',zoom=1,elevation=.21;
  function floor(x,z){
    const u=Math.abs(x+8*Math.sin(.055*z)+7*Math.sin(.09*z))-163;
    const v=z-163+12*Math.sin(.037*x)+4*Math.cos(.124*x);
    const rim=Math.hypot(Math.max(0,u),Math.max(0,v))+Math.min(Math.max(u,v),0)-44;
    let h=Math.min(shoreBed(x,z),-.18*rim);
    if(z>=64)h=Math.max(h,land.bed(x,z));
    if(Math.abs(x+265)<28.5&&z>404.5&&z<416.6)h=Math.max(h,2.33);
    if(Math.abs(x+270)<3.5&&z>=416.6&&z<419.5)
      h=Math.max(h,2.38-.285*Math.round((z-416.5)/.44));
    if(Math.abs(x+254)<3.5&&z>419.55&&z<426.45)h=Math.max(h,1.65);
    // Landings and steps use the same centres and treads as the visible mesh.
    if(Math.abs(x+254)<1.4&&z>=416.45&&z<419.55)
      h=Math.max(h,2.26-.16*clamp(Math.round((z-416.51)/.4),0,4));
    if(Math.abs(x-159)<39.5&&Math.abs(z-395)<2.66)h=Math.max(h,2.27);
    if(z>=397.16&&z<402.34&&x>126&&x<190&&Math.abs((x-118)%20-10)<1.55)
      h=Math.max(h,2.35+.183*clamp(Math.round((z-397.48)*2),0,9));
    if(z>375.48&&z<393.25&&(Math.abs(x-138)<1.68||Math.abs(x-176)<1.68))h=Math.max(h,1.395);
    const shrine=Math.max(Math.abs(x-280),Math.abs(z-522));
    if(shrine<5.9)h=Math.max(h,25.155+.224*Math.min(4,Math.floor((5.9-shrine)/.345)));
    if(z<0&&z> -307&&Math.abs(x)<185){
      const k=Math.floor((z+320)/.75)*512+Math.floor((x+192)/.75);
      h=Math.max(h,(coast()[k*4]-80)*.25);
    }
    if(Math.abs(x-76)<3.28&&Math.abs(z-350)<43&&s.y>7)h=Math.max(9.345,h);
    return h;
  }
  function reset(){
    dx=dz=0;stick=null;hold='';look.clear();keys.clear();
    $('knob').style.transform='none';
  }
  function labels(){
    $('pace').textContent=s.swimming?'下潜':sprint?'步行':'奔跑';
    $('rise').textContent=s.swimming?'上浮':'跳跃';
    $('act').textContent=s.swimming?'回岸':'动作';
    menu.hidden=true;
  }
  function start(name){
    reset();sprint=false;zoom=1;elevation=.21;
    if(!hero){
      hero=makeTraveller(scene,depth,env,shadows);
      dive=makeDiveScene(hero.mesh,floor,noise);
    }
    const [x,startZ,yaw]=TRAILHEADS[name];
    // Leave enough room for the caudal fin on tall phones during a turn.
    const z=startZ+(name==='reef'?clamp((.50-camera.aspect)*1.72,0,.18):0);
    perspective(false);
    Object.assign(s,{active:true,greeting:0,x,z,y:10,face:yaw,yaw,vy:0,time:0,phase:0,motion:0,
      air:false,swimming:false,diving:false,depth:0,running:false,pose:''});
    if(['catwalk','burrow','duckling'].includes(name)){
      elevation=.34;zoom=.8;
    }
    if(name==='pier')s.yaw=-.86;
    const bed=floor(x,z);
    s.swimming=bed< -1.25;s.y=s.swimming?0:bed;
    if(name==='reef'||name==='lotus'){s.depth=Math.min(2.6,-bed-.73);perspective(true)}
    hero.show(true);hero.pose(s,1);
    $('travel').hidden=false;$('panelhide').click();labels();update(0);
  }
  function stop(){
    if(!s.active)return;
    reset();s.active=s.diving=s.swimming=false;s.depth=0;
    hero.show(false);$('travel').hidden=true;$('surface').style.opacity=0;
  }
  function perspective(on){
    first=on;
    $('perspective').textContent=on?'跟随':'第一人称';
    $('perspective').setAttribute('aria-pressed',String(on));
    elevation=on?(companion()?.48:.053):.21;
    boom=0;
  }
  $('perspective').onclick=()=>perspective(!first);
  function jump(){
    if(!s.active||s.swimming||s.air)return;
    s.pose='';s.air=true;s.vy=4.45;menu.hidden=true;
    sound.cue('jump');
  }
  for(const name of ['挥手','敬礼','鼓掌','张望','仰望','伸展','鞠躬','蹲下','拾取','坐下','跪坐','躺下','舞蹈','站立']){
    const b=document.createElement('button');b.textContent=name;
    b.onclick=()=>{if(first)perspective(false);s.pose=name==='站立'?'':name;menu.hidden=true};
    menu.appendChild(b);
  }
  $('act').onclick=()=>{if(s.swimming)orbit.setView('walk');else menu.hidden=!menu.hidden};
  $('leave').onclick=()=>orbit.setView('panorama');
  $('pace').onclick=()=>{if(!s.swimming){sprint=!sprint;labels()}};
  $('rise').onclick=jump;
  for(const id of ['pace','rise']){
    const b=$(id);
    b.onpointerdown=e=>{if(s.swimming){hold=id;b.setPointerCapture(e.pointerId)}};
    b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>{if(hold===id)hold=''};
  }
  function steer(e){
    if(e.pointerId!==stick)return;
    const box=pad.getBoundingClientRect(),r=box.width*.32;
    dx=(e.clientX-box.left-box.width/2)/r;dz=(box.top+box.height/2-e.clientY)/r;
    const len=Math.max(1,Math.hypot(dx,dz));dx/=len;dz/=len;
    $('knob').style.transform='translate('+dx*r+'px,'+(-dz*r)+'px)';
  }
  pad.onpointerdown=e=>{stick=e.pointerId;pad.setPointerCapture(stick);steer(e)};
  pad.onpointermove=steer;
  pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=e=>{
    if(e.pointerId===stick){dx=dz=0;stick=null;$('knob').style.transform='none'}
  };
  window.addEventListener('keydown',e=>{
    if(!s.active||e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==='INPUT')return;
    if(e.code==='Escape')return $('leave').click();
    if(e.code==='KeyF'&&!e.repeat)interact();
    if(e.code==='KeyV'&&!e.repeat)perspective(!first);
    if(e.code==='Space'){e.preventDefault();if(!e.repeat)jump()}
    keys.add(e.code);
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',reset);
  document.addEventListener('visibilitychange',reset);
  function distance(){
    const [a,b]=look.values();
    return Math.hypot(a.x-b.x,a.y-b.y);
  }
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel','wheel']){
    canvas.addEventListener(type,e=>{
      if(!s.active)return;
      e.stopImmediatePropagation();
      if(type==='wheel'){e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.001),.65,2);return}
      const k=e.pointerId,prev=look.get(k),p={x:e.clientX,y:e.clientY};
      if(type==='pointerdown'){canvas.setPointerCapture(k);look.set(k,p);menu.hidden=true}
      else if(type==='pointermove'&&prev){
        const pinch=look.size===2?distance():0;
        look.set(k,p);
        if(pinch)zoom=clamp(zoom*pinch/Math.max(1,distance()),.65,2);
        else{s.yaw-=(p.x-prev.x)*.006;elevation=clamp(elevation+(p.y-prev.y)*.004,first?-1.18:-.17,1.05)}
      }else look.delete(k);
    },{capture:true,passive:false});
  }
  function update(dt){
    if(!s.active)return;
    s.time+=dt;
    if(s.greeting&&(s.time>=until||s.pose!=='挥手')){
      if(s.pose==='挥手')s.pose='';
      s.greeting=0;
    }
    const key=k=>+keys.has('Key'+k);
    const x=dx+key('D')-key('A'),z=dz+key('W')-key('S'),len=Math.hypot(x,z);
    const moving=len>.12;
    s.running=!s.swimming&&(sprint||keys.has('ShiftLeft')||keys.has('ShiftRight'));
    const speed=(s.swimming?2.35:s.running?5.7:1.82)*(moving?Math.min(1,len):0);
    const ox=s.x,oz=s.z,oy=s.y;
    if(moving){
      s.pose='';menu.hidden=true;
      const dir=s.yaw+Math.atan2(x,z),diff=dir-s.face;
      s.face+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-dt*14));
      const nx=clamp(s.x+Math.sin(dir)*speed*dt,-585,585),nz=clamp(s.z-Math.cos(dir)*speed*dt,-285,784);
      navigation.move(s,nx,nz,floor);
    }
    if(s.pose==='垂足')s.z+=(375.69-s.z)*(1-Math.exp(-dt*7));
    const travel=s.pose==='垂足'?0:Math.hypot(s.x-ox,s.z-oz);
    const stride=dt?Math.min(1,travel/(dt*(s.running?4.2:1.5))):0;
    s.motion+=(stride-s.motion)*(1-Math.exp(-dt*12));
    const bed=reefBed(s.x,s.z,floor(s.x,s.z)),was=s.swimming;
    s.swimming=bed<(was?-1.05:-1.25)&&s.y<.15;
    if(was!==s.swimming){hold='';labels();s.pose='';sound.cue('splash')}
    if(s.swimming){
      const delta=+(hold==='pace'||!!key('Q'))-+(hold==='rise'||!!key('E'));
      s.depth=clamp(s.depth+delta*dt*1.75,0,Math.min(9,-bed-.73));
      s.y=-s.depth;s.air=false;s.vy=0;
    }else{
      s.depth=0;
      if(s.air||s.y>bed+.23&&!was){
        s.vy-=9.81*dt;s.y+=s.vy*dt;s.air=true;
        if(s.y<=bed){s.air=false;s.vy=0;s.y=bed;sound.cue('step')}
      }else s.y=bed;
    }
    s.diving=s.depth>.48;
    const step=Math.floor(s.phase/Math.PI);
    // Advance from real travel, so pushing a wall cannot trigger footsteps.
    s.phase+=travel*(s.running?2.25:3.69);
    const stone=(Math.abs(s.x-76)<3.3&&bed>8&&Math.abs(s.z-350)<43)||
      (s.z>392&&s.z<402&&s.x>119&&s.x<199)||(s.z>404&&s.z<420&&Math.abs(s.x+265)<29);
    const footfall=s.swimming||bed<0?'water':stone?'stone':bed>.6?'grass':'sand';
    if(!s.air&&Math.floor(s.phase/Math.PI)!==step)sound.cue(footfall);
    // Keep the pelvis continuous when the origin changes from feet to waterline.
    if(was!==s.swimming)hero.shift(oy-s.y);
    hero.pose(s,dt);
    const label=nearby();
    if(action.textContent!==label){action.textContent=label;action.hidden=!label}
    const low=['垂足','躺下','跪坐','坐下'].includes(s.pose);
    const target=s.y+(s.swimming?(first&&!s.diving?.35:0):low?(first?.84:.58):first?1.65:1.04);
    if(!dt||s.diving!==s.submerged||s.air||!boom)focus=target;
    else focus+=(target-focus)*(1-Math.exp(-dt*14));
    s.submerged=s.diving;
    const sin=Math.sin(s.yaw),cos=Math.cos(s.yaw),tilt=Math.cos(elevation);
    if(first){
      camera.position.set(s.x,s.diving?Math.min(-.32,focus):Math.max(.36,focus),s.z);
      camera.lookAt(s.x+sin*tilt,camera.position.y-Math.sin(elevation),s.z-cos*tilt);
    }else{
      const dist=(s.swimming?3.8:4.1)*zoom;
      const vx=-sin*dist*tilt,vz=cos*dist*tilt;
      let cy=focus+dist*Math.sin(elevation);
      if(s.diving)cy=Math.min(-.35,cy+.35);
      else cy=Math.max(s.swimming?.61:.32,cy);
      const free=navigation.clearance(s.x,focus,s.z,vx,cy-focus,vz,dist,floor);
      // Retract immediately, ease back once the obstruction clears.
      boom=!dt||!boom||free<boom?free:boom+(free-boom)*(1-Math.exp(-dt*5));
      const k=Math.max(.025,boom/dist);
      const y=focus+(cy-focus)*k;
      camera.position.set(s.x+vx*k,s.diving?Math.min(-.31,y):Math.max(.27,y),s.z+vz*k);
      // Frame a nearby animal beside the backpack instead of behind it.
      const pet=companion();
      const off=pet&&s.z<100?.35:0;
      shoulder+=(off-shoulder)*(!dt?1:1-Math.exp(-dt*6));
      const slide=shoulder*Math.min(1,boom/3);
      camera.lookAt(s.x+cos*slide,focus,s.z+sin*slide);
    }
    s.cameraDistance=first?0:boom;
    hero.mesh.visible=!first&&boom>.86;
    $('surface').style.opacity=camera.position.y<0?'1':'0';
  }
  return {state:s,start,stop,update,view:()=>s.active&&s.diving?dive(camera,s.time):scene,get active(){return s.active}};
}

// Underwater pass uses the same height samples and character. A small moving
// patch avoids drawing the above-water sky and every building through the sea.
function makeDiveScene(player,floor,noise){
  const scene=new THREE.Scene(),clock={value:0};
  const lakeMode={value:0};
  const mat=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{time:clock,grain:{value:noise},lakeMode},
    vertexShader:`varying vec3 world;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`uniform float time;uniform sampler2D grain;uniform float lakeMode;varying vec3 world;
      ${REEF_LIGHT}
      void main(){
        vec3 ray=world-cameraPosition;
        float r=length(ray);
        vec3 d=ray/r;
        vec3 haze=vec3(.012,.175,.214)*exp(.07*cameraPosition.y);
        vec3 col=lakeMode>.5?haze:seaLight(d,time);
        if(r>19.){
          vec2 p=cameraPosition.xz+d.xz*(-cameraPosition.y)/max(.06,d.y);
          float ripple=texture2D(grain,p*.049+time*.014).r;
          float gleam=texture2D(grain,p*.128-time*.007).g;
          float windowLight=smoothstep(.45,.88,d.y+.27*(ripple-.5));
          float shaft=pow(max(0.,dot(d,normalize(vec3(.4,1.,-.33)))),12.);
          col+=vec3(.26,.68,.68)*windowLight*(.28+gleam*.78)+vec3(.51,.79,.69)*shaft*ripple;
          col+=vec3(.035,.1,.083)*smoothstep(-.06,.45,d.y)*gleam;
          if(lakeMode<.5){
            float ocean=smoothstep(.51,.78,d.y+.24*(ripple-.5)+.08*(gleam-.5));
            // Stretch a moving caustic field along the sun direction.
            vec2 proj=d.xz-d.y*vec2(.385,-1.123);
            vec2 uv=proj/max(.14,length(proj));
            vec3 streak=texture2D(grain,uv*.36+time*.003).rgb;
            float visible=pow(max(0.,dot(d,normalize(vec3(.25,.65,-.73)))),3.);
            float shafts=visible*dot(streak,vec3(.68,.83,.41));
            col=seaLight(d,time)*(.55+.48*streak.r+.25*shafts);
            col+=vec3(.076,.32,.315)*pow(shafts,2.)*(.52+ripple);
            col+=vec3(.17,.72,.78)*ocean*(.13+gleam*gleam*1.82);
          }
        }else{
          vec2 p=world.xz;
          vec4 n=texture2D(grain,p*.031);
          vec4 grit=texture2D(grain,p*.44);
          float reef=smoothstep(.4,.63,n.r*.76+grit.r*.24);
          vec3 sand=mix(vec3(.38,.43,.27),vec3(.035,.118,.095),reef);
          vec2 uv=p*.074+vec2(time*.012,-time*.015)+n.gb*.041;
          float a=texture2D(grain,uv).b,b=texture2D(grain,uv.yx*1.24-time*.012).b;
          float caustic=1.-smoothstep(0.,.135,abs(a+b-1.));
          col=mix(sand*(.44+.67*grit.g+caustic*.65)*vec3(.51,.97,1.),haze,smoothstep(2.,15.,r));
          if(lakeMode<.5)col=throughWater(sand*vec3(.35,.83,.98)*(.49+grit.g*.47+caustic*.88),world,time);
        }
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const dome=new THREE.Mesh(new THREE.SphereGeometry(24,24,16),mat);
  const grid=new THREE.PlaneGeometry(36,36,48,48);
  grid.rotateX(-Math.PI/2);
  const bottom=new THREE.Mesh(grid,mat),p=grid.attributes.position;
  bottom.frustumCulled=false;
  const swimmer=new THREE.Mesh(player.geometry,player.material);
  swimmer.frustumCulled=false;
  scene.add(dome,bottom,swimmer);
  const schools=new Map();
  let current,garden,lens;
  const colors=[],idx=[],sphere=new THREE.SphereGeometry(1,8,5);
  const verts=sphere.attributes.position.array;
  function piece(tint){
    const base=colors.length/4,c=new THREE.Color(tint);
    for(const k of sphere.index.array)idx.push(k+base);
    for(let j=0;j<verts.length;j+=3)colors.push(c.r,c.g,c.b,.38);
    return base*3;
  }
  const bubbles=Array.from({length:14},()=>piece(0xbfe4ed));
  const shoal=new THREE.BufferGeometry(),xyz=new THREE.BufferAttribute(new Float32Array(colors.length/4*3),3);
  shoal.setAttribute('position',xyz);
  shoal.setAttribute('normal',new THREE.Float32BufferAttribute(Array.from({length:colors.length/4},()=>[0,.87,.49]).flat(),3));
  shoal.setAttribute('paint',new THREE.Float32BufferAttribute(colors,4));shoal.setIndex(idx);
  const foam=new THREE.Mesh(shoal,player.material);foam.frustumCulled=false;scene.add(foam);
  function oval(k,x,y,z,w,h,d){
    for(let i=0;i<verts.length;i+=3){
      xyz.array[k+i]=x+w*verts[i];xyz.array[k+i+1]=y+h*verts[i+1];xyz.array[k+i+2]=z+d*verts[i+2];
    }
  }
  const fishBed=(x,z)=>reefBed(x,z,floor(x,z));
  return function(camera,t){
    clock.value=t;dome.position.copy(camera.position);
    swimmer.visible=player.visible;
    swimmer.position.copy(player.position);swimmer.rotation.copy(player.rotation);
    const x=Math.round(camera.position.x),z=Math.round(camera.position.z);
    if(bottom.position.x!==x||bottom.position.z!==z||!p.version){
      bottom.position.set(x,0,z);
      for(let i=0;i<p.count;i++)p.setY(i,floor(x+p.getX(i),z+p.getZ(i)));
      p.needsUpdate=true;
    }
    const distance=Math.hypot(camera.position.x-12,camera.position.z+62.55);
    if(!garden&&distance<17)garden=coralGarden(scene,clock,noise,floor);
    if(garden)garden(t,camera,player,distance);
    if(distance<1.25&&!lens)lens=reefLens();
    scene.lens=!player.visible&&distance<1.25?lens:null;
    const head=player.rotation.y;
    const lake=Math.hypot(.6*(player.position.x+265),player.position.z-467)<47||
      Math.hypot(.83*(player.position.x-273),player.position.z-678)<58;
    lakeMode.value=lake?1:0;
    if(!schools.has(lake)){
      const types=lake?LAKE_FISH:SEA_FISH.slice(0,24);
      const motion=fishMotion(types,true);
      const mesh=new THREE.Mesh(fishGeometry(types,true),motion.skin);
      mesh.frustumCulled=false;scene.add(mesh);
      schools.set(lake,{mesh,motion});
    }
    if(current)current.mesh.visible=false;
    current=schools.get(lake);current.mesh.visible=true;
    current.motion.update(t,null,player,fishBed);
    foam.visible=player.visible;
    if(!foam.visible)return scene;
    for(let i=0;i<bubbles.length;i++){
      const k=(t*.61+i*.167)%1,r=.009+.012*k;
      const y=player.position.y+.11+k*2.3;
      oval(bubbles[i],player.position.x-.67*Math.sin(head)+.07*Math.sin(i*4+t),y,
        player.position.z-.67*Math.cos(head)+.08*Math.cos(i),r,y<0?r:0,r);
    }
    xyz.needsUpdate=true;
    return scene;
  };
}
