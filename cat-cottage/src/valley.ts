import { translate } from "./locale.ts";
import * as T from "three/webgpu";
import { group, box, mesh, signSurface, batch } from "./art.ts";
import { mill } from "./grounds.ts";

export const wards = [
  {
    x: -72,
    z: -52,
    name: "松针岭",
    place: "松林驿站",
    role: "松果草坪 · 边牧",
    work: "寄出平安信",
    result: "边牧从瞭望塔下叼走了寄往花街的信。",
    roof: "#385876",
    home: "dogs",
    key: "border-collie",
  },
  {
    x: 72,
    z: -52,
    name: "风麦坡",
    place: "山顶粮仓",
    role: "风麦牧场 · 母马",
    work: "装好麦袋",
    result: "母马接过了给花街面包房的第一车麦子。",
    roof: "#ad4b31",
    home: "ranch",
    key: "horse",
  },
  {
    x: -59,
    z: 64,
    name: "杏花渡",
    place: "河畔花铺",
    role: "杏花猫庭 · 虎斑猫",
    work: "包一束花",
    result: "虎斑猫带来三枝杏花，给驿站的窗台添点颜色。",
    roof: "#c65d52",
    home: "home",
    key: "domestic-cat",
  },
  {
    x: 59,
    z: 64,
    name: "青苹谷",
    place: "育苗温室",
    role: "鹿苑和兔丘",
    work: "分装种子",
    result: "小鹿看着苗床，兔子把种子装进了牧场的布袋。",
    roof: "#317d6a",
    home: "yard",
    key: "roe-fawn",
  },
] as const;
export type Loc = { x: number; z: number };
export const creek = (x: number) => 33 + 4 * Math.sin(x / 12);
export const bridge = (x: number) => Math.round(x / 72) * 72;
const s = (a: number) => {
  a = Math.min(1, Math.max(0, a));
  return a * a * (3 - 2 * a);
};
export function elevation(x: number, z: number) {
  const north = s((-z - 21) / 15),
    side = s((Math.abs(x) - 21) / 16);
  return (
    s((-z - 5) / 26) * (x < 0 ? 6 : 9) * side +
    3 * north +
    s((z - 41) / 10) * s((Math.abs(x) - 4) / 19) * (x < 0 ? 1 : 5)
  );
}
export function height(x: number, z: number) {
  const gap = Math.abs(z - creek(x));
  return (
    elevation(x, z) -
    2.4 * s((7 - gap) / 4) +
    s(Math.max(Math.abs(x) - 108, Math.abs(z) - 92) / 26) *
      (15 + 5 * Math.cos(x * 0.14 + z * 0.06))
  );
}
export const distanceTo = (p: Loc, w: Loc) => Math.hypot(p.x - w.x, p.z - w.z);
export function closest(p: Loc) {
  let best = -1,
    d = Math.hypot(p.x, p.z);
  wards.forEach((w, i) => {
    const r = distanceTo(p, w);
    if (r < d) {
      best = i;
      d = r;
    }
  });
  return best;
}
export function onRoad(x: number, z: number) {
  return (
    (Math.abs(x - bridge(x)) < 2.5 && z >= -54 && z <= 66) ||
    (x >= 27 && x <= 73 && z >= 65 && z <= 69.9) ||
    (Math.abs(x) <= 98 && [-52, 7, 64].some((v) => Math.abs(v - z) < 2.4))
  );
}
export const homes = [
  [-20, -10],
  [20, -10],
  [-18, 13],
  [18, 13],
  [-31, -12],
  [31, -12],
  [30, 16],
];
// Positions are shared between the walking collision test and the scenery.
const groves: Loc[] = [];
for (const side of [-1, 1]) {
  for (let j = 0; j < 34; j++) {
    groves.push({
      x: side * (26 + ((j * 13) % 37)),
      z: -7 - ((j * 7.29) % 18),
    });
    groves.push({
      x: side * (17 + ((j * 17) % 48)),
      z: 16 + Math.sin(j * 1.7) * 3,
    });
    groves.push({
      x: side * (9 + ((j * 17) % 74)),
      z: -73 - 8 * Math.sin(j * 3.6),
    });
    if (j < 19)
      groves.push({
        x: side * (11 + ((j * 7) % 32)),
        z: 46 + Math.sin(j * 1.3) * 1.6,
      });
  }
}
export function outerFree(x: number, z: number) {
  if (Math.abs(x) > 106 || z < -86 || z > 90) return false;
  if (groves.some((p) => Math.abs(x - p.x) < 0.66 && Math.abs(z - p.z) < 0.66))
    return false;
  if (Math.abs(z - creek(x)) < 7.3) return Math.abs(x - bridge(x)) < 2.03;
  for (const [i, w] of wards.entries()) {
    const a = x - w.x,
      b = z - w.z;
    if (Math.abs(a) < (i === 3 ? 11.6 : 7) && b < -2.5 && b > -17) return false;
    if (Math.abs(a) < 6 && b < -0.1 && b >= -2.5) return false;
    if (Math.abs(a) > 7.5 && Math.abs(a) < 11.1 && Math.abs(b + 4) < 0.7)
      return false;
    if (i === 1 && Math.abs(a) < 21 && b < -18 && b > -32) return false;
    if (i === 1 && Math.hypot(a - 9, b + 10) < 3) return false;
    if (i === 1 && Math.hypot(a + 10, b + 11) < 3) return false;
    if (homes.some(([u, v]) => Math.abs(a - u) < 5.6 && Math.abs(b - v) < 4.65))
      return false;
    if (Math.abs(a) > 8 && Math.abs(a) < 28 && b >= 19.85 && b <= 26)
      return false;
  }
  return true;
}
export function floorAt(x: number, z: number) {
  const d = Math.abs(z - creek(bridge(x)));
  return Math.abs(x - bridge(x)) <= 2.5 && d <= 9 ? 0.14 : elevation(x, z);
}
export function valley(scene: T.Scene) {
  // Keep full density at banks, bridge approaches and path edges.
  // Elsewhere sample the same height field on a coarser grid.
  function axis(limit: number, edges: number[], river = false) {
    return Array.from({ length: 2 * limit + 1 }, (_, i) => i - limit).filter(
      (v) =>
        Math.abs(v) === limit ||
        v % 3 === 0 ||
        edges.some((e) => Math.abs(v - e) <= 4) ||
        (river && v >= 21 && v <= 45),
    );
  }
  const xs = axis(150, [-72, 0, 72]),
    zs = axis(130, [-52, 7, 64], true);
  const g = new T.PlaneGeometry(300, 260, xs.length - 1, zs.length - 1);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position,
    colors = [],
    color = new T.Color();
  const base = new T.Color(),
    cold = new T.Color(),
    south = new T.Color(),
    wheat = new T.Color("#c0b55b"),
    green = new T.Color("#87ac51");
  let seed = 7291;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < pos.count; k++) {
    const x = xs[k % xs.length],
      z = zs[Math.floor(k / xs.length)],
      h = height(x, z);
    pos.setXYZ(k, x, h - 0.026, z);
    const u = x + 6 * Math.sin(z * 0.17),
      v = z + 4 * Math.sin(x * 0.13);
    const zone = base
      .set("#99ba65")
      .lerp(
        cold.set("#719867").lerp(wheat, s((u + 27) / 54)),
        s((-v - 10) / 31),
      )
      .lerp(
        south.set("#a0bb79").lerp(green, s((u + 28) / 56)),
        s((v - 35) / 13),
      );
    color
      .set(
        onRoad(x, z)
          ? "#edd29c"
          : Math.abs(z - creek(x)) < 7
            ? "#d9c087"
            : zone,
      )
      .multiplyScalar(0.93 + 0.13 * rand());
    colors.push(color.r, color.g, color.b);
  }
  // Keep the same seeded prop layout when changing terrain density.
  seed = 871396538;
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  mesh(
    scene,
    g,
    new T.MeshLambertMaterial({ vertexColors: true }),
  ).receiveShadow = true;
  const trees = group(scene),
    low = new T.IcosahedronGeometry(1, 0);
  const wood = "#74472d",
    cream = "#ffedc6";
  function bud(
    p: T.Group,
    c: string,
    x: number,
    y: number,
    z: number,
    r: number,
    h = r,
  ) {
    mesh(p, low, c, x, y, z).scale.set(r, h, r);
  }
  function tree(
    p: T.Group,
    x: number,
    z: number,
    h: number,
    pine: boolean,
    pink = false,
  ) {
    const y = height(x, z);
    box(p, wood, x, y + h * 0.3, z, 0.46, h * 0.68, 0.46);
    if (pine)
      for (let j = 0; j < 3; j++)
        mesh(
          p,
          new T.ConeGeometry(h * (0.29 - 0.05 * j), h * 0.53, 7),
          ["#315849", "#426e54", "#5b8a56"][j],
          x,
          y + h * (0.42 + 0.19 * j),
          z,
        );
    else
      for (let j = 0; j < 3; j++)
        bud(
          p,
          pink
            ? ["#d98078", "#f6a888", "#ffd2a2"][j]
            : ["#457542", "#6b983c", "#94b84d"][j],
          x + h * (j - 1) * 0.18,
          y + h * (j === 1 ? 0.9 : 0.68),
          z,
          h * 0.34,
        );
  }
  for (let i = 0; i < 470; i++) {
    const x = rand() * 268 - 134,
      z = rand() * 230 - 115;
    if (Math.abs(x) < 109 && z > -89 && z < 93) continue;
    tree(trees, x, z, 6 + rand() * 10, z < 0, x < 0 && z > 20 && i % 3 === 0);
  }
  for (const { x, z } of groves)
    tree(
      trees,
      x,
      z,
      3 + rand() * 5,
      x < 0 && z < 0,
      x < 0 && z > 0 && rand() < 0.76,
    );
  for (let k = 0; k < 560; k++) {
    const x = rand() * 204 - 102,
      z = rand() * 162 - 80;
    if (
      onRoad(x, z) ||
      Math.abs(z - creek(x)) < 7 ||
      (Math.abs(x) < 23 && Math.abs(z) < 23)
    )
      continue;
    const y = height(x, z);
    for (let j = 0; j < 3; j++)
      bud(
        trees,
        ["#fff1be", "#f8b045", "#88a52b"][j],
        x + j * 0.25,
        y + 0.15,
        z,
        0.23,
      );
  }
  const river = group(scene);
  box(river, "#51b9b2", 0, -0.94, 33, 300, 0.1, 23);
  for (let i = 0; i < 320; i++) {
    const x = rand() * 236 - 118;
    box(
      river,
      i % 3 ? "#97dbca" : "#e1f8df",
      x,
      -0.88,
      creek(x) + rand() * 8 - 4,
      0.4 + rand() * 2,
      0.02,
      0.09,
    );
  }
  const rails: { x: number; z: number; frame: T.Group }[] = [];
  for (const x of [-72, 0, 72]) {
    const z = creek(x);
    for (let i = -14; i <= 14; i++)
      box(
        river,
        i % 2 ? "#bd8350" : "#cb955e",
        x,
        0,
        z + i * 0.625,
        5.1,
        0.28,
        0.61,
      );
    for (const sign of [-1, 1]) {
      const frame = group(scene);
      rails.push({ x: x + sign * 2.41, z, frame });
      box(frame, wood, x + sign * 2.41, 1.23, z, 0.2, 0.18, 18);
      for (let j = -3; j <= 3; j++)
        box(frame, cream, x + sign * 2.41, 0.32, z + 3 * j, 0.28, 2.32, 0.28);
      batch(frame);
    }
  }
  for (let j = 0; j < 148; j++) {
    const x = rand() * 205 - 102;
    if (Math.abs(x - bridge(x)) < 4) continue;
    const z = creek(x) + (j % 2 ? 1 : -1) * (5.8 + rand());
    const y = height(x, z);
    if (j % 3 === 0) bud(river, "#b4aa8b", x, y, z, 0.84, 0.65);
    else
      for (let a = -1; a <= 1; a++)
        box(
          river,
          a === 0 ? "#b87835" : "#87a742",
          x + a * 0.26,
          y + 0.54,
          z,
          0.13,
          1.45,
          0.14,
        ).rotation.z = -a * 0.3;
  }
  batch(river);
  let rotor: T.Group | undefined;
  const ribbons = group(scene);
  for (const z of [4, 10]) {
    for (const x of [-9, 9]) box(ribbons, wood, x, 2.8, z, 0.14, 5.6, 0.14);
    for (let k = -9; k <= 9; k++) {
      const y = 4 + k * k * 0.018;
      box(ribbons, cream, k, y, z, 1.08, 0.05, 0.07).rotation.z = k * 0.036;
      mesh(
        ribbons,
        new T.ConeGeometry(0.49, 1, 4),
        ["#f36850", "#ffc94e", "#46a49b"][(k + 9) % 3],
        k,
        y - 0.46,
        z,
      ).rotation.x = Math.PI;
    }
  }
  batch(ribbons);
  const prizes: T.Group[] = [];
  wards.forEach((w, i) => {
    const p = group(scene, w.x, elevation(w.x, w.z), w.z);
    const b = (
      c: string,
      x: number,
      y: number,
      z: number,
      a: number,
      h: number,
      d: number,
    ) => box(p, c, x, y, z, a, h, d);
    const roof = w.roof;
    function cottage(x: number, z: number, k: number) {
      const c = k % 3 ? roof : ["#aa5d41", "#587366", "#ba743c", "#547789"][i];
      // Stone plinth covers the edge of the terrace on sloping lots.
      b("#a57c54", x, -2, z, 8.5, 4.8, 6.6);
      b(cream, x, 2.5, z, 8, 4.4, 6);
      for (const sign of [-1, 1]) {
        b(c, x, 5.6, z + sign * 1.8, 9, 0.44, 4.44).rotation.x = sign * 0.55;
        const side = x + sign * 4;
        for (let j = 0; j < 5; j++)
          b(cream, side, 4.81 + j * 0.36, z, 0.15, 0.4, 6 - j * 1.14);
        b(wood, side, 4.51, z, 0.26, 0.22, 6.18);
        b(c, side, 2.44, z, 0.24, 2.13, 2.25);
        b("#4b7876", side + sign * 0.12, 2.45, z, 0.12, 1.91, 2);
        b(cream, side + sign * 0.19, 2.45, z, 0.1, 0.13, 2.1);
        b(cream, side + sign * 0.19, 2.45, z, 0.1, 1.93, 0.13);
        b(wood, side, 1.38, z, 0.54, 0.18, 2.4);
        b(wood, x + sign * 3.88, 2.4, z + 3, 0.22, 4.65, 0.24);
        b("#48737b", x + sign * 2.38, 2.68, z + 3.1, 1.58, 1.65, 0.16);
        b(cream, x + sign * 2.38, 2.68, z + 3.2, 0.1, 1.7, 0.12);
        b(c, x + sign * 2.38, 1.78, z + 3.23, 2, 0.27, 0.5);
      }
      if (k % 2 === 0) {
        b(c, x, 3.83, z + 3.57, 3, 0.2, 1.45).rotation.x = 0.21;
        for (const sign of [-1, 1])
          b(wood, x + sign * 1.29, 1.85, z + 4, 0.15, 3.7, 0.15);
      }
      b(wood, x, 1.72, z + 3.08, 1.87, 3.48, 0.22);
      b(cream, x - 2.8, 6.38, z, 1, 3, 1);
      b(c, x - 2.8, 7.91, z, 1.26, 0.28, 1.26);
    }
    homes.forEach(([x, z], k) => cottage(x, z, k));
    const wall = ["#976142", "#ac5132", "#ffdbad", "#71b9a5"][i];
    b(wood, 0, 0.24, -10, 12, 0.48, 10);
    b(wall, 0, 3, -10, 11.6, 5.6, 9.6);
    for (const sign of [-1, 1]) {
      b(
        i === 3 ? "#91d4c3" : roof,
        sign * 3.11,
        7.46,
        -10,
        7.52,
        0.46,
        11.3,
      ).rotation.z = -sign * 0.54;
      for (let j = 0; j < 6; j++)
        b(cream, sign * 3.1, 7.75, -15 + j * 2, 7.54, 0.16, 0.15).rotation.z =
          -sign * 0.54;
      for (let j = 0; j < 7; j++)
        b(
          wall,
          (sign * (5.7 - j * 0.88)) / 2,
          5.8 + j * 0.48,
          -10,
          5.7 - j * 0.88,
          0.52,
          9.6,
        );
      b(cream, sign * 5.75, 3, -5.15, 0.36, 6, 0.36);
      b("#406574", sign * 3.58, 3, -5.11, 2.6, 2.5, 0.16);
      for (let j = -1; j <= 1; j++)
        b(cream, sign * 3.58 + j, 3, -4.98, 0.14, 2.7, 0.12);
      b(cream, sign * 3.58, 3, -4.98, 2.72, 0.16, 0.15);
    }
    b(wood, 0, 2.18, -5, 3.14, 4.36, 0.41);
    for (const sign of [-1, 1]) {
      b(roof, sign * 0.71, 2.05, -4.76, 1.35, 4, 0.12);
      b(cream, sign * 0.71, 2.85, -4.65, 0.87, 1.3, 0.12);
      bud(p, "#fece6a", sign * 0.3, 1.66, -4.56, 0.137);
      {
        const x = sign * 8;
        b(wood, x, 0.8, -4, 0.2, 1.6, 0.2);
        b(cream, x + sign * 1.3, 1.13, -4, 2.64, 0.23, 0.18);
        b(cream, x + sign * 1.3, 0.5, -4, 2.64, 0.19, 0.18);
        for (let k = 0; k < 6; k++)
          bud(
            p,
            k % 2 ? "#698844" : i === 2 ? "#fa9678" : "#ffd360",
            x + sign * 0.34 * k,
            0.26 + rand() * 0.23,
            -3.5,
            0.38,
          );
      }
    }
    if (i === 1) {
      for (let j = 0; j < 9; j++)
        b(
          j % 2 ? "#dbab48" : "#e9c461",
          0,
          0.46,
          -19 - j * 1.45,
          40,
          0.93,
          1.18,
        );
    }

    if (i === 0) {
      const clock = mesh(
        p,
        new T.CylinderGeometry(1, 1, 0.18, 24),
        cream,
        0,
        7,
        -5,
      );
      clock.rotation.x = Math.PI / 2;
      b(wood, 0, 7.32, -4.88, 0.12, 0.68, 0.1);
      b(wood, 0.24, 7, -4.88, 0.52, 0.12, 0.1);
    }
    if (i === 3) {
      for (const sign of [-1, 1]) {
        b("#629d9a", sign * 8.3, 2.05, -10, 5, 4.1, 8.7);
        for (let j = 0; j < 6; j++)
          b(cream, sign * (6 + j), 2.08, -5.57, 0.13, 4.2, 0.2);
        b("#99cec0", sign * 8.4, 4.66, -10, 5.65, 0.28, 9.3).rotation.z =
          -sign * 0.33;
        b(cream, sign * 8.3, 2.32, -5.5, 5, 0.15, 0.23);
      }
    }
    b(cream, 0, 5.52, -5, 11.8, 0.33, 0.5);
    if (i === 0) {
      for (const x of [-2, 2])
        for (const z of [-12, -8]) b(wood, x, 10, z, 0.47, 8, 0.47);
      b("#ae733c", 0, 10, -10, 6, 0.5, 6);
      mesh(p, new T.ConeGeometry(5, 3, 4), roof, 0, 15, -10).rotation.y = 0.785;
      b(wood, 0, 17, -10, 0.15, 5, 0.15);
      b("#ed6034", 1, 19, -10, 2, 1, 0.12);
      for (const x of [-4, 4]) {
        b(wood, x, 1, -3, 0.28, 2, 0.28);
        b("#b33827", x, 2, -3, 1.4, 1.1, 1);
        b(cream, x, 2, -2.49, 0.99, 0.15, 0.08);
      }
    } else if (i === 1) {
      rotor = mill(group(scene, w.x - 10, p.position.y, w.z - 11));
      for (let j = 0; j < 3; j++)
        b("#e6ad46", 4, 0.68 + j * 1.26, -3, 2.5, 1.22, 1.4);
      for (const x of [-1, 1])
        b(cream, x, 2.18, -4.74, 0.21, 4.54, 0.2).rotation.z = x * 0.48;
    } else {
      for (let j = -5; j <= 5; j++)
        b(j % 2 ? cream : roof, j, 4.27, -4, 1.01, 0.22, 2.82).rotation.x =
          0.29;
      for (const x of [-4, 4]) {
        b(wood, x, 0.65, -3, 3, 1.3, 1.6);
        for (let j = 0; j < 24; j++)
          bud(
            p,
            i === 2 ? ["#f6a368", "#d04a56", "#fff7c7"][j % 3] : "#77a944",
            x + rand() * 2.6 - 1.3,
            1.4 + rand() * 0.42,
            -3 + rand() - 0.5,
            0.34,
          );
      }
    }
    // Hand-painted fascia and individual guild emblems above each entrance.
    const sign = signSurface(512, 120, (c) => {
      c.fillStyle = wood;
      c.fillRect(0, 0, 512, 120);
      c.fillStyle = cream;
      c.fillRect(6, 6, 500, 108);
      c.fillStyle = roof;
      c.fillRect(11, 11, 490, 98);
      c.fillStyle = cream;
      c.font = "bold 64px sans-serif";
      c.textAlign = "center";
      c.fillText(translate(w.place), 256, 82, 397);
      for (const x of [41, 471]) {
        c.beginPath();
        c.arc(x, 60, 7, 0, Math.PI * 2);
        c.fill();
      }
    });
    mesh(
      p,
      new T.PlaneGeometry(4.8, 1.125),
      new T.MeshLambertMaterial({ map: sign }),
      0,
      5.32,
      -4.54,
    );
    for (let j = 0; j < 5; j++) {
      b(j % 2 ? "#dec38b" : "#f4daa5", 0, 0.012, -0.78 * j, 3.4, 0.046, 0.716);
    }
    if (i === 1) {
      // Timber silo with hoops, sheaves and a lean-to on the grain side.
      mesh(p, new T.CylinderGeometry(2.46, 2.46, 10, 16), "#be8550", 9, 5, -10);
      for (const y of [1, 4, 7, 9.87])
        mesh(p, new T.CylinderGeometry(2.53, 2.53, 0.22, 16), wood, 9, y, -10);
      mesh(p, new T.ConeGeometry(3, 3.2, 16), "#44586a", 9, 11.6, -10);
      for (const x of [-1, 0, 1]) {
        b("#ffd067", x * 0.35, 7, -4.94, 0.09, 1.72, 0.11).rotation.z =
          -x * 0.35;
        for (let j = 0; j < 3; j++)
          bud(
            p,
            "#ffce60",
            x * (0.46 + j * 0.07),
            7.21 + j * 0.23,
            -4.9,
            0.16,
            0.22,
          );
      }
    }
    if (i === 2) {
      for (let j = 0; j < 6; j++) {
        const a = (j * Math.PI) / 3;
        bud(
          p,
          "#ec7666",
          Math.sin(a) * 0.68,
          7.02 + Math.cos(a) * 0.68,
          -4.97,
          0.49,
        );
      }
      bud(p, "#ffc649", 0, 7.02, -4.69, 0.47);
      for (const sign of [-1, 1]) {
        b(wood, sign * 5.4, 2, -2.8, 0.24, 4, 0.24);
        for (let j = 0; j < 16; j++)
          bud(
            p,
            j % 4 ? "#45783e" : "#f6a3a1",
            sign * (5.4 + Math.sin(j) * 0.27),
            j * 0.25,
            -2.7,
            0.32,
          );
      }
    }
    if (i === 3) {
      bud(p, "#d44528", 0, 7.04, -4.9, 0.91);
      b(wood, 0.05, 8, -4.9, 0.15, 0.56, 0.14).rotation.z = -0.37;
      bud(p, "#7dad39", 0.47, 8, -4.86, 0.46, 0.22);
      for (const sign of [-1, 1])
        for (let j = 0; j < 6; j++)
          b(
            cream,
            sign * 8.39,
            4.83,
            -14 + j * 1.6,
            5.7,
            0.12,
            0.14,
          ).rotation.z = -sign * 0.33;
    }
    const prize = group(scene, w.x + 3, p.position.y, w.z - 1.4);
    if (i === 0) {
      box(prize, "#a03327", 0, 0.67, 0, 1.6, 1.3, 0.87);
      box(prize, cream, 0, 1.1, 0, 1.27, 0.76, 0.95);
      for (const sign of [-1, 1])
        box(
          prize,
          roof,
          sign * 0.29,
          1.23,
          0.49,
          0.72,
          0.058,
          0.05,
        ).rotation.z = sign * 0.54;
    } else if (i === 1) {
      for (const x of [-0.42, 0.42]) {
        bud(prize, "#cc9a54", x, 0.61, 0, 0.61, 0.84);
        bud(prize, "#f4c575", x, 1.35, 0, 0.25);
        box(prize, wood, x, 1.2, 0, 0.51, 0.11, 0.48);
      }
    } else {
      box(prize, wood, 0, 0.42, 0, 1.46, 0.82, 1.04);
      for (const x of [-0.45, 0, 0.45]) {
        box(prize, i === 2 ? "#6d922d" : cream, x, 1.04, 0, 0.34, 0.74, 0.28);
        bud(
          prize,
          i === 2 ? "#ff96a0" : "#8ea837",
          x,
          i === 2 ? 1.55 : 1.12,
          0.16,
          i === 2 ? 0.34 : 0.136,
        );
      }
    }
    batch(prize);
    prizes.push(prize);
    for (const sign of [-1, 1])
      for (let j = 0; j < 5; j++) {
        const x = sign * (10 + j * 4);
        if (i === 1) {
          for (let k = 0; k < 5; k++)
            b(
              k % 2 ? "#e7bd50" : "#f5d269",
              x,
              0.42,
              20.7 + k * 1.14,
              3.95,
              0.86,
              1.08,
            );
        } else {
          tree(trees, w.x + x, w.z + 21, 5 + rand() * 3, i === 0, i === 2);
          if (i === 3)
            for (let a = 0; a < 8; a++)
              bud(
                p,
                "#ed5125",
                x + rand() * 3 - 1.5,
                3 + rand() * 1.6,
                22.63,
                0.29,
              );
        }
      }
    batch(p);
    p.traverse((m) => {
      if (m instanceof T.Mesh) m.castShadow = m.receiveShadow = true;
    });
  });
  batch(trees);
  return (time: number, done: number[], target?: Loc, eye?: Loc) => {
    for (const rail of rails) {
      rail.frame.visible = true;
      if (!target || !eye || Math.abs(eye.x - target.x) < 0.01) continue;
      const u = (rail.x - target.x) / (eye.x - target.x);
      if (
        u > 0 &&
        u < 1.1 &&
        Math.abs(target.z + (eye.z - target.z) * u - rail.z) < 10
      )
        rail.frame.visible = false;
    }
    ribbons.visible = done.length === 4;
    if (rotor) rotor.rotation.z = time * 0.58;
    prizes.forEach((p, i) => (p.visible = done.includes(i)));
  };
}

export const tasks = [
  [
    "雨快来了，给花街的信要装进什么？",
    "藤篮",
    "油布邮袋",
    1,
    "篮子挡不住雨，再找找防水的。",
  ],
  [
    "坡路很长，怎样替母马装两袋麦子？",
    "两侧各一袋",
    "都挂在左边",
    0,
    "两边一样重，走坡路才稳。",
  ],
  [
    "驿站窗台只有一只细口瓶，挑哪一束？",
    "三枝杏花",
    "整盆绣球",
    0,
    "花盆比瓶口大，换几枝小花吧。",
  ],
  [
    "牧场要留到春天才播种，哪包种子适合带走？",
    "刚泡过水的",
    "晾干封好的",
    1,
    "泡过水的种子会提前发芽。",
  ],
] as const;
export function help(done: number[], i: number, choice: number) {
  if (!tasks[i] || choice !== tasks[i][3]) return false;
  if (!done.includes(i)) done.push(i);
  return true;
}
