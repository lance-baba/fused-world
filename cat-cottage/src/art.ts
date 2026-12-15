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
) {
  if (r) return mesh(p, new RoundedBoxGeometry(a, b, d, 2, r), c, x, y, z);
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
const cream = "#fff3d9",
  Cocoa = "#47251e";
const coats = ["#f7983c", "#403846", "#afa7a1"],
  stripes = ["#c85b22", "#302938", "#554c48"];
function face(i: number) {
  const g = new T.SphereGeometry(1, 64, 44),
    a = g.attributes.position;
  for (let j = 0; j < a.count; j++) {
    const u = a.getX(j),
      v = a.getY(j),
      w = a.getZ(j);
    g.attributes.uv.setXY(j, 0.5 + 0.5 * u, 0.5 + 0.5 * v);
    a.setXYZ(j, u * 1.01 * (1 - v * 0.12), v * 0.86, w * 0.82);
  }
  g.computeVertexNormals();
  const map = surface(768, 768, (c) => {
    c.translate(384, 384);
    c.scale(384, -384);
    c.fillStyle = coats[i];
    c.fillRect(-1, -1, 2, 2);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      if (i !== 1) {
        c.fillStyle = stripes[i];
        for (const [x, y, rx, ry, rot] of [
          [0, 0.87, 0.093, 0.48, 0],
          [0.29, 0.93, 0.083, 0.419, -0.13],
          [0.99, 0.21, 0.26, 0.061, 0.24],
          [1, -0.006, 0.24, 0.057, 0.19],
        ]) {
          c.beginPath();
          c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
          c.fill();
        }
      }
      c.fillStyle = cream;
      c.beginPath();
      c.moveTo(-0.01, 0.14);
      c.bezierCurveTo(0.226, 0.12, 0.14, -0.56, 1.1, -0.09);
      c.lineTo(1.1, -1.1);
      c.lineTo(-0.01, -1.1);
      c.fill();
      c.restore();
    }
  });
  return { g, map };
}
function ear(p: Parent, s: number, c: string) {
  const e = group(p, 0.61 * s, 0.46, -0.04);
  function patch(color: string, r: number, z: number) {
    const shape = new T.Shape();
    shape.moveTo(-0.36, 0);
    shape.quadraticCurveTo(-0.44, 0.15, 0.135, 0.585);
    shape.bezierCurveTo(0.35, 0.76, 0.36, 0.56, 0.365, 0.26);
    shape.quadraticCurveTo(0.38, -0.18, 0.265, -0.24);
    shape.lineTo(-0.36, 0);
    const g = new T.ExtrudeGeometry(shape, {
      depth: 0.16,
      bevelThickness: 0.08,
      bevelSize: 0.07,
      bevelSegments: 5,
      curveSegments: 12,
    });
    const m = mesh(e, g, color, 0, 0, z);
    m.scale.set(s * r, r, r);
  }
  patch(c, 1, -0.14);
  patch("#f48b7d", 0.68, 0.016);
  return e;
}
export function cat(parent: Parent, i: number) {
  const coat = coats[i],
    stripe = stripes[i],
    root = group(parent),
    body = group(root);
  const contact = shadow(root, 0, 0.08, 2.9, 2.15, 0.025);
  const tail = group(root, 0.44, 0.22, -0.34);
  const path = (t: number): Point => [
    Math.sin(t * 2.46) * 1.13,
    0.19 * Math.sin(t * 4) + 0.34 * t,
    1.18 * t,
  ];
  const pts = Array.from({ length: 14 }, (_, k) => path(k / 13));
  line(tail, coat, 0.173, ...pts);
  for (const k of [5, 8, 11])
    line(tail, stripe, 0.177, pts[k], path((k + 0.5) / 13), pts[k + 1]);
  ball(tail, cream, ...pts[13], 0.176);
  ball(body, coat, 0, 0.82, 0, 0.735, 0.86, 0.65);
  ball(body, cream, 0, 0.79, 0.29, 0.57, 0.74, 0.47);
  const head = group(body, 0, 1.73, 0.19);
  const { g, map } = face(i);
  mesh(head, g, new T.MeshLambertMaterial({ map }));
  shadow(root, 0, 0.57, 1.78, 0.88, 0.036);
  shadow(root, 1.05, 0.05, 1.63, 1.55, 0.038);
  const eyes: Parent[] = [],
    ears: Parent[] = [],
    arms: Parent[] = [],
    paws: Parent[] = [],
    lids: Parent[] = [];
  for (const s of [-1, 1]) {
    ball(body, coat, s * 0.55, 0.395, -0.004, 0.31, 0.355, 0.46);
    ball(body, cream, s * 0.56, 0.17, 0.294, 0.235, 0.16, 0.28);
    const arm = group(body, s * 0.305, 0.91, 0.42);
    ball(arm, coat, 0, -0.31, 0.156, 0.221, 0.42, 0.24);
    const paw = group(arm, 0, -0.69, 0.32);
    ball(paw, cream, 0, 0, 0, 0.233, 0.207, 0.265);
    for (const d of [-1, 0, 1])
      ball(
        paw,
        cream,
        0.122 * d,
        -0.042,
        0.16 - 0.024 * Math.abs(d),
        0.102,
        0.115,
        0.118,
      );
    ball(paw, "#ffaca2", 0, -0.18, 0.04, 0.115, 0.027, 0.105);
    arms.push(arm);
    paws.push(paw);
    ears.push(ear(head, s, coat));
    shadow(root, 0.305 * s, 0.737, 0.655, 0.663, 0.039);
    const eye = group(head, 0.406 * s, 0.003, 0.752);
    eye.rotation.y = 0.32 * s;
    ball(eye, "#3a221e", 0, 0, 0, 0.151, 0.179, 0.077);
    ball(eye, "#20151a", 0, 0.02, 0.026, 0.132, 0.148, 0.063);
    ball(eye, "#ffffff", -0.048, 0.072, 0.089, 0.044);
    ball(eye, cream, 0.055, -0.062, 0.076, 0.02);
    eyes.push(eye);
    lids.push(
      line(
        head,
        i === 1 ? cream : Cocoa,
        0.032,
        [0.27 * s, 0, 0.8],
        [0.4 * s, 0.065, 0.76],
        [0.522 * s, 0, 0.707],
      ),
    );
    ball(
      head,
      "#ff9582",
      0.594 * s,
      -0.166,
      0.661,
      0.133,
      0.06,
      0.031,
    ).rotation.y = 0.58 * s;
    ball(head, cream, 0.134 * s, -0.167, 0.789, 0.181, 0.132, 0.084);
    line(
      head,
      Cocoa,
      0.016,
      [0, -0.155, 0.876],
      [s * 0.068, -0.218, 0.876],
      [s * 0.138, -0.189, 0.875],
    );
    for (const n of [0, 1])
      line(
        head,
        i === 1 ? cream : "#9b5d41",
        0.009,
        [s * 0.694, -0.2 - n * 0.092, 0.59],
        [s * 0.94, -0.173 - n * 0.155, 0.51],
        [s * 1.155, -0.137 - n * 0.225, 0.44],
      );
  }
  ball(head, "#804238", 0, -0.126, 0.875, 0.083, 0.059, 0.045);
  const tongue = ball(
    head,
    "#ff797c",
    0.035,
    -0.27,
    0.852,
    0.076,
    0.128,
    0.043,
  );
  const hand = group(root, 0, 0.67, 1.65);
  ball(hand, "#ffcab0", 0, 0, 0, 0.36, 0.125, 0.43);
  for (let j = -1; j <= 1; j++)
    ball(hand, "#ffcab0", j * 0.17, 0.03, -0.29, 0.105, 0.096, 0.22);
  const pose = (t: number, a: string, f: number, calm: boolean) => {
    const pulse = Math.sin(f * Math.PI),
      w = Math.min(1, pulse * 1.65);
    const breathe = calm ? 0 : Math.sin(t * 2.6 + i);
    const down = [
      "sleep",
      "sun",
      "tunnel",
      "pin",
      "knead",
      "chin",
      "water",
    ].includes(a)
      ? w
      : 0;
    const lick = a === "lick" || a === "water",
      both = ["hug", "return"].includes(a);
    const raise =
      lick || both || a === "mail" || a === "hide" || a === "mirror";
    body.scale.y = 1 + 0.012 * breathe - down * 0.36;
    head.scale.y = 1 / body.scale.y;
    head.position.y = 1.68 + breathe * 0.017 + down * 0.065;
    head.rotation.x =
      -0.21 +
      down * 0.09 +
      (a === "sleep" || a === "sun" ? 0.33 * w : 0) +
      (lick ? 0.28 * w : 0);
    head.rotation.y =
      (calm ? 0 : 0.085 * Math.sin(t * 1.55 + i)) +
      (a === "mirror" ? Math.sin(f * 11) * 0.6 : 0);
    head.rotation.z =
      (calm ? 0 : 0.046 * Math.sin(t * 2.1 + i)) +
      (a === "mirror"
        ? Math.sin(f * 14) * 0.39
        : lick
          ? -0.135 * w
          : a === "pet"
            ? 0.23 * w
            : 0);
    const shut =
      ([
        "sleep",
        "sun",
        "blink",
        "lick",
        "pet",
        "chin",
        "knead",
        "hug",
      ].includes(a) &&
        w > 0.54) ||
      (!calm && (t + i * 2) % 4.1 < 0.135);
    eyes.forEach((eye, j) => {
      eye.visible = !shut;
      lids[j].visible = shut;
      ears[j].rotation.z =
        (j ? 1 : -1) *
        (0.017 +
          Math.pow(Math.max(0, Math.sin(t * 3.6 + j * 4)), 14) * 0.14 +
          (a === "call" ? Math.sin(f * 17) * 0.38 : 0));
      const stride = a === "welcome" || a === "tunnel";
      arms[j].rotation.x =
        raise && (j === 1 || both) ? -1.57 * w : down * -0.31;
      if (stride)
        arms[j].rotation.x -= Math.sin(f * 6 * Math.PI + j * Math.PI) * 0.29;
      if (a === "pin" && j) arms[j].rotation.x -= 0.46 * w;
      arms[j].position.y =
        0.91 +
        (stride
          ? Math.max(0, Math.sin(f * 6 * Math.PI + j * Math.PI)) * 0.19
          : 0) +
        (a === "knead" ? 0.18 * w * Math.sin(f * 34 + j * Math.PI) : 0);
      arms[j].rotation.z = raise ? (j ? -1 : 1) * w * 0.22 : 0;
    });
    tongue.visible = lick && w > 0.65;
    tongue.scale.y = 0.085 + 0.06 * Math.sin(t * 14);
    hand.visible = ["chin", "return"].includes(a) && w > 0.3;
    tail.rotation.y = calm ? 0 : 0.17 * Math.sin(t * 1.65 + i);
    tail.rotation.z = 0.08 + 0.045 * breathe + (a === "tunnel" ? w * 0.54 : 0);
    contact.scale.x = 1 + down * 0.1;
  };
  root.userData.cat = i;
  return { root, pose, head, paws, tail };
}
