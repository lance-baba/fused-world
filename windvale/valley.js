// Metres, +Y up. Both physics and the shoreline sample this triangle lattice.
const V=THREE.Vector3, PI=Math.PI,TAU=2*PI, {sin,cos,abs,min,max,hypot,floor,exp}=Math;
const clamp=(x,a,b)=>min(b,max(a,x));
const mix=(a,b,t)=>a+(b-a)*t;
const sstepGL=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function sequence(seed){
  const next=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
  // Reserve draws without building any geometry. A replay uses a private
  // stream, so visiting a different area first never changes plant sites.
  next.reserve=count=>{const start=seed;for(let i=0;i<count;i++)next();return start};
  return next;
}
const rand=sequence(77123);
const color=c=>Array.isArray(c)?c:[(c>>16)/255,(c>>8&255)/255,(c&255)/255];
const tint=(c,v)=>{const a=color(c);return [a[0]*v,a[1]*v,a[2]*v]};
const blend=(a,b,t)=>{a=color(a);b=color(b);return [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]};
const uniforms={waveBox:{value:new V()},waveMap:{value:null},porcelain:{value:0},fieldMap:{value:null},mirrorMap:{value:null},mirrorVP:{value:new THREE.Matrix4()},wakeDir:{value:new V()},uTime:{value:0},evening:{value:0},heroPos:{value:new V()},
  landMap:{value:null},grain:{value:null},shadowTex:{value:null},sunMatrix:{value:new THREE.Matrix4()}};
function material(id,extra={}){
  const p=programs[id];
  return new THREE.ShaderMaterial({vertexShader:p.v,fragmentShader:p.f,uniforms,side:THREE.DoubleSide,...extra});
}
const solid=material('solid'),crown=material('crown'),figure=material('figure');
function object(scene,geo,mat=solid){
  if(mat===solid&&geo.attributes.paint){
    const a=geo.attributes.paint.array;
    for(let i=3;i<a.length;i+=4)if(a[i]>1.5&&a[i]<2.5){mat=crown;break}
  }
  const m=new THREE.Mesh(geo,mat);scene.add(m);return m;
}
function texture(bytes,size,repeat=false){
  const a=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat);
  a.magFilter=a.minFilter=THREE.LinearFilter;
  if(repeat){
    a.generateMipmaps=true;a.wrapS=a.wrapT=THREE.RepeatWrapping;
    a.minFilter=THREE.LinearMipmapLinearFilter;
  }
  a.needsUpdate=true;return a;
}
function clouds(){
  const r=sequence(765432),size=256,bytes=new Uint8Array(size*size*4);
  for(let channel=0;channel<2;channel++){
    const data=new Float32Array(size*size);
    for(let m=channel?16:6;m<=192;m*=2){
      const noise=Float32Array.from({length:m*m},r),amp=(channel?16:6)/m;
      for(let y=0;y<size;y++)for(let x=0;x<size;x++){
        const a=x*m/size,b=y*m/size,i=floor(a),j=floor(b),k=(i+1)%m,l=(j+1)%m;
        const u=sstepGL(0,1,a-i),v=sstepGL(0,1,b-j);
        data[y*size+x]+=(mix(mix(noise[j*m+i],noise[j*m+k],u),mix(noise[l*m+i],noise[l*m+k],u),v)-.5)*amp;
      }
    }
    data.forEach((v,i)=>bytes[4*i+channel]=clamp(128+v*181,0,255));
  }
  joints(bytes,size);
  return texture(bytes,size,true);
}
function batch(){
  const xyz=[],rgb=[],idx=[];
  function point(x,y,z,c,kind=0){
    xyz.push(x,y,z);
    if(typeof c==='number')rgb.push((c>>16)/255,(c>>8&255)/255,(c&255)/255,kind);
    else rgb.push(c[0],c[1],c[2],kind);
    return xyz.length/3-1;
  }
  function flexFrom(start,ground,h){
    for(let i=start;i<xyz.length/3;i++){
      const k=4*i+3;
      if(rgb[k]===16||rgb[k]===8)rgb[k]=16+.4*sstepGL(.14,.71,(xyz[3*i+1]-ground)/h);
    }
  }
  function quad(a,b,c,d){idx.push(a,b,c,a,c,d)}
  function face(a,b,c,d,paint,kind=0){
    const q=point(...a,paint,kind);point(...b,paint,kind);point(...c,paint,kind);
    if(d){point(...d,paint,kind);quad(q,q+1,q+2,q+3)}else idx.push(q,q+1,q+2);
  }
  // Rings of local radius x,z with optional horizontal drift and pigment.
  function lathe(x,y,z,rows,n,paint,kind=0,phase=0){
    let last;
    for(const [dy,w,d=w,dx=0,dz=0,k=1] of rows){
      const start=xyz.length/3;
      for(let j=0;j<n;j++){
        const a=phase+TAU*j/n;
        point(x+dx+w*cos(a),y+dy,z+dz+d*sin(a),tint(paint,k),kind);
      }
      if(last!==undefined)for(let j=0;j<n;j++){
        const h=(j+1)%n;quad(last+j,start+j,start+h,last+h);
      }
      last=start;
    }
  }
  function orb(x,y,z,w,h,d,c,k=0,n=7){
    lathe(x,y,z,[[-h,0,0,0,0,.65],[-h*.56,w*.86,d*.83,0,0,.83],[.03*h,w,d],[.65*h,w*.77,d*.74,0,0,1.08],[h,0]],n,c,k);
  }
  function box(x,y,z,w,h,d,c,ang=0,k=0){
    const a=cos(ang),b=sin(ang),corner=(i,j,l)=>[x+(i*w*a+l*d*b)*.5,y+j*h*.5,z+(-i*w*b+l*d*a)*.5];
    const lo=[],hi=[];
    for(const [i,l] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
      lo.push(corner(i,-1,l));hi.push(corner(i,1,l));
    }
    face(...hi,c,k);face(...lo.reverse(),c,k);lo.reverse();
    for(let i=0;i<4;i++){const j=(i+1)%4;face(lo[i],lo[j],hi[j],hi[i],c,k)}
  }
  function rod(a,b,r,c,tip=r,n=6,kind=0){
    const dir=new V(...b).sub(new V(...a)).normalize();
    const u=new V().crossVectors(dir,abs(dir.y)>.8?new V(1,0,0):new V(0,1,0)).normalize();
    const v=new V().crossVectors(dir,u),base=xyz.length/3;
    for(let i=0;i<n;i++){
      const t=TAU*i/n,q=u.clone().multiplyScalar(cos(t)).addScaledVector(v,sin(t));
      for(const [p,w] of [[a,r],[b,tip]])point(p[0]+q.x*w,p[1]+q.y*w,p[2]+q.z*w,c,kind);
      const j=base+i*2,l=base+(i+1)%n*2;quad(j,l,l+1,j+1);
    }
  }
  function ring(x,y,z,r,t,c,k=0,n=40){
    for(let i=0;i<n;i++){
      const a=i*TAU/n,b=(i+1)*TAU/n;
      rod([x+r*cos(a),y+r*sin(a),z],[x+r*cos(b),y+r*sin(b),z],t,c,t,5,k);
    }
  }
  function geometry(normals=true){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    g.setAttribute('paint',new THREE.Float32BufferAttribute(rgb,4));
    g.setIndex(idx);if(normals)g.computeVertexNormals();return g;
  }
  return {point,quad,flexFrom,count:()=>xyz.length/3,tri:(a,b,c)=>idx.push(a,b,c),face,box,lathe,orb,rod,ring,geometry,mesh:scene=>object(scene,geometry())};
}
const sites=[
  {x:0,z:15,title:'晴岬',ink:0xffb247,css:'#ffcc65'},
  {x:-53,z:-28,title:'雾松林',ink:0x59ffed,css:'#6af9ec'},
  {x:51,z:-26,title:'赤陶岭',ink:0xff7651,css:'#ff8664'}
];
const summit={x:0,z:-85,title:'云冠',ink:0xffeeaa,css:'#fff3b8'};
const skyRocks=[[-46,53,-118,8],[-63,41,-87,4],[52,49,-105,8],[26,39,-86,4],[5,53,-109,15]];
// Rock shelves can be crossed both on top and at ground level.
function surface(x,z,y){
  if(z>=147.6&&z<155.86&&abs(x-33)<1.56)return max(bed(x,z),moonVault.entryHeight(z));
  if(x>109&&abs(z-105)<2.21&&y>-.7){
    const h=marine.dockY(x,z);
    if(h!==null)return max(h,bed(x,z));
  }
  if(z>99&&abs(x+73)<(z>109?1.66:1.06)&&z<=113&&!(bay&&built(worksites[2]))&&y>-.6)return max(bed(x,z),marine.ramp(z));
  if(z>=98&&z<112&&y>3.82&&onTerrace(x,z))return 4.64;
  if(y>38)for(const [cx,h,cz,r] of skyRocks){
    if(y>=h-.05&&hypot(cx-x,cz-z)<r*.978)return h;
  }
  if(z< -113&&x>=-54&&x<22)return rockFloor(x,z,max(bed(x,z),snowFloor(x,z)),snowCaps);
  if(underHill(x,y,z))return shelf(x,z);
  // The roof over each cut reaches the arch, not the floor at its foot.
  if((x>=-109&&x< -108&&abs(z-39)<3||x> -83&&x<=-82&&abs(z-49)<3)&&y>=soffit(x,z)){
    const lip=x< -100?-109:-82;
    return mix(soffit(lip,z),bed(lip+(lip===-109?1:-1),z),abs(x-lip));
  }
  if(bay&&z>=98&&z<113&&built(worksites[2])&&abs(x+73)<(z<101?3:z>110?1.8:1.18)&&y>pierY(z)-.84)return pierY(z);
  const ground=rockFloor(x,z,bed(x,z));
  if(x< -13&&z>5&&z<14){
    const h=shopFloor(x,z,y);
    if(h!==null)return max(h,ground);
  }
  if(abs(x-ridgeX)<3&&abs(z-66)<12)return max(ground,ridgeHeight(x,z,y));
  if(z> -46||z< -72||x< -42||x> -2)return ground;
  if(underVault(x,z)&&y>=vaultTop(z)-.18)return vaultTop(z);
  const deck=trailFloor(x,z);
  // A traveller below the hanging span stays on the wet shelf.
  if(x> -21&&z< -58&&deck-ground>2.43&&y<deck-.42)return ground;
  return max(ground,deck);
}
const spawn={x:0,z:54};
const grid=385,heights=new Float32Array(grid**2);
const cottages=[shopSites[0],[-26,4,2.13],[-32,12,2.9],[-37,24,3.8],[-21,21,2.7],shopSites[1],
  [39,-13,8.45],[52,-8,12.9],[68,-12,20.83]];
function terrain(x,z){
  const hill=(cx,cz,w,d,p=2)=>{
    const u=(x-cx)/w,v=(z-cz)/d,q=u*u+v*v;
    return exp(-(p===2?q:p===4?q*q:p===3?q*Math.sqrt(q):q*q*Math.sqrt(q)));
  };
  const n=sin(x*.097+z*.065)+.74*cos(z*.16-x*.054)+.56*sin(x*.22)*cos(z*.187);
  const rough=.42*sin(z*.46+x*.31)+.22*sin(x*.81-z*.38)+.17*cos(x*.68+z*.735);
  let h=3.9+2.3*n+rough;
  h+=19*hill(0,60,24,18,5)+5*hill(-17,69,26,32);
  h+=15*hill(-60,-34,28,28,3)+19*hill(55,-23,29,19,4);
  h+=23*hill(0,-101,43,39,4)+8*hill(96,6,30,74)+13*hill(-96,33,26,51);
  h+=16*hill(61,74,36,25)+9*hill(-42,71,30,18);
  h-=14*hill(4,-28,50,34,4)+6*hill(18,7,14,39);
  h+=4.6*hill(0,14,13,10);
  // Fracture the north escarpment, leaving the springs and crest undisturbed.
  const band=hill(0,-63,43,12,4)*sstepGL(2,9,abs(x+10));
  h+=band*(.67*sin(x*1.04+z*.31)+1.68*sin(x*.36+sin(z*.24))+
    .54*sin(h*1.74+x*.45)+.34*cos(x*2.1+z*.78));
  h-=32*sstepGL(108,158,hypot(x,z*.93)+5*n);
  h+=37*hill(145,-72,18,25,4)+41*hill(-137,-89,24,17,4);
  h=mix(h,24.05+.027*(z-54),1-sstepGL(4,13,hypot(x,z-54)));
  for(const site of goals){
    const y=site===summit?24:site===sites[0]?6.8:site===sites[1]?15:19;
    h=mix(h,y,1-sstepGL(4,12,hypot(x-site.x,z-site.z)));
  }
  // Give each house a level foundation and keep the mill path above the lake.
  if(x<0)h=mix(h,max(h,1.54),1-sstepGL(1,6,road(x,z)));
  if(z>-23&&z<36)for(const [cx,cz,base] of cottages){
    const d=max(abs(x-cx),abs(z-cz));
    if(d<8.4)h=mix(base,h,sstepGL(3.44,8.4,d));
  }
  h=mix(h,2.24,1-sstepGL(2.34,4.51,max(abs(x+23.7)*.72,abs(z-13.47))));
  if(bay&&x< -58&&x> -90&&z>68&&z<105){
    const edge=max(abs(x+74)-9,abs(z-87)-11);
    h=mix(4.55,h,sstepGL(0,6,edge));
  }
  // A shallow shelf on the west bank supports the drinking stance.
  if(z>=-69&&z<=-67&&x>=-44&&x<=-42)h=2.30-.21*(x+43);
  return clamp(h,-29,85);
}
function bed(x,z){
  x=clamp(x+192,0,383.999);z=clamp(z+192,0,383.999);
  const i=floor(x),j=floor(z),at=j*grid+i,u=x-i,v=z-j;
  const a=heights[at],b=heights[at+1],c=heights[at+grid],d=heights[at+grid+1];
  return v>u?a+(c-a)*v+(d-c)*u:a+(b-a)*u+(d-b)*v;
}
function road(x,z){
  const trail=abs(x-2.1*sin((z-54)*.175))*1.03+max(0,13-z,z-89);
  const village=abs(z-14-3*sin(x*.16))+max(0,x,-55-x);
  return min(trail,village);
}
function land(scene){
  const count=grid*grid,map=new Uint8Array(count*4),g=new THREE.BufferGeometry();
  const xyz=new Float32Array(count*3),paint=new Float32Array(count*4);
  const idx=new Uint32Array((grid-1)**2*6);
  let n=0;
  const summer=color(0x42864d),straw=color(0xa6bf45),peak=color(0x235e52),pine=color(0x739c51);
  const path=color(0xc8a46a),amber=color(0xd98a3b);
  for(let j=0;j<grid;j++)for(let i=0;i<grid;i++)heights[j*grid+i]=riverbed(i-192,j-192,terrain(i-192,j-192));
  for(let j=0;j<grid;j++)for(let i=0;i<grid;i++){
    const at=j*grid+i,x=i-192,z=j-192,h=heights[at];
    const dry=.53+.25*sin(x*.14+sin(z*.16))+.14*sin(z*.37+x*.22)+.13*cos(x*.68-z*.17);
    const slope=hypot(h-(heights[at+1]??h),h-(heights[at+grid]??h));
    const verge=sstepGL(.26,1.23,road(x,z)+.23*sin(z*2.6));
    const rust=sstepGL(28,60,x)*(1-sstepGL(9,43,z));
    const high=sstepGL(11,25,h)*(1-sstepGL(-54,-12,z));
    const shade=.96+.049*sin(x*5+z);
    xyz[3*at]=x;xyz[3*at+1]=h;xyz[3*at+2]=z;
    for(let k=0;k<3;k++){
      const lush=mix(mix(summer[k],straw[k],dry),mix(peak[k],pine[k],dry),high*.79);
      paint[4*at+k]=mix(path[k],mix(lush,amber[k],rust*.76),verge)*shade;
    }
    paint[4*at+3]=1;
    // The water is opaque. Keep the first band below the shore for accurate normals.
    if(i>0&&j>0&&!breach(x,z)&&max(h,heights[at-grid-1],heights[at-1],heights[at-grid])>-1.8)
    {
      idx[n++]=at-grid-1;idx[n++]=at-1;idx[n++]=at;
      idx[n++]=at-grid-1;idx[n++]=at;idx[n++]=at-grid;
    }
    const y=(h+32)*255/128;
    map[4*at]=floor(y);map[4*at+1]=Math.round(255*(y%1));
    map[4*at+2]=255*verge*(1-sstepGL(.58,1.51,slope))*sstepGL(.27,1,h);
    if(bay&&x>=-81&&x<=-79&&z>=84&&z<=90)map[4*at+2]=0;
    if(bay&&x>=-82&&x<=-66&&z>=77&&z<=98){
      if(x>=-75&&z<=84||x>=-78&&z>=95||abs(x+77)<3&&z<=84)map[4*at+2]=0;
      if(z===85&&x>=-78&&x<=-70||x===-72&&z>85)map[4*at+2]*=.08;
    }
    map[4*at+3]=255*clamp(dry+.37*rust,0,1);
  }
  uniforms.landMap.value=texture(map,grid);
  g.setAttribute('position',new THREE.BufferAttribute(xyz,3));
  g.setAttribute('paint',new THREE.BufferAttribute(paint,4));
  g.setIndex(new THREE.BufferAttribute(idx.subarray(0,n),1));
  // Normals are computed once after the two portal aprons are cut.
  return object(scene,g,material('soil'));
}
// The simulation and landMap retain the complete height grid. The surface
// draw and its two offscreen passes need only the vertices used by faces.
function compactLand(g){
  const src=g.index.array,id=new Uint32Array(g.attributes.position.count);
  for(let i=0;i<src.length;i++)id[src[i]]=1;
  let n=0;
  for(let i=0;i<id.length;i++)if(id[i])id[i]=++n;
  for(const [name,a] of Object.entries(g.attributes)){
    const d=a.itemSize,data=new Float32Array(n*d);
    for(let i=0,k=0;i<id.length;i++)if(id[i]){
      for(let j=0;j<d;j++)data[k++]=a.array[i*d+j];
    }
    g.setAttribute(name,new THREE.BufferAttribute(data,d));
  }
  const ids=n<65535?new Uint16Array(src.length):new Uint32Array(src.length);
  for(let i=0;i<src.length;i++)ids[i]=id[src[i]]-1;
  g.setIndex(new THREE.BufferAttribute(ids,1));
}
function meadow(scene){
  const g=new THREE.InstancedBufferGeometry();
  // A bent ribbon flanked by two shorter blades, sharing its two roots.
  const points=[-1,0,0,1,0,0,-.58,.54,0,.58,.54,0,0,1,0,
    -2.26,0,-1,-.34,.83,-1,2.42,0,1,.38,.72,1];
  g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  g.setIndex([0,1,2,2,1,3,2,3,4,5,0,6,1,7,8]);
  const r=sequence(396),n=19200,blades=new Float32Array(n*4);
  // Reserve one quarter of the same budget for shorter foreground shoots.
  for(let i=0;i<n;i++){
    const near=i%4===0,span=near?12:32;
    blades.set([span*r(),span*r(),r()*(near?.89:1),(near?-1:1)*r()],i*4);
  }
  g.setAttribute('sprig',new THREE.InstancedBufferAttribute(blades,4));g.instanceCount=n;
  const m=object(scene,g,material(renderer.isWebGPU&&!renderer.safe?'blades':'grass'));m.frustumCulled=false;
  return m;
}
const barriers=[],collide=(x,z,r,h)=>barriers.push({x,z,r,top:bed(x,z)+h});
function wilds(scene,woods,ground){
  const b=batch(),f=batch(),leaves=leafLayer();
  const colors=[0x48884a,0x6fa936,0x859f2f,0x467f42,0x89aa3e,0xa8bd40];
  function tree(x,z,h,conifer=false){
    if(bay&&abs(x+74)<10&&abs(z-87)<12)x=-85;
    if(x>55&&x<62&&z<-13&&z>-22){x+=4.74;z+=3.13}
    let y=bed(x,z),lean=h*(rand()-.5)*.21;
    if(y<1.32||abs(bed(x,z+1)-y)>1.24||cottages.some(([a,b])=>abs(a-x)<4&&abs(b-z)<4)||road(x,z)<1.86||hypot(x,z-54)<6.5||sites.some(a=>hypot(a.x-x,a.z-z)<5))return;
    // Move accepted trees only, preserving the random stream of other islands.
    const oldX=x,oldZ=z;
    if(bay&&z>93&&x> -94&&x< -58){
      x=x< -74?-87-(z%3):-58+(z%3);z=91-(h%3);y=bed(x,z);
    }
    const start=b.count();
    woods.tree(x,y,z,h,conifer,x>25&&z<32,oldX,oldZ);
    collide(x,z,.29+h*.026,h*.8);
    b.lathe(x,y,z,[[-.48,.074*h],[.64,.036*h],[h*.54,.025*h,.026*h,lean],[h*.82,.008*h,.01*h,lean]],6,0x79513c,16);
    if(conifer){
      const c=blend(0x124443,0x387551,rand());
      for(let k=0;k<4;k++){
        const r=(.231-.042*k)*h;
        leaves.pine(b,x+lean,y+h*(.23+.175*k),z,r,h*(.36-k*.027),tint(c,1+k*.116));
      }
    }else{
      const c=x>25&&z<32?blend(0xf3aa28,0xcd4623,rand()):colors[floor(rand()*colors.length)];
      for(let j=0;j<6;j++){
        const a=TAU*j/5+x*.8,r=j===5?0:(.147+rand()*.161)*h;
        const px=x+lean+cos(a)*r,pz=z+sin(a)*r,py=y+h*(j===5?.916:.52+rand()*.284);
        const joint=[mix(x+lean*.64,px,.63),py-.19*h,mix(z,pz,.53)];
        b.rod([x+lean*.6,y+.334*h,z],joint,.026*h,0x76503c,.016*h,5,16);
        b.rod(joint,[px,py,pz],.017*h,0x644538,.006*h,4,16);
        leaves.oak(b,px,py,pz,h,h*(.162+rand()*.068),tint(c,.88+j*.039));
        if(j!==5&&abs(z)<70&&abs(x)<68){
          const branch=joint;
          const twig=[px-.102*h*sin(a),py-.02*h,pz+.102*h*cos(a)];
          b.rod(branch,twig,.013*h,0x52332b,.003*h,4,8);
        }
      }
    }
    b.flexFrom(start,y,h);
  }
  for(let i=0;i<510;i++){
    const x=rand()*218-109,z=rand()*217-114;
    if(abs(x)<18&&z>8&&z<68||x<0&&x>-46&&z>1&&z<27)continue;
    tree(x,z,3.6+rand()*8,z<-24&&x<26||rand()<.32);
  }
  for(const t of [[-9,52,8],[10,48,9],[-18,36,7],[-15,31,9],[14,38,9],[-9,18,6],[-49,21,7],[-34,19,5],[-32,8,6]])tree(...t);
  woods.blooms=[];
  // Sweeps of meadow flowers in the lee of the hill.
  for(let j=0;j<205;j++){
    const close=j<76,cx=close?rand()*22-11:rand()*145-70,cz=close?rand()*16+43:rand()*135-62;
    const pair=[];
    const petals=[0xfff8d2,0xffca34,0xff8052,0x91cbff,0xffef9d][j%5];
    for(let k=0;k<14;k++){
      const x=cx+(rand()-.5)*5,z=cz+(rand()-.5)*5,y=bed(x,z);
      if(road(x,z)<1.02||y<.8||abs(bed(x+.5,z)-y)>.4)continue;
      const r=.045+.047*rand(),h=.22+.29*rand();
      if(j%4===0&&pair.length<2&&hypot(x,z-54)>4.3&&(!pair.length||(abs(y+h+.058-pair[0][1])<.47&&hypot(x-pair[0][0],z-pair[0][2])<2.7))){
        pair.push([x,y+h+.058,z]);
        if(pair.length===2)woods.blooms.push(pair);
      }
      const foot=f.point(x-.013,y,z,0x588744,10.6);
      f.point(x+.013,y,z,0x588744,10.6);
      f.point(x+.009,y+h,z,0x80a034,11);
      f.point(x-.009,y+h,z,0x80a034,11);
      f.quad(foot,foot+1,foot+2,foot+3);
      f.face([x-.026,y+h+.022,z-.021],[x+.038,y+h+.026,z-.021],[x,y+h+.058,z+.036],null,0xffad24,11);
      for(let i=0;i<5;i++){
        const a=i*1.256,dx=r*cos(a),dz=r*sin(a);
        const u=x+dx*.72,v=z+dz*.72;
        const left=[u-.39*dz,y+h+.037,v+.39*dx],right=[u+.39*dz,y+h+.033,v-.39*dx];
        if(close){
          f.face([x,y+h,z],left,[x+dx,y+h+.048,z+dz],right,petals,11);
        }else f.face([x,y+h,z],left,right,null,petals,11);
      }
    }
  }
  cutAprons(ground);
  const shale=sequence(913);
  for(let i=0;i<550;i++){
    let x=rand()*246-123,z=rand()*236-119,y=bed(x,z);
    if(y<-.85||cottages.some(([a,b])=>abs(a-x)<4&&abs(b-z)<4)||road(x,z)<1.5||hypot(x,z-54)<6)continue;
    const h=.3+rand()**4*3;
    const pigment=blend(0x586067,0x928470,rand()),angle=rand()*6;
    if(bay&&abs(x+74)<10+h&&abs(z-87)<12+h){
      x=x< -74?-85-h:-63+h;y=bed(x,z);
    }
    // Relocate the shoal instead of skipping its random draws.
    if(abs(x+22)<.2&&abs(z+54)<.2){x=-19.8;z=-49;y=bed(x,z)}
    // Leave the two-storey cave shell and portal lips to rootCave.
    const crag=h>.65&&(abs(x+95.5)>13.5+h||abs(z-41)>12+h);
    outcrop(b,x,y,z,h,h*.83,h*.82,angle,pigment,shale,undefined,crag);
    if(h>1.36)for(let j=0;j<3;j++){
      const a=angle+TAU*j/3,u=x+h*.89*cos(a),v=z+h*.89*sin(a),w=.13+h*.154*shale();
      if(road(u,v)<.8)continue;
      outcrop(b,u,bed(u,v)-.048,v,w,w*(.54+shale()),w*.72,angle,pigment,shale);
    }
    if(h>1.05)barriers.push({x,z,r:h*.77,top:y+h*.77,crag});
  }
  terraces(b);riverRocks(b);riverPlants(f);
  ridgelines(scene);
  woods.finish();leaves.finish(scene);pilgrimTrail(f);
  partition(scene,f.mesh(scene),48);return b.mesh(scene);
}
const stone=0xb7b397,ivory=0xffedc3,bronze=0xa5682e,jade=0x226b75,gold=0xffc965;
function village(scene,moving,mills){
  const b=batch();
  gardens(b);courtyards(b);
  for(const [index,[x,z]] of cottages.entries()){
    const i=index+1;
    const k=.86+rand()*.42;cottages[index][3]=k;
    if(!shopSites.includes(cottages[index]))barriers.push({x,z,r:3.55*k,hx:3.13*k,hz:2.79*k,top:bed(x,z)+6.23*k});
    carpentry(b,x,bed(x,z),z,k,i%3===0?0x366579:i%2?0xb34624:0xdb7332,index);
  }
  hearths(scene);
  for(const [x,z] of [[-28,23],[-47,13],[66,-25]]){
    const y=bed(x,z);
    collide(x,z,2.6,14);millCraft(b,x,y,z);
    b.lathe(x,y,z,[[-3,2.65],[.5,2.5],[10.8,1.66]],12,ivory,7);
    b.lathe(x,y,z,[[10.4,2.41],[14,.13]],12,0x9c4035);
    for(const h of [1,6,10])b.lathe(x,y,z,[[h,2.69-.08*h],[h+.28,2.67-.08*h]],12,0x77452a);
    b.lathe(x,y,z,[[.03,2.68],[.91,2.55]],12,0x897462,9);
    b.lathe(x,y,z,[[6.11,2.44],[6.32,2.44]],16,0x774627,8);
    for(let j=0;j<12;j++){
      const a=j*PI/6;
      b.box(x+2.28*sin(a),y+6.69,z+2.28*cos(a),.092,.88,.089,0x673e2b,a,8);
      b.box(x+2.24*sin(a+.262),y+7.094,z+2.24*cos(a+.262),1.25,.09,.11,0x673e2b,a+.262,8);
      if(j%3===0){
        const frame=(r,w,h,c,f)=>b.box(x+r*sin(a),y+4.27,z+r*cos(a),w,h,.21,c,a,f);
        frame(2.27,.68,1.15,0x403530,0);
        frame(2.29,.51,.91,0xffae42,10);
        frame(2.31,.56,.074,bronze,0);
      }
      if(j%2)b.lathe(x+2.31*sin(a),y+6.34,z+2.31*cos(a),[[0,.116],[.32,.171],[.59,.127]],5,0xffc049,18);
    }
    const blades=batch();
    for(let j=0;j<4;j++){
      const a=j*PI*.5;
      const p=(r,w,bow=0)=>[cos(a)*r+sin(a)*w,sin(a)*r-cos(a)*w,bow];
      blades.rod(p(0,0),p(6.4,0),.122,0x7c4929);
      const sail=(r,f)=>p(r,f*(.37+.137*r),-.126*sin(PI*f));
      const bands=[1.31,2.1,3,4,5,5.47,5.74,6.17,6.35];
      for(let q=1;q<bands.length;q++){
        const r=bands[q-1],s=bands[q];
        for(const u of [0,.5])blades.face(sail(r,u),sail(s,u),sail(s,u+.5),sail(r,u+.5),
          q===6||q===8?0xc64527:0xfff1ca,17);
        blades.rod(sail(r,1),sail(s,1),.029,0x805330,.029,4);
      }
      for(let k=2;k<=6;k++)blades.rod(p(k,0),p(k,.45+.129*k),.041,0x965335);
    }
    blades.orb(0,0,.08,.55,.55,.44,bronze);
    const m=blades.mesh(scene);mills.push(m);m.position.set(x,y+8.7,z+2.96);
    moving.push(t=>m.rotation.z=t*.33+x);
  }
  return b.mesh(scene);
}
function shrines(scene,moving,save){
  const b=batch();
  for(const [i,a] of [...sites,summit].entries()){
    const {x,z,ink}=a,y=bed(x,z),h=i===3?13:7;
    // Split bell frame with a gilded crown and a moving sounder.
    for(const s of [-1,1]){
      const xx=x+s*2.46;
      b.lathe(xx,y,z,[[-.4,1],[.75,.94],[.94,.69],[h,.51],[h+.32,.8],[h+.52,.65],[h+.85,.6]],8,stone);
      b.lathe(xx,y,z,[[1.1,.72],[1.72,.72],[1.84,.62],[h-.66,.56],[h,.55]],8,jade);
      for(const k of [2,h-1.02,h+.3])b.lathe(xx,y,z,[[k,.73],[k+.21,.73]],8,gold);
      b.rod([xx,y+h+.6,z],[xx+s*.72,y+h+2,z],.36,bronze,.03);
      collide(xx,z,.75,h);
    }
    b.box(x,y+h,z,6.76,.67,1.01,stone);
    b.box(x,y+h+.47,z,7.08,.23,1.24,bronze);
    b.ring(x,y+h+1.32,z,1.22,.119,gold,3);
    b.rod([x,y+h,z],[x,y+3.9,z],.052,bronze);
    const bell=batch();
    bell.lathe(0,0,0,[[-1.6,1],[-1.45,1.03],[-1.35,.83],[-.43,.65],[-.14,.51],[0,.18]],12,bronze,3);
    bell.lathe(0,0,0,[[-1.43,.995],[-1.26,.921],[-1.21,.83]],12,ink,4);
    bell.orb(0,-1.61,0,.216,.314,.216,gold,4);
    for(let j=0;j<12;j++){
      const a=j*PI/6;
      bell.orb(.855*sin(a),-1.11,.855*cos(a),.063,.119,.063,gold,3,4);
    }
    const m=bell.mesh(scene);m.position.set(x,y+4.52,z);
    const glow=batch();
    glow.lathe(0,0,0,[[-.93,.015],[0,.52],[.93,.015]],6,ink,4);
    const beacon=glow.mesh(scene);beacon.position.set(x,y+h+1.32,z);
    const gust=batch();
    for(let j=0;j<3;j++)for(let n=0;n<23;n++){
      const pt=l=>[2.16*cos(l*.199+j*2.094),.17*l,2.16*sin(l*.199+j*2.094)];
      gust.rod(pt(n),pt(n+1),sin(PI*n/23)*.033,ink,sin(PI*(n+1)/23)*.033,3,4);
    }
    const breeze=gust.mesh(scene);
    moving.push(t=>{
      const on=i===3?save.done:!!(save.mask&(1<<i));
      breeze.visible=!!on;
      breeze.position.set(x,y+.47+.36*sin(2*t),z);breeze.rotation.y=t*1.8;
      m.rotation.z=sin(t*(on?3.:1.7))*(on?.33:.06);
      beacon.rotation.y=t;beacon.scale.setScalar(on?1.21:.61+.09*sin(t*2.1));
    });
  }
  // Wind-carved floating rocks and the old astronomical cradle.
  for(const [x,y,z,w] of skyRocks){
    hangingGarden(b,x,y,z,w);
    b.lathe(x,y,z,[[-1.21*w,.084*w],[-.95*w,.38*w],[-.62*w,.66*w],[-.29*w,.95*w],[-.04*w,w]],12,0x4c5351);
    b.lathe(x,y,z,[[-.16*w,w*.97],[-.08*w,w*1.02],[0,w],[0,0]],16,0x78aa4c);
    for(let j=0;j<10;j++){
      const a=j*2.4,r=w*.82;
      const px=x+r*cos(a),pz=z+r*sin(a),k=rand();
      b.lathe(px,y-w*.26,pz,[[-w*.68*k,.01],[0,w*.2],[.22*w,w*.127]],5,0x55645e);
      if(j%3===0||sin(a)>.36&&abs(cos(a))<.57)continue;
      b.box(px,y+w*.16,pz,1.22,w*(.36+k*.39),1.25,stone);
      b.box(px,y+w*(.34+k*.195),pz,1.54,.42,1.48,gold);
      barriers.push({x:px,z:pz,r:.74,bottom:y-.3,top:y+w*(.34+k*.195)+.24});
    }
    // Broken brass astrolabes suspended from the two outer crags.
    if(w===8){
      const p=(a,r)=>[x+r*cos(a),y-9+r*sin(a),z+1];
      for(let j=0;j<24;j++){
        const a=j*PI/12;
        if(j%7!==2)b.rod(p(a,4),p(a+PI/12,4),.34,stone,.34,5);
        if(j%3===0)b.rod(p(a,3.42),p(a,4.64),.24,gold,.11,5,3);
      }
      b.rod(p(PI/2,4),p(PI/2,0),.08,bronze);
      b.lathe(x,y-9,z+1,[[-1.9,0],[0,.77],[1.18,0]],6,0x80edcf,4);
    }
    if(w!==15)continue;
    b.lathe(x,y,z,[[0,7],[.03,7],[.03,0]],24,stone);
    for(let j=0;j<24;j++){
      const a=TAU*j/24;
      b.box(x+5*cos(a),y+.048,z+5*sin(a),j%3?.64:2,.034,.28,j%3?gold:jade,-a,3);
    }
    for(let j=0;j<290;j++){
      const a=rand()*TAU,d=7.2+rand()*7,xx=x+d*cos(a),zz=z+d*sin(a);
      const h=.13+rand()*.38;
      for(let k=0;k<5;k++){
        const u=.115*cos(a+2.4*k),v=.115*sin(a+2.4*k);
        b.face([xx+v*.33,y-.068,zz-u*.33],[xx-v*.33,y-.068,zz+u*.33],
          [xx+.071+u,y+h*(.77+.28*cos(k)),zz+v],null,k===2&&j%5===0?0xeacc7c:blend(0x529356,0xb3c94a,k*.22),11);
      }
    }
  }
  const wheel=batch();
  for(const r of [11.8,13.1])wheel.ring(0,0,0,r,.34,gold,3,56);
  for(let i=0;i<12;i++){
    const a=i*TAU/12;
    wheel.rod([11*cos(a),11*sin(a),0],[15*cos(a),15*sin(a),0],.73,bronze,.08);
    wheel.orb(12.4*cos(a),12.4*sin(a),0,.61,.61,.6,0xffedaf,4,5);
  }
  const crown=wheel.mesh(scene);crown.position.set(5,72,-113);
  const heart=batch();heart.lathe(0,0,0,[[-8,0],[0,5],[8,0]],7,0xffdc68,4);
  const core=heart.mesh(scene);core.position.copy(crown.position);
  moving.push(t=>{
    crown.rotation.z=t*(save.done?.24:.056);core.rotation.y=t*.5;
    core.scale.setScalar((save.mask===7?1:.49)+.054*sin(2*t));
    core.position.y=72+sin(t*.87)*1.4;
  });
  // Ruined waymarkers frame the starting promontory.
  for(const s of [-1,1]){
    const x=s*(s<0?4.8:4.5),z=s<0?49:46,y=bed(x,z);
    for(let i=0;i<(s<0?5:3);i++)b.box(x+.04*i,y+.36+i*.86,z,1.13,.884,1.12,stone,.12*i);
    b.box(x+.12,y+(s<0?4.2:2.5),z,1.47,.34,1.52,0x6f774d,.08);
    const h=s<0?4:2.34;
    b.box(x+.11,y+h-.15,z,1.22,.18,1.2,gold,.08);
    b.box(x+.11,y+h-.88,z,1.25,1.16,1.21,jade,.08);
    b.orb(x+.16,y+h-.81,z+.61,.19,.34,.08,gold,3);
    b.rod([x,y+h-.22,z],[x-s*2.33,y+h-.22,z],.044,bronze);
    for(let j=0;j<3;j++){
      const u=x-s*(.96+.51*j),v=y+h-.22;
      b.face([u-.233,v,z],[u+.233,v,z],[u+.18,v-.78+.16*j,z+.12],null,j===1?0xfbd266:0xe14824,2);
    }
    collide(x,z,.81,5);
  }
  return b.mesh(scene);
}
// Each season of light is baked once. Reuse the shadow casters and shader
// when the first sunset is requested. No recurring pass over the static map.
function bakeShadows(renderer,meshes){
  const ortho=new THREE.OrthographicCamera(-172,172,172,-172,1,710);
  const depth=new THREE.Scene(),mat=material('cast');
  for(const m of meshes)object(depth,m.geometry,mat);
  function bake(dir,res,matrix){
    ortho.position.copy(dir).multiplyScalar(350);ortho.lookAt(0,0,0);ortho.updateMatrixWorld();
    matrix.multiplyMatrices(ortho.projectionMatrix,ortho.matrixWorldInverse);
    const rt=new THREE.WebGLRenderTarget(res,res,{depthBuffer:true,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
    renderer.setClearColor(0xffffff,1);renderer.setRenderTarget(rt);
    renderer.render(depth,ortho);renderer.setRenderTarget(null);
    return rt.texture;
  }
  const noon=new V(-.616,.675,-.403).normalize(),sunset=new V(-.55,.256,-.82).normalize();
  uniforms.sun={value:noon.clone()};
  uniforms.shadowTex.value=bake(noon,1536,uniforms.sunMatrix.value);
  uniforms.duskVP={value:new THREE.Matrix4()};
  uniforms.duskDepth={value:uniforms.shadowTex.value};
  return evening=>{
    if(evening>.001&&uniforms.duskDepth.value===uniforms.shadowTex.value){
      uniforms.duskDepth.value=bake(sunset,1280,uniforms.duskVP.value);
      depth.clear();
    }
    uniforms.sun.value.copy(noon).lerp(sunset,evening).normalize();
  };
}
function makeWorld(renderer,scene,save){
  uniforms.grain.value=clouds();
  const sky=object(scene,new THREE.SphereGeometry(1,30,18),material('sky',{depthWrite:false}));
  sky.frustumCulled=false;sky.renderOrder=5;
  const moving=[],mills=[],ground=land(scene),climate=weatherCycle(scene);
  const woods=woodland(scene),plants=wilds(scene,woods,ground),houses=village(scene,moving,mills),gates=shrines(scene,moving,save);
  const shops=workshops(scene),people=residents(scene);
  const grotto=hollow(scene,save),wind=windGarden(scene,save),grove=pineGrove(scene),ridge=ridgeScene(scene);
  const fair=makeFair(scene),inns=makeInns(scene),hunts=finds.map((a,i)=>landmarks(scene,a,i));
  const delve=rootCave(scene);
  const sunlight=bakeShadows(renderer,[ground,plants,houses,gates,shops,grotto.shell,wind.tree,grove.bank,ridge.frame,delve.exterior,...hunts.map(h=>h.frame)]);
  const plane=new THREE.PlaneGeometry(960,960);plane.rotateX(-PI/2);
  const ocean=object(scene,plane,material('water'));ocean.renderOrder=3;marine.water(ocean);
  const grass=meadow(scene),deer=herd(scene,woods.roots),brush=footfalls();
  const cascade=falls(scene,moving),gulls=seabirds(scene),leaps=breaches(scene),ducks=dabblers(scene);
  cascade.material=material('rapids');
  const warrens=[
    warren(scene,-2.54,51.29,-6.73,52.31,[[0,0,1,0xe6a567],[-1.29,.69,.85,0xffefd0],[-1.13,-.63,.74,0x945537]]),
    warren(scene,-54.9,-30.36,-57.89,-31.07,[[0,0,1.07,0xc3afa2],[1,.45,.84,0xffedd8]]),
    warren(scene,47.1,-25.3,45.82,-24.82,[[0,0,1.06,0xb85d32],[.08,-.91,.79,0xeaa750]]),
    warren(scene,49,-20,47,-21,[[0,0,.87,0xb85d32],[.08,-.91,.79,0xeaa750]],1),
    warren(scene,-6,-96,-8,-96,[[0,0,.84,0xa38363],[.96,0,.73,0xc4ab89]],2),
    warren(scene,-31,18,-34,18,[[0,0,.84,0xbb6c35],[1,0,.78,0xe59e51]],1)
  ];
  const smallMammals=warrens.flatMap(w=>w.rabbits),rabbits=smallMammals.filter(a=>a.title==='棉尾兔');
  const air=forestLight(scene,woods.roots);
  windSeeds(scene);woodWhites(scene,moving,grove.perches);
  const chime=chimeWake(scene);moving.push(chime.update);
  makeField(woods.roots);
  const reflect=lakeMirror(renderer,[ground,plants,houses,gates,cascade,grotto.shell,delve.exterior,hunts[2].frame]);
  partition(scene,shops,64);partition(scene,gates,64);partition(scene,grotto.shell,64);
  partition(scene,cascade,64);if(!renderer.isWebGPU||renderer.safe)passSet(scene).meadow=grassList(grass);
  partition(scene,ground,64,true);partition(scene,plants,72);partition(scene,houses,64);
  const snow=snowPass(scene),traces=groundTraces(scene,woods.roots,snow,woods.blooms);
  return {snow,traces,delve,fair,hunts,inns,grass,woods,air,wind,grove,ridge,grotto,climate,chime,reflect,deer,people,mills,sunlight,warrens,rabbits,gulls,leaps,ducks,update(t,p,dt,scale){
    snow.update(p,t,dt);traces.update(p,t);delve.update(p,t);fair.update(p,t,dt);
    for(const h of hunts)h.update(p,t);
    for(const inn of inns)inn.update(p,t,dt);
    for(const person of people)person.update(p,dt,save);
    const rain=uniforms.weather.value.x;
    air.update(p,rain);grotto.update(p,t);wind.update(p,t,dt);grove.update(p,t,dt,rain);ridge.update(p,t);
    for(const animal of deer)animal.update(p,dt,deer);
    for(const group of warrens)group.update(p,t,dt,rain);
    for(const a of leaps)a.step(p,t,rain);
    ducks.update(p,t,dt,rain);gulls.update(p,t,dt,rain);
    brush(p,deer,people,smallMammals,grove.fox);woods.update(p);
    // Skip the local meadow once even the tallest ridge is out of range.
    grass.visible=p.y<46;
    const blades=grass.geometry;
    blades.instanceCount=blades.attributes.sprig.count*(scale<.79?.75:1);
    uniforms.porcelain.value=save.letter===2?1:0;
    uniforms.uTime.value=t;uniforms.heroPos.value.set(p.x,p.y,p.z);
    uniforms.wakeDir.value.set(sin(p.face),p.swimming&&(!p.depth||p.depth>.61)?p.motion:0,-cos(p.face));
    for(const f of moving)f(t);
  }};
}
