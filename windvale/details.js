// Ground contact and vegetation coverage share a precomputed mask.
// G keeps grass out of doorways. B paints the worn ground under foot traffic.
function makeField(roots){
  const n=768,data=new Uint8Array(n*n*4);
  function stamp(x,z,a,b,weight,cut=0,dirt=0,box=false){
    const cx=n*.5+x*2,cz=n*.5+z*2;
    for(let j=max(0,floor(cz-b*2));j<=min(n-1,cz+b*2);j++)
      for(let i=max(0,floor(cx-a*2));i<=min(n-1,cx+a*2);i++){
        const u=abs((i+.5-cx)/(2*a)),v=abs((j+.5-cz)/(2*b));
        const q=box?max(u,v):hypot(u,v),k=4*(j*n+i);
        data[k]=max(data[k],weight*255*(1-sstepGL(.18,1,q)));
        data[k+1]=max(data[k+1],cut*255*(1-sstepGL(.71,.99,q)));
        data[k+2]=max(data[k+2],dirt*255*(1-sstepGL(.4,.98,q)));
      }
  }
  // A holds canopy cover. Keep it independent of collision and trails.
  for(const [x,z,h,pine] of roots){
    const w=(pine?.41:.57)*h,limit=Math.ceil(2*w);
    for(let j=-limit;j<=limit;j++)for(let i=-limit;i<=limit;i++){
      const u=floor(n/2+x*2)+i,v=floor(n/2+z*2)+j;
      const q=4*(v*n+u)+3;
      data[q]=max(data[q],255*(1-sstepGL(.14,1,hypot(i,j)/(2*w))));
    }
  }
  for(const {x,z,r,bottom,rail} of barriers){
    if(bottom||rail||r>2.7)continue;
    const w=r*2+.69;
    stamp(x,z,w,w,.57,.49);
  }
  for(const [x,z,,k] of cottages){
    stamp(x,z,5.5*k,4.6*k,.78,1,0,true);
    stamp(x,z+3.2*k,1.77*k,2.92*k,.21,1,.97);
    stamp(x,z,8.5,6.5,.19,.63,.22);
  }
  for(let z=-80;z<=-53;z+=.5)for(let f=0;f<2;f++)stamp(streamPoint(f,z,0),z,f?1.56:3.1,1.1,.24,1);
  for(const a of hollows)stamp(a.x+a.dir*2,a.z,6,3.72,.16,1,.61);
  stamp(burrow.x,burrow.z,1.46,1.37,.29,1,.43);
  stamp(cups.x,cups.z,1.64,1.64,.13,.86,.24);
  for(const a of finds){
    stamp(a.x+.78,a.z+4,.95,.95,.28,1,.42);
    stamp(a.x+a.box[0],a.z+a.box[1],1.15,.95,.16,1,.3);
  }
  for(const [u,w] of trails)stamp(finds[1].x+u,finds[1].z+w,1.71,1.71,.27,.88,.43);
  for(const {x,z} of goals)stamp(x,z,4.42,3.86,.17,1,.68);
  for(const [x,z] of [[-28,23],[-47,13],[66,-25]])stamp(x,z,4.5,4.5,.76,1,.55);
  stamp(-41.5,-68.7,2.01,2.95,.34,1,.8);
  trailMarks(stamp);laneMap(stamp);
  uniforms.fieldMap.value=texture(data,n);
}

// Reproject low resolution reflections from their capture camera, keeping
// ripples live on every frame. Use the previous image while the view is stable.
function lakeMirror(renderer,meshes){
  const cam=new THREE.PerspectiveCamera(),stage=new THREE.Scene(),mat=material('reflect');
  const target=new THREE.WebGLRenderTarget(416,320,{depthBuffer:true});
  const dir=new V(),lastDir=new V(),lastPos=new V(),aim=new V();
  const g=batch(),ground=meshes[0].geometry.attributes.paint;
  // The reflected shore is two metres per sample, independent of the walk mesh.
  for(let j=0;j<grid;j+=2)for(let i=0;i<grid;i+=2){
    const k=4*(j*grid+i),idx=g.point(i-192,heights[k/4],j-192,ground.array.subarray(k,k+3),1);
    if(i&&j)g.quad(idx-194,idx-1,idx,idx-193);
  }
  object(stage,g.geometry(),mat);
  for(const m of meshes.slice(1))object(stage,m.geometry,mat);
  uniforms.mirrorMap.value=target.texture;
  let tick=0,lastTime=-10,lastLight=-1;
  return (source,t,quality)=>{
    source.getWorldDirection(dir);
    const change=dir.dot(lastDir),distance=source.position.distanceToSquared(lastPos);
    tick++;
    if(change>.989&&cam.aspect===source.aspect&&abs(cam.fov-source.fov-13)<1&&distance<6&&abs(uniforms.evening.value-lastLight)<.15){
      if(tick<(quality<.79?9:5)||distance<.24&&t-lastTime<2)return;
    }
    tick=0;lastTime=t;lastLight=uniforms.evening.value;
    cam.position.copy(source.position);cam.position.y*=-1;
    cam.aspect=source.aspect;cam.fov=source.fov+13;cam.far=720;cam.updateProjectionMatrix();
    lastPos.copy(source.position);lastDir.copy(dir);dir.y*=-1;
    cam.lookAt(aim.copy(cam.position).add(dir));cam.updateMatrixWorld();
    uniforms.mirrorVP.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    renderer.setClearColor(0x94d9f2,1);renderer.setRenderTarget(target);
    renderer.render(stage,cam);renderer.setRenderTarget(null);
  };
}

// Each cottage has its own half-timber frame, planted sills and gable vents.
function carpentry(b,x,y,z,k,roof,index){
  const r=sequence(93731+index),wood=0x77452a,oak=0xa16639,iron=0x344249;
  const trim=[0x306361,0x8a3a27,0x326174,0x475944][index%4];
  const pt=(u,v,w)=>[x+k*u,y+k*v,z+k*w];
  const block=(u,v,w,a,h,d,c=wood,m=8)=>b.box(...pt(u,v,w),a*k,h*k,d*k,c,0,m);
  const pole=(a,d,w,c=wood)=>b.rod(pt(...a),pt(...d),w*k,c,w*k,5,8);
  const shop=shopSites.includes(cottages[index]);
  if(shop)storefront(block,index);
  else{
  block(0,.85,0,5.93,5,4.68,0x908979,9);
  block(0,2.656,0,5.94,3.466,4.74,index>=6?0xfcc685:ivory,7);
  block(0,1.1,0,6.08,.18,4.85);
  }
  roofCraft(b,pt,k,index,roof,trim,block,pole);
  block(0,3.84,0,6.11,.2,4.9);
  block(0,4.301,0,6.04,.175,4.83);
  for(const s of [-1,1]){
    const eave=3.11*s;
    b.face(pt(-3.53,3.81,eave),pt(3.53,3.81,eave),pt(3.53,6.21,0),pt(-3.53,6.21,0),roof,6);
    block(0,3.78,eave,7.22,.18,.19);
    b.face(pt(s*2.97,4.387,-2.374),pt(s*2.97,4.387,2.374),pt(s*2.97,6.212,0),null,index>=6?0xfcc685:ivory,7);
    block(s*2.995,4.83,0,.12,2.58,.16);
    block(s*3.013,4.46,0,.14,.14,4.4);
    for(const t of [-1,1]){
      pole([s*3.48,6.23,0],[s*3.48,3.7,t*3.25],.119);
      pole([s*3.017,4.48,t*.76],[s*3.017,5.44,t*.76],.067);
      block(s*2.9,2.24,2.35*t,.23,3.48,.2);
      pole([s*2.88,2.94,2.442*t],[s*2.2,3.79,2.442*t],.075);
      block(s*2.97,2.46,t*1.05,.114,2.74,.103);
      block(s*3,2.53,t*1.05,.13,1.32,.89);
      block(s*3.017,2.55,t*1.05,.15,1.12,.72,0xffb451,10);
      block(s*3.05,2.55,t*1.05,.11,.053,.8);
      block(s*3.05,2.55,t*1.05,.11,1.22,.066);
    }
    for(let j=-3;j<=3;j++)pole([j,3.44,2.36*s],[j,3.85,s*3.03],.079);
    for(const t of [-1,1]){
      const u=t*1.78;
      block(u,2.52,s*2.417,1.04,1.34,.155);
      block(u,2.54,s*2.462,.86,1.13,.127,0xffc664,10);
      block(u,2.55,s*2.53,.067,1.21,.06);
      block(u,2.62,s*2.53,.95,.061,.06);
      for(const d of [-1,1]){
        block(u+.702*d,2.54,s*2.426,.316,1.3,.113,trim);
        for(const h of [2.1,2.96])block(u+.702*d,h,s*2.49,.322,.076,.052,oak);
      }
      block(u,1.84,s*2.53,1.31,.139,.44,oak);
      if(s<0)continue;
      block(u,1.99,2.648,1.18,.27,.23,wood);
      for(let j=0;j<7;j++){
        const xx=u-.48+j*.16;
        const top=2.22+.13*r();
        for(let l=0;l<4;l++){
          const dx=.126*cos(1.61*l+j),dz=.146*sin(1.61*l+j);
          b.face(pt(xx,2.07,2.642),pt(xx+dx*.7-.044,top,2.64+dz*.66),
            pt(xx+dx,top-.042,2.64+dz),pt(xx+dx*.7+.046,top,2.64+dz*.66),l%2?0x679433:0x3e794a);
        }
        const flower=[0xfa5a45,0xffca27,ivory][j%3];
        for(let l=0;l<5;l++){
          const dx=.115*cos(l*1.257),dy=.097*sin(l*1.257);
          b.face(pt(xx,top,2.795),pt(xx+.62*dx-.41*dy,top+.62*dy,2.81),
            pt(xx+dx,top+dy,2.792),pt(xx+.62*dx+.41*dy,top+.62*dy,2.79),flower,3);
        }
      }
    }
  }
  if(!shop){
  block(0,1.44,2.446,1.42,2.82,.19);
  for(let j=-2;j<=2;j++)block(j*.224,1.44,2.536,.215,2.49,.07,tint(trim,.95+.17*r()));
  for(const h of [.49,2.35])block(0,h,2.594,1.2,.11,.08,oak);
  block(0,1.99,2.598,.52,.49,.08,iron);
  block(0,1.99,2.621,.42,.39,.07,0xffcf77,10);
  block(0,1.99,2.662,.043,.46,.034,wood);
  block(0,1.99,2.662,.45,.044,.034,wood);
  b.orb(...pt(.394,1.19,2.64),.077,.087,.07,gold,3);
  }
  for(let j=0;j<2;j++)block(0,.073-j*.089,2.79+j*.436,1.94+.27*j,.186,.524,stone,9);
  b.face(pt(-1,3.39,2.38),pt(1,3.39,2.38),pt(1,2.93,3.18),pt(-1,2.93,3.18),roof,6);
  block(0,2.91,3.18,2.14,.102,.113);
  for(const u of [-.86,.86])pole([u,2.37,2.43],[u,2.92,3.12],.062,oak);
  block(0,6.22,0,7.3,.24,.35,0x623529);
  block(1.86,5.61,-.83,.771,2.35,.82,0x97614f,9);
  block(1.86,6.83,-.83,.94,.23,.98,0x743829);
  const lamp=pt(-.94,2.13,2.81);
  b.rod(pt(-.94,3.04,2.81),lamp,.016,iron);
  b.lathe(...lamp,[[-.18,.042],[-.12,.117],[.126,.117],[.19,.057]],6,0xffc056,18);
  b.lathe(...lamp,[[.12,.177],[.264,.043]],6,iron);
  // Firewood below the leeward window.
  for(let j=0;j<9;j++){
    const v=j<5?.16:.4,w=(j%5)*.26-.56+(j<5?0:.126);
    b.rod(pt(2.98,v,w),pt(3.805,v,w),.137,wood,.135,7,8);
    for(let a=0;a<6;a++){
      const p=t=>pt(3.81,v+.119*sin(t),w+.119*cos(t));
      b.face(pt(3.81,v,w),p(a*PI/3),p((a+1)*PI/3),null,oak);
    }
  }
}

function gardens(b){
  const r=sequence(87315);
  for(const [x,z,dx,dz,n] of [[-11,6,0,1.42,5],[-33,17,-1.61,0,6],[-15,25,-1.43,0,7],
    [-41,3,-1.6,0,6],[59,-8,.15,1.41,6],[34,-19,1.37,-.47,6],[-51,7,-1.42,.2,6]]){
    let last;
    for(let i=0;i<n;i++){
      const u=x+i*dx,w=z+i*dz,h=bed(u,w);
      if(h<.48){last=null;continue}
      b.box(u,h+.37,w,.167,1+.25*r(),.167,0x855330,.23*r(),8);
      if(last){
        const ax=last.x,az=last.z;
        for(let j=0;j<4;j++){
          const px=mix(ax,u,j*.25),pz=mix(az,w,j*.25);
          barriers.push({x:px,z:pz,r:.149,top:bed(px,pz)+.61,rail:true});
        }
      }
      if(last)for(const y of [.36,.722])b.rod([last.x,last.h+y,last.z],[u,h+y,w],.07,0x956239,.069,5,8);
      last={x:u,h,z:w};
    }
  }
  for(const [x,z] of [[-13.75,10],[-28.5,20],[-34.9,6],[56,-6],[-45,12]]){
    const y=bed(x,z);
    b.lathe(x,y,z,[[0,.346],[.44,.434],[.94,.35],[.95,0]],12,0x94502b,8);
    for(const [h,w] of [[.09,.375],[.43,.45],[.783,.396]])b.lathe(x,y,z,[[h,w],[h+.062,w]],12,0x4b4744);
  }
}

// Draw the little oak sprigs and pine boughs once. Each canopy has a solid
// interior for shadows and a ring of fine leaf clusters along its silhouette.
function leafAtlas(){
  const c=document.createElement('canvas'),n=256;
  c.width=c.height=n;
  const a=c.getContext('2d'),r=sequence(433);
  function leaf(x,y,len,w,angle){
    a.save();a.translate(x,y);a.rotate(angle);
    const light=floor(132+122*r());
    a.fillStyle='rgb('+light+',190,72)';
    a.beginPath();a.moveTo(0,0);a.quadraticCurveTo(.32*len,w,len,0);a.quadraticCurveTo(.52*len,-w,0,0);a.fill();
    a.fillStyle='rgb('+floor(light*.65)+',153,57)';
    a.beginPath();a.moveTo(0,0);a.quadraticCurveTo(.32*len,w,len,0);a.fill();
    a.restore();
  }
  for(let i=0;i<36;i++){
    const t=i*2.399,d=75*Math.sqrt(r()),x=63+cos(t)*d*.58,y=126+sin(t)*d;
    const angle=t+r()*.53;
    leaf(x,y,10+22*r(),8+9*r(),angle);
    leaf(x,y,9+16*r(),6+6*r(),angle+1.22);
    leaf(x,y,12+16*r(),5+7*r(),angle-1.22);
  }
  // A central twig and alternating side shoots. Canvas +Y maps to the
  // upper edge of a sprig. Keep tips inside their half of the atlas.
  function shoot(x,y,u,v,width){
    a.strokeStyle='#877439';a.lineWidth=width;
    a.beginPath();a.moveTo(x,y);a.lineTo(u,v);a.stroke();
    const dir=Math.atan2(v-y,u-x);
    for(let j=0;j<9;j++){
      const t=j/9,px=mix(x,u,t),py=mix(y,v,t);
      for(const sign of [-1,1]){
        const angle=dir+sign*(.54+.62*r())*(1.-t*.47);
        leaf(px,py,8+12*r(),4+5*r(),angle);
      }
    }
  }
  shoot(193,219,185,29,3);
  for(let j=0;j<6;j++){
    for(const sign of [-1,1]){
      const y=209-j*25-17*r(),x=184+(y-29)*.052;
      shoot(x,y,x+sign*(25+r()*11-j*2),y-24-r()*30,2);
    }
  }
  const bytes=new Uint8Array(a.getImageData(0,0,n,n).data.buffer);
  const tex=texture(bytes,n,true);tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;
  return tex;
}
function leafLayer(){
  const r=sequence(13453),v=[],dyes=[],sizes=[],indices=[];
  function cluster(x,y,z,w,h,c,conifer,tilt){
    const k=v.length/3;
    for(const [u,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      v.push(x,y,z);sizes.push(w*u,h*t,tilt,Number(conifer));dyes.push(...c);
    }
    indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  // Uneven layered crowns. The lobes, transparent leaf sprays and branch
  // tips grow from the same points, so the outline survives close inspection.
  function oak(b,x,y,z,h,height,c){
    const phase=r()*TAU,slope=r()*.54-.27,span=.202+r()*.097;
    const tip=b.point(x,y+height*.79,z,tint(c,1.17),2);
    const base=b.point(x,y-height*.73,z,tint(c,.55),2);
    for(let i=0;i<9;i++){
      const a=phase+TAU*i/9,dx=cos(a),dz=sin(a);
      const width=h*span*(.62+.54*r()),u=dx*width,v=dz*width;
      const dy=slope*u+height*(r()*.46-.25);
      const k=.89+.24*r()-.097*dx;
      const edge=b.point(x+u*.79,y+dy-.44*height,z+v*.78,tint(c,.61*k),2);
      b.point(x+u,y+dy,z+v,tint(c,.89*k),2);
      b.point(x+u*.61,y+.48*height+.84*dy,z+v*.61,tint(c,1.09*k),2);
      const next=i===8?edge-24:edge+3;
      b.tri(base,edge,next);b.quad(edge,edge+1,next+1,next);
      b.quad(edge+1,edge+2,next+2,next+1);b.tri(edge+2,tip,next+2);
      const w=h*(.104+.052*r());
      cluster(x+u,y+dy+height*.03,z+v,w,w*(.64+.21*r()),tint(c,k*(.82+.23*r())),false,a);
      if(i%2===1&&abs(z)<78&&abs(x)<78){
        cluster(x+.74*u,y+dy-height*.422,z+.74*v,w*1.02,w*.88,tint(c,k*.72),false,a+.3);
      }
      if(i%3===0)cluster(x+u*.61,y+height*.51+dy,z+v*.61,w,w*.64,tint(c,1.11*k),false,a+.7);
    }
  }
  function pine(b,x,y,z,w,h,c){
    // Loops of hanging tips and raised notches break the conical outline.
    const phase=r()*TAU,top=b.point(x,y+h,z,tint(c,1.21),2);
    const base=b.point(x,y+w*.02,z,tint(c,.38),2);
    for(let i=0;i<14;i++){
      const a=phase+i*TAU/14,u=cos(a),v=sin(a);
      const d=w*(i%2?.56+.17*r():.74+.24*r());
      const lift=w*(i%2?.19+r()*.22:r()*.23+.02);
      const k=b.point(x+u*d,y+lift,z+v*d,tint(c,(i%2?.64:.89)+.22*r()),2);
      const next=i===13?k-13:k+1;
      b.tri(k,top,next);b.tri(k,next,base);
      if(i%2===0){
        cluster(x+u*d*.965,y+lift+w*.105,z+v*d*.965,(.33+r()*.15)*w,(.42+.24*r())*w,tint(c,.76+.36*r()),true,u*.96+r()*.5-.25);
        cluster(x+u*d*.6,y+h*(.42+r()*.21),z+v*d*.6,.34*w,.48*w,tint(c,.88+.33*r()),true,u*.9);
      }
    }
  }
  function finish(scene){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
    g.setAttribute('frond',new THREE.Float32BufferAttribute(sizes,4));
    g.setAttribute('dye',new THREE.Float32BufferAttribute(dyes,3));
    g.setIndex(indices);
    uniforms.foliage={value:leafAtlas()};
    const m=object(scene,g,material('leaves'));m.renderOrder=2;partition(scene,m,72);
  }
  return {oak,pine,finish};
}

// Irregular stones follow the road grade. The stair edges break into grass.
function pilgrimTrail(b){
  const r=sequence(842);
  for(let j=0;j<134;j++){
    const z=16+j*.45,x=2.1*sin((z-54)*.175)+(r()-.5)*1.47;
    if(r()<.42||abs(bed(x,z+.5)-bed(x,z))>.39)continue;
    const w=.12+.49*r(),d=w*(.48+.31*r());
    const mid=[x,bed(x,z)+.068,z],paint=blend(0x8a8368,0xd6b989,r());
    const points=[];
    for(let i=0;i<7;i++){
      const a=i*.897+z,u=x+w*cos(a)*(.82+.27*r()),v=z+d*sin(a);
      points.push([u,bed(u,v)+.028,v]);
    }
    for(let i=0;i<7;i++)b.face(mid,points[i],points[(i+1)%7],null,paint);
  }
  for(const s of [-1,1]){
    const x=s*(s<0?4.8:4.5),z=s<0?49:46,y=bed(x,z),h=s<0?4:2.34;
    for(const [lo,hi,w,c] of [[-.63,.22,1.05,0x6d6954],[.22,.36,.92,0xa39270],[.36,.56,.84,stone],[h-1.61,h-1.45,.94,gold]]){
      b.lathe(x,y,z,[[lo,w],[hi,w],[hi+.044,0]],8,c,0,.36);
    }
    b.ring(x+.139,y+h-.797,z+.713,.402,.026,gold,3,21);
    for(let j=0;j<9;j++){
      const px=x-.52+j*.151,m=2+floor(r()**2*13);
      for(let i=0;i<m;i++){
        const xx=px+.079*sin(i*.9+j),yy=y+h+.22-i*.131;
        b.orb(xx,yy,z+.735,.115,.117,.064,blend(0x2e632b,0xa3b838,r()),2,4);
      }
    }
    for(let i=0;i<16;i++){
      const a=r()*TAU,px=x+1.33*cos(a),pz=z+1.27*sin(a),w=.136+r()*.41;
      b.orb(px,bed(px,pz),pz,w,w*.78,w,tint(0x8a8768,.63+.45*r()),0,5);
    }
  }
  // Fan-shaped ferns and thin golden seed heads.
  for(let j=0;j<370;j++){
    const x=(r()-.5)*27,z=28+r()*38,y=bed(x,z);
    if(road(x,z)<1.15||y<.42)continue;
    const w=.18+r()*.37;
    for(let i=0;i<8;i++){
      const a=2.4*i+x,c=cos(a),s=sin(a),h=w*(.44+r());
      const point=(d,u,k)=>[x+w*d*c-u*s,y+h*k,z+w*d*s+u*c];
      const ink=blend(0x217346,0xa6bf42,r());
      const base=b.point(...point(0,0,-.12),tint(ink,.45),10.6);
      const mid=b.point(...point(.56,0,.79),tint(ink,1.05),10.85);
      const tip=b.point(...point(1,0,.49),tint(ink,1.3),11);
      for(const d of [-1,1]){
        const side=b.point(...point(.53,d*.037,.67),tint(ink,d===1?.71:.87),10.85);
        b.tri(base,side,mid);b.tri(mid,side,tip);
      }
    }
    if(j%3)continue;
    const stalk=b.point(x,y,z,0xb89541,10.6);
    b.point(x+.016,y,z,0xb89541,10.6);
    b.point(x+.21,y+.81,z,0xddb964,11);
    b.point(x+.198,y+.82,z,0xddb964,11);
    b.quad(stalk,stalk+1,stalk+2,stalk+3);
    b.face([x+.2,y+.69,z],[x+.256,y+.84,z],[x+.259,y+.986,z],[x+.19,y+.797,z],0xffdf85,11);
  }
}

// Local depth for moving silhouettes. Position the light in texel increments
// to keep the stationary edges from crawling as the traveller walks.
function movingShadow(renderer,body,kite,world){
  const stage=new THREE.Scene(),mat=material('silhouette');
  const models=[body,kite,...world.mills,...world.deer.map(a=>a.mesh),...world.people.map(a=>a.mesh),...world.inns.map(a=>a.rig.mesh),...world.warrens.map(a=>a.mesh),world.fair.trader.mesh,world.fair.rabbits.mesh];
  const proxies=models.map(m=>{
    const proxy=object(stage,m.geometry,mat);
    proxy.frustumCulled=false;
    return proxy;
  });
  const res=320,width=18,texel=width/res;
  const rt=new THREE.WebGLRenderTarget(res,res,{depthBuffer:true});
  const sun=new THREE.OrthographicCamera(-9,9,9,-9,.1,160);
  const vp=new THREE.Matrix4(),target=new V(),right=new V(),up=new V();
  uniforms.bodyShadow={value:rt.texture};uniforms.bodyVP={value:vp};
  return s=>{
    const dir=uniforms.sun.value;
    target.set(s.x,s.y+1,s.z);
    right.crossVectors(sun.up,dir).normalize();up.crossVectors(dir,right);
    for(const axis of [right,up]){
      const d=target.dot(axis);
      target.addScaledVector(axis,Math.round(d/texel)*texel-d);
    }
    sun.position.copy(target).addScaledVector(dir,54);sun.lookAt(target);sun.updateMatrixWorld();
    vp.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse);
    for(let i=0;i<models.length;i++){
      const from=models[i],to=proxies[i];
      to.visible=(i===0||from.visible)&&(i<2||from.position.distanceToSquared(target)<(i<5?78*78:14*14));
      if(!to.visible)continue;
      to.position.copy(from.position);to.quaternion.copy(from.quaternion);to.scale.copy(from.scale);
    }
    renderer.setRenderTarget(rt);renderer.setClearColor(0xffffff,1);
    renderer.render(stage,sun);renderer.setRenderTarget(null);
  };
}

// One mesh animates all the meadow insects. Wing roots stay fixed to the body.
// They scatter around the player and settle again as the player moves on.
function woodWhites(scene,moving,perches){
  const g=batch(),r=sequence(41891);
  const groups=[[-2.3,51],[3.5,49],[-8,44],[-17,15],[4,13],[-28,12],[-47,-23],
    [-63,-25],[61,-24],[50,-20],[0,-81],[-42,27],[24,21],[-36,-64],[-42,-69],[-29,-65]];
  for(const [cx,cz] of groups)for(let j=0;j<7;j++){
    let x=cx+(r()-.5)*4,z=cz+(r()-.5)*3,y=bed(x,z)+.67+.4*r();
    if(cx===-36&&cz===-64)[x,y,z]=perches[(j*11)%perches.length];
    if(y<1.2)continue;
    const ink=[0xffbd32,0xfff3be,0x89ebff,0xff8843][j%4];
    // Identical centres and phase on both wings. The local positions are
    // stored with the vertex so no per-insect JS work is required.
    for(const side of [-1,1]){
      const point=(u,v,c)=>g.point(x,y,z,c,side*(1+u*.25+v*.0125));
      const root=point(0,0,ink);
      g.quad(root,point(1,-2,ink),point(2,-1,ink),point(1,0,ink));
      g.quad(root,point(1,0,ink),point(1,1,ink),point(0,1.4,ink));
    }
  }
  const m=object(scene,g.geometry(),material('wings'));
  m.frustumCulled=false;
  // A separate seed stream keeps daytime species and plantings stable.
  const sparks=batch(),f=sequence(9947);
  for(const [cx,cz] of groups)for(let i=0;i<13;i++){
    const x=cx+(f()-.5)*6,z=cz+(f()-.5)*4,y=bed(x,z)+.49+f()*.92;
    if(y<1.2)continue;
    const seed=[f(),f(),f()],pt=w=>sparks.point(x,y,z,seed,w);
    sparks.quad(pt(-1),pt(-3),pt(1),pt(3));
  }
  const lights=object(scene,sparks.geometry(),material('fireflies',{transparent:true,depthWrite:false,forceSinglePass:true}));
  lights.frustumCulled=false;lights.renderOrder=7;lights.visible=false;
  moving.push(()=>{
    const low=uniforms.heroPos.value.y<41;
    const rain=uniforms.weather.value.x,late=uniforms.evening.value;
    m.visible=low&&max(rain,late)<.82;
    lights.visible=low&&late>.31&&rain<.8;
  });
}

function chimeWake(scene){
  const glow=batch();
  for(let j=0;j<84;j++){
    const p=(u,r)=>[cos(u*TAU/84)*r,0,sin(u*TAU/84)*r];
    glow.face(p(j,1),p(j+1,1),p(j+1,.953),p(j,.953),ivory,4);
  }
  const mat=material('afterglow',{transparent:true,depthWrite:false,forceSinglePass:true,
    uniforms:{tone:{value:new V()},fade:{value:0}}});
  const halo=object(scene,glow.geometry(),mat);halo.visible=false;
  let start=-10,level=0;
  return {
    halo,strike(g,t){
      level=g.y??bed(g.x,g.z);halo.position.set(g.x,level+.083,g.z);
      mat.uniforms.tone.value.set(...color(g.ink));
      start=t;
    },
    update(t){
      const age=(t-start)/1.63;
      halo.visible=age>=0&&age<1;
      if(!halo.visible)return;
      halo.scale.setScalar(.33+age*6.2);halo.position.y=level+.09+age*.83;
      mat.uniforms.fade.value=.86*(1-age);
    }
  };
}

// Split only the visible world pass. Keep the original compact meshes for
// reflection and shadow capture. Copy each shared vertex once per spatial cell.
function partition(scene,mesh,size){
  const src=mesh.geometry,{position}=src.attributes;
  const idx=src.index.array,tiles=new Map();
  for(let j=0;j<idx.length;j+=3){
    const i=idx[j]*3;
    const key=floor(position.array[i]/size)+64*floor(position.array[i+2]/size);
    let tile=tiles.get(key);
    if(!tile){tile=[];tiles.set(key,tile)}
    tile.push(idx[j],idx[j+1],idx[j+2]);
  }
  const remap=new Int32Array(position.count).fill(-1);
  for(const face of tiles.values()){
    const verts=[];
    for(let j=0;j<face.length;j++){
      const id=face[j];
      if(remap[id]===-1){remap[id]=verts.length;verts.push(id)}
      face[j]=remap[id];
    }
    const part=new THREE.BufferGeometry();
    for(const [name,a] of Object.entries(src.attributes)){
      const n=a.itemSize,out=new Float32Array(n*verts.length);
      for(let j=0;j<verts.length;j++){
        const offset=verts[j]*n;
        for(let k=0;k<n;k++)out[j*n+k]=a.array[offset+k];
      }
      part.setAttribute(name,new THREE.BufferAttribute(out,n));
    }
    for(const i of verts)remap[i]=-1;
    part.setIndex(face);
    part.computeBoundingSphere();part.boundingSphere.radius+=1.85;
    const m=object(scene,part,mesh.material);m.renderOrder=mesh.renderOrder;
  }
  scene.remove(mesh);
}

// Repaint a small, world-aligned patch from recent ground contacts. Cells
// encode horizontal lean (RG) and pressure (B), never screen coordinates.
function footfalls(){
  const n=128,scale=n/20,data=new Uint8Array(n*n*4),map=texture(data,n);
  const origin=new THREE.Vector2(),tracks=[],previous=new Map();
  uniforms.pressureMap={value:map};uniforms.patchOrigin={value:origin};
  let last=-1;
  function step(actor,t,weight){
    const {x,z}=actor,prior=previous.get(actor);
    if(prior&&t-prior.t<.3&&hypot(prior.x-x,prior.z-z)<.105){
      prior.weight=mix(prior.weight,weight,.12);prior.t=t;
      return;
    }
    const mark={x,z,t,weight,dx:sin(actor.face||0),dz:-cos(actor.face||0)};
    if(prior&&t-prior.t<.3){
      const d=hypot(x-prior.x,z-prior.z);
      if(d<1.3){mark.dx=(x-prior.x)/d;mark.dz=(z-prior.z)/d}
    }
    previous.set(actor,mark);tracks.push(mark);
  }
  function stamp(mark,t){
    const {x,z,dx,dz,weight}=mark;
    const a=(x-origin.x)*scale+63.5,b=(z-origin.y)*scale+63.5;
    const radius=scale*(.39+.34*weight),strength=weight*(1-sstepGL(.09,2.26,t-mark.t));
    if(a<-radius||b<-radius||a>n+radius||b>n+radius)return;
    for(let j=max(0,floor(b-radius));j<=min(n-1,b+radius);j++){
      for(let i=max(0,floor(a-radius));i<=min(n-1,a+radius);i++){
        const u=(i-a)/radius,v=(j-b)/radius,k=4*(j*n+i);
        const q=clamp(1-u*u-v*v,0,1),pressure=255*strength*q*q;
        if(pressure<=data[k+2])continue;
        const side=u*dz-v*dx;
        data[k]=clamp(128+99*(dx*.48+side*dz*1.27),0,255);
        data[k+1]=clamp(128+99*(dz*.48-side*dx*1.27),0,255);
        data[k+2]=pressure;
      }
    }
  }
  return (s,deer,people,rabbits)=>{
    const t=s.time;
    if(t-last<.039&&abs(origin.x-s.x)<1&&abs(origin.y-s.z)<1)return;
    last=t;
    origin.set(Math.round(s.x*scale)/scale,Math.round(s.z*scale)/scale);
    data.fill(0);
    if(!s.air&&!s.swimming&&s.y>.21)step(s,t,s.running||s.land>.3?1:.79);
    else previous.delete(s);
    for(const group of [deer,people,rabbits])for(const p of group){
      if(abs(p.x-s.x)<10&&abs(p.z-s.z)<10&&!(p.lift>.06))step(p,t,group===rabbits?.61:p.mode==='flee'?.81:.49);
      else previous.delete(p);
    }
    for(let i=tracks.length-1;i>=0;i--){
      const m=tracks[i];
      if(t-m.t>2.26)tracks.splice(i,1);
      else stamp(m,t);
    }
    map.needsUpdate=true;
  };
}
