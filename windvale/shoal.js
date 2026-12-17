// Fish grotto. Metres below the surface, mouths face N/S. The chamber
// widens into two narrow fissures at the mid-water ledge.
const grottoX=5.6;
function underArch(x,z,p=0){
  return abs(x-grottoX)<5.6+p&&abs(z+30)<3.6+p;
}
function archStone(x,y,z,p=0){
  if(y> -6.25+p||!underArch(x,z,p))return false;
  return y> -7.84-p||abs(x-grottoX)>2.69-p;
}
function archRoute(){
  return s.depth>7&&underArch(s.x,s.z,.56);
}
// Use the two end faces to close the arch, leaving a passage instead
// of an opaque box. Jagged outer plates are buried in the existing bed.
function reefRock(g){
  const r=sequence(705),slices=[];
  for(let i=0;i<=12;i++){
    const z=-26.4-i*.6,a=[],mid=sin(i*1.57);
    for(const side of [-1,1]){
      const w=2.88+.14*sin(i*1.5+side);
      const b=5.27+.25*r(),slit=i>0&&i<12?1.63:0;
      const profile=[[w,-16],[w,-10.62],[w+slit,-10.09],[w+slit,-8.99],[w,-8.47],
        [w,-7.94],[2.2,-7.53],[1.13,-7.4],[0,-7.27],
        [0,-6.48],[1.55,-6.51],[3.2,-6.58],[4.07,-7.04],[b-.44,-8.2],[b,-10.3],[b,-16]];
      a.push(profile.map(([x,y],j)=>[grottoX+x*side,y+(x?.21*(r()-.5):0)+.1*mid,z]));
    }
    slices.push(a);
  }
  for(let k=0;k<2;k++){
    for(let i=0;i<12;i++){
      const a=slices[i][k],b=slices[i+1][k];
      for(let j=0;j<15;j++){
        if(j===8)continue;
        const c=tint(j<8?0x597285:j<12?0x699580:0x647184,.74+.38*r());
        g.face(a[j],a[j+1],b[j+1],b[j],c,4);
      }
    }
    for(const row of [slices[0][k],slices[12][k]]){
      const mid=[grottoX+(k?3.49:-3.49),-7.61,row[0][2]];
      for(let j=0;j<16;j++)g.face(mid,row[j],row[(j+1)%16],null,tint(0x70817f,.69+.39*r()),4);
    }
  }
  for(const side of [-1,1]){
    for(let j=0;j<13;j++){
      const x=grottoX+side*(4.67+.07*r()),z=-27.14-j*.475;
      const y=-7.56-r()*.6;
      const h=.41+.76*r();
      g.lathe(x,y,z,[[-6,.85,.68,0,0,.52],[-1,.85,.74],[h*.67,.7,.56],[h,.43,.36,.13],[h+.09,0]],6,0x537981,4,r());
    }
    // Lantern-like crystals grow from the rim and point into the water.
    for(let j=0;j<9;j++){
      const z=-26.65-j*.83+.21*(r()-.5),x=grottoX+side*2.76;
      const y=j%2?-10.61:-8.62;
      const h=.18+.64*r();
      for(let k=-1;k<=1;k++){
        const u=h*(1-.36*abs(k));
        g.lathe(x-.17*side,y,z+k*.13,[[0,.12,.11,0,0,.44],[u*.68,.082,.08,-side*u*.28,k*.06],[u,0,0,-side*u*.45,k*.13,1.36]],4,z>-30?0xff9228:0x31caff,5);
      }
    }
  }
}

// Body rings run from the upper lip to the caudal peduncle. Each fish
// uses the same slot for its body, paired fins and flexible tail fan.
function fishBody(g,id,type){
  const w=[.064,.082,.105][type],h=[.098,.131,.188][type];
  const rings=type?10:8;
  const point=(x,y,z,k=0,t=0)=>g.point(x,y,z,[id,type,k],t);
  let last;
  for(const [z,r,top,belly] of [[.443,.13,.09,.14],[.401,.54,.48,.39],[.328,.82,.79,.75],
    [.206,.97,.96,.96],[.067,1,1,1],[-.077,.87,.86,.82],[-.214,.55,.53,.46],[-.309,.22,.23,.21],[-.35,.15,.2,.2]]){
    const offset=g.count();
    for(let j=0;j<rings;j++){
      const a=TAU*j/rings;
      point(w*r*cos(a),h*(sin(a)*(sin(a)>0?top:belly)-.057*z),z);
      if(last!==undefined){
        const k=(j+1)%rings;
        g.quad(last+j,offset+j,offset+k,last+k);
      }
    }
    if(last===undefined)for(let j=2;j<rings;j++)g.tri(offset,offset+j-1,offset+j);
    last=offset;
  }
  for(const side of [-1,1]){
    const span=[.132,.122,.154][type],fork=[.119,.045,.061][type];
    let a;
    for(let i=0;i<=6;i++){
      const t=i/6;
      const j=point(0,side*t*h*.2,-.324,1,t);
      point(.004*side,side*t*span,-.547+fork*(1-t*t)+.018*sin(PI*t),1,t);
      if(i)g.quad(a,a+1,j+1,j);
      a=j;
    }
    const p=point(side*w*.94,0,.188,2);
    point(side*w*1.8,-h*.15,.062,2,.46);
    point(side*(w+.109),-h*.54,-.048,2,1);
    point(side*w*1.14,-h*.41,.057,2,.32);
    g.quad(p,p+1,p+2,p+3);
    const v=point(side*w*.46,-h*.81,.03,1);
    point(side*w*.98,-h*1.29,-.089,1,1);
    point(side*w*.67,-h*1.17,-.129,1,.86);
    g.tri(v,v+1,v+2);
    if(side===1)for(let j=0;j<rings;j++)g.tri(last+j,last+(j+1)%rings,p-14);
  }
  for(const side of [-1,1]){
    const n=type===2&&side===1?11:5;
    for(let j=0;j<=n;j++){
      const t=j/n,z=(side>0?.176:-.097)-t*(side>0?.397:.157);
      const y=h*side*(z>0?.9:.89+1.81*z);
      const p=point(0,y*.84,z,1,t);
      point(0,y+side*(.017+(j%2?.041:.058)*sin(PI*t)),z-.041,1,t);
      if(j)g.quad(p-2,p-1,p+1,p);
    }
  }
}

function lakeSchool(add,cover){
  const g=batch(),pool=[],r=sequence(1718),poses=new Float32Array(30*16);
  function group(n,type,x,y,z,size){
    for(let i=0;i<n;i++){
      const id=pool.length;
      fishBody(g,id,type);
      const u=(i%5-2)*size*1.24,v=(floor(i/5)-1)*.79;
      const a={id,type,title:['银线鲦','霞鳍鳟','金纹鲈'][type],size:size*(.8+.38*r()),seed:r()*TAU,
        x:x+u,y:y+.8*(r()-.5),z:z+v+.3*r(),homeX:x,homeY:y,homeZ:z,face:PI/2,
        speed:.58,vy:0,alarm:0,phase:r()*TAU,turn:0,slot:i};
      if(type===2){
        a.side=i%2?1:-1;
        a.homeX=a.x=grottoX+a.side*(1.24+.24*r());
        a.homeZ=a.z=-27.63-floor(i/2)*2.17;
        a.face=-a.side*PI/2;
      }
      pool.push(a);
    }
  }
  group(15,0,4,-4.05,-24.54,.42);
  group(5,1,5.12,-10.37,-24.42,.96);
  group(4,1,.8,-7.57,-18.5,.81);
  group(6,2,5.6,-9.53,-30,.66);
  const mesh=add(g.geometry(),'shoal',{uniforms:{...uniforms,poses:{value:poses}}});
  // Compact contiguous fish spans only when visibility changes. Keep all poses live.
  const geo=mesh.geometry,index=geo.index,all=index.array.slice(),ids=geo.attributes.paint;
  const clip=new THREE.Frustum(),vp=new THREE.Matrix4(),center=new V();
  let mask=-1,end=0;
  for(const a of pool){
    a.first=end;
    while(end<all.length&&ids.getX(all[end])===a.id)end+=3;
    a.last=end;
  }
  function submit(){
    camera.updateMatrixWorld();
    clip.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    school.trim(clip.planes);
    let next=0;
    for(const a of pool){
      center.fromArray(poses,a.id*16);
      if(mesh.full||clip.planes.every(p=>p.distanceToPoint(center)>-1.25*a.size-.12))next|=1<<a.id;
    }
    if(mask===next)return;
    mask=next;
    let n=0;
    for(const a of pool)if(mask&1<<a.id){
      index.array.set(all.subarray(a.first,a.last),n);n+=a.last-a.first;
    }
    index.liveBytes=n*index.array.BYTES_PER_ELEMENT;
    index.needsUpdate=true;geo.setDrawRange(0,n);
  }
  let clock=0,owed=0,quiet=0;
  const drift=new THREE.Vector4(0,0,0,0);
  uniforms.whaleShift={value:drift};
  // All three whale cues share a single displacement, even when the player turns away.
  function visit(dt,p){
    const time=uniforms.uTime.value,t=.174*time+.064*sin(.83*time),x=6+9.7*sin(t),z=-15.25-6*cos(t);
    drift.w=t;
    const u=p.x-x,v=p.z-z,d=hypot(u,v);
    quiet=p.motion>.16?0:quiet+dt;
    const approach=sstepGL(2,6,quiet)*(1-sstepGL(10,16,d))*(1-sstepGL(-7,-12,p.y));
    const k=approach*clamp((d-4)/4,0,1)/max(1,d),f=1-exp(-dt*1.13);
    drift.x+=(clamp(3.4*k*u,-7-x,18-x)-drift.x)*f;
    drift.z+=(clamp(3.4*k*v,-22-z,-9-z)-drift.z)*f;
    drift.y+=(approach*clamp(.19*(p.y+3),-.83,.48)-drift.y)*f;
  }
  let hunter,prey,until=0,next=4,meal=4,feedEnd=6;
  function forage(dt){
    if(hunter&&(hunter.alarm>.14||clock>until||prey.z< -27.4)){
      hunter.hunger=0;
      next=clock+5+r()*4;
      feedEnd=next+2;
      meal=2+4*r();
      hunter=prey=null;
    }
    for(const a of pool)if(a.type===1)a.hunger=min(1,(a.hunger??.48)+dt*(.04+.013*sin(a.seed)));
    if(hunter||clock<next)return;
    // Scan only when a feeding window opens. Prefer hungry, undisturbed fish and exposed prey.
    next=clock+.58;
    let best=0;
    for(const a of pool)if(a.type===1&&a.hunger>.52&&a.alarm<.1){
      for(const b of pool)if(!b.type&&!b.fear&&b.z> -26.4&&b.alarm<.4){
        const score=88*a.hunger-(a.x-b.x)**2-(a.z-b.z)**2-.36*(a.y-b.y)**2;
        if(score>best){hunter=a;prey=b;best=score}
      }
    }
    if(hunter)until=clock+7+3*r();
  }
  function step(dt,hero){
    clock+=dt;
    forage(dt);
    // Sample the curved body just ahead of its current position.
    const angle=drift.w+.09,wx=6+9.7*sin(angle)+drift.x,wz=-15.25-6*cos(angle)+drift.z;
    const wy=-3.14+.36*sin(2*angle)+drift.y;
    for(const a of pool){
      const {x,y,z,type,slot,seed}=a;
      a.px=x;a.py=y;a.pz=z;a.pf=a.face;a.pp=a.phase;
      const t=clock*(type?.27:.44)+.042*slot;
      const cave=type===2;
      const dx=x-hero.x,dy=y-hero.y,dz=z-hero.z,d=dx*dx+dy*dy+dz*dz;
      if(d<(hero.motion>.38?9:cave?1.21:3.7))a.alarm=1;
      else a.alarm=max(0,a.alarm-dt*(cave?.21:.52));
      const hide=cave?sstepGL(.14,.73,a.alarm):0;
      const tx=cave?mix(a.homeX+.51*sin(t*2+seed),grottoX+a.side*3.43,hide):
        a.homeX+3.8*sin(t)+1.12*(slot%5-2)*a.size;
      const tz=cave?a.homeZ+.42*cos(t*2+seed)*(1-hide):
        a.homeZ+(type?1.31*(1-cos(t))+.5:1.64*(cos(t)-1))+.7*(floor(slot/5)-1)+.46*sin(t*2+seed);
      let fx=tx-x,fz=tz-z,fy=a.homeY-y+.33*sin(seed+1.8*t);
      a.activity=hide>.25?'hide':'school';
      if(!type){
        if(hunter&&(x-hunter.x)**2+(y-hunter.y)**2+(z-hunter.z)**2<11){
          a.fear=2.7+.38*sin(seed);
          a.flee=clamp(x-hunter.x,-1.6,1.6);
        }
        a.fear=max(0,(a.fear||0)-dt);
        if(!a.fear){a.cover=null;a.flee=0}
        if(a.alarm>.65&&z< -22)a.fear=max(a.fear,2.9);
        if(a.fear){
          a.activity='hide';
          if(!a.cover){
            let best=Infinity;
            for(const b of cover){
              const cost=(b.x-x-(a.flee||0)*.42)**2+(b.z-z)**2;
              if(cost<best){best=cost;a.cover=b}
            }
          }
          fx=a.cover.x-x+.26*sin(seed);fz=a.cover.z-z+.24*cos(seed);fy=-5.35-y;
        }else if(clock<feedEnd){
          a.activity='feed';
          fx=meal+(slot%5-2)*.55-x;fz=-23.6-floor(slot/5)*.65-z;
          fy=-3.7-y+.46*sin(clock*4+seed);
        }
      }else if(a===hunter){
        a.activity='chase';
        fx=prey.x-x;fz=max(-24.7,prey.z)-z;fy=prey.y-y-.69;
      }
      if(!cave&&y>wy-4){
        const u=x-wx,v=y-wy,w=z-wz;
        const push=max(0,1-(u*u+w*w+2*v*v)/27);
        if(push){
          fx+=u*push*3;fz+=w*push*3;fy-=push*4;
          a.alarm=max(a.alarm,push);
        }
      }
      // Nearby fish align, but short-range separation takes precedence.
      for(const b of pool){
        if(b===a||b.type!==type)continue;
        const u=x-b.x,v=y-b.y,w=z-b.z,q=u*u+v*v+w*w;
        if(q>4)continue;
        const gap=(a.size+b.size)*.49;
        if(q<gap*gap){
          const pull=min(12,3*(gap*gap/max(1e-9,q)-1));
          fx+=u*pull;fz+=w*pull;fy+=v*pull;
        }else if(!cave){
          fx+=.114*sin(b.face);fz-=.114*cos(b.face);
        }
      }
      if(type===1&&z< -24.7)fz+=(-24.7-z)*4;
      if(!cave&&d<10){
        const escape=a.alarm*7/(.5+d);
        fx+=dx*escape;fz+=dz*escape;fy+=dy*escape;
      }
      const delta=Math.atan2(fx,-fz)-a.face;
      const turn=clamp(Math.atan2(sin(delta),cos(delta)),-dt*(3+6*a.alarm),dt*(3+6*a.alarm));
      a.face+=turn;
      a.turn+=.19*(turn/dt-a.turn);
      const cruising=(type?.94:1.22)*(.82+.24*sin(t*4+seed))*(1-.5*uniforms.weather.value.x);
      const rush=a.alarm*(cave?1.46:2.06)+((a===hunter||a.fear) ? .91 : 0);
      a.speed+=.13*(min(cruising+rush,hypot(fx,fz)*(1.1+2*a.alarm))-a.speed);
      a.vy+=.16*(clamp(fy,-.83,.83)-a.vy);
      const u=sin(a.face),v=-cos(a.face);
      a.x+=a.speed*dt*u;a.z+=a.speed*dt*v;
      a.y+=a.vy*dt;
      a.phase+=dt*(2.3+5.04*a.speed/a.size+.29*abs(a.turn));
      a.bend=(a.bend||0)*.79+.21*a.turn;
    }
    // Split residual overlap during fast turns. Project each pair only once.
    for(const a of pool){
      for(let j=0;j<a.id;j++){
        const b=pool[j];
        if(a.type!==b.type&&(a.type===2||b.type===2))continue;
        const x=a.x-b.x,y=a.y-b.y,z=a.z-b.z,d=x*x+y*y+z*z,gap=.48*(a.size+b.size);
        if(d>=gap*gap)continue;
        const k=.5*(gap/Math.sqrt(max(1e-10,d))-1);
        a.x+=x*k;b.x-=x*k;a.y+=y*k;b.y-=y*k;a.z+=z*k;b.z-=z*k;
      }
    }
    for(const a of pool){
      if(a.type===2){
        a.y=clamp(a.y,-9.84,-9.24);
        a.x=grottoX+a.side*clamp((a.x-grottoX)*a.side,.58,3.54);
        a.z=clamp(a.z,-32.69,-27.26);
      }else{
        if(a.type)a.z=max(a.z,-25.65);
        a.y=clamp(a.y,bed(a.x,a.z)+.93,-1.24);
        if(!a.type)a.y=max(a.y,-5.64);
      }
    }
  }
  function update(dt,hero){
    if(dt>0)visit(min(.25,dt),hero);
    mesh.visible=hypot(hero.x-4,hero.z+25)<36;
    if(!mesh.visible){submit();return}
    owed+=min(dt,.25);
    while(owed>=1/30){step(1/30,hero);owed-=1/30}
    for(const a of pool){
      const j=16*a.id,t=30*owed;
      const f=mix(a.pf??a.face,a.face,t);
      poses[j]=mix(a.px??a.x,a.x,t);poses[j+1]=mix(a.py??a.y,a.y,t);
      poses[j+2]=mix(a.pz??a.z,a.z,t);poses[j+3]=a.size;
      poses[j+4]=sin(f);poses[j+5]=-cos(f);
      poses[j+6]=clamp(a.vy,-.4,.4);poses[j+7]=a.turn;
      poses[j+8]=mix(a.pp??a.phase,a.phase,t);poses[j+9]=min(1,a.speed);poses[j+10]=a.seed;
      poses[j+11]=sin(clock*(4.4+a.size)+a.seed)+.35*a.alarm;
      poses[j+12]=a.bend||0;
    }
    submit();
  }
  return {pool,update,mesh,poses};
}

function lakeTrip(deep){
  place({x:grottoX,z:-25});
  yaw=0;pitch=deep?.08:.14;
  const depth=deep?9.4:4.3;
  Object.assign(s,{swimming:true,diving:true,depth,targetDepth:depth,y:-depth});
}
function fishSubjects(){
  photo.animals=[];
  const targets=[];
  if(!school?.mesh.visible)return targets;
  for(const a of school.pool){
    const p=school.poses,i=a.id*16;
    const center=new V(p[i],p[i+1],p[i+2]);
    const d=hypot(s.x-center.x,s.y-center.y,s.z-center.z);
    photo.animals.push({a,y:center.y,r:.37*a.size});
    if(d>12||archStone(center.x,center.y,center.z,.5))continue;
    let blocked=false;
    for(let t=.04;t<1;t+=.04){
      if(archStone(mix(s.x,center.x,t),mix(s.y,center.y,t),mix(s.z,center.z,t))){blocked=true;break}
    }
    if(blocked)continue;
    const index=targets.findIndex(t=>t.a.type===a.type);
    if(index>=0&&targets[index].d<d)continue;
    targets[index<0?targets.length:index]={a,d,center,width:1.26,height:.61,p:.062};
  }
  return targets.sort((a,b)=>a.d-b.d);
}
