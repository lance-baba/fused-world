import { gardens, blocked } from "./habitats.ts";
import { addCloseDetail } from "animajs/detail";
import { interior, nearby, roomFree, type Door } from "./inside.ts";
import { creek } from "./valley.ts";
import {
  valley,
  outerFree,
  floorAt,
  wards,
  closest,
  distanceTo,
} from "./valley.ts";
import { keepers, dropSites } from "./keepers.ts";
import { dogs, horses } from "./pasture.ts";
import { lodge, mill } from "./grounds.ts";
import { Yard } from "./meadow.ts";
import { transitions } from "./transitions.ts";
import * as T from "three/webgpu";
import {
  type AnimalMotionOptions,
  makeAnimalGroup,
  makeAnimalMotion,
} from "animajs";
import { loadAnimalSculpt } from "animajs/loader";
import { box, mesh, group, rod, shadow, batch } from "./art.ts";
import { breeds } from "./companions.ts";
import { allocate } from "./estates.ts";

const neighbors = ["roe-fawn", "brown-hare"] as const;
const lots = allocate([
  ...breeds.map(([key]) => ({ key, family: "cats", habitat: "garden" })),
  ...dogs.map((key) => ({ key, family: "dogs", habitat: "park" })),
  ...horses.map((key) => ({ key, family: "horses", habitat: "pasture" })),
  ...neighbors.map((key, i) => ({
    key,
    family: i ? "hares" : "deer",
    habitat: "meadow",
  })),
]);
export const park = lots.find((l) => l.id === "park/dogs")!;
export const ranch = lots.find((l) => l.id === "pasture/shared")!;
export const estate = lots.find((l) => l.id === "garden/cats")!;
export const meadow = lots.find((l) => l.id === "meadow/shared")!;
export type View = "street" | "map" | "yard" | (typeof neighbors)[number];
export function village() {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.05, 180);
  scene.background = new T.Color("#ffe6bb");
  scene.fog = new T.Fog("#ffe5b4", 51, 114);
  const sun = new T.DirectionalLight("#ffebbe", 2.61);
  sun.position.set(-14, 22, 9);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -25,
    right: 25,
    bottom: -25,
    top: 25,
    far: 72,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.bias = -0.00025;
  const fill = new T.HemisphereLight("#fff9ee", "#f1c9a5", 1.63);
  scene.add(sun, fill);
  let seed = 27041;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const land = group(scene),
    fence = group(scene);
  const sphere = new T.IcosahedronGeometry(1, 1),
    bud = new T.IcosahedronGeometry(1, 0);
  function oval(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
  ) {
    const o = mesh(land, w < 0.4 ? bud : sphere, c, x, y, z);
    o.scale.set(w, h, d);
    return o;
  }
  const board = (
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => box(land, c, x, y, z, w, h, d);
  const wood = "#74472d",
    cream = "#ffedc6",
    stone = "#bc9568",
    ivy = "#476849";
  const landscape = valley(scene);
  gardens(scene, floorAt);
  const staff = keepers(scene);
  let ready = -1;
  function apple(x: number, z: number, h: number) {
    const start = land.children.length;
    board(wood, x, h * 0.3, z, 0.36, h * 0.6, 0.36);
    for (let k = 0; k < 3; k++)
      oval(
        ["#5a893d", "#78a33e", "#95b743"][k],
        x + Math.cos(k * 2.3) * h * 0.13,
        h * (0.54 + k * 0.156),
        z + Math.sin(k * 2.3) * h * 0.12,
        h * 0.29,
      );
    for (let k = 0; k < 4; k++)
      oval(
        "#e1602d",
        x + h * (k / 4 - 0.35),
        h * (0.63 + 0.09 * (k % 2)),
        z + h * 0.304,
        0.125,
      );
    for (const item of land.children.slice(start))
      item.position.y += floorAt(x, z);
  }
  for (let x = -27; x < 29; x += 3.5)
    if (Math.abs(x) > 3) apple(x, -26 - rand() * 6, 5 + rand() * 6);
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 6; i++)
      if (i !== 3 && i !== 4)
        apple(sign * (18.3 + rand() * 2), i * 4 - 7, 4 + rand() * 3);
    apple(sign * 3.5, -4, 4.3);
    // Hide foreground trees together with the fence on the yard cameras.
    const start = land.children.length;
    apple(sign * 15, 9, 4);
    for (const part of land.children.slice(start)) fence.add(part);
  }
  const sand = "#edd29c";
  lodge(group(land, -10, 0, -19), "dogs", true);
  lodge(group(land, 10, 0, -19), "ranch", true);
  const blades = mill(group(scene, 2.2, 0, -21));
  board(sand, 0, 0.012, -12.8, 21, 0.024, 1.65);
  board(sand, 0, 0.01, -2.8, 1.84, 0.02, 20);
  for (const x of [-10, 10]) {
    board(sand, x, 0.011, -15.1, 1.7, 0.022, 5);
    for (const dx of [-5, 5]) {
      box(land, wood, x + dx, 0.65, -11.6, 0.18, 1.3, 0.18);
      box(land, cream, x + dx * 0.68, 0.76, -11.6, 4.52, 0.19, 0.18);
    }
    for (let j = 0; j < 7; j++)
      oval("#739445", x - 4.5 + j * 1.5, 0.56, -9.8, 0.98, 0.76, 0.81);
  }
  board(sand, 0, 0.006, 7, 22, 0.012, 2.3);
  board(sand, 0, 0.006, 15.5, 2.6, 0.012, 17);
  rod(land, sand, 0, 0.017, 7, 3.4, 0.012);
  rod(land, stone, 0, 0.24, 7, 1.86, 0.48);
  rod(land, "#67bcbd", 0, 0.49, 7, 1.65, 0.05);
  rod(land, cream, 0, 1, 7, 0.23, 1.1);
  rod(land, cream, 0, 1.56, 7, 0.82, 0.16, 0.62);
  oval("#cf8540", 0, 1.86, 7, 0.26);
  function manor(x: number, shared: boolean) {
    const roof = shared ? "#31736a" : "#bc492b",
      light = shared ? "#6aab90" : "#ee9160";
    const z = -4.7;
    board("#c19266", x, 0.31, z, 11, 0.62, 6.6);
    board(cream, x, 2.49, z, 10.65, 4.1, 6.36);
    board(sand, x, 0.01, 2.7, 1.86, 0.02, 8.7);
    for (let i = 0; i < 11; i++)
      board(
        "#f9e3b7",
        x + rand() * 0.22 - 0.11,
        0.03,
        -1 + i * 0.75,
        1.36,
        0.036,
        0.57,
      ).rotation.y = rand() * 0.12 - 0.06;
    for (const sign of [-1, 1]) {
      board(roof, x, 5.67, z + sign * 1.92, 11.85, 0.36, 4.82).rotation.x =
        sign * 0.635;
      for (let i = 0; i < 6; i++)
        board(
          i % 2 ? roof : light,
          x,
          7.208 - i * 0.46,
          z + sign * (0.14 + 0.619 * i),
          11.91,
          0.12,
          0.18,
        ).rotation.x = sign * 0.635;
      for (const dx of [1.21, 5.26])
        board(wood, x + sign * dx, 2.4, z + 3.21, 0.21, 4.18, 0.29);
      const wx = x + sign * 3.22;
      board(wood, wx, 2.5, z + 3.21, 2.25, 2.18, 0.24);
      board("#4d8687", wx, 2.5, z + 3.36, 1.94, 1.94, 0.12);
      board(cream, wx, 2.5, z + 3.445, 0.08, 2, 0.08);
      board(cream, wx, 2.5, z + 3.445, 2, 0.09, 0.08);
      board(roof, wx, 1.35, z + 3.5, 2.55, 0.45, 0.52);
      for (let k = 0; k < 8; k++)
        oval(
          k % 2 ? ivy : k % 4 ? "#fcb24e" : "#e97879",
          wx - 1 + k * 0.3,
          1.58 + rand() * 0.2,
          z + 3.58,
          0.244,
        );

      board(
        roof,
        x + sign * 0.962,
        5.78,
        z + 3.09,
        2.94,
        0.28,
        2.74,
      ).rotation.z = -sign * 0.72;
    }
    board(wood, x, 4.29, z + 3.26, 10.81, 0.24, 0.3);
    board(cream, x, 4.96, z + 3.27, 2.65, 1.42, 0.36);
    board(cream, x, 5.78, z + 3.27, 1.55, 1.55, 0.37).rotation.z = Math.PI / 4;
    rod(land, wood, x, 5.27, z + 3.51, 0.53, 0.16).rotation.x = Math.PI / 2;
    rod(land, "#ffd777", x, 5.27, z + 3.61, 0.39, 0.09).rotation.x =
      Math.PI / 2;
    board(wood, x, 1.92, z + 3.31, 2.15, 3.27, 0.27);
    board(roof, x, 1.83, z + 3.48, 1.84, 3.13, 0.16);
    oval("#ffd073", x + 0.55, 1.76, z + 3.61, 0.115);
    board(stone, x, 0.21, z + 3.57, 2.56, 0.42, 1);
    board(cream, x - 3.6, 6.7, z, 1, 2.7, 1);
    board(roof, x - 3.6, 8, z, 1.25, 0.31, 1.25);
    for (let i = 0; i < 17; i++) {
      const dx = i - 8;
      if (Math.abs(dx) < 2 || Math.abs(x + dx) < 3) continue;
      box(fence, cream, x + dx, 0.49, 5.58, 0.17, 0.96, 0.18);
      box(fence, cream, x + dx, 0.55, 5.58, 1, 0.13, 0.12);
    }
  }
  manor(-10, estate.shared);
  manor(10, meadow.shared);
  for (const sign of [-1, 1]) {
    for (const i of [0, 1, 2, 3, 4]) {
      const x = sign * (3 + i * 1.18);
      oval("#548348", x, 0.4, -0.1, 0.77, 0.65, 0.74);
      for (let j = 0; j < 6; j++)
        oval(
          j % 2 ? "#fff6cb" : "#ffab65",
          x + rand() - 0.5,
          0.84 + rand() * 0.22,
          0.18 + rand() * 0.24,
          0.122,
        );
    }
    for (const x of [sign * 12.8, sign * 16.3, sign * 2.61]) {
      box(fence, wood, x, 1.17, 6.6, 0.12, 2.34, 0.12);
      box(fence, cream, x, 2.37, 6.6, 0.38, 0.62, 0.38);
      box(fence, wood, x, 2.72, 6.6, 0.54, 0.13, 0.54);
      box(fence, wood, x, 2.04, 6.6, 0.48, 0.12, 0.48);
    }
    for (let j = 0; j < 8; j++)
      oval("#68954a", sign * 16.8, 0.47, -2 + j, 0.64, 0.7, 0.67);
  }
  for (let k = 0; k < 55; k++) {
    const x = 4.25 + rand() * 4.23,
      z = 0.66 + rand() * 4.35;
    for (let i = 0; i < 3; i++)
      board(
        i === 0 ? "#698c39" : "#819e4a",
        x + 0.043 * i,
        0.06,
        z,
        0.032,
        0.12 + rand() * 0.11,
        0.016,
      ).rotation.z = (1 - i) * 0.58;
    if (k % 3 === 0) oval("#fff2b5", x, 0.191, z, 0.056);
  }
  for (let i = 0; i < 195; i++) {
    const x = rand() * 36 - 18,
      z = rand() * 17 - 3;
    if (
      Math.abs(Math.abs(x) - 10) < 1.35 ||
      Math.abs(z - 7) < 1.52 ||
      Math.abs(x) < 3 ||
      (z < 5 && Math.abs(x) > 4 && Math.abs(x) < 15)
    )
      continue;
    oval(ivy, x, 0.085, z, 0.18, 0.13, 0.14);
    oval(["#ffcd43", "#fff5d6", "#f08677"][i % 3], x, 0.23, z, 0.09);
  }
  batch(land, true);
  batch(fence);
  land.traverse((m) => {
    if (m instanceof T.Mesh) m.receiveShadow = m.castShadow = true;
  });
  const active = new Map<string, Promise<void>>();
  // A small animated fountain at the fork, batched separately from the houses.
  const water = new T.InstancedMesh(
    bud,
    new T.MeshBasicMaterial({ color: "#c1efef" }),
    48,
  );
  water.frustumCulled = false;
  scene.add(water);
  const drop = new T.Matrix4();
  function fountain(t: number) {
    for (let j = 0; j < 48; j++) {
      const a = ((j % 8) * Math.PI) / 4,
        f = (t * 1.17 + Math.floor(j / 8) / 6) % 1;
      const r = 0.65 + f * 0.76;
      drop
        .makeScale(0.045, 0.084, 0.045)
        .setPosition(
          Math.cos(a) * r,
          1.61 + 0.37 * f - 1.48 * f * f,
          7 + Math.sin(a) * r,
        );
      water.setMatrixAt(j, drop);
    }
    water.instanceMatrix.needsUpdate = true;
  }
  // Instanced lanterns share a single warm unlit material. Their cords
  // are suspended above the walking camera.
  const lanterns = group(scene);
  const paper = new T.MeshBasicMaterial({ color: "#ffba44" });
  const lamps = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), paper, 40);
  lanterns.add(lamps);
  const m = new T.Matrix4();
  for (let k = 0; k < 40; k++) {
    const x = (k % 20) - 9.5,
      z = k < 20 ? 5.61 : -11.9;
    const y = 4.1 + 0.9 * (x / 10) ** 2;
    lamps.setMatrixAt(k, m.makeScale(0.24, 0.35, 0.24).setPosition(x, y, z));
    box(lanterns, "#7c4838", x, y + 0.35, z, 1.05, 0.041, 0.04).rotation.z =
      0.018 * x;
  }
  batch(lanterns);
  const windowGlow = new T.InstancedMesh(
    new T.BoxGeometry(1, 1, 1),
    new T.MeshBasicMaterial({ color: "#ffd686" }),
    8,
  );
  lanterns.add(windowGlow);
  for (let i = 0; i < 8; i++) {
    const back = i >= 4,
      x = (i % 4 < 2 ? -10 : 10) + (i % 2 ? -3.22 : 3.22);
    windowGlow.setMatrixAt(
      i,
      m
        .makeScale(1.71, 1.51, 0.018)
        .setPosition(x, 2.45, back ? -16.16 : -1.21),
    );
  }
  lanterns.visible = false;
  function evening(on: boolean) {
    lanterns.visible = on;
    sun.intensity = on ? 0.72 : 2.61;
    sun.color.set(on ? "#faac91" : "#ffebbe");
    fill.intensity = on ? 0.94 : 1.63;
    fill.color.set(on ? "#959fff" : "#fff9ee");
    (scene.background as T.Color).set(on ? "#332e63" : "#ffe6bb");
    (scene.fog as T.Fog).color.set(on ? "#514570" : "#ffe5b4");
  }
  const herdYard = new Yard();
  const actors = new Map<string, (t: number) => void>();
  async function arrive(key: (typeof neighbors)[number]) {
    if (actors.has(key)) return;
    const lib = await loadAnimalSculpt("./sculpts", key);
    const model = addCloseDetail(lib.get(key)!, { density: 1.05 });
    const parent = group(scene);
    const herd = makeAnimalGroup(parent, model, 1);
    const deer = key === "roe-fawn";
    const animal = deer ? herdYard.deer : herdYard.hare;
    const scale = animal.scale;
    const shade = shadow(
      parent,
      animal.x,
      animal.z,
      deer ? 1.44 : 1.02,
      deer ? 2.55 : 1.78,
    );
    const blend = transitions(model.parts[0].geo);
    const pose = makeAnimalMotion({
      model,
      path: animal.path,
    } as AnimalMotionOptions<typeof key>);
    actors.set(key, (t) => {
      const { x, z, gait } = animal;
      const state = pose(animal.frame())!;
      shade.position.set(x, 0.058, z);
      shade.rotation.z = Math.PI / 2 - animal.heading;
      state.scale = scale;
      state.position.set(
        x,
        blend(
          model,
          gait,
          t,
          animal.speed > 0.12 ? 0.14 : 0.38,
          state.skin!,
          state.position.y * scale,
        ) + 0.04,
        z,
      );
      herd.reset();
      herd.place(state);
      herd.finish();
    });
  }
  const walker = new T.Vector3(5.85, 1.86, 10.8);
  const keys = new Set<string>();
  let stick = { x: 0, z: 0 };
  function reset() {
    keys.clear();
    stick = { x: 0, z: 0 };
  }
  const rooms = new Map<Door, ReturnType<typeof interior>>();
  let inside: Door | undefined,
    following = -1,
    bearing = 0,
    freshFrame = true;
  const outside = new T.Vector3();
  let outsidePan = 0;
  function doorway(door?: Door) {
    reset();
    if (door) {
      if (!rooms.has(door)) rooms.set(door, interior(door));
      outside.copy(walker);
      outsidePan = pan;
      walker.set(0, 1.65, 2.94);
      pan = 0;
      vertical = 0.05;
    } else if (inside) {
      walker.copy(outside);
      pan = outsidePan;
      vertical = 0;
    }
    inside = door;
  }
  function canWalk(x: number, z: number) {
    if (inside) {
      const a = staff.workers[inside.resident];
      return (
        roomFree(x, z) &&
        (!a ||
          a.action !== "居家休息" ||
          Math.hypot(x, z - 0.52) > (a.id === 1 ? 1.84 : 1))
      );
    }
    return (
      passable(x, z, herdYard) &&
      !staff.workers.some(
        (a) => Math.hypot(x - a.x, z - a.z) < (a.id === 1 ? 1.94 : 1.08),
      )
    );
  }
  // Find the nearest open shoulder without moving the worker off its lane.
  function shoulder(x: number, z: number, heading: number) {
    for (let r = 0.28; r <= 6; r += 0.29)
      for (let j = 0; j < 16; j++) {
        const a = heading + Math.PI / 2 + j * 2.4,
          u = x + r * Math.cos(a),
          v = z + r * Math.sin(a);
        if (canWalk(u, v)) {
          walker.set(u, floorAt(u, v) + 1.86, v);
          return;
        }
      }
  }
  function follow(i: number) {
    if (inside) doorway();
    reset();
    if (i < 0 && following >= 0) {
      const a = staff.workers[following];
      shoulder(a.x, a.z, a.heading);
      pan = Math.atan2(walker.x - a.x, walker.z - a.z);
      vertical = 0.38;
    } else {
      vertical = 0.09;
      pan = 0;
    }
    following = i;
    freshFrame = true;
  }
  const aim = new T.Vector3(),
    candidate = new T.Vector3();
  let portrait = 0;
  function chase(dt: number, aspect: number) {
    const a = staff.workers[following];
    const size = [1, 1.52, 0.84, 0.82, 0.7][a.id];
    const h = floorAt(a.x, a.z);
    walker.set(a.x, h + 1.86, a.z);
    const diff = a.heading - bearing;
    bearing = freshFrame
      ? a.heading
      : bearing +
        Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-dt * 4.6));
    const face = a.care
      ? 1
      : !a.event && a.speed < 0.08 && a.pivot < 0.08
        ? 0.78
        : 0;
    portrait = freshFrame
      ? face
      : portrait + (face - portrait) * (1 - Math.exp(-dt * 1.68));
    freshFrame = false;
    aim.set(a.x, h + size * 0.57, a.z);
    const dir = bearing + (a.event ? 2.09 : 1.84) - portrait * 1.16 - pan;
    const reach =
      size *
      (aspect < 1 ? 4.35 : 3.92) *
      (a.event ? 1 : 0.92 - portrait * (aspect < 1 ? 0.17 : 0.26));
    const pitch = T.MathUtils.clamp(
      0.26 + vertical - portrait * 0.115,
      0.14,
      1.19,
    );
    // Raise the boom above terrain, pull it in at a facade and look down.
    let r = reach;
    for (let q = 0.35; q < reach; q += 0.16) {
      const x = a.x + Math.cos(dir) * q,
        z = a.z + Math.sin(dir) * q;
      if (
        (!outerFree(x, z) || blocked(x, z)) &&
        Math.abs(z - creek(x)) > 7.3 &&
        q > 1.3
      ) {
        r = Math.max(0.42, q - 0.18);
        break;
      }
    }
    const x = a.x + Math.cos(dir) * r,
      z = a.z + Math.sin(dir) * r;
    const y = Math.max(
      h + size * 0.56 + reach * Math.sin(pitch) + (reach - r) * 0.64,
      floorAt(x, z) + 0.94,
    );
    candidate.set(x, y, z);
    camera.position.copy(candidate);
    camera.lookAt(aim);
  }
  function walk(dt: number) {
    if (!inside && !canWalk(walker.x, walker.z)) {
      const a = staff.workers.find((a) => distanceTo(walker, a) < 2);
      if (a) shoulder(walker.x, walker.z, a.heading);
    }
    const dx = stick.x + Number(keys.has("KeyD")) - Number(keys.has("KeyA")),
      dz = stick.z + Number(keys.has("KeyW")) - Number(keys.has("KeyS"));
    const d = (dt * 4.4) / Math.max(1, Math.hypot(dx, dz));
    const steps = 1 + Math.floor(d / 0.1);
    for (let i = 0; i < steps; i++) {
      const x =
        walker.x + ((dx * Math.cos(pan) - dz * Math.sin(pan)) * d) / steps;
      const z =
        walker.z - ((dz * Math.cos(pan) + dx * Math.sin(pan)) * d) / steps;
      if (canWalk(x, walker.z)) walker.x = x;
      if (canWalk(walker.x, z)) walker.z = z;
    }
    walker.y = inside ? 1.65 : floorAt(walker.x, walker.z) + 1.86;
    camera.position.copy(walker);
    camera.rotation.set(-vertical, pan, 0, "YXZ");
  }
  let time = 0,
    vertical = 0,
    pan = 0,
    view: View = "map";
  function draw(
    dt: number,
    aspect: number,
    work: number[] = [],
    now = time + dt,
    seed = 0,
    bonds: number[] = [],
  ) {
    if (following < 0) landscape(time, work);
    const near = closest(walker);
    const job =
      view === "street" && near >= 0 && distanceTo(walker, wards[near]) < 32
        ? near
        : -1;
    ready = job;
    staff.update(
      now,
      following >= 0 ? staff.workers[following] : walker,
      view === "street" && !inside,
      inside?.resident,
      inside ? rooms.get(inside)!.scene : undefined,
      seed,
      bonds,
      view === "street" && !inside && following < 0 ? walker : undefined,
    );
    if (inside) {
      const room = rooms.get(inside)!;
      if (!canWalk(walker.x, walker.z)) walker.set(0, 1.65, 2.94);
      room.gift.visible = staff.workers[inside.delivery]?.delivered ?? false;
      camera.fov = aspect < 1 ? 81 : 68;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      walk(dt);
      return;
    }
    const centreX = view === "street" ? walker.x : 0,
      centreZ = view === "street" ? walker.z : 0;
    const groundY = floorAt(centreX, centreZ);
    sun.position.set(centreX - 14, groundY + 22, centreZ + 9);
    sun.target.position.set(centreX, groundY, centreZ);
    sun.target.updateMatrixWorld();

    time += dt;
    herdYard.step(dt, view === "street" ? walker : undefined);
    fountain(time);
    blades.rotation.z = time * 0.41;
    for (const pose of actors.values()) pose(time);
    fence.visible = view === "map" || view === "street";
    camera.aspect = aspect;
    if (view === "street") {
      const fog = scene.fog as T.Fog;
      fog.near = 52;
      fog.far = 128;
      camera.far = 160;
      camera.fov = aspect < 1 ? 76 : 62;
      camera.updateProjectionMatrix();
      if (following >= 0 && (stick.x || stick.z || keys.size)) follow(-1);
      if (following >= 0) {
        chase(dt, aspect);
        landscape(time, work, walker, camera.position);
      } else walk(dt);
      return;
    }
    const far = view === "map",
      yard = view === "yard",
      deer = view === "roe-fawn";
    const animal = deer ? herdYard.deer : herdYard.hare;
    const centre = (herdYard.deer.x + herdYard.hare.x) / 2;
    const width = Math.abs(herdYard.deer.x - herdYard.hare.x) + 3.7;
    const target = new T.Vector3(
      far ? 0 : yard ? centre : animal.x,
      far ? 1 : yard ? 0.9 : deer ? 0.87 : 0.45,
      far ? 12 : yard ? 2.8 : animal.z,
    );
    const radius = far
      ? Math.max(201, 195 / aspect)
      : yard
        ? Math.max(9, (width * 1.27 + 1) / aspect)
        : deer
          ? Math.max(4.7, 3.65 / aspect)
          : Math.max(3.4, 2.85 / aspect);
    const fog = scene.fog as T.Fog;
    fog.near = far ? radius + 34 : 45;
    fog.far = fog.near + 59;
    camera.far = Math.max(180, radius + 210);
    const pitch = (far ? 1.06 : yard ? 0.27 : 0.156) + vertical;
    camera.aspect = aspect;
    camera.fov = far ? 50 : yard && aspect < 1 ? 61 : 46;
    camera.updateProjectionMatrix();
    camera.position
      .setFromSphericalCoords(
        radius,
        Math.PI / 2 - pitch,
        pan + (far ? -0.046 : deer ? 0.05 : view === "brown-hare" ? -0.07 : 0),
      )
      .add(target);
    camera.lookAt(target);
  }
  return {
    scene,
    staff,
    follow,
    doorway,
    walker,
    get currentScene() {
      return inside ? rooms.get(inside)!.scene : scene;
    },
    get inside() {
      return inside;
    },
    get door() {
      return nearby(walker);
    },
    get following() {
      return following;
    },
    get ready() {
      return ready;
    },
    jump(i: number) {
      const w = wards[i];
      walker.set(w.x, 1.86, w.z + 9);
      pan = 0;
      vertical = -0.075;
    },
    evening,
    herdYard,
    camera,
    draw,
    keys,
    reset,
    stick: (p: typeof stick) => (stick = p),
    load: () =>
      Promise.all(
        neighbors.map((key) => {
          if (!active.has(key))
            active.set(
              key,
              arrive(key).catch((e) => {
                active.delete(key);
                throw e;
              }),
            );
          return active.get(key)!;
        }),
      ),
    see(v: View) {
      inside = undefined;
      following = -1;
      view = v;
      reset();
      pan = vertical = 0;
      if (v === "street") {
        walker.set(5.85, 1.86, 10.8);
        pan = -0.25;
      }
    },
    call() {
      herdYard.call();
    },
    turn(dx: number, dy: number) {
      pan =
        view === "street" ? pan - dx : T.MathUtils.clamp(pan - dx, -0.66, 0.66);
      vertical = T.MathUtils.clamp(
        vertical + dy,
        view === "street" ? -0.88 : -0.08,
        view === "street" ? 1.15 : 0.39,
      );
    },
  };
}

export function address(p: { x: number; z: number }) {
  return p.z < -8 ? (p.x < 0 ? "dogs" : "ranch") : p.x < 0 ? "home" : "yard";
}
export function passable(x: number, z: number, yard?: Yard) {
  if (!outerFree(x, z) || blocked(x, z)) return false;
  if (
    dropSites.some(
      (d) => Math.abs(x - d.x) < d.halfWidth && Math.abs(z - d.z) < d.halfDepth,
    )
  )
    return false;
  if (Math.abs(Math.abs(x) - 9) < 0.28 && Math.abs(Math.abs(z - 7) - 3) < 0.28)
    return false;
  if (z > 14.2 || z < -34 || Math.abs(x) > 21) return true;
  if (z <= -16.1)
    return (
      z < -24 || (Math.abs(x) < 0.86 && Math.hypot(x - 2.2, z + 21) > 2.02)
    );
  if (Math.abs(x) > 15.9) return z >= 7.05 && z <= 8.3;
  if (z < 0.91) {
    if (z > -12) return Math.abs(x) < 1.58;
    return true;
  }
  if (Math.hypot(x, z - 7) < 2.2) return false;
  if (
    Math.abs(z - 5.58) < 0.36 &&
    Math.abs(x) > 2.25 &&
    Math.abs(Math.abs(x) - 10) > 1.17
  )
    return false;
  if (
    yard &&
    [yard.deer, yard.hare].some((a) => Math.hypot(x - a.x, z - a.z) < a.radius)
  )
    return false;
  if (Math.hypot(Math.abs(x) - 15, z - 9) < 0.54) return false;
  return ![12.8, 16.3, 2.61].some(
    (l) => Math.hypot(Math.abs(x) - l, z - 6.6) < 0.35,
  );
}
