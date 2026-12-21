import { shelter } from "./habitats.ts";
import * as T from "three/webgpu";
import { surface, group, box, mesh, batch, rod } from "./art.ts";
import type { Place } from "./pasture.ts";

// The same gable, stable doors and blades appear on the village overview.
export function lodge(parent: T.Group, place: Place, mini = false) {
  const barn = place === "ranch";
  const cream = "#fff0ce",
    wood = "#815138",
    roof = barn ? "#593f41" : "#244b5d",
    wall = barn ? "#b54830" : "#ffd181";
  const facade = (
    color: string,
    x: number,
    y: number,
    w: number,
    h: number,
    z = 2.56,
  ) => box(parent, color, x, y, z, w, h, 0.14);
  box(parent, wall, 0, 2.1, 0, 10, 4.2, 5);
  for (const sign of [-1, 1]) {
    box(parent, roof, sign * 2.75, 5.43, 0, 6.28, 0.34, 6.1).rotation.z =
      -sign * 0.46;
    facade(cream, sign * 2.75, 5.43, 6.28, 0.21, 3.08).rotation.z =
      -sign * 0.46;
    facade(cream, sign * 4.88, 2.05, 0.23, 4);
    facade(wood, sign * 3.32, 2.42, 1.85, 1.9);
    facade("#416471", sign * 3.32, 2.42, 1.6, 1.62, 2.68);
    facade(cream, sign * 3.32, 2.42, 0.085, 1.7, 2.78);
    facade(cream, sign * 3.32, 2.42, 1.7, 0.085, 2.78);
    facade(cream, sign * 1.76, 1.84, 0.2, 3.68);
    facade(barn ? "#763a28" : "#457778", sign * 0.82, 1.76, 1.62, 3.5);
    for (const j of [-1, 1])
      facade(cream, sign * 0.82, 1.74, 0.115, 3.64, 2.68).rotation.z = j * 0.42;
  }
  for (let i = 0; i < 12; i++)
    box(parent, wall, 0, 4.3 + i * 0.205, 0, 10 - i * 0.82, 0.216, 5);
  facade(cream, 0, 4.02, 10.1, 0.19);
  facade(cream, 0, 3.57, 3.75, 0.22);
  facade(cream, 0, 5.16, 1.27, 1.27);
  facade("#39575b", 0, 5.16, 1, 1, 2.7);
  if (!mini)
    for (let i = 0; i < 31; i++) {
      const x = -4.6 + i * 0.306;
      if (Math.abs(x) > 1.9)
        facade(barn ? "#d46845" : "#edb163", x, 2, 0.042, 3.9, 2.51);
    }
  if (!barn) {
    box(parent, cream, 3.7, 6.29, -0.8, 0.93, 2.9, 1.1);
    box(parent, roof, 3.7, 7.74, -0.8, 1.14, 0.36, 1.36);
  }
}
export function mill(parent: T.Group) {
  const cream = "#fff2d2",
    wood = "#86462a";
  rod(parent, cream, 0, 3, 0, 1.1, 6, 1.78);
  rod(parent, "#bd5435", 0, 6.92, 0, 0.1, 2, 1.55);
  for (let i = 0; i < 3; i++)
    box(parent, wood, 0, 1 + i * 1.75, 1.6 - i * 0.18, 0.47, 0.81, 0.22);
  const blades = group(parent, 0, 5.95, 1.91);
  for (let i = 0; i < 4; i++) {
    const a = (Math.PI * i) / 2;
    const arm = group(blades);
    arm.rotation.z = a;
    box(arm, wood, 0, 2, 0, 0.14, 4, 0.17);
    box(arm, cream, 0.38, 2.56, 0, 0.65, 2.85, 0.086);
    for (let j = 0; j < 5; j++)
      box(arm, wood, 0.38, 1.12 + 0.71 * j, 0.049, 0.76, 0.062, 0.026);
  }
  rod(blades, "#eab349", 0, 0, 0, 0.37, 0.58).rotation.x = Math.PI / 2;
  batch(blades, true);
  return blades;
}
export function grounds(place: Place) {
  const scene = new T.Scene(),
    barn = place === "ranch";
  const sky = surface(32, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 340);
    g.addColorStop(0, "#80cfe0");
    g.addColorStop(0.58, "#ffebbb");
    g.addColorStop(1, "#ffffd8");
    c.fillStyle = g;
    c.fillRect(0, 0, 32, 512);
  });
  scene.background = sky;
  scene.fog = new T.FogExp2("#ffe6bd", 0.016);
  const sun = new T.DirectionalLight("#fff0c8", 2.47);
  sun.position.set(-12, 23, 14);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -19,
    right: 19,
    bottom: -18,
    top: 18,
    near: 0.1,
    far: 62,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.bias = -0.00028;
  sun.shadow.normalBias = 0.014;
  scene.add(sun, new T.HemisphereLight("#fff5e3", "#b6b599", 1.82));
  let seed = 10321;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const field = surface(512, 512, (c) => {
    c.fillStyle = barn ? "#aec25c" : "#93bd68";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 28000; i++) {
      c.fillStyle = ["#40571a25", "#fff6a230", "#f8ce7433"][i % 3];
      c.fillRect(rand() * 512, rand() * 512, 1.35, 1 + rand() * 4);
    }
  });
  field.wrapS = field.wrapT = T.RepeatWrapping;
  field.repeat.set(28, 28);
  const floor = mesh(
    scene,
    new T.PlaneGeometry(160, 160),
    new T.MeshLambertMaterial({ map: field }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  const near = group(scene),
    rear = group(scene),
    hills = group(scene);
  const simple = new T.IcosahedronGeometry(1, 0),
    round = new T.IcosahedronGeometry(1, 1);
  function oval(
    g: T.Group,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
  ) {
    const m = mesh(g, w > 0.8 ? round : simple, color, x, y, z);
    m.scale.set(w, h, d);
    return m;
  }
  for (let i = 0; i < 21; i++) {
    const x = i * 5 - 50;
    oval(
      hills,
      i % 2 ? "#4b8881" : "#86a665",
      x,
      -2,
      -34 - rand() * 20,
      10 + rand() * 12,
      8 + rand() * 11,
      15,
    );
  }
  for (let i = 0; i < 36; i++) {
    const x = i % 4 === 0 ? (i % 8 ? 17 : -17) : rand() * 46 - 23;
    const z = i % 4 === 0 ? rand() * 18 - 14 : -18 - rand() * 7;
    const h = 2.65 + rand() * 4;
    box(rear, "#79523c", x, 1.6, z, 0.35, 3.2, 0.37);
    for (let j = 0; j < 3; j++)
      oval(
        rear,
        ["#488058", "#609345", "#98ad49"][j],
        x + Math.sin(j * 2) * 1.13,
        h * (0.63 + j * 0.21),
        z + Math.cos(j * 2),
        h * 0.34,
        h * 0.48,
        h * 0.34,
      );
  }
  const house = group(rear, barn ? 3 : 0, 0, -13);
  lodge(house, place);
  const sails = barn ? mill(group(scene, -7.4, 0, -12)) : undefined;
  const post = "#fce7bf";
  for (let j = 0; j <= 12; j++) {
    const x = -12 + j * 2;
    box(rear, post, x, 0.72, -7.95, 0.17, 1.44, 0.18);
    for (const k of [-1, 1])
      box(rear, post, 12 * k, 0.72, j * 1.5 - 7.95, 0.17, 1.44, 0.18);
  }
  for (const y of [0.56, 1.11]) {
    box(rear, post, 0, y, -7.95, 24, 0.18, 0.14);
    for (const k of [-1, 1]) box(rear, post, k * 12, y, 1.05, 0.14, 0.18, 18);
  }
  if (!barn)
    for (const sign of [-1, 1]) {
      box(rear, "#845837", sign * 8, 2.56, -7.91, 0.13, 5.12, 0.13);
      const cord = group(rear, sign * 4, 4.39, -7.91);
      cord.rotation.z = 0.17 * sign;
      box(cord, "#81583f", 0, 0, 0, 8.2, 0.045, 0.05);
      for (let j = 0; j < 8; j++)
        mesh(
          cord,
          new T.ConeGeometry(0.41, 0.76, 3),
          ["#dd563a", "#ffca4d", "#43877b", "#fff8db"][j % 4],
          j - 3.5,
          -0.34,
          0,
        ).rotation.z = Math.PI;
    }
  for (let i = 0; i < 270; i++) {
    const x = rand() * 23 - 11.5,
      z = rand() * 15 - 7.5;
    if (Math.abs(x) < 9.7 && Math.abs(z) < 6.25) continue;
    const h = 0.22 + rand() * 0.43;
    for (const sign of [-1, 1])
      oval(
        near,
        "#64904a",
        x + sign * 0.1,
        h * 0.33,
        z,
        0.11,
        h * 0.36,
        0.084,
      ).rotation.z = -0.73 * sign;
    box(near, "#57743c", x, h * 0.45, z, 0.03, h * 0.9, 0.03);
    oval(
      near,
      ["#fff6da", "#ffbd34", "#ec7757", "#f7ebbf"][i % 4],
      x,
      h,
      z,
      0.14,
      0.12,
      0.14,
    );
  }
  shelter(rear, barn ? 1 : 0, 8.55, 0, -6.45);
  batch(near);
  batch(hills);
  batch(rear, true);
  rear.traverse((o) => {
    if (o instanceof T.Mesh) o.receiveShadow = o.castShadow = true;
  });
  return { scene, sails };
}
