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
  function bandRing(g,x,y,z,r,w,c,k=0,n=16){
    const p=i=>[x+r*cos(i*TAU/n),y,z+r*sin(i*TAU/n)];
    for(let i=0;i<n;i++)g.rod(p(i),p(i+1),w,c,w,4,k);
  }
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
        for(let j=0;j<3;j++)bandRing(g,x,y+.16+j*.05,z,.136,.029,rope,0,10);
        if(i===38){g.rod([x,y+.49,z],[x,y+1.4,z],.067,teal);lantern(g,x,y+1.65,z)}
      }
    }
    return g.mesh(scene);
  }
  function cask(g,x,y,z,k=1){
    g.lathe(x,y,z,[[0,.25*k],[.34*k,.31*k],[.7*k,.25*k],[.7*k,0]],10,oak);
    for(const h of [.1,.55])bandRing(g,x,y+h*k,z,.278*k,.031*k,edge,0,10);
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
    for(const y of [1.12,2.46,5.71,7.1,7.48])bandRing(g,0,y,-.93,.119,.03,brass);
    for(const d of [-1,1]){
      for(const z of [-2.55,1.02])g.rod([0,6.96,-.93],[d*form(z)*.92,1.18,z],.018,rope);
      g.box(d*1.16,1.127,1.77,.38,.32,1.02,teal);
      g.box(d*1.16,1.313,1.77,.43,.063,1.08,rope);
      g.rod([d*.99,1,2.79],[d*.99,1.89,2.79],.058,oak);
      lantern(g,d*.99,2.08,2.79,.77);
      if(d===1)for(let i=0;i<3;i++)bandRing(g,d*1.17,1.01+i*.044,.66,.193,.035,rope,0,12);
    }
    g.box(-1.12,1.129,.28,.58,.32,.72,edge);
    g.lathe(-1.12,1.27,.28,[[0,.22],[.18,.29],[.28,.22],[.3,0]],10,0x393745);
    g.lathe(-1.12,1.57,.28,[[0,.23],[.014,.23],[.016,0]],10,0xec9b39);
    g.rod([-1.12,1.49,.22],[-.87,1.83,.45],.022,rope);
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
  // A storm corridor travels across the eastern route. The user's weather
  // setting is never overwritten. Shoals and leeward water shelter the hull.
  field('seaShelter');field('survivedSea',0,1);
  let storm=0,fogSea=0,refuge=false,waterMesh,flatWater,seaGrid,pulse=0;
  function water(mesh){
    waterMesh=mesh;flatWater=mesh.geometry;
    uniforms.seaPower={value:0};
  }
  function surfaceGrid(){
    // The outside ring stitches to the old sea extent. Concentrate vertices
    // in navigable water. Encode the static local wave gain in position.y.
    const p=[],ids=[],w=181;
    for(let j=0;j<59;j++)for(let i=0;i<w;i++){
      const x=i===0?-480:i===w-1?480:i*2-180,z=j===0?-480:j===58?480:77+j*2;
      const f=sstepGL(1.4,8,-bed(x,z))*sstepGL(80,111,z)*(1-sstepGL(170,188,z))*(1-sstepGL(164,178,abs(x)));
      const k=p.length/3;p.push(x,f,z);
      if(i&&j)ids.push(k-w-1,k-1,k,k-w-1,k,k-w);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ids);
    return g;
  }
  function weather(dt){
    const b=ship,t=s.time,open=afloat()&&b.z>92;
    if(!open&&!pulse&&storm===0&&!fogSea)return;
    const center=75+9*sin(.075*t);
    const shelter=closePier()||isles.some(q=>hypot(q.x-b.x,q.z-b.z)<q.w+9);
    const lane=1-sstepGL(9,26,abs(b.x-center)),squall=max(lane,world.climate.mode==='rain'?.82:0);
    const intensity=open?squall*(shelter?.11:1):0;
    storm+=(intensity-storm)*(1-exp(-dt*.97));
    if(!open&&storm<.001)storm=0;
    fogSea=open?max(storm*.56,(1-sstepGL(4,15,abs(b.x-center+24)))*.86):0;
    if(open&&storm>.61&&!refuge){
      refuge=true;message('阵风来了 · 收到半帆，靠岛背风');sound.cue('thunder');
    }
    if(open&&refuge&&shelter&&storm<.23&&abs(b.v)<1){
      refuge=false;exchange({},{survivedSea:1,seaShelter:townDay()});message('避风成功 · 水面平稳了');ringBell(1);
    }
    pulse+=((open?1:0)-pulse)*(1-exp(-dt*3));
    if(!open&&pulse<.005)pulse=0;
    uniforms.seaPower.value=pulse*(.64+storm*2.86);
    waterMesh.geometry=pulse?(seaGrid??=surfaceGrid()):flatWater;
    if(!open)refuge=false;
  }
  function band(r,f){
    return [max(r,storm),max(f,fogSea)];
  }
  function swell(t,x,z){
    return sstepGL(1.4,8,-bed(x,z))*uniforms.seaPower.value*(.12*sin(.397*x-.154*z-1.74*t)+.066*sin(.35*z+.26*x+1.2*t)+.05*sin(.65*x+.92*z-2.7*t));
  }
  const blessing=i=>purse.moonArt===i||purse.tideSongs>=3;
  function seaStep(b,dt){
    const f=wind(s.time,b),a=f.dir-b.a,k=1-exp(-dt*3.45);
    b.breeze=f.dir;b.beam=sin(a);
    const w=(x,z)=>{const p=local(x,z);return swell(s.time,p.x,p.z)};
    const fore=w(0,-2.9),aft=w(0,2.9),port=w(-1.37,0),star=w(1.37,0);
    b.heave+=((fore+aft+port+star)*.25-b.heave)*k;
    b.roll+=((star-port)/2.74+.098*b.beam*b.cloth-.073*b.rudder*b.v/6-b.roll)*k;
    b.slope+=((fore-aft)/5.8+.005*b.v-b.slope)*k;
    // Close-hauled keeps a little way on, even against the prevailing wind.
    return (blessing(1)?1.1:1)*(1+.18*storm)*(2.87+2.13*(1+cos(a))+1.6*abs(b.beam))*f.force;
  }
  function deckHeight(x,z){return .98+ship.heave+ship.roll*x-ship.slope*z}
  function foamShape(){
    const g=batch(),r=sequence(30219);
    for(const d of [-1,1])for(let i=0;i<176;i++){
      const u=r(),z=-3.4+u*14,x=d*(.82+u*3.9+sin(PI*min(1,u*3))*.35+(r()-.45)*(.31+u*1.16)),
        a=.12+.46*r(),w=.023+.078*r()*(1-u*.55);
      g.face([x,.019,z],[x+w,.022,z+.14],[x+d*.3*a,.028,z+a],[x-w,.022,z+.09],r()>.38?0xcdf4ed:0x7ccad0);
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
  // A single matrix palette for the pod, the migrating cow and calf,
  // spray and terns. Each tail has a delayed second joint.
  field('wildSea',0,7);
  let shoal,whale=null;
  function pelagic(){
    const {root,part,finish}=animalRig(scene),r=sequence(425);
    function profile(g,rows,dark,belly,whale){
      const n=20;
      for(const [z,w,h,l] of rows){
        const id=g.count();
        for(let i=0;i<n;i++){
          const a=TAU*i/n,f=sin(a),cape=whale?.22:.5+.25*sin(3*z);
          const flank=whale?dark:blend(dark,0x76a4ae,.59*(1-sstepGL(.04,.45,abs(f+.08+.085*sin(5*z)))));
          const c=blend(flank,belly,1-sstepGL(-.9,-cape*.78,f));
          g.point(w*cos(a),h*f+l,z,tint(c,.9+.1*cos(a*4+1.2*z)+.07*r()),3);
        }
        if(id)for(let i=0;i<n;i++){
          const j=(i+1)%n;g.quad(id-n+i,id-n+j,id+j,id+i);
        }
      }
    }
    function swimmer(big,k){
      const ink=big?0x284259:0x396688,milk=big?0xbdd5d4:0xffedd4,slate=big?0x536f84:0x72a7af;
      const body=part(root,0,0,0,g=>{
        profile(g,big?[[-1.4,.01,.01,-.03],[-1.26,.29,.18,0],[-.94,.415,.287,.024],[-.52,.438,.34,.03],[0,.37,.314,.015],[.57,.26,.25,0],[.91,.17,.16,0]]:
          [[-1.55,.008,.01,-.061],[-1.49,.083,.048,-.055],[-1.21,.104,.063,-.055],[-1.1,.152,.165,.016],[-.93,.219,.22,.013],[-.58,.268,.286,.01],[-.28,.286,.31,.01],[0,.26,.27,0],[.49,.204,.23,0],[.88,.128,.146,0]],ink,milk,big);
        for(const d of [-1,1]){
          const x=big?.41:.214,z=big?-.82:-.89;
          g.orb(x*d,.008,z,.019,.037,.065,slate,3,8);
          g.orb((x+.013)*d,.013,z,.016,.024,.036,0x081420,3,8);
          g.orb((x+.028)*d,.023,z-.012,.006,.007,.007,0xffffff,3,6);
          if(!big){
            g.rod([.186*d,-.031,-.97],[.249*d,-.026,-.71],.014,0x36536a,.007,5,3);
            g.rod([.078*d,-.08,-1.49],[.14*d,-.107,-1.08],.007,0x16394b,.011,4,3);
          }else{
            for(let i=0;i<9;i++)g.orb(d*(.22+.15*r()),.14+r()*.072,-1.16+.39*r(),.027,.023,.032,slate,3,5);
            for(let i=0;i<31;i++){
              const h=r()*.79+.1,a=r()*.24+.29,l=.438-.16*h;
              g.orb(d*l*cos(a),.039+l*sin(a),h-.57,.016,.019,.04,i%3?ink:slate,3,4);
            }
            for(let i=0;i<5;i++)g.rod([d*.045*i,-.19,-1.18],[d*.069*i,-.307+.01*i,-.52],.007,slate,.01,4,3);
          }
        }
        const h=big?.384:.548;
        g.lathe(0,0,0,[[.19,.056,.283,0,.17],[.33,.044,.141,0,.199],[(h+.33)*.5,.027,.078,0,.228],[h-.012,.012,.028,0,.311],[h,0,0,0,.342]],8,ink,3);
        g.orb(0,big?.356:.321,big?-.5:-.41,.041,.009,.059,0x182f40,3,8);
      });
      const fins=[-1,1].map(d=>part(body,(big?.33:.22)*d,-.079,-.45,g=>{
        // Tapered foil with a curved leading edge and a pale underside.
        const L=big?.78:.39;
        const pt=(t,a)=>[L*d*t,-.18*t+.043*sin(a)*(1-t),(.13*t+.43*t*t)*(big?1.56:1)+(.137-.119*t*t)*cos(a)];
        for(let j=0;j<7;j++)for(let i=0;i<8;i++){
          const a=i*PI/4,b=a+PI/4,u=j/7,v=(j+1)/7;
          g.face(pt(u,a),pt(v,a),pt(v,b),pt(u,b),i<4?ink:i===5&&big?milk:slate,3);
        }
      }));
      const tail=part(body,0,0,.78,g=>profile(g,[[-.12,big?.221:.162,big?.218:.167,0],[.08,big?.184:.137,big?.179:.147,0],[.37,.091,.112,0],[.65,.059,.058,0]],ink,milk,big));
      const fluke=part(tail,0,0,.6,g=>{
        for(const d of [-1,1]){
          g.face([0,0,-.061],[.36*d,.031,.014],[.65*d,.082,.25],[.31*d,.043,.197],ink,3);
          g.face([0,0,-.061],[.31*d,.043,.197],[.129*d,.016,.223],[0,0,.18],slate,3);
        }
      });
      body.scale.setScalar(big?k?2.34:3.71:k===2?.68:.89);
      return {body,fins,tail,fluke,x:0,z:0,a:0};
    }
    const pod=[0,1,2].map(i=>swimmer(false,i)),pair=[0,1].map(i=>swimmer(true,i));
    const plume=part(root,0,0,0,g=>{
      for(let i=0;i<72;i++){
        const a=2.4*i,t=r(),d=.053+.92*t*t;
        const q=h=>[d*cos(a)*h,3.24*t*h,d*sin(a)*h];
        g.rod(q(.83+.16*r()),q(1),.012+r()*.018,i%2?0xa8dcef:0xe1f7fd,.004,3,3);
      }
    });
    const flock=Array.from({length:6},(_,i)=>{
      const body=part(root,0,0,0,g=>{
        g.orb(0,0,0,.083,.092,.27,linen,3);g.orb(0,.057,-.2,.085,.08,.094,linen,3);
        g.orb(0,.092,-.212,.084,.057,.09,edge,3);
        g.rod([0,.04,-.24],[0,.038,-.427],.031,red,.001,5,3);
        for(const d of [-1,1])g.face([0,0,.12],[d*.159,.04,.51],[d*.13,.02,.14],null,linen,3);
      });
      const wings=[-1,1].map(d=>part(body,d*.058,.01,0,g=>{
        g.face([0,0,-.14],[d*.51,.11,-.23],[d*.49,.11,.03],[0,0,.145],linen,3);
        for(let j=0;j<6;j++)g.face([d*.48,.11,-.23+j*.041],[d*(.97-j*.048),-.068,.067+j*.032],[d*.47,.11,-.17+j*.04],null,j<2?edge:0xe0ded3,3);
      }));
      return {body,wings};
    });
    const {mesh,skin}=finish(0);mesh.layers.enable(4);
    function pulse(f,a,u){
      f.tail.rotation.x=.32*sin(a);f.fluke.rotation.x=.4*sin(a-.96);
      for(let i=0;i<2;i++)f.fins[i].rotation.z=(2*i-1)*(.13*sin(a*.44)-.17+u);
    }
    function observe(bit,title){
      if(purse.wildSea&bit)return;
      if(exchange({},{wildSea:purse.wildSea|bit}))message('海上观察 · '+title);
    }
    function update(t,dt){
      let show=0;
      for(const [i,f] of pod.entries()){
        const lead=local((i===0?-1:1)*(2.55+.32*cos(t+i)+.29*i),-6.31+2.45*i+1.18*sin(.9*t+i));
        const d=hypot(f.x-lead.x,f.z-lead.z);
        if(d>11){f.x=lead.x;f.z=lead.z;f.a=ship.a}
        if(d>.07){
          f.a=steer(f.a,Math.atan2(lead.x-f.x,f.z-lead.z),dt*3);
          const k=1-exp(-dt*3.24);f.x+=k*(lead.x-f.x);f.z+=k*(lead.z-f.z);
        }
        const a=t*2.1-i*2.09,air=max(0,sin(a)),free=bed(f.x,f.z)<-2.7&&distanceTo(ship)<23&&hypot(f.x-ship.x,f.z-ship.z)>2.22;
        const y=(free?1:0)*sstepGL(1,3.8,ship.v);
        f.body.position.set(f.x,-2.25+1.91*y+air*1.28*y,f.z);
        f.body.rotation.set(.77*cos(a)*y,-f.a,.22*sin(a),'YXZ');
        pulse(f,t*5+i,air*.12);
        if(y>.38){show++;if(air>.36)observe(1,'白腹海豚');if(cos(a)<0&&sin(a)>0&&sin(a+dt*2.1)<=0)sound.cue('splash')}
      }
      const a=t*.088,u=t*.56;
      for(const [i,f] of pair.entries()){
        const v=a-.56*i,x=-12+(17-6*i)*sin(v),z=149+(11-4*i)*cos(v),y=-1.44+1.37*sin(u-i*.64);
        f.body.position.set(x,y,z);
        f.body.rotation.set(.16*cos(u),-Math.atan2(17*cos(v),11*sin(v)),.074*sin(u),'YXZ');
        pulse(f,t*1.6+i,0);
        if(!i){
          whale=f.body.position;
          const spray=max(0,sin(u)-.73)/.27;
          plume.position.set(x+2.52*cos(v),y+1,z-2.52*sin(v));plume.scale.set(.001+spray*(1+.42*cos(u)),.001+spray,.001+spray);
          plume.rotation.y=t;
          if(distanceTo(whale)<28&&y>-.63)observe(2,'潮背鲸母子');
        }
      }
      for(const [i,f] of flock.entries()){
        const b=t*.36+1.047*i,center=i<3?isles[0]:isles[2],x=center.x-12+cos(b)*9,z=center.z-10+sin(b)*8;
        f.body.position.set(x,6.34+.62*i-5.24*max(0,sin(2*b))**6,z);
        f.body.rotation.set(-.18*cos(b*2),-Math.atan2(-sin(b),-cos(b)),.18,'YXZ');
        f.wings[0].rotation.z=-(f.wings[1].rotation.z=.13+.41*sin(7*t+i)*max(0,sin(t+i)));
        if(distanceTo(f.body.position)<7)observe(4,'黑冠燕鸥');
      }
      mesh.visible=!!show||distanceTo(whale)<62||distanceTo(isles[0])<55||distanceTo(isles[2])<53;
      if(mesh.visible)skin();
    }
    return {mesh,update};
  }
  // Price and dispatch records are saved in the same transaction as goods.
  const fleet=[
    {title:'织网渔舟',x:-84,z:135,a:0},
    {title:'朱帆商船',x:6,z:139,a:0},
    {title:'断桅小艇',x:74,z:141,a:0}
  ];
  field('ropeDay');field('kegs',0,5);field('seaTrades');field('seaAid');
  field('haulDay');field('haulQty',0,5);
  let assist=0;
  function cutter(i){
    const g=batch(),c=[0x206170,0x9c3527,0x725346][i];
    for(let j=0;j<5;j++){
      const y=j*.14-.1,w=.77+.079*j;
      g.lathe(0,y,0,[[0,w,w*2.44],[.14,w+.074,w*2.44+.16]],20,j===2?brass:j?c:edge);
    }
    g.lathe(0,.6,0,[[0,1.15,2.84],[.15,1.13,2.81],[.15,0]],20,oak);
    for(const d of [-1,1]){
      for(let j=0;j<4;j++){
        const a=.7*j,pt=t=>[d*1.12*sin(t),.96,-2.82*cos(t)];
        g.rod(pt(a),pt(a+.7),.047,rope);g.rod(pt(a),[pt(a)[0],.69,pt(a)[2]],.061,edge);
      }
      g.rod([d*.65,.69,1.97],[d*.65,2.1,1.97],.052,teal);
      lantern(g,d*.65,2.36,1.97,.87);
      cask(g,.55*d,.75,1.11,.87);
    }
    if(i===1){
      g.rod([0,.75,1.01],[0,5.46,1.01],.097,oak);
      for(let j=0;j<10;j++){
        const f=j*.1,p=(x,t)=>[x*(1.9-.53*t),2.5+2.82*t,1-.48*sin(PI*t)];
        g.face(p(-1,f),p(1,f),p(1,f+.1),p(-1,f+.1),j===2||j===7?brass:j%2?red:0xd0452d,3);
      }
      for(let j=0;j<3;j++){
        g.box(-.5+.47*j,.979,-1.43,.45,.46,.48,0xb86038);
        g.box(-.5+.47*j,1,-1.43,.056,.48,.49,brass);
      }
    }else if(!i){
      for(let j=0;j<9;j++){
        const p=(d,t)=>[d,2.44+.41*cos(d),.33+t*.22];
        g.face(p(-1.12,j),p(0,j),p(0,j+1),p(-1.12,j+1),j%2?jade:linen);
        g.face(p(0,j),p(1.12,j),p(1.12,j+1),p(0,j+1),j%2?jade:linen);
        g.rod([-.73+j*.17,.78,-1.12],[-.65+j*.16,1.07,-2],.015,rope);
        g.rod([-.71,.81+j*.029,-1.18-j*.094],[.71,.81+j*.029,-1.18-j*.094],.016,rope);
      }
      for(const d of [-1,1])g.rod([d*.78,.73,.44],[d*.78,2.79,.44],.049,oak);
    }else{
      g.rod([-.71,.75,.78],[-1.1,3.4,0],.09,edge,.047);
      g.face([-1.1,3.4,0],[-1,2.68,.22],[-2.14,3,.36],null,red);
      g.rod([.71,.8,1.58],[1.49,1.68,-1.96],.085,oak);
    }
    return g.mesh(scene);
  }
  function traffic(dt){
    const t=s.time;
    for(const [i,f] of fleet.entries()){
      const h=t*(i?.122:.171)+i,d=distanceTo(f);
      const going=i===2&&purse.ropeDay===townDay();
      if(i!==2&&(!afloat()||d>10)){
        const dest={x:(i?6:-84)+(i?8:6)*sin(h),z:(i?138:137)+(i?3:7)*cos(h)};
        const k=f.initial?1-exp(-dt*1.32):1;
        f.x=mix(f.x,dest.x,k);f.z=mix(f.z,dest.z,k);
        f.a=Math.atan2((i?8:6)*cos(h),(i?3:7)*sin(h));
      }
      const show=d<57&&!going;
      if(show&&!f.m)f.m=cutter(i);
      if(!f.m)continue;
      f.m.visible=show;
      const y=.79+swell(t,f.x,f.z);
      if(show){
        f.m.position.set(f.x,y-.79,f.z);
        f.m.rotation.set(.027*sin(t),-f.a,i===2?.14*cos(t*2):.039*sin(t*2),'YXZ');
      }
      if(show&&d<18){
        f.rig??=makeTraveller(scene,()=>0,1+i%2,false,true);
        const p=f.pose??={phase:0,motion:0,bank:0,glance:0,ring:0,land:0,work:0,face:0,stretch:0};
        const b=local(0,-.43,f);
        Object.assign(p,b,{y,wave:i===2||d<9?.45+.44*sin(t*3.5):0,time:t});
        p.face=steer(p.face,Math.atan2(s.x-b.x,b.z-s.z),5*dt);
        f.rig.mesh.visible=true;f.rig.pose(p,dt);f.rig.contact.visible=false;
      }else if(f.rig)f.rig.mesh.visible=f.rig.contact.visible=false;
      f.initial=true;
    }
  }
  function capacity(){return purse.rigging&2?5:3}
  function prices(){
    const day=townDay();
    return {cost:3+day%3,bid:8+(day+gardenSeason()*2)%5+(uniforms.weather.value.x>.35?2:0)};
  }
  function business(){
    const i=fleet.findIndex((f,i)=>distanceTo(f)<9&&!(i===2&&purse.ropeDay===townDay()));
    if(i<0)return;
    const f=fleet[i],day=townDay(),{cost,bid}=prices(),qty=purse.haulDay===day?purse.haulQty:0;
    if(abs(ship.v)>1)return ['减速靠船',()=>{ship.trim=0}];
    if(i===2)return [assist?'正在牵缆':'抛绳救援',()=>{
      if(!assist){assist=3.2;sound.cue('reel');message('在小艇旁停稳，等对方系好绳子')}
    }];
    if(!i)return ['收盐桶 · '+cost+'币',()=>{
      if(qty>=capacity()||purse.kegs>=capacity())return message('已达本船装货上限 · 先去朱帆商船');
      if(!exchange({coins:-cost},{haulDay:day,haulQty:qty+1,kegs:purse.kegs+1}))return message('风币不足');
      route(4);sound.cue('wood');message('已装船 · 朱帆商船每桶收 '+bid+' 币');
    }];
    return [purse.kegs?'交盐桶 · '+bid*purse.kegs+'币':'打听行情',()=>{
      if(!purse.kegs){route(3);return message('织网渔舟卖 '+cost+' 币 · 我收 '+bid+' 币')}
      const value=purse.kegs*bid;
      if(exchange({coins:value},{kegs:0,seaTrades:purse.seaTrades+1})){
        ringBell(1);message('卸货入账 · '+value+' 风币');target=1;
      }
    }];
  }
  function rescue(dt){
    if(!assist)return;
    if(abs(ship.v)>1||distanceTo(fleet[2])>9){assist=0;message('缆绳松开了 · 收帆靠近再试');return}
    assist=max(0,assist-dt);
    if(!assist&&purse.ropeDay!==townDay()&&exchange({coins:13},{ropeDay:townDay(),seaAid:purse.seaAid+1})){
      target=2;ringBell(2);message('小艇脱困 · 船主送了 13 币，指向绯灯港');
    }
  }
  let line,crates=[];
  function supply(){
    for(let i=0;i<5;i++){
      if(!crates[i]&&purse.kegs>i&&hull){
        const g=batch(),x=(i%3-1)*.45,z=3.31-.39*floor(i/3);
        cask(g,x,.99,z,.61);bandRing(g,x,1.26,z,.17,.024,linen);
        crates[i]=g.mesh(hull);
      }
      if(crates[i])crates[i].visible=purse.kegs>i;
    }
    if(assist&&!line){const g=batch();g.rod([0,0,0],[0,0,-1],.032,rope);line=g.mesh(scene)}
    if(line){
      line.visible=!!assist;
      if(assist){
        const f=fleet[2],p=local(-1,1.7);
        line.position.set(p.x,1.48,p.z);line.rotation.y=-Math.atan2(f.x-p.x,p.z-f.z);
        line.scale.z=hypot(f.x-p.x,f.z-p.z)*min(1,2*(3.2-assist));
      }
    }
  }
  function route(i){target=i}
  const marks=[
    {x:-68,z:129,title:'系红绳的漂流瓶'},
    {x:-51,z:149,title:'椰下石堆'},
    {x:-26,z:140,title:'沉船断桅'},
    {x:22,z:153,title:'月洞三铃'},
    {x:22,z:156,title:'藏潮匣'}
  ];
  const hints=['栈桥向南，红绳在海上漂。','棕榈汀 · 登岸找两盏灯之间的石堆。','从椰林向东找断桅，收帆拉网。','月牙屿西洞 · 潮水漫过叶尖，最后才见日光。','穿过石洞，宝匣在南口。','藏潮匣的金星挂上船头。'];
  field('bottle',0,5);field('moonNotes',0,2);
  let hauling=false,loadNet=0,chain=0,moonTime=-4,lastBell=0,trophy;
  function story(to){
    if(!exchange({coins:to===5?28:0},{bottle:to,moonNotes:0}))return;
    tone(to);message(hints[to]);target=to<5?6+to:2;
  }
  function tone(k){ringBell(k%3);sound.cue(k===5?'bite':'stone')}
  function ashore(){
    if(s.swimming||s.air)return;
    const k=purse.bottle;
    if(k===1&&distanceTo(marks[1])<2.74)return [['翻看石板',()=>{gesture('pet',marks[1]);story(2)}]];
    if(k===3&&distanceTo(marks[3])<3.25){
      const i=clamp(Math.round((s.x-22)/1.32)+1,0,2);
      return [['敲'+['日','海','叶'][i]+'铃 · '+purse.moonNotes+'/3',()=>{
        moonTime=s.time;lastBell=i;tone(i);gesture('pet',marks[3]);
        if(i!==[1,2,0][purse.moonNotes]){
          exchange({},{moonNotes:i===1?1:0});return message('先听潮，再听树叶，最后等日出');
        }
        if(purse.moonNotes===2)story(4);
        else if(exchange({},{moonNotes:purse.moonNotes+1}))message('回声 · 横走到下一盏铃');
      }]];
    }
    if(k===4&&distanceTo(marks[4])<2.2)return [['打开藏潮匣',()=>{gesture('pet',marks[4]);story(5)}]];
  }
  function flotsam(){
    const k=purse.bottle;
    if(k!==0&&k!==2||distanceTo(marks[k])>7.5)return;
    if(abs(ship.v)>1)return ['收帆打捞',()=>{ship.trim=0}];
    if(!k)return ['捞起漂流瓶',()=>story(1)];
    if(!hauling)return ['放下钩索',()=>{hauling=true;loadNet=chain=0;sound.cue('reel')}];
    const ready=sin(loadNet*2.64)>.13;
    return [(ready?'拉！':'等绳绷紧')+' · '+chain+'/3',()=>{
      if(!ready)return message('绳松时等一等');
      sound.cue('reel');loadNet=-.38;
      if(++chain===3){hauling=false;story(3)}
    }];
  }
  function relic(k){
    const g=batch(),a=marks[k];
    if(k===0){
      g.lathe(0,0,0,[[-.21,.18],[.18,.22],[.25,.1],[.43,.083],[.49,0]],10,jade,10);
      bandRing(g,0,.3,0,.095,.028,brass);g.box(0,.47,0,.12,.12,.12,oak);
      g.face([0,.35,0],[.57,.46,0],[.32,.24,.061],[0,.28,0],red,19.26);
      bandRing(g,0,.027,0,.47,.025,linen);
    }else if(k===1){
      for(const d of [-1,1]){
        g.rod([d,-.6,0],[d,1.17,0],.062,oak);lantern(g,d,1.41,0,.79);
      }
      for(let i=0;i<4;i++)g.orb(0,i*.198,0,.74-i*.12,.22,.57-i*.093,i%2?0x88715d:0xbcae78,14);
      g.box(0,.74,0,.89,.11,.71,brass);g.box(0,.8,0,.72,.034,.58,teal);
      for(const d of [-1,1])g.rod([-.19,.83,.18*d],[.23,.83,0],.035,linen);
    }else if(k===2){
      for(let i=0;i<9;i++)for(const d of [-1,1]){
        const z=i*.65-2.6,x=d*(1.21-.083*z*z);
        g.rod([x*.45,-1.8,z],[x,.38+.47*cos(i*2+d),z],.135,edge,.093,6,8);
        if(i<7)g.box(x,.035,z,.155,.34,.71,oak);
      }
      g.rod([0,-3,0],[1.18,3.12,.84],.22,edge,.14,8,8);
      g.rod([-.94,1.54,1.15],[2.35,1.97,0],.094,oak);
      g.face([-.92,1.51,1.15],[.61,1.68,.5],[.34,.25,.71],[-.23,.85,.9],0xab8052);
      g.rod([1.18,3.1,.84],[-1.14,.064,-1.15],.022,rope);
      for(let i=0;i<9;i++)g.orb(.82+.19*sin(i),1+i*.11,.51,.049,.062,.053,linen);
    }else if(k===3){
      const h=3.58;
      for(const d of [-1,1]){
        g.rod([d*1.89,-1,0],[d*1.89,h+.3,0],.083,teal);
        for(let j=0;j<6;j++)g.orb(d*(1.9+.07*sin(j)),j*.3,0,.17,.19,.17,0x389079);
      }
      g.rod([-2,h,0],[2,h,0],.127,edge);
      a.bells=[];
      for(let i=0;i<3;i++){
        const b=batch(),x=(i-1)*1.32;
        b.rod([0,0,0],[0,-1.15,0],.023,rope);
        b.lathe(0,-1.62,0,[[0,.39],[.08,.32],[.36,.23],[.51,0]],10,[0xffab3d,0x37bcf3,0x6ab941][i],3);
        bandRing(b,0,-1.62,0,.38,.042,brass);
        b.orb(0,-1.73,0,.103,.112,.103,brass);
        const bell=b.mesh(scene);bell.position.set(a.x+x,bed(a.x,a.z)+h,a.z);
        a.bells.push(bell);
      }
    }else return chestMesh();
    return g.mesh(scene);
  }
  let tackle,hook;
  function salvageArt(){
    if(hauling&&!tackle){
      const g=batch();g.rod([0,0,0],[0,0,-1],.026,brass);
      tackle=g.mesh(scene);const h=batch();
      h.lathe(0,0,0,[[0,.22],[.48,.09],[.52,0]],9,brass);
      h.orb(0,0,0,.12,.14,.12,teal);hook=h.mesh(scene);
    }
    if(tackle){
      tackle.visible=hook.visible=hauling;
      if(hauling){
        const p=local(.72,-2.11),q=marks[2],k=.21*chain+.033*sin(loadNet*2.64);
        const x=mix(q.x,p.x,k),z=mix(q.z,p.z,k),y=.32+k;
        hook.position.set(x,y,z);
        tackle.position.set(p.x,1.62,p.z);tackle.lookAt(x,y,z);
        tackle.rotateY(PI);tackle.scale.z=hypot(p.x-x,p.z-z,1.62-y);
      }
    }
    for(const [i,q] of marks.entries()){
      const show=distanceTo(q)<(i===2?48:32)&&(i!==0||!purse.bottle);
      if(!q.m&&show)q.m=relic(i);
      if(!q.m)continue;
      q.m.visible=show;
      if(q.bells)for(const [j,b] of q.bells.entries()){
        b.visible=show;
        const age=s.time-moonTime;
        b.rotation.z=.061*sin(s.time*2+j)+(j===lastBell?.56*sin(age*10)*exp(-3*max(0,age)):0);
      }
      if(!show)continue;
      q.m.position.set(q.x,i===2?0:i?bed(q.x,q.z):swell(s.time,q.x,q.z)+.18,q.z);
      if(!i)q.m.rotation.z=.29*sin(s.time*2.7);
      if(i===4){q.m.rotation.y=PI;q.m.children[0].rotation.x=purse.bottle===5?-1.35:0}
    }
    if(purse.bottle===5&&hull&&!trophy){
      const g=batch();
      for(let i=0;i<8;i++)g.rod([0,0,0],[.26*cos(i*PI/4),.26*sin(i*PI/4),0],.079,brass,.003);
      trophy=g.mesh(hull);trophy.position.set(0,1.96,-4.85);
    }
    if(trophy)trophy.visible=purse.bottle===5;
  }
  field('rigging',0,7);field('livery',0,2);field('boatNights');field('galley');
  const friendsAboard=[],additions=[];
  let rayBow,compass,sailInk,resting=null,snack=0,cookSmoke;
  const upgrades=[['船篷与卧席',5],['货架',9],['稳向龙骨',14]];
  function outfit(){
    if(!hull||!hull.visible)return;
    if(purse.tideSeals&128&&!rayBow){
      const g=batch();
      g.orb(0,1.73,-3.91,.17,.145,.35,brass);
      for(const d of [-1,1]){
        g.face([0,1.85,-4.19],[d*.42,1.94,-3.91],[d*.94,2.22,-3.44],[0,1.76,-3.66],teal);
        g.rod([0,1.83,-4.18],[d*.94,2.22,-3.44],.057,brass,.014);
        g.orb(.115*d,1.8,-4.07,.043,.043,.043,linen);
      }
      rayBow=g.mesh(hull);
    }
    if(rayBow)rayBow.visible=!!(purse.tideSeals&128);
    if(purse.moonArt&&!compass){
      const g=batch();
      g.rod([.78,1,1.62],[.78,1.69,1.62],.093,brass,.056);
      g.ring(.78,1.87,1.62,.244,.035,brass);
      g.rod([.78,1.66,1.62],[.78,2.08,1.62],.082,teal,.012);
      g.orb(.78,1.87,1.62,.079,.079,.079,linen);
      compass=g.mesh(hull);
    }
    if(compass)compass.visible=!!purse.moonArt;
    if(!sailInk)sailInk=cloth.geometry.attributes.paint.array.slice();
    if(cloth.styleNo!==purse.livery){
      const attr=cloth.geometry.attributes.paint,dyes=[linen,0x9fe6d4,0xef9074];
      const rgb=color(dyes[purse.livery]);
      for(let i=0;i<sailInk.length;i+=4)if(sailInk[i+2]>.63)
        for(let j=0;j<3;j++)attr.array[i+j]=sailInk[i+j]*rgb[j]/color(linen)[j];
      attr.needsUpdate=true;cloth.styleNo=purse.livery;
    }
    for(let i=0;i<3;i++){
      const built=!!(purse.rigging&1<<i);
      if(built&&!additions[i]){
        const g=batch();
        if(!i){
          for(const d of [-1,1]){
            g.rod([d*1.09,.97,-1.34],[d*1.09,2.82,-1.34],.048,edge);
            g.rod([d*.81,.97,-2.85],[d*.81,2.77,-2.85],.048,edge);
            g.box(d*.74,1.129,-2.05,.43,.26,1.59,teal);
            g.box(d*.74,1.31,-2.05,.44,.129,1.54,red);
            g.orb(d*.74,1.45,-2.56,.21,.117,.214,linen);
          }
          for(let k=0;k<12;k++){
            const p=(j,z)=>[(j-6)*(.214+.031*(z+1.39)),2.71+.58*sin(j*PI/12),z];
            g.face(p(k,-1.22),p(k+1,-1.22),p(k+1,-3.02),p(k,-3.02),k%3===0?brass:teal,3);
            g.face(p(k,-1.22),p(k+1,-1.22),[(k-5.5)*.214,2.65+.54*sin((k+.5)*PI/12),-1.24],null,linen);
          }
          lantern(g,-1.07,2.49,-1.31,.63);
        }else if(i===1){
          for(const d of [-1,1]){
            g.box(d*1.19,1.14,-.45,.44,.29,1.15,edge);
            for(let j=0;j<3;j++)g.box(d*1.19,1.25,-.86+.37*j,.46,.17,.084,brass);
          }
        }else{
          g.box(0,.48,3.96,.146,1.65,.44,teal);
          g.box(0,.77,3.96,.17,.193,.47,brass);
          for(const d of [-1,1])g.rod([0,.55,3.82],[d*.6,.73,3.69],.055,brass);
        }
        additions[i]=g.mesh(hull);
      }
      if(additions[i])additions[i].visible=built;
    }
    if(!cookSmoke){
      const g=batch();
      for(let i=0;i<6;i++)g.orb(.047*cos(i),i*.075,.054*sin(i*3),.016,.059,.031,linen,3,6);
      cookSmoke=g.mesh(hull);
    }
    cookSmoke.visible=resting?.cook===true;
    if(cookSmoke.visible){
      cookSmoke.position.set(-1.15,1.58+.32*(s.time%1),.32);
      cookSmoke.scale.setScalar(sin(PI*(s.time%1)));
    }
  }
  function passenger(dt){
    const who=afloat()?team()[0]:undefined,t=s.time;
    for(const p of friendsAboard)if(p)p.hide();
    if(who===undefined)return;
    if(pal?.mesh.visible)pal.hide();
    if(who)friends[who]?.hide();
    const x=.93,z=.28,q=local(x,z),y=deckHeight(x,z);
    const face=ship.a+(helm?.37*sin(.69*t):-.93);
    if(!who){
      const p=friendsAboard[0]??=makeDeer(scene,q.x,q.z,.53,face,false,397);
      p.indoor({...q,face,speed:0,distance:0,pause:resting?2:0,home:true},t,dt);
      p.mesh.position.y+=y-.087;
    }else{
      const p=friendsAboard[who]??=littleRig(who,rareCoat(who));
      Object.assign(p,q,{y:y+(who===2?.81:.24),face});
      p.mesh.visible=true;p.pose(t,who===2?.13:0,0,!helm,true);
    }
  }
  function dye(){
    return ['换帆色 · '+['海盐白','薄荷绿','珊瑚绯'][(purse.livery+1)%3],()=>{
      exchange({},{livery:(purse.livery+1)%3});sound.cue('wing');
    }];
  }
  function grants(){
    const i=upgrades.findIndex((a,j)=>!(purse.rigging&1<<j));
    if(i<0)return;
    const [name,cost]=upgrades[i];
    return ['装'+name+' · '+cost+'币',()=>{
      if(!exchange({coins:-cost},{rigging:purse.rigging|1<<i}))return message('风币不足 · 向西找织网渔舟');
      sound.cue('wood');message(name+'已装好');gesture('pet',dock);
    }];
  }
  function restDeck(){
    if(helm||transfer)return;
    if(resting)return ['起身',getUp];
    if(walk.z<-.67){
      if(!(purse.rigging&1))return ['铺卧席',()=>message('在晴湾栈桥花 5 币加装篷舱')];
      return ['入舱歇到清晨',()=>{
        if(storm>.35)return message('先靠岛避风');
        resting={age:0,day:townDay(),before:dusk,cook:false};walk={x:.67,z:-2.18};
        s.sleeping=true;s.face=ship.a;s.homeAction='sleep';dusk=true;
        yaw=ship.a-1.29;pitch=.064;message('推摇杆即可起身');
      }];
    }
    if(walk.z<1.24){
      const fish=['mullet','dace','trout','bream'].find(k=>purse[k]>prime(k)),b=purse.bento;
      const name=b?'热船饭':fish?'烤'+items[fish].name:'煮一杯茶';
      return [name,()=>{
        resting={age:0,cook:true,b,fish:b?null:fish};
        walk={x:-.54,z:.32};s.homeAction='cook';s.face=ship.a-PI*.5;
        yaw=ship.a+1.19;pitch=.23;sound.cue('wood');
      }];
    }
  }
  function getUp(){
    if(resting&&!resting.cook){
      dusk=!!resting.before;label('dusk',dusk?'切换白昼':'切换黄昏');
    }
    if(!resting)return;
    traveller.mesh.rotation.x=0;traveller.mesh.rotation.z=0;
    s.seated=s.sleeping=false;s.homeAction=null;resting=null;
  }
  function onWatch(dt,dx,dz){
    if(!resting)return;
    const a=resting;a.age+=dt;
    if(hypot(dx,dz)>.1){getUp();return}
    if(a.cook&&a.age>=2.52){
      const change=a.fish?{[a.fish]:-1}:{},extra=a.b?{bento:0,sear:0}:{};
      if((!a.b||purse.bento===a.b)&&(!a.fish||purse[a.fish]>prime(a.fish))&&
        exchange(change,{...extra,galley:purse.galley+1})){
        snack=a.b?120:a.fish?76:24;fed=max(fed,snack);
        ringBell(2);message((a.b?'船饭':a.fish?'烤鱼':'热茶')+' · '+snack+' 秒顺风加速');
      }
      getUp();
    }else if(!a.cook&&a.age>=4){
      const tick=a.day*laneTime;
      if(purse.townTick<tick&&exchange({},{townTick:tick,boatNights:purse.boatNights+1})){
        a.before=false;s.energy=1;ringBell(1);message('船上醒来 · '+townDate());
      }
      getUp();
    }
  }
  const wharf={x:111,z:105,title:'绯灯渡口'},customs={x:119.7,z:105.5,title:'灯塔邮站'};
  const rare=['孔雀蓝釉','月白螺','朱砂船漆'];
  field('hold',0,3);field('sentDay');field('delivered');field('landedDay');field('colorsSea',0,7);
  field('via',0,3);field('shipX',0,40000);field('shipZ',0,40000);field('shipA',0,6284);
  let keeper,consignment;
  function dockY(x,z){
    return x>=109.7&&x<119.52&&abs(z-105)<(x<112?2.2:1.37)?1.09+max(0,x-115)*.32:null;
  }
  function wharfArt(g){
    // Plank ramp, stone footing and a two-sided post office. The canopy
    // overhang and raised ridge keep a recognisable silhouette from sea.
    for(let i=0;i<25;i++){
      const x=109.9+i*.39,y=dockY(x,105),d=x<112?2.2:1.37;
      g.box(x,y-.081,105,.38,.162,2*d,tint(0xb56a39,.93+.09*sin(i*31)),0,8);
      if(i%4===0)for(const v of [-1,1]){
        const z=105+v*(d-.11);
        g.rod([x,-5,z],[x,y+.53,z],.151,edge,.13,8,8);
        if(i===0||i===20)lantern(g,x,y+.71,z,.81);
        bandRing(g,x,y+.32,z,.135,.028,brass,0,8);
      }
    }
    const x=120,z=107.66,y=2.36;
    g.box(x,y-.72,z,4.93,1.44,3.36,0x948369,0,14);
    g.box(x,y,z,4.98,.17,3.46,oak,0,8);
    g.box(x,y+1.27,z+.88,4.17,2.57,.224,linen,0,9);
    for(const d of [-1,1]){
      for(const v of [-1,1]){
        g.box(x+d*2.11,y+1.38,z+v*1.21,.19,2.87,.19,edge,0,8);
        g.box(x+d*2.11,y+2.56,z+v*1.21,.37,.21,.34,brass);
      }
      const p=(u,h)=>[x+u,y+3.66-1.09*h+.16*(u/2.83)**4+.22*h**4,z+2.05*h*d];
      for(let i=0;i<24;i++){
        const u=(i-12)*.237;
        g.face(p(u,0),p(u+.237,0),p(u+.237,1),p(u,1),i%3?0x155b67:0x2f817b,6);
        g.rod(p(u,0),p(u,1),.051,0x20818b,.074,6);
        g.rod(p(u,1),p(u+.237,1),.119,brass);
      }
      for(const v of [-1,1])g.rod(p(2.74*v,.99),p(2.74*v,0),.116,red);
      g.rod([x-2.93,y+3.69,z],[x+2.93,y+3.69,z],.119,teal);
      g.box(x+1.21*d,y+1.74,z-1.59,.89,1.46,.12,teal);
      g.box(x+1.21*d,y+1.72,z-1.66,.714,1.34,.092,red);
      g.box(x+1.21*d,y+1.67,z-1.729,.42,.42,.096,brass);
      lantern(g,x+d*2.34,y+2.31,z-1.58,1.43);
      cask(g,x+d*1.81,y+.08,z-.17,1.07);
    }
    g.box(x,y+.59,z-1.47,3.21,1,.53,teal);
    g.box(x,y+1.07,z-1.47,3.47,.115,.79,oak,0,8);
    for(let j=0;j<3;j++)g.lathe(x+.54+j*.32,y+1.14,z-1.45,[[0,.13],[.16,.165],[.29,.078],[.35,.091],[.35,0]],8,[jade,linen,red][j],10);
    for(let i=0;i<5;i++)g.box(x-.72,y+1.17+i*.056,z-1.53,.42,.051,.36,i%2?red:linen,.16*sin(i*3));
    for(let i=0;i<3;i++){
      const h=2.31+.17*i;
      g.rod([123+i*.8,h,104],[123+i*.8,h+2.18,104],.047,oak);
      lantern(g,123+i*.8,h+2.34,104,.94);
    }
  }
  function portLife(dt){
    const d=distanceTo(customs);
    if(d<27){
      if(!keeper)keeper={rig:makeTraveller(scene,()=>2.44,1,false,true),x:120,y:2.44,z:107,phase:0,land:0,bank:0,ring:0,work:0,glance:0,motion:0,face:0};
      keeper.face=steer(keeper.face,Math.atan2(s.x-120,107-s.z),dt*4);
      keeper.time=s.time;keeper.wave=d<4?.38+.38*sin(s.time*3):0;
      keeper.rig.mesh.visible=true;keeper.rig.pose(keeper,dt);keeper.rig.contact.visible=false;
    }else if(keeper)keeper.rig.mesh.visible=false;
    if(!consignment&&purse.hold&&hull){
      const g=batch();
      g.box(0,1.36,2.98,.67,.65,.59,teal);g.box(0,1.61,2.98,.74,.12,.64,brass);
      for(const u of [-.2,.2])g.box(u,1.37,2.98,.056,.71,.66,red);
      g.orb(0,1.41,3.33,.11,.106,.05,jade);
      consignment=g.mesh(hull);
    }
    if(consignment)consignment.visible=!!purse.hold;
  }
  function job(){
    const n=(townDay()+gardenSeason())%3+1;
    if(purse.hold)return ['问交货地点',()=>message('经过月牙屿和棕榈汀，隔天到晴湾南栈桥交货')];
    if(purse.landedDay===townDay())return ['听风信',()=>message('明天有新货 · 在船篷休息或自由探索')];
    return ['装船 · '+rare[n-1],()=>{
      if(hypot(ship.x-wharf.x,ship.z-wharf.z)>18)return message('把船停到邮站西边的栈桥');
      if(exchange({},{hold:n,sentDay:townDay(),via:0})){
        gesture('pet',customs);target=1;sound.cue('wood');message('先到月牙屿，再往西 · 明日起回晴湾交货');
      }
    }];
  }
  function delivery(){
    const n=purse.hold,name=rare[n-1];
    if(purse.via<3)return ['查看货单',()=>{target=purse.via&2?0:1;message('还缺航印 · 驾船经过'+isles[target].title)}];
    if(townDay()<=purse.sentDay)return ['查看到货日',()=>message('明早开始收货 · 船篷可以过夜')];
    return ['卸下'+name,()=>{
      const income=26+n*4;
      if(exchange({coins:income},{hold:0,via:0,landedDay:townDay(),delivered:purse.delivered+1,colorsSea:purse.colorsSea|1<<(n-1)})){
        sound.cue('wood');ringBell(2);gesture('pet',dock);message(name+'已交 · '+income+' 风币，船旗添一枚航印');
      }
    }];
  }
  function stamps(){
    if(!purse.hold||transfer)return;
    for(const i of [1,0])if(distanceTo(isles[i])<28&&!(purse.via&1<<i)){
      if(exchange({},{via:purse.via|1<<i})){
        target=purse.via===3?-1:1-i;message('盖上'+isles[i].title+'航印');ringBell(i);
      }
    }
  }
  // Store the last safe anchor only. No velocities, timers, half dinners
  // or rewards are replayed on resume.
  let checkpoint=0;
  function logPosition(){
    if(!afloat()||transfer)return;
    const x=Math.round(20000+ship.x*100),z=Math.round(20000+ship.z*100),a=Math.round(((ship.a%TAU+TAU)%TAU)*1000);
    if(purse.shipX===x&&purse.shipZ===z&&purse.shipA===a)return;
    Object.assign(purse,{shipX:x,shipZ:z,shipA:a});bank();
  }
  function savedShip(){
    if(!purse.shipX||!purse.shipZ)return;
    const v={x:(purse.shipX-20000)*.01,z:(purse.shipZ-20000)*.01,a:purse.shipA*.001};
    if(abs(v.x)>168||v.z>183||v.z< -168||bed(v.x,v.z)>-.7||hypot(v.x-home.x,v.z-home.z)<7)return;
    return v;
  }
  function recover(){
    const v=savedShip();if(!v)return;
    Object.assign(ship,v,{trim:0,v:0,cloth:0,rudder:0});
    arrive(v.x,v.z,v.a);s.y=1;board();transfer=null;
    if(purse.hold)target=purse.via===3?-1:purse.via&2?0:1;
    message('已收帆 · 从上一次锚点继续');
  }
  function logbook(){
    if(purse.hold)note('货舱 · '+rare[purse.hold-1]+'　'+(townDay()>purse.sentDay?'可交货':'明日起交')+'　月牙屿'+(purse.via&2?' ✓':' ○')+' 棕榈汀'+(purse.via&1?' ✓':' ○'));
    else note('绯灯港 · 西栈桥上岸，到红幡邮站接一份跨日货单。');
  }
  window.addEventListener('pagehide',logPosition);
  let offshore=false;
  function art(dt){
    // Retire visible groups once when returning to the interior.
    const active=afloat()||s.z>45||distanceTo(ship)<68;
    if(!active&&!offshore)return;
    offshore=active;
    portLife(dt);
    if(resting&&!resting.cook){
      const p=local(.74,-1.16);
      traveller.mesh.rotation.set(PI/2,-ship.a+PI,0,'YXZ');
      traveller.mesh.position.set(p.x,deckHeight(.74,-1.16)+.766,p.z);
      traveller.contact.visible=false;
    }
    passenger(dt);
    salvageArt();
    traffic(dt);supply();
    if(s.z>95&&s.x>-118||afloat()){
      shoal??=pelagic();shoal.update(s.time,dt);
    }else if(shoal)shoal.mesh.visible=false;
    reveals();
    if(afloat()||s.z>98&&s.x> -105)record();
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
      sailingArt(ship);outfit();pennants();
      wheel.rotation.z=-ship.rudder*1.5;
    }
  }
  function start(){
    stopTrip();
    Object.assign(ship,home,{v:0,trim:0,cloth:0,rudder:0});
    arrive(dock.x,dock.z,PI-.14);s.y=1.17;pitch=.26;
  }
  const isles=[
    {x:-49,z:151,w:12,d:10,title:'棕榈汀',hint:'南偏东的椰影',color:0x32ae83},
    {x:28,z:153,w:14,d:10,title:'月牙屿',hint:'两道白石拱',color:0x8cbad2},
    {x:126,z:105,w:14,d:13,title:'绯灯港',hint:'东南红顶塔',color:0xca573c}
  ];
  field('isles',0,7);field('pagesSea',0,65535);
  let target=0;
  function nearest(){
    return isles.findIndex(p=>distanceTo(p)<p.w+5.3);
  }
  function guide(){
    const q=isles[target]||fleet[target-3]||marks[target-6]||dock;
    if(distanceTo(q)>5)pointTo(q,target<0?'晴湾':target>=3?q.title:purse.isles&1<<target?q.title:'未绘海岸');
  }
  // Patch a few hundred lattice points after the original tree seed pass.
  // Water depth, the diagonals underfoot and the new sand share one sample.
  function contour(q,x,z){
    const a=Math.atan2(z,x),r=hypot(x/q.w,z/q.d)+.066*sin(a*5+q.x)+.034*cos(a*9);
    const shelf=2.5-3.6*sstepGL(.44,1.19,r)-max(0,r-1.04)*34;
    const cut=q===isles[1]?4.9*exp(-.04*x*x-.028*(z+7)**2):0;
    const ledge=(q===isles[0]?1.35:q===isles[1]?2.83:3.65)*exp(-.066*(x-4)**2-.078*(z-2)**2);
    const peak=shelf-cut+ledge+.74*sin(.48*x)*sin(.21*z)*(q===isles[0]?1:0)+.25*sin(x*.57+z)*cos(z*.33);
    if(q===isles[2]){
      const rise=1.09+max(0,x+11)*.32;
      const floor=x< -6.45?min(rise-.27,peak):2.31;
      return mix(floor,peak,sstepGL(1.4,3.4,max(0,abs(x+6)-1.81,abs(z-1.7)-2.19)));
    }
    return peak;
  }
  function blocked(x,z,y){
    if(z<84)return false;
    if(abs(z-155.62)<.49&&abs(x-33)<2.24)return true;
    const q=isles[2];
    if(abs(x-120)<2.36&&z>105.83&&z<109.19)return true;
    if(hypot(x-q.x-4,z-q.z-2)<2.06)return true;
    for(const [a,h] of [[-6,2.93],[5,4.16]])
      if(abs(z-154-(a>0?2:0))<(a>0?.98:2.24)&&abs(abs(x-28-a)-h)<1.12)return true;
    return false;
  }
  function init(){
    const tex=uniforms.landMap.value,map=tex.image.data;
    for(const q of isles){
      const n=q.w+5;
      for(let z=-n;z<=n;z++)for(let x=-n;x<=n;x++){
        const i=(q.z+z+192)*grid+q.x+x+192,h=contour(q,x,z);
        if(h<=heights[i])continue;
        heights[i]=h;
        const v=(h+32)*255/128;
        map[i*4]=floor(v);map[i*4+1]=Math.round(255*(v%1));map[i*4+2]=0;
      }
    }
    tex.needsUpdate=true;
  }
  function palm(g,x,y,z,h,r){
    const sway=.49*h*(r()-.5),v=.18*h*(r()-.5);
    const trunk=t=>[x+sway*t*t,y+t*h,z+v*t];
    for(let k=0;k<14;k++)g.rod(trunk(k/14),trunk((k+1)/14),.19-k*.005,tint(0xb47745,.67+.44*r()),.158-k*.005,7);
    const [X,Y,Z]=trunk(1);
    for(let i=0;i<12;i++){
      const a=i*2.4,f=i/12,c=tint(i%2?0x47944c:0x7da939,.8+.34*r());
      const p=(u,v=0)=>[X+h*u*cos(a)-v*sin(a),Y+h*(u*(1.19+f)-2.65*u*u)-abs(v)*.32,Z+h*u*sin(a)+v*cos(a)];
      for(let j=0;j<8;j++){
        const k=.082-.026*f,u=k*j,w=.08*h*sin(PI*(j+.5)/8);
        for(const d of [-1,1])g.face(p(u),p(u+k),p(u+k*1.27,d*w*.76),p(u+k*.43,d*w),tint(c,1+.115*d),19+.32*u/.66);
      }
    }
    for(let i=0;i<4;i++)g.orb(X+.23*cos(i*2),Y-.11,Z+.19*sin(i*2),.147,.19,.14,i%2?0xdb9634:0x916433);
  }
  function foliage(g,x,y,z,r,k){
    const rose=k===2?0xe87559:k===1?0xd4b0ed:0xffca48;
    for(let i=0;i<8;i++){
      const a=i*2.4,h=.14+.43*r(),v=(d,l,t)=>[x+d*cos(a)-l*sin(a),y+t,z+d*sin(a)+l*cos(a)];
      g.face(v(0,0,-.08),v(.14,.064,h*.58),v(h*.87,0,h),v(.12,-.066,h*.62),i%2?0x4a9c6d:0xa4bd47,8);
      if(i%4===1){
        g.rod(v(0,0,-.09),v(.07,0,h),.014,0x357051,.01,4);
        for(let t=0;t<5;t++)g.orb(...v(.07+.074*cos(t*1.26),.074*sin(t*1.26),h+.03),.058,.055,.062,t%2?rose:linen,0,4);
        g.orb(...v(.07,0,h+.055),.053,.052,.053,brass,0,4);
      }
    }
  }
  function arch(g,x,y,z,k){
    const p=(a,r,d)=>[x+k*r*cos(a),y+k*r*sin(a),z+k*d];
    for(let i=0;i<12;i++){
      const a=i*PI/12,b=(i+1)*PI/12,c=tint(0xdbcfb4,.81+.13*cos(i*8));
      for(const d of [-.59,.59])g.face(p(a,3.5,d),p(b,3.5,d),p(b,2.35,d),p(a,2.35,d),c);
      for(const w of [2.35,3.5])g.face(p(a,w,-.59),p(b,w,-.59),p(b,w,.59),p(a,w,.59),c);
      if(i>1&&i<10)g.orb(...p(a,3.46,0),.67*k,.29*k,.66*k,0x618557);
      for(const d of [-1,1]){
        const t=d*.596;
        g.face(p(a,2.55,t),p(b,2.55,t),p(b,2.42,t),p(a,2.42,t),0x759689);
        g.face(p(a,3.44,t),p(a+.012,3.44,t),p(a+.012,2.39,t),p(a,2.39,t),0x958576);
        if(i%3===1){
          const m=(a+b)*.5;
          g.face(p(m,3.24,t),p(m+.046,2.96,t),p(m,2.68,t),p(m-.046,2.96,t),0x947457);
          g.orb(...p(m,2.96,t),.087*k,.094*k,.06*k,jade,4,6);
        }
        if(i>1&&i<11&&i!==6){
          const [X,Y,Z]=p(a,3.46,t),l=2+i%3;
          for(let j=0;j<l;j++){
            const v=j*.22*k,dx=(j%2?.14:-.14)*k;
            g.rod([X,Y-v,Z],[X,Y-v-.25*k,Z],.033,0x45865e,.021,4);
            g.face([X,Y-v,Z],[X+dx,Y-v+.05,Z+d*.12],[X+1.3*dx,Y-v-.23,Z+d*.09],[X,Y-v-.14,Z],j%2?0x619752:0x39725d,19.17);
          }
        }
      }
    }
    for(const d of [-1,1])g.lathe(x+k*d*2.93,y,z,[[-3,.94],[.06,.72],[.25,.64]],7,0xbdada2);
  }
  function tower(g,x,y,z){
    const stack=(a,b,r,t,c)=>g.lathe(x,y,z,[[a,r],[b,t],[b,0]],12,c);
    stack(-3,.69,2.44,2,edge);stack(.69,7,1.8,1.26,linen);
    for(const h of [.74,3.2,5.88])stack(h,h+.72,1.93-.081*h,1.85-.081*h,red);
    stack(6.94,7.23,1.83,1.86,teal);stack(7.23,8.97,.86,.86,0xffc258);
    for(let i=0;i<12;i++){
      const a=i*PI/6,u=cos(a),v=sin(a);
      g.rod([x+u,y+7.1,z+v],[x+u,y+9.12,z+v],.072,edge);
      g.rod([x+u*1.78,y+7.1,z+v*1.78],[x+u*1.78,y+7.89,z+v*1.78],.041,teal);
      if(i%3===0){
        g.box(x+u*1.66,y+2.17,z+v*1.66,.13,.87,.43,teal,-a);
        g.box(x+u*1.74,y+2.17,z+v*1.74,.05,.58,.27,brass,-a);
      }
    }
    bandRing(g,x,y+7.91,z,1.78,.065,brass);
    stack(9,9.18,1.44,1.57,edge);stack(9.18,10.68,1.61,.13,red);
    g.orb(x,y+10.76,z,.21,.31,.21,brass);
  }
  function coast(q,k){
    let g=batch();const n=q.w+4,stride=2*n+1,r=sequence(7247+k*88);
    for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){
      const x=q.x+i,z=q.z+j,y=bed(x,z);
      const shade=k===2?hypot(i-4,j-2):hypot(i+4,j-2);
      const c=tint(blend(0xe8bc79,k===1?0x4e9678:k===2?0x849448:0x65a946,sstepGL(.51,1.63,y)),.61+.38*sstepGL(.4,4.7,shade));
      const v=g.point(x,y,z,tint(c,.935+r()*.13),1);
      if(i>-n&&j>-n&&y>-5)g.quad(v-stride-1,v-1,v,v-stride);
    }
    const sand=object(scene,g.geometry(),material('soil'));g=batch();
    // Ribbon grass rises out of the actual triangle, never the analytic hill.
    for(let i=0;i<540;i++){
      const a=r()*TAU,t=Math.sqrt(r())*.91,x=q.x+q.w*t*sin(a),z=q.z+q.d*t*cos(a),y=bed(x,z);
      if(k===1&&abs(x-33)<1.94&&z<156)continue;
      if(k===2&&x<123.3&&z>101.7&&z<109.8||y<1.05||abs(x-q.x+.75*sin(z))<1.12)continue;
      const c=tint(k===1?0x56936b:k===2?0xbaa449:0x9fbf39,.68+.54*r());
      for(let j=0;j<8;j++){
        const h=.15+r()*.37,X=x+r()-.5,Z=z+r()-.5,Y=bed(X,Z)-.041;
        const v=g.point(X-.047,Y,Z,tint(c,.55),19);
        g.point(X+.047,Y,Z+.06,c,19);g.point(X+.13*sin(j),Y+h,Z+.18*cos(j),tint(c,1.18),19.19);
        g.tri(v,v+1,v+2);
      }
    }
    for(let i=0;i<79;i++){
      const a=2.4*i,d=i<34?.86+.13*r():.45+.43*r(),x=q.x+q.w*d*cos(a),z=q.z+q.d*d*sin(a),y=bed(x,z);
      if(k===1&&abs(x-33)<1.94&&z<156)continue;
      if(k===2&&x<123.3&&z>101.7&&z<109.8)continue;
      if(i<34){
        const w=.22+r()**3*1.15;
        if(i%4!==1)g.lathe(x,y-.25,z,[[-1,w],[.32*w,w*1.1],[w*.74,.74*w],[w*.85,0]],6,tint(0x957f71,.87+r()*.45));
      }else if(y>.74)foliage(g,x,y-.05,z,r,k);
    }
    if(k===1){
      // Deepen the western vault into a walk-through grotto.
      for(const off of [-1.36,1.36]){
        arch(g,q.x-6,3.11,q.z+1+off,1.05);
        for(const d of [-1,1])for(let n=0;n<5;n++){
          g.rod([q.x-6+d*1.99,4.19,q.z+off+n*.49],[q.x-6+d*1.97,3.07+.47*sin(n),q.z+off+n*.49],.078,0x379487,.041,5,4);
        }
      }
      arch(g,q.x-6,3.12,q.z+1,1);arch(g,q.x+5,5.98,q.z+3,1.42)}
    if(k===1)moonVault.facade(g,sand);
    if(k===2)wharfArt(g);
    if(k===2)tower(g,q.x+4,5.9,q.z+2);
    for(const [u,v,h] of k===0?[[4,1,6],[6,2,4.7],[-5,-1,4],[-3,4,4.8],[2,-4,3.55]]:k===2?[[-4,-3,5],[8,-3,4.3]]:[[1,5,3.6]]){
      const x=q.x+u,z=q.z+v;palm(g,x,bed(x,z)-.13,z,h,r);
    }
    // A grove leans away from the prevailing wind on the leeward rim.
    for(const [u,v,h] of k===0?[[-6,2,2.55],[7,-2,2.12]]:k===1?[[9,1,2.41],[-8,4,2.09]]:[[-2,8,4.3],[-6,-8,3.12],[6,-6,3.7]]){
      const x=q.x+u,z=q.z+v,y=bed(x,z),ink=k===2?0xc95132:k===1?0x578c89:0x34735a;
      g.rod([x,y-.41,z],[x+.32,y+h,z],.23,edge,.071,7,16);
      for(let j=0;j<7;j++){
        const a=j*2.4,X=x+cos(a)*1.33+.44,Y=y+h-.41+.58*sin(j*7.2),Z=z+sin(a)*1.26;
        g.rod([x+.18,y+h*.46,z],[X,Y,Z],.11,oak,.03,6,16);
        for(let f=0;f<3;f++)g.orb(X+.47*sin(f*2),Y+f*.25,Z+.38*cos(f*2),1,.72,.96,tint(ink,.87+.16*f),2,6);
      }
      g.orb(x+.39,y+h+.76,z,1.42,1.25,1.37,tint(ink,1.12),2);
    }
    g.mesh(sand);return sand;
  }
  function reveals(){
    for(const [k,q] of isles.entries()){
      const d=distanceTo(q),show=d<92;
      if(show&&!q.mesh)q.mesh=coast(q,k);
      if(q.mesh)q.mesh.visible=show;
      if(d<23&&!(purse.isles&1<<k)){
        exchange({},{isles:purse.isles|1<<k});ringBell(1);message('海图添上了「'+q.title+'」');
      }
    }
    const col=floor((s.x+110)/70),row=floor((s.z-54)/33);
    if(afloat()&&col>=0&&row>=0&&col<4&&row<4){
      const bit=1<<(row*4+col);
      if(!(purse.pagesSea&bit))exchange({},{pagesSea:purse.pagesSea|bit});
    }
  }
  function parchment(){
    const sheet=document.createElement('canvas');sheet.width=660;sheet.height=336;
    sheet.style.cssText='width:100%;border-radius:16px;display:block;margin:.6em 0';
    const c=sheet.getContext('2d'),u=x=>2.3*(x+113),v=z=>2.43*(z-51);
    c.fillStyle='#185360';c.fillRect(0,0,660,336);
    for(let i=0;i<16;i++){
      const x=u(i%4*70-110),z=v(floor(i/4)*33+54);
      c.fillStyle=purse.pagesSea&1<<i?'#2a8286':'#34626e';c.fillRect(x,z,159,78);
    }
    for(let z=51;z<187;z++)for(let x=-113;x<=172;x++){
      if(z>125&&x<80||x>=104&&z>=78)continue;
      const h=bed(x,z);if(h<-.6)continue;
      c.fillStyle=h<1.34?'#f3d597':'#809762';c.fillRect(u(x),v(z),3,3);
    }
    c.textAlign='center';c.font='bold 23px sans-serif';
    for(const [i,q] of [dock,...isles].entries()){
      const known=!i||purse.isles&1<<(i-1);
      c.fillStyle=known?'#f2d798':'#b9d2cf';c.beginPath();c.ellipse(u(q.x),v(q.z),known?25:17,17,0,0,TAU);c.fill();
      c.fillStyle='#173849';c.fillText(!i?'港':known?'✦':'?',u(q.x),v(q.z)+8);
      if(i-1===target){c.strokeStyle='#fff1a6';c.lineWidth=4;c.beginPath();c.arc(u(q.x),v(q.z),30,0,TAU);c.stroke()}
    }
    c.fillStyle='#ffac76';
    for(const [i,p] of fleet.entries())if(i!==2||townDay()!==purse.ropeDay)c.fillText('◆',u(p.x),v(p.z));
    c.save();c.translate(u(ship.x),v(ship.z));c.rotate(ship.a);c.fillStyle='white';c.beginPath();c.moveTo(0,-17);c.lineTo(-11,10);c.lineTo(0,6);c.lineTo(11,10);c.fill();c.restore();
    c.fillStyle='#ffedad';c.fillText('北 ↑',606,37);el('entries').append(sheet);
    for(const [i,q] of [dock,...isles].entries()){
      const name=i?(purse.isles&1<<(i-1)?q.title:q.hint):'晴湾南栈桥';
      entry((target===i-1?'✦ ':'')+name+' · '+Math.round(hypot(ship.x-q.x,ship.z-q.z))+' m',()=>{
        target=i-1;backToWorld();message('航标 · '+name);hud();
      });
    }
  }
  // A pilot's pennant records different skills. Repeated sales alone
  // cannot earn every stripe. The time trial has no failure timeout.
  field('voyageBest',0,9999999);field('regattas');field('ensign',0,5);
  const ranks=['见习水手','见习领航员','潮汐向导','远航领队','群岛航海家','星海引航人'];
  let circuit=null,stripes=[],lastRankCheck=-1;
  function feats(){
    return [
      [purse.isles!==0,'绘出第一座岛'],[purse.wildSea&1,'跟海豚同行'],
      [purse.isles===7,'走遍三岛'],[purse.seaTrades,'在海上完成一笔买卖'],
      [purse.seaAid,'帮小艇脱困'],[purse.survivedSea,'在阵风里找到避风处'],
      [purse.bottle===5,'打开月洞的藏潮匣'],[purse.delivered,'交付一次跨日邮件'],
      [purse.wildSea===7,'见过三类海洋生灵'],[purse.regattas,'完成环岛航行']
    ];
  }
  function record(){
    if(lastRankCheck<=s.time&&s.time-lastRankCheck<.45)return;
    lastRankCheck=s.time;
    const rank=floor(feats().filter(a=>a[0]).length/2);
    if(rank>purse.ensign&&exchange({},{ensign:rank})){
      ringBell(3);message('船旗添了金线 · '+ranks[rank]);
    }
  }
  function pennants(){
    if(!vane||!hull.visible)return;
    for(let i=0;i<5;i++){
      if(!stripes[i]&&purse.ensign>i){
        const g=batch(),z=-.13-i*.164;
        g.rod([.01,7.14-i*.008,z],[.01,7.4-i*.025,z],.027,brass);
        stripes[i]=g.mesh(vane);
      }
      if(stripes[i])stripes[i].visible=i<purse.ensign;
    }
  }
  function startRun(){
    if(!closePier()||!afloat()||transfer||!helm||abs(ship.v)>.6)return message('在晴湾南栈桥停稳，掌舵后出发');
    circuit={leg:0,age:0};target=0;backToWorld();message('追逐南风 · 棕榈汀、月牙屿、绯灯港，再回晴湾');
  }
  function lap(dt){
    if(!circuit)return;
    const q=circuit;target=q.leg===3?-1:q.leg;
    q.age+=dt;
    if(target>=0&&distanceTo(isles[target])<23){
      message('绕过'+isles[target].title);q.leg++;ringBell(1);
    }else if(target<0&&closePier()&&abs(ship.v)<.7){
      const t=max(1,Math.round(q.age*10)),pb=!purse.voyageBest||t<purse.voyageBest;
      if(exchange({coins:pb?23:7},{voyageBest:pb?t:purse.voyageBest,regattas:purse.regattas+1})){
        ringBell(2);message((pb?'最佳航程':'平安返航')+' · '+t/10+' 秒');
      }
      circuit=null;
    }
  }
  function journal(){
    const list=feats(),grade=purse.ensign;
    note(ranks[grade]+' · '+list.filter(a=>a[0]).length+'/10　每两项在船旗添一道金线');
    for(const [done,title] of list)note((done?'✦  ':'◇  ')+title);
    note('藏品 · '+rare.map((a,i)=>purse.colorsSea&1<<i?a:'未交付').join('　'));
    note('海上交易 '+purse.seaTrades+' 次 · 救援 '+purse.seaAid+' 次 · 远邮 '+purse.delivered+' 封');
  }
  function racePage(){
    note('从晴湾出发，依次靠近棕榈汀、月牙屿、绯灯港。回栈桥收帆停稳。中途离船结束计时，货物照常保留。');
    note(purse.voyageBest?'个人最佳 '+purse.voyageBest/10+' 秒 · 环行 '+purse.regattas+' 次':'首次回港奖励 23 风币。没有时间限制。');
    if(circuit)entry('结束计时',()=>{circuit=null;backToWorld()});
    else if(closePier()&&afloat()&&helm&&!transfer&&abs(ship.v)<.6)entry('升旗计时',startRun,'on');
    else note('在晴湾栈桥掌舵，停稳后可升旗。');
  }
  function chart(){
    label('bookTitle','栖风号 · '+ranks[purse.ensign]);
    label('teach','✦ 学开船');
    el('teach').onclick=()=>{
      const list=el('entries');
      list.querySelector('.partitions button:nth-child(2)').click();
      list.scrollTop=0;
    };
    pageGroups(['航线','船务','航印','环岛'])(
      ()=>{
        parchment();
        if(!afloat()&&savedShip())entry('从上次锚点续航',()=>travel(()=>{recover();return trip}),'on');
        if(distanceTo(dock)>8&&!afloat())entry('去晴湾南栈桥',()=>travel(start),'on');
        entry('月潮遗迹 · 双拱东侧',()=>{target=1;backToWorld();message('月牙屿北岸 · 找到两行金灯')});
        if(purse.bottle<5)entry('漂流瓶 · '+hints[purse.bottle],()=>{target=6+purse.bottle;backToWorld();message(hints[purse.bottle])});
        else note(hints[5]);
        for(const [i,f] of fleet.entries())if(i!==2||purse.ropeDay!==townDay())
          entry('◆ '+f.title+' · '+Math.ceil(distanceTo(f))+' m',()=>{route(3+i);backToWorld();message('靠近后收帆停稳')});
        if(afloat())entry('人船一起回晴湾',()=>travel(start));
      },
      ()=>{
        note('① 在栈桥尽头点登船。点升帆，船会自己往前走。');
        note('② 轻轻往左推摇杆，箭头朝上就松手。前方有椰子树。点船头可以看得更清楚。');
        note('③ 靠近沙滩点收帆。慢慢滑到岸边，点系缆上岸。碰到浅滩就下拉倒船。');
        note('④ 去船边重新登船。打开旅册，选航线里的晴湾，跟箭头回栈桥。');
        note('松舵后往船头走。桅杆旁有炉子，前面是卧席。跳海后游回船边即可爬上来。');
        note('月牙屿以东有雾和移动雨带。阵风时降半帆，停在近岸等风小。');
        if(distanceTo(dock)<9){
          const option=dye();entry(...option);
          const upgrade=grants();
          if(upgrade&&!afloat())entry(upgrade[0],()=>{backToWorld();upgrade[1]()});
        }
        note('码头改装 · '+upgrades.map(([name,cost],i)=>name+(purse.rigging&1<<i?' ✓':' '+cost+' 币')).join('　'));
        logbook();
        note('盐桶 '+purse.kegs+'/'+capacity()+' · 渔舟卖 '+prices().cost+' 币，商船收 '+prices().bid+' 币。今日还能购 '+(capacity()-(purse.haulDay===townDay()?purse.haulQty:0))+' 桶。');
        note(['白腹海豚 · 与船同游','潮背鲸 · 母子同行','黑冠燕鸥 · 追鱼'].map((v,i)=>purse.wildSea&1<<i?'✦ '+v:['顺风满帆','在两岛之间静候','棕榈汀西北方'][i]).join('　'));
      },journal,racePage);
  }
  function offer(){
    if(s.depth>.25||s.diving||s.draft)return;
    if(!s.swimming&&distanceTo(customs)<2.38)return [job()];
    if(!s.swimming&&distanceTo(wharf)<2.18&&distanceTo(ship)<11.4)return [['登船 · 栖风号',board]];
    const clue=ashore();if(clue)return clue;
    const p=project(s);
    if(!s.swimming&&distanceTo(dock)<1.96&&closePier()){
      const buy=purse.hold?delivery():savedShip()?['从锚点续航',recover]:grants();
      return [['登船 · 栖风号',board],buy||dye()];
    }
    if(abs(p.x)<2.93&&abs(p.z)<4.39||distanceTo(dock)<1.75&&closePier())
      return [[s.swimming?'爬上船':'登船 · 栖风号',board]];
    if(!s.swimming&&distanceTo(ship)<6.46&&nearest()>=0)return [['解缆登船',board]];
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
    logPosition();getUp();circuit=null;hauling=false;assist=0;bow=false;helm=false;s.helm=null;ship.v=ship.trim=0;transfer=walk=null;
    el('run').hidden=false;delete el('goal').dataset.sea;
  }
  function leave(to,wet){
    s.helm=null;ship.v=ship.trim=0;
    logPosition();transfer={...s,age:0,wet,to};
  }
  function landAt(to,wet){
    stopTrip();arrive(to.x,to.z,ship.a);s.y=wet?0:surface(s.x,s.z,1.2);
    s.swimming=wet;sound.cue(wet?'splash':'wood');
  }
  function act(){
    if(transfer)return;
    const life=restDeck();if(life)return life[1]();
    if(!helm){helm=true;transfer={...s,age:0};walk={x:0,z:2.26};yaw=ship.a-.31;pitch=.32}
    else{ship.trim=ship.trim===1&&storm>.38?.5:ship.trim?0:1;sound.cue(ship.trim?'wing':'reel')}
  }
  function jump(){
    if(resting){getUp();return true}
    if(!transfer){
      if(helm){if(bow)outlook();helm=false;ship.trim=0;s.helm=null;message('向前推摇杆 · 从桅杆两边绕过去')}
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
    if(transfer||resting)return;
    if(!helm&&restDeck())return ['回到舵前',()=>{getUp();walk.z=2.25;act()}];
    if(distanceTo(wharf)<9&&abs(ship.v)<1)return ['登岸 · 绯灯港',()=>leave(wharf,false)];
    const find=flotsam();if(find)return find;
    const trade=business();if(trade)return trade;
    if(abs(ship.v)>.9)return;
    if(closePier())return ['走上栈桥',()=>leave(dock,false)];
    for(const side of [0,-1,1,-2,2,3,-3,4]){
      const q=local(5.72*sin(side*PI/4),-5.72*cos(side*PI/4));
      if(bed(q.x,q.z)>-.5&&bed(q.x,q.z)<2.45)return ['系缆上岸',()=>leave(q,false)];
    }
  }
  function hud(){
    el('jump').hidden=!!resting;el('run').hidden=!helm||!!transfer;label('runLabel',bow?'船尾':'船头');el('goal').dataset.sea='';
    label('goal',transfer?transfer.to?'离船':'扶稳船舷':helm?(storm>.48?(ship.trim===.5?'半帆 · ':'风暴 · '):fogSea>.55?'海雾 · ':'')+'风 '+['↑','↗','→','↘','↓','↙','←','↖'][(Math.round((ship.breeze-ship.a)*4/PI)%8+8)%8]+'　'+(ship.v*1.944).toFixed(1)+' 节': '甲板 · 自由走动');
    if(circuit)label('goal','环岛 '+circuit.leg+'/3 · '+(circuit.age).toFixed(1)+' 秒');
    guide();
    label('jumpLabel',helm?'松舵':resting?'起身':'跳海');
    if(!helm){
      label('goal',resting?resting.cook?'炉火正暖':'舱灯渐暗':'往船头走 · 炉火和卧席');
      const life=restDeck();if(life)return life[0];
    }
    return transfer?transfer.to?'离船中':'登船中':!helm?'掌舵':ship.trim===1&&storm>.38?'降半帆':ship.trim?'收帆':'升帆';
  }
  function safe(x,z,a){
    for(const [i,f] of fleet.entries())if((i!==2||purse.ropeDay!==townDay())&&hypot(f.x-x,f.z-z)<5.25&&hypot(f.x-x,f.z-z)<hypot(f.x-ship.x,f.z-ship.z))return false;
    if(hypot(x-marks[2].x,z-marks[2].z)<5.2&&hypot(x-marks[2].x,z-marks[2].z)<hypot(ship.x-marks[2].x,ship.z-marks[2].z))return false;
    if(abs(z-105)<5.2&&x>105.45&&x<118&&hypot(x-wharf.x,z-wharf.z)<hypot(ship.x-wharf.x,ship.z-wharf.z))return false;
    if(abs(x)>168||z>183||z< -168)return false;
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
    if(hauling){
      if(distanceTo(marks[2])>7.5||abs(ship.v)>1){hauling=false;message('钩索收回了')}
      else loadNet+=dt;
    }
    lap(dt);stamps();if((checkpoint+=dt)>3){checkpoint=0;logPosition()}
    onWatch(dt,dx,dz);snack=max(0,snack-dt);
    rescue(dt);
    const b=ship,turn=helm&&!transfer?clamp(dx,-1,1):0;
    b.rudder+=(turn-b.rudder)*(1-exp(-5*dt));
    const a=b.a+(b.rudder*(.91+.22*b.v/6)+storm*b.trim*b.trim*(blessing(2)?.45:1)*(purse.rigging&4?.12:.38)*sin(s.time*2))*dt;
    if(safe(b.x,b.z,a)){yaw+=a-b.a;b.a=a}
    b.cloth+=(b.trim-b.cloth)*(1-exp(-3.6*dt));
    const knots=seaStep(b,dt)*(snack>0?1.14:1);
    const desired=helm&&dz<-.32?-2.1:b.trim*knots;
    if(helm&&b.v>2&&floor((s.time-dt)*1.6)!==floor(s.time*1.6))sound.cue('water');
    b.v+=(desired-b.v)*(1-exp(-dt*(desired<b.v?2.6:1.07)));
    const q=local(0,-b.v*dt);
    if(safe(q.x,q.z,b.a))Object.assign(b,q);
    else{if(abs(b.v)>1.2)message(abs(q.x)>168||q.z>183||q.z< -168?'已到海图边缘 · 转舵返航':'前方受阻 · 下拉倒船，转舵离开');b.v=b.trim=0}
    if(!helm){
      const push=min(1,hypot(dx,dz)),dir=yaw+Math.atan2(dx,dz);
      if(push>.03){
        let x=walk.x+sin(dir-b.a)*dt*2.43*push,z=clamp(walk.z-cos(dir-b.a)*dt*2.43*push,-2.8,2.92);
        for(const [center,r] of [[1.48,.48],[-.93,.43]]){
          if(hypot(x,z-center)<r){
            x+=Math.sign(x||-1)*dt*2.47;
            if(abs(x)<r)z=walk.z;
          }
        }
        if(hypot(x,z+.93)>.41&&hypot(x,z-1.48)>.46&&!(x<-.67&&abs(z-.3)<.54)){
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
      if(u>=1){transfer=null;sound.cue('wood');if(!purse.isles&&!circuit)message('升帆出港 · 左右掌舵，下拉倒船')}
    }
  }
  function lensSea(){
    if(bow){
      const p=local(0,-5.22);
      camera.position.set(p.x,2.19+.53*ship.heave,p.z);
      camera.lookAt(p.x+sin(yaw),camera.position.y-Math.tan(pitch),p.z-cos(yaw));return;
    }
    if(resting){
      const k=resting.cook?3.56:3.87;
      camera.position.set(s.x-k*sin(yaw),s.y+1.4+k*sin(pitch),s.z+k*cos(yaw));
      camera.lookAt(s.x,s.y+.83,s.z);return;
    }
    const d=helm?zoom*1.56+2:zoom,r=d*cos(pitch);
    camera.position.set(s.x-r*sin(yaw),max(1.22,s.y+1.45+d*sin(pitch)),s.z+r*cos(yaw));
    camera.lookAt(s.x+sin(ship.a)*(helm?2:0),s.y+(helm?1.74:1.03),s.z-cos(ship.a)*(helm?2:0));
  }
  events.push({draw:art,reset(){
    getUp();target=0;circuit=null;snack=storm=fogSea=checkpoint=0;refuge=false;
    Object.assign(ship,home,{trim:0,v:0,cloth:0,rudder:0});
  }});
  return {wharf,dockY,savedShip,marks,weather,band,water,get storm(){return storm},fleet,get whale(){return whale},blocked,init,isles,start,outlook,offer,chart,ship,ramp,local};
})();
