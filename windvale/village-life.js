// The potter and the miller walk only on the clear, level parts of their lanes.
// They keep their own phase while the player is travelling across the valley.
function residents(scene){
  const paths=[
    {title:'穗禾',x:-22.8,z:14.97,span:2.84,job:'磨坊主',home:'风车村'},
    {title:'陶伯',x:58.27,z:-18.54,span:2.31,job:'制陶人',home:'赤陶岭'}
  ];
  return paths.map((route,i)=>{
    const rig=makeTraveller(scene,bed,i+1);
    const person={...route,mesh:rig.mesh,y:bed(route.x,route.z),time:0,phase:0,face:PI,land:0,ring:0,bank:0,
      motion:0,wave:0,glance:0};
    const g=batch();
    g.lathe(0,0,0,[[-.137,0],[0,.087],[.138,0]],6,0xffdb76,4);
    const marker=g.mesh(scene);
    let elapsed=0,lastPose=-1,wasClose=false,greeting=0;
    person.update=(player,dt,save)=>{
      const t=player.time,d=hypot(player.x-person.x,player.z-person.z,player.y-person.y);
      const close=d<4.32;
      if(close&&!wasClose)greeting=1.7;
      wasClose=close;greeting=max(0,greeting-dt);
      if(!close)elapsed+=dt;
      const angle=elapsed*.48+i;
      const next=route.x+route.span*clamp(sin(angle)*1.19,-1,1);
      const delta=clamp(next-person.x,-dt*1.27,dt*1.27);
      person.x+=delta;
      person.z=route.z+.18*sin((person.x-route.x)*.7);
      person.y=bed(person.x,person.z);
      person.phase+=abs(delta)*4.98;
      const facing=close?Math.atan2(player.x-person.x,person.z-player.z):
        abs(delta)>.00001?Math.sign(delta)*PI*.5:PI;
      person.face+=Math.atan2(sin(facing-person.face),cos(facing-person.face))*(1-exp(-dt*6.2));
      person.motion+=(min(1,abs(delta)/max(.001,dt*1.2))-person.motion)*(1-exp(-dt*9));
      person.wave=sstepGL(0,.32,greeting)*sstepGL(1.7,1.37,greeting);
      person.time=t;
      marker.visible=save.letter===i&&d<36&&d>2.34;
      marker.rotation.y=t*1.51;
      marker.position.set(person.x,person.y+2.23+.085*sin(t*2.84),person.z);
      rig.mesh.visible=d<41;
      if(!rig.mesh.visible){rig.contact.visible=false;lastPose=-1;return}
      if(d>12&&t-lastPose<.086)return;
      rig.pose(person,lastPose<0?1:t-lastPose);lastPose=t;
    };
    return person;
  });
}

function workshops(scene){
  const b=batch(),wood=0x73482a;
  function jar(x,z,h,w,c){
    const y=bed(x,z);
    b.lathe(x,y,z,[[-.17,.62*w],[.06*h,.72*w],[.26*h,w],[.58*h,1.07*w],
      [.83*h,.52*w],[.95*h,.46*w],[.97*h,.59*w],[h,.59*w],[h,.43*w],[.77*h,.331*w]],11,c);
    b.lathe(x,y,z,[[.49*h,1.078*w],[.544*h,1.086*w]],11,0xf8d99d,3);
    b.lathe(x,y,z,[[.934*h,.522*w],[.957*h,.534*w]],11,0x693e29);
  }
  for(let j=0;j<8;j++)jar(55+j%4*.76,-20.32-floor(j/4)*.68,
    .52+.42*sin(j*2.73)**2,.239+.07*sin(j)**2,[0xb75434,0x286d71,0xc67431][j%3]);
  for(const [x,z,c] of [[58,-21.35,0x207075],[-24.4,12.37,0xb34128]]){
    const y=bed(x,z);
    for(const dx of [-2.12,2.12]){
      b.rod([x+dx,y-1,z],[x+dx,y+3.56,z],.081,wood,.062,7,8);
      b.orb(x+dx,y+3.57,z,.096,.097,.097,gold,3);
      collide(x+dx,z,.086,3.61);
    }
    b.rod([x-2.39,y+3.33,z],[x+2.39,y+3.33,z],.07,wood);
    for(let j=0;j<13;j++){
      const u=x-2.17+j*.334,v=y+3.304;
      b.face([u,v,z],[u+.336,v,z],[u+.336,v-.31,z+.019],[u,v-.31,z+.02],j%2?c:ivory);
      b.face([u,v-.31,z+.02],[u+.336,v-.31,z+.019],[u+.171,v-.5,z+.023],null,j%2?c:ivory);
    }
    if(x>0)continue;
    for(let j=0;j<6;j++){
      const xx=x-1.16+j*.46,zz=z+.37,yy=bed(xx,zz);
      b.lathe(xx,yy,zz,[[-.12,.191],[.31,.247],[.49,.216],[.613,.171],[.67,.196],[.685,0]],8,0xc99b54);
      b.lathe(xx,yy,zz,[[.562,.197],[.617,.184]],8,0x784c28);
      for(let q=0;q<10;q++){
        const a=q*2.4;
        b.rod([xx,yy+.49,zz],[xx+.29*sin(a),yy+.93+.136*cos(7*a),zz+.244*cos(a)],.033,0xe9b647,.015,4);
      }
    }
  }
  return b.mesh(scene);
}

// Seed heads and streamers mark a column of rising air beside each windmill.
// The same centre and radius drive the visual spiral and the flight physics.
const currents=[[-32,29,4.15],[-46,18,3.76],[60,-26,4.08]];
function risingAir(x,y,z){
  let lift=0;
  for(const [u,v,r] of currents){
    if(abs(x-u)>r||abs(z-v)>r)continue;
    const h=y-bed(u,v);
    lift=max(lift,(1-sstepGL(.33,1,hypot(x-u,z-v)/r))*(1-sstepGL(12,22,h)));
  }
  return lift;
}
function windSeeds(scene){
  const g=batch(),rng=sequence(124);
  for(const [x,z,r] of currents){
    const y=bed(x,z);
    for(let i=0;i<79;i++){
      const a=rng(),b=rng(),w=.23+.61*rng();
      const p=(u,v)=>g.point(x,y,z,[a,b,r*w],u+v*2);
      g.quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1));
    }
  }
  const m=object(scene,g.geometry(),material('seeds',{transparent:true,depthWrite:false,forceSinglePass:true}));
  m.frustumCulled=false;
}
