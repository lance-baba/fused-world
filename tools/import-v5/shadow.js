  // Compute the dirty part of the *same* depth map. Static island and tree
  // draws share the original light camera. Invalidate all on light changes.
  const oldLightMatrix=new THREE.Matrix4();
  let oldSize=0, oldExtra=false;
  const moving=rockMesh.userData.dynamicBounds;
  function shadowRegion() {
    const extra=!!rockMesh.userData.extra?.visible;
    if(!moving || currentRes!==oldSize || !oldLightMatrix.equals(shadowMatrix) || oldExtra!==extra){
      oldLightMatrix.copy(shadowMatrix);oldSize=currentRes;oldExtra=extra;
      target.scissorTest=false;
      return;
    }
    // The only time-varying shadow positions at a fixed TOD are tree crowns.
    const projected=moving.clone().applyMatrix4(shadowMatrix);
    const lo=v=>Math.max(0,Math.floor((v+1)*.5*currentRes)-3);
    const hi=v=>Math.min(currentRes,Math.ceil((v+1)*.5*currentRes)+3);
    const x=lo(projected.min.x), y=lo(projected.min.y);
    target.scissor.set(x,y,Math.max(0,hi(projected.max.x)-x),Math.max(0,hi(projected.max.y)-y));
    target.scissorTest=true;
  }
