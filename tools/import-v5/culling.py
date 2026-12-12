"""Replace only the v5 main-camera instance submission. Never filter shadow data."""
CULL = r"""
// Compact v5's world-space vegetation in place for the main camera, retaining
// input order, the same shader inputs, and the original object-level sort bounds.
// The independent RockShadowPass geometry still includes all off-screen casters.
function makeVegetationCull(grassGroup, treesGroup, bakedGroup) {
  const jobs = [], frustum = new Frustum(), vp = new THREE.Matrix4(), prev = new THREE.Matrix4();
  let previousPixel = -1;
  function batch(meshes, sources, bounds, ribbon = 0) {
    // Save immutable inputs. The work buffers keep full capacity even if empty.
    const entries = sources.map(a => {
      a.setUsage(THREE.DynamicDrawUsage);
      return [a, a.array.slice()];
    });
    const n = bounds.length, keep = new Uint8Array(n).fill(1);
    jobs.push((eye, pixel) => {
      let changed = false, count = 0;
      for (let i = 0; i < n; ++i) {
        const s = bounds[i], r = s.radius;
        if (ribbon) s.radius += ribbon * pixel * Math.max(.05, eye.distanceTo(s.center) + r);
        const inside = frustum.intersectsSphere(s) ? 1 : 0;
        s.radius = r;
        if (keep[i] !== inside) { changed = true; keep[i] = inside; }
        count += inside;
      }
      if (!changed) return;
      for (const m of meshes) {
        if (m.isInstancedMesh) m.count = count;
        else m.geometry.instanceCount = count;
      }
      if (!count) return;
      for (const [attr, src] of entries) {
        const out = attr.array, step = attr.itemSize;
        let dest = 0;
        for (let i = 0; i < n; ++i) if (keep[i]) {
          for (let k = 0; k < step; ++k) out[dest++] = src[i*step+k];
        }
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, dest);
        attr.needsUpdate = true;
      }
    });
  }
  const byBase = new Map();
  for (const mesh of grassGroup.children) {
    const base = mesh.geometry.attributes.iBase;
    if (!base) continue;
    if (!byBase.has(base)) byBase.set(base, []);
    byBase.get(base).push(mesh);
  }
  for (const [base, meshes] of byBase) {
    // Stems and heads may share an instance buffer. Keep the union of their bounds.
    const a = meshes[0].geometry.attributes;
    let h = 0, r = 0, ribbon = 0;
    for (let i = 0; i < base.count; ++i) h = Math.max(h, a.iData1.getY(i));
    for (const m of meshes) {
      const {position:p, aTan:t, aBlade:b} = m.geometry.attributes;
      for (let i = 0; i < p.count; ++i) {
        const step2 = b.getY(i)**2, part = b.getZ(i), head = part > 1.5 && part < 2.5;
        const half = head ? Math.hypot(t.getX(i),t.getY(i)) : Math.abs(b.getX(i));
        // Conservative sums of local stretch, slump, bend, flutter, sag and width.
        const local = Math.hypot(1.16*p.getX(i), h*p.getY(i), 1.16*p.getZ(i));
        r = Math.max(r, local + (.897*h+.0216)*step2 + .067*h*step2*step2 + half + .03);
        ribbon = Math.max(ribbon, part < .5 ? 1 : half / (head ? .012 : .016));
      }
    }
    const spheres = Array.from({length:base.count}, (_,i) =>
      new Sphere(new THREE.Vector3().fromBufferAttribute(base, i), r));
    batch(meshes, Object.values(a).filter(x => x.isInstancedBufferAttribute), spheres, ribbon);
  }
  const mat = new THREE.Matrix4();
  for (const group of [treesGroup, bakedGroup]) for (const m of group.children) {
    if (!m.isInstancedMesh) continue;
    m.computeBoundingSphere(); // compute once, with all original instance matrices
    const a = m.geometry.attributes, u = m.material.uniforms;
    let extra = 0;
    if (a._WIND) {
      // Upper bound on the three terms in bakedWindOffset, gust <= 1.
      const w = a._WIND, o = a._WIND_ORIGIN, p = a.position, resp = u.uResp.value;
      for (let i = 0; i < w.count; ++i) {
        const len = Math.hypot(p.getX(i)-o.getX(i),p.getY(i)-o.getY(i),p.getZ(i)-o.getZ(i));
        const tree = .15*Math.abs(resp.x*w.getX(i)) + .13*Math.abs(resp.y*w.getY(i));
        const leaf = w.getZ(i) < 0 ? .35 : .2*Math.abs(resp.z);
        extra = Math.max(extra, (tree*u.uWindHeight.value + leaf*len*Math.abs(w.getZ(i))) * Math.abs(u.uWindStrength.value));
      }
    } else if (a.iH && a.aData) {
      const d = a.aData;
      for (let i = 0; i < d.count; ++i) extra = Math.max(extra, .085*Math.abs(d.getY(i)*(1-d.getW(i))));
    } else continue;
    const spheres = Array.from({length:m.count}, (_,i) => {
      m.getMatrixAt(i, mat);
      const s = m.geometry.boundingSphere.clone().applyMatrix4(mat);
      s.radius += .04 + extra + (a.iH ? .012*a.iH.getX(i) : 0);
      return s;
    });
    batch([m], [m.instanceMatrix, ...Object.values(a).filter(x=>x.isInstancedBufferAttribute)], spheres);
  }
  return camera => {
    camera.updateMatrixWorld();
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const pixel = grassGroup.children[0]?.material.uniforms.u_pixelK.value || 0;
    if (pixel === previousPixel && prev.equals(vp)) return;
    previousPixel = pixel;
    prev.copy(vp);
    frustum.setFromProjectionMatrix(vp);
    for (const run of jobs) run(camera.position, pixel);
  };
}
"""

def patch(host: str) -> str:
    start = '  const clock = new THREE.Clock();'
    draw = '    renderer.render(scene, camera);'
    if host.count(start)!=1 or host.count(draw)!=1:
        raise ValueError('Unexpected v5 main loop')
    return CULL + host.replace(start, '  const updateVegetationVisibility = makeVegetationCull(grass.group, trees.group, baked.group);\n' + start).replace(draw, '    updateVegetationVisibility(camera);\n' + draw)
