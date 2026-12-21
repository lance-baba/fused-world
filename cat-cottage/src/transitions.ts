import * as T from "three/webgpu";

// Independent transition state per animal. Both the root height and the
// palette must use the same interpolation, including interrupted actions.
export function transitions(geo: T.BufferGeometry) {
  // Blend the old skin palette into the next action in joint space.
  const base: T.Matrix4[] = [],
    last: T.Matrix4[] = [];
  const pos = new T.Vector3(),
    q = new T.Quaternion(),
    size = new T.Vector3();
  const other = new T.Vector3(),
    rot = new T.Quaternion(),
    s = new T.Vector3();
  // Rotate around the weighted bind-space centre of each skin region.
  // Rotation about the mesh origin can sweep paws or tail through a seat.

  const { position, skinIndex, skinWeight } = geo.attributes;
  const pivots: T.Vector3[] = [],
    weights: number[] = [];
  const v = new T.Vector3(),
    offset = new T.Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    for (let k = 0; k < 4; k++) {
      const n = skinIndex.getComponent(i, k),
        w = skinWeight.getComponent(i, k);
      if (!w) continue;
      (pivots[n] ??= new T.Vector3()).addScaledVector(v, w);
      weights[n] = (weights[n] ?? 0) + w;
    }
  }
  pivots.forEach((p, i) => p.divideScalar(weights[i]));
  let previous = "",
    start = 0,
    baseY = 0,
    lastY = 0,
    owner: object | undefined;

  return (
    c: object,
    gait: string,
    t: number,
    duration: number,
    bones: T.Matrix4[],
    height: number,
  ) => {
    if (owner !== c) {
      owner = c;
      previous = gait;
      start = -1;
    }
    if (previous !== gait) {
      start = t;
      baseY = lastY;
      previous = gait;
      last.forEach((m, i) => (base[i] ??= new T.Matrix4()).copy(m));
    }
    const u = T.MathUtils.clamp((t - start) / duration, 0, 1);
    const blend = u * u * (3 - 2 * u);
    for (let i = 0; i < bones.length; i++) {
      const m = bones[i];
      if (blend < 1 && base[i]) {
        base[i].decompose(pos, q, size);
        m.decompose(other, rot, s);
        const pivot = pivots[i];
        if (pivot) {
          pos.copy(pivot).applyMatrix4(base[i]);
          other.copy(pivot).applyMatrix4(m);
        }
        q.slerp(rot, blend);
        size.lerp(s, blend);
        pos.lerp(other, blend);
        if (pivot)
          pos.sub(offset.copy(pivot).multiply(size).applyQuaternion(q));
        m.compose(pos, q, size);
      }
      (last[i] ??= new T.Matrix4()).copy(m);
    }

    lastY = T.MathUtils.lerp(baseY, height, blend);
    return lastY;
  };
}
