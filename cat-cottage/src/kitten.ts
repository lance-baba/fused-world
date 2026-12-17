import { faceMap, ear, eye, fibers } from "./coat.ts";
import * as T from "three/webgpu";
import { color, normalView } from "three/tsl";
import { batch, group, mesh, ball, line, shadow, type Parent } from "./art.ts";
import { eyeOpen, profiles, sample } from "./acting.ts";

const milk = "#fff4e4";
const plushes = new Map<string, T.MeshLambertNodeMaterial>();
function plush(tint: string, map?: T.Texture) {
  if (!map && plushes.has(tint)) return plushes.get(tint)!;
  const m = new T.MeshLambertNodeMaterial({ color: tint, map: map ?? null });
  // Warm grazing light along the fur. Fade it out towards the underside.
  const rim = normalView.z
    .clamp(0, 1)
    .oneMinus()
    .pow(3)
    .mul(normalView.y.add(1).mul(0.105));
  m.emissiveNode = color("#ffd89c").mul(rim);
  if (!map) plushes.set(tint, m);
  return m;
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
      0.15 * Math.max(0, -v - 0.16) +
      0.035 * Math.exp(-24 * (v + 0.09) ** 2);
    g.attributes.uv.setXY(j, 0.5 + 0.5 * u, 0.5 + 0.5 * v);
    a.setXYZ(
      j,
      u * cheek,
      v * 0.895,
      w * 0.845 * (1 - 0.055 * v) +
        Math.max(0, w) *
          (0.155 * Math.exp(-9 * (v + 0.3) ** 2 - 25 * u * u) +
            0.304 *
              Math.exp(
                -15 * (v + 0.52) ** 2 - 18 * (Math.abs(u) - 0.167) ** 2,
              ) +
            0.17 * Math.exp(-38 * (v + 0.779) ** 2 - 20 * u * u) -
            0.084 *
              Math.exp(-44 * (v - 0.04) ** 2 - 46 * (Math.abs(u) - 0.39) ** 2) +
            0.047 *
              Math.exp(-25 * (v - 0.3) ** 2 - 9 * (Math.abs(u) - 0.44) ** 2)),
    );
  }
  g.computeVertexNormals();
  const fabric = plush("#ffffff", faceMap(i));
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
      0.15 * Math.max(0, -y - 0.16) +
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
function snout(head: Parent) {
  const muzzle = group(head, 0, -0.566, 0.958);
  const nose = group(muzzle, 0, 0.145, 0.136);
  const leather = new T.SphereGeometry(1, 20, 12),
    points = leather.attributes.position;
  for (let k = 0; k < points.count; k++)
    points.setX(k, points.getX(k) * (0.77 + 0.44 * points.getY(k)));
  mesh(nose, leather, "#bf7471").scale.set(0.152, 0.089, 0.06);
  for (const s of [-1, 1])
    ball(
      nose,
      "#532828",
      s * 0.078,
      0.008,
      0.048,
      0.029,
      0.016,
      0.012,
    ).rotation.z = s * 0.4;
  const mouth = group(muzzle, 0, -0.012, 0.003);
  ball(mouth, "#692537", 0, -0.052, 0, 0.108, 0.12, 0.044);
  ball(mouth, "#ff8491", 0, -0.108, 0.027, 0.078, 0.046, 0.019);
  batch(nose);
  batch(mouth);
  const tongue = ball(muzzle, "#ff8594", 0, -0.115, 0.046, 0.071, 0.112, 0.045);
  return (opening: number, lick: number) => {
    mouth.visible = opening > 0.04;
    mouth.scale.set(0.62 + opening * 0.48, Math.max(0.01, opening * 0.91), 1);
    tongue.visible = lick > 0.06;
    tongue.scale.y = lick * 0.134;
    tongue.position.y = -0.074 - 0.08 * lick;
    nose.scale.setScalar(1 + lick * 0.14);
  };
}
function tailRig(root: Parent, map: T.Texture) {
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
  const uv = [];
  for (let k = 0; k <= n; k++) {
    const band = k > 27 ? 1.25 : k > 8 && k % 7 < 3 ? 0.51 : 1;
    for (let j = 0; j < rings; j++) {
      uv.push(0.5 + 0.48 * Math.cos((2 * Math.PI * j) / rings), 1 - k / n);
      tint.push(band, band, band);
      if (k < n) {
        const a = k * rings + j,
          b = k * rings + ((j + 1) % rings);
        indices.push(a, b, a + rings, b, b + rings, a + rings);
      }
    }
  }
  g.setIndex(indices);
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("position", position);
  g.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
  mesh(
    tail,
    g,
    new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide }),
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
    cream = plush(milk);
  const root = group(parent),
    body = group(root);
  const hair = fibers(i);
  const { tail, update } = tailRig(root, hair);
  shadow(root, 0, 0.08, 3.02, 2.12, 0.021);
  shadow(root, 0, 0.57, 1.78, 0.88, 0.026);
  const tailShade = shadow(root, 1.17, 0.47, 1.5, 2.34, 0.022);
  const tabby = plush("#ffffff", hair),
    bib = plush("#ffffff", fibers(3));
  ball(body, tabby, 0, 0.98, -0.09, 0.589, 1.01, 0.635);
  ball(body, bib, 0, 1.237, 0.219, 0.464, 0.786, 0.453);
  const head = group(body, 0, 1.87, 0.153);
  head.name = "head";
  skull(head, i);
  const expression = snout(head);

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
        0.003,
        [s * 0.242, -0.397 - j * 0.039, 1.039],
        [s * 0.739, -0.25 - j * 0.091, 1.066],
        [s * (1.32 - 0.044 * j), -0.235 - j * 0.159, 0.74],
      );
    batch(whiskers);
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
