import { onLanguageChange } from "./locale.ts";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as T from "three/webgpu";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export type Parent = T.Object3D;
export type Point = [number, number, number];
type Paint = string | T.Material;
const materials = new Map<string, T.MeshLambertMaterial>();
export function paint(c: Paint) {
  if (typeof c !== "string") return c;
  if (!materials.has(c))
    materials.set(c, new T.MeshLambertMaterial({ color: c }));
  return materials.get(c)!;
}
export function at<O extends Parent>(
  p: Parent,
  m: O,
  x: number,
  y: number,
  z: number,
) {
  p.add(m);
  m.position.set(x, y, z);
  return m;
}
export function group(p: Parent, x = 0, y = 0, z = 0) {
  return at(p, new T.Group(), x, y, z);
}
export function mesh(
  p: Parent,
  g: T.BufferGeometry,
  c: Paint,
  x = 0,
  y = 0,
  z = 0,
) {
  return at(p, new T.Mesh(g, paint(c)), x, y, z);
}
const sphere = new T.SphereGeometry(1, 24, 16),
  small = new T.SphereGeometry(1, 12, 8),
  cube = new T.BoxGeometry();
export function ball(
  p: Parent,
  c: Paint,
  x: number,
  y: number,
  z: number,
  a: number,
  b = a,
  d = a,
) {
  const m = mesh(p, a > 0.18 ? sphere : small, c, x, y, z);
  m.scale.set(a, b, d);
  return m;
}
export function box(
  p: Parent,
  c: Paint,
  x: number,
  y: number,
  z: number,
  a: number,
  b: number,
  d: number,
  r = 0,
  segments = 2,
) {
  if (r)
    return mesh(p, new RoundedBoxGeometry(a, b, d, segments, r), c, x, y, z);
  const m = mesh(p, cube, c, x, y, z);
  m.scale.set(a, b, d);
  return m;
}
export function rod(
  p: Parent,
  c: Paint,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  b = r,
) {
  return mesh(p, new T.CylinderGeometry(r, b, h, 32), c, x, y, z);
}
export function line(p: Parent, c: Paint, r: number, ...points: Point[]) {
  return mesh(
    p,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map((q) => new T.Vector3(...q))),
      Math.max(6, points.length * 3),
      r,
      7,
    ),
    c,
  );
}
export function surface(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d", { willReadFrequently: true })!);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const shade = new T.MeshBasicMaterial({
  map: surface(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#461e18b0");
    g.addColorStop(0.55, "#63280d55");
    g.addColorStop(1, "#722e0e00");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  }),
  transparent: true,
  depthWrite: false,
});
export function shadow(
  p: Parent,
  x: number,
  z: number,
  w: number,
  d: number,
  y = 0.01,
) {
  const m = mesh(p, new T.PlaneGeometry(w, d), shade, x, y, z);
  m.rotation.x = -Math.PI / 2;
  return m;
}

// Bake only rigid parts in their parent's frame. Preserve separate material
// families so the fur rim, matte paint and unlit glints keep their lighting.
export function batch(g: Parent, recursive = false) {
  const families = new Map<
    string,
    T.Mesh<
      T.BufferGeometry,
      T.MeshLambertMaterial | T.MeshLambertNodeMaterial | T.MeshBasicMaterial
    >[]
  >();
  const visit = (o: T.Object3D) => {
    if (!(o instanceof T.Mesh)) return;
    const m = o.material;
    if (
      !(
        m.isMeshLambertMaterial ||
        m.isMeshLambertNodeMaterial ||
        m.isMeshBasicMaterial
      ) ||
      m.map ||
      m.transparent ||
      m.vertexColors
    )
      return;
    if (!families.has(m.type)) families.set(m.type, []);
    families.get(m.type)!.push(o);
  };
  if (recursive) g.traverse(visit);
  else g.children.forEach(visit);
  g.updateWorldMatrix(true, true);
  const inv = g.matrixWorld.clone().invert();
  for (const pieces of families.values()) {
    if (pieces.length < 2) continue;
    const geometries = pieces.map((o) => {
      const local = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      const geom = (
        o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
      ).applyMatrix4(local);
      const color = new Float32Array(geom.attributes.position.count * 3);
      for (let k = 0; k < color.length; k += 3)
        o.material.color.toArray(color, k);
      geom.setAttribute("color", new T.BufferAttribute(color, 3));
      o.removeFromParent();
      return geom;
    });
    const material = pieces[0].material.clone();
    material.color.set(0xffffff);
    material.vertexColors = true;
    mesh(g, mergeGeometries(geometries), material);
  }
}

export function signSurface(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const texture = surface(w, h, draw);
  const detach = onLanguageChange(() => {
    draw(texture.image.getContext("2d")!);
    texture.needsUpdate = true;
  });
  texture.addEventListener("dispose", detach);
  return texture;
}
