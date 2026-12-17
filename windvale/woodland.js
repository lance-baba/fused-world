// Coordinates are independent of the size of the original island.
function regionIndex(size){
  const rows=new Map();
  function add(x,z,value){
    const i=floor(x/size),j=floor(z/size);
    if(!rows.has(j))rows.set(j,new Map());
    const row=rows.get(j);
    if(!row.has(i))row.set(i,[]);
    row.get(i).push(value);
  }
  function around(p,r,out){
    out.length=0;
    for(let j=floor((p.z-r)/size);j<=floor((p.z+r)/size);j++){
      const row=rows.get(j);
      if(row)for(let i=floor((p.x-r)/size);i<=floor((p.x+r)/size);i++){
        const bucket=row.get(i);
        if(bucket)for(const v of bucket)out.push(v);
      }
    }
    return out;
  }
  return {add,around};
}

// Required cells are synchronous even on a warp. Only speculative work
// uses a one-cell budget. Drop old private buffers before making new ones.
function streamRegions(size,near,warm,keep,limit,build,release){
  const grid=regionIndex(size),live=new Set(),found=[],layer=new THREE.Group();
  let lastX,lastZ,lastY,dirty=false,pending=true;
  function register(m){grid.add(m.tile.x,m.tile.z,m)}
  function load(m){
    if(live.has(m))return;
    m.fresh=!m.tile.bound;build(m);live.add(m);layer.add(m);dirty=true;
  }
  function drop(m){
    live.delete(m);layer.remove(m);m.visible=false;release(m);
  }
  function gap(m,p){
    const a=m.tile,b=a.bound;
    if(b)return hypot(b.center.x-p.x,b.center.z-p.z)-b.radius-a.fade;
    return hypot(max(0,abs(p.x-a.x)-size/2),max(0,abs(p.z-a.z)-size/2))-near;
  }
  function update(p){
    const x=p.x,z=p.z,dx=x-lastX,dz=z-lastZ,dist=hypot(dx,dz);
    if(!dirty&&!pending&&!dist&&lastY===p.y)return;
    const lead=dist>0&&dist<size?3/dist:0;
    lastX=x;lastZ=z;lastY=p.y;
    for(const m of live){
      const d=gap(m,p),c=m.tile.bound.center;
      // The first build discovers the true radius. Keep a freshly
      // discovered cell on approach instead of immediately rebuilding it.
      if(d<=keep)m.fresh=false;
      else if(!m.fresh||dist>=size||(c.x-x)*dx+(c.z-z)*dz<=0)drop(m);
    }
    let next,best=Infinity;
    for(const m of grid.around(p,near+warm,found)){
      if(live.has(m))continue;
      const d=gap(m,p);
      if(d<=0)load(m);
      else if(d<warm){
        const t=m.tile;
        const score=d-(lead?lead*((t.x-x)*dx+(t.z-z)*dz)/max(1,hypot(t.x-x,t.z-z)):0);
        if(score<best){next=m;best=score}
      }
    }
    while(live.size>limit){
      let far,worst=0;
      for(const m of live){
        const d=gap(m,p);
        if(d>worst){worst=d;far=m}
      }
      if(!far)break;
      drop(far);
    }
    pending=!!next&&live.size<limit;
    if(pending)load(next);
    if(dirty){layer.children.sort((a,b)=>a.id-b.id);dirty=false}
    for(const m of live){
      const b=m.tile.bound;
      m.visible=b.center.distanceToSquared(p)<(b.radius+m.tile.fade)**2;
    }
  }
  return {layer,register,load,update,resident:()=>live.size};
}

// Tree centres form both the soft edge of a clearing and the seed points
// for its understory. A private random stream keeps the old paths clear.
function woodland(scene){
  const roots=[],r=sequence(62537),scatter=sequence(1415),cells=new Map(),parts=[],size=22;
  let plans;
  function plot(x,z){
    const i=floor(x/size),j=floor(z/size),key=i+','+j;
    if(!cells.has(key))cells.set(key,{x:(i+.5)*size,z:(j+.5)*size,plans:[]});
    plans=cells.get(key).plans;
  }
  function clear(x,z,y){
    if(y<.8||road(x,z)<1.46||hypot(x,z-54)<2.1)return false;
    if(sites.some(a=>hypot(x-a.x,z-a.z)<4.45)||hypot(x,z+85)<4)return false;
    if(cottages.some(([a,b])=>abs(a-x)<4.7&&abs(b-z)<4.7))return false;
    if(z<-51&&z>-81&&x>-16&&x<-4)return false;
    return abs(y-bed(x+.51,z))+abs(y-bed(x,z+.51))<.66;
  }
  // Paint.w is flexibility, from anchored bases to fluttering tips.
  function fern(g,r,x,y,z,h,c){
    const turn=r()*TAU;
    for(let i=0;i<4;i++){
      const a=turn+i*2.4,u=cos(a),v=sin(a),s=h*(.64+.44*r());
      const point=(t,w)=>[x+s*(t*u-w*v),y+s*(t*(2.26-1.65*t)-.14*abs(w))-.024,z+s*(t*v+w*u)];
      const shade=tint(c,.71+.42*r());
      let last=g.point(x,y-.043,z,tint(c,.38));
      g.point(x+.012*u,y-.043,z+.012*v,tint(c,.38));
      for(let j=0;j<=5;j++){
        const t=.164+j*.14,w=.174*sin(PI*(t+.04));
        const k=g.point(...point(t,-.019),tint(shade,.59+t*.54),t);
        g.point(...point(t,.019),shade,t);
        g.quad(last,last+1,k+1,k);
        if(j)for(const sign of [-1,1]){
          const b=g.point(...point(t+.057,w*sign),tint(shade,1.29+.17*sign),t+.057);
          const side=sign<0?0:1;
          g.tri(last+side,k+side,b);
        }
        last=k;
      }
      const end=g.point(...point(1,0),tint(shade,1.25),1);
      g.tri(last,last+1,end);
    }
  }
  function rosette(g,r,x,y,z,h,c){
    const offset=r()*TAU;
    for(let i=0;i<8;i++){
      const a=offset+2.4*i,u=cos(a),v=sin(a),d=h*(.53+.54*r()),b=h*(.43+.67*r());
      const k=g.point(x,y-.053,z,tint(c,.46));
      g.point(x+u*d*.56,y+b*.83,z+v*d*.56,c,.5);
      g.point(x+u*d,y+b*.71,z+v*d,tint(c,1.2),1);
      for(const sign of [-1,1]){
        const l=g.point(x+u*d*.49-sign*v*d*.134,y+b*.69,z+v*d*.49+sign*u*d*.134,tint(c,.92+sign*.189),.44);
        g.tri(k,k+1,l);g.tri(k+1,k+2,l);
      }
    }
  }
  function spire(g,r,x,y,z,h,c,grain){
    const a=r()*TAU,dx=cos(a)*h*.19,dz=sin(a)*h*.19;
    const w=grain?.009:.014;
    const k=g.point(x-w,y-.045,z,0x426333);
    g.point(x+w,y-.045,z,0x426333);
    g.point(x+dx+w*.45,y+h,z+dz,c,1);
    g.point(x+dx-w*.45,y+h,z+dz,c,1);
    g.quad(k,k+1,k+2,k+3);
    // Alternating sides of the stalk catch different amounts of light.
    for(let j=0;j<(grain?5:10);j++){
      const t=grain?.79+j*.041:.554+j*.044;
      const angle=a+j*2.4,len=h*(grain?.038:.103)*(1.48-t);
      const u=len*cos(angle),v=len*sin(angle),px=x+t*dx,pz=z+t*dz,py=y+h*t;
      const b=g.point(px,py,pz,tint(c,.75),t);
      g.point(px+u+.6*v,py+h*.042,pz+v-.6*u,c,t+.04);
      g.point(px+u-.6*v,py+h*.042,pz+v+.6*u,tint(c,1.18),t+.04);
      g.point(px+1.12*u,py+h*.092,pz+1.12*v,blend(c,0xffefc3,grain?.46:.37),min(1,t+.092));
      g.quad(b,b+1,b+3,b+2);
    }
  }
  function tree(x,y,z,h,pine,rust,oldX=x,oldZ=z){
    roots.push([x,z,h,pine]);
    plot(x,z);
    // Each folded leaf has one launch point shared by all its corners.
    if(!pine)for(let j=0;j<(rust?11:5);j++){
      const a=scatter()*TAU,d=h*(.12+.18*scatter());
      const anchor=[x+d*cos(a),y+h*(.53+.22*scatter()),z+d*sin(a)];
      const c=rust?blend(0xda4c17,0xffcb41,scatter()):blend(0x9eb740,0xf0cb48,scatter());
      plans.push(g=>{
        const k=g.point(...anchor,c,-1);
        for(let l=2;l<=6;l++)g.point(...anchor,c,-l);
        g.quad(k,k+1,k+2,k+3);g.quad(k,k+3,k+4,k+5);
      });
    }
    // Flared roots follow the local slope, even on the steep side.
    for(let i=0;i<5;i++){
      const a=i*1.257+.68*r(),u=cos(a),v=sin(a),d=h*(.084+.082*r()),w=.023*h;
      const end=bed(x+u*d,z+v*d);
      if(abs(end-y)>.8)continue;
      plans.push(g=>{
        const k=g.point(x+.021*h*u,y+h*.08,z+.021*h*v,0x533b32);
        g.point(x+.033*h*u-w*v,y-.12,z+.033*h*v+w*u,0x493731);
        g.point(x+.033*h*u+w*v,y-.12,z+.033*h*v-w*u,0x493731);
        g.point(x+u*d,end-.078,z+v*d,0x3e3c28);
        g.tri(k,k+1,k+3);g.tri(k,k+3,k+2);
      });
    }
    const start=r()*TAU;
    for(let j=0;j<6;j++){
      const a=start+j*2.4,d=h*(.086+r()*.278);
      const u=x+cos(a)*d,v=z+sin(a)*d,b=bed(u,v);
      // Preserve the original understory draws when transplanting a tree.
      const moved=oldX!==x||oldZ!==z,px=oldX+cos(a)*d,pz=oldZ+sin(a)*d;
      if(moved?!clear(px,pz,bed(px,pz)):!clear(u,v,b))continue;
      const s=.26+.48*r(),c=rust?blend(0xb77333,0xe4b144,r()):pine?blend(0x236851,0x83ae46,r()):blend(0x327946,0xafc947,r());
      const folded=j%3===0,seed=r.reserve(folded?1+4*2:1+8*2);
      if(moved&&!clear(u,v,b))continue;
      plans.push(g=>folded?fern(g,sequence(seed),u,b,v,s*1.27,c):rosette(g,sequence(seed),u,b,v,s,c));
    }
  }
  function finish(){
    // Small colonies, not uniformly scattered single flowers.
    for(let i=0;i<460;i++){
      const x=i<50?r()*23-12:r()*201-100,z=i<50?r()*20+41:r()*207-105;
      const high=bed(x,z)>13&&z<-19;
      const c=high?blend(0x785ddb,0xc4bcff,r()):blend(0xe0a83e,0xffeda5,r());
      plot(x,z);
      for(let j=0;j<14;j++){
        const u=x+(r()-.5)*4.7,v=z+(r()-.5)*3.4,y=bed(u,v);
        if(!clear(u,v,y))continue;
        const h=.46+.47*r(),seed=r.reserve(1);
        plans.push(g=>spire(g,sequence(seed),u,y,v,h,c,!high));
      }
    }
    wetland((x,z)=>{plot(x,z);return plans});
    const mat=material('understory');
    scene.add(regions.layer);
    for(const tile of cells.values()){
      if(!tile.plans.length)continue;
      // Reserve the original scene order, including while the tile is cold.
      const m=new THREE.Mesh(empty,mat);m.visible=false;m.tile=tile;
      tile.fade=18;regions.register(m);
      parts.push(m);
    }
    cells.clear();plans=null;
  }
  const empty=new THREE.BufferGeometry();
  // 4 m maximum centre offset + 21 m sphere + 18 m fade.
  const regions=streamRegions(size,43,5,11,32,m=>{
    const b=batch();
    for(const emit of m.tile.plans)emit(b);
    const geo=b.geometry(false);
    if(!m.tile.bound){
      geo.computeBoundingSphere();geo.boundingSphere.radius+=.64;
      m.tile.bound=geo.boundingSphere;
    }else geo.boundingSphere=m.tile.bound;
    m.geometry=geo;
  },m=>{
    renderer.releaseLocal?.(m.geometry);
    m.geometry.dispose();m.geometry=empty;
  });
  return {roots,tree,finish,parts,...regions};
}

// Pockets of lit air in the gaps below the canopy. Each shaft and the
// drifting pollen around it share one origin. No per-frame particle list.
function forestLight(scene,roots){
  const g=batch(),r=sequence(512955),spans=regionIndex(22),nearby=[];
  for(const [x,z,h,pine] of roots){
    const y=bed(x,z),start=g.count()/4*6;
    for(let j=0;j<(pine?1:3);j++){
      const a=x+2.094*j+.38*r(),reach=h*(pine?.149:.21+.069*r());
      const u=x+cos(a)*reach,v=z+sin(a)*reach,b=y+h*(.48+.17*r());
      const phase=r(),span=h*(.72+r()*.32),width=h*(pine?.062:.076+.067*r());
      function card(seed){
        const pt=w=>g.point(u,b,v,[seed,phase,span],w);
        g.quad(pt(-1),pt(-3),pt(1),pt(3));
      }
      card(width);
      for(let i=0;i<6;i++)card(-.01-r());
    }
    spans.add(x,z,{x,z,start,end:g.count()/4*6});
  }
  // Seed heads caught in the same travelling front as the grass.
  // Their anchors are static, including on the steep flanks of the pass.
  for(let i=0;i<370;i++){
    const x=i<155?24*r()-12:155*r()-79,z=i<155?47+12*r():152*r()-76,y=bed(x,z);
    if(y<.62||road(x,z)<1.24||abs(y-bed(x+1,z-.38))>.69)continue;
    const seed=[-2.-r(),r(),r()],start=g.count()/4*6;
    const pt=w=>g.point(x,y+.47,z,seed,w);
    g.quad(pt(-1),pt(-3),pt(1),pt(3));
    spans.add(x,z,{x,z,start,end:start+6});
  }
  const m=object(scene,g.geometry(false),material('pollen',{transparent:true,depthWrite:false,forceSinglePass:true}));
  m.renderOrder=4;m.frustumCulled=false;
  // Keep an outer guard band for the orbit camera and photo lens. Compact
  // indices only after a five-metre move, leaving the vertex data static.
  const geometry=m.geometry,index=geometry.index,original=index.array.slice();
  let lastX=Infinity,lastZ=Infinity;
  function update(p,rain){
    m.visible=rain<.93&&p.y<49;
    if(!m.visible||(p.x-lastX)**2+(p.z-lastZ)**2<25)return;
    lastX=p.x;lastZ=p.z;
    let count=0;
    for(const part of spans.around(p,54,nearby).sort((a,b)=>a.start-b.start)){
      if((part.x-p.x)**2+(part.z-p.z)**2>54**2)continue;
      index.array.set(original.subarray(part.start,part.end),count);
      count+=part.end-part.start;
    }
    changedRange(index,count);geometry.setDrawRange(0,count);
  }
  return {mesh:m,update};
}

// Small stands only where water meets a shallow shelf. Plant and stone
// geometry lives in the existing near-field tiles, including the lake pads.
function wetland(plot){
  const r=sequence(71642);
  function rush(g,r,x,y,z,h){
    const base=blend(0x316048,0x8aaf3e,r()),a=r()*TAU;
    for(let j=0;j<8;j++){
      const u=cos(a+j*2.4),v=sin(a+j*2.4),w=.022+.023*r();
      const d=h*(.12+.26*r()),s=h*(.54+.46*r());
      const pt=(k,t,c)=>g.point(x+u*d*t*t+k*v*w,y+s*t,z+v*d*t*t-k*u*w,c,t*t*.71);
      const foot=pt(1,0,tint(base,.47));
      pt(-1,0,tint(base,.47));pt(-1,.6,base);pt(1,.6,tint(base,1.23));
      pt(0,1,blend(base,0xffeda2,.51));
      g.quad(foot,foot+1,foot+2,foot+3);g.tri(foot+2,foot+3,foot+4);
    }
    // Broad leaves arch back down to the water.
    for(let j=0;j<4;j++){
      const u=cos(a+j*1.57),v=sin(a+j*1.57);
      const pt=(t,w)=>g.point(x+u*t*h+v*w,y+h*(1.54*t-2.82*t*t),z+v*t*h-u*w,tint(base,.48+1.39*t),t*.56);
      const o=pt(0,0);pt(.22,-.046);pt(.22,.046);pt(.43,0);
      g.tri(o,o+1,o+2);g.tri(o+1,o+2,o+3);
    }
    if(h<.86)return;
    for(let i=0;i<2;i++){
      const pt=(t,w,c)=>g.point(x+cos(a)*.14*t+(i?0:w),y+t*h,z+sin(a)*.14*t+(i?w:0),c,.47*t*t);
      for(const [lo,hi,w,c] of [[0,.46,.011,0x586d35],[.46,.92,.009,0x889441],[.92,1.112,.029,0x8b4121],[1.112,1.14,.018,0xf2be55]]){
        g.quad(pt(lo,-w,c),pt(lo,w,c),pt(hi,w,tint(c,1.28)),pt(hi,-w,c));
      }
    }
  }
  function lily(g,r,x,z,k){
    const y=.028+.023*r(),a=r()*TAU,c=blend(0x306e50,0x99b343,r());
    const pt=(x,y,z,c)=>g.point(x,y,z,c,2);
    const o=pt(x,y,z,tint(c,.63));
    for(let j=0;j<=11;j++){
      const t=a+j*(TAU-.36)/11;
      const at=pt(x+k*cos(t),y+.013+.014*r(),z+k*sin(t),tint(c,1.05+.3*r()));
      if(j)g.tri(o,at-1,at);
    }
    if(k<.195||r()<.48)return;
    const color=blend(0xff9f9e,0xfff5d7,r());
    for(let j=0;j<10;j++){
      const u=cos(a+j*2.4)*k,v=sin(a+j*2.4)*k,s=j<6?.54:.32;
      const b=pt(x,y+.04,z,0xeb8291);
      pt(x+.21*u-.135*v,y+.084,z+.21*v+.135*u,color);
      pt(x+s*u,y+(j<6?.11:.14),z+s*v,0xfff6ed);
      pt(x+.21*u+.135*v,y+.075,z+.21*v-.135*u,color);
      g.quad(b,b+1,b+2,b+3);
    }
    g.orb(x,y+.091,z,.044,.03,.044,0xffbb2d,2,5);
  }
  function colony(x,z,pads){
    const plans=plot(x,z);
    for(let j=0;j<23;j++){
      const u=x+(r()-.5)*2.65,v=z+(r()-.5)*2.65,y=bed(u,v);
      if(y<-.64||y>.46)continue;
      if(j<11&&y>-.23&&y<.28){
        const h=.51+.73*r(),seed=r.reserve(2+8*3);
        plans.push(g=>rush(g,sequence(seed),u,y-.055,v,h));
      }
      else if(y>-.093){
        const w=.068+.193*r()**2;
        const c=blend(0x60544a,0xb3a383,r());
        plans.push(g=>g.lathe(u,y-w*.14,v,[[-w*.77,.74*w],[.013,w,w*.74,0,0,.76],[w*.51,w*.66,w*.49,.018,0,1.15],[w*.61,0]],6,c));
      }
    }
    if(!pads)return;
    const used=[];
    for(let j=0;j<38;j++){
      const u=x+(r()-.5)*3.69,v=z+(r()-.5)*3.2,y=bed(u,v),k=.116+.151*r();
      if(y<-.83||y>-.149||used.some(([a,b,w])=>hypot(u-a,v-b)<.96*(w+k)))continue;
      used.push([u,v,k]);
      const seed=r.reserve(3+12*2);
      if(k>=.195&&r()>=.48)r();
      plans.push(g=>lily(g,sequence(seed),u,v,k));
    }
  }
  for(const [x,z] of [[6.82,4.52],[11,6.22],[14.74,9.14],[16,12.35],[-13.3,4.3],[-19.7,.15]])colony(x,z,true);
  for(let j=0;j<610;j++){
    const x=r()*182-91,z=r()*172-86;
    if(abs(bed(x,z))<.34&&abs(x)>21)colony(x,z,j%2===0);
  }
}
