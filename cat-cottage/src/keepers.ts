import * as T from "three/webgpu";
import { loadAnimalPack, loadAnimalSculpt } from "animajs/loader";
import {
  makeAnimalGroup,
  makeAnimalMotion,
  makeSurface,
  type AnimalModel,
  type AnimalMotionOptions,
} from "animajs";
import { group, box, mesh, batch, shadow } from "./art.ts";
import { floorAt, distanceTo, type Loc } from "./valley.ts";
import { shifts } from "./shifts.ts";
import { Resident } from "./instinct.ts";
import { addCloseDetail } from "animajs/detail";
import { makeAnimalView } from "animajs";
import { transitions } from "./transitions.ts";
import { clamp } from "./roam.ts";

type Key = Resident["spec"]["key"];
const gem = new T.IcosahedronGeometry(1, 1);
function bud(
  p: T.Group,
  c: string,
  x: number,
  y: number,
  z: number,
  r: number,
  h = r,
  d = r,
) {
  mesh(p, gem, c, x, y, z).scale.set(r, h, d);
}
export function parcel(p: T.Group, i: number) {
  if (i === 0) {
    box(p, "#fff2c9", 0, 0, 0, 0.056, 0.29, 0.47);
    for (const sign of [-1, 1])
      box(
        p,
        "#b86948",
        0.031,
        0.064,
        sign * 0.112,
        0.019,
        0.02,
        0.26,
      ).rotation.x = -sign * 0.53;
    bud(p, "#af3127", 0.047, 0.017, 0, 0.045);
  } else if (i === 1) {
    box(p, "#8b4831", 0, 0.18, 0, 0.76, 0.12, 0.81);
    for (const sign of [-1, 1]) {
      bud(p, "#edb45a", 0, 0.01, sign * 0.45, 0.44, 0.37, 0.24);
      box(p, "#794128", 0, 0.06, sign * 0.45, 0.09, 0.62, 0.48);
      box(p, "#ffe0a3", 0, 0.01, sign * 0.698, 0.14, 0.13, 0.025);
    }
  } else if (i === 2) {
    for (let k = -1; k <= 1; k++) {
      box(p, "#5c863b", 0.025 * k, 0.01, k * 0.08, 0.03, 0.03, 0.51);
      bud(
        p,
        k === 0 ? "#ffce52" : "#ec6266",
        0.068 * k,
        0.02 + k * 0.068,
        0.26 + 0.05 * k,
        0.109,
      );
    }
    box(p, "#ffc957", 0, 0, 0, 0.08, 0.075, 0.087);
  } else {
    box(p, "#b57332", 0, 0, 0, 0.37, 0.18, 0.34);
    for (const sign of [-1, 1]) {
      box(p, "#ffe0a3", 0, 0.052, sign * 0.17, 0.38, 0.043, 0.03);
      if (i === 3) bud(p, "#509846", sign * 0.08, 0.18, 0, 0.077, 0.134);
      else bud(p, "#ffce71", sign * 0.064, 0.09, 0, 0.072);
    }
  }
  batch(p);
}
// One location for the mesh, cargo transfer and the player's collision box.
export const dropSites = shifts.map((spec, i) => {
  const [x, z] = spec.run.at(-1)!;
  const bed = i >= 3;
  return {
    x: x + (i === 0 || i === 2 ? 1.24 : 0),
    z: z - (i === 1 ? 2.32 : bed ? 1.35 : 0),
    halfWidth: bed ? 2.4 : 0.87,
    halfDepth: bed ? 1.15 : 0.71,
  };
});
function reception(scene: T.Scene, a: Resident) {
  const i = a.id,
    { x: tx, z: tz } = dropSites[a.id];
  const p = group(scene, tx, floorAt(tx, tz), tz);
  if (i < 3) {
    box(p, "#985734", 0, 0.28, 0, 1.14, 0.55, 0.9);
    box(p, "#f9ce86", 0, 0.58, 0, 1.29, 0.1, 1);
  } else {
    box(p, "#9b6647", 0, 0.124, 0, 4, 0.24, 1.65);
    box(p, "#603923", 0, 0.241, 0, 3.83, 0.055, 1.49);
    for (const sign of [-1, 1])
      box(p, "#cd9160", 0, 0.24, sign * 0.81, 4, 0.145, 0.085);
  }
  batch(p);
  const result = group(p);
  if (i < 3) {
    parcel(result, i);
    result.position.y = i === 1 ? 1 : 0.82;
    result.rotation.y = -Math.PI / 2;
    result.scale.setScalar(i === 1 ? 1 : 1.37);
  } else {
    result.position.y = 0.27;
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.69;
      bud(result, "#77a939", x, 0.38, 0, 0.09, 0.4);
      for (const s of [-1, 1])
        bud(result, "#82b841", x + s * 0.12, 0.43, 0, 0.17, 0.1);
      bud(result, i === 3 ? "#ed7540" : "#ffce4f", x, 0.79, 0, 0.16);
    }
    batch(result);
  }
  return (time: number) => {
    const elapsed = a.cargoTime - a.outing.reach - 2.6;
    result.visible = elapsed >= 0;
    if (i >= 3) result.scale.y = clamp(0.08 + elapsed / 8, 0.08, 1);
  };
}
async function keeper(
  scene: T.Scene,
  a: Resident,
  rigs: Map<number, T.Object3D>,
) {
  const { key, scale } = a.spec;
  const lib =
    key === "border-collie"
      ? await loadAnimalPack("./sculpts", "companions")
      : await loadAnimalSculpt("./sculpts", key);
  const model = addCloseDetail(lib.get(key)! as AnimalModel<Key>, {
    density: [1.24, 0.65, 1.55, 0.94, 1.25][a.id],
    normalStrength: 0.73,
  });
  const view = makeAnimalView({ maxDistance: 90 });
  // The village already culls residents by distance. Use the view only for LOD.
  view.visible = () => true;
  view.closeSpans = 0;
  view.nearSpans = 1000;
  view.eye.set(0, 50, 0);
  const host = group(scene);
  const rig = makeAnimalGroup(host, model, 1);
  rigs.set(a.id, rig.root);
  const ground = makeSurface({
    height: (x, z) => floorAt(x * scale, z * scale) / scale,
    epsilon: 0.025,
  });
  const motion = makeAnimalMotion({
    model,
    path: a.path,
    ground,
  } as AnimalMotionOptions<Key>);
  const blend = transitions(model.parts[0].geo);
  const span = model.span * scale,
    shade = shadow(host, 0, 0, span * 0.5, span * 0.91);
  const butterfly = group(host);
  const wings =
    a.id === 2
      ? [-1, 1].map((d) => {
          const wing = group(butterfly);
          bud(wing, "#9a4522", 0, 0, d * 0.085, 0.115, 0.013, 0.11);
          bud(wing, "#ffbf35", 0, 0.012, d * 0.085, 0.091, 0.01, 0.084);
          bud(wing, "#fff4b8", 0.042, 0.021, d * 0.112, 0.032, 0.008, 0.021);
          batch(wing);
          return wing;
        })
      : [];
  const treat = group(host);
  bud(
    treat,
    ["#b06938", "#ce5434", "#ef9b78", "#659739", "#8bbd58"][a.id],
    0,
    0.075,
    0,
    0.135,
    0.08,
    0.085,
  );
  for (const d of [-1, 1])
    bud(
      treat,
      a.id > 2 ? "#77b546" : "#ebc989",
      0.07,
      0.09,
      0.065 * d,
      0.067,
      0.036,
      0.04,
    );
  batch(treat);
  const cargo = group(host);
  parcel(cargo, a.id);
  const socket = new T.Vector3(),
    nose = new T.Vector3().fromArray(model.anchors!.nose as number[]);
  const basis = new T.Matrix4();
  const end = dropSites[a.id];
  const delivery = new T.Vector3(
    end.x,
    floorAt(end.x, end.z) + (a.id === 1 ? 1 : a.id >= 3 ? 0.34 : 0.82),
    end.z,
  );
  const upright = new T.Quaternion().setFromAxisAngle(
    new T.Vector3(0, 1, 0),
    -Math.PI / 2,
  );
  const correction = new T.Vector3(0.036, a.id === 0 ? -0.129 : -0.056, 0);
  host.visible = false;
  return (active: boolean, room?: T.Scene, close = false) => {
    host.visible = active;
    if (!active) return;
    if (host.parent !== (room ?? scene)) (room ?? scene).add(host);
    const pose = motion(a.frame())!;
    const y = floorAt(a.x, a.z);
    pose.scale = scale;
    pose.position.set(
      a.x,
      y +
        0.009 +
        blend(
          a,
          a.gait,
          a.time,
          a.speed > 0.12 ? 0.15 : 0.35,
          pose.skin!,
          pose.position.y * scale - y,
        ),
      a.z,
    );
    if (room) pose.position.set(0, pose.position.y - y + 0.045, 0.52);
    rig.reset(close || room ? null : view);
    rig.place(pose);
    rig.finish();
    shade.position.set(a.x, y + 0.018, a.z);
    shade.rotation.order = "YXZ";
    shade.rotation.y = -a.heading;
    shade.rotation.x = -Math.PI / 2;
    shade.rotation.z = Math.PI / 2;
    const slope =
      (floorAt(
        a.x + 0.16 * Math.cos(a.heading),
        a.z + 0.16 * Math.sin(a.heading),
      ) -
        floorAt(
          a.x - 0.16 * Math.cos(a.heading),
          a.z - 0.16 * Math.sin(a.heading),
        )) /
      0.32;
    shade.rotation.order = "YZX";
    shade.rotation.z = Math.atan(slope);
    shade.scale.set(span * 0.94, span * 0.48, 1);
    butterfly.visible = a.action === "盯着蝴蝶" || a.action === "扑向花影";
    if (butterfly.visible) {
      const dir = a.heading + a.yaw,
        r = 1.05 + 0.18 * Math.sin(a.time * 3.1);
      butterfly.position.set(
        a.x + r * Math.cos(dir),
        y + 0.87 + 0.18 * Math.sin(a.time * 4.6),
        a.z + r * Math.sin(dir),
      );
      butterfly.rotation.y = -dir;
      wings.forEach(
        (w, k) =>
          (w.rotation.x = (k ? 1 : -1) * (0.4 + 0.71 * Math.sin(a.time * 27))),
      );
    }
    treat.visible = a.care === "feed" && !room;
    if (treat.visible) {
      const r = [0.96, 1.68, 0.78, 0.79, 0.49][a.id];
      treat.position.set(
        a.x + r * Math.cos(a.heading),
        y + 0.018,
        a.z + r * Math.sin(a.heading),
      );
    }
    const day = a.cargoTime;
    if (room) shade.position.set(0, 0.049, 0.52);
    cargo.visible = day >= a.outing.arrive + 1.48 && day < a.outing.reach + 2.6;
    if (!cargo.visible) return;
    if (a.id === 0 || a.id === 2)
      socket
        .copy(nose)
        .applyMatrix4(pose.skin![4])
        .multiplyScalar(scale)
        .add(correction);
    else
      socket
        .set(-0.025, [0, 0.34, 0, 0.151, 0.19][a.id], 0)
        .applyMatrix4(pose.skin![0])
        .multiplyScalar(scale);
    cargo.position
      .copy(pose.position)
      .addScaledVector(pose.forward, socket.x)
      .addScaledVector(pose.up, socket.y)
      .addScaledVector(pose.across!, socket.z);
    cargo.position.y = Math.max(
      floorAt(cargo.position.x, cargo.position.z) + 0.161,
      cargo.position.y,
    );
    cargo.quaternion.setFromRotationMatrix(
      basis.makeBasis(pose.forward, pose.up, pose.across!),
    );
    const pickup = T.MathUtils.smoothstep(day - a.outing.arrive, 1.48, 2.5);
    const drop = T.MathUtils.smoothstep(day - a.outing.reach, 1.32, 2.6);
    cargo.scale.setScalar(
      0.01 + 0.99 * pickup + drop * (a.id >= 3 ? -0.96 : a.id === 1 ? 0 : 0.37),
    );
    if (drop > 0) {
      cargo.position.lerp(delivery, drop);
      cargo.position.y += Math.sin(drop * Math.PI) * 0.24;
      cargo.quaternion.slerp(upright, drop);
    }
  };
}
export function keepers(scene: T.Scene) {
  const rigs = new Map<number, T.Object3D>();
  const workers = shifts.map((_, i) => new Resident(i)),
    receivers = workers.map((a) => reception(scene, a));
  const loaded = new Map<
      number,
      (active: boolean, room?: T.Scene, close?: boolean) => void
    >(),
    pending = new Set<number>();
  function update(
    time: number,
    eye: Loc,
    street: boolean,
    resident = -1,
    room?: T.Scene,
    seed = 0,
    bonds: number[] = [],
    player?: Loc,
  ) {
    for (const a of workers) a.set(time, seed, player, bonds[a.id]);
    for (const a of workers) {
      receivers[a.id](time);
      const active = room
        ? resident === a.id && a.action === "居家休息"
        : street && distanceTo(a, eye) < 36;
      const render = loaded.get(a.id);
      if (render) render(active, room, distanceTo(a, eye) < 8);
      else if (active && !pending.has(a.id)) {
        pending.add(a.id);
        keeper(scene, a, rigs)
          .then((f) => loaded.set(a.id, f))
          .catch((e) => {
            console.warn(e);
            window.setTimeout(() => pending.delete(a.id), 5000);
          });
      }
    }
  }
  function hit(id: number, camera: T.Camera, x: number, y: number) {
    const rig = rigs.get(id);
    if (!rig?.parent?.visible) return false;
    const ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2(x, y), camera);
    return rig.children.some((m) => {
      if (!m.visible || !(m instanceof T.SkinnedMesh)) return false;
      // Bones change every frame. Only refresh bounds when the player taps.
      m.computeBoundingSphere();
      return ray.intersectObject(m, false).length > 0;
    });
  }
  return { workers, update, loaded, hit };
}
