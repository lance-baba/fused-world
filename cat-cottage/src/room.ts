import { ease } from "./acting.ts";
import { cat } from "./kitten.ts";
import * as T from "three/webgpu";

import {
  group,
  batch,
  box,
  ball,
  line,
  rod,
  mesh,
  shadow,
  surface,
  type Parent,
} from "./art.ts";
import type { State } from "./game.ts";

const tau = 2 * Math.PI;
let seed = 84;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function plane(
  p: Parent,
  texture: T.Texture,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  flat = false,
) {
  const m = mesh(
    p,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: texture, alphaTest: 0.4 }),
    x,
    y,
    z,
  );
  if (flat) m.rotation.x = -Math.PI / 2;
  return m;
}
function floor() {
  return surface(2048, 1536, (c) => {
    c.fillStyle = "#b56e40";
    c.fillRect(0, 0, 2048, 1536);
    for (let r = 0; r < 19; r++)
      for (let j = -1; j < 4; j++) {
        const x = j * 615 + ((r * 229) % 615),
          y = r * 84;
        c.fillStyle = ["#e7ad77", "#e9b47e", "#e3a36c", "#efb782", "#edb17a"][
          Math.floor(rand() * 5)
        ];
        c.fillRect(x, y, 613, 82);
        c.fillStyle = "#fff4cd80";
        c.fillRect(x, y, 613, 3);
        for (let k = 0; k < 32; k++) {
          c.beginPath();
          let a = x + rand() * 500,
            b = y + rand() * 82;
          c.moveTo(a, b);
          c.bezierCurveTo(a + 29, b + 7, a + 74, b - 6, a + 110, b);
          c.strokeStyle = rand() < 0.65 ? "#a763362b" : "#fff8d649";
          c.lineWidth = 1 + rand() * 1.6;
          c.stroke();
        }
      }
    c.save();
    c.transform(1, 0, -0.65, 1, 210, 0);
    c.filter = "blur(13px)";
    c.fillStyle = "#fff7c957";
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++)
        c.fillRect(737 + 205 * i, 198 + j * 260, 189, 242);
    c.restore();
    const grad = c.createLinearGradient(0, 0, 0, 460);
    grad.addColorStop(0, "#54220098");
    grad.addColorStop(1, "#73260800");
    c.fillStyle = grad;
    c.fillRect(0, 0, 2048, 500);
  });
}
function weave(col: string) {
  return surface(1024, 1024, (c) => {
    c.translate(512, 512);
    c.beginPath();
    c.arc(0, 0, 510, 0, tau);
    c.fillStyle = col;
    c.fill();
    for (let i = 1; i < 510; i += 3) {
      c.beginPath();
      c.arc(0, 0, i, 0, tau);
      c.strokeStyle = "#764b3320";
      c.lineWidth = 1.4;
      c.stroke();
    }
    for (const r of [422, 464, 490]) {
      c.beginPath();
      c.arc(0, 0, r, 0, tau);
      c.lineWidth = r === 464 ? 12 : 5;
      c.strokeStyle = "#fff3caaa";
      c.setLineDash(r === 464 ? [21, 10] : []);
      c.stroke();
    }
    for (let i = 0; i < 13; i++) {
      c.rotate(tau / 13);
      c.save();
      c.translate(0, 371);
      for (let j = 0; j < 6; j++) {
        c.rotate(tau / 6);
        c.fillStyle = "#fff4d8";
        c.beginPath();
        c.ellipse(0, 15, 7, 13, 0, 0, tau);
        c.fill();
      }
      c.fillStyle = "#edb152";
      c.beginPath();
      c.arc(0, 0, 9, 0, tau);
      c.fill();
      c.restore();
    }
  });
}
function outdoors() {
  return surface(1200, 600, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 600);
    g.addColorStop(0, "#83d6ed");
    g.addColorStop(0.69, "#fff9d4");
    g.addColorStop(1, "#ffdb9a");
    c.fillStyle = g;
    c.fillRect(0, 0, 1200, 600);
    for (let i = 0; i < 10; i++) {
      const x = i * 142,
        y = 425 + rand() * 80;
      c.fillStyle = "#ffe4bc";
      c.fillRect(x - 62, y, 125, 170);
      c.fillStyle = i % 2 ? "#e99e79" : "#94bbc1";
      c.beginPath();
      c.moveTo(x - 82, y);
      c.lineTo(x, y - 76);
      c.lineTo(x + 82, y);
      c.fill();
      c.fillStyle = "#ba937a";
      c.fillRect(x - 13, y + 14, 27, 47);
    }
    for (let k = 0; k < 25; k++) {
      const x = rand() * 1200,
        y = 540 + rand() * 80 - Math.pow(Math.abs(x - 600) / 605, 3) * 360;
      for (let j = 0; j < 45; j++) {
        c.fillStyle = ["#c4db82", "#93c68c", "#b0d886", "#e0ee9c"][j % 4];
        c.beginPath();
        c.arc(
          x + rand() * 240 - 120,
          y - rand() * 105,
          rand() * 48 + 8,
          0,
          tau,
        );
        c.fill();
      }
    }
  });
}
function pot(p: Parent, x: number, y: number, z: number, size: number) {
  const g = group(p, x, y, z);
  g.scale.setScalar(size);
  rod(g, "#e78d58", 0, 0.34, 0, 0.395, 0.64, 0.28);
  rod(g, "#ffcb85", 0, 0.625, 0, 0.427, 0.16);
  rod(g, "#744329", 0, 0.712, 0, 0.364, 0.02);
  for (let j = 0; j < 12; j++) {
    const stem = group(g, 0, 0.68, 0);
    stem.rotation.y = j * 2.4;
    const leaf = ball(
      stem,
      ["#569a69", "#85ac50", "#90be5b", "#578460"][j % 4],
      0.32,
      rand() * 0.47 + 0.27,
      0,
      0.223,
      0.57,
      0.107,
    );
    leaf.rotation.z = -0.47 - rand() * 0.9;
  }
}
function room(scene: T.Scene) {
  const g = group(scene),
    wood = "#b4693c",
    light = "#edab67",
    trim = "#ffe3a5";
  plane(g, floor(), 22, 16, 0, 0, 3.5, true);
  box(g, "#ffdfad", 0, 3, -4.7, 24, 9, 0.3);
  for (let i = -12; i < 12; i++)
    box(g, "#e9995a", i + 0.5, 0.52, -4.48, 0.98, 1, 0.09, 0.025);
  box(g, wood, 0, 0.066, -4.35, 24, 0.13, 0.23);
  plane(g, outdoors(), 7.6, 3.8, -0.82, 3.07, -4.49);
  for (const x of [-4.66, -2.76, -0.82, 1.12, 3.02]) {
    box(g, trim, x, 3, -4.34, 0.13, 4, 0.23, 0.03);
  }
  for (const y of [1.19, 3.24, 4.98])
    box(g, trim, -0.82, y, -4.32, 7.77, 0.125, 0.22, 0.025);
  box(g, wood, -0.82, 1.09, -4.17, 8.31, 0.27, 0.76, 0.07);
  box(g, light, -0.82, 1.2, -4.16, 8.46, 0.145, 0.82, 0.07);
  box(g, wood, -0.82, 5.25, -3.89, 9.4, 0.14, 0.16, 0.05);
  line(
    g,
    wood,
    0.018,
    [-4.5, 5.12, -3.91],
    [-2, 4.48, -3.91],
    [0, 4.28, -3.91],
    [2, 4.52, -3.91],
    [3.2, 5.1, -3.91],
  );
  for (let j = -5; j <= 5; j++) {
    const x = j * 0.56,
      y = 4.26 + 0.061 * x * x;
    const ornament = group(g, x, y, -3.91);
    rod(
      ornament,
      ["#eb975f", "#ffdc80", "#8fba98"][Math.abs(j) % 3],
      0,
      -0.206,
      0,
      0.206,
      0.392,
      0.004,
    ).rotation.y = 0.2;
  }
  for (const s of [-1, 1]) {
    const x = s * 3.79 - 0.82;
    for (let j = 0; j < 8; j++) {
      const a = x - s * j * 0.115;
      line(
        g,
        j % 2 ? "#ffebc5" : "#fff8dc",
        0.23,
        [a, 0.9 + rand() * 0.12, -3.89],
        [x + 0.18 * s - j * 0.05 * s, 2.06, -3.91],
        [a - j * 0.07 * s, 3.7, -3.88],
        [a - j * 0.088 * s, 5.56, -3.89],
      );
    }
    box(g, "#f79361", x, 2.07, -3.88, 0.882, 0.223, 0.59, 0.106);
  }
  pot(g, -3.1, 1.28, -3.91, 0.74);
  pot(g, 2.01, 1.28, -3.91, 0.65);
  pot(g, -4.67, 0, -2.21, 1.6);
  shadow(g, -4.67, -2.21, 2.55, 1.45);
  // Shelf with books, photo frame and a potted plant.
  box(g, wood, 4.61, 1.13, -3.39, 2.88, 2.24, 1.19, 0.08);
  for (const y of [0.23, 1.23]) {
    box(g, "#87452c", 4.61, y + 0.432, -2.787, 2.54, 0.89, 0.056);
    let x = 3.49;
    for (let j = 0; j < 9; j++) {
      const h = 0.45 + 0.37 * rand(),
        b = 0.13 + rand() * 0.128;
      box(
        g,
        ["#76988a", "#ebbe78", "#e88061", "#bdd1ac", "#ffedca"][j % 5],
        x,
        y + h / 2,
        -2.67,
        b,
        h,
        0.42,
        0.02,
      );
      box(g, trim, x, y + h * 0.68, -2.452, b, 0.035, 0.012);
      x += b + 0.062;
    }
  }
  box(g, light, 4.61, 2.25, -3.4, 3.1, 0.18, 1.55, 0.056);
  pot(g, 4.99, 2.36, -3.2, 0.92);
  box(g, wood, 3.84, 2.763, -3.21, 0.82, 0.89, 0.14, 0.06);
  box(g, trim, 3.84, 2.763, -3.12, 0.68, 0.75, 0.04);
  ball(g, "#f69545", 3.84, 2.78, -3.09, 0.162, 0.162, 0.04);
  for (let j = 0; j < 7; j++)
    ball(
      g,
      "#fffdf3",
      3.84 + 0.17 * Math.sin((j * tau) / 7),
      2.78 + 0.17 * Math.cos((j * tau) / 7),
      -3.1,
      0.076,
      0.076,
      0.03,
    );
  // Knitted toy and striped scratching post.
  for (const [x, z, k] of [
    [-3.16, 1.1, 0.43],
    [3.54, 0.81, 0.32],
  ]) {
    shadow(g, x, z, 1.46, 0.91);
    const color = x < 0 ? "#ed7364" : "#f0ae50";
    ball(g, color, x, k, z, k);
    for (let j = 0; j < 17; j++) {
      const ring = mesh(
        g,
        new T.TorusGeometry(k, 0.012, 4, 32),
        "#ffcb98",
        x,
        k,
        z,
      );
      ring.rotation.set(0.22 * j, 0.29 * j, 0.36);
    }
    line(
      g,
      color,
      0.026,
      [x, 0.06, z],
      [x - 0.45, 0.06, z + 0.27],
      [x - 0.63, 0.06, z + 0.8],
      [x - 0.17, 0.06, z + 1],
      [x - 0.07, 0.06, z + 0.86],
    );
  }
  rod(g, "#bb774a", -3.45, 0.1, -2.78, 0.78, 0.19);
  rod(g, trim, -3.45, 0.78, -2.78, 0.28, 1.46);
  for (let j = 0; j < 12; j++)
    rod(g, "#db9d59", -3.45, 0.25 + j * 0.115, -2.78, 0.287, 0.04);
  rod(g, "#e88d53", -3.45, 1.61, -2.78, 0.85, 0.26);
  ball(g, "#ffc873", -3.45, 1.74, -2.78, 0.816, 0.14, 0.816);
  batch(g, true);
}
function carton(p: Parent) {
  const g = group(p);
  for (const s of [-1, 1]) {
    box(g, "#c27b41", s * 0.96, 0.46, 0, 0.07, 0.92, 1.58, 0.022);
    box(g, "#e9a562", s * 1.18, 0.877, 0, 0.49, 0.052, 1.58, 0.022).rotation.z =
      -s * 0.25;
  }
  box(g, "#b97747", 0, 0.46, -0.76, 1.9, 0.92, 0.061);
  box(g, "#e4a35a", 0, 0.46, 0.76, 1.94, 0.92, 0.061, 0.02);
  box(g, "#ffcf88", 0, 0.81, 0.802, 0.36, 0.221, 0.019);
  ball(g, "#98512e", 0, 0.34, 0.814, 0.157, 0.122, 0.022);
  for (let k = 0; k < 4; k++)
    ball(
      g,
      "#98512e",
      -0.185 + k * 0.123,
      0.505 + (k === 0 || k === 3 ? 0 : 0.083),
      0.814,
      0.049,
      0.066,
      0.02,
    );
  shadow(g, 0, 0, 3, 2.8);
  batch(g, true);
  return g;
}
function feather(p: Parent) {
  const g = group(p);
  for (const s of [-1, 0, 1]) {
    const part = group(g);
    part.rotation.z = s * 0.4;
    const color = ["#48b6aa", "#ff7b68", "#ffc444"][s + 1];
    ball(part, color, 0, 0.37, 0, 0.133, 0.405, 0.074);
    line(
      part,
      "#ffedd3",
      0.014,
      [0, -0.07, 0.017],
      [0, 0.3, 0.078],
      [0, 0.695, 0.035],
    );
  }
  ball(g, "#e38b37", 0, -0.068, 0, 0.121);
  ball(g, "#ffe77b", 0, -0.112, 0.016, 0.096);
  batch(g, true);
  return g;
}
export function stage(s: State, canvas: HTMLCanvasElement) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.1, 60);
  scene.background = new T.Color("#ffe5ae");
  scene.add(new T.HemisphereLight("#e7efff", "#bc9b83", 1.36));
  atSun(-4, 7, 4, 1.52, "#fffaf3");
  atSun(2, 4, -6, 2.47, "#ffe7bf");
  function atSun(x: number, y: number, z: number, k: number, color: string) {
    const l = new T.DirectionalLight(color, k);
    l.position.set(x, y, z);
    scene.add(l);
  }
  room(scene);
  const mat = plane(scene, weave("#91b6a0"), 6.15, 5.5, 0, 0.018, 0.03, true);
  const colors = ["#91b6a0", "#edaaa0", "#92bbda", "#edc469", "#bba7ce"];
  let fabric = 0;
  shadow(scene, 0, 0.04, 6.98, 6.26, 0.009);
  const cats = [0, 1, 2].map((i) => cat(scene, i));
  const toy = feather(scene);
  const snack = group(scene);
  const biscuit = group(snack);
  ball(biscuit, "#e38739", 0, 0, 0, 0.2, 0.133, 0.063);
  for (const x of [-1, 1])
    ball(
      biscuit,
      "#f4ab4e",
      -0.175,
      0.055 * x,
      0,
      0.06,
      0.102,
      0.053,
    ).rotation.z = x * 0.73;
  ball(biscuit, "#713c22", 0.106, 0.014, 0.054, 0.026);
  for (const x of [-1, 0, 1])
    ball(biscuit, "#ffdd89", x * 0.047 - 0.05, 0, 0.062, 0.009, 0.06, 0.009);
  batch(biscuit);
  const shape = new T.Shape();
  shape.moveTo(0, -0.8);
  shape.bezierCurveTo(-1.85, 0.58, -0.54, 1.25, 0, 0.47);
  shape.bezierCurveTo(0.54, 1.25, 1.85, 0.58, 0, -0.8);
  const heartShape = new T.ShapeGeometry(shape);
  const hearts = [0, 1, 2].map(() =>
    mesh(
      scene,
      heartShape,
      new T.MeshBasicMaterial({ color: "#ff7772", side: T.DoubleSide }),
    ),
  );

  toy.userData.toy = true;
  const guestBox = carton(scene);
  const bed = group(scene);
  ball(bed, "#d47958", 0, 0.135, 0, 1.23, 0.225, 0.976);
  ball(bed, "#ffbb7f", 0, 0.255, 0, 1.19, 0.19, 0.95);
  shadow(bed, 0, 0, 3.76, 3.31, 0.023);
  shadow(bed, 0, 0.08, 1.83, 1.24, 0.46);
  batch(bed);
  const props: Record<string, T.Group> = {};
  for (const k of ["mirror", "water", "box", "tunnel", "sleep", "pair"])
    props[k] = group(scene);
  const holder = carton(props.box);
  const cup = props.water;
  rod(cup, "#598b93", 0, 0.155, 0, 0.44, 0.27, 0.56);
  rod(cup, "#bef8ff", 0, 0.294, 0, 0.38, 0.012);
  mesh(
    cup,
    new T.TorusGeometry(0.428, 0.05, 8, 32),
    "#ffeecc",
    0,
    0.289,
    0,
  ).rotation.x = Math.PI / 2;
  const mirror = props.mirror;
  ball(mirror, "#d08339", 0, 0.94, 0, 0.762, 0.93, 0.125);
  ball(mirror, "#b1e1eb", 0, 0.94, 0.062, 0.68, 0.845, 0.118);
  const reflection = group(mirror, 0, 0.99, 0.204);
  const faces = cats.map((c) => {
    const face = c.head.clone();
    face.scale.setScalar(0.469);
    reflection.add(face);
    return face;
  });
  rod(mirror, "#cc8041", 0, 0.07, 0, 0.48, 0.14);
  for (const a of [-1, 1]) {
    box(props.tunnel, "#db7853", a * 1.15, 0.91, 0, 0.138, 1.84, 1.69, 0.06);
    box(props.tunnel, "#ffa25c", a * 1.15, 0.16, 0, 0.166, 0.145, 1.72, 0.045);
    ball(props.pair, "#f6ad65", a * 0.9, 0.086, 0, 1, 0.174, 0.867);
  }
  box(props.tunnel, "#f8a45e", 0, 1.93, 0, 2.56, 0.213, 1.74, 0.064);
  for (let i = -3; i <= 3; i++)
    box(props.tunnel, "#ffdc9e", i * 0.34, 2.04, 0, 0.115, 0.022, 1.73);
  box(props.sleep, "#ed9f76", 0, 0.078, 0, 3.57, 0.14, 1.98, 0.065);
  for (let j = -6; j <= 6; j++)
    box(props.sleep, "#ffdda3", j * 0.249, 0.151, 0, 0.06, 0.009, 1.93);
  for (const p of Object.values(props)) batch(p);
  const motes = group(scene);
  const fleck = new T.MeshBasicMaterial({ color: 0xfff7bb });
  for (let i = 0; i < 17; i++)
    ball(
      motes,
      fleck,
      rand() * 10 - 5,
      rand() * 5,
      rand() * 4 - 3,
      0.009 + rand() * 0.016,
    );
  batch(motes);
  let mobile = false,
    span = 2.48;
  const home = new T.Vector3();
  const near = new T.Vector3();
  const focalPoint = new T.Vector3();
  function resize() {
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    mobile = camera.aspect < 1.05;
    const dist = Math.max(10.76, 10.6 / camera.aspect);
    camera.position.set(
      0,
      1 + dist * (mobile ? 0.49 : 0.36),
      dist * (mobile ? 0.872 : 0.933),
    );
    home.copy(camera.position);
    const nearDistance = Math.max(4.86, 4.83 / camera.aspect);
    near.set(0, 2.21 + nearDistance * 0.22, nearDistance * 0.976);
    camera.lookAt(0, mobile ? 1.17 : 1, 0);
    camera.updateProjectionMatrix();
    span = mobile ? 1.88 : 2.56;
  }
  resize();
  const toyPlane = new T.Plane(new T.Vector3(0, 0, 1), -1.51);
  function toyAt(x: number, y: number) {
    ray.setFromCamera(
      new T.Vector2(
        (x / canvas.clientWidth) * 2 - 1,
        1 - (y / canvas.clientHeight) * 2,
      ),
      camera,
    );
    const point = ray.ray.intersectPlane(toyPlane, new T.Vector3())!;
    return {
      x: T.MathUtils.clamp(point.x, -2.18, 2.18),
      y: T.MathUtils.clamp(point.y - 0.28, 0.2, 2.98),
    };
  }
  type Input = {
    close: number;
    x: number;
    y: number;
    toy?: { x: number; y: number };
  };
  function draw(
    t: number,
    move: string,
    f: number,
    input: Input = { close: 0, x: 0, y: 0 },
  ) {
    const zoom = input.close;
    camera.position.lerpVectors(home, near, zoom);
    camera.lookAt(0, (mobile ? 1.17 : 1) * (1 - zoom) + 2.21 * zoom, 0);
    camera.updateMatrixWorld();
    const love = [
      "scratch",
      "nose",
      "cheek",
      "pet",
      "chin",
      "snack",
      "knead",
    ].includes(move);
    hearts.forEach((heart, j) => {
      const pct = (f - 0.22 - j * 0.108) * 2.22;
      heart.visible = love && !s.calm && pct > 0 && pct < 1;
      if (!heart.visible) return;
      heart.position.set(
        (j === 1 ? -1 : 1) * (0.954 + 0.268 * pct),
        2.27 + pct * 1.02,
        0.99,
      );
      heart.rotation.z = (j === 1 ? 0.23 : -0.27) + Math.sin(pct * 7) * 0.15;
      heart.scale.setScalar(
        (0.174 - 0.012 * j) * Math.sin(pct * Math.PI) ** 0.6,
      );
    });
    snack.visible = move === "snack" && f < 0.78;
    if (snack.visible) {
      const approach = ease(0, 0.36, f);
      const chew = ease(0.37, 0.765, f);
      snack.position.set(
        1.12 * (1 - approach),
        0.28 + approach * 1.39 - 0.043 * Math.sin(f * 62),
        1.39 - 0.245 * approach,
      );
      snack.rotation.z = 0.4 * Math.cos(f * 11);
      snack.scale.setScalar(1.12 * (1 - chew));
    }

    if (fabric !== s.fabric) {
      fabric = s.fabric;
      const m = mat.material as T.MeshBasicMaterial;
      m.map?.dispose();
      m.map = weave(colors[fabric]);
    }
    const duo = ["mail", "pair", "sun"].includes(move),
      a = s.selected;
    const partner = move === "sun" ? 2 : 1;
    const q = Math.sin(f * Math.PI),
      w = Math.min(1, q * 1.7);
    const decor = [
      "water",
      "mirror",
      "box",
      "hide",
      "tunnel",
      "sleep",
      "sun",
      "pair",
      "mail",
    ].includes(move)
      ? move
      : move
        ? ""
        : s.decor;
    const prop =
      (
        { hide: "box", mail: "box", lid: "box", sun: "sleep" } as Record<
          string,
          string
        >
      )[decor] || decor;
    for (const name in props) props[name].visible = name === prop;
    const resting = !move;
    if (zoom > 0.08)
      for (const item of Object.values(props)) item.visible = false;
    const side = resting ? 1.68 : 0;
    props.box.position.set(
      resting ? side : move === "mail" ? 1.084 : 0,
      0.04,
      resting ? 1.44 : 0.32,
    );
    props.box.scale.setScalar(resting ? 0.55 : 1);
    holder.scale.y =
      decor === "lid" || (move === "box" && s.decor === "box") ? 0.22 : 1;
    props.sleep.position.set(0, 0.029, 0);
    props.pair.position.set(0, 0.03, 0);
    faces.forEach((obj, i) => {
      obj.visible = i === a;
    });
    mirror.position.set(-1.62, 0.038, 0.73);
    mirror.rotation.y = 0.37;
    reflection.rotation.z = -Math.sin(f * 14) * 0.39;
    cup.position.set(0.73, 0.05, 1.06);
    props.tunnel.position.set(0, 0.042, resting ? -2.58 : -1.91);
    const z = mobile ? -2.89 : -1.65;
    guestBox.position.set(span, 0.03, z);
    bed.position.set(-span, 0.03, z);
    guestBox.scale.setScalar(mobile ? 0.77 : 0.96);
    bed.scale.setScalar(mobile ? 0.76 : 0.98);
    guestBox.visible = !duo;
    bed.visible = !duo;
    const rest = [0, 1, 2].filter((i) => i !== a);
    cats.forEach((c, i) => {
      const active = i === a,
        other = duo && i === partner;
      const x = rest.indexOf(i) === 0 ? -1 : 1;
      c.tail.visible =
        active || other ? !["box", "mail"].includes(prop) : false;
      c.root.visible = active || other || !duo;
      const lead = active || other;
      const scale = duo ? 0.79 : mobile ? 0.99 : 1.018;
      c.root.scale.setScalar(
        lead
          ? scale * (move === "tunnel" ? 0.78 + 0.22 * f : 1)
          : mobile
            ? 0.64
            : 0.76,
      );
      const pairX = (active ? 1 : -1) * (move === "sun" ? 0.644 : 1.084);
      const step = move === "welcome" ? (i === 1 ? -1 : 1) * (1 - f) * 1.88 : 0;
      c.root.position.set(
        lead ? (duo ? pairX : step) : x * span,
        lead
          ? 0.05 +
              (prop === "sleep" ? 0.15 : prop === "pair" ? 0.19 : 0) +
              (move === "hide" ? 0.17 * q : 0)
          : x === 1
            ? -0.194
            : 0.39,
        lead
          ? move === "tunnel"
            ? f * 3.4 - 2.17
            : move === "call" && s.likes[i].length > 1
              ? w * 0.36
              : move === "welcome"
                ? (f - 1) * 1.2
                : 0
          : z - (x === 1 ? 0.24 : 0),
      );
      c.root.rotation.y = lead
        ? duo
          ? active
            ? -0.34
            : 0.34
          : move === "mirror"
            ? -0.58 * w
            : 0
        : -x * 0.34;
      let anim = active ? move : "";
      if (duo)
        anim =
          move === "pair"
            ? active
              ? "lick"
              : "return"
            : move === "sun"
              ? "sun"
              : "mail";
      if (!lead && x < 0 && !s.calm && t % 17 < 4.9) anim = "sleep";
      if (!lead && x === 1 && !s.calm)
        c.root.position.y += 0.075 * Math.sin(t * 1.8);
      if (lead && move === "mail" && active) c.root.position.y += 0.16 * w;
      const interest = lead
        ? input.x
        : -x * (0.47 + 0.27 * Math.sin(t * 1.2 + i));
      c.pose(
        t,
        anim,
        lead ? f : anim === "sleep" ? (t % 17) / 4.9 : 0,
        s.calm,
        interest,
        lead ? input.y : 0.02,
      );
      if (prop === "mirror" && active) {
        const copy = faces[i];
        copy.rotation.copy(c.head.rotation);
        copy.rotation.y *= -1;
        copy.scale.set(0.423, 0.422, 0.425);
        function sync(source: T.Object3D, target: T.Object3D) {
          source.children.forEach((bone, j) => {
            const mirror = target.children[j];
            mirror.visible = bone.visible;
            mirror.position.copy(bone.position);
            mirror.scale.copy(bone.scale);
            mirror.rotation.copy(bone.rotation);
            sync(bone, mirror);
          });
        }
        sync(c.head, copy);
      }
    });
    // Keep the chin inside square photos as the cat settles into a crouch.
    // Translate without pitching the lens, ignoring small breathing motion.
    if (zoom && move) {
      cats[a].head.getWorldPosition(focalPoint);
      camera.position.y -= zoom * Math.max(0, 2.16 - focalPoint.y);
      camera.updateMatrixWorld();
    }
    if (move === "sun") {
      cats[0].tail.rotation.y = -0.82;
      cats[2].tail.rotation.y = 0.15;
    }
    const high = ["hug", "lick", "hide", "return"].includes(move);
    toy.visible =
      (!move || high || ["pair", "mail", "pin", "welcome"].includes(move)) &&
      zoom < 0.4;
    toy.position.set(0.94, 0.25, 1.51);
    toy.rotation.set(-0.16, 0.18, -1.15);
    if (high) {
      const flight = ease(0, 0.32, f);
      const fall = ease(0.31, 0.68, f);
      const leave = ease(0.7, 1, f);
      const passed = move === "lick";
      const hold = move === "return" ? ease(0.44, 0.82, f) : leave;
      toy.position.set(
        0.94 - 0.91 * flight + (passed ? -1.04 * fall : hold * 0.91),
        0.25 +
          Math.sin(flight * Math.PI) * (passed ? 2.16 : 1.75) +
          flight * 1.05 * (1 - (passed ? fall : hold)),
        1.51 - 0.22 * flight + (move === "return" ? hold * 0.68 : 0),
      );
      if (passed) {
        toy.position.x += 2.02 * leave;
        toy.position.z += 0.25 * Math.sin(f * Math.PI);
      }
      if (move === "hide") toy.position.y -= fall * 0.99;
      toy.rotation.z = -1.15 + flight * 1.06 + (passed ? -1.11 * fall : 0);
    } else if (move === "pin") toy.position.x = 1.7 - 1.44 * w;
    else if (duo)
      toy.position.set(
        move === "pair" ? -0.75 + 1.47 * f : -0.66 + 1.49 * q,
        0.83 + 0.25 * q,
        1,
      );
    else if (!move && !s.calm) toy.rotation.z += Math.sin(t * 2) * 0.13;
    if (input.toy) {
      const follow = move ? 1 - ease(0, 0.26, f) : 1;
      toy.position.x += (input.toy.x - toy.position.x) * follow;
      toy.position.y += (input.toy.y - toy.position.y) * follow;
      toy.rotation.z += (-0.21 * input.toy.x - toy.rotation.z) * follow;
    }
    motes.position.y = s.calm ? 0 : 0.24 * Math.sin(t * 0.61);
  }
  const ray = new T.Raycaster();
  function touchAt(x: number, y: number) {
    const head = cats[s.selected].head;
    ray.setFromCamera(
      new T.Vector2(
        (x / canvas.clientWidth) * 2 - 1,
        1 - (y / canvas.clientHeight) * 2,
      ),
      camera,
    );
    const result = ray
      .intersectObject(head, true)
      .find((h) => h.object.visible);
    if (!result) return undefined;
    const local = head.worldToLocal(result.point);
    if (local.y > 0.08) return "pet";
    if (Math.abs(local.x) < 0.276 && local.y > -0.46) return "nose";
    if (local.y < -0.51 && Math.abs(local.x) < 0.43) return "scratch";
    return "cheek";
  }
  function hit(x: number, y: number) {
    ray.setFromCamera(
      new T.Vector2(
        (x / canvas.clientWidth) * 2 - 1,
        1 - (y / canvas.clientHeight) * 2,
      ),
      camera,
    );
    const object = ray
      .intersectObjects(
        [toy, ...cats.map((c) => c.root), guestBox, bed].filter(
          (o) => o.visible,
        ),
        true,
      )
      .find(
        (r) =>
          r.object.visible &&
          !(r.object instanceof T.Mesh && r.object.material.transparent),
      )?.object;
    if (!object) return;
    let o: Parent = object;
    while (o.parent && o.parent !== scene) o = o.parent;
    return o === toy
      ? "toy"
      : o === guestBox
        ? cats.find((c) => c.root.position.x === span)?.root.userData.cat
        : o === bed
          ? cats.find((c) => c.root.position.x === -span)?.root.userData.cat
          : o.userData.cat;
  }
  return { scene, camera, hit, toyAt, touchAt, resize, draw };
}
