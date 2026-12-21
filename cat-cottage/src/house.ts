import * as T from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { nest } from "./household.ts";
import { surface, mesh, box, rod, ball, group, shadow, batch } from "./art.ts";
import { solids, furniture, stops } from "./roam.ts";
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
  const sun = new T.DirectionalLight("#fff0ce", 3.17);
  sun.position.set(-40, 22, -12);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -28,
    right: 28,
    top: 28,
    bottom: -28,
    near: 0.1,
    far: 88,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.00024;
  sun.shadow.normalBias = 0.016;
  sun.shadow.radius = 2.25;
  const fill = new T.DirectionalLight("#ffebe0", 0.64);
  fill.position.set(4, 7, 3);
  fill.name = "portraitFill";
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
  const timber = new T.MeshLambertMaterial({ map: oak, color: "#986744" });
  const pale = new T.MeshLambertMaterial({ map: oak, color: "#ffe4c6" });
  const lime = new T.MeshLambertMaterial({ map: plaster });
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
  // Continuous room. The west and north glazing share the same oak mullions.
  for (let k = 0; k < 10; k++) block(pale, 0, -0.118, -18 + 4 * k, 46, 0.21, 4);
  block(lime, 0, 8, 20.15, 46, 16, 0.3);
  block(lime, 23.15, 8, 0, 0.3, 16, 40);
  block(lime, 0, 16.16, 0, 46, 0.3, 40);
  for (const sign of [-1, 1]) {
    for (const y of [0.23, 12.6, 15.7]) {
      beam(0, y, 19.88 * sign, 46, 0.46, 0.26);
      beam(22.87 * sign, y, 0, 0.26, 0.46, 40);
    }
    for (let i = -20; i <= 20; i += 5) beam(sign * 22.87, 8, i, 0.28, 16, 0.24);
    for (let i = -23; i <= 23; i += 5.75)
      beam(i, 8, 19.86 * sign, 0.24, 16, 0.28);
  }
  for (const y of [1.35, 9.6]) {
    beam(-22.84, y, 0, 0.22, 0.135, 40);
    beam(0, y, -19.84, 46, 0.135, 0.22);
  }
  for (let j = -15; j <= 15; j += 5) beam(0, 15.38, j, 46, 0.85, 0.48);
  const back = new T.MeshBasicMaterial({ map: garden, color: "#fff6db" });
  mesh(scene, new T.PlaneGeometry(83, 32), back, 0, 10, -29);
  mesh(scene, new T.PlaneGeometry(79, 32), back, -31, 10, 0).rotation.y =
    Math.PI / 2;
  block(
    new T.MeshLambertMaterial({ color: "#94a574" }),
    -4,
    -0.48,
    -4,
    59,
    0.36,
    55,
  );
  const objects = group(scene);
  for (const o of solids)
    shadow(scene, o.x, o.z, o.w * 1.53, o.d * 1.64, 0.011);
  const walnut = "#77513a",
    ivory = "#f7e4c5";
  const pad = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    r = 0.18,
  ) => box(objects, color, x, y, z, w, h, d, r, 1);
  // A crocheted oval rug, with concentric borders and small woven motifs.
  const rug = surface(1024, 768, (c) => {
    c.fillStyle = "#c17c54";
    c.fillRect(0, 0, 1024, 768);
    for (const [radius, col, width] of [
      [495, "#824734", 18],
      [460, "#f4cf9c", 26],
      [408, "#914333", 8],
      [256, "#eab889", 4],
      [180, "#f0c095", 20],
      [91, "#8c4430", 6],
    ] as const) {
      c.strokeStyle = col;
      c.lineWidth = width;
      c.beginPath();
      c.ellipse(512, 384, radius, radius * 0.75, 0, 0, Math.PI * 2);
      c.stroke();
    }
    for (let j = 0; j < 28; j++) {
      const a = (j * Math.PI) / 14;
      c.save();
      c.translate(512 + 330 * Math.sin(a), 384 + 247 * Math.cos(a));
      c.rotate(Math.PI / 4 - a);
      c.fillStyle = j % 2 ? "#f5d299" : "#93432f";
      c.fillRect(-23, -23, 46, 46);
      c.fillStyle = "#c17c54";
      c.fillRect(-9, -9, 18, 18);
      c.restore();
    }
    c.fillStyle = "#fad79f45";
    for (let i = 0; i < 35000; i++)
      c.fillRect(rand() * 1024, rand() * 768, 1, 3);
  });
  const carpet = mesh(
    scene,
    new T.CircleGeometry(1, 96),
    new T.MeshLambertMaterial({ map: rug }),
    2,
    0.002,
    -6,
  );
  carpet.scale.set(10.4, 7.4, 1);
  carpet.rotation.x = -Math.PI / 2;
  carpet.receiveShadow = true;
  // Quilted cotton mat. Stay below the foot plane and contact shadows.
  const quilt = surface(768, 512, (c) => {
    c.translate(384, 256);
    c.scale(1, 2 / 3);
    c.fillStyle = "#b55840";
    c.fillRect(-384, -384, 768, 768);
    function disc(r: number, col: string) {
      c.fillStyle = col;
      c.beginPath();
      c.arc(0, 0, r, 0, 2 * Math.PI);
      c.fill();
    }
    disc(373, "#fcd486");
    disc(354, "#bc5942");
    disc(343, "#f9c887");
    disc(288, "#cf7552");
    disc(281, "#f3a476");
    c.lineWidth = 2;
    c.strokeStyle = "#b86c5559";
    c.setLineDash([5, 3]);
    c.save();
    c.beginPath();
    c.arc(0, 0, 275, 0, 2 * Math.PI);
    c.clip();
    for (const a of [1, -1])
      for (let i = -10; i <= 10; i++) {
        c.beginPath();
        c.moveTo(-310, i * 76 - a * 310);
        c.lineTo(310, i * 76 + a * 310);
        c.stroke();
      }
    c.restore();
    for (let i = 0; i < 32; i++) {
      c.rotate(Math.PI / 16);
      c.save();
      c.translate(315, 0);
      for (let k = 0; k < 5; k++) {
        c.rotate(Math.PI * 0.4);
        c.save();
        c.translate(12, 0);
        disc(8, i % 2 ? "#fff2d3" : "#cd6549");
        c.restore();
      }
      disc(6, "#aa4f34");
      c.restore();
    }
  });
  const mat = mesh(
    scene,
    carpet.geometry,
    new T.MeshLambertMaterial({ map: quilt }),
    nest.x,
    0.004,
    nest.z,
  );
  mat.name = "quilt";
  mat.scale.set(4.8, 3.4, 1);
  mat.rotation.x = -Math.PI / 2;
  mat.receiveShadow = true;
  const { sofa, tree, books, chest, basket } = furniture;
  const sx = sofa.x,
    sz = sofa.z;
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      rod(objects, walnut, sx + 7 * a, 0.5, sz + 2.5 * b, 0.24, 1);
  pad(sx, 1.15, sz, 16, 1.15, 6.5, "#49645e", 0.46);
  pad(sx, 3.28, sz - 2.48, 15.9, 4.36, 1.43, "#63847b", 0.57);
  for (const side of [-1, 1]) {
    pad(sx + 7.26 * side, 2.5, sz, 1.45, 3.45, 6.48, "#63847b", 0.57);
    pad(sx + 3.25 * side, 2.06, sz + 0.62, 6.43, 1.16, 4.96, "#91a99a", 0.42);
    pad(
      sx + 3.25 * side,
      4,
      sz - 1.67,
      6.42,
      3.18,
      1.44,
      "#84a292",
      0.54,
    ).rotation.x = -0.14;
    const cushion = pad(
      sx + 5.27 * side,
      3.93,
      sz + 0.07,
      2.23,
      2.65,
      1.25,
      side > 0 ? "#d79455" : ivory,
      0.61,
    );
    cushion.rotation.set(-0.25, 0.25 * side, 0.2 * side);
    ball(
      objects,
      side > 0 ? "#b66e38" : "#dfb67f",
      sx + 5.27 * side,
      3.95,
      sz + 0.68,
      0.126,
      0.126,
      0.07,
    );
  }
  for (const o of [furniture.bench, furniture.table]) {
    block(o.h < 2 ? pale : timber, o.x, o.h - 0.16, o.z, o.w, 0.32, o.d);
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        beam(
          o.x + a * (o.w / 2 - 0.36),
          o.h * 0.46,
          o.z + b * (o.d / 2 - 0.36),
          0.32,
          o.h * 0.92,
          0.32,
        );
    for (const a of [-1, 1])
      beam(o.x, o.h - 0.45, o.z + a * (o.d / 2 - 0.35), o.w - 0.45, 0.34, 0.22);
  }
  for (let i = 0; i < 3; i++)
    pad(
      5.8,
      furniture.table.h + 0.11 + i * 0.22,
      -6,
      1.77,
      0.21,
      1.27,
      ["#a14d32", ivory, "#44615b"][i],
      0.04,
    ).rotation.y = 0.12 * i;
  rod(objects, ivory, 3.3, furniture.table.h + 0.36, -6, 0.412, 0.72, 0.36);
  rod(objects, "#553125", 3.3, furniture.table.h + 0.73, -6, 0.35, 0.01);
  const colors = ["#b15f3f", "#77948a", "#bd934a", "#ece2c4", "#4c5963"].map(
    (color) => new T.MeshLambertMaterial({ color }),
  );
  block(timber, 22.32, 5, books.z, 0.22, 10, 16);
  for (let j = 0; j < 5; j++) {
    block(pale, books.x, 0.18 + j * 2.41, books.z, 3, 0.34, 16);
    if (j === 4) break;
    for (let k = 0; k < 24; k++) {
      const h = 1.12 + 0.88 * rand();
      if (k % 8 < 6)
        block(
          colors[(k + j) % 5],
          20.7,
          0.36 + j * 2.41 + h / 2,
          -12.36 + k * 0.626,
          1.53,
          h,
          0.55,
        );
      else if (k % 8 === 6)
        ball(
          objects,
          ivory,
          20.7,
          1.04 + j * 2.41,
          -12 + k * 0.626,
          0.58,
          0.7,
          0.58,
        );
    }
  }
  for (let z = -13; z <= 3; z += 8) beam(21, 5, z, 3, 10, 0.25);
  beam(chest.x, 2.2, chest.z, chest.w, 4.4, 3.5);
  for (let j = 0; j < 4; j++)
    for (let k = 0; k < 3; k++) {
      block(pale, 7.55 + j * 2.97, 0.81 + k * 1.38, 16, 2.85, 1.27, 0.16);
      ball(
        objects,
        "#936436",
        7.55 + j * 2.97,
        1 + k * 1.38,
        15.91,
        0.12,
        0.12,
        0.12,
      );
    }
  // Platforms share their top faces and centres with the jump planner.
  for (const { x, y, z } of stops.tree.slice(1)) {
    pad(x, 0.14, z, 3.8, 0.28, 3.8, "#b88c63");
    rod(objects, "#b68957", x, y / 2, z, 0.62, y - 0.32);
    for (let j = 0.34; j < y - 0.5; j += 0.32)
      rod(objects, "#e4c693", x, j, z, 0.64, 0.105);
    rod(objects, walnut, x, y - 0.39, z, 2.12, 0.25);
    rod(objects, ivory, x, y - 0.14, z, 2.14, 0.28);
  }
  rod(objects, walnut, -20.86, 6.1, -10, 0.038, 2.32);
  ball(objects, "#c96146", -20.86, 4.91, -10, 0.34);
  const sunbed = stops.sun[0];
  for (const [width, col, dy] of [
    [1, "#bc6741", 0.004],
    [0.94, ivory, 0.006],
    [0.88, "#e9ad62", 0.008],
  ] as const) {
    const mat = mesh(
      scene,
      new T.CircleGeometry(1, 48),
      col,
      sunbed.x,
      dy,
      sunbed.z,
    );
    mat.scale.set(2.7 * width, 3.6 * width, 1);
    mat.rotation.x = -Math.PI / 2;
    mat.receiveShadow = true;
  }
  for (let j = 0; j < 7; j++) {
    const r = rod(
      objects,
      j % 2 ? "#b57b4e" : "#d1a672",
      basket.x,
      0.14 + 0.21 * j,
      basket.z,
      2.29 + j * 0.056,
      0.237,
    );
    r.scale.z = 0.77;
  }
  ball(objects, ivory, basket.x, 1.3, basket.z, 2.41, 0.58, 1.91);
  for (const { x, z, h } of [
    furniture.plant,
    furniture.planter,
    { x: 15.5, z: 17.8, h: 9.4 },
  ]) {
    const y = x > 0 ? 4.41 : 0,
      k = x > 0 ? 0.56 : 1;
    rod(
      objects,
      x > 0 ? "#efe1c1" : "#b06c47",
      x,
      y + k * 1.19,
      z,
      1.32 * k,
      k * 2.38,
      0.95 * k,
    );
    rod(objects, "#704731", x, y + 2.39 * k, z, 1.18 * k, 0.04);
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4,
        r = k * (0.63 + rand() * 0.6),
        top = y + 2 * k + (h - y - 3 * k) * rand();
      rod(objects, "#527247", x, y + (top - y) / 2, z, 0.048, top - y);
      const leaf = ball(
        objects,
        ["#4c754f", "#809b60", "#3e6646"][i % 3],
        x + Math.sin(a) * r,
        top,
        z + Math.cos(a) * r,
        0.55 * k,
        1.52 * k,
        0.18 * k,
      );
      leaf.rotation.set(0.94, a, 0, "YXZ");
    }
  }
  // Framed prints on the wall opposite the garden.
  for (const [j, x] of [-11.5, -5.75, 0].entries()) {
    const px = x + 2.86;
    beam(px, 7.8, 19.62, 4.8, 6.4, 0.23);
    pad(px, 7.8, 19.48, 4.42, 6, 0.1, ivory, 0);
    ball(
      objects,
      ["#c16d44", "#c99b51", "#647f76"][j],
      px,
      8.65,
      19.35,
      1.4,
      1.4,
      0.05,
    );
    for (let i = 0; i < 3; i++)
      pad(
        px,
        6.2 + i * 0.44,
        19.3,
        3.5 - i * 0.41,
        0.26,
        0.08,
        "#64786a",
        0.038,
      );
  }
  for (const x of [-10, 5, 15]) {
    rod(objects, walnut, x, 13.55, -6, 0.048, 4.9);
    ball(objects, "#f7d69e", x, 11, -6, 1.65, 1.05, 1.65);
    for (let i = 0; i < 7; i++)
      rod(
        objects,
        "#b67f45",
        x,
        10.22 + i * 0.26,
        -6,
        1.68 * Math.sqrt(1 - ((i - 3) * 0.24) ** 2),
        0.042,
      );
  }
  // Distant leaves, ceramic ornaments and stems share simple silhouettes.
  const compact = new T.SphereGeometry(1, 10, 6),
    round = new T.SphereGeometry(1, 16, 10);
  const stick = new T.CylinderGeometry(1, 1, 1, 10);
  for (const part of objects.children) {
    if (!(part instanceof T.Mesh)) continue;
    if (part.geometry.type === "SphereGeometry")
      part.geometry = part.scale.x < 1 ? compact : round;
    if (
      part.geometry.type === "CylinderGeometry" &&
      part.geometry.parameters.radiusTop ===
        part.geometry.parameters.radiusBottom &&
      part.geometry.parameters.radiusTop < 0.7
    ) {
      const { radiusTop, height } = part.geometry.parameters;
      part.geometry.dispose();
      part.geometry = stick;
      part.scale.set(radiusTop, height, radiusTop);
    }
  }
  batch(objects);
  objects.traverse((o) => {
    if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true;
  });
  for (const [material, parts] of pieces) {
    const m = mesh(scene, mergeGeometries(parts), material);
    m.receiveShadow = true;
    m.castShadow = material !== lime;
  }
  return scene;
}
