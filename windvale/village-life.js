// Workers face +Z across the bench. The same anchors locate the tools,
// canopy, foot traffic and quest targets on both sides of the lake.
const stalls=[
  {title:'穗禾',x:-24.3,z:12.91,job:'磨坊主',home:'风车村',cloth:0xbc4122,side:-1},
  {title:'陶伯',x:58,z:-20.2,job:'制陶人',home:'赤陶岭',cloth:0x156775,side:1}
];
function residents(scene){
  return stalls.map((route,i)=>{
    const rig=makeTraveller(scene,bed,i+1),tool=workTool(scene,route,i);
    const person={...route,mesh:rig.mesh,y:bed(route.x,route.z),time:0,phase:0,face:PI,land:0,ring:0,bank:0,
      chime:i?null:harvestChime(scene,route),motion:0,wave:0,glance:0,work:1,task:'work',tool};
    const g=batch();
    g.lathe(0,0,0,[[-.137,0],[0,.087],[.138,0]],6,0xffdb76,4);
    const marker=g.mesh(scene);
    let elapsed=0,lastPose=-1,wasClose=false,greeting=0,round=0;
    person.update=(player,dt,save)=>{
      const t=player.time,d=hypot(player.x-person.x,player.z-person.z,player.y-person.y);
      const close=d<(wasClose?3.72:3.08);
      if(close&&!wasClose)greeting=1.87;
      wasClose=close;greeting=max(0,greeting-dt);
      // Pause the errand during conversations and return under the awning
      // in rain. The approach is speed-limited even if the weather changes.
      if(!close)elapsed+=dt;
      const phase=elapsed%(i?22:19),rain=uniforms.weather.value.x;
      const outside=sstepGL(7.3,10.2,phase)*(1-sstepGL(14,17,phase))*(1-sstepGL(.22,.64,rain));
      const family=!i&&world.inns[0].street;
      const customer=family?.mode==='shop'&&family.ready&&!round&&player.gesture?.focus!==person;
      const target=customer?route.x:route.x+route.side*outside*1.57;
      const leave=workerRound(i),dx=person.x,dz=person.z;
      if(round||leave){
        // Return to the centre behind the counter before walking around it.
        if(!round&&dx<route.x-.001){
          person.x+=close?0:min(route.x-dx,dt*1.06);
          person.z=route.z-.17*sin((person.x-route.x)*1.8)**2;
        }else{
          if(!round)round=max(0,dx-route.x);
          if(!close)round=clamp(round+(leave?1:-1)*dt*1.06,0,6.9);
          person.x=route.x+min(2.89,round)-max(0,round-5.36);
          person.z=route.z+clamp(round-2.89,0,2.47);
        }
      }else{
        person.x+=close&&!customer?0:clamp(target-person.x,-dt*1.06,dt*1.06);
        person.z=route.z-.17*sin((person.x-route.x)*1.8)**2;
      }
      const delta=round||leave||abs(dz-route.z)>.18?hypot(person.x-dx,person.z-dz):person.x-dx;
      person.y=bed(person.x,person.z);
      person.phase+=abs(delta)*5.08;
      const walking=abs(delta)>.00001;
      person.task=close||customer?'greet':walking?'walk':abs(person.x-route.x)<.05?'work':'inspect';
      const facing=customer?PI:close?Math.atan2(player.x-person.x,person.z-player.z):
        walking?(round||leave?Math.atan2(person.x-dx,dz-person.z):Math.sign(delta)*PI*.5):round>6?0:PI;
      person.face+=Math.atan2(sin(facing-person.face),cos(facing-person.face))*(1-exp(-dt*6.2));
      person.motion+=(min(1,abs(delta)/max(.001,dt)) -person.motion)*(1-exp(-dt*9));
      person.work+=((person.task==='work'?1:0)-person.work)*(1-exp(-dt*7));
      const pause=(t+7*i)%28;
      person.stretch=person.task==='inspect'||person.task==='work'&&uniforms.evening.value>.6?
        sstepGL(11,12,pause)*sstepGL(15,13,pause):0;
      person.work*=1-person.stretch;
      person.glance=person.task==='inspect'?.46*sin(t*1.48):0;
      person.wave=sstepGL(0,.32,greeting)*sstepGL(1.87,1.42,greeting);
      const gift=player.gesture;
      if(close&&gift?.kind==='give'&&gift.focus===person){
        const age=t-gift.start;
        person.carry=sstepGL(.24,.57,age)*(1-sstepGL(.84,1.13,age));
        person.trayW=.17;person.trayY=1.02;person.trayZ=.48;
        person.wave=0;
      }else person.carry=0;
      if(customer){
        const h=purse.townTick%600;
        person.carry=sstepGL(288,305,h)*sstepGL(345,322,h);
        person.trayW=.19;person.trayY=1.01;person.trayZ=.48;
        person.wave=h>348&&h<373?.64*sin(PI*(h-348)/25):0;
      }
      person.time=t;
      if(person.chime){
        person.chime.visible=save.letter===2&&d<35;
        person.chime.rotation.z=.13+.15*sin(t*3.16)+.043*cos(t*5.74)+.19*rain;
      }
      person.serving=!!customer;
      person.visiting=round>0;tool.visible=d<32&&!customer;
      const w=person.work;
      if(i)tool.rotation.y+=dt*w*4.7;
      else{
        tool.position.x=route.x+w*.074*sin(t*7);
        tool.position.y=bed(route.x,route.z)+.857+w*(.169+.018*sin(14*t));
        tool.rotation.z=w*.096*sin(7*t);
      }
      marker.visible=save.letter===i&&d<36&&d>2.34;
      marker.rotation.y=t*1.51;
      marker.position.set(person.x,person.y+2.19+.064*sin(t*2.84),person.z+.18);
      rig.mesh.visible=d<41;
      if(!rig.mesh.visible){rig.contact.visible=false;lastPose=-1;return}
      if(d>12&&t-lastPose<.086)return;
      rig.pose(person,lastPose<0?1:t-lastPose);lastPose=t;
    };
    return person;
  });
}
// Returning with the completed delivery changes the stall, including on reload.
function harvestChime(scene,route){
  const b=batch();
  b.rod([0,0,0],[0,-.67,0],.012,bronze);
  b.lathe(0,0,0,[[-.41,.183],[-.33,.154],[-.213,.136],[-.156,.083],[-.146,0]],14,jade);
  b.lathe(0,0,0,[[-.413,.191],[-.382,.183]],14,gold,3);
  b.orb(0,-.467,0,.058,.061,.058,gold,3,5);
  for(let j=0;j<6;j++){
    const d=j%2?1:-1,y=-.365+.031*j;
    b.face([0,y,.168],[.045*d,y+.008,.168],[.073*d,y+.053,.168],[.022*d,y+.046,.168],ivory);
  }
  b.face([-.063,-.56,0],[.063,-.56,0],[.063,-.878,0],[-.063,-.81,0],0xe64d29,17);
  const bell=b.mesh(scene);
  bell.position.set(route.x+1.21,bed(route.x,route.z)+2.52,route.z+1.449);
  return bell;
}
function workTool(scene,route,pottery){
  const b=batch();
  if(pottery){
    b.lathe(0,0,0,[[0,.29],[.071,.31],[.082,0]],16,0x694439,8);
    b.lathe(0,0,0,[[.077,.103],[.13,.156],[.205,.166],[.286,.123],[.32,.147],[.331,.122],[.183,.098]],14,0xbe663d);
    for(let j=0;j<5;j++){
      const a=TAU*j/5;
      b.orb(.158*cos(a),.19,.158*sin(a),.023,.039,.025,ivory,3,4);
    }
  }else{
    b.lathe(0,0,0,[[0,0],[0,.197],[.12,.248],[.142,.249],[.142,.229],[.09,0]],14,0xc8954d,8);
    b.lathe(0,0,0,[[.091,.217],[.109,.239],[.118,0]],14,0xf2c35a);
    for(let j=0;j<24;j++){
      const r=.197*Math.sqrt(j/24);
      b.orb(r*cos(2.4*j),.119,r*sin(2.4*j),.018,.014,.024,j%2?ivory:gold,0,4);
    }
  }
  const tool=b.mesh(scene);
  tool.position.set(route.x,bed(route.x,route.z)+.849,route.z+.51);
  return tool;
}
function workshops(scene){
  const b=batch(),wood=0x6c4029;
  function jar(x,y,z,h,w,c){
    b.lathe(x,y,z,[[0,.6*w],[.09*h,.71*w],[.32*h,w],[.58*h,1.04*w],
      [.83*h,.53*w],[.95*h,.46*w],[.97*h,.59*w],[h,.59*w],[h,.426*w],[.77*h,.32*w]],10,c);
    b.lathe(x,y,z,[[.49*h,1.037*w],[.546*h,1.051*w]],10,0xffdc8e,3);
    b.lathe(x,y,z,[[.934*h,.522*w],[.957*h,.534*w]],10,0x693e29);
  }
  for(const [index,{x,z,cloth}] of stalls.entries()){
    const y=bed(x,z),at=(u,v,w)=>[x+u,y+v,z+w];
    const post=(a,d,r,c=wood)=>b.rod(at(...a),at(...d),r,c,r,7,8);
    for(const s of [-1,1]){
      const u=s*2.13;
      for(const [w,h] of [[1.16,2.82],[-1,3.41]]){
        post([u,-1,w],[u,h+.127,w],.087);
        b.orb(...at(u,h+.129,w),.126,.138,.126,gold,3,5);
        collide(x+u,z+w,.09,h+.2);
      }
      post([u,2.77,1.2],[u,3.37,-1],.081);
      post([u,2.04,1.16],[u*.7,2.732,1.16],.067);
      b.rod(at(u*.86,2.79,1.17),at(u*.86,2.37,1.17),.015,wood);
      b.lathe(...at(u*.86,2.19,1.17),[[-.19,.116],[0,.166],[.19,.11]],8,0xffaf37,18);
      for(const h of [2,2.38])b.lathe(...at(u*.86,h,1.17),[[-.03,.128],[.03,.128],[.03,0]],8,0x573232);
    }
    post([-2.39,2.74,1.16],[2.39,2.74,1.16],.079);
    post([-2.4,3.33,-1],[2.4,3.33,-1],.074);
    for(let j=0;j<15;j++){
      const u=-2.4+j*.32,c=j%2?ivory:cloth;
      const clothPt=(a,t)=>at(a,3.43-t*.655-.117*sin(t*PI)-.08*cos(a*.65),-1.17+2.56*t);
      for(let q=0;q<4;q++){
        const t=q*.25;
        b.face(clothPt(u,t),clothPt(u+.32,t),clothPt(u+.32,t+.25),clothPt(u,t+.25),c,17);
      }
      b.face(clothPt(u,1),clothPt(u+.32,1),at(u+.32,2.54,1.43),at(u,2.54,1.43),c,17);
      b.face(at(u,2.54,1.43),at(u+.32,2.54,1.43),at(u+.16,2.388,1.43),null,c,17);
    }
    // Counter, display shelf and a narrow lane behind them for the worker.
    for(const u of [-1.81,-.52,.52,1.81])b.box(...at(u,.21,.653),.126,1.24,.53,wood,0,8);
    b.box(...at(0,.788,.652),4.17,.116,.79,0xa86439,0,8);
    b.box(...at(0,.486,.973),3.92,.496,.044,cloth,0,17);
    for(const h of [.269,.685])b.box(...at(0,h,1.004),3.94,.036,.036,0xffc957);
    for(let j=-5;j<=5;j++){
      const u=j*.34;
      b.face(at(u-.094,.486,1.006),at(u,.605,1.006),at(u+.094,.486,1.006),at(u,.369,1.006),ivory);
    }
    for(let i=-4;i<=4;i++)collide(x+.444*i,z+.683,.296,1.05);
    for(const s of [-1,1])for(let j=0;j<4;j++){
      const u=s*(.545+j*.386);
      if(index){
        jar(x+u,y+.846,z+.72,.337+.23*cos(j*1.88)**2,.136+.027*sin(j),[0x25797e,0xca6444,0x3293ae,0xe89c4a][j]);
      }else{
        const xx=x+u;
        b.lathe(xx,y+.846,z+.681,[[0,.133],[.153,.171],[.251,.128],[.252,0]],9,0xc28c43,8);
        for(let q=0;q<8;q++){
          const a=q*2.4,pt=at(u+.173*sin(a),1.38+.094*cos(q+j),.681+.124*cos(a));
          b.rod(at(u,1.032,.681),pt,.015,0xe7b753,.012,3);
          b.orb(...pt,.032,.088,.034,0xffcf62,0,4);
        }
      }
    }
    if(index)for(let i=0;i<4;i++){
      const xx=x-2.57-.47*(i%2),zz=z+.28+.502*floor(i/2);
      jar(xx,bed(xx,zz)-.063,zz,.54+.15*i,.206,i%2?0x367981:0xb54a2c);
      collide(xx,zz,.182,.69);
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
