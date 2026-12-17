import * as T from "three/webgpu";
import { mesh, type Parent } from "./art.ts";

// Cross sections from the rump to the atlas joint. Each holds height,
// half-width, front-to-back radius and the sagittal centre in body space.
const contour = [
  [0.105, 0.06, 0.05, -0.12],
  [0.19, 0.36, 0.43, -0.13],
  [0.44, 0.494, 0.61, -0.13],
  [0.77, 0.555, 0.708, -0.062],
  [1.02, 0.607, 0.702, 0.023],
  [1.305, 0.63, 0.699, 0.091],
  [1.52, 0.576, 0.663, 0.128],
  [1.78, 0.464, 0.535, 0.159],
  [2.07, 0.407, 0.408, 0.196],
  [2.28, 0.13, 0.13, 0.199],
];
export function torso(p: Parent, material: T.Material) {
  const sections = new T.CatmullRomCurve3(
    contour.map(([h, rx, rz]) => new T.Vector3(h, rx, rz)),
    false,
    "catmullrom",
  );
  const g = new T.PlaneGeometry(1, 1, 64, 40),
    a = g.attributes.position;
  for (let row = 0; row <= 40; row++) {
    const q = (1 - row / 40) * (contour.length - 1),
      k = Math.min(contour.length - 2, Math.floor(q));
    const { x: h, y: rx, z: rz } = sections.getPoint(1 - row / 40);
    const offset = T.MathUtils.lerp(contour[k][3], contour[k + 1][3], q - k);
    for (let j = 0; j <= 64; j++) {
      const angle = (j / 32 - 1) * Math.PI,
        index = row * 65 + j;
      a.setXYZ(index, rx * Math.sin(angle), h, offset + rz * Math.cos(angle));
      g.attributes.uv.setXY(index, j / 64, h / 2.3);
    }
  }
  g.computeVertexNormals();
  const chest = mesh(p, g, material);
  chest.name = "torso";
}
// A single skin from shoulder to wrist. Use a transported frame to keep
// the stripe direction continuous as the paw turns inward to wash the face.
export function foreleg(arm: Parent, mat: T.Material) {
  const n = 24,
    rings = 18;
  const g = new T.PlaneGeometry(1, 1, rings, n);
  const a = g.attributes.position;
  const leg = mesh(arm, g, mat);
  leg.name = "foreleg";
  const path = new T.CatmullRomCurve3(
    [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()],
    false,
    "catmullrom",
    0.35,
  );
  const tangent = new T.Vector3(),
    right = new T.Vector3(),
    front = new T.Vector3(),
    point = new T.Vector3();
  return (elbow: T.Vector3, paw: T.Vector3) => {
    path.points[0].set(0, 0.21, -0.075);
    path.points[1].set(0, -0.077, 0.017);
    path.points[2].copy(elbow);
    path.points[3].copy(paw);
    right.set(1, 0, 0);
    for (let j = 0; j <= n; j++) {
      const f = j / n;
      path.getPoint(f, point);
      path.getTangent(f, tangent);
      front.crossVectors(tangent, right).normalize();
      right.crossVectors(front, tangent).normalize();
      const radius =
        (0.124 + 0.092 * Math.exp(-9 * (f - 0.3) ** 2) + 0.011 * f) *
        Math.sqrt(Math.min(1, f * 4.2));
      for (let k = 0; k <= rings; k++) {
        const angle = 2 * Math.PI * (k / rings - 0.5);
        const x = Math.sin(angle) * radius,
          z = Math.cos(angle) * radius;
        const index = j * (rings + 1) + k;
        a.setXYZ(
          index,
          point.x + right.x * x + front.x * z,
          point.y + right.y * x + front.y * z,
          point.z + right.z * x + front.z * z,
        );
      }
    }
    a.needsUpdate = true;
    g.computeVertexNormals();
    g.computeBoundingSphere();
  };
}
