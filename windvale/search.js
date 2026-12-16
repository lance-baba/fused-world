// A page has one irreversible milestone per specimen, reveal and stamp.
// Intermediate pages describe the bell prefix or last visited fairy ring.
const finds=[
  {x:37,z:68,title:'风铃坡',flower:'绯羽花',stamp:'逐风羽',ink:0xff633d,box:[0,-3.8],
    hint:'铃下垂着不同数量的羽片。沿坡走近三口铃，从少到多依次敲响。',story:'铜铃的回音一直追着风，越过了整片山谷。'},
  {x:-72,z:54,title:'萤松林',flower:'流金兰',stamp:'萤火种',ink:0xffc32a,box:[-2.88,-4.91],
    hint:'花香会惊起一群萤火。步行穿过它们停留的菌环，跟着走完三处。',story:'踩进最后一个菌环，脚边的星星也醒了。'},
  {x:41,z:12,title:'望月汀',flower:'潮月莲',stamp:'弦月珀',ink:0x5de4ff,box:[-2.64,-3.68],
    hint:'在月晷前等到黄昏。金月转到最上方、两道刻痕相合时按下定格。',story:'一小片夕照留在琥珀里，潮水退去也没有暗下来。'}
];
const trails=[[-2.79,1.48],[2.68,-.14],[.15,-2.85]];
const plumes=[2,3,1];
function readPages(p){
  const pages=finds.map((_,i)=>{
    if(!Array.isArray(p.seek))return 0;
    const n=p.seek?.[i];
    return Number.isInteger(n)&&n>=0&&n<=5&&!(i===2&&n>1&&n<4)?n:0;
  });
  return {seek:pages,stars:pages.every(n=>n===5)&&p.stars!==false};
}
let walkingTo=null;
function expedition(i){
  const a=finds[i];place({x:a.x,z:a.z+1.91});
  pitch=i===1?.32:i===2?.25:.18;followLetter=false;notice=0;hud();
}
function localFind(){
  if(s.swimming||s.air||s.climb||s.vault||guide>=0)return;
  return world.hunts.find(h=>abs(s.x-h.x)<7.5&&abs(s.z-h.z)<8.45&&abs(s.y-bed(s.x,s.z))<.42);
}
function moonAngle(t){return t*TAU/7.4}
function matches(t){return cos(moonAngle(t))>.89}
function clue(h){
  const n=save.seek[h.id],u=s.x-h.x,w=s.z-h.z;
  if(n===5)return;
  if(!n)return hypot(u-.78,w-4)<2.16?'采集 · '+h.flower:null;
  if(n===4)return s.time-h.rise>.86&&hypot(u-h.box[0],w-h.box[1])<2.18?'开启藏宝匣':null;
  if(h.id===0){
    const j=Math.round(u/3)+1;
    if(j>=0&&j<3&&hypot(u-(j-1)*3,w)<1.85)return '敲响 · '+'左中右'[j]+'铃';
  }
  if(h.id===2&&hypot(u,w)<3.4)return !dusk?'等到黄昏':matches(s.time)?'合月 · 定格':'定格月影';
}
function discover(h,n){
  const i=h.id;
  save.seek[i]=n;s.ring=1;
  if(i===1&&n<4)h.move=s.time;
  if(n===4){h.rise=s.time;message('机关已解 · 寻找金色光柱')}
  if(n===5){
    h.opened=s.time;
    if(save.seek.every(v=>v===5)){save.stars=true;message('三章集齐 · 流萤星翼已装备')}
    else message('手记盖章 · '+h.stamp);
  }
  write();
  const p=n>=4?h.treasure:s;
  world.chime.strike({x:p.x,y:p.y,z:p.z,ink:h.ink},s.time);
  ringBell(n>=4?3:n-1);
}
function searchAction(h){
  const n=save.seek[h.id];
  if(!n){
    discover(h,1);
    message(['羽片藏着铃声的顺序','跟随萤火 · 走进菌环','等暮色染上月晷'][h.id]);return;
  }
  if(n===4){discover(h,5);return}
  if(h.id===0){
    const j=Math.round((s.x-h.x)/3)+1;
    h.strikes[j]=s.time;
    if(plumes[j]===n){
      discover(h,n+1);
      if(n<3)message('和声 · '+n+' / 3');
    }else{
      save.seek[0]=1;write();sound.cue('wood');message('和声散了 · 从最少的羽片开始');
    }
  }else if(!dusk){
    dusk=true;label('dusk','切换白昼');message('金月升至顶端时定格');
  }else if(matches(s.time))discover(h,4);
  else{sound.cue('wood');message('月影错开了 · 再等一圈')}
}
function tread(){
  const n=save.seek[1],a=finds[1];
  if(n<1||n>3||s.air||s.swimming||s.climb||s.vault)return;
  const [x,z]=trails[n-1];
  if(hypot(s.x-a.x-x,s.z-a.z-z)<1.06&&abs(s.y-bed(s.x,s.z))<.14){
    discover(world.hunts[1],n+1);
    if(n<3)message('萤火 · '+n+' / 3');
  }
}
function fieldBook(close){
  const book=el('pages'),count=save.seek.filter(n=>n===5).length;
  label('book','旅行图鉴　'+count+' / 3');
  book.replaceChildren();
  fishIndex(book).className="wide";
  for(const [i,h] of finds.entries()){
    const n=save.seek[i],won=n===5;
    const card=document.createElement('section');
    const line=won?h.story:n===4?'宝匣已现，循着金光找一找。':n?h.hint:'在入口附近，寻找一株闪着微光的'+h.flower+'。';
    card.innerHTML='<div class="entry"><canvas width="144" height="144"></canvas><div><b>'+h.title+'</b><br>'+
      (n?'✓ '+h.flower:'未采集')+'　'+(won?'✓ '+h.stamp:n===4?'待开匣':'未盖章')+'</div></div>'+
      (won?'<p>'+line+'</p>':'<details><summary>查看提示</summary><p>'+line+'</p></details>')+
      '<div class="row"><button id="walk'+i+'">'+(walkingTo===h?'取消追踪':'徒步追踪')+'</button>'+
      '<button id="seek'+i+'">'+(won?'重访':'直达')+' · '+h.title+'</button></div>';
    book.appendChild(card);
    el('seek'+i).onclick=()=>{expedition(i);close()};
    el('walk'+i).onclick=()=>{
      stopTrail();followLetter=false;
      walkingTo=walkingTo===h?null:h;
      if(walkingTo)yaw=Math.atan2(h.x-s.x,s.z-h.z);
      close();hud();
    };
    const c=card.querySelector('canvas').getContext('2d');
    c.translate(72,72);c.lineWidth=4;c.strokeStyle=won?'#ffdd87':'#668684';
    c.beginPath();c.arc(0,0,62,0,TAU);c.stroke();
    c.fillStyle=n?'#'+h.ink.toString(16):'#62827e';
    for(let j=0;j<6+i;j++){
      c.rotate(TAU/(6+i));c.beginPath();c.ellipse(0,-25,10+i,20,0,0,TAU);c.fill();
    }
    c.fillStyle=n?'#fff1bf':'#88a087';c.beginPath();c.arc(0,0,11,0,TAU);c.fill();
    if(won){
      c.fillStyle='#ffdd87';c.font='bold 42px serif';c.fillText(['♢','✧','☾'][i],26,56);
    }
  }
  el('wear').hidden=count!==3;
  label('wear',save.stars?'换回原来的翼面':'装备流萤星翼');
  el('wear').onclick=()=>{save.stars=!save.stars;write();fieldBook(close)};
}

// Geometry is authored around real terrain samples. Only the moving parts
// have separate pivots. Their rest transforms are restored on a saved visit.
function wildBloom(g,x,y,z,id,ink,h){
  const tip=y+h;
  g.rod([x,y-.14,z],[x,tip,z],.029,0x39712a,.013,6);
  const petals=6+id;
  for(let j=0;j<petals;j++){
    const a=TAU*j/petals;
    const p=(r,t,w)=>[x+r*cos(a)-w*sin(a),tip+t,z+r*sin(a)+w*cos(a)];
    g.face(p(0,-h*.56,0),p(.13,-h*.4,.078),p(.34,-h*.31,0),p(.18,-h*.48,-.08),j%2?0x529732:0x87bc47,3);
    const bend=.135+.062*cos(j*2);
    const stem=p(.077,.136,0);
    g.rod(p(0,.025,0),stem,.009,gold,.005,5);
    g.orb(...stem,.018,.023,.018,ivory,4,5);
    for(const s of [-1,1]){
      const m=p(.18,.052,0),e=p(.15,.106,s*.102);
      g.face(p(.01,0,0),e,m,null,tint(ink,.82),3);
      const rim=p(.236,bend,s*.077);
      g.face(m,e,rim,null,blend(ink,ivory,.17),3);
      g.face(m,rim,p(.279,bend+.076,0),null,blend(ink,ivory,.37),3);
    }
    g.orb(...p(.075,.11,0),.022,.044,.022,gold,4,5);
  }
  g.orb(x,tip+.06,z,.098,.068,.098,ivory,4);
}
function shrineBox(scene,h){
  const b=batch(),lid=batch(),rays=batch(),badge=batch(),wood=0x682c23;
  b.box(0,.21,0,1.44,.89,.94,wood,0,8);
  b.box(0,.54,0,1.53,.247,1,bronze,0,8);
  b.box(0,.661,0,1.31,.042,.79,0x472033);
  for(const s of [-1,1]){
    for(const y of [.15,.61])b.box(0,y,s*.491,1.52,.073,.069,gold,0,3);
    b.box(s*.52,.36,0,.123,.75,1.027,gold,0,3);
    b.box(s*.52,.36,.515,.064,.41,.02,jade,0,3);
    b.ring(.77*s,.364,-.02,.12,.034,bronze,3,8);
  }
  for(let j=0;j<10;j++){
    const a=PI*j/10,v=a+PI/10;
    const pt=(d,r,u)=>[d,r*sin(u),.483+r*cos(u)];
    lid.face(pt(-.731,.487,a),pt(.731,.487,a),pt(.731,.487,v),pt(-.731,.487,v),j%2?0x197176:jade,8);
    for(const s of [-1,1]){
      lid.face(pt(s*.73,0,0),pt(s*.73,.487,a),pt(s*.73,.487,v),null,wood,8);
      lid.face(pt(.46*s,.501,a),pt(.6*s,.501,a),pt(.6*s,.501,v),pt(.46*s,.501,v),gold,3);
    }
  }
  lid.box(0,0,.482,1.481,.054,1.02,0x482724);
  lid.box(0,.015,.994,.31,.34,.046,gold,0,3);
  lid.orb(0,0,1.04,.091,.119,.044,h.ink,4);
  for(let j=0;j<32;j++){
    const a=j*2.4;
    b.orb(.59*sin(a),.71+.036*sin(j),.317*cos(a*.71),.092,.049,.092,j%3?gold:h.ink,4,5);
    rays.orb(.31*sin(a),j*.141,.31*cos(a),.028,.083,.028,gold,4,4);
  }
  rays.rod([0,.73,0],[0,4.73,0],.055,0xffed83,.004,6,4);
  badge.ring(0,0,0,.32,.042,gold,4,18);
  badge.lathe(0,0,0,[[-.248,0],[0,.18],[.248,0]],6,h.ink,4);
  const chest=b.mesh(scene),hinge=lid.mesh(scene),shine=rays.mesh(scene),gem=badge.mesh(scene);
  const {x,y,z}=h.treasure;
  const block={x,z,r:.678,top:y+1.16,bottom:Infinity};
  barriers.push(block);
  return (n,t,near)=>{
    const u=sstepGL(0,.98,t-h.rise),v=sstepGL(0,.87,t-h.opened);
    const shown=near&&n>=4;
    chest.visible=hinge.visible=shown;
    gem.visible=shown&&n===5;shine.visible=shown&&n===4;
    block.bottom=shown&&u>.35?y-.6:Infinity;
    if(!shown)return;
    const level=y+.113-1.62*(1-u);
    chest.position.set(x,level,z);
    hinge.position.set(x,level+.714,z-.48);
    hinge.rotation.x=n===5?-1.97*v:0;
    shine.position.set(x,level,z);shine.rotation.y=t*1.41;
    gem.position.set(x,level+.67+v*(1.19+.082*sin(3*t)),z);
    gem.rotation.y=t*1.6;
  };
}
function landmarks(scene,site,id){
  const {x,z,ink,box}=site,R=sequence(4312+id),b=batch(),petal=batch(),sparks=batch();
  const at=(u,w,lift=0)=>[x+u,bed(x+u,z+w)+lift,z+w];
  const [tx,ty,tz]=at(...box);
  const h={...site,id,treasure:{x:tx,y:ty,z:tz},move:-10,strikes:[-10,-10,-10],rise:-10,opened:-10};
  const display=shrineBox(scene,h);
  const [px,py,pz]=at(.78,4);
  wildBloom(petal,0,0,0,id,ink,1.04);
  const sample=petal.mesh(scene);
  sample.position.set(px,py,pz);
  for(let j=0;j<7;j++){
    const a=j*2.4;
    wildBloom(b,...at(.78+.429*cos(a),4+.4*sin(a)),id,ink,.41+.22*R());
  }
  for(let j=0;j<26;j++){
    const a=j*2.4,r=.24+.58*R();
    sparks.orb(r*sin(a),R()*.87,r*cos(a),.031,.049,.031,j%2?ivory:gold,4,4);
  }
  const swarm=sparks.mesh(scene);
  const totem=(x,y,z,top)=>{
    const a=top-y;
    b.lathe(x,y,z,[[-.95,.392],[.29,.342],[.395,.24],[a,.163],[a+.39,.193],[a+.67,0]],7,jade,8);
    for(const h of [.42,a-.42,a+.265])b.lathe(x,y+h,z,[[0,.266],[.124,.26]],7,gold,3);
    barriers.push({x,z,r:.235,top:top+.52,bottom:y-.6});
  };
  let animate;
  if(id===0){
    const bells=[],markers=[];
    for(let j=0;j<3;j++){
      const u=(j-1)*3,[a,y,c]=at(u,0),v=y+4.15;
      if(!j)totem(...at(-4.5,0),v);
      totem(...at(u+1.5,0),max(v,at(u+3,0)[1]+4.15));
      b.box(a,v,c,3.47,.229,.42,0x702d23,0,8);
      b.box(a,v+.147,c,3.52,.069,.47,gold,0,3);
      for(const d of [-1,1]){
        b.rod([a+d*1.39,v-.68,c],[a+d*.73,v,c],.101,bronze);
        b.face([a+d*.98,v-.1,c],[a+d*.684,v-.1,c],[a+d*.732,v-1.12,c+.17],[a+d*.98,v-1.34,c+.23],ink,17);
      }
      const g=batch(),light=batch();
      g.ring(0,-.211,0,.178,.04,gold,3,13);
      g.lathe(0,0,0,[[-1.14,.442],[-1.082,.453],[-.99,.34],[-.66,.281],[-.486,.226],[-.364,.082],[-.35,0]],14,bronze,3);
      for(const [a,w] of [[-1.088,.45],[-.72,.304]])g.lathe(0,a,0,[[0,w],[.06,w-.027]],14,gold,3);
      g.rod([0,-1.06,0],[0,-1.45,0],.024,gold);
      for(let k=0;k<plumes[j];k++){
        const offset=.319*(k-(plumes[j]-1)/2);
        g.rod([0,-1.23,0],[offset,-1.49,0],.016,bronze);
        g.face([offset,-1.418,0],[offset+.116,-1.69,.026],[offset,-2.217,.061],[offset-.116,-1.69,0],ivory,4);
        g.rod([offset,-1.48,.02],[offset,-2.048,.06],.018,0xe66027,.004,5);
      }
      const m=g.mesh(scene);m.position.set(a,v,c);bells.push(m);
      light.ring(0,0,0,.226,.041,0xa2ffdc,4,13);
      const ring=light.mesh(scene);ring.position.set(a,v+.382,c);markers.push(ring);
    }
    animate=(n,t,near)=>{
      bells.forEach((m,j)=>{
        m.visible=near;markers[j].visible=near&&n>plumes[j];
        m.rotation.z=.058*sin(t*2+j)+.57*exp(-2*(t-h.strikes[j]))*sin(9*(t-h.strikes[j]));
      });
    };
  }else if(id===1){
    const steps=trails.map(([u,w],k)=>{
      const lit=batch();
      for(let j=0;j<13;j++){
        const a=TAU*j/13,r=1.37+.13*sin(j*9);
        const [x,y,z]=at(u+r*cos(a),w+r*sin(a)),h=.254+.32*R();
        b.lathe(x,y,z,[[-.24,.092],[h,.053]],7,ivory);
        b.lathe(x,y+h,z,[[-.055,0],[0,.194],[.14,.136],[.18,0]],8,j%2?0xcc4830:0xff971e,3);
        b.orb(x+.048,y+h+.146,z+.06,.051,.03,.047,ivory,3,5);
        lit.orb(x,y+h+.25,z,.058,.073,.058,0x85ffe2,4,5);
      }
      return lit.mesh(scene);
    });
    animate=(n,t,near)=>steps.forEach((m,i)=>m.visible=near&&n>i+1);
  }else{
    const y=bed(x,z)+1.955,m=batch();
    for(const d of [-1,1]){
      totem(...at(d*1.98,0),y+.59);
      b.rod([x+d*1.98,y,z],[x+d*1.49,y,z],.096,bronze);
    }
    for(const r of [1.345,1.492])b.ring(x,y,z,r,.067,r>1.4?jade:gold,3,39);
    for(let j=0;j<24;j++){
      const a=TAU*j/24;
      b.rod([x+1.18*sin(a),y+1.18*cos(a),z],[x+1.54*sin(a),y+1.54*cos(a),z],j%6?.025:.074,gold);
    }
    b.ring(x,y+1.001,z,.271,.039,ivory,4,19);
    b.lathe(x,y+1.68,z,[[-.212,0],[0,.143],[.26,0]],6,ink,4);
    m.rod([0,0,0],[0,.97,0],.031,gold,.012,7);
    m.orb(0,0,0,.134,.134,.134,jade,3);
    m.orb(0,1,0,.19,.19,.19,gold,4,12);
    m.orb(.054,-.864,0,.111,.111,.111,ivory,4);
    barriers.push({x,z,r:1.54,hx:1.54,hz:.095,top:y+1.5,bottom:y-2.6});
    const moon=m.mesh(scene);moon.position.set(x,y,z+.058);
    animate=(n,t,near)=>{moon.visible=near;moon.rotation.z=n>=4?0:dusk?-moonAngle(t):PI};
  }
  h.frame=b.mesh(scene);
  h.update=(p,t)=>{
    const near=abs(p.x-x)<29&&abs(p.z-z)<29;
    if(!near&&h.asleep)return;
    h.asleep=!near;
    const n=save.seek[id];
    h.frame.visible=near;sample.visible=near&&!n;
    swarm.visible=near&&(!n||id===1&&n<4);
    if(swarm.visible){
      const origin=[.78,4],start=n>1?trails[n-2]:origin,end=n?trails[n-1]:origin;
      const f=sstepGL(0,.72,t-h.move);
      swarm.position.set(...at(mix(start[0],end[0],f),mix(start[1],end[1],f),.87+.14*sin(3*t)+.7*sin(f*PI)));
      swarm.rotation.y=t*1.46;
    }
    animate(n,t,near);display(n,t,near);
  };
  return h;
}
