// Cull runs of whole original indexed triangles. Neither tessellation nor
// attributes are regenerated. The order matters for alpha-blended foam.
function makeSurfaceVisibility(ocean,ring,foam,coast) {
  const vp=new THREE.Matrix4(), prev=new THREE.Matrix4(), frustum=new Frustum();
  function prepare(mesh,pad){
    const g=mesh.geometry,pos=g.attributes.position,index=g.index;
    const src=index.array.slice(), dst=index.array, group=6*32;
    const bounds=[], keep=new Uint8Array(Math.ceil(src.length/group)).fill(1);
    // Each group is a contiguous strip on the original plane or annulus.
    const v=new THREE.Vector3();
    for(let start=0;start<src.length;start+=group){
      const box=new Box3(),end=Math.min(start+group,src.length);
      for(let k=start;k<end;k++)box.expandByPoint(v.fromBufferAttribute(pos,src[k]));
      box.expandByScalar(pad);
      bounds.push(box);
    }
    index.setUsage(DynamicDrawUsage);
    return ()=>{
      let dirty=false;
      for(let i=0;i<bounds.length;i++){
        const on=frustum.intersectsBox(bounds[i])?1:0;
        if(keep[i]!==on){keep[i]=on;dirty=true}
      }
      if(!dirty)return;
      let written=0;
      for(let i=0;i<keep.length;){
        if(!keep[i]){i++;continue}
        const start=i*group;
        while(i<keep.length&&keep[i])i++;
        const end=Math.min(src.length,i*group);
        dst.set(src.subarray(start,end),written);written+=end-start;
      }
      g.setDrawRange(0,written);
      index.clearUpdateRanges();
      if(written){ index.addUpdateRange(0,written); index.needsUpdate=true }
    };
  }
  // Keep wide shifts on top of the complete v5 wave and wet sand envelope.
  const jobs=[prepare(ocean,16),prepare(ring,16),prepare(foam,16),prepare(coast,.5)];
  return camera=>{
    camera.updateMatrixWorld();
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(prev.equals(vp))return;
    prev.copy(vp);
    frustum.setFromProjectionMatrix(vp);
    for(const job of jobs)job();
  };
}
