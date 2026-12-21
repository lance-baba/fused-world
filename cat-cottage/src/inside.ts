import { translate } from "./locale.ts";
import * as T from "three/webgpu";
import { group, mesh, box, batch, rod, signSurface } from "./art.ts";
import { wards, homes, distanceTo, type Loc } from "./valley.ts";
import { parcel } from "./keepers.ts";

export const doors = wards.flatMap((w, i) =>
  [[0, 0], ...homes].map(([dx, dz], k) => {
    const bakery = i === 3 && k === 5;
    const resident = [
      [0, 1],
      [1, 2],
      [2, 2],
      [3, 1],
      [3, 2],
    ].findIndex(([j, l]) => j === i && l === k);
    const name =
      k === 0
        ? w.place
        : bakery
          ? "麦香面包房"
          : resident >= 0
            ? ["边牧的家", "母马的家", "虎斑猫的家", "小鹿的家", "野兔的家"][
                resident
              ]
            : w.name + " · " + k + " 号屋";
    return {
      x: w.x + dx,
      z: w.z + dz + (k ? 5.3 : 1),
      name,
      i,
      k,
      bakery,
      resident,
      delivery: bakery ? 1 : k === 0 ? [2, -1, 0, -1][i] : -1,
    };
  }),
);
for (const [i, x, z, name] of [
  [0, -10, -14, "犬庄起居室"],
  [1, 10, -14, "风车马厩"],
  [2, -10, 1.2, "猫庄茶室"],
  [3, 10, 1.2, "合院客舍"],
] as const)
  doors.push({
    x,
    z,
    i,
    k: 8,
    name,
    bakery: false,
    resident: -1,
    delivery: -1,
  });
export type Door = (typeof doors)[number];
export function nearby(pos: Loc) {
  let near: Door | undefined,
    d = Infinity;
  for (const door of doors) {
    const r = distanceTo(pos, door);
    if (r < d && r < (door.k ? 4.4 : 10) && pos.z >= door.z - 1.65) {
      near = door;
      d = r;
    }
  }
  return near;
}
export function roomFree(x: number, z: number) {
  return (
    Math.abs(x) < 4.16 &&
    Math.abs(z) < 3.66 &&
    !(z < -1.21 && Math.abs(x) < 2.42) &&
    !(x < -2.9 && z < 1.63) &&
    !(x > 2.7 && z < 2.25)
  );
}
const cream = "#ffebbd",
  wood = "#77492e",
  honey = "#ce8549",
  ink = "#495f56";
export function interior(door: Door) {
  const scene = new T.Scene(),
    p = group(scene),
    accent = wards[door.i].roof;
  const sky = new T.HemisphereLight("#fff6df", "#ffd09c", 1.68),
    sun = new T.DirectionalLight("#ffe6ae", 2.15);
  sun.position.set(-3, 6, 3);
  scene.add(sky, sun);
  const b = (
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => box(p, c, x, y, z, w, h, d);
  const round = new T.IcosahedronGeometry(1, 1);
  const bead = (c: string, x: number, y: number, z: number, s: number) =>
    mesh(p, round, c, x, y, z).scale.setScalar(s);
  for (let k = 0; k < 20; k++)
    b(
      ["#c58954", "#d99a64", "#d5985f"][(door.k + k) % 3],
      0,
      -0.06,
      k * 0.4 - 3.8,
      9,
      0.12,
      0.398,
    );
  for (const a of [-1, 1]) {
    b(cream, 0, 2.4, a * 4, 9, 4.8, 0.12);
    b(cream, a * 4.5, 2.4, 0, 0.12, 4.8, 8);
    for (const y of [0.5, 4.3]) {
      b(wood, 0, y, a * 3.87, 9, 0.16, 0.19);
      b(wood, a * 4.39, y, 0, 0.15, 0.16, 8);
    }
    for (const x of [-4, -1.63, 1.63, 4])
      b(wood, x, 2.4, a * 3.9, 0.17, 4.8, 0.16);
    b(wood, a * 2.81, 2.32, -3.8, 2.08, 2.58, 0.17);
    b("#92cad0", a * 2.81, 2.32, -3.68, 1.89, 2.36, 0.14);
    b("#90b467", a * 2.81, 1.48, -3.6, 1.84, 0.66, 0.08);
    b(cream, a * 2.81, 2.32, -3.51, 0.09, 2.37, 0.1);
    b(cream, a * 2.81, 2.32, -3.51, 1.9, 0.1, 0.1);
    for (const side of [-1, 1])
      b(accent, a * 2.81 + side * 0.94, 2.41, -3.43, 0.35, 2.78, 0.17);
    b(accent, a * 2.81, 3.61, -3.38, 2.36, 0.34, 0.19);
  }
  b(wood, 0, 4.75, 0, 9, 0.2, 8);
  for (const z of [-3, -1, 1, 3]) b(honey, 0, 4.48, z, 9, 0.3, 0.2);
  b(wood, 0, 1.6, 3.86, 2.33, 3.2, 0.22);
  b(accent, 0, 1.52, 3.71, 2.06, 3.04, 0.14);
  bead("#ffc75e", 0.71, 1.4, 3.6, 0.096);
  for (let i = 0; i < 4; i++)
    rod(
      p,
      [accent, cream, accent, "#e8b874"][i],
      0,
      0.012 + i * 0.007,
      0.74,
      2 - i * 0.12,
      0.012,
    ).scale.z = 0.75;
  rod(p, wood, 0, 4, 0, 0.04, 1);
  rod(p, accent, 0, 3.46, 0, 0.32, 0.38, 0.66);
  bead("#ffdd94", 0, 3.21, 0, 0.19);
  // Workbench, coloured cupboard, bookcase and household bedding.
  b(wood, 0, 0.5, -2.45, 4, 1, 1.38);
  b(honey, 0, 1.04, -2.45, 4.16, 0.16, 1.5);
  for (const x of [-1.24, 0, 1.24]) {
    b(accent, x, 0.53, -1.74, 1.09, 0.74, 0.09);
    bead("#ffdc84", x, 0.71, -1.62, 0.06);
  }
  for (let j = 0; j < 4; j++) {
    b(wood, -3.98, 0.35 + j * 0.75, -0.85, 0.93, 0.12, 3.9);
    for (let k = 0; k < 9; k++)
      b(
        [cream, accent, "#b25137", ink][(k + j + door.k) % 4],
        -3.95,
        0.68 + j * 0.75,
        -2.35 + k * 0.37,
        0.51,
        0.46 + (k % 3) * 0.06,
        0.28,
      );
  }
  const studio = !door.k || door.bakery;
  b(wood, 3.72, 0.37, 0, 1.38, 0.74, 3.57);
  if (!studio) {
    b(accent, 3.65, 0.83, 0.1, 1.48, 0.28, 3.25);
    b(cream, 3.62, 1, -1.17, 1.34, 0.24, 0.67);
    b("#e7aa65", 3.63, 1.01, 0.86, 1.52, 0.17, 1.46);
  } else {
    for (let j = 0; j < 3; j++) {
      const item = group(p, 3.63, 1.16, -1.1 + j * 1.07);
      parcel(item, door.bakery ? 1 : door.i);
      item.rotation.y = Math.PI / 2;
    }
  }
  for (const x of [-1.48, 1.48]) {
    rod(p, accent, x, 1.32, -2.52, 0.22, 0.43, 0.165);
    for (let k = -1; k <= 1; k++) {
      b(ink, x + k * 0.14, 1.68, -2.51, 0.046, 0.46, 0.046);
      bead(
        k ? "#f39574" : "#ffc447",
        x + k * 0.14,
        1.97 - Math.abs(k) * 0.1,
        -2.51,
        0.112,
      );
    }
  }
  // Each trade has a working wall rather than a generic counter.
  if (studio) {
    if (door.i === 0 && !door.bakery) {
      b(wood, 0, 1.87, -3.65, 2.54, 0.98, 0.18);
      for (let row = 0; row < 2; row++)
        for (let col = -2; col <= 2; col++) {
          b("#47372d", col * 0.48, 1.67 + row * 0.43, -3.53, 0.4, 0.36, 0.08);
          if ((col + row) % 3 !== 0)
            b(cream, col * 0.48, 1.6 + row * 0.43, -3.47, 0.34, 0.17, 0.06);
        }
    } else if (door.i === 1 || door.bakery) {
      for (let j = -2; j <= 2; j++) {
        b(wood, j * 0.46, 3.94, -3.2, 0.041, 0.72, 0.04);
        for (const sign of [-1, 1])
          mesh(
            p,
            round,
            "#e3a538",
            j * 0.46 + sign * 0.09,
            3.53,
            -3.2,
          ).scale.set(0.1, 0.34, 0.11);
      }
      for (let j = 0; j < 3; j++)
        rod(p, wood, -3.54, 2.84, -1.72 + j * 0.96, 0.34, 0.58, 0.41);
    } else {
      for (const x of [-2.58, 2.58]) {
        rod(p, wood, x, 3.59, -2.62, 0.016, 1.92);
        rod(p, "#b35232", x, 2.63, -2.62, 0.32, 0.39, 0.21);
        for (let j = 0; j < 10; j++) {
          const z = -2.62 + 0.26 * Math.cos(j * 2.4);
          bead(
            "#58934c",
            x + 0.27 * Math.sin(j * 2.4),
            2.82 + j * 0.035,
            z,
            0.16,
          );
          if (door.i === 2)
            bead(
              j % 2 ? "#ffd761" : "#fd8775",
              x + 0.27 * Math.sin(j * 2.4),
              3.03 + j * 0.032,
              z,
              0.106,
            );
        }
      }
      if (door.i === 3)
        for (let j = -2; j <= 2; j++) {
          b(wood, j * 0.43, 1.22, -2.33, 0.4, 0.22, 0.36);
          bead("#8cbb48", j * 0.43, 1.5, -2.33, 0.145);
        }
    }
  } else {
    for (let j = 0; j < 6; j++)
      b(
        j % 2 ? accent : cream,
        0.68 + j * 0.14,
        1.28,
        -2.55,
        0.105,
        0.31 + j * 0.045,
        0.49,
      );
    rod(p, honey, -0.64, 1.4, -2.45, 0.05, 0.56);
    rod(p, cream, -0.64, 1.75, -2.45, 0.18, 0.37, 0.36);
  }
  for (let i = 0; i < 13; i++) {
    b(wood, (i - 6) * 0.63, 3.69, -3.02, 0.65, 0.03, 0.04).rotation.z =
      0.012 * (i - 6);
    bead("#ffd77e", (i - 6) * 0.63, 3.58 + 0.012 * (i - 6) ** 2, -3.02, 0.081);
  }
  if (door.bakery)
    for (let i = 0; i < 4; i++)
      mesh(p, round, "#da8336", -0.86 + i * 0.55, 1.29, -2.96).scale.set(
        0.24,
        0.18,
        0.36,
      );
  b(wood, 0, 2.86, -3.79, 2.91, 0.84, 0.16);
  const sign = signSurface(512, 128, (c) => {
    c.fillStyle = accent;
    c.fillRect(0, 0, 512, 128);
    c.fillStyle = cream;
    c.textAlign = "center";
    c.font = "bold 54px sans-serif";
    c.fillText(translate(door.name), 256, 84, 488);
  });
  mesh(
    p,
    new T.PlaneGeometry(2.75, 0.71),
    new T.MeshLambertMaterial({ map: sign }),
    0,
    2.86,
    -3.69,
  );
  batch(p, true);
  const gift = group(scene, 0, door.bakery ? 1.5 : 1.37, -2.08);
  if (door.delivery >= 0) {
    parcel(gift, door.delivery);
    gift.rotation.y = -Math.PI / 2;
    if (!door.bakery) gift.scale.setScalar(1.65);
  }
  return { scene, gift };
}
