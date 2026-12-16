// The channel is cut into the same metre grid used by collision and the
// shoreline. Negative Z is uphill. Each shelf is one cell deep at the lip.
const lips=[[-73,10.1],[-64,8.1],[-56,6.3]];
function channelBed(z){
  let y=25.63-.069*(z+80);
  for(const [start,drop] of lips)y-=drop*clamp(z-start,0,1);
  return y;
}
function riverbed(x,z,y){
  if(z<=-84||z>=-51||x<=-24||x>=2)return y;
  const bank=sstepGL(-24,-15,x)*(1-sstepGL(-5,2,x));
  const apron=sstepGL(-84,-79,z)*(1-sstepGL(-55,-51,z));
  const gully=channelBed(z)+.13*sin(x*1.54+z*.37)+.07*cos(2.3*x-z);
  const rise=sstepGL(3.45,7,abs(x+10.5))*(.68+.36*sin(z*.9+x*.81));
  return mix(y,gully+rise,bank*apron);
}
const forks=[[-11.94,2.24],[-6.8,.89]];
function streamPoint(fork,z,u){
  const [center,width]=forks[fork];
  const offset=.39*sin(z*.4+fork)+.224*sin(z*.73+fork*1.77);
  const w=width*(1+.16*sin(.8*z+fork)+.08*cos(1.66*z))*sstepGL(-80.5,-76,z);
  return mix(center+offset+u*w,-13.64+.86*u,fork?0:1-sstepGL(1.12,2.76,abs(z+63.39)));
}
const throwOf=z=>z===-56?4.36:z===-64?4.75:2.5;
function falls(scene,moving){
  const sheet=batch(),spray=batch(),rng=sequence(9341);
  const cols=17;
  const pools=new THREE.Vector4();
  uniforms.pools={value:pools};
  for(let f=0;f<forks.length;f++){
    let first=true,travel=0;
    // A shallow ribbon spreads over each shelf. At a drop, the same
    // vertices trace a projectile arc above the recessed cliff face.
    function row(z,y,foam,arc=0){
      for(let i=0;i<cols;i++){
        const u=2*i/(cols-1)-1;
        const x=streamPoint(f,z,u);
        const flute=.06*sin(11*x+f)+.071*cos(7*x+.4*z);
        const zz=z+arc*flute*2;
        const edge=sstepGL(.68,1,abs(u));
        const floorY=bed(x,zz),sheetY=y+.246+.045*sin(x*4+z)+flute*.33-.19*edge;
        const h=mix(max(floorY+.036,sheetY),floorY-.03,
          sstepGL(.79,1,abs(u))*(1-sstepGL(.13,.71,sheetY-floorY)));
        const at=sheet.point(x,h,zz,[u,travel,foam],5);
        if(!first&&i)sheet.quad(at-cols-1,at-1,at,at-cols);
      }
      first=false;
    }
    let last=-80;
    for(const [crest,drop] of [...lips,[-52,0]]){
      for(let z=last+(first?0:.25);z<=crest;z+=.25){
        if(z!==last)travel+=.25;
        row(z,channelBed(z),max(.68*sstepGL(crest-1,crest,z),last===-80?0:1-sstepGL(last,last+1.65,z)));
      }
      if(!drop)break;
      const reach=f?(crest===-56?3.97:2):throwOf(crest);
      const y=channelBed(crest);
      for(let j=1;j<=20;j++){
        const t=j/20;
        travel+=.24+(crest===-64?(reach-(f?2:2.5))/20:0);
        row(crest+reach*t,y-(drop+.069*reach)*t*t,.21+.76*sstepGL(.57,1,t)+.36*(1-t)**5,sin(PI*t));
      }
      last=crest+reach;
      const lake=crest===lips[lips.length-1][0],level=lake?0:channelBed(last)+.28;
      if(lake){
        const x=streamPoint(f,last,0);
        if(f===0){pools.x=x;pools.y=last}
        else{pools.z=x;pools.w=last}
      }
      for(let i=0;i<(f?48:94);i++){
        const x=streamPoint(f,last,rng()*2-1),phase=rng(),speed=rng(),wide=i%4===0;
        const id=spray.point(x,level,last,[phase,speed,+wide],-3);
        for(const k of [-1,3,1])spray.point(x,level,last,[phase,speed,+wide],k);
        spray.quad(id,id+1,id+2,id+3);
      }
    }
  }
  // Soft veils drift along the prevailing wind. Keep their vertices at
  // the end of the same batch, leaving the waterfall static.
  const start=spray.count(),banks=[];
  function wisp(x,y,z,speed){
    const p=[rng(),speed>1?-.93:rng(),1],at=k=>spray.point(x,y,z,p,k);
    spray.quad(at(-3),at(-1),at(3),at(1));
    banks.push([x,y,z,speed]);
  }
  for(const [crest] of lips){
    const z=crest+throwOf(crest);
    for(let i=0;i<22;i++)wisp(streamPoint(0,z,rng()*2-1),max(0,channelBed(z))+rng()*.95,z+rng(),.8);
  }
  for(const [x,y,z,w] of skyRocks)if(w>=8){
    for(let i=0;i<95;i++){
      const a=(i+rng())/95-.5;
      const tail=1-4*a*a;
      wisp(x+22*a,y-6+1.41*sin(a*6)+rng()*tail,z+9+1.54*tail*rng(),9);
    }
  }
  const mist=object(scene,spray.geometry(),material('spray',{transparent:true,depthWrite:false,forceSinglePass:true}));
  mist.geometry.computeBoundingSphere();mist.geometry.boundingSphere.radius+=16;
  const pos=mist.geometry.attributes.position;
  let last=-1;
  moving.push(t=>{
    if(t-last<.068)return;
    last=t;
    let j=start;
    for(const [x,y,z,r] of banks){
      const a=t*(r>1?.091:.68)+z*.03;
      const dx=r*sin(a)+.34*sin(t*.47+x),dy=.53*cos(a*2+x*.17);
      for(let i=0;i<4;i++)pos.setXYZ(j++,x+dx,y+dy,z);
    }
    changedRange(pos,3*j,3*start);
  });
  mist.renderOrder=6;
  return sheet.mesh(scene);
}

// Moist shelves support low ferns, rushes and trailing plants. Use the same
// bank coordinates as the water. Grow only on shelves, never on the sheet.
function riverPlants(g){
  const r=sequence(41951);
  for(const [lip] of lips){
    for(let j=0;j<57;j++){
      const z=lip-r()*(lip===-73?4.7:3.8)-.17;
      const x=streamPoint(j%2,z,(j%4<2?1:-1)*(1.22+r()*.73));
      if(forks.some((_,i)=>abs(x-streamPoint(i,z,0))<abs(streamPoint(i,z,1)-streamPoint(i,z,0))+.18))continue;
      const y=bed(x,z),w=.27+r()*.46;
      for(let k=0;k<7;k++){
        const a=k*2.399+z,dx=cos(a)*w,dz=sin(a)*w;
        const point=(l,h,s)=>[x+l*dx-s*dz,y+h*w,z+l*dz+s*dx];
        g.face(point(0,-.1,0),point(.36,.64,-.079),point(.81,.28+r()*.83,0),
          point(.37,.62,.076),blend(0x316242,0xa6c341,r()),11);
      }
    }
    for(const x of [-18.8,-15.6,-8.66,-4.21,-2.1]){
      for(let i=0;i<6;i++){
        const u=x+r()*.87,v=lip+.29,y=bed(u,lip),len=.47+r()*2.52;
        const c=blend(0x386847,0x99b740,r());
        for(let n=0;n<6;n++){
          const px=u+.059*sin(2*n+i),py=y-len*n/6;
          const pz=v+(lip===-64?.35:.79)*sstepGL(0,2,n);
          g.face([px-.065,py,pz],[px+.134,py+.05,pz],[px+.064,py-len*.235,pz+.14],null,tint(c,1.09-.076*n),2);
        }
      }
    }
  }
}
