import * as T from "three/webgpu";
import { color, normalView } from "three/tsl";
import {
  batch,
  group,
  mesh,
  ball,
  surface,
  line,
  shadow,
  type Parent,
} from "./art.ts";
import { eyeOpen, profiles, sample } from "./acting.ts";

const milk = "#fff4e4",
  cocoa = "#4c2521",
  pearl = new T.MeshBasicMaterial({ color: "#fffcf5" });
const plushes = new Map<string, T.MeshLambertNodeMaterial>();
function plush(tint: string, map?: T.Texture) {
  if (!map && plushes.has(tint)) return plushes.get(tint)!;
  const m = new T.MeshLambertNodeMaterial({ color: tint, map: map ?? null });
  // Warm grazing light along the fur. Fade it out towards the underside.
  const rim = normalView.z
    .clamp(0, 1)
    .oneMinus()
    .pow(3)
    .mul(normalView.y.add(1).mul(0.26));
  m.emissiveNode = color("#ffd89c").mul(rim);
  if (!map) plushes.set(tint, m);
  return m;
}
// Paint the tabby mask under a second pass of directional fur. The fibres
// borrow pigment from their roots so the edges of markings break up naturally.
function comb(c: CanvasRenderingContext2D, face: boolean, seed: number) {
  const n = c.canvas?.width;
  if (!n) return;
  const image = c.getImageData(0, 0, n, n),
    src = image.data.slice();
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let j = 0; j < n * n * 0.46; j++) {
    const u = Math.floor(rand() * n),
      v = Math.floor(rand() * n),
      x = (2 * u) / n - 1,
      y = 1 - (2 * v) / n;
    const a = face
      ? Math.atan2(0.22 - y - 0.48 * Math.abs(x), x * 1.6)
      : 1.57 + 0.31 * Math.sin(5 * x);
    const angle = a + (rand() - 0.5) * 0.42;
    const dx = Math.cos(angle),
      dy = Math.sin(angle);
    const brightness = (rand() - 0.49) * 67;
    const length = 4 + rand() * n * 0.033;
    const root = 4 * (v * n + u);
    for (let k = 0; k < length; k++) {
      const xx = Math.round(u + dx * k),
        yy = Math.round(v + dy * k);
      if (xx < 0 || xx >= n || yy < 0 || yy >= n) break;
      const offset = 4 * (yy * n + xx);
      const strength = 0.74 * (1 - k / length);
      for (let l = 0; l < 3; l++)
        image.data[offset + l] +=
          (src[root + l] + brightness - image.data[offset + l]) * strength;
    }
  }
  c.putImageData(image, 0, 0);
}
function furMap(i: number) {
  const { coat, stripe } = profiles[i];
  return surface(640, 640, (c) => {
    c.translate(320, 320);
    c.scale(320, -320);
    c.fillStyle = coat;
    c.fillRect(-1, -1, 2, 2);
    const shade = (
      x: number,
      y: number,
      w: number,
      h: number,
      tint: string,
    ) => {
      c.save();
      c.translate(x, y);
      c.scale(w, h);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, tint);
      g.addColorStop(1, tint.slice(0, 7) + "00");
      c.fillStyle = g;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    };
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      shade(0.42, 0.24, 0.48, 0.39, "#ffedc478");
      shade(0.52, 0.047, 0.36, 0.236, "#421d14b0");
      shade(0.42, -0.147, 0.232, 0.076, "#fff9dddf");
      shade(0.39, 0.26, 0.21, 0.053, "#fff9ddcc");
      if (i !== 1) {
        c.fillStyle = stripe;
        const stroke = (
          x: number,
          y: number,
          dx: number,
          dy: number,
          w: number,
          sag: number,
        ) => {
          c.beginPath();
          c.moveTo(x, y);
          c.quadraticCurveTo(
            x + dx * 0.45 - w,
            y + dy * 0.54 + sag,
            x + dx,
            y + dy,
          );
          c.quadraticCurveTo(x + dx * 0.49 + w, y + dy * 0.51 - sag, x, y);
          c.fill();
        };
        stroke(0.085, 1.13, -0.033, -0.85, 0.094, 0.018);
        stroke(0.29, 1.06, -0.108, -0.78, 0.096, 0.087);
        stroke(0.182, 0.276, 0.243, 0.322, 0.053, 0.008);
        stroke(0.65, 0.912, -0.329, -0.47, 0.071, 0.008);
        stroke(1.075, 0.557, -0.474, -0.4, 0.065, 0.008);
        stroke(1.16, 0.227, -0.6, -0.186, 0.09, 0.029);
        stroke(1.1, 0.082, -0.611, -0.28, 0.088, 0.028);
        stroke(1.04, -0.169, -0.51, -0.147, 0.042, 0.062);
      }
      c.fillStyle = milk;
      c.beginPath();
      c.moveTo(-0.02, i === 1 ? 0.351 : -0.129);
      c.bezierCurveTo(0.144, 0.018, 0.091, -0.249, 0.33, -0.31);
      c.bezierCurveTo(0.548, -0.419, 0.823, -0.423, 1.1, -0.192);
      c.lineTo(1.08, -1.05);
      c.lineTo(-0.02, -1.05);
      c.fill();
      shade(0.205, -0.24, 0.081, 0.205, "#5727196c");
      shade(0.11, -0.078, 0.172, 0.376, "#ffe5bd65");
      c.restore();
    }
    shade(0, -0.92, 0.93, 0.435, "#7d543695");
    comb(c, true, 91 + i);
  });
}
function pelt(i: number, white: boolean) {
  const { coat, stripe } = profiles[i];
  return plush(
    "#ffffff",
    surface(320, 320, (c) => {
      c.fillStyle = white ? milk : coat;
      c.fillRect(0, 0, 320, 320);
      if (!white && i !== 1) {
        c.fillStyle = stripe + "89";
        for (let j = 0; j < 6; j++) {
          const y = 26 + 46 * j;
          c.beginPath();
          c.moveTo(-5, y);
          c.quadraticCurveTo(120, y + 41, 256, y + 13);
          c.quadraticCurveTo(120, y + 58, -5, y + 16);
          c.fill();
          c.beginPath();
          c.moveTo(324, y - 6);
          c.quadraticCurveTo(257, y + 18, 188, y + 14);
          c.quadraticCurveTo(251, y + 32, 324, y + 9);
          c.fill();
        }
      }
      comb(c, false, 74 + i);
    }),
  );
}
function skull(head: Parent, i: number) {
  const g = new T.SphereGeometry(1, 72, 48),
    a = g.attributes.position;
  for (let j = 0; j < a.count; j++) {
    const u = a.getX(j),
      v = a.getY(j),
      w = a.getZ(j);
    const cheek =
      1 -
      0.35 * Math.max(0, -v - 0.16) +
      0.035 * Math.exp(-24 * (v + 0.09) ** 2);
    g.attributes.uv.setXY(j, 0.5 + 0.5 * u, 0.5 + 0.5 * v);
    a.setXYZ(
      j,
      u * cheek,
      v * 0.895,
      w * 0.843 * (1 - 0.055 * v) +
        Math.max(0, w) * 0.16 * Math.exp(-17 * (v + 0.34) ** 2 - 21 * u * u),
    );
  }
  g.computeVertexNormals();
  const fabric = plush("#ffffff", furMap(i));
  mesh(head, g, fabric);
  // Short tapered tufts around the silhouette. Sample the same pigment
  // and normal as the nearest vertex on the skull, including the chin.
  const positions = [],
    normals = [],
    uv = [];
  let seed = 38 + i;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 2600; k++) {
    const t = random() * 2 * Math.PI,
      z = random() * 0.84 - 0.26,
      d = Math.sqrt(1 - z * z);
    const x = Math.sin(t) * d,
      y = Math.cos(t) * d;
    const normal = new T.Vector3(x, y, z).normalize();
    const width = 0.006 + random() * 0.014;
    const length = 0.009 + random() * 0.027;
    const cheek =
      1 -
      0.35 * Math.max(0, -y - 0.16) +
      0.035 * Math.exp(-24 * (y + 0.09) ** 2);
    for (const side of [-1, 1, 0]) {
      const l = side ? -0.013 : length;
      positions.push(
        x * (cheek + l) + side * width * y,
        y * (0.895 + l) -
          side * width * x -
          (side ? 0 : length * 0.63 * Math.abs(x)),
        z * (0.843 * (1 - 0.048 * y) + l),
      );
      normals.push(normal.x, normal.y, normal.z);
      uv.push(0.5 + x * 0.5, 0.5 + y * 0.5);
    }
  }
  const fluff = new T.BufferGeometry();
  fluff.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  fluff.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  fluff.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const edge = fabric.clone();
  edge.side = T.DoubleSide;
  mesh(head, fluff, edge);
}
function ear(p: Parent, s: number, i: number) {
  const e = group(p, 0.615 * s, 0.524, -0.16);
  const shape = new T.Shape();
  shape.moveTo(-0.38, 0);
  shape.quadraticCurveTo(-0.45, 0.134, 0.117, 0.58);
  shape.bezierCurveTo(0.338, 0.933, 0.361, 0.674, 0.387, 0.23);
  shape.quadraticCurveTo(0.39, -0.244, 0.239, -0.28);
  shape.lineTo(-0.38, 0);
  const g = new T.ExtrudeGeometry(shape, {
    depth: 0.125,
    bevelThickness: 0.092,
    bevelSize: 0.046,
    bevelSegments: 3,
    curveSegments: 8,
  });
  mesh(e, g, plush(profiles[i].coat), 0, 0, -0.105);
  mesh(e, g, "#713c37", 0.022, 0.017, 0.015).scale.setScalar(0.708);
  mesh(e, g, "#ce8776", 0.05, 0.013, 0.042).scale.setScalar(0.602);
  for (let j = 0; j < 9; j++) {
    const strand = mesh(
      e,
      new T.ConeGeometry(0.021, 0.23 + 0.092 * Math.cos(2 * j), 4),
      milk,
      -0.071 + 0.047 * j,
      0.063 + 0.04 * Math.sin(j),
      0.191,
    );
    strand.rotation.z = 0.18 + 0.33 * Math.sin(j * 7);
  }
  batch(e);
  const k = profiles[i].ear;
  e.scale.set(s * k, k, k);
  return e;
}
function eye(head: Parent, s: number, i: number) {
  const frame = group(head, 0.418 * s, 0.026, 0.772);
  frame.rotation.y = s * 0.395;
  frame.rotation.z = s * 0.12;
  frame.scale.set(0.968, 0.814, 1);
  const globe = group(frame);
  const shell = (
    p: Parent,
    c: string | T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => {
    const m = mesh(p, new T.SphereGeometry(1, 22, 16), c, x, y, z);
    m.scale.set(w, h, d);
    return m;
  };
  shell(globe, "#2c211c", 0, 0.01, -0.008, 0.202, 0.217, 0.082);
  const iris = shell(
    globe,
    profiles[i].iris,
    0,
    -0.008,
    0.01,
    0.182,
    0.196,
    0.086,
  );
  const pos = iris.geometry.attributes.position;
  const pigment = [];
  for (let j = 0; j < pos.count; j++) {
    const u = pos.getX(j),
      v = pos.getY(j),
      a = Math.atan2(v, u);
    const value =
      (0.92 - 0.36 * v + 0.127 * Math.cos(a * 19)) *
      (1 - 0.47 * (u * u + v * v) ** 3);
    pigment.push(value, value, value * 0.9);
  }
  iris.geometry.setAttribute("color", new T.Float32BufferAttribute(pigment, 3));
  const irisPaint = new T.MeshLambertMaterial({
    color: profiles[i].iris,
    vertexColors: true,
  });
  iris.material = irisPaint;

  const pivot = group(globe);
  const pupil = shell(pivot, "#241824", 0, 0.018, 0.042, 0.159, 0.166, 0.074);
  const gleam = group(globe);
  ball(gleam, pearl, -0.054, 0.087, 0.114, 0.033, 0.042, 0.016);
  ball(gleam, pearl, 0.079, -0.059, 0.105, 0.022);
  ball(gleam, "#ffd6ac", 0.014, -0.126, 0.084, 0.017);
  const lid = group(frame);
  line(
    globe,
    "#33211b",
    0.017,
    [-s * 0.208, -0.096, 0.018],
    [-s * 0.146, 0.116, 0.042],
    [0, 0.205, 0.022],
    [s * 0.144, 0.141, 0.041],
    [s * 0.221, 0.046, 0.005],
  );

  const ink = i === 1 ? "#fff1cb" : cocoa;
  line(
    lid,
    ink,
    0.023,
    [-0.174, -0.012, 0.021],
    [-0.104, 0.055, 0.055],
    [0, 0.082, 0.066],
    [0.113, 0.043, 0.05],
    [0.174, -0.016, 0.016],
  );
  ball(lid, ink, -0.173, -0.013, 0.021, 0.023);
  ball(lid, ink, 0.175, -0.016, 0.016, 0.023);
  for (const o of [globe, gleam, lid]) batch(o);
  return (open: number, size: number, joy: number, x: number, y: number) => {
    globe.visible = open > 0.13;
    globe.scale.set(1 + 0.16 * (size - 1), Math.max(0.025, open), 1);
    pupil.scale.x = 0.109 * size ** 1.9;
    pupil.scale.y = 0.166 * (size * 0.67 + 0.33);
    pivot.position.set(x * 0.026 - s * 0.008, y * 0.022 - 0.007, 0);
    gleam.position.set(x * 0.013, y * 0.01, 0);
    lid.visible = !globe.visible;
    lid.scale.y = joy > 0.45 ? 1 : -0.58;
  };
}
function snout(head: Parent) {
  const muzzle = group(head, 0, -0.368, 0.939);
  muzzle.scale.set(1.233, 1.222, 1.53);
  ball(muzzle, plush(milk), 0, -0.084, -0.091, 0.212, 0.147, 0.135);
  ball(muzzle, plush(milk), 0, 0.01, -0.094, 0.232, 0.135, 0.143);
  for (const s of [-1, 1]) {
    ball(muzzle, plush(milk), s * 0.119, 0.003, -0.034, 0.171, 0.126, 0.092);
    line(
      muzzle,
      cocoa,
      0.008,
      [0, -0.002, 0.067],
      [s * 0.05, -0.046, 0.068],
      [s * 0.104, -0.056, 0.064],
      [s * 0.144, -0.033, 0.058],
    );
  }
  batch(muzzle);
  const nose = group(muzzle, 0, 0.066, 0.068);
  const leather = new T.SphereGeometry(1, 14, 9),
    points = leather.attributes.position;
  for (let v = 0; v < points.count; v++)
    points.setX(v, points.getX(v) * (0.79 + 0.56 * points.getY(v)));
  mesh(nose, leather, "#a0514e").scale.set(0.116, 0.072, 0.045);
  for (const s of [-1, 1])
    ball(nose, "#6d3734", 0.067 * s, 0.005, 0.035, 0.022, 0.011, 0.01);

  ball(nose, "#f68d81", 0, 0.033, 0.01, 0.085, 0.03, 0.04);
  ball(nose, pearl, -0.017, 0.031, 0.05, 0.013, 0.006, 0.004);
  const mouth = group(muzzle, 0, -0.042, 0.006);
  ball(mouth, "#692537", 0, -0.052, 0, 0.108, 0.12, 0.044);
  ball(mouth, "#ff8491", 0, -0.108, 0.027, 0.078, 0.046, 0.019);
  batch(nose);
  batch(mouth);
  const tongue = ball(muzzle, "#ff8594", 0, -0.115, 0.046, 0.071, 0.112, 0.045);
  return (opening: number, lick: number) => {
    mouth.visible = opening > 0.04;
    mouth.scale.set(0.65 + opening * 0.54, Math.max(0.01, opening * 1.24), 1);
    tongue.visible = lick > 0.06;
    tongue.scale.y = lick * 0.134;
    tongue.position.y = -0.074 - 0.08 * lick;
    nose.scale.setScalar(1 + lick * 0.14);
  };
}
function collar(body: Parent, i: number) {
  const { accent } = profiles[i];
  const neck = group(body, 0, 1.643, 0.185);
  const band = mesh(neck, new T.TorusGeometry(0.448, 0.039, 10, 42), accent);
  band.rotation.x = 1.66;
  const front = group(neck, 0, -0.063, 0.492);
  front.scale.setScalar(0.68);
  if (i === 1) {
    for (const s of [-1, 1])
      ball(front, accent, 0.128 * s, 0, 0, 0.14, 0.11, 0.064).rotation.z =
        s * 0.29;
    ball(front, "#fdcd61", 0, 0, 0.051, 0.071);
  } else {
    ball(front, "#a25022", 0, -0.043, 0.01, 0.108);
    ball(front, "#ffc242", 0, -0.033, 0.035, 0.105);
    ball(front, pearl, -0.04, 0.017, 0.113, 0.021);
    ball(front, "#97542a", 0, -0.058, 0.136, 0.023);
  }
}
function tailRig(root: Parent, i: number) {
  const tail = group(root, 0.43, 0.162, -0.27),
    n = 32,
    rings = 12;
  const g = new T.BufferGeometry();
  const position = new T.BufferAttribute(
    new Float32Array((n + 1) * rings * 3),
    3,
  );
  const tint = [],
    indices = [];
  const { coat, stripe } = profiles[i];
  for (let k = 0; k <= n; k++) {
    const col = new T.Color(
      k >= 28 ? milk : k > 8 && k % 7 < 3 ? stripe : coat,
    );
    for (let j = 0; j < rings; j++) {
      tint.push(col.r, col.g, col.b);
      if (k < n) {
        const a = k * rings + j,
          b = k * rings + ((j + 1) % rings);
        indices.push(a, b, a + rings, b, b + rings, a + rings);
      }
    }
  }
  g.setIndex(indices);
  g.setAttribute("position", position);
  g.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
  mesh(
    tail,
    g,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  ).frustumCulled = false;
  function update(t: number, swing: number, lift: number) {
    for (let k = 0; k <= n; k++) {
      const f = k / n,
        theta = f * 2.95 - 0.19;
      const x = 1.067 * (Math.sin(theta) + 0.177),
        z = 0.85 * (1 - Math.cos(theta));
      const y =
        0.035 +
        0.12 * Math.sin(f * 4) +
        f * f * (0.2 + 0.16 * Math.sin(t * 2 - 2 * f) + lift);
      const r =
        0.126 *
        (k > 28 ? Math.max(0.005, Math.sqrt(1 - ((k - 28) / 4) ** 2)) : 1);
      for (let j = 0; j < rings; j++) {
        const phi = (2 * Math.PI * j) / rings;
        position.setXYZ(
          k * rings + j,
          x + r * Math.cos(phi) * Math.sin(theta),
          y + r * Math.sin(phi),
          z - r * Math.cos(phi) * Math.cos(theta),
        );
      }
    }
    position.needsUpdate = true;
    g.computeVertexNormals();
    g.computeBoundingSphere();
    tail.rotation.y = swing;
  }
  return { tail, update };
}
export function cat(parent: Parent, i: number) {
  const cfg = profiles[i],
    coat = plush(cfg.coat),
    cream = plush(milk);
  const root = group(parent),
    body = group(root);
  const { tail, update } = tailRig(root, i);
  shadow(root, 0, 0.08, 3.02, 2.12, 0.021);
  shadow(root, 0, 0.57, 1.78, 0.88, 0.026);
  const tailShade = shadow(root, 1.17, 0.47, 1.5, 2.34, 0.022);
  const tabby = pelt(i, false),
    bib = pelt(i, true);
  ball(body, coat, 0, 0.98, -0.09, 0.589, 1.01, 0.635);
  ball(body, bib, 0, 1.237, 0.219, 0.464, 0.786, 0.453);
  const head = group(body, 0, 1.87, 0.153);
  head.name = "head";
  skull(head, i);
  const expression = snout(head);
  collar(body, i);
  const segments: T.Mesh[][] = [];
  const arms: T.Group[] = [],
    ears: T.Group[] = [],
    eyes: ReturnType<typeof eye>[] = [],
    paws: T.Group[] = [];
  for (const s of [-1, 1]) {
    ball(body, tabby, s * 0.476, 0.554, -0.182, 0.298, 0.548, 0.535);
    ball(body, cream, s * 0.498, 0.139, 0.246, 0.169, 0.135, 0.245);
    const arm = group(body, 0.268 * s, 1.409, 0.29);
    arm.name = s === 1 ? "right-arm" : "left-arm";
    const upper = ball(arm, tabby, 0, 0, 0, 0.19, 0.4, 0.2);
    const lower = ball(arm, tabby, 0, 0, 0, 0.147, 0.4, 0.15);
    segments.push([upper, lower]);
    const paw = group(arm, 0, -0.69, 0.321);
    ball(paw, cream, 0, 0, 0, 0.245, 0.216, 0.254);
    for (const d of [-1, 0, 1]) {
      ball(
        paw,
        cream,
        0.114 * d,
        -0.023,
        0.155 - 0.018 * Math.abs(d),
        0.107,
        0.13,
        0.115,
      );
      ball(
        paw,
        "#ffad99",
        0.1 * d,
        -0.151,
        0.149 - 0.041 * Math.abs(d),
        0.046,
        0.023,
        0.048,
      );
    }
    ball(paw, "#ffae9d", 0, -0.2, -0.009, 0.103, 0.025, 0.078);
    shadow(root, 0.212 * s, 0.737, 0.636, 0.702, 0.037);
    ears.push(ear(head, s, i));
    eyes.push(eye(head, s, i));
    arms.push(arm);
    paws.push(paw);
    const whiskers = group(head);
    for (let j = 0; j < 4; j++)
      line(
        whiskers,
        j % 2 ? milk : "#bfa28a",
        0.006,
        [s * 0.242, -0.315 - j * 0.039, 1.013],
        [s * 0.739, -0.25 - j * 0.091, 1.066],
        [s * (1.43 - 0.074 * j), -0.235 - j * 0.159, 0.74],
      );
    batch(whiskers);
  }
  if (i === 2) {
    const flower = group(head, 0.758, 0.517, 0.339);
    for (let k = 0; k < 5; k++) {
      const a = (k * 2 * Math.PI) / 5;
      ball(
        flower,
        "#fff5c9",
        0.1 * Math.cos(a),
        0.1 * Math.sin(a),
        0,
        0.084,
        0.084,
        0.068,
      );
    }
    ball(flower, "#ffac33", 0, 0, 0.051, 0.081);
    batch(flower);
  }
  batch(body);
  for (const paw of paws) batch(paw);
  const hand = group(root, 0, 0.68, 1.43);
  ball(hand, "#ffcab0", 0, 0, 0, 0.36, 0.125, 0.43);
  for (let j = -1; j <= 1; j++)
    ball(hand, "#ffcab0", j * 0.17, 0.03, -0.29, 0.105, 0.096, 0.22);
  batch(hand);
  const target = new T.Vector3();
  const axis = new T.Vector3(0, 1, 0),
    direction = new T.Vector3(),
    elbow = new T.Vector3(),
    origin = new T.Vector3();
  function limb(m: T.Mesh, from: T.Vector3, to: T.Vector3) {
    m.position.lerpVectors(from, to, 0.5);
    direction.subVectors(to, from);
    m.scale.y = direction.length() * 0.5 + 0.128;
    m.quaternion.setFromUnitVectors(axis, direction.normalize());
  }
  function pose(
    t: number,
    a: string,
    f: number,
    calm: boolean,
    lookX = 0,
    lookY = 0,
  ) {
    const p = sample(i, t, a, f, calm);
    const open = eyeOpen(p);
    const activeLook = a === "" && !calm;
    const x = activeLook ? lookX : p.gazeX,
      y = activeLook ? lookY : p.gazeY;
    body.scale.y = 1 + 0.007 * p.breath - 0.494 * p.down;
    head.scale.set(cfg.width, cfg.height / 0.895 / body.scale.y, 0.668);
    head.position.set(
      p.lean,
      2.22 - 0.12 * p.down + 0.012 * p.breath,
      0.289 + 0.325 * p.down,
    );
    head.rotation.set(-0.235 + p.pitch - y * 0.12, p.yaw + 0.25 * x, p.tilt);
    for (let j = 0; j < 2; j++) {
      const s = j ? 1 : -1;
      eyes[j](open[j], p.pupil, p.smile, x, y);
      ears[j].rotation.z = -s * (0.05 + (j ? p.earR : p.earL));
      ears[j].rotation.x = 0.045 + 0.12 * p.smile;
      const lift = j ? p.right : p.left;
      const wipe = j ? p.wipe : 0;
      const arm = arms[j],
        paw = paws[j],
        reach = j ? p.reach : 0;
      const step = Math.max(0, s * p.step);
      const pad = p.spread * (1 - lift / 0.135);
      arm.position.y = 1.409 + 0.058 * step - 0.041 * pad;
      const up = lift * (1 - p.spread);
      const forward = up * (1 - up) * 1.65;
      paw.position.set(
        s * (-0.075 - 0.11 * up + 0.254 * wipe),
        (0.15 + 0.167 * step + (0.132 * p.spread * lift) / 0.135) /
          body.scale.y -
          arm.position.y +
          up * 1.59 +
          wipe * 0.83,
        0.433 +
          0.24 * s * p.step +
          0.435 * up +
          forward +
          0.55 * reach -
          0.172 * wipe +
          0.11 * p.spread,
      );
      if (j && p.contact) {
        // Resolve contact in head space. The return stroke runs outside
        // the eye, then the shoulder takes over as the foreleg straightens.
        const across = f > 0.66 ? 0.32 : 0.09;
        const u = 0.075 + wipe * 0.428 + across * 4 * wipe * (1 - wipe);
        const v = -0.493 + 0.053 * p.tongue + 1.065 * wipe;
        const surface =
          0.843 * Math.sqrt(Math.max(0, 1 - u * u - (v / 0.895) ** 2));
        const z = surface + 0.215 + 0.405 * (1 - wipe) ** 3 - 0.052 * p.tongue;
        target
          .set(u, v, z)
          .multiply(head.scale)
          .applyQuaternion(head.quaternion)
          .add(head.position)
          .sub(arm.position);
        paw.position.lerp(target, p.contact);
      }
      paw.scale.set(0.747 + 0.084 * pad, 0.676 / body.scale.y ** 0.65, 0.84);
      paw.rotation.set(-1.14 * up, -s * 0.44 * up, s * 0.41 * wipe);
      elbow.set(
        0.048 * s + 0.13 * s * up,
        -0.62 + 0.44 * up + 0.31 * wipe,
        0.124 + 0.433 * up + 0.175 * reach,
      );
      if (j && p.contact) {
        elbow.x += 0.12 * p.contact;
        elbow.z += 0.11 * p.contact;
      }
      limb(segments[j][0], origin, elbow);
      limb(segments[j][1], elbow, paw.position);
    }
    expression(p.jaw, p.tongue);
    hand.visible = (a === "chin" || a === "return") && f > 0.14 && f < 0.87;
    tailShade.visible = tail.visible;
    if (tail.visible)
      update(calm ? 0 : t, p.tail, a === "tunnel" ? p.down * 0.8 : 0);
  }
  root.userData.cat = i;
  return { root, pose, head, paws, tail };
}
