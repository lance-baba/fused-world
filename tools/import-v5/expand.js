// Opt-in only. The original v5 camera set, materials and placements remain intact.
function makePort(island) {
  const town=originalTown(),group=new THREE.Group(),boats=[];
  const shared=island.material.uniforms;
  const material=new THREE.ShaderMaterial({
    uniforms:shared, side:THREE.DoubleSide,
    vertexShader:`
      varying vec3 vLocal,vWorld,vNrm,vTint;
      varying vec2 vUV,vWear;
      varying float vKind;
      attribute vec3 tint;
      attribute vec2 wear;
      attribute float kind;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.0);
        vWorld=world.xyz;
        vLocal=(vWorld-vec3(0.,0.,-150.))*4.;
        vTint=tint;vWear=wear;vUV=uv;vKind=kind;
        vNrm=normalize(mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:ATMO_GLSL_COMMON + PBR_SUN_SHADOW_GLSL +
      BOTTLE_ROCK_GLSL.slice(0,BOTTLE_ROCK_GLSL.indexOf('float sdBox2r')) + TOWN_SHADE + `
      varying vec3 vTint;
      varying vec2 vUV,vWear;
      varying float vKind;
      void main(){
        vec3 lit=builtShade(vLocal,vNrm,vTint,vKind,vUV,vWear,u_camLocal,
          normalize(u_lightDir),u_sunColor*u_sunIntensity*.72,
          u_zenith,u_horizonAway,u_glow*u_glowStrength,1.-smoothstep(.01,.42,u_lightDir.y),
          u_fogDensity,u_hemiSky*u_hemiIntensity,u_hemiGround*u_hemiIntensity);
        gl_FragColor=vec4(lit,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  function add(src){
    const geo=new THREE.BufferGeometry();
    for(const name of ['position','normal','color','kind','wear','uv']){
      const size=name==='kind'?1:name==='wear'||name==='uv'?2:3;
      geo.setAttribute(name==='color'?'tint':name,new THREE.BufferAttribute(src[name],size));
    }
    geo.setIndex(new THREE.BufferAttribute(src.index,1));
    geo.computeBoundingSphere();
    const mesh=new THREE.Mesh(geo,material);
    group.add(mesh);return mesh;
  }
  const village=add(town);
  for(const b of town.boats)boats.push({mesh:add(b),x:b.x,z:b.z,i:b.i,yaw:b.yaw});
  group.position.copy(BOTTLE_ISLAND_OFFSET);group.scale.setScalar(BOTTLE_ISLAND_SCALE);
  // Building shadows share the same sunlight, depth map and filtering as the v5 cliff.
  const depth=new THREE.ShaderMaterial({colorWrite:false,side:THREE.DoubleSide,
    vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'void main(){gl_FragColor=vec4(0.);}'});
  const caster=new THREE.Mesh(village.geometry,depth);
  caster.scale.copy(group.scale);caster.position.copy(group.position);
  return {group,caster,update(t){
    for(const {mesh,x,z,i,yaw} of boats){
      const phase=i*1.7;
      mesh.position.set(x,(Math.sin(t*1.5+phase)*.16+Math.sin(t*2.3+phase*2)*.07)*.35*1.6,z);
      mesh.rotation.set(Math.sin(t*1.15+phase)*.08*.35,yaw+Math.sin(t*.31+i)*.06,Math.sin(t*.9+phase*1.3)*.06*.35,'YXZ');
    }
  }};
}

// Distant silhouette of the supplied SDF, with its own normals, AO and sky data.
// Only used for added outlying islands. Main island remains full resolution.
function distantRock(island){
  const points=[],normals=[],ao=[],sky=[],ids=[],cells=new Map();
  for(const mesh of island.group.children){
    const g=mesh.geometry,a=g.attributes,p=a.position.array,n=a.normal.array;
    const remap=new Uint32Array(a.position.count);
    for(let i=0;i<remap.length;i++){
      const x=p[3*i],y=p[3*i+1],z=p[3*i+2];
      const key=Math.floor(x/11)+128*Math.floor(z/11)+16384*Math.floor(y/8);
      if(!cells.has(key)){
        const k=ao.length;cells.set(key,k);
        points.push(x,y,z);normals.push(n[3*i],n[3*i+1],n[3*i+2]);
        ao.push(a.ao.array[i]);sky.push(a.sky.array[i]);
      }
      remap[i]=cells.get(key);
    }
    const src=g.index.array;
    for(let i=0;i<src.length;i+=3){
      const x=remap[src[i]],y=remap[src[i+1]],z=remap[src[i+2]];
      if(x!==y&&x!==z&&y!==z)ids.push(x,y,z);
    }
  }
  const g=new THREE.BufferGeometry();
  for(const [name,data,m] of [['position',points,3],['normal',normals,3],['ao',ao,1],['sky',sky,1]]){
    g.setAttribute(name,new THREE.Float32BufferAttribute(data,m));
  }
  g.setIndex(ids);g.computeBoundingSphere();return g;
}
function makeOutliers(island){
  const group=new THREE.Group(),proxy=distantRock(island),source=island.material;
  const layout=[
    [-375,-318,.31,1.1],[-542,-490,.17,-.7],[-185,-631,.29,2.6],[98,-785,.43,-1.1],
    [414,-506,.24,-2.4],[660,-668,.17,.88],[875,-381,.36,-1.4],[1035,-671,.21,2.3],
    [624,-1070,.31,-1.2],[-887,-928,.35,1.46],[-974,-561,.18,1.21],[-911,-200,.21,.9],
    [807,-1361,.48,1.04],[-647,-1462,.34,.4],[-290,-1790,.49,.2],[370,-1907,.28,1.79],
    [1026,-2005,.27,-1.45],[-1017,-1982,.42,2.4],[-118,-2129,.28,-1.43],[180,-1268,.35,-2.6]
  ];
  const active=layout.map(([x,z,s,yaw])=>{
    const mat=new THREE.ShaderMaterial({vertexShader:source.vertexShader,fragmentShader:source.fragmentShader,
      side:THREE.DoubleSide,uniforms:{...source.uniforms,u_camLocal:{value:new THREE.Vector3()},u_lightDir:{value:new THREE.Vector3()}}});
    const root=new THREE.Group(),far=new THREE.Mesh(proxy,mat),near=new THREE.Group();
    root.position.set(x,-.36,z);root.scale.setScalar(s);root.rotation.y=yaw;
    for(const m of island.group.children)near.add(new THREE.Mesh(m.geometry,mat));
    root.add(far);root.add(near);group.add(root);root.updateMatrixWorld(true);
    const inv=root.matrixWorld.clone().invert();
    return {root,far,near,mat,inv,s}
  });
  return {group,update(camera){
    for(const {root,far,near,mat,inv,s} of active){
      const distance=root.position.distanceTo(camera.position);
      near.visible=distance<745*s;
      far.visible=!near.visible;
      mat.uniforms.u_camLocal.value.copy(camera.position).applyMatrix4(inv);
      mat.uniforms.u_lightDir.value.copy(ATMO.u.lightDir.value).transformDirection(inv);
    }
  }};
}
function setupExpansion({scene,island,trees,rockShadow,syncShadowEnabled,orbit}){
  const byId=id=>document.getElementById(id);
  let port,outer;
  const state={town:false,wide:false};
  function town(on){
    if(on&&!port){
      port=makePort(island);
      scene.add(port.group);
      trees.casterMesh.userData.extra=port.caster;
      rockShadow.getCompileSpecs()[0].scene.add(port.caster);
    }
    state.town=on;
    if(port){port.group.visible=on;port.caster.visible=on}
    byId('withTown').checked=on;
    rockShadow.bake();syncShadowEnabled();
  }
  function wide(on){
    if(on&&!outer){outer=makeOutliers(island);scene.add(outer.group)}
    if(outer)outer.group.visible=on;
    state.wide=on;byId('withSea').checked=on;
    orbit.state.extended=on;
    if(!on)orbit.setView('panorama');
  }
  const guard=fn=>{
    try{fn()}catch(e){byId('extraNote').textContent=e.message;console.error(e)}
  };
  byId('withTown').onchange=e=>guard(()=>town(e.target.checked));
  byId('withSea').onchange=e=>guard(()=>wide(e.target.checked));
  document.querySelectorAll('[data-visit]').forEach(b=>b.onclick=()=>guard(()=>{
    const place=b.dataset.visit;
    if(place==='port'||place==='beacon'){if(!state.town)town(true)}
    else if(!state.wide)wide(true);
    orbit.setView(place)
  }));
  byId('restoreV5').onclick=()=>{
    if(state.town)town(false);if(state.wide)wide(false);orbit.setView('panorama')
  };
  return {town,wide,state,update(camera,t){
    if(state.town){port.group.visible=camera.position.distanceTo(BOTTLE_ISLAND_OFFSET)<490;port.update(t)}
    if(state.wide)outer.update(camera)
  }};
}
