import * as T from "three/webgpu";
import { box, rod, mesh, group, batch, type Parent } from "./art.ts";

const gem = new T.IcosahedronGeometry(1, 1);
const leaf = new T.IcosahedronGeometry(1, 0);
const wood = "#965837",
  honey = "#de9956",
  cream = "#fff0c7",
  sage = "#468060";
// North side of each lawn. Keep the house approach and the crossing clear.
export const features = [
  [-87, -56.6],
  [97, -56.6],
  [-35, 58],
  [43, 58],
  [83, 58],
] as const;
export const blocked = (x: number, z: number) =>
  features.some(([u, v]) => Math.abs(x - u) < 1.92 && Math.abs(z - v) < 1.26);

export function shelter(
  parent: Parent,
  i: number,
  x: number,
  y: number,
  z: number,
) {
  const root = group(parent, x, y, z);
  const b = (
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => box(root, c, x, y, z, w, h, d);
  function oval(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d = w,
  ) {
    const p = mesh(root, gem, c, x, y, z);
    p.scale.set(w, h, d);
    return p;
  }
  oval("#7f9c49", 0, 0.012, 0, 1.85, 0.065, 1.11);
  if (i === 0) {
    // Agility hoop with a striped rim and a scattering of rubber balls.
    for (const side of [-1, 1]) {
      b(sage, side, 0.59, 0, 0.15, 1.16, 0.16);
      b(honey, side, 0.1, 0, 0.34, 0.14, 1.1);
      oval("#efb832", side, 1.18, 0, 0.135, 0.135);
    }
    for (let j = 0; j < 12; j++)
      mesh(
        root,
        new T.TorusGeometry(0.78, 0.092, 7, 6, Math.PI / 6),
        j % 2 ? cream : "#d75134",
        0,
        1.12,
        0,
      ).rotation.z = (j * Math.PI) / 6;
    for (let j = 0; j < 3; j++)
      oval(
        ["#cb4828", "#ffc843", "#2f9890"][j],
        -0.8 + j * 0.38,
        0.21,
        0.63,
        0.174,
        0.174,
      );
  } else if (i === 1) {
    for (let j = 0; j < 3; j++) {
      const x = j === 2 ? -0.5 : -1.03 + j * 1.1,
        y = j === 2 ? 1.13 : 0.39;
      b("#efb343", x, y, -0.35, 1.09, 0.73, 0.98);
      for (const d of [-1, 1])
        b("#a26e34", x + d * 0.32, y, -0.35, 0.061, 0.76, 1);
      for (let k = 0; k < 5; k++)
        b("#ffd974", x, y - 0.24 + k * 0.12, 0.15, 0.95, 0.019, 0.012);
    }
    b(wood, 0.34, 0.39, 0.59, 2.23, 0.69, 0.69);
    b("#72cfcc", 0.34, 0.75, 0.59, 2.1, 0.04, 0.53);
    for (const x of [-0.7, 1.38]) b(honey, x, 0.41, 0.59, 0.14, 0.79, 0.84);
    for (const z of [0.22, 0.96]) b(honey, 0.34, 0.78, z, 2.25, 0.14, 0.12);
  } else if (i === 2) {
    b(wood, 0, 0.13, 0, 2.84, 0.22, 1.42);
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 0.95,
        h = [0.82, 2.21, 1.47][j];
      rod(root, "#e3b376", x, h / 2, 0, 0.123, h);
      for (let k = 0; k < 8; k++)
        rod(root, cream, x, 0.26 + k * 0.067, 0, 0.132, 0.025);
      b(honey, x, h, 0, 1.14, 0.15, 1.01);
      oval("#e6866d", x, h + 0.13, 0, 0.53, 0.102, 0.445);
    }
    b("#f7c17a", 0, 2.82, 0, 1.22, 1.05, 1);
    oval("#54372d", 0, 2.79, 0.509, 0.364, 0.388, 0.029);
    for (const d of [-1, 1])
      b(sage, 0.375 * d, 3.5, 0, 0.96, 0.14, 1.36).rotation.z = -d * 0.54;
    b(wood, 0.68, 1.89, 0, 0.018, 0.65, 0.018);
    oval("#e4583d", 0.68, 1.57, 0, 0.11, 0.11);
  } else if (i === 3) {
    for (const d of [-1, 1]) {
      rod(root, wood, 0.89 * d, 1.96, -0.18, 0.135, 3.9, 0.27);
      for (let j = 0; j < 5; j++)
        oval(
          ["#537545", "#729947", "#a5b94f"][j % 3],
          0.87 * d + Math.cos(j * 2) * 0.93,
          3.46 + j * 0.32,
          Math.sin(j * 2) * 0.8,
          1.52,
          1.07,
          1.37,
        );
    }
    oval("#7dc6be", 0, 0.095, 0.28, 1.1, 0.049, 0.59);
    for (let k = 0; k < 15; k++)
      oval(
        ["#aa9375", "#7b8064", "#ccc39d"][k % 3],
        1.1 * Math.cos(0.42 * k),
        0.12,
        0.28 + 0.59 * Math.sin(0.42 * k),
        0.22,
        0.19,
        0.16,
      );
  } else {
    oval("#739944", 0, 0.07, 0, 1.69, 1.04, 1.03);
    oval("#abb944", 0, 0.46, -0.08, 1.45, 0.77, 0.9);
    oval("#a76d44", 0, 0.19, 0.69, 0.73, 0.76, 0.47);
    oval("#462e25", 0, 0.16, 0.78, 0.55, 0.61, 0.43);
    for (let j = 0; j < 16; j++) {
      const x = Math.sin(5 * j) * 1.23,
        h = 1.24 - 0.33 * x * x;
      oval(
        j % 2 ? "#fff2d5" : "#f6be40",
        x,
        h,
        Math.cos(j) * 0.27,
        0.085,
        0.081,
      );
    }
  }
  batch(root, true);
  return root;
}

export function gardens(
  parent: Parent,
  height: (x: number, z: number) => number,
) {
  let state = 371;
  const rand = () => (state = (state * 16807) % 2147483647) / 2147483647;
  features.forEach(([x, z], i) => {
    const p = group(parent, x, height(x, z), z);
    shelter(p, i, 0, 0, 0);
    const colors = [
      ["#ffc537", "#ffeeae"],
      ["#e6aa31", "#fff3a7"],
      ["#ff847e", "#fff0db"],
      ["#f2eee3", "#985eb4"],
      ["#feecde", "#e68cba"],
    ][i];
    for (let k = 0; k < 182; k++) {
      const u = rand() * 12 - 10,
        v = (k % 2 ? 2 : 12) + rand() * 1.44;
      const world = z + v;
      if (Math.abs(u + 4) < 1.1 || Math.abs(world - (i < 2 ? -52 : 64)) < 2.6)
        continue;
      const h = 0.1 + 0.22 * rand(),
        y = height(x + u, world) - p.position.y;
      for (const d of [-1, 1]) {
        const m = mesh(
          p,
          leaf,
          rand() > 0.5 ? "#80ab4d" : "#679244",
          u + d * 0.052,
          y + h * 0.39,
          v,
        );
        m.scale.set(0.05, h * 0.56, 0.037);
        m.rotation.z = -d * 0.55;
      }
      if (k % 3 === 0)
        mesh(p, gem, colors[k % 2], u, y + h, v).scale.set(0.084, 0.07, 0.084);
    }
    batch(p, true);
  });
}
