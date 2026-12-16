// Paired flight muscles, folded primaries and a colour break at the neck.
// The brood and its six little ripple patches each use one draw.
function dabblers(scene){
  const rig=animalRig(scene),waves=animalRig(scene);
  const family=[];
  for(let i=0;i<6;i++){
    const drake=i===1,small=i>1;
    const coat=drake?0xa9a799:small?0xffc55a:0xb66b37;
    const headInk=drake?0x10675b:small?0xffd871:0xbf773e;
    const crown=drake?0x164844:small?0x9f552b:0x673822;
    const bill=drake?0xffb72b:small?0xef8127:0xda792b;
    const size=small?.41+.035*(i%3):drake?1.14:1;
    const body=rig.part(rig.root,0,0,0,b=>{
      b.orb(0,.046,0,.194,.181,.346,coat,3,12);
      b.orb(0,.089,-.184,.176,.175,.182,drake?0x923c23:small?0xffe391:0xd99751,3,10);
      b.orb(0,.096,.161,.17,.136,.241,small?0xed9e3e:0x67473a,3,9);
      for(const side of [-1,1]){
        b.orb(.128*side,.107,.054,.079,.105,.239,small?0xf8b13d:drake?0x696466:0x804931,3,9);
        if(!small){
          const pt=(a,y,z)=>[side*a,y,z];
          for(let j=0;j<6;j++){
            const h=.102+j*.016,u=.211-j*j*.00097;
            const ink=[ivory,0x204783,0x2669a8,ivory,0xb88457,0x845338][j];
            b.face(pt(u,h,.005),pt(u,h+.017,.012),pt(u-.024,h+.023,.179),pt(u-.06,h+.028,.26),ink,3);
          }
          for(let j=0;j<4;j++)b.rod(pt(.1,.105,.202),pt(.039+j*.022,.239-j*.017,.487-j*.025),
            .044,j%2?0x252639:0x3c3d4e,.008,5,3);
        }
      }
    });
    const neck=rig.part(body,0,.156,-.18,b=>{
      const y=small?.15:.214;
      b.lathe(0,0,0,[[-.056,.109],[.066,.096],[y,.084,.091,0,-.044]],10,headInk,3);
      if(drake)b.lathe(0,0,0,[[.056,.106],[.084,.098]],12,ivory,3);
      b.orb(0,y,-.058,.132,.132,.138,headInk,3,12);
      b.orb(0,y+.066,-.058,.127,.085,.132,crown,3,12);
      if(!drake)b.orb(0,y-.029,-.095,.115,.085,.106,small?0xffe395:0xf1bc76,3,10);
      for(const s of [-1,1]){
        if(!drake)b.rod([s*.108,y+.016,-.113],[s*.09,y+.006,.031],.024,crown,.009,5,3);
        b.orb(s*.104,y+.011,-.142,.021,.022,.019,0x211a24,3,8);
        b.orb(s*.114,y+.018,-.154,.005,.006,.006,ivory,4,5);
      }
      b.orb(0,y-.048,-.221,.077,.031,.109,bill,3,10);
      b.orb(0,y-.065,-.228,.069,.016,.097,0xb55422,3,9);
      for(const s of [-1,1])b.orb(.029*s,y-.024,-.244,.006,.004,.009,0x703525,3,5);
    });
    const wake=waves.part(waves.root,0,0,0,b=>{
      const pt=(x,z)=>b.point(x*1.14,.014,z,[x,z,i*.72]);
      b.quad(pt(-1,-.61),pt(1,-.61),pt(1,1.89),pt(-1,1.89));
    });
    body.scale.setScalar(size);
    family.push({body,neck,wake,size,title:small?'雏鸭':drake?'绿头公鸭':'母鸭',x:0,y:0,z:0});
  }
  const ducks=rig.finish(13),rings=waves.finish(13,false);
  rings.mesh.material=material('paddles',{transparent:true,depthWrite:false,forceSinglePass:true});
  rings.mesh.renderOrder=2;
  const spacing=[0,.345,.219,.387,.555,.723];
  let angle=.14,alarm=0,dx=0,dz=0,speed=.17,last=-1,quiet=0,gather=0;
  function update(p,t,dt,rain){
    const d=hypot(p.x-1,p.z+1.9,p.y);
    ducks.mesh.visible=rings.mesh.visible=d<56;
    if(d>=56){last=-1;return}
    if(last>=0&&d>25&&t-last<.083)return;
    const step=min(.14,last<0?dt:t-last);last=t;
    const close=family.find(a=>a.ready&&hypot(a.x-p.x,a.z-p.z,p.y)<(p.swimming?3.65:2.34));
    if(close)alarm=2.54;
    alarm=max(0,alarm-step);
    const shelter=rain>.46&&!alarm;
    const night=uniforms.evening.value>.62&&!alarm&&!shelter;
    quiet=alarm||shelter||night?0:(quiet+step)%15;
    const feeding=quiet>5&&quiet<10.8;
    // Keep the safe swimming corridor. Pull the brood into two staggered
    // files at dusk, with one adult awake while the other tucks its bill.
    gather=mix(gather,night?1:0,1-exp(-step*(night?.84:1.87)));
    const target=alarm?.43:shelter?-.42*Math.atan2(sin(angle),cos(angle)):
      night?.024:feeding?.041:.157+.045*sin(t*.46);
    speed+=(clamp(target,-.29,.44)-speed)*(1-exp(-step*2.8));
    angle+=step*speed;
    const away=close?bearing(p,family[0]):0;
    const f=1-exp(-step*(close?1.93:.74));
    dx+=((close?1.6*sin(away):0)-dx)*f;
    dz+=((close?min(.29,-1.9*cos(away)):0)-dz)*f;
    for(let i=0;i<family.length;i++){
      const a=family[i],small=i>1,delay=spacing[i];
      const u=angle-delay*(1-.09*rain)*(1-.17*gather);
      const offset=i===1?-1.37:small?mix(.29*sin(i*3.87+t*.67),i%2?.33:-.33,gather):0;
      const x=1+(5.28+offset)*sin(u)+dx,z=-2+(3.26+offset)*cos(u)+dz;
      const dir=!a.ready?PI/2-u:hypot(x-a.x,z-a.z)>.095*step?Math.atan2(x-a.x,a.z-z):a.face;
      a.face=a.ready?steer(a.face,dir,step*3.7):dir;
      a.x=x;a.z=z;a.ready=true;a.mode=alarm?'flee':shelter?'shelter':'paddle';
      const bob=.014*sin(3.54*t+i*1.83)+.008*sin(5.31*t+z);
      const guard=i===floor(t/7)%2;
      const nap=night&&!guard;
      a.rest=mix(a.rest||0,nap?1:0,1-exp(-step*(nap?2.4:6)));
      a.activity=night?nap?'rest':'sentry':feeding?guard?'sentry':'feed':null;
      const dip=alarm||night||feeding&&guard?0:feeding?sstepGL(-.46,.82,sin(t*2.93+i*1.86)):sstepGL(.81,.997,sin(t*.94+i*1.22));
      a.dip=dip;
      a.body.position.set(x,bob,z);a.body.rotation.set(-.42*dip+.032*sin(5*t+i),-a.face,.046*sin(3*t+i),'YXZ');
      a.neck.rotation.set(-.98*dip+.073*cos(6*t+i),.254*sin(2.5*t+i),0,a.rest>.001?'YXZ':'XYZ');
      a.neck.rotation.y=mix(a.neck.rotation.y,(i%2?1:-1)*2.43,a.rest);
      a.neck.rotation.x-=.91*a.rest;
      a.neck.position.z=-.18+.105*a.rest;
      if(a.activity==='sentry')a.neck.rotation.y+=.69*sin(t*1.48);
      a.wake.position.set(x,0,z);a.wake.rotation.y=-a.face;
      a.wake.scale.set(a.size,1,a.size*(.75+min(.68,abs(speed)*2)));
    }
    ducks.skin();rings.skin();
  }
  return {family,mesh:ducks.mesh,update};
}

// Two staggered skeins cross at different altitudes. A travelling beat
// passes from shoulder to wrist, with long holds between strokes.
function seabirds(scene){
  const {root,part,finish}=animalRig(scene);
  const birds=[];
  for(let i=0;i<14;i++){
    const j=i%7,k=Math.ceil(j/2),side=j%2?1:-1;
    const swift=i>=4&&i<7,kite=i>=12;
    const white=swift?0x243654:kite?0xa45628:0xfff8dc,slate=0x303041,grey=swift?white:kite?0x693b24:0xc2d5db;
    const body=part(root,0,0,0,b=>{
      b.orb(0,0,0,.109,.114,.315,white,3,8);
      if(swift)b.orb(0,-.043,-.065,.1,.086,.191,ivory,3,7);
      b.orb(0,.041,-.242,.095,.094,.118,white,3,8);
      b.rod([0,.036,-.322],[0,.021,swift?-.383:-.492],.034,0xff9d26,.003,6,3);
      for(const s of [-1,1]){
        b.orb(.082*s,.057,-.295,.013,.013,.014,0x242639,3,5);
        b.face([0,.034,.067],[s*.093,.01,.18],[s*.164,.046,swift?.82:kite?.61:.508],[0,.027,swift?.28:.393],white,3);
      }
    });
    const wings=[-1,1].map(s=>{
      const arm=part(body,s*.066,.031,-.01,b=>{
        const p=(x,y,z)=>[s*x,y,z];
        b.face(p(0,0,-.092),p(.52,.085,-.17),p(.56,.082,.043),p(.031,.06,.09),grey,3);
        for(let n=0;n<6;n++){
          const a=.089*n;
          b.face(p(a,.038+a*.084,.008),p(a+.103,.05+a*.08,-.018),p(a+.134,.029+a*.069,.227-a*.18),
            p(a+.026,.02+a*.084,.241-a*.18),n%2?white:swift||kite?grey:0xe8ece1,3);
        }
      });
      const hand=part(arm,s*.515,.081,-.064,b=>{
        const p=(x,y,z)=>[s*x,y,z];
        b.face(p(-.035,0,-.105),p(.378,-.044,.027),p(.431,-.072,.189),p(.016,-.03,.211),grey,3);
        for(let n=0;n<6;n++){
          const a=1-n*.145;
          b.face(p(.231*a,-.026,-.06+.17*(1-a)),p(.33*a,-.033,.022+.15*(1-a)),
            p(.67*a,-.138*a,.347-.081*(1-a)),p(.561*a,-.112*a,.319),n<4?slate:grey,3);
        }
      });
      return {arm,hand,s};
    });
    body.scale.setScalar(swift?.46:kite?1.27:i>=7?1.42:1);
    birds.push({body,wings,i,j,k,side,swift,kite,title:swift?'家燕':kite?'赤鸢':'海鸥',size:body.scale.x,avoid:0,x:0,y:0,z:0});
  }
  const {mesh,skin}=finish(157);
  mesh.position.set(0,0,-17);
  let last=-1;
  function update(p,t,dt,rain){
    const high=hypot(p.x,p.z+17)>54;
    if(high&&last>=0&&t-last<.057)return;
    const elapsed=last<0?dt:t-last;last=t;
    for(const a of birds){
      const {i,j,k,side,body,wings,swift,kite}=a,low=i<7;
      const phase=swift?.85*t:kite?.22*t:low?.326*t+.83:.114*t+3.5;
      const theta=phase-k*(low?.147:.086)+.012*sin(t+i);
      const r=swift?9+k:kite?12+side*3:(low?13.4:51)+side*k*(low?1.75-1.09*rain:3.2-1.45*rain);
      let x=(kite?53:1)+sin(theta)*r,z=(kite?-26:low?-18:-29)+cos(theta)*r*.79;
      const north=low?0:sstepGL(-21,-66,z);
      let h=swift?.56+2.8*(1+sin(theta*2+i))*(1-.62*rain):kite?34+6*sin(theta)-4*rain:(low?5.2:32+13*north)+k*.36+(low?1.65:3.2)*sin(theta*2+i*.11)-(low?1.48:5)*rain;

      // One gull patrols each shoal. Only break the glide for a visible breach.
      let face=Math.atan2(cos(theta),.79*sin(theta));
      if(i===10||i===11){
        const fish=a.pool??=world.leaps.find(f=>f.zone===2&&f.u*side>0);
        const turn=(t-1.27-fish.delay)*PI/3;
        const dive=!fish.hidden&&rain<.6&&uniforms.evening.value<.62;
        a.dip=mix(a.dip||0,dive?1:0,1-exp(-min(.12,elapsed)*(dive?3:1.7)));
        x=fish.u+5.9*sin(turn);z=fish.v+side*(5.9*cos(turn)-5.3);
        h=6+1.4*sin(turn)-4.77*a.dip;
        face=PI/2-side*turn;
      }
      const gap=hypot(x-p.x,z-p.z,h-p.y);
      a.avoid+=((1-sstepGL(1.3,7.9,gap))-a.avoid)*(1-exp(-elapsed*4.15));
      a.x=x+side*1.64*a.avoid;a.y=max(h,bed(a.x,z)+(i===10||i===11||swift?1:5))+3.35*a.avoid;a.z=z;
      a.face=face;
      a.mode=a.avoid>.15?'veer':a.dip>.53?'dive':swift&&h<1.3?'skim':kite?'circle':rain>.46?'group':'soar';
      body.position.set(a.x,a.y,z+17);
      body.rotation.set(.09*cos(theta*2)+.177*a.avoid-(a.dip||0)*.24,-a.face,(i===10?-.215:.215)+.127*cos(theta*2)-side*.58*a.avoid,'YXZ');
      const beat=t*(swift?24:6.72+j*.049)-j*.84;
      const flap=clamp((kite?-.78:swift?.77:.17)+.95*sin(phase*3.1-i*.6)+rain*.48+a.avoid,0,1);
      for(const {arm,hand,s} of wings){
        arm.rotation.z=s*(.059+flap*.65*sin(beat));
        hand.rotation.z=s*(.031+flap*.52*sin(beat-.97));
      }
    }
    skin();
  }
  return {birds,mesh,update};
}

// A short upstream leap, a rolling breach and a longer open-water glide.
// Keep each pool asleep until the player can actually see the surface.
function breaches(scene){
  const fish=[];
  for(const [kind,x,z,delay=0] of [[0,-12,-69],[0,-12,-60,.6],[1,4,-25],[1,1,-8,1.42],
    [2,137,0],[2,-138,7,.35],[2,136,-1.7,.37],[2,-139,5.2,.83]]){
    const river=!kind,sea=kind===2,ink=[0x40796a,0xdd4221,0x16689d][kind];
    const species=[10,3,11][kind];
    const a={delay,fish:species,zone:river?3:sea?2:0,u:x,v:z,title:catches[species][1],size:river?.7:1,hidden:true,face:river?0:PI/2};
    fish.push(a);
    const level=river?channelBed(z)+.25:0;
    let rig,body,tail,splash,quiet=-1;
    a.step=(p,t,rain)=>{
      a.hidden=true;
      const gap=hypot(x-p.x,z-p.z,level-p.y);
      const clock=t+(sea?0:1)-delay,period=sea?6:4,cycle=floor(clock/period);
      const span=sea?1.84:river?.83:1.07;
      const u=(clock-cycle*period)/span;
      // Finish any jump already in flight, then stay down for a full pass.
      if(quiet!==cycle&&gap<3&&(p.running||p.swimming&&p.motion>.4))quiet=cycle+1;
      if(u>1.44||quiet===cycle||gap>27||p.depth>.25){
        if(rig)rig.mesh.visible=false;
        return;
      }
      if(!rig){
        const {root,part,finish}=animalRig(scene);
        body=part(root,0,0,0,b=>{
          const h=kind===1?.18:.106;
          b.orb(0,0,0,.11,h,.406,ink,3,12);
          b.orb(0,-h*.45,-.03,.101,h*.61,.335,ivory,3,10);
          b.face([0,0,-.14],[0,h+.094,.05],[0,h,.21],[0,0,.24],ink,3);
          for(const k of [-1,1]){
            b.orb(.066*k,.021,-.296,.03,.03,.03,gold,3);
            b.orb(.08*k,.023,-.3,.022,.023,.022,0x142034,3);
            b.orb(.097*k,.031,-.31,.006,.007,.007,ivory,4,4);
            for(let j=0;j<9;j++)b.orb(.093*k,h*(.35+.13*sin(j*2)),.043*j-.17,.009,.011,.011,river?0x342e34:ivory,3,4);
            b.orb(.1*k,0,0,.014,.024,.224,river?0xea7884:gold,3);
            b.face([.09*k,0,-.16],[(sea?.56:.19)*k,0,.26],[(sea?.52:.17)*k,-.04,.37],[.09*k,0,.03],sea?0x83e8ea:ink,3);
          }
        });
        body.scale.setScalar(a.size);
        tail=part(body,0,0,.29,b=>{
          for(const k of [-1,1])b.face([0,.052*k,0],[0,.17*k,.28],[0,0,.18],[0,0,0],ink,3);
        });
        splash=part(root,0,0,0,b=>{
          for(let j=0;j<12;j++)b.orb(.38*cos(j*2.4),.29*sin(j)**2,.38*sin(j*2.4),.037,.072,.037,ivory,4,4);
        });
        rig=finish(9);rig.mesh.position.set(x,level,z);
      }
      const f=min(1.22,u),d=(f-.5)*(sea?8:river?2.3:3.5);
      const h=(sea?.87:river?.79:1.24)+rain*.12+.12*sin(cycle*2.4+z);
      const offset=.47*sin(cycle*4.1+x);
      a.x=river?streamPoint(0,z-d,offset):x+d;
      a.z=river?z-d:z+offset;
      a.y=level+4*h*f*(1-f)-.28;
      a.hidden=a.y<level;
      body.position.set(a.x-x,a.y-level,a.z-z);
      body.rotation.set(Math.atan((1-2*f)*h*(sea?.5:river?1.74:1.14)),-a.face,.21*sin(TAU*f),'YXZ');
      tail.rotation.y=.56*sin(t*27);
      const q=u<.5?u:u-.92;
      const edge=(u<.5?-1:1)*(sea?3.5:river?1:1.51);
      splash.position.set(river?streamPoint(0,z-edge,offset)-x:edge,0,river?-edge:offset);
      const spray=q>0&&q<.42?sin(q*7.48):0;
      splash.scale.set(.01+2*max(0,q),.001+spray,.01+2*max(0,q));
      if(!spray)splash.position.y=-1;
      rig.mesh.visible=true;rig.skin();
    };
  }
  return fish;
}
