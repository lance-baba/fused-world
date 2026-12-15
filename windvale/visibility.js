// Static surface, mirror and future submerged views each own a selection.
// The attribute arrays are immutable and shared, only indices change.
const passSets=new WeakMap(),tilesByGeometry=new WeakMap();
function tilesFor(g,span){
  if(tilesByGeometry.has(g))return tilesByGeometry.get(g);
  const pos=g.attributes.position.array,idx=g.index.array,frond=g.attributes.frond?.array;
  const paint=g.attributes.paint?.array;
  const tiles=[],byCell=new Map(),owner=new Uint32Array(idx.length/3);
  for(let i=0;i<idx.length;i+=3){
    const k=3*idx[i],key=floor(pos[k]/span)+2048*floor(pos[k+2]/span);
    let a=byCell.get(key);
    if(!a){
      a={id:tiles.length,x:Infinity,y:Infinity,z:Infinity,u:-Infinity,v:-Infinity,w:-Infinity,n:0,pad:.04};
      tiles.push(a);byCell.set(key,a);
    }
    owner[i/3]=a.id;a.n+=3;
    // Include mixed faces that can interpolate through the foliage range.
    if(paint){
      const l=paint[idx[i]*4+3],m=paint[idx[i+1]*4+3],n=paint[idx[i+2]*4+3];
      if(min(l,m,n)<=2.5&&max(l,m,n)>=.5)a.cut=true;
    }
    for(let j=i;j<i+3;j++){
      const h=3*idx[j],x=pos[h],y=pos[h+1],z=pos[h+2];
      a.x=min(a.x,x);a.y=min(a.y,y);a.z=min(a.z,z);
      a.u=max(a.u,x);a.v=max(a.v,y);a.w=max(a.w,z);
      const kind=g.attributes.paint?.array[idx[j]*4+3]||0;
      if(kind>1.5&&kind<2.5||kind>16&&kind<16.5)a.pad=max(a.pad,.71);
      if(kind>10.5&&kind<11.5||kind>18.9&&kind<19.5)a.pad=max(a.pad,1.14);
      if(frond){
        const f=idx[j]*4;
        a.pad=max(a.pad,.71+1.32*Math.sqrt(frond[f]**2+frond[f+1]**2));
      }
    }
  }
  let offset=0;
  const order=new idx.constructor(idx.length);
  for(const a of tiles){
    a.start=a.cursor=offset;offset+=a.n;
    a.x-=a.pad;a.y-=a.pad;a.z-=a.pad;a.u+=a.pad;a.v+=a.pad;a.w+=a.pad;
  }
  for(let i=0;i<idx.length;i+=3){
    const a=tiles[owner[i/3]],j=a.cursor;
    order[j]=idx[i];order[j+1]=idx[i+1];order[j+2]=idx[i+2];a.cursor=j+3;
  }
  for(const a of tiles)a.ids=order.subarray(a.start,a.cursor);
  tilesByGeometry.set(g,tiles);
  return tiles;
}
// Retain a guard band for small camera steps. A plane turning by a
// chord of c moves no point's signed distance by more than c * range.
const guardShift=.33,guardTurn=.041;
function tileZone(a,planes,eye){
  const dx=max(abs(a.x-eye.x),abs(a.u-eye.x));
  const dy=max(abs(a.y-eye.y),abs(a.v-eye.y));
  const dz=max(abs(a.z-eye.z),abs(a.w-eye.z));
  const range=Math.sqrt(dx*dx+dy*dy+dz*dz),slack=guardShift+guardTurn*range;
  let zone=2;
  for(let i=0;i<6;i++){
    const p=planes[i],n=p.normal;
    const d=n.x*(n.x>=0?a.u:a.x)+n.y*(n.y>=0?a.v:a.y)+n.z*(n.z>=0?a.w:a.z)+p.constant;
    if(d < -slack)return 0;
    if(d < .6+.13*range)zone=1;
  }
  return zone;
}
// A hidden centre does not imply a hidden mesh. Look for a complete
// cross-section below the triangular height field. Each section includes
// every ray from the guarded eye box to the expanded tile, even at a turn.
// One metre footprint around the rounded centre. Each interpolated
// triangle in the four cells is above or on this shared lower bound.
function terrainFloor(){
  const map=new Float32Array(256*256);
  for(let z=0;z<256;z++)for(let x=0;x<256;x++){
    const k=(z+64)*grid+x+64;
    let h=Infinity;
    for(let j=k-grid;j<=k+grid;j+=grid)h=min(h,heights[j-1],heights[j],heights[j+1]);
    map[z*256+x]=h>0&&!(x<49&&z>161&&z<184)?h:-100;
  }
  return map;
}
const cuts=[.09,.13,.21,.29,.39,.48,.57,.66,.74,.82,.91];
function hiddenByLand(a,eye){
  if(a.x< -81&&max(a.w,eye.z)>34&&min(a.z,eye.z)<54||a.v<0)return false;
  const y=eye.y+guardShift+.14;
  for(let k=0;k<cuts.length;k++){
    const t=cuts[k],r=(1-t)*guardShift;
    const x=192+(1-t)*eye.x,z=192+(1-t)*eye.z;
    const l=floor(x+a.x*t-r),h=Math.ceil(x+a.u*t+r);
    const b=floor(z+a.z*t-r),w=Math.ceil(z+a.w*t+r);
    if(l<0||h>=grid||b<0||w>=grid||h-l>12||w-b>12)continue;
    const ceiling=(1-t)*y+t*(a.v+.14);
    if(heights[b*grid+l]<=ceiling||heights[w*grid+h]<=ceiling)continue;
    let buried=true;
    check:for(let j=b;j<=w;j++)for(let i=l;i<=h;i++){
      if(heights[j*grid+i]<=ceiling){buried=false;break check}
    }
    if(buried)return true;
  }
  return false;
}
function aboveLand(p){
  // Leave water views, tunnel mouths, and near-ground lenses alone.
  if(p.y<1||abs(p.x)>189||abs(p.z)>189||p.x< -80)return false;
  const x=floor(p.x+192),z=floor(p.z+192);
  for(let j=z-1;j<=z+2;j++)for(let i=x-1;i<=x+2;i++)
    if(p.y<heights[j*grid+i]+guardShift+.21)return false;
  return true;
}
function passSet(scene){
  let set=passSets.get(scene);
  if(!set){
    set={eye:new V(),rotation:new THREE.Quaternion(),lens:new THREE.Matrix4(),vp:new THREE.Matrix4(),last:new THREE.Matrix4(),frustum:new Frustum(),jobs:[],full:false};
    passSets.set(scene,set);
  }
  return set;
}
function changedRange(a,count,start=0){
  a.liveStart=start*a.array.BYTES_PER_ELEMENT;
  a.liveBytes=count*a.array.BYTES_PER_ELEMENT;
  a.clearUpdateRanges();a.addUpdateRange(start,count-start);a.needsUpdate=true;
}
// Collapse independent six-triangle fans. The extrema of the height
// error are at the old centre and two half-edge crossings. Keep every
// tile boundary, shoreline and incomplete fan on the original mesh.
function simplifyLand({data:[xyz,ids]}){
  const count=xyz.length/3,remap=new Uint32Array(count),degree=new Uint8Array(count);
  const key=new Map(),h=i=>xyz[i*3+1],ring=[-513,-1,512,513,1,-512];
  for(let i=0;i<count;i++){
    key.set(xyz[3*i]+512*xyz[3*i+2],i);remap[i]=i;
  }
  for(const id of ids)degree[id]++;
  for(let i=0;i<count;i++){
    const x=xyz[3*i],z=xyz[3*i+2],k=x+512*z,b=h(i);
    if(degree[i]!==6||b<3||x%5===0||z%5===0)continue;
    const r=ring.map(d=>key.get(k+d));
    if(r.some(j=>remap[j]!==j||h(j)<2))continue;
    let best=.13;
    for(let j=0;j<6;j++){
      const y=h(r[j]),H=d=>h(r[(j+d)%6]);
      const error=Math.max(Math.abs(y+H(3)-2*b),Math.abs(y+H(2)-H(1)-b),Math.abs(y+H(4)-H(5)-b));
      if(error<best){best=error;remap[i]=r[j]}
    }
  }
  for(let i=0;i<ids.length;i++)ids[i]=remap[ids[i]];
  postMessage(ids,[ids.buffer]);
}
function prepareLand(src,tiles,g,set){
  let worker,url;
  function stop(){
    worker?.terminate();
    if(url)URL.revokeObjectURL(url);
  }
  try{
    url=URL.createObjectURL(new Blob(['onmessage='+simplifyLand.toString()],{type:'text/javascript'}));
    worker=new Worker(url);
    worker.onerror=e=>{e.preventDefault();stop()};
    worker.onmessage=({data:a})=>{
      stop();
      let n=0;
      for(const t of tiles){
        const start=n;
        for(let i=t.start;i<t.cursor;i+=3){
          const x=a[i],y=a[i+1],z=a[i+2];
          if(x!==y&&x!==z&&y!==z){a[n++]=x;a[n++]=y;a[n++]=z}
        }
        if(n-start<t.n)t.far=a.subarray(start,n);
      }
      g.relief=tiles;set.rebuild=true;
    };
    const ids=new src.index.array.constructor(tiles[0].ids.buffer.slice(0));
    worker.postMessage([src.attributes.position.array,ids],[ids.buffer]);
  }catch{stop()}
}
function partition(scene,mesh,size,land=false){
  const src=mesh.geometry,g=new THREE.BufferGeometry();
  for(const [name,a] of Object.entries(src.attributes))g.setAttribute(name,a);
  const tiles=tilesFor(src,size>=200?24:5);
  const index=new THREE.BufferAttribute(new src.index.array.constructor(src.index.count),1);
  index.setUsage(THREE.DynamicDrawUsage);g.setIndex(index);
  mesh.geometry=g;mesh.frustumCulled=false;
  if(land)prepareLand(src,tiles,g,passSet(scene));
  if(mesh.material===crown){
    g.cuts=tiles.filter(a=>a.cut);
    // Only specialise when all interpolated kinds stay in a supported
    // band. New mixed artwork falls back to the general shader.
    const a=g.attributes.paint.array,ids=src.index.array;
    let eligible=true;
    for(let i=0;i<ids.length&&eligible;i+=3){
      const l=a[ids[i]*4+3],m=a[ids[i+1]*4+3],n=a[ids[i+2]*4+3];
      const lo=min(l,m,n),hi=max(l,m,n);
      eligible=hi<3.49||lo>10.51&&hi<11.49||lo>13.51&&hi<14.49||lo>15.51&&hi<16.49;
    }
    g.opaque=eligible?material('wood'):solid;
  }
  // Keep the interior of the view at the front of the index buffer.
  // Until an interior tile actually leaves, only rewrite the rim. The
  // membership check is exact even after teleports or a lens change.
  const state=new Uint8Array(tiles.length),zone=new Uint8Array(tiles.length);
  let base=0,reset=true;
  passSet(scene).jobs.push((planes,full,eye,terrain)=>{
    let dirty=reset;
    for(let i=0;i<tiles.length;i++){
      const tile=tiles[i],zoneNow=tileZone(tile,planes,eye);
      const z=zone[i]=full?zoneNow||1:zoneNow&&terrain&&hiddenByLand(tile,eye)?0:zoneNow;
      if(tile.far&&z){
        const d=(eye.x-(tile.x+tile.u)*.5)**2+(eye.z-(tile.z+tile.w)*.5)**2;
        const far=d>(tile.low?85:100)**2;
        if(far!==!!tile.low){
          tile.low=far;
          dirty=true;
          if(state[i]===2)reset=true;
        }
      }
      if((z===0)!==(state[i]===0))dirty=true;
      if(!z&&state[i]===2)reset=true;
    }
    if(!dirty)return;
    if(reset){
      base=0;
      for(let i=0;i<tiles.length;i++){
        state[i]=zone[i];
        if(state[i]===2){
          const a=tiles[i],ids=a.low?a.far:a.ids;index.array.set(ids,base);base+=ids.length;
        }
      }
    }
    let n=base;
    for(let i=0;i<tiles.length;i++)if(state[i]!==2){
      state[i]=zone[i]?1:0;
      if(state[i]){
        const a=tiles[i],ids=a.low?a.far:a.ids;index.array.set(ids,n);n+=ids.length;
      }
    }
    g.setDrawRange(0,n);
    const first=reset?0:base;
    if(n>first)changedRange(index,n,first);
    reset=false;
  });
}
// The world coordinates of a wrapped seed are fixed between wrap events.
// Build a conservative list of roots when the player moves, not every time
// the lens pans. The shader still computes the actual height, wind and fade.
function grassList(mesh){
  const g=mesh.geometry,a=g.attributes.sprig,source=a.array.slice(),data=a.array;
  const map=uniforms.landMap.value.image.data,field=uniforms.fieldMap.value.image.data;
  const roots=new Float32Array(data.length),offsets=new Uint32Array(a.count);
  let x,z,n,count,total=0;
  a.setUsage(THREE.DynamicDrawUsage);
  function locate(p){
    x=p.x;z=p.z;n=g.instanceCount;total=0;
    for(let i=0;i<4*n;i+=4){
      const span=source[i+3]<0?12:32;
      const u=floor((x-source[i])/span+.5)*span+source[i];
      const v=floor((z-source[i+1])/span+.5)*span+source[i+1];
      const d2=(x-u)**2+(z-v)**2;
      if(d2>(.494*span+.01)**2)continue;
      // grass uses bilinear level-zero samples. Bound the tallest blade
      // with the four texels of each map and allow for filter quantization.
      const k=4*((floor(v)+192)*grid+floor(u)+192),l=k+4*grid;
      const h=max(map[k+2],map[k+6],map[l+2],map[l+6]);
      if(h<29)continue;
      const b=4*(floor(383.5+v*2)*768+floor(383.5+u*2))+1,c=b+3072;
      const cut=min(field[b],field[b+4],field[c],field[c+4]);
      const height=(.128+.45*source[i+2])*(h/255)*(1-cut/255);
      if(height*(1-sstepGL(.301*span,.494*span,Math.sqrt(d2)-.01))<.030)continue;
      const t=total*4;
      roots[t]=u;roots[t+1]=v;
      roots[t+2]=min(map[k],map[k+4],map[l],map[l+4])*(128/255)-32;
      roots[t+3]=max(map[k],map[k+4],map[l],map[l+4])*(128/255)-31.49;
      offsets[total++]=i;
    }
  }
  return (planes,full,changed)=>{
    const p=uniforms.heroPos.value;
    if(p.x!==x||p.z!==z||g.instanceCount!==n){locate(p);changed=true}
    if(changed){
      count=0;
      if(full){count=n;data.set(source)}
      else outer:for(let i=0;i<total;i++){
        const t=4*i,u=roots[t],v=roots[t+1];
        for(let j=0;j<6;j++){
          const f=planes[j],d=f.normal;
          if(d.x*u+d.z*v+d.y*roots[t+(d.y>0?3:2)]+f.constant< -1.51)continue outer;
        }
        const h=4*count++,k=offsets[i];
        data[h]=source[k];data[h+1]=source[k+1];data[h+2]=source[k+2];data[h+3]=source[k+3];
      }
      if(count)changedRange(a,4*count);
    }
    g.instanceCount=count;
  };
}
function preparePass(stage,camera,full=false){
  const set=passSets.get(stage);
  if(!set||camera.layers.mask!==1)return;
  camera.updateMatrixWorld();
  set.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const changed=set.rebuild||full!==set.full||!set.vp.equals(set.last);
  if(changed){
    set.frustum.setFromProjectionMatrix(set.vp);
    set.last.copy(set.vp);set.full=full;
    if(set.rebuild||set.selected!==full||!set.lens.equals(camera.projectionMatrix)||
      set.eye.distanceToSquared(camera.position)>guardShift**2||
      4*(1-set.rotation.dot(camera.quaternion)**2)>guardTurn**2){
      set.lens.copy(camera.projectionMatrix);set.selected=full;set.rebuild=false;
      set.eye.copy(camera.position);set.rotation.copy(camera.quaternion);
      const terrain=stage===scene&&aboveLand(set.eye);
      for(const job of set.jobs)job(set.frustum.planes,full,set.eye,terrain);
    }
  }
  if(set.meadow)set.meadow(set.frustum.planes,full,changed);
}
// The shader cuts a tapered capsule. Its expanded AABB is conservative
// even if the visibility set is cached. The bounds include branch motion.
function clipsHero(tiles,eye){
  const h=uniforms.heroPos.value,r=1.08;
  const x=min(eye.x,h.x)-r,y=min(eye.y,h.y+1.2)-r,z=min(eye.z,h.z)-r;
  const u=max(eye.x,h.x)+r,v=max(eye.y,h.y+1.2)+r,w=max(eye.z,h.z)+r;
  for(const a of tiles)if(a.u>=x&&a.x<=u&&a.v>=y&&a.y<=v&&a.w>=z&&a.z<=w)return true;
  return false;
}
function renderView(renderer,scene,camera,grass,full=false){
  const g=grass.geometry,n=g.instanceCount;
  g.full=full;preparePass(scene,camera,full);
  try{renderer.render(scene,camera)}finally{g.instanceCount=n}
}
