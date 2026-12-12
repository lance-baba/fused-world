def optimize(host,nso,full):
    if not full:
        a=host.index('  function install(bytes){')
        b=host.index("  stage('读取 Bottle Sea",a)
        host=host[:a]+'  function install(bytes){pack.bytes=bytes}\n'+host[b:]
        a=host.index('  const bin = atob(pack.blob);')
        b=host.index('  const [mnx, mny, mnz]',a)
        host=host[:a]+'''  const bytes=pack.bytes;
  pack.bytes=null;
'''+host[b:]
    # Terrain has zero wind weights: skip allocating 11 placeholder floats per vertex,
    # and keep the exact positions in world coordinates as in the combined caster.
    a=host.index('  const cv = casterVertBase;')
    b=host.index('  return {\n    group, material, caster,',a)
    host=host[:a]+'''  const caster=new THREE.BufferGeometry();
  caster.setAttribute('position',new THREE.BufferAttribute(new Float32Array(casterPos),3));
  caster.setIndex(new THREE.BufferAttribute(new Uint32Array(casterIdx),1));
'''+host[b:]
    a=host.index('  { // [GLUE G39]')
    b=host.index("  stage('烘焙原版阴影",a)
    host=host[:a]+'''  trees.casterMesh.userData.staticGeo=island.caster;

'''+host[b:]
    host=host.replace('verts: g.attributes.position.count, tris: g.index.count / 3, resolution:', 'verts: g.attributes.position.count + island.verts, tris: g.index.count / 3 + island.tris, resolution:')
    nso=nso.replace('  depthScene.add(shadowCaster);','''  depthScene.add(shadowCaster);
  const islandDepthMat=new THREE.ShaderMaterial({colorWrite:false,side:THREE.DoubleSide,
    vertexShader:`void main(){gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);}`,
    fragmentShader:`void main(){gl_FragColor=vec4(0.0);}`});
  const staticCaster=new THREE.Mesh(rockMesh.userData.staticGeo,islandDepthMat);
  staticCaster.frustumCulled=false;
  depthScene.add(staticCaster);''')
    nso=nso.replace('      depthMat.dispose();','      depthMat.dispose();islandDepthMat.dispose();')
    return host,nso
