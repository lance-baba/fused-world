// South passage. Distances in metres. Forward is local -Z, yaw clockwise.
const marine=(()=>{
  const home={x:-73,z:117.25,a:PI},ship={...home,v:0,trim:0,rudder:0,cloth:0,roll:0,heave:0,slope:0,breeze:1.2,beam:0},
    dock={x:-73,z:111.76},oak=0x975030,edge=0x48262a,teal=0x13646a,
    jade=0x33a89b,brass=0xffb755,linen=0xffebbd,red=0xdc5132,rope=0xd8995e;
  let hull,rig,cloth,wheel,jetty,walk=null,helm=false,transfer=null;
  const ramp=z=>max(1.15,4.46-.49*max(0,z-99.3));
  const raised=()=>bay&&built(worksites[2]);
  const local=(x,z,b=ship)=>({x:b.x+x*cos(b.a)-z*sin(b.a),z:b.z+x*sin(b.a)+z*cos(b.a)});
  const project=(p,b=ship)=>({x:(p.x-b.x)*cos(b.a)+(p.z-b.z)*sin(b.a),z:(p.z-b.z)*cos(b.a)-(p.x-b.x)*sin(b.a)});
  const closePier=()=>hypot(ship.x-home.x,ship.z-home.z)<5.8;
  const afloat=()=>trip?.id===-13;
  function lantern(g,x,y,z,k=1){
    g.lathe(x,y,z,[[-.28*k,0],[-.21*k,.09*k],[-.16*k,.18*k],[.16*k,.18*k],[.21*k,.11*k],[.28*k,0]],8,edge);
    g.lathe(x,y,z,[[-.16*k,.15*k],[0,.2*k],[.16*k,.15*k]],8,0xffc463,4);
    for(let i=0;i<4;i++)g.rod([x+.16*k*cos(i*PI/2),y-.16*k,z+.16*k*sin(i*PI/2)],[x+.16*k*cos(i*PI/2),y+.16*k,z+.16*k*sin(i*PI/2)],.014*k,brass);
  }
  function landing(){
    const g=batch();
    for(let i=0;i<40;i++){
      const z=99.175+.35*i,y=ramp(z),w=z>109?1.68:1.08;
      g.box(-73,y-.083,z,2*w,.165,.342,tint(oak,1.13+.14*sin(i*8)));
      if(i%5===3)for(const d of [-1,1]){
        const x=-73+d*(w-.11);
        g.rod([x,-5,z],[x,y+.51,z],.14,edge,.119,8);
        for(let j=0;j<3;j++)g.ring(x,y+.16+j*.05,z,.136,.029,rope,0,10);
        if(i===38){g.rod([x,y+.49,z],[x,y+1.4,z],.067,teal);lantern(g,x,y+1.65,z)}
      }
    }
    return g.mesh(scene);
  }
  function cask(g,x,y,z,k=1){
    g.lathe(x,y,z,[[0,.25*k],[.34*k,.31*k],[.7*k,.25*k],[.7*k,0]],10,oak);
    for(const h of [.1,.55])g.ring(x,y+h*k,z,.278*k,.031*k,edge,0,10);
  }
  function build(){
    const g=batch(),j=batch(),w=batch();
    // Swept cedar strakes get wider at the sheer. A dark waterline
    // separates the copper keel from the painted bulwark.
    const form=z=>Math.sqrt(max(.001,1-(z/4)**2))*(1.58+.105*z);
    for(let i=0;i<20;i++){
      const a=i*.4-4,b=a+.4;
      for(const side of [-1,1]){
        const p=(z,r,y)=>[side*r*form(z),y+max(0,abs(z)-2.58)**2*.143,z];
        let h=-.98,r=.16;
        for(const [top,width,c] of [[-.36,.65,edge],[.12,.87,red],[.32,.92,edge],[.45,.954,brass],[.68,.979,teal],[.91,1,jade],[1.03,1,teal],[1.084,1.02,brass]]){
          g.face(p(a,r,h),p(a,width,top),p(b,width,top),p(b,r,h),tint(c,.985+.04*cos(i*2)));
          h=top;r=width;
        }
        g.face(p(a,1,1.08),p(b,1,1.08),p(b,.935,.94),p(a,.935,.94),oak);
        if(i%2===0&&i<17)g.rod(p(a,.96,1),p(a,.955,1.53),.05,edge,.042);
        if(i<16){
          g.rod(p(a,.955,1.53),p(b,.955,1.53),.047,oak);
          g.rod(p(a,.955,1.29),p(b,.955,1.29),.014,rope);
        }
        if(i%2===1)g.orb(...p(a,1.002,.811),.041,.046,.046,brass,0,5);
      }
      for(let k=0;k<2;k++){
        const z=a+.2*k,t=z+.2;
        g.face([-form(z),.97,z],[-form(t),.97,t],[form(t),.97,t],[form(z),.97,z],tint(0xd0874d,.92+.105*sin(2*i+k)));
      }
    }
    for(const z of [-1,1]){
      for(let j=0;j<6;j++){
        const a=(2.8+.2*j)*z,b=a+.2*z;
        g.face([-form(a),.97,a],[form(a),.97,a],[form(b),.97,b],[-form(b),.97,b],edge);
      }
    }
    g.box(0,.91,0,1.76,.1,6.32,edge);
    g.rod([0,.73,-3.59],[0,1.89,-4.88],.14,oak,.059);
    g.rod([0,.96,-.93],[0,7.51,-.93],.116,oak,.052,9);
    for(const y of [1.12,2.46,5.71,7.1,7.48])g.ring(0,y,-.93,.119,.03,brass);
    for(const d of [-1,1]){
      for(const z of [-2.55,1.02])g.rod([0,6.96,-.93],[d*form(z)*.92,1.18,z],.018,rope);
      g.box(d*1.16,1.127,1.77,.38,.32,1.02,teal);
      g.box(d*1.16,1.313,1.77,.43,.063,1.08,rope);
      g.rod([d*.99,1,2.79],[d*.99,1.89,2.79],.058,oak);
      lantern(g,d*.99,2.08,2.79,.77);
      for(let i=0;i<3;i++)g.ring(d*1.17,1.01+i*.044,.66,.193,.035,rope,0,12);
    }
    cask(g,-.84,.97,-2.17,.82);
    g.rod([0,1,1.48],[0,1.96,1.48],.092,teal,.11);
    g.box(0,1.89,1.48,.37,.29,.25,oak);
    for(let i=0;i<12;i++){
      const v=(k,r)=>[r*cos(k*PI/6),r*sin(k*PI/6),0];
      w.rod(v(i,.322),v(i+1,.322),.031,oak);
      if(i%2===0)w.rod(v(i,0),v(i,.419),.026,brass);
    }
    w.orb(0,0,0,.108,.108,.096,brass);
    for(const y of [0,4.4])j.rod([-2.46,y,0],[2.46,y,0],.046,oak);
    // Sewn panels, ochre selvedges and an inlaid compass rose.
    const billow=(x,y)=>[x*(1-.32*y/4.4),y,-.12-.84*sin(PI*y/4.4)*(1-.05*x*x)];
    for(let i=0;i<24;i++)for(let k=0;k<22;k++){
      const x=(i-12)*.2,y=k*.2;
      j.face(billow(x,y),billow(x+.2,y),billow(x+.2,y+.2),billow(x,y+.2),
        i===0||i===23||k===0||k===21?teal:k===1||k===20?brass:tint(linen,i%4?.994:.931));
    }
    const silk=(x,y)=>{const p=billow(x,2.28+y);p[2]+=.061;return p};
    for(let i=0;i<40;i++){
      const v=(k,r)=>silk(sin(k*PI/20)*r,cos(k*PI/20)*r*.88);
      j.face(v(i,1.03),v(i+1,1.03),v(i+1,.934),v(i,.934),teal);
      if(i%5===0)for(const d of [-1,1])j.face(v(i,0),v(i+2*d,.32),v(i,i%10?.75:1.47),null,d<0?red:brass);
    }
    hull=g.mesh(scene);wheel=w.mesh(hull);wheel.position.set(0,1.94,1.68);
    rig=new THREE.Group();hull.add(rig);rig.position.set(0,6.94,-.93);
    cloth=j.mesh(rig);
  }
  let spume,vane,bow=false;
  // The wind follows the land shader's two fronts. Hull attitude comes
  // from four water samples, with damping before it reaches the deck.
  function wind(t,b){
    const u=.13*b.x+.29*b.z+.36*t,p=.397*b.x-.154*b.z-1.74*t+1.18*sin(u);
    const dir=1.21+.69*sin(t*.073+b.z*.019)+.17*sin(u);
    const force=.94+.11*sin(p)+.13*sin(t*.44);
    return {dir,force};
  }
  function swell(t,x,z){
    return .12*sin(.397*x-.154*z-1.74*t)+.066*sin(.35*z+.26*x+1.2*t)+.05*sin(.65*x+.92*z-2.7*t);
  }
  function seaStep(b,dt){
    const f=wind(s.time,b),a=f.dir-b.a,k=1-exp(-dt*3.45);
    b.breeze=f.dir;b.beam=sin(a);
    const w=(x,z)=>{const p=local(x,z);return swell(s.time,p.x,p.z)};
    const fore=w(0,-2.9),aft=w(0,2.9),port=w(-1.37,0),star=w(1.37,0);
    b.heave+=((fore+aft+port+star)*.25-b.heave)*k;
    b.roll+=((star-port)/2.74+.098*b.beam*b.cloth-.073*b.rudder*b.v/6-b.roll)*k;
    b.slope+=((fore-aft)/5.8+.005*b.v-b.slope)*k;
    // Close-hauled keeps a little way on, even against the prevailing wind.
    return (2.87+2.13*(1+cos(a))+1.6*abs(b.beam))*f.force;
  }
  function deckHeight(x,z){return .98+ship.heave+ship.roll*x-ship.slope*z}
  function foamShape(){
    const g=batch(),r=sequence(30219);
    for(const d of [-1,1])for(let i=0;i<176;i++){
      const u=r(),z=-3.4+u*14,x=d*(.82+u*3.9+sin(PI*min(1,u*3))*.35+(r()-.45)*(.31+u*1.16)),
        a=.12+.46*r(),w=.023+.078*r()*(1-u*.55);
      g.face([x,.019,z],[x+w,.022,z+.14],[x+d*.3*a,.028,z+a],[x-w,.022,z+.09],r()>.38?0xfffee4:0x9ce8df);
    }
    const m=g.mesh(scene);m.renderOrder=4;
    return m;
  }
  function sailingArt(b){
    hull.position.y=b.heave;
    hull.rotation.set(b.slope,-b.a,b.roll,'YXZ');
    rig.rotation.y=-.58*b.beam+.034*sin(3*s.time);
    if(!vane){
      const g=batch();
      g.face([0,7.47,0],[0,7.03,0],[0,7.16,-1.49],[0,7.3,-.96],red);
      g.face([0,7.47,0],[0,7.31,0],[0,7.3,-.96],null,brass);
      vane=g.mesh(hull);vane.position.z=-.93;
    }
    vane.rotation.y=b.a-b.breeze+.13*sin(5*s.time);
    if(abs(b.v)>.65&&!spume)spume=foamShape();
    if(spume){
      spume.visible=abs(b.v)>.65;
      if(spume.visible){
        spume.position.set(b.x,0,b.z);spume.rotation.y=-b.a;
        spume.scale.set(.78+.039*abs(b.v)+.037*sin(s.time*6),1,.46+.085*abs(b.v)+.06*sin(5*s.time));
      }
    }
  }
  function outlook(){
    bow=!bow;
    if(bow){yaw=ship.a;pitch=.08}else{yaw=ship.a-.36;pitch=.31}
  }
  function art(){
    const show=distanceTo(ship)<66;
    if(show&&!hull)build();
    if(hull)hull.visible=show;
    const pier=distanceTo(dock)<43&&!raised();
    if(pier&&!jetty)jetty=landing();
    if(jetty)jetty.visible=pier;
    if(spume)spume.visible=false;
    if(show){
      hull.position.set(ship.x,0,ship.z);hull.rotation.y=-ship.a;
      cloth.scale.y=.035+.965*ship.cloth;cloth.position.y=-4.4*cloth.scale.y;
      sailingArt(ship);
      wheel.rotation.z=-ship.rudder*1.5;
    }
  }
  function start(){
    Object.assign(ship,home,{v:0,trim:0,cloth:0,rudder:0});
    arrive(dock.x,dock.z,PI-.14);s.y=1.17;pitch=.26;
  }
  function chart(){
    label('bookTitle','栖风号 · 晴湾');
    note('从晴湾南栈桥登船。升帆后，左右掌舵，向下推摇杆减速。松舵后可走动，跳海后游回船边就能爬上来。');
    entry('人船一起回晴湾',()=>travel(start));
    if(afloat())entry('继续航行',backToWorld,'on');
  }
  function offer(){
    if(s.depth>.25||s.diving||s.draft)return;
    const p=project(s);
    if(abs(p.x)<2.93&&abs(p.z)<4.39||distanceTo(dock)<1.75&&closePier())
      return [[s.swimming?'爬上船':'登船 · 栖风号',board]];
    if(distanceTo(dock)<1.89)return [['召回栖风号',()=>{Object.assign(ship,home);ringBell(1)}]];
  }
  function board(){
    forgetRoute();walkingTo=null;endGesture();fieldTarget=null;
    walk={x:0,z:2.26};helm=true;
    transfer={...s,age:0,wet:s.swimming};
    Object.assign(s,{swimming:false,air:false,diving:false,depth:0,targetDepth:0,vy:0,braced:false,climb:false,running:false,land:0,energy:1});
    yaw=ship.a-.31;pitch=.32;
    trip={id:-13,timed:true,drive,lensSea,hud,act,jump,alt,stop,cancel:start};
    sound.cue(transfer.wet?'splash':'wood');
  }
  function stop(){
    bow=false;helm=false;s.helm=null;ship.v=ship.trim=0;transfer=walk=null;
    el('run').hidden=false;delete el('goal').dataset.sea;
  }
  function leave(to,wet){
    s.helm=null;ship.v=ship.trim=0;
    transfer={...s,age:0,wet,to};
  }
  function landAt(to,wet){
    stopTrip();arrive(to.x,to.z,ship.a);s.y=wet?0:surface(s.x,s.z,1.2);
    s.swimming=wet;sound.cue(wet?'splash':'wood');
  }
  function act(){
    if(transfer)return;
    if(!helm){helm=true;transfer={...s,age:0};walk={x:0,z:2.26};yaw=ship.a-.31;pitch=.32}
    else{ship.trim=ship.trim?0:1;sound.cue(ship.trim?'wing':'reel')}
  }
  function jump(){
    if(!transfer){
      if(helm){if(bow)outlook();helm=false;ship.trim=0;s.helm=null}
      else{
        for(const side of [1,-1]){
          const q=local(2.45*side,walk.z);
          if(bed(q.x,q.z)<-1){leave(q,true);break}
        }
      }
    }
    return true;
  }
  function alt(){
    if(transfer||abs(ship.v)>.9)return;
    if(closePier())return ['走上栈桥',()=>leave(dock,false)];
    for(const side of [0,-1,1]){
      const q=local(5*sin(side*PI/2),-5*cos(side*PI/2));
      if(bed(q.x,q.z)>-.5&&bed(q.x,q.z)<2.45)return ['系缆上岸',()=>leave(q,false)];
    }
  }
  function hud(){
    el('run').hidden=!helm||!!transfer;label('runLabel',bow?'船尾':'船头');el('goal').dataset.sea='';
    label('goal',transfer?transfer.to?'离船':'扶稳船舷':helm?'风 '+['↑','↗','→','↘','↓','↙','←','↖'][(Math.round((ship.breeze-ship.a)*4/PI)%8+8)%8]+'　'+(ship.v*1.944).toFixed(1)+' 节': '甲板 · 自由走动');
    label('jumpLabel',helm?'松舵':'跳海');
    return transfer?transfer.to?'离船中':'登船中':!helm?'掌舵':ship.trim?'收帆':'升帆';
  }
  function safe(x,z,a){
    if(abs(x)>166||abs(z)>166)return false;
    for(const m of [-3.84,-1.9,0,1.9,3.84]){
      const X=x-m*sin(a),Z=z+m*cos(a);
      for(const d of [-1,1]){
        const w=d*(abs(m)>3?.42:1.34);
        if(bed(X+w*cos(a),Z+w*sin(a))>-.72)return false;
      }
    }
    return true;
  }
  function drive(dt,dx,dz){
    const b=ship,turn=helm&&!transfer?clamp(dx,-1,1):0;
    b.rudder+=(turn-b.rudder)*(1-exp(-5*dt));
    const a=b.a+b.rudder*dt*(.91+.22*b.v/6);
    if(safe(b.x,b.z,a)){yaw+=a-b.a;b.a=a}
    b.cloth+=(b.trim-b.cloth)*(1-exp(-3.6*dt));
    const knots=seaStep(b,dt);
    const desired=helm&&dz<-.32?-2.1:b.trim*knots;
    if(helm&&b.v>2&&floor((s.time-dt)*1.6)!==floor(s.time*1.6))sound.cue('water');
    b.v+=(desired-b.v)*(1-exp(-dt*(desired<b.v?2.6:1.07)));
    const q=local(0,-b.v*dt);
    if(safe(q.x,q.z,b.a))Object.assign(b,q);
    else{if(abs(b.v)>1.2)message('浅滩 · 向下倒船，转舵离开');b.v=b.trim=0}
    if(!helm){
      const push=min(1,hypot(dx,dz)),dir=yaw+Math.atan2(dx,dz);
      if(push>.03){
        const x=walk.x+sin(dir-b.a)*dt*2.43*push,z=clamp(walk.z-cos(dir-b.a)*dt*2.43*push,-2.8,2.92);
        if(hypot(x,z+.93)>.41&&hypot(x,z-1.48)>.46){
          walk.z=z;walk.x=clamp(x,-1,1)*min(1,(3.72-abs(z))*.82);
        }
        s.face=steer(s.face,dir,dt*6.7);
      }
      const before=floor(s.phase/PI);s.phase+=dt*9*push;
      if(before!==floor(s.phase/PI))sound.cue('wood');
      s.motion=push;
    }else{s.helm=b.rudder;s.face=b.a;s.motion=0}
    const p=local(walk.x,walk.z);
    Object.assign(s,p,{y:deckHeight(walk.x,walk.z)});
    if(transfer){
      const t=transfer,u=min(1,(t.age+=dt)/.83),v=sstepGL(0,1,u);
      if(t.to){
        s.x=t.to.x;s.z=t.to.z;s.y=t.wet?-.21:surface(s.x,s.z,1.2);
        s.face=Math.atan2(s.x-t.x,t.z-s.z);s.air=t.wet;
        if(u>=1){landAt(t.to,t.wet);return}
      }
      s.x=mix(t.x,s.x,v);s.z=mix(t.z,s.z,v);s.y=mix(t.y,s.y,v)+sin(u*PI)*(t.wet?1.18:.44);
      s.motion=sin(u*PI);s.phase+=dt*11;s.helm=null;
      if(u>=1){transfer=null;sound.cue('wood');message('升帆出港 · 左右掌舵，下拉倒船')}
    }
  }
  function lensSea(){
    if(bow){
      const p=local(0,-3.81);
      camera.position.set(p.x,2.19+.53*ship.heave,p.z);
      camera.lookAt(p.x+sin(yaw),camera.position.y-Math.tan(pitch),p.z-cos(yaw));return;
    }
    const d=helm?zoom*1.56+2:zoom,r=d*cos(pitch);
    camera.position.set(s.x-r*sin(yaw),max(1.22,s.y+1.45+d*sin(pitch)),s.z+r*cos(yaw));
    camera.lookAt(s.x+sin(ship.a)*(helm?2:0),s.y+(helm?1.74:1.03),s.z-cos(ship.a)*(helm?2:0));
  }
  events.push({draw:art,reset(){Object.assign(ship,home)}});
  return {start,outlook,offer,chart,ship,ramp,local};
})();
