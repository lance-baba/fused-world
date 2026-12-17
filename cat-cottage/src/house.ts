import * as T from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { surface, mesh, box, rod, ball, group, shadow, batch } from "./art.ts";
import { solids } from "./roam.ts";
export async function loadHouse() {
  const loader = new T.TextureLoader();
  const [oak, garden] = await Promise.all(
    ["oak", "garden"].map(async (name) => {
      const m = await loader.loadAsync("./" + name + ".webp");
      m.colorSpace = T.SRGBColorSpace;
      m.anisotropy = 4;
      return m;
    }),
  );
  return { oak, garden };
}
export function house({ oak, garden }: Awaited<ReturnType<typeof loadHouse>>) {
  const scene = new T.Scene();
  scene.background = new T.Color("#c6dddf");
  const sun = new T.DirectionalLight("#fff0ce", 3.65);
  sun.position.set(-16, 13, -7);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -16,
    right: 16,
    top: 16,
    bottom: -16,
    near: 0.1,
    far: 50,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.bias = -0.00024;
  sun.shadow.normalBias = 0.016;
  sun.shadow.radius = 2.25;
  const fill = new T.DirectionalLight("#ffebe0", 0.64);
  fill.position.set(4, 7, 3);
  scene.add(sun, new T.HemisphereLight("#f1f5ff", "#e6bf9d", 1.49), fill);
  let seed = 237;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const plaster = surface(512, 512, (c) => {
    c.fillStyle = "#e0d6c3";
    c.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 60000; k++) {
      c.fillStyle = k % 2 ? "#795e400f" : "#fffff522";
      c.fillRect(rand() * 512, rand() * 512, 2, 1);
    }
    const g = c.createLinearGradient(0, 0, 0, 512);
    for (const [v, a] of [
      [0, 0.64],
      [0.18, 0.05],
      [0.78, 0.03],
      [1, 0.35],
    ])
      g.addColorStop(v, "rgba(50,30,18," + a + ")");
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 512);
  });
  const straw = surface(512, 1024, (c) => {
    c.fillStyle = "#cfc29b";
    c.fillRect(0, 0, 512, 1024);
    for (let k = 0; k < 512; k += 2) {
      c.fillStyle = "rgba(65,48,22," + (0.07 + rand() * 0.26) + ")";
      c.fillRect(k, 0, 1, 1024);
      for (let j = 0; j < 1024; j += 16) {
        c.fillStyle = "rgba(255,254,207," + rand() * 0.44 + ")";
        c.fillRect(k + 1, j, 1, 15);
      }
    }
    for (const x of [0, 495]) {
      c.fillStyle = "#303830";
      c.fillRect(x, 0, 17, 1024);
      for (let y = 0; y < 1024; y += 10) {
        c.fillStyle = "#79846555";
        c.fillRect(x + 4, y, 8, 6);
      }
    }
    c.strokeStyle = "#685036";
    c.lineWidth = 4;
    c.strokeRect(0, 0, 512, 1024);
  });
  const timber = new T.MeshLambertMaterial({ map: oak, color: "#835943" });
  const pale = new T.MeshLambertMaterial({ map: oak, color: "#e0bea7" });
  const lime = new T.MeshLambertMaterial({ map: plaster });
  const mat = new T.MeshLambertMaterial({ map: straw });
  const paper = new T.MeshLambertMaterial({
    color: "#fff2d6",
    emissive: "#524230",
  });
  const pieces = new Map<T.Material, T.BufferGeometry[]>();
  function block(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const g = new T.BoxGeometry(w, h, d);
    g.translate(x, y, z);
    if (!pieces.has(m)) pieces.set(m, []);
    pieces.get(m)!.push(g);
  }
  const beam = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => block(timber, x, y, z, w, h, d);
  // Open west gallery, two sliding partitions and continuous lintels.
  for (let k = 0; k < 4; k++) block(pale, 0, -0.124, -9 + k * 6, 22, 0.21, 6);
  for (let j = 0; j < 2; j++)
    for (let k = 0; k < 4; k++) {
      const g = new T.PlaneGeometry(4.08, 5.74);
      g.rotateX(-Math.PI / 2).translate(-3.65 + 4.08 * k, 0, 3.1 + 5.74 * j);
      if (!pieces.has(mat)) pieces.set(mat, []);
      pieces.get(mat)!.push(g);
    }
  for (const s of [-1, 1]) {
    block(lime, 0, 4, 12.1 * s, 22, 8, 0.2);
    for (let j = -10; j <= 10; j += 5) beam(j, 4, 11.91 * s, 0.16, 8, 0.18);
    for (const y of [0.16, 5.86, 7.81]) beam(0, y, 11.9 * s, 22, 0.27, 0.21);
  }
  block(lime, 11.1, 4, 0, 0.2, 8, 24);
  for (const x of [-11, -6, 10.96]) {
    for (const y of [0.09, 5.88, 7.79])
      beam(x, y, 0, 0.23, y < 1 ? 0.172 : 0.26, 24);
    for (let j = -12; j <= 12; j += 4) {
      if (x !== -6) beam(x, 4, j, 0.19, 8, 0.2);
      if (x === -11 && j < 12) {
        beam(x, 3, j + 2, 0.067, 6, 0.085);
        beam(x, 1.04, j + 2, 0.12, 0.12, 4);
      }
    }
  }
  for (let j = -10; j <= 10; j += 4) beam(0, 7.65, j, 22, 0.35, 0.22);
  beam(0, 7.99, 0, 22, 0.1, 24);
  for (const [i, o] of solids.entries()) {
    const { x, z, w, h, d } = o;
    const along = i < 2;
    if (i < 4) {
      block(i < 2 ? lime : paper, x, h / 2, z, w, h, d);
      const width = along ? w : d;
      const grid = (l: number, y: number, b: number, t: number) =>
        beam(
          x + (along ? l : 0),
          y,
          z + (along ? 0 : l),
          along ? b : w + 0.08,
          t,
          along ? d + 0.08 : b,
        );
      for (const s of [-1, 1]) grid(s * (width / 2 - 0.05), 4, 0.17, 8);
      for (const y of [0.19, 5.85, 7.83]) grid(0, y, width, 0.28);
      if (!along) {
        for (let j = 1; j < 8; j++)
          grid(width * (j / 8 - 0.5), 2.95, 0.047, 5.66);
        for (let j = 1; j < 11; j++) grid(0, j * 0.51, width, 0.051);
      } else
        for (let j = 1; j < width / 2; j++)
          grid(width * (j / Math.ceil(width / 2) - 0.5), 2.95, 0.075, 5.7);
      continue;
    }
    shadow(scene, x, z, w * 1.51, d * 1.63, 0.014);
    if (i === 4 || i === 5) {
      block(i === 4 ? pale : timber, x, h - 0.11, z, w, 0.22, d);
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          beam(
            x + sx * (w / 2 - 0.27),
            h * 0.47,
            z + sz * (d / 2 - 0.27),
            0.25,
            h * 0.94,
            0.25,
          );
      for (const s of [-1, 1])
        beam(x, h - 0.34, z + s * (d / 2 - 0.28), w - 0.4, 0.28, 0.14);
    } else {
      block(timber, x, h / 2, z, w, h, d);
      block(pale, x, h - 0.08, z, w + 0.12, 0.18, d + 0.12);
      for (let j = 0; j < 4; j++) {
        const front = i === 8;
        block(
          pale,
          x - (front ? 0 : w / 2),
          (h * (j + 0.5)) / 4,
          z - (front ? d / 2 : 0),
          front ? w - 0.1 : 0.06,
          h / 4 - 0.071,
          front ? 0.06 : d - 0.1,
        );
        beam(
          x - (front ? 0 : w / 2 + 0.09),
          (h * (j + 0.5)) / 4,
          z - (front ? d / 2 + 0.09 : 0),
          front ? 0.5 : 0.115,
          0.08,
          front ? 0.115 : 0.5,
        );
      }
    }
  }
  // Tea tray, ceramic cups and seasonal branches.
  const objects = group(scene);
  rod(objects, "#48352a", 4, 1.63, -6, 0.8, 0.091);
  for (let k = 0; k < 3; k++) {
    const x = 3.6 + k * 0.4,
      z = k === 1 ? -6.35 : -5.9;
    rod(objects, "#869b91", x, 1.83, z, 0.168, 0.35, 0.112);
    rod(objects, "#583720", x, 2.011, z, 0.128, 0.009);
  }
  for (const [x, y, z] of [
    [9.94, 4.5, -6],
    [10, 3.6, 7],
    [-0.5, 2.5, 11.24],
  ]) {
    ball(objects, "#909f8c", x, y + 0.46, z, 0.49, 0.54, 0.49);
    rod(objects, "#607865", x, y + 0.94, z, 0.244, 0.25, 0.194);
    for (let j = 0; j < 16; j++) {
      const a = j * 2.4,
        k = 0.46 + 0.38 * rand();
      const leaf = ball(
        objects,
        j % 3 ? "#587343" : "#8d9851",
        x + Math.cos(a) * k * 0.54,
        y + 1.09 + rand() * 0.615,
        z + Math.sin(a) * k * 0.54,
        0.156,
        k,
        0.067,
      );
      leaf.rotation.set(0.91 * Math.sin(a), 0, -0.91 * Math.cos(a));
    }
  }
  batch(objects);
  objects.traverse((m) => {
    if (m instanceof T.Mesh) m.castShadow = m.receiveShadow = true;
  });
  for (const [material, parts] of pieces) {
    const obj = mesh(scene, mergeGeometries(parts), material);
    obj.receiveShadow = true;
    obj.castShadow = material !== mat;
  }
  // Garden has its own depth, foreground stones and a moss verge under the glazing.
  const field = mesh(
    scene,
    new T.PlaneGeometry(55, 18),
    new T.MeshBasicMaterial({ map: garden }),
    -18,
    6,
    0,
  );
  field.rotation.y = Math.PI / 2;
  const moss = surface(512, 512, (c) => {
    for (let y = 0; y < 512; y += 32)
      for (let x = 0; x < 512; x += 128) {
        c.drawImage(
          garden.image,
          rand() * 1330,
          610 + rand() * 23,
          320,
          80,
          x,
          y,
          128,
          32,
        );
      }
  });
  const lawn = mesh(
    scene,
    new T.PlaneGeometry(9, 34),
    new T.MeshBasicMaterial({ map: moss }),
    -15,
    -0.39,
    0,
  );
  lawn.rotation.x = -Math.PI / 2;
  for (const sign of [-1, 1]) {
    const side = mesh(
      scene,
      new T.PlaneGeometry(12, 16),
      field.material,
      -14,
      5,
      12.01 * sign,
    );
    side.rotation.y = sign > 0 ? Math.PI : 0;
  }

  const gardenBed = group(scene);
  for (let j = 0; j < 16; j++) {
    const stone = ball(
      gardenBed,
      j % 2 ? "#918e83" : "#727464",
      -13 + rand(),
      -0.37,
      j * 1.8 - 13,
      0.84,
      0.192,
      0.722,
    );
    stone.rotation.y = 3 * rand();
  }
  batch(gardenBed);
  return scene;
}
