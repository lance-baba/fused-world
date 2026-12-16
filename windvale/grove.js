// One local rig for the two forest mammals and a small flock.
function pineGrove(scene){
  const {root,part,finish}=animalRig(scene),g=batch(),r=sequence(6103);
  const fur=0xce5924,cream=0xffe8be,dark=0x3a2a32;
  const water=2.23;
  // The pool intersects the hillside below the existing bridge deck.
  g.lathe(-41.5,water,-68.7,[[-.25,1.49,2.18],[0,1.49,2.18],[0,0]],26,0x4fa49c,25);
  for(let j=0;j<46;j++){
    const a=j*2.4,x=-41.5+1.41*cos(a),z=-68.7+2.15*sin(a),h=bed(x,z);
    if(h>2.64||h<1.85||x<-42&&abs(z+67.8)<.91)continue;
    g.orb(x,h,z,.18+.21*r(),.17+.14*r(),.26,blend(0x687266,0xbdb494,r()),0,5);
    for(let i=0;i<5;i++)g.face([x-.04,h,z],[x+.05,h,z],[x+.33*cos(i*2.4),h+.65*r(),z+.32*sin(i*2.4)],null,0x93b550,11);
  }
  const perches=[];
  for(let i=0;i<92;i++){
    const x=-40.6+r()*9,z=-65.1+r()*3.8,y=bed(x,z);
    if(x<-39&&z<-64.5)continue;
    perches.push([x,y+.82,z]);
    g.rod([x,y-.06,z],[x,y+.38,z],.019,0x58904e,.011,3,11);
    g.orb(x,y+.38,z,.081,.055,.084,i%3?0xffdf74:ivory,2,4);
  }
  function mammal(small){
    const coat=small?0x994324:fur,tip=small?0xea883e:cream;
    const frame=new THREE.Group();root.add(frame);
    const body=part(frame,0,.42,0,b=>{
      b.orb(0,0,0,.19,.225,.43,coat);b.orb(0,-.07,-.22,.17,.21,.18,cream);
    });
    const head=part(body,0,.18,-.36,b=>{
      b.orb(0,0,0,.202,.184,.21,coat);
      b.rod([0,-.06,-.09],[0,-.086,-.33],.137,cream,.047);
      b.orb(0,-.077,-.314,.056,.043,.041,dark);
      for(const k of [-1,1]){
        b.lathe(.125*k,.09,0,[[0,.103],[.154,.071,.055,k*.029],[.239,0,0,k*.054]],5,dark);
        b.face([.052*k,.097,-.093],[.206*k,.096,-.065],[.167*k,.27,-.045],null,0xf8a073);
        b.orb(.124*k,.016,-.162,.042,.044,.029,dark,0,5);
        b.orb(.119*k,.03,-.19,.012,.012,.008,ivory,4,4);
      }
    });
    const tail=part(body,0,.044,.31,b=>{
      b.rod([0,0,0],[0,.15,.39],.08,coat,.17);
      b.rod([0,.15,.39],[0,.26,.61],.17,coat,.12);
      b.rod([0,.26,.61],[0,.39,.83],.12,tip,.019);
    });
    const paws=[];
    for(const k of [-1,1])for(const d of [-1,1]){
      const leg=part(frame,.109*k,.396,d*.236,b=>{
        b.rod([0,0,0],[0,-.227,d*.061],.092,coat,.052);
        b.rod([0,-.217,d*.061],[0,-.34,0],.056,dark,.039);
        b.orb(0,-.35,-.024,.053,.048,.089,dark,0,5);
      });paws.push({leg,side:k*d,k,d});
    }
    frame.scale.setScalar(small?.37:1);
    return {frame,body,head,tail,paws};
  }
  const fox=mammal(false),squirrel=mammal(true);
  const flock=Array.from({length:9},(_,i)=>{
    const bird=part(root,0,0,0,b=>{
      b.orb(0,0,0,.083,.094,.215,0x254954,0,5);
      b.orb(0,.037,-.147,.086,.089,.098,0xffb947,0,5);
      b.rod([0,.031,-.21],[0,.033,-.295],.041,dark,.004,4);
      b.face([0,0,.053],[.123,0,.328],[-.123,0,.331],null,dark);
    });
    const wings=[-1,1].map(k=>part(bird,0,0,0,b=>{
      b.face([0,0,-.11],[k*.29,.05,-.096],[k*.51,.012,.143],[0,0,.137],0x1e405a);
      b.face([.18*k,.048,-.08],[.31*k,.053,-.071],[.396*k,.033,.093],[.21*k,.042,.063],0xffdf94);
    }));
    const x=-34.2+i*.53,z=-64.68+r()*.71;
    return {bird,wings,x,z,y:bed(x,z)};
  });
  const {mesh,skin}=finish(),bank=g.mesh(scene);
  let panic=0,start=-20,climb=0,phase=0,last=-2,alert=false,flight=10;
  function update(p,t,dt,rain){
    const dist=hypot(p.x+35,p.z+65,p.y-3);
    bank.visible=dist<61;mesh.visible=dist<33;
    if(!mesh.visible){alert=false;flight=10;return}
    const close=dist<4.9||!!p.draft||flock.some(b=>hypot(p.x-b.x,p.z-b.z,p.y-b.y)<(p.running?5:2.5));
    if(close&&flight>=7.4)flight=0;
    if(flight<7.4)flight+=close?clamp(3.5-flight,-dt,dt):dt;
    if(close&&!alert&&t-start>7)start=t;
    alert=!!close;
    const age=t-start;
    panic+=(Number(close||age<3.9||rain>.62)-panic)*(1-exp(-dt*1.64));
    climb+=(Number(close||age<4.8)-climb)*(1-exp(-dt*2.8));
    if(dist>16&&t-last<.081)return;
    last=t;
    const prev=fox.frame.position,x=-36.55-2.66*panic+.45*sin(t*.62),z=-64.54+1.57*panic+.43*cos(.62*t);
    const dx=x-prev.x,dz=z-prev.z;
    phase+=min(.44,hypot(dx,dz))*7;
    const hunt=sstepGL(.55,.98,sin(t*.81))*(1-panic);
    fox.frame.rotation.y=steer(fox.frame.rotation.y,Math.atan2(-dx,-dz),dt*6);
    fox.frame.position.set(x,bed(x,z),z);
    fox.head.rotation.x=-.22+.14*sin(t*2)+.27*panic-.71*hunt;
    fox.body.rotation.x=-.14*hunt;
    fox.head.rotation.y=sin(t*1.74)*.35;
    fox.tail.rotation.set(.59-.46*panic,.3*sin(t*3.4),0);
    const yaw=fox.frame.rotation.y,c=cos(yaw),sn=sin(yaw);
    for(const {leg,side,k,d} of fox.paws){
      leg.rotation.x=side*.52*sin(phase);
      const u=.109*k,v=.236*d-.35*sin(leg.rotation.x);
      const ground=bed(x+c*u+sn*v,z+c*v-sn*u);
      leg.position.y=ground-fox.frame.position.y+.049+.35*cos(leg.rotation.x)+.066*max(0,side*cos(phase));
    }
    const y=bed(-35.42,-63.25);
    squirrel.frame.position.set(-35.42+.132*cos(2*climb),y+.36+2.14*climb,-63.25-.254+.086*climb);
    squirrel.frame.rotation.set(1.45,PI,.17*sin(climb*7),'YXZ');
    squirrel.tail.rotation.x=-.84-.23*sin(4*t);
    squirrel.head.rotation.y=.51*sin(t*3.83);
    for(const {leg,side} of squirrel.paws)leg.rotation.x=side*.68*sin(climb*28);
    flock.forEach(({bird,wings,x,z,y},i)=>{
      const u=clamp((flight-i*.041)/7,0,1),fly=sin(u*PI),a=TAU*u;
      const turn=t*.93+i*.36,orbit=fly**6;
      // Circle west over the clearing, clear of the eastern rock wall.
      const X=x-fly*(1.8+i*.41)+orbit*2.6*cos(turn),Z=z-sin(a)*(2+i*.22)+orbit*2.6*sin(turn);
      const dx=X-bird.position.x,dz=Z-bird.position.z;
      if(fly<.01)bird.rotation.y=-.3-i*.2;
      else if(dx*dx+dz*dz>1e-8)bird.rotation.y=steer(bird.rotation.y,Math.atan2(-dx,-dz),dt*8);
      bird.position.set(X,y+.14+fly*(7+i*.59+.32*sin(turn*2)),Z);
      bird.rotation.z=.32*orbit;
      wings.forEach((wing,j)=>wing.rotation.z=(j?1:-1)*(fly>.02?(.96-.79*orbit)*sin(t*25+i):-.88));
    });
    skin();
  }
  function subjects(){
    return [fox,squirrel].map(({frame},i)=>({
      ...frame.position,face:i?0:-frame.rotation.y,size:i?.37:1,title:i?'松鼠':'赤狐'
    }));
  }
  return {fox:{at:fox.frame.position,get visible(){return mesh.visible}},flock,bank,mesh,perches,subjects,update,get climb(){return climb},get alarm(){return panic}};
}
