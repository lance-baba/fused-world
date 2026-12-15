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
function furMap(i: number) {
  const { coat, stripe } = profiles[i];
  return surface(768, 768, (c) => {
    c.translate(384, 384);
    c.scale(384, -384);
    c.fillStyle = coat;
    c.fillRect(-1, -1, 2, 2);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      if (i !== 1) {
        c.fillStyle = stripe;
        const slash = (
          x: number,
          y: number,
          rx: number,
          ry: number,
          a: number,
        ) => {
          c.beginPath();
          c.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
          c.fill();
        };
        slash(0, 0.93, 0.088, i === 0 ? 0.48 : 0.54, 0);
        slash(0.29, 0.94, 0.078, 0.38, -0.17);
        slash(0.95, 0.215, 0.225, 0.053, 0.36);
        slash(0.98, 0.026, 0.21, 0.05, 0.13);
        if (i === 2) {
          slash(0.16, 0.61, 0.046, 0.2, -0.64);
          slash(0.94, 0.39, 0.185, 0.038, 0.5);
        }
      }
      c.fillStyle = milk;
      c.beginPath();
      c.moveTo(-0.01, i === 1 ? 0.31 : 0.08);
      if (i === 1) c.bezierCurveTo(0.17, 0.306, 0.08, -0.47, 1.02, -0.12);
      else c.bezierCurveTo(0.245, 0.07, 0.238, -0.524, 1.06, -0.157);
      c.lineTo(1.06, -1.05);
      c.lineTo(-0.01, -1.05);
      c.fill();
      // Soft colour under the eyes wraps around the cheeks.
      const glow = c.createRadialGradient(0.565, -0.25, 0, 0.565, -0.25, 0.18);
      glow.addColorStop(0, "#ff827abc");
      glow.addColorStop(1, "#ff988300");
      c.fillStyle = glow;
      c.fillRect(0.31, -0.5, 0.48, 0.48);
      c.restore();
    }
    const ao = c.createLinearGradient(0, -1, 0, 1);
    ao.addColorStop(0, "#75301243");
    ao.addColorStop(0.42, "#ad703700");
    ao.addColorStop(1, "#ffeb9e26");
    c.fillStyle = ao;
    c.fillRect(-1, -1, 2, 2);
    // Fine, seeded nap in the direction of the coat.
    let seed = 117 + i;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    c.lineWidth = 0.0023;
    for (let j = 0; j < 27000; j++) {
      const x = rand() * 2 - 1,
        y = rand() * 2 - 1;
      c.strokeStyle = j % 2 ? "#fff5d125" : "#622d1615";
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 0.008 * (x + rand() - 0.5), y - 0.007 * rand());
      c.stroke();
    }
  });
}
function skull(head: Parent, i: number) {
  const g = new T.SphereGeometry(1, 72, 48),
    a = g.attributes.position;
  for (let j = 0; j < a.count; j++) {
    const u = a.getX(j),
      v = a.getY(j),
      w = a.getZ(j);
    const cheek = 1 - v * 0.1 + 0.047 * Math.exp(-18 * (v + 0.32) ** 2);
    g.attributes.uv.setXY(j, 0.5 + 0.5 * u, 0.5 + 0.5 * v);
    a.setXYZ(j, u * cheek, v * 0.895, w * 0.843 * (1 - 0.048 * v));
  }
  g.computeVertexNormals();
  mesh(head, g, plush("#ffffff", furMap(i)));
}
function ear(p: Parent, s: number, i: number) {
  const e = group(p, 0.607 * s, 0.475, -0.06);
  const shape = new T.Shape();
  shape.moveTo(-0.38, 0);
  shape.quadraticCurveTo(-0.45, 0.134, 0.117, 0.58);
  shape.bezierCurveTo(0.35, 0.77, 0.392, 0.498, 0.387, 0.23);
  shape.quadraticCurveTo(0.39, -0.244, 0.239, -0.28);
  shape.lineTo(-0.38, 0);
  const g = new T.ExtrudeGeometry(shape, {
    depth: 0.125,
    bevelThickness: 0.092,
    bevelSize: 0.075,
    bevelSegments: 3,
    curveSegments: 8,
  });
  mesh(e, g, plush(profiles[i].coat), 0, 0, -0.105);
  mesh(e, g, "#e67c70", 0.022, 0.017, 0.015).scale.setScalar(0.708);
  mesh(e, g, "#ffab94", 0.05, 0.013, 0.042).scale.setScalar(0.602);
  for (const j of [-1, 0, 1])
    ball(
      e,
      milk,
      0.12 + j * 0.071,
      0.065,
      0.188,
      0.046,
      j === 0 ? 0.176 : 0.124,
      0.05,
    ).rotation.z = j * -0.35;
  batch(e);
  const k = profiles[i].ear;
  e.scale.set(s * k, k, k);
  return e;
}
function eye(head: Parent, s: number, i: number) {
  const frame = group(head, 0.411 * s, -0.049, 0.771);
  frame.rotation.y = s * 0.33;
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
  shell(globe, "#472428", 0, 0.01, -0.008, 0.202, 0.217, 0.082);
  shell(globe, profiles[i].iris, 0, -0.008, 0.01, 0.182, 0.196, 0.086);
  const pivot = group(globe);
  const pupil = shell(pivot, "#241824", 0, 0.018, 0.042, 0.159, 0.166, 0.074);
  const gleam = group(globe);
  ball(gleam, pearl, -0.054, 0.087, 0.114, 0.052, 0.054, 0.022);
  ball(gleam, pearl, 0.079, -0.059, 0.105, 0.022);
  ball(gleam, "#ffd6ac", 0.014, -0.126, 0.084, 0.017);
  const lid = group(frame);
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
  const brow = ball(
    head,
    i === 1 ? "#fceeda" : profiles[i].stripe,
    0.471 * s,
    0.219,
    0.718,
    0.075,
    0.028,
    0.024,
  );
  brow.rotation.y = 0.49 * s;
  const blush = group(frame, 0.14 * s, -0.226, -0.065);
  for (let j = -1; j <= 1; j++)
    ball(blush, "#ff9d91", 0.065 * j, 0, 0.064, 0.011, 0.038, 0.01).rotation.z =
      -0.39;
  for (const o of [globe, gleam, lid, blush]) batch(o);
  return (
    open: number,
    size: number,
    joy: number,
    x: number,
    y: number,
    flush: number,
  ) => {
    globe.visible = open > 0.13;
    globe.scale.set(1 + 0.16 * (size - 1), Math.max(0.025, open), 1);
    pupil.scale.x = 0.153 * size;
    pupil.scale.y = 0.166 * (size * 0.67 + 0.33);
    pivot.position.set(x * 0.026 - s * 0.014, y * 0.022 - 0.007, 0);
    gleam.position.set(x * 0.013, y * 0.01, 0);
    lid.visible = !globe.visible;
    lid.scale.y = joy > 0.45 ? 1 : -0.58;
    brow.rotation.z = s * (-0.31 + 0.2 * joy - 0.54 * (size - 1));
    brow.position.y = 0.255 + 0.05 * (size - 1) + 0.02 * joy;
    blush.visible = flush > 0.18;
    blush.scale.setScalar(0.69 + 0.56 * flush);
  };
}
function snout(head: Parent) {
  const muzzle = group(head, 0, -0.217, 0.826);
  for (const s of [-1, 1]) {
    ball(muzzle, plush(milk), s * 0.11, 0.003, -0.012, 0.152, 0.111, 0.066);
    line(
      muzzle,
      cocoa,
      0.014,
      [0, -0.002, 0.067],
      [s * 0.05, -0.046, 0.068],
      [s * 0.104, -0.039, 0.064],
      [s * 0.144, -0.01, 0.058],
    );
  }
  batch(muzzle);
  const nose = group(muzzle, 0, 0.037, 0.068);
  ball(nose, "#d3685e", 0, 0, 0, 0.072, 0.049, 0.043);
  ball(nose, "#f68d81", 0, 0.016, 0.01, 0.069, 0.032, 0.04);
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
  const neck = group(body, 0, 1.02, 0.171);
  const band = mesh(neck, new T.TorusGeometry(0.622, 0.089, 10, 42), accent);
  band.rotation.x = 1.66;
  const front = group(neck, 0, -0.081, 0.644);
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
  const tail = group(root, 0.43, 0.237, -0.27),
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
        0.187 *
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
  ball(body, coat, 0, 0.75, 0, 0.796, 0.835, 0.725);
  ball(body, cream, 0, 0.691, 0.293, 0.599, 0.68, 0.503);
  const head = group(body, 0, 1.87, 0.153);
  head.name = "head";
  skull(head, i);
  const expression = snout(head);
  collar(body, i);
  const arms: T.Group[] = [],
    ears: T.Group[] = [],
    eyes: ReturnType<typeof eye>[] = [],
    paws: T.Group[] = [];
  for (const s of [-1, 1]) {
    ball(body, coat, s * 0.548, 0.378, -0.05, 0.327, 0.368, 0.465);
    ball(body, cream, s * 0.587, 0.154, 0.345, 0.247, 0.15, 0.26);
    const arm = group(body, 0.338 * s, 0.91, 0.397);
    arm.name = s === 1 ? "right-arm" : "left-arm";
    ball(arm, coat, 0, -0.314, 0.14, 0.233, 0.425, 0.23);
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
    shadow(root, 0.33 * s, 0.73, 0.73, 0.702, 0.037);
    ears.push(ear(head, s, i));
    eyes.push(eye(head, s, i));
    arms.push(arm);
    paws.push(paw);
    for (let j = 0; j < 2; j++)
      line(
        head,
        i === 1 ? milk : "#925742",
        0.008,
        [s * 0.698, -0.246 - j * 0.096, 0.592],
        [s * 0.957, -0.254 - j * 0.13, 0.573],
        [s * 1.186, -0.223 - j * 0.184, 0.501],
      );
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
    body.scale.y = 1 + 0.016 * p.breath - 0.37 * p.down;
    head.scale.set(cfg.width, cfg.height / 0.895 / body.scale.y, 0.989);
    head.position.set(
      p.lean,
      1.777 + 0.045 * p.down + 0.016 * p.breath,
      0.139 + 0.119 * p.down,
    );
    head.rotation.set(-0.235 + p.pitch - y * 0.12, p.yaw + 0.25 * x, p.tilt);
    for (let j = 0; j < 2; j++) {
      const s = j ? 1 : -1;
      eyes[j](open[j], p.pupil, p.smile, x, y, p.flush);
      ears[j].rotation.z = -s * (0.05 + (j ? p.earR : p.earL));
      ears[j].rotation.x = 0.045 + 0.12 * p.smile;
      const lift = j ? p.right : p.left;
      arms[j].rotation.x =
        -lift * 1.62 -
        0.2 * p.down -
        (j ? p.reach : 0) * 0.49 -
        s * p.step * 0.27;
      arms[j].rotation.z = -s * lift * 0.224;
      arms[j].position.y = 0.91 + Math.max(0, s * p.step) * 0.17;
      paws[j].rotation.x = lift * 0.18;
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
