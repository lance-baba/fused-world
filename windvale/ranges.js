// A closed relief around the playable basin. Each band has its own
// drainage pattern, snow line and parallax as you move across the lake.
function ridgelines(scene){
  const g=batch(),seed=sequence(92757),count=832;
  for(let layer=0;layer<3;layer++){
    const profile=new Float32Array(count);
    for(let scale=1;scale<=64;scale*=2){
      const a=Float32Array.from({length:9*scale},seed);
      for(let i=0;i<count;i++){
        const f=i*a.length/count,j=floor(f);
        const sample=mix(a[j],a[(j+1)%a.length],f-j);
        profile[i]+=(1-abs(sample*2-1))*Math.pow(scale,-.76);
      }
    }
    let first;
    // A broad spine controls the skyline, a narrower one its notches.
    // Wrap the filter at north so there is no seam behind the camera.
    const smooth=(i,r)=>{
      let v=0;
      for(let j=-r;j<=r;j++)v+=profile[(i+count+j)%count]*(r+1-abs(j));
      return v/((r+1)*(r+1));
    };
    const sections=6;
    for(let i=0;i<count;i++){
      const a=TAU*i/count,r=[264,353,478][layer];
      const wave=.47*smooth(i,18)+.36*smooth(i,5)+.17*profile[i];
      const folds=.088*sin(a*13+layer)+.053*sin(a*39+1.5*layer)+.038*sin(a*81);
      const h=[6,11,23][layer]+[14,31,65][layer]*Math.pow(wave,1.12);
      const mountain=h*(.711+.216*sin(a*6+layer)+.113*sin(a*18+layer)+.025*sin(a*63)+.014*sin(a*143))*(1-.36*exp(-32*(1+cos(a))));
      for(let j=0;j<=sections;j++){
        const t=j/sections;
        // Tributary ridges fan out below the peaks and fade into broader foothills.
        const fan=sin(PI*t),spur=sin(18*a+layer+3*t)+.42*sin(41*a+5*t);
        const bend=a+.063*(1-t)*sin(a*7+layer)+.012*fan*sin(a*23-4*t)+.126*(1-t)*cos(a*3);
        const dist=r*(.765+.235*t+folds*(.42+t*.33)+.018*seed());
        const mid=(12+layer*8)*fan*fan;
        const y=mix(-9,mountain,Math.pow(t,1.29))+mid*(.32+.52*spur)+(1-t)*(.54-seed())*14;
        const id=g.point(sin(bend)*dist,y,cos(bend)*dist,[layer*.5,seed(),t],13);
        if(!i&&!j)first=id;
        if(i&&j)g.quad(id-sections-2,id-1,id,id-sections-1);
        if(i===count-1&&j)g.quad(id-1,first+j-1,first+j,id);
      }
    }
  }
  const m=object(scene,g.geometry(),material('horizon'));
  m.renderOrder=4;
  partition(scene,m,260);
}

// Broken columns following the same relief the player walks on.
// The cliff stays climbable. Only the shallow lip protrudes past the surface.
function terraces(g){
  const r=sequence(758),rock=[0x6b6860,0x706b5e,0x71625a,0x807364];
  for(let i=0;i<690;i++){
    const x=r()*146-73,z=-79+r()*97;
    if(road(x,z)<1.8||x>-16&&x<-4&&z<-40)continue;
    const y=bed(x,z),dx=(bed(x+1,z)-bed(x-1,z))*.5,dz=(bed(x,z+1)-bed(x,z-1))*.5;
    const slope=hypot(dx,dz);
    if(y<-.4||slope<1.28||cottages.some(([cx,cz])=>abs(x-cx)<5&&abs(z-cz)<5))continue;
    const w=.45+r()*1.57,h=.52+r()*2.3,c=rock[floor(r()*rock.length)];
    const a=Math.atan2(dx,dz);
    const point=(u,k,d)=>[x+u*w*cos(a)+(d-k*h/slope)*sin(a),y-k*h,
      z-u*w*sin(a)+(d-k*h/slope)*cos(a)];
    const head=point(-.58,0,.43),edge=point(.56,.035,.2);
    const p=point(-.49,.08,-.14),q=point(.45,.09,-.23);
    const left=point(-.45,.92,.51),right=point(.41,.87,.46);
    g.face(head,edge,q,p,tint(c,1.3));
    g.face(p,q,right,left,c);
    g.face(head,p,left,null,tint(c,.7));
    g.face(edge,right,q,null,tint(c,.83));
  }
}

// Basalt organ pipes, moss aprons and pendant roots around the aerial islets.
function hangingGarden(g,x,y,z,r){
  const rnd=sequence(106347+floor(x+z*57));
  for(let i=0;i<27;i++){
    const a=i*TAU/27,dx=cos(a),dz=sin(a),w=r*(.053+.086*rnd()),d=r*(.815+.099*rnd());
    const h=r*(.18+.61*rnd()),px=x+d*dx,pz=z+d*dz;
    g.lathe(px,y-.037*r,pz,[[-h,.31*w,.37*w,-.19*dx*r,-.19*dz*r,.6],
      [-h*.8,.86*w,w,-.14*dx*r,-.14*dz*r,.87],[-h*.42,w,w,-.046*dx*r,-.046*dz*r],
      [-h*.24,1.24*w,w],[0,w,w]],5,blend(0x443e43,0x88765c,rnd()));
    const len=r*(.083+.15*rnd());
    g.lathe(px,y,pz,[[-len,.34*w],[0,1.26*w],[.026*r,.21*w]],6,blend(0x37634a,0x8fa23c,rnd()),2);
    if(rnd()>.52){
      const root=[x+r*dx,y-.049*r,z+r*dz];
      const end=[root[0]-.24,y-r*(.34+.46*rnd()),root[2]+.13];
      g.rod(root,end,.042*r,0x496042,.008,4,2);
    }
  }
}

// The unused blue and alpha channels of the noise atlas carry a tileable
// fracture field. B is distance from a joint, A identifies the rock between.
function joints(bytes,n){
  const seed=sequence(82712),count=10;
  const sites=Float32Array.from({length:count*count*3},seed);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i*count/n,y=j*count/n;
    let first=9,second=9,index=0;
    for(let b=floor(y)-1;b<=floor(y)+1;b++)for(let a=floor(x)-1;a<=floor(x)+1;a++){
      const id=3*((b+count)%count*count+(a+count)%count);
      const dx=x-a-.09-.82*sites[id],dy=y-b-.09-.82*sites[id+1];
      const d=dx*dx+dy*dy;
      if(d<first){second=first;first=d;index=id}
      else second=min(second,d);
    }
    const k=(j*n+i)*4;
    bytes[k+2]=min(255,385*(Math.sqrt(second)-Math.sqrt(first)));
    bytes[k+3]=255*sites[index+2];
  }
}

// Split faces share a tilted bedding plane, but chipped rims have independent
// offsets. Sinking the foot prevents a gap against steep ground.
function outcrop(g,x,y,z,w,h,d,angle,c,seed,lip,walk){
  const alpine=walk instanceof Map;
  const a=cos(angle),b=sin(angle),tilt=(seed()-.5)*.37,lean=(seed()-.5)*.28;
  const n=w>.95?8:6,top=[],rim=[],base=[];
  for(let i=0;i<n;i++){
    const t=TAU*(i+.27*seed())/n;
    const radius=.83+.23*seed(),u=cos(t)*radius,v=sin(t)*radius;
    const at=(r,k)=>{
      const dx=w*(u*r+k*lean),dz=d*v*r;
      const xx=x+a*dx-b*dz,yy=y+h*k,zz=z+b*dx+a*dz;
      if(lip===undefined)return [xx,yy,zz];
      // The handholds may project from the metre grid, but a whole
      // boulder must not fill the climbing lane on a near-vertical step.
      const low=bed(xx,lip+1),rise=max(1,bed(xx,lip)-low);
      const wall=lip+1-clamp((yy-low)/rise,0,1);
      return [xx,yy,min(zz,wall+.082+.113*sstepGL(0,.71,zz-wall))];
    };
    const grade=u*tilt+.09*v;
    if(alpine){
      const foot=at(1.28,0);
      foot[1]=snowFloor(foot[0],foot[2])-.42;
      base.push(foot);
    }else base.push(at(1.08,-min(1.8,.4+.8/h)));
    rim.push(at(.95,.37+.34*seed()+grade));
    top.push(at(.54+.27*seed(),.86+grade+.09*seed()));
  }
  const crown=[x+a*w*lean,y+h,z+b*w*lean];
  if(walk&&!alpine)stoneCap([...crown,x,z],top,w);
  for(let i=0;i<n;i++){
    const k=(i+1)%n;
    const side=tint(c,.76+.23*seed()),bevel=tint(c,.89+.24*seed());
    // Small fragments need only a cap and a side, keeping their silhouette.
    if(w<.63)g.face(base[i],top[i],top[k],base[k],bevel,14);
    else{
      g.face(base[i],rim[i],rim[k],base[k],side,14);
      g.face(rim[i],top[i],top[k],rim[k],bevel,14);
    }
    g.face(top[i],crown,top[k],null,alpine&&y+h>36?0xc6d9e9:tint(c,1.11),14);
    if(alpine){
      // Match the two triangles of each rendered quad, including its diagonal.
      for(const [lo,hi] of [[base,rim],[rim,top]]){
        snowFacet(walk,lo[i],hi[i],hi[k]);
        snowFacet(walk,lo[i],hi[k],lo[k]);
      }
      snowFacet(walk,top[i],crown,top[k]);
    }
  }
}

function riverRocks(g){
  const r=sequence(706);
  for(const [start] of lips){
    // Fractured rock faces flank the falling water. Recess their backs
    // into the step, leaving the climbable front edge close to the grid.
    for(let x=-21;x<.5;x+=.89+r()*.76){
      const y=bed(x,start+1);
      const h=bed(x,start)-y;
      if(h<.8)continue;
      const gap=min(abs(x-streamPoint(0,start,0))-2.28,abs(x-streamPoint(1,start,0))-.92);
      const d=(.31+r()*.64)*mix(.31,1,sstepGL(-.7,1.1,gap));
      const ledge=blend(0x424457,0x797563,r());
      const k=.43+.29*r();
      outcrop(g,x,y-.22,start+.62,.89+r()*.54,h*k,d,.15*r(),ledge,r,start);
      outcrop(g,x,y+h*(k-.21),start-.06,1.03,h*(1.13-k),d*.82,-.18*r(),ledge,r,start);
    }
    for(let j=0;j<38;j++){
      const z=start+2.4+r()*(start===-56?1.52:4.84);
      const f=j%2;
      const x=streamPoint(f,z,(j%4<2?1:-1)*(.88+r()*.87));
      const w=.14+.63*r()**2;
      outcrop(g,x,bed(x,z)-.076,z,w,w*(.69+r()),w*.79,r()*PI,blend(0x383e48,0x85836a,r()),r);
    }
  }
}

// A fan follows the actual cap. Extend its edge into a short approach
// so the climber can reach the bevel without a vertical height jump.
const crags=new Map();
function stoneCell(x,z){return floor(x/8)+64*floor(z/8)}
function stoneCap(p,ring,w){
  const [x,y,z]=p;
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length];
    const u=a[0]-x,v=a[2]-z,r=b[0]-x,t=b[2]-z,d=u*t-v*r;
    if(d<.001)continue;
    const face={x,y,z,u,v,r,t,d,c:p[3],l:p[4],radius:w*.77+.235,h:a[1]-y,k:b[1]-y};
    const reach=w*1.68;
    for(let j=floor((z-reach)/8);j<=floor((z+reach)/8);j++)
      for(let l=floor((x-reach)/8);l<=floor((x+reach)/8);l++){
        const key=l+64*j;
        if(!crags.has(key))crags.set(key,[]);
        crags.get(key).push(face);
      }
  }
}
function snowFacet(index,p,q,b){
  const [x,y,z]=p,u=q[0]-x,v=q[2]-z,r=b[0]-x,t=b[2]-z,d=u*t-v*r;
  if(abs(d)<.00001)return;
  const f={x,y,z,u,v,r,t,d,h:q[1]-y,k:b[1]-y};
  for(let j=floor(min(z,q[2],b[2])/8);j<=floor(max(z,q[2],b[2])/8);j++)
    for(let i=floor(min(x,q[0],b[0])/8);i<=floor(max(x,q[0],b[0])/8);i++){
      const key=i+64*j;
      if(!index.has(key))index.set(key,[]);
      index.get(key).push(f);
    }
}
function rockFloor(x,z,ground,index=crags){
  const faces=index.get(stoneCell(x,z));
  if(!faces)return ground;
  let height=ground;
  for(const f of faces){
    const a=((x-f.x)*f.t-(z-f.z)*f.r)/f.d,b=((z-f.z)*f.u-(x-f.x)*f.v)/f.d;
    const m=a+b;
    if(a<-.00001||b<-.00001||m>=1.76)continue;
    if(index!==crags){
      if(m<=1.00001)height=max(height,f.y+a*f.h+b*f.k);
      continue;
    }
    const cap=f.y+(a*f.h+b*f.k)/max(1,m);
    height=max(height,min(ground+5.5*(f.radius-hypot(x-f.c,z-f.l)),mix(cap,ground,max(0,(m-1)/.76))));
  }
  return height;
}
