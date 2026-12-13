// Static surface, mirror and future submerged views each own a selection.
// The attribute arrays are immutable and shared, only indices change.
const passSets=new WeakMap(),tilesByGeometry=new WeakMap();
function tilesFor(g,span){
  if(tilesByGeometry.has(g))return tilesByGeometry.get(g);
  const pos=g.attributes.position.array,idx=g.index.array,frond=g.attributes.frond?.array;
  const tiles=[],byCell=new Map(),owner=new Uint32Array(idx.length/3);
  for(let i=0;i<idx.length;i+=3){
    const k=3*idx[i],key=floor(pos[k]/span)+2048*floor(pos[k+2]/span);
    let a=byCell.get(key);
    if(!a){
      a={id:tiles.length,x:Infinity,y:Infinity,z:Infinity,u:-Infinity,v:-Infinity,w:-Infinity,n:0,pad:.91};
      tiles.push(a);byCell.set(key,a);
    }
    owner[i/3]=a.id;a.n+=3;
    for(let j=i;j<i+3;j++){
      const h=3*idx[j],x=pos[h],y=pos[h+1],z=pos[h+2];
      a.x=min(a.x,x);a.y=min(a.y,y);a.z=min(a.z,z);
      a.u=max(a.u,x);a.v=max(a.v,y);a.w=max(a.w,z);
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
const guardShift=.5,guardTurn=.0625;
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
    if(d < .6+.095*range)zone=1;
  }
  return zone;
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
function partition(scene,mesh,size){
  const src=mesh.geometry,g=new THREE.BufferGeometry();
  for(const [name,a] of Object.entries(src.attributes))g.setAttribute(name,a);
  const tiles=tilesFor(src,size>=200?24:5);
  const index=new THREE.BufferAttribute(new src.index.array.constructor(src.index.count),1);
  index.setUsage(THREE.DynamicDrawUsage);g.setIndex(index);
  mesh.geometry=g;mesh.frustumCulled=false;
  // Keep the interior of the view at the front of the index buffer.
  // Until an interior tile actually leaves, only rewrite the rim. The
  // membership check is exact even after teleports or a lens change.
  const state=new Uint8Array(tiles.length),zone=new Uint8Array(tiles.length);
  let base=0,reset=true;
  passSet(scene).jobs.push((planes,full,eye)=>{
    let dirty=reset;
    for(let i=0;i<tiles.length;i++){
      const z=zone[i]=tileZone(tiles[i],planes,eye)||(full?1:0);
      if((z===0)!==(state[i]===0))dirty=true;
      if(!z&&state[i]===2)reset=true;
    }
    if(!dirty)return;
    if(reset){
      base=0;
      for(let i=0;i<tiles.length;i++){
        state[i]=zone[i];
        if(state[i]===2){
          index.array.set(tiles[i].ids,base);base+=tiles[i].n;
        }
      }
    }
    let n=base;
    for(let i=0;i<tiles.length;i++)if(state[i]!==2){
      state[i]=zone[i]?1:0;
      if(state[i]){
        index.array.set(tiles[i].ids,n);n+=tiles[i].n;
      }
    }
    g.setDrawRange(0,n);
    const first=reset?0:base;
    if(n>first)changedRange(index,n,first);
    reset=false;
  });
}
// Wrap the original seeds exactly as the vertex program does. Reject
// wholly faded seeds and bound all remaining tips, including gusts.
function grassList(mesh){
  const g=mesh.geometry,a=g.attributes.sprig,source=a.array.slice(),data=a.array;
  const map=uniforms.landMap.value.image.data;
  let x,z,n,count;
  a.setUsage(THREE.DynamicDrawUsage);
  return (planes,full,changed)=>{
    const p=uniforms.heroPos.value;
    if(changed||p.x!==x||p.z!==z||g.instanceCount!==n){
      x=p.x;z=p.z;n=g.instanceCount;count=0;
      outer:for(let i=0;i<4*n;i+=4){
        if(!full){
          const span=source[i+3]<0?12:32;
          const u=floor((x-source[i])/span+.5)*span+source[i];
          const v=floor((z-source[i+1])/span+.5)*span+source[i+1];
          if((x-u)**2+(z-v)**2>(.494*span+.01)**2)continue;
          // Bilinear land height lies between the four texels, including
          // quantization at the edge of an eight-bit channel.
          const k=4*((floor(v)+192)*grid+floor(u)+192);
          const l=k+4*grid;
          const low=min(map[k],map[k+4],map[l],map[l+4])*.5019607843137255-32;
          const high=max(map[k],map[k+4],map[l],map[l+4])*.5019607843137255-31.49;
          for(let j=0;j<6;j++){
            const f=planes[j],d=f.normal;
            if(d.x*u+d.z*v+d.y*(d.y>0?high:low)+f.constant< -1.51)continue outer;
          }
        }
        const h=4*count++;
        data[h]=source[i];data[h+1]=source[i+1];data[h+2]=source[i+2];data[h+3]=source[i+3];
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
  const changed=full!==set.full||!set.vp.equals(set.last);
  if(changed){
    set.frustum.setFromProjectionMatrix(set.vp);
    set.last.copy(set.vp);set.full=full;
    if(set.selected!==full||!set.lens.equals(camera.projectionMatrix)||
      set.eye.distanceToSquared(camera.position)>guardShift**2||
      4*(1-set.rotation.dot(camera.quaternion)**2)>guardTurn**2){
      set.lens.copy(camera.projectionMatrix);set.selected=full;
      set.eye.copy(camera.position);set.rotation.copy(camera.quaternion);
      for(const job of set.jobs)job(set.frustum.planes,full,set.eye);
    }
  }
  if(set.meadow)set.meadow(set.frustum.planes,full,changed);
}
function renderView(renderer,scene,camera,grass,full=false){
  const g=grass.geometry,n=g.instanceCount;
  preparePass(scene,camera,full);
  try{renderer.render(scene,camera)}finally{g.instanceCount=n}
}
