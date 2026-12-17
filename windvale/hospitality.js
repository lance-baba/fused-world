// The plaster shell stays in the village shadow and reflection batches.
// Dimensions are in the same joinery coordinates as carpentry().
function storefront(box,index){
  for(const s of [-1,1]){
    box(2.88*s,1.45,0,.18,5.85,4.73,ivory,7);
    box(1.87*s,1.46,2.27,2.18,5.86,.2,ivory,7);
    box(.81*s,1.47,2.42,.14,2.74,.24);
    box(1.91*s,.64,2.385,2.12,.88,.085,stone,9);
    box(1.91*s,1.1,2.41,2.16,.14,.12);
  }
  box(0,1.46,-2.28,5.91,5.86,.18,ivory,7);
  box(0,3.52,2.27,1.6,1.74,.2,ivory,7);
  box(0,3.6,0,5.82,.19,4.5);
  box(0,.02,0,5.72,.26,4.99);
  // A shaped sign below the awning.
  box(0,2.7,3.17,1.49,.37,.082,index?jade:0xa34728);
  for(let i=-3;i<=3;i++)box(i*.178,2.688+.069*cos(i*1.56),3.224,.087,.086,.05,gold);
}
function shopFloor(x,z,y){
  for(const [a,b,h,k] of shopSites){
    const u=abs(x-a)/k,w=(z-b)/k;
    if(u<=3.49&&abs(w)<3.19&&y>=h+3.43*k)return h+k*(6.32-.756*min(abs(w),3.11));
    if(u<2.94&&abs(w)<2.54)return h+.166*k;
    if(u<1.03&&w>=2.54&&w<3.49)return h+k*(.077*(1-sstepGL(3.32,3.49,w))+.089*(1-sstepGL(2.94,3.15,w)));
  }
  return null;
}
function makeInns(scene){
  return shopSites.map(([x,z,y,k],i)=>{
    const tea=i===1,H=y+.166*k,rig=makeTraveller(scene,()=>H,i+1,true);
    const inn={x,z,y,k,H,rig,tea,bit:1<<i,title:tea?'山茶屋':'麦香面包房',name:tea?'岚青':'麦芽',
      host:{x,y:H,z:z-k,time:0,phase:0,motion:0,face:PI,ring:0,land:0,bank:0,glance:0,work:0,wave:0},
      started:null};
    // Keep the apron, walls and service counter independent so the
    // traveller can walk across the threshold without teleporting.
    function wall(u,w,hx,hz,top=3.53,bottom=-3){
      barriers.push({x:x+k*u,z:z+k*w,hx:hx*k,hz:hz*k,r:max(hx,hz)*k,top:y+top*k,bottom:y+bottom*k});
    }
    for(const d of [-1,1]){
      wall(d*2.89,0,.21,2.46);
      wall(d*1.91,2.37,1.17,.23);
      wall(d*2.54,1.06,.32,.99,2.38);
    }
    wall(0,-2.31,3,.15);
    wall(0,-1.17,2.82,1.24,1.32);
    // Solid attic for overflights. Do not land a falling traveller indoors.
    wall(0,0,3.05,2.5,6.22,3.14);
    const decor=shopDecor(scene,tea),{room,doors,plate,fire}=decor;
    inn.room=room;inn.doors=doors;inn.plate=plate;
    room.position.set(x,H,z);room.scale.setScalar(k);
    for(const mesh of [fire,plate,...doors])mesh.scale.setScalar(k);
    fire.position.set(x+1.89*k,H+.79*k,z-1.46*k);
    const vapor=batch();
    for(let j=0;j<10;j++){
      const pin=w=>vapor.point(x+(tea?.17:0)*k,H+1.06*k,z-.046*k,[(j+.2)/10,.17,.153],w);
      vapor.quad(pin(-3),pin(-1),pin(3),pin(1));
    }
    const steam=object(scene,vapor.geometry(),material('hearth',{transparent:true,depthWrite:false,forceSinglePass:true}));
    steam.renderOrder=8;
    // Layer zero keeps the outdoor and photo views intact. The dedicated
    // layers share these meshes when the door lies behind the view cone.
    inn.layer=i+1;
    for(const m of [room,fire,plate,steam,rig.mesh,rig.contact])m.layers.enable(inn.layer);
    let last=-10,awake=true;
    inn.update=(p,t,dt)=>{
      const u=(p.x-x)/k,w=(p.z-z)/k,near=hypot(u,w,p.y-H)<15;
      if(!near&&!awake)return;
      awake=near;
      room.visible=fire.visible=rig.mesh.visible=near;
      if(!near){steam.visible=rig.contact.visible=plate.visible=false;last=-10}
      const open=near?max(inn.family||0,1-sstepGL(3.17,4.82,hypot(u*1.45,w,p.y-H))):0;
      doors.forEach((m,j)=>m.position.set(x+(j?1:-1)*(.396+.79*open)*k,y,z+2.255*k));
      if(!near)return;
      fire.scale.y=k*(1+.083*sin(9*t)+.052*cos(16*t));
      const a=inn.host,wait=inn.started===null?-1:t-inn.started;
      const close=abs(u)<2.38&&w<2.36&&w>0;
      if(close&&!inn.welcome){inn.hello=t;inn.welcome=true}
      if(!close)inn.welcome=false;
      const rain=uniforms.weather.value.x,night=uniforms.evening.value;
      const cycle=t%18,shift=sstepGL(5,7,cycle)-sstepGL(12,14,cycle);
      const prepare=wait>=0&&wait<4.2;
      const aim=prepare?(sstepGL(0,1.05,wait)-sstepGL(2.58,3.95,wait))*.98:
        close||wait>=0?0:shift*(night>.5||rain>.35?.94:-1.25);
      const step=last<0?1:clamp(t-last,0,1),delta=clamp(x+aim*k-a.x,-step*1.16,step*1.16);
      a.x+=delta;a.phase+=abs(delta)*4.92;a.time=t;
      a.motion=abs(x+aim*k-a.x)<.001?0:min(1,abs(delta)/max(.0001,step));
      const working=prepare||(!close&&wait<0);
      a.work+=(Number(working&&!a.motion)-a.work)*(1-exp(-step*9));
      a.wave=close&&wait<0?sin(PI*clamp((t-inn.hello)/1.35,0,1)):0;
      a.carry=wait>=0?sstepGL(2.03,2.46,wait)*(1-sstepGL(3.89,4.21,wait)):0;
      a.trayY=k*(.891+.147*(sstepGL(2.36,2.64,wait)-sstepGL(3.49,3.85,wait)));
      a.trayZ=mix(min(.47,k*.487),k*.899,sstepGL(3.93,4.19,wait));
      a.trayW=k*.354;
      const turn=a.carry>0?PI:a.motion>.22?Math.sign(delta)*PI*.5:working&&a.x-x>.76?PI*.29:
        close?Math.atan2(p.x-a.x,a.z-p.z):PI;
      a.face=steer(a.face,turn,step*6);
      inn.task=a.motion>.22?'walk':prepare?'prepare':wait>=4.2?'serve':close?'welcome':night>.5?'hearth':rain>.35?'shelter':'work';
      plate.visible=wait>2.35;steam.visible=wait>=4.2;
      plate.position.set(a.x,H+a.trayY,a.z+a.trayZ);
      if(t-last<.08&&hypot(u,w)>7)return;
      rig.pose(a,last<0?1:max(dt,t-last));last=t;
    };
    return inn;
  });
}
let visit=null;
function visitShop(i){
  const a=world.inns[i];
  place({x:a.x,z:a.z+1.62});pitch=.108;followLetter=false;hud();
}
function atShop(){
  if(s.air||s.swimming)return;
  return world.inns.find(a=>{
    const u=abs(s.x-a.x)/a.k,w=(s.z-a.z)/a.k;
    return abs(s.y-a.H)<1&&w>.1&&w<5.9&&u<(w>2.28?1.24:2.85);
  });
}
function shopLabel(a){
  if(visit)return '停步';
  if(s.z>a.z+2.32*a.k)return '走进'+a.title;
  if(save.tastes&a.bit)return '走出小店';
  if(a.started===null)return '交谈 · '+a.name;
  return s.time-a.started<4.2?(a.tea?'沏茶中':'烘烤中'):(a.tea?'品尝山茶':'尝尝面包');
}
function shopAction(a){
  if(visit){visit=null;return}
  const inside=s.z<a.z+2.32*a.k;
  if(!inside||save.tastes&a.bit){
    visit={a,out:inside};
    return;
  }
  if(a.started===null){chat(a);return}
  if(s.time-a.started<4.2)return;
  save.tastes|=a.bit;write();s.energy=1;exhausted=false;
  ringBell(a.tea?2:1);
  message(save.tastes===3?'村中两味 · 手记已收录':a.tea?'山茶回甘 · 再去麦香面包房吧':'麦香满怀 · 再去山茶屋吧');
  a.started=null;
}
function shopDecor(scene,tea){
  const b=batch(),wood=0x784029,oak=0xc77d42,dark=0x472129,ink=tea?jade:0xb33721;
  const box=(x,y,z,w,h,d,c=wood,m=8)=>b.box(x,y,z,w,h,d,c,0,m);
  const doors=[-1,1].map(d=>{
    const g=batch();
    g.box(0,1.38,0,.795,2.59,.13,ink,0,8);
    for(const y of [.33,1.35,2.51])g.box(0,y,.074,.789,.086,.058,oak,0,8);
    g.box(0,1.95,.073,.52,.77,.036,gold,0,10);
    for(let j=-1;j<=1;j++)g.box(.181*j,1.95,.094,.024,.81,.038,wood);
    g.orb(-d*.283,1.15,.122,.052,.07,.052,gold,3);
    const m=g.mesh(scene);
    return m;
  });
  const fire=batch(),plate=batch();
  box(0,.405,-.294,4.92,.81,.665);
  box(0,.849,-.29,5,.083,.755,oak);
  box(0,1.64,-2.157,5.57,3.4,.04,ivory,7);
  box(0,3.32,0,5.55,.04,4.68);
  box(0,-.032,0,5.61,.029,4.94,dark);
  // Planks, a woven runner and mortised beams under the loft.
  for(let j=-8;j<=8;j++)box(j*.329,-.013,0,.325,.026,4.93,j%3?oak:0x9a5936);
  box(0,.008,1.28,1.74,.012,2.17,ink,3);
  for(const s of [-1,1]){
    box(.79*s,.017,1.27,.047,.008,2.13,gold);
    for(let j=0;j<8;j++)b.box(.679*s,.02,.39+j*.248,.089,.008,.089,ivory,.79);
    box(s*2.69,1.68,0,.16,3.36,4.33,0xe6bf87,7);
    for(const u of [-2.07,0,2.07])box(s*2.59,1.71,u,.17,3.39,.16,dark);
    for(const u of [-1.1,1.1]){
      box(s*2.579,1.87,u,.122,1.62,1.35);
      box(s*2.503,1.87,u,.058,1.38,1.17,tea?0x9ed6c7:0xffcc76,18);
      for(let j=-1;j<=1;j++){
        box(s*2.46,1.87,u+j*.36,.068,1.45,.043);
        box(s*2.46,1.87+j*.46,u,.068,.042,1.21);
      }
    }
    box(s*2.439,.507,1.02,.46,1.01,1.93);
    box(s*2.439,1.046,1.02,.57,.076,2.02,oak);
    for(let j=0;j<3;j++)box(s*2.44,.56,.46+j*.57,.49,.71,.534,ink);
    box(s*2.523,2.97,0,.217,.185,4.5);
    box(s*1.92,1.63,-2.055,.16,3.27,.17);
  }
  for(let j=-2;j<=2;j++)box(0,3.22,j*.924,5.36,.18,.17,dark);
  // Glazed jars and baked goods are built straight into the room batch.
  function jar(g,x,y,z,r,h,c){
    g.lathe(x,y,z,[[0,r*.63],[h*.18,r*.96],[h*.63,r],[h*.82,r*.72],[h*.9,r*.69],[h*.92,r*.8],[h,r*.8],[h,0]],10,c,3);
    g.lathe(x,y,z,[[h*.26,r],[h*.37,r*1.016]],10,gold,3);
    g.lathe(x,y,z,[[h*.99,r*.64],[h+.035,r*.6],[h+.035,0]],9,wood,8);
  }
  function loaf(g,x,y,z,r){
    g.orb(x,y+.081,z,r,.11,r*.74,0xe8882d,3,13);
    for(let j=-1;j<=1;j++){
      const u=x+j*r*.41;
      for(let t=-2;t<2;t++){
        const at=v=>[u+v*.014,y+.192-abs(j)*.014-.006*v*v,z+v*.038];
        g.rod(at(t),at(t+1),.014,0xffe4a1,.014,5);
      }
    }
  }
  function cup(g,x,y,z,r){
    g.lathe(x,y,z,[[0,.62*r],[.026,.62*r],[.047,.88*r],[.128,r],[.138,r*1.02],[.138,r*.86],[.112,r*.83]],10,ivory,3);
    g.lathe(x,y,z,[[.098,r],[.108,r*1.013]],10,jade);
    g.lathe(x,y,z,[[.115,r*.84],[.115,0]],10,0xa14f16,4);
  }
  const dyes=[jade,0xbd4a28,0xffb84c,0x608d7c,ivory],r=sequence(tea?576:575);
  box(-.46,1.54,-2.124,3.91,3.08,.096,0x673329);
  for(const y of [.77,1.35,1.99,2.604]){
    box(-.49,y,-1.89,3.86,.095,.432,oak);
    box(-.49,y-.066,-1.702,3.86,.045,.053,gold);
    for(let j=0;j<9;j++){
      const u=-2.15+j*.414;
      if(u>.92||abs(u)<.58)continue;
      if(!tea&&y===1.35)loaf(b,u,y+.05,-1.864,.185);
      else jar(b,u,y+.05,-1.889,.115+r()*.071,.187+r()*.255,dyes[floor(r()*5)]);
    }
  }
  for(const j of [-1.65,-.59,.59])box(j,1.68,-1.73,.082,2.1,.16);
  // The baker hangs sheaves of wheat. The tea maker uses a camellia screen.
  box(0,1.65,-1.638,1.14,1.96,.064,tea?0x17424d:0x762125,3);
  for(const d of [-1,1]){
    box(d*.52,1.65,-1.591,.026,1.94,.02,gold,3);
    box(0,1.65+d*.931,-1.591,1.052,.026,.02,gold,3);
  }
  b.ring(0,2.115,-1.562,.354,.017,gold,3,23);
  if(tea){
    for(let j=0;j<8;j++){
      const a=j*PI/4;
      b.orb(.146*cos(a),2.115+.146*sin(a),-1.55,.102,.104,.019,j%2?0xff986c:ivory,3,6);
    }
    b.orb(0,2.115,-1.536,.097,.097,.023,gold,3,8);
  }else{
    for(let i=-1;i<=1;i++){
      b.rod([0,1.842,-1.54],[i*.17,2.245,-1.54],.009,ivory);
      for(let j=0;j<6;j++)b.orb(i*(.1+j*.017)+(j%2?.029:-.029),2.042+j*.052-abs(i)*.061,-1.536,.032,.055,.017,gold,3,5);
    }
  }
  // Domed brick hearth, inset firebox and an arch of individual voussoirs.
  box(1.87,1.64,-1.85,1.48,3.24,.59,0xb25631,9);
  box(1.87,.35,-1.48,1.55,.7,.99,0x804433,9);
  box(1.87,.738,-1.44,1.67,.095,1.05,stone,9);
  b.orb(1.87,1.02,-1.539,.727,.829,.446,0xbb5630,9,15);
  b.orb(1.87,.999,-1.111,.447,.477,.044,0x381b28);
  box(1.87,.891,-1.083,.91,.221,.038,0x301824);
  for(let j=0;j<=10;j++){
    const a=PI*j/10;
    b.rod([1.87+.44*cos(a),.999+.46*sin(a),-1.08],[1.87+.625*cos(a),.999+.65*sin(a),-1.1],
      .078,j%2?0xf9c073:0xd68d5a,.11,5,9);
  }
  for(let j=-2;j<=2;j++){
    fire.lathe(j*.121,0,.452,[[0,.078],[.143,.098],[.27+.096*cos(j*3),.046,.051,.036],[.391+.124*cos(j*3),0,0,-.026]],6,0xff7024,18);
    fire.orb(j*.121,.125,.551,.067,.141,.067,0xffdf61,4,6);
    b.rod([1.71+j*.13,.809,-.98],[1.914+j*.13,.82,-.945],.045,dark,.052,6);
  }
  if(tea){
    // Copper kettle on a low iron trivet.
    for(const side of [-1,1])box(1.88+side*.277,1.57,-1.565,.074,.453,.107,dark);
    jar(b,1.903,1.81,-1.569,.267,.335,0x394247);
    b.rod([1.702,1.963,-1.566],[1.441,2.148,-1.57],.083,0x443a32,.043,8);
    b.ring(1.903,2.176,-1.57,.209,.027,gold,3,16);
    for(let j=0;j<5;j++)b.rod([1.568+j*.157,1.795,-1.743],[1.568+j*.157,1.795,-1.259],.036,dark);
  }
  // Hand-painted valance, hanging herbs, lanterns and the shop emblem.
  for(let j=-6;j<=6;j++){
    const x=j*.368;
    box(x,2.849,-1.236,.351,.481,.035,ink,3);
    b.face([x-.175,2.62,-1.209],[x+.175,2.62,-1.209],[x,2.49,-1.209],null,ink,3);
    b.box(x,2.711,-1.212,.095,.095,.016,gold,0,4);
  }
  for(const s of [-1,1]){
    const x=1.36*s;
    b.rod([x,3.22,-.21],[x,2.76,-.21],.019,bronze);
    b.lathe(x,2.47,-.21,[[-.293,.136],[-.216,.199],[0,.236],[.216,.192],[.293,.136]],12,tea?0xff9a58:0xffd57e,18);
    for(let j=-2;j<=2;j++)b.lathe(x,2.47+j*.144,-.21,[[-.014,.243-.019*j*j],[.014,.243-.019*j*j]],12,abs(j)===2?wood:bronze);
    for(let j=0;j<5;j++){
      const u=s*(1.64+j*.186),v=2.32+r()*.26;
      b.rod([u,3.2,-.62],[u,v,-.62],.012,wood);
      for(let h=0;h<6;h++)b.orb(u+.081*cos(h*2.4),v-.047*h,-.62+.081*sin(h*2.4),.051,.122,.04,h%3?0x779341:0xd99036,3,5);
    }
    for(let j=0;j<3;j++)jar(b,s*2.39,1.086,.43+j*.53,.149,.23+r()*.347,dyes[j]);
  }
  box(0,.477,.047,4.44,.53,.037,ink,3);
  for(let i=-7;i<=7;i++){
    b.face([i*.282,.628,.069],[i*.282+.068,.477,.069],[i*.282,.326,.069],[i*.282-.068,.477,.069],gold,3);
  }
  for(const s of [-1,1]){
    for(let j=0;j<3;j++){
      const x=s*(.764+j*.363);
      if(!tea&&s<0)loaf(b,x,.891,-.084,.168);
      else if(tea)cup(b,x,.891,-.09,.111);
      else jar(b,x,.891,-.086,.142,.247+.113*j,dyes[j]);
    }
    const x=s*1.915;
    jar(b,x,.891,-.29,.184,.358,jade);
    for(let j=0;j<12;j++){
      const u=x+.222*cos(j*2.4),v=1.51+r()*.34,z=-.29+.19*sin(j*2.4);
      b.rod([x,1.198,-.29],[u,v,z],.013,0x859347,.01,4);
      b.orb(u,v,z,.052,tea?.055:.148,.049,tea?(j%2?ivory:0xff774d):gold,3,5);
    }
  }
  plate.lathe(0,0,0,[[0,.364,.215],[.046,.401,.238],[.062,.4,.24],[.062,.374,.216],[.041,0]],15,tea?0x225651:0xd48649,8);
  if(tea){
    cup(plate,.172,.055,.05,.101);
    jar(plate,-.114,.05,-.036,.131,.216,0x277876);
    plate.rod([-.04,.113,-.04],[.096,.241,-.04],.052,jade,.035,8);
    plate.ring(-.25,.173,-.037,.074,.019,gold,3,11);
  }else loaf(plate,0,.051,.018,.24);

  return {room:b.mesh(scene),doors,fire:fire.mesh(scene),plate:plate.mesh(scene)};
}
