import * as T from "three/webgpu";
import { group, ball, line, mesh, shadow, batch, type Parent } from "./art.ts";
import { plush, skull, snout } from "./kitten.ts";
import { ear, eye, fibers } from "./coat.ts";
import { profiles, beat } from "./acting.ts";
import { clamp, foot, free, pt, type Rover } from "./roam.ts";

const V = T.Vector3,
  pi = Math.PI;
// A swept section plus short, tapered tufts rooted in the same moving frame.
// Each root keeps its pigment and comb direction as the spine bends.
function skin(
  parent: Parent,
  material: T.MeshLambertNodeMaterial,
  segments: number,
  rings: number,
  density: number,
  length: number,
) {
  const geo = new T.PlaneGeometry(1, 1, rings, segments),
    a = geo.attributes.position,
    n = geo.attributes.normal;
  const core = mesh(parent, geo, material);
  core.castShadow = core.receiveShadow = true;
  const fur = new T.BufferGeometry();
  const count = segments * rings * density;
  const hair = new T.BufferAttribute(new Float32Array(count * 9), 3);
  const normal = new T.BufferAttribute(new Float32Array(count * 9), 3);
  const uv = new T.BufferAttribute(new Float32Array(count * 6), 2);
  fur.setAttribute("position", hair);
  fur.setAttribute("normal", normal);
  fur.setAttribute("uv", uv);
  const fringe = material.clone();
  fringe.side = T.DoubleSide;
  const coat = mesh(parent, fur, fringe);
  coat.frustumCulled = false;
  coat.receiveShadow = true;
  let seed = 839;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const roots = Array.from({ length: count }, (_, i) => {
    const cell = Math.floor(i / density),
      row = Math.floor(cell / rings),
      col = cell % rings;
    const u = rand(),
      v = rand();
    for (let j = 0; j < 3; j++)
      uv.setXY(i * 3 + j, (col + u) / rings, 1 - (row + v) / segments);
    return {
      idx: cell + row,
      u,
      v,
      l: length * (0.43 + 0.68 * rand()),
      w: 0.003 + 0.009 * rand(),
      bend: (rand() - 0.5) * 0.03,
    };
  });
  const path = new T.CatmullRomCurve3([], false, "catmullrom", 0.39);
  const right = new V(),
    front = new V(),
    d = new V(),
    center = new V();
  return (points: T.Vector3[], widths: number[], depths = widths) => {
    path.points = points;
    right.set(1, 0, 0);
    for (let j = 0; j <= segments; j++) {
      const t = j / segments,
        q = t * (points.length - 1),
        k = Math.min(points.length - 2, Math.floor(q));
      path.getTangent(t, d);
      path.getPoint(t, center);
      front.crossVectors(d, right).normalize();
      right.crossVectors(front, d).normalize();
      const w = T.MathUtils.lerp(widths[k], widths[k + 1], q - k),
        h = T.MathUtils.lerp(depths[k], depths[k + 1], q - k);
      for (let s = 0; s <= rings; s++) {
        const angle = (s / rings - 0.5) * pi * 2;
        const x = w * Math.sin(angle),
          z = h * Math.cos(angle),
          id = j * (rings + 1) + s;
        a.setXYZ(
          id,
          center.x + right.x * x + front.x * z,
          center.y + right.y * x + front.y * z,
          center.z + right.z * x + front.z * z,
        );
        n.setXYZ(
          id,
          right.x * x * h * h + front.x * z * w * w,
          right.y * x * h * h + front.y * z * w * w,
          right.z * x * h * h + front.z * z * w * w,
        );
      }
    }
    geo.normalizeNormals();
    a.needsUpdate = n.needsUpdate = true;
    geo.computeBoundingSphere();
    const raw = a.array,
      N = n.array,
      P = hair.array;
    for (let i = 0; i < count; i++) {
      const { idx, u, v, l, w, bend } = roots[i],
        s = idx * 3,
        b = s + 3 * (rings + 1);
      let r = 0,
        h = 0;
      for (let j = 0; j < 3; j++) {
        r += (raw[s + j + 3] - raw[s + j]) ** 2;
        h += (raw[b + j] - raw[s + j]) ** 2;
      }
      const rw = 1 / Math.max(0.012, Math.sqrt(r)),
        rh = 1 / Math.max(0.012, Math.sqrt(h));
      for (let j = 0; j < 3; j++) {
        const o = s + j,
          m = b + j,
          side = raw[o + 3] - raw[o],
          along = raw[m] - raw[o];
        const root =
          raw[o] + side * u + along * v + (raw[m + 3] - raw[m] - side) * u * v;
        const outward =
          (N[o] * (1 - u) + N[o + 3] * u) * (1 - v) +
          (N[m] * (1 - u) + N[m + 3] * u) * v;
        const at = 9 * i + j;
        P[at] = root - side * rw * w - 0.007 * outward;
        P[at + 3] = root + side * rw * w - 0.007 * outward;
        P[at + 6] = root + l * (0.45 * outward + along * rh) + bend * side * rw;
        normal.array[at] =
          normal.array[at + 3] =
          normal.array[at + 6] =
            outward;
      }
    }
    normal.needsUpdate = hair.needsUpdate = true;
  };
}
function patterned(i: number, tail = false) {
  const map = fibers(i);
  const canvas = map.image as HTMLCanvasElement,
    c = canvas.getContext("2d")!;
  for (let j = 0; j < (tail ? 8 : 5); j++) {
    const y = j * (tail ? 71 : 100);
    const g = c.createLinearGradient(0, y, 0, y + 59);
    g.addColorStop(0, "#2b190e00");
    g.addColorStop(0.5, i === 1 ? "#00000026" : "#28140983");
    g.addColorStop(1, "#24191100");
    c.fillStyle = g;
    for (let x = 0; x < 512; x += 2) {
      c.save();
      c.translate(0, Math.sin(x * 0.026 + j) * 5 + Math.sin(x * 0.44) * 2);
      c.fillRect(x, y, 2, 60);
      c.restore();
    }
  }
  return plush("#ffffff", map);
}
export function walkingCat(parent: Parent, i: number) {
  const root = group(parent),
    head = group(root),
    cfg = profiles[i];
  root.name = "roamer";
  skull(head, i);
  // The original front projection is only valid in the forward hemisphere.
  const scalp = head.children[0] as T.Mesh;
  const original = scalp.geometry;
  const geo = original.toNonIndexed(),
    pos = geo.attributes.position;
  const front: number[] = [],
    rear: number[] = [];
  for (let k = 0; k < pos.count; k += 3) {
    const back = pos.getZ(k) + pos.getZ(k + 1) + pos.getZ(k + 2) < 0;
    for (let j = k; j < k + 3; j++) {
      if (back)
        geo.attributes.uv.setXY(
          j,
          0.5 + pos.getX(j) * 0.49,
          0.5 + pos.getY(j) * 0.54,
        );
      (back ? rear : front).push(j);
    }
  }
  geo.setIndex([...front, ...rear]);
  geo.addGroup(0, front.length, 0);
  geo.addGroup(front.length, rear.length, 1);
  scalp.geometry = geo;
  original.dispose();
  scalp.material = [scalp.material as T.Material, plush("#ffffff", fibers(i))];
  const mouth = snout(head);
  const ears = [ear(head, -1, i), ear(head, 1, i)],
    eyes = [eye(head, -1, i), eye(head, 1, i)];
  const whiskers = group(head);
  for (const s of [-1, 1])
    for (let j = 0; j < 4; j++)
      line(
        whiskers,
        "#fbefe2",
        0.005,
        [s * 0.22, -0.41 - 0.04 * j, 1.04],
        [s * 0.72, -0.32 - 0.092 * j, 1.05],
        [s * 1.31, -0.21 - j * 0.18, 0.72],
      );
  batch(whiskers);
  head.scale.set(cfg.width * 0.78, cfg.height * 0.88, 0.54);
  head.traverse((o) => {
    if (
      o instanceof T.Mesh &&
      !o.material.isMeshBasicMaterial &&
      o.parent !== whiskers
    ) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  const bodyMap = fibers(i);
  const torso = skin(root, plush("#ffffff", bodyMap), 40, 40, 11, 0.087);
  const bibMap = fibers(3);
  const bib = skin(root, plush("#e9e2dc", bibMap), 13, 18, 6, 0.09);
  const tail = skin(root, patterned(i, true), 30, 14, 6, 0.074);
  const stockings = patterned(i);
  const feet = Array.from({ length: 4 }, (_, k) => {
    const paw = group(root);
    paw.name = "paw" + k;
    ball(paw, "#e8e3db", 0, 0.112, 0.027, 0.137, 0.114, 0.198);
    for (let j = -1; j <= 1; j++)
      ball(
        paw,
        "#ece6dd",
        j * 0.075,
        0.08,
        0.162 - Math.abs(j) * 0.022,
        0.06,
        0.075,
        0.093,
      );
    batch(paw);
    paw.children[0].castShadow = paw.children[0].receiveShadow = true;
    return { paw, leg: skin(root, stockings, 20, 16, 3, 0.057) };
  });
  const contact = shadow(root, 0, 0, 1.85, 3.65, 0.02);
  let tailReach = 1,
    last = 0;
  const legs = [new V(), new V(), new V(), new V()];
  return {
    root,
    pose(c: Rover, attention = 0) {
      const t = c.time,
        f = c.phase * 2 * pi,
        run = c.fast,
        motion = clamp(c.speed / 1.7, 0, 1);
      const jumping = c.mode === "jump",
        air = jumping ? Math.sin(c.air * pi) : 0;
      const bend = run ? Math.sin(f - 0.3) * motion : 0;
      const stretch = 1 + 0.17 * air - 0.13 * bend;
      const base = 1.26 + 0.014 * Math.sin(t * 3) - 0.396 * c.squat;
      const rise =
        motion * (run ? 0.105 * Math.sin(f - 1.2) : 0.041 * Math.cos(f * 2));
      const shoulder = base + rise - 0.71 * c.pitch,
        hip = base + 0.085 + rise * 0.74 + 0.71 * c.pitch;
      root.position.set(c.x, c.y + 0.012, c.z);
      root.rotation.y = c.heading;
      contact.visible = !jumping;
      const sway = 0.047 * Math.sin(f) * motion;
      const fore = 0.77 * stretch,
        back = -0.79 * stretch;
      const spine = (shoulder + hip) * 0.5 + 0.079 + 0.11 * bend;
      torso(
        [
          new V(-sway, hip, back - 0.44),
          new V(-sway, hip, back - 0.28),
          new V(-sway, hip, back),
          new V(0, spine, -0.34),
          new V(0, spine, 0.16),
          new V(sway, shoulder, fore - 0.22),
          new V(sway, shoulder, fore),
          new V(sway, shoulder + 0.15, fore + 0.21),
          new V(sway, shoulder + 0.396, fore + 0.467),
        ],
        [0.045, 0.32, 0.437, 0.398, 0.411, 0.452, 0.43, 0.36, 0.264],
        [0.073, 0.336, 0.456, 0.446, 0.482, 0.51, 0.45, 0.386, 0.26],
      );
      bib(
        [
          new V(sway, shoulder + 0.49, fore + 0.38),
          new V(sway, shoulder + 0.15, fore + 0.43),
          new V(sway, shoulder - 0.19, fore + 0.308),
          new V(0, shoulder - 0.4, fore + 0.055),
          new V(0, shoulder - 0.41, fore - 0.27),
        ],
        [0.19, 0.314, 0.3, 0.219, 0.095],
        [0.147, 0.21, 0.204, 0.136, 0.07],
      );
      const look = motion * 0.055 + 0.16 * air;
      head.position.set(
        sway,
        shoulder + 0.51 - 0.119 * motion + 0.049 * Math.sin(2 * t),
        fore + 0.547 + 0.112 * motion,
      );
      head.rotation.set(
        look -
          0.21 * attention -
          0.085 +
          0.035 * Math.cos(f * 2) * motion +
          0.33 * (1 - motion) * beat(t % 9, 3.5, 4.4, 4.95, 5.6),
        0.22 * Math.sin(1.52 * t) * (1 - motion),
        0.038 * Math.sin(t * 1.67),
      );
      const blink = beat((t + i) % 4.12, 1.32, 1.4, 1.46, 1.6);
      for (let j = 0; j < 2; j++) {
        ears[j].rotation.z =
          (1 - 2 * j) *
          (0.06 +
            motion * 0.16 +
            0.2 * beat((t + j * 0.21) % 3, 1, 1.1, 1.21, 1.35));
        eyes[j](1 - blink, 1.1, 0, 0, attention * 0.5);
      }
      mouth(0, 0);
      // Opposed elbow and stifle, followed by a short metacarpus or raised hock.
      feet.forEach(({ leg, paw }, k) => {
        const rear = k >= 2,
          side = k % 2 ? 1 : -1;
        const gait = foot(c.phase, k, run);
        const extension = rear ? -0.55 : 0.65;
        const x = side * (rear ? 0.255 : 0.223);
        const z = (rear ? -0.798 : 0.775) + gait.z * motion + air * extension;
        const pivot =
          c.turnWeight *
          (1 - motion) *
          Math.sin(c.turnPhase + pi * (k === 0 || k === 3 ? 1 : 0));
        const lift =
          gait.lift * motion +
          air * (rear ? 0.57 : 0.32) +
          0.157 * Math.max(0, pivot);

        paw.position.set(x, lift, z);
        paw.rotation.x = gait.curl * motion + 0.62 * air;
        const anchor = legs[0].set(
          side * 0.263 + (rear ? -sway : sway),
          (rear ? hip : shoulder) + 0.028,
          (rear ? back : fore) + 0.145 * motion * Math.sin(f + (side * pi) / 2),
        );
        const ankle = legs[1].set(
          x,
          lift + (rear ? 0.414 : 0.213),
          z - (rear ? 0.158 : 0.071) - 0.11 * air,
        );
        const dy = anchor.y - ankle.y,
          dz = anchor.z - ankle.z;
        const d = Math.max(0.01, Math.hypot(dy, dz)),
          len = rear ? 0.555 : 0.553;
        const flex =
          (rear ? 1 : -1) *
          Math.sqrt(Math.max(0.009, len * len - 0.25 * d * d));
        const joint = legs[2].set(
          side * 0.269,
          (anchor.y + ankle.y) * 0.5 - (dz / d) * flex,
          (anchor.z + ankle.z) * 0.5 + (dy / d) * flex,
        );
        const tip = legs[3].set(x, lift + 0.11, z);
        leg(
          [
            new V(anchor.x * 0.83, anchor.y + 0.22, anchor.z),
            anchor,
            joint,
            ankle,
            tip,
          ],
          rear
            ? [0.093, 0.253, 0.171, 0.091, 0.086]
            : [0.1, 0.211, 0.141, 0.094, 0.081],
          rear
            ? [0.14, 0.366, 0.195, 0.095, 0.09]
            : [0.129, 0.263, 0.157, 0.1, 0.083],
        );
      });
      const wag = Math.sin(t * 2) * 0.24;
      const behind = pt(
        c.x - 2.89 * Math.sin(c.heading),
        c.z - 2.89 * Math.cos(c.heading),
      );
      const blocked = !c.onBench && !jumping && !free(behind, 0.22);
      const high = 1 - motion * 0.55 - air * 0.48;
      tailReach +=
        ((blocked ? 0.39 : 1) - tailReach) *
        (1 - Math.exp(-Math.abs(t - last) * 12));
      last = t;
      const reach = tailReach;
      tail(
        [
          new V(0, hip + 0.13, back - 0.21),
          new V(-sway, hip + 0.23, back - 0.53),
          new V(
            wag,
            hip + 0.2 + high * 0.38,
            back - (0.42 + (1.02 - 0.42) * reach),
          ),
          new V(
            wag * 1.45,
            hip + 0.14 + high * 0.88,
            back - (0.42 + (1.51 - 0.42) * reach),
          ),
          new V(
            0.3 * Math.sin(t * 2 - 1),
            hip + 0.1 + high * 1.4,
            back - (0.42 + (1.85 - 0.42) * reach),
          ),
          new V(
            0.34 * Math.sin(t * 2 - 1.4),
            hip + 0.035 + high * 1.65,
            back - (0.42 + (1.82 - 0.42) * reach),
          ),
          new V(
            0.36 * Math.sin(t * 2 - 1.6),
            hip + high * 1.7,
            back - (0.42 + (1.67 - 0.42) * reach),
          ),
        ],
        [0.155, 0.139, 0.124, 0.118, 0.106, 0.088, 0.009],
      );
    },
  };
}
