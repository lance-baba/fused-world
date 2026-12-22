import { transitions } from "./transitions.ts";
import * as T from "three/webgpu";
import {
  makeAnimalGroup,
  makeAnimalView,
  makeAnimalMotion,
  makeSurface,
  type AnimalModel,
  type AnimalMotionOptions,
  type CarnivoreGait,
} from "animajs";
import { loadAnimalSculpt } from "animajs/loader";
import { addCloseDetail } from "animajs/detail";
import { clamp, type Rover } from "./roam.ts";
import { shadow } from "./art.ts";

export const breeds = [
  ["domestic-cat", "虎斑猫", 5.4],
  ["kitten", "橘猫幼崽", 6.5],
  ["norwegian-forest-cat", "挪威森林猫", 5],
  ["persian-cat", "蓝波斯猫", 5.5],
  ["siamese-cat", "暹罗猫", 5.25],
] as const;
export type Rig = {
  root: T.Group;
  pose: (
    c: Rover,
    attention?: number,
    detail?: "far" | "near" | "close",
    cast?: boolean,
  ) => void;
  zoom: number;
};
export function motion(c: Rover): CarnivoreGait {
  if (c.crossing) return "stalk";
  if (c.busy) return "jump";
  if (c.turnWeight > 0.12 && c.activity === "idle" && c.speed < 0.1)
    return "walk";
  if (c.mode === "rest" || c.mode === "perch") return c.activity;
  return c.gait === "gallop" ? "run" : c.gait === "trot" ? "trot" : "walk";
}
export async function companion(scene: T.Scene, index: number): Promise<Rig> {
  const [key] = breeds[index];
  const library = await loadAnimalSculpt("./sculpts", key);
  return bindCompanion(scene, index, library.get(key)!);
}
export function bindCompanion(
  scene: T.Scene,
  index: number,
  source: AnimalModel<(typeof breeds)[number][0]>,
): Rig {
  const [key, , scale] = breeds[index];
  const model = addCloseDetail(source, {
    density: key === "norwegian-forest-cat" ? 1.16 : 1.35,
    normalStrength: 0.72,
  });
  const root = new T.Group();
  const group = makeAnimalGroup(root, model, 1);
  root.traverse((o) => {
    if ((o as T.Mesh).isMesh) o.castShadow = o.receiveShadow = true;
  });
  const zoom = key === "kitten" ? 0.74 : 1;
  const shade = shadow(root, 0, 0, 1.95 * zoom, 3.9 * zoom, 0.018);
  const path = contactPath(scale);
  const sample = makeAnimalMotion({
    model,
    ground: makeSurface(),
    path,
  } as AnimalMotionOptions<typeof key>);
  const blend = transitions(model.parts[0].geo);
  const view = makeAnimalView({ maxDistance: 100 });
  // Each actor's owner decides the level after budgeting the entire room.
  view.visible = () => true;
  const nose = new T.Vector3().fromArray(model.anchors!.nose as number[]);
  const shoulder = new T.Vector3().fromArray(
    (model.anchors!.legs as number[][][])[0][0],
  );
  const opposite = new T.Vector3().fromArray(
    (model.anchors!.legs as number[][][])[1][0],
  );
  const mouth = new T.Vector3(),
    delta = new T.Vector3();
  const tongue = new T.Mesh(
    new T.SphereGeometry(1, 9, 6),
    new T.MeshLambertMaterial({ color: "#dc8080" }),
  );
  root.add(tongue);

  scene.add(root);
  return {
    root,
    zoom,
    pose(c, _, detail = "close", cast = true) {
      const gait = motion(c),
        t = c.time;
      path.update(c, gait);
      const duration = c.jumpSeconds;
      const phase =
        c.mode === "gather"
          ? -Math.max(0, c.wait) / duration
          : c.mode === "land"
            ? 1 + (0.31 - c.wait) / duration
            : c.air;
      const turning = c.turnWeight > 0.12 && c.speed < 0.1;
      const frame = {
        seconds: t,
        heading: Math.PI / 2 - c.heading,
        gait,
        stridePhase: c.phase,
        turning,
        strideWeight: turning
          ? 0.65 * c.turnWeight
          : clamp(c.speed / 1.5, 0, 1),
        lookDown:
          c.nod ??
          (c.watch !== undefined
            ? 0.63
            : c.crossing
              ? 0.44
              : c.bow * 0.98 + c.lick * 0.53),
        strideSeconds: clamp(c.stride / Math.max(c.speed, 1), 0.24, 1.15),
        jumpSeconds: duration,
        jumpPhase: phase,
        lookYaw:
          c.glance ??
          (c.watch !== undefined
            ? -c.watch
            : c.bow + c.lick > 0
              ? 0
              : Math.abs(c.steer) > 0.05
                ? -0.32 * c.steer
                : undefined),
      };
      const pose = sample(frame)!;
      // Rover supplies the complete arc (including the raised destination).
      const rise =
        c.mode === "jump" ? 4.905 * duration ** 2 * c.air * (1 - c.air) : 0;
      const lastY = blend(
        c,
        gait,
        t,
        c.busy ? 0.09 : c.speed > 0 ? 0.145 : 0.29,
        pose.skin!,
        (pose.position.y - rise) * scale,
      );
      // A short stroke, then a pause. Align the muzzle on a shared plane
      // rather than assuming all five breeds have the same nose length.
      for (let side = 0; side < 2; side++) {
        const amount = side ? c.otherPaw : c.bat;
        if (amount <= 0) continue;
        const bone = side ? 22 : 18;
        const pivot = (side ? opposite : shoulder)
          .clone()
          .applyMatrix4(pose.skin![bone]);
        const swing = new T.Matrix4()
          .makeTranslation(pivot.x, pivot.y, pivot.z)
          .multiply(new T.Matrix4().makeRotationZ(amount * 0.53))
          .multiply(
            new T.Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z),
          );
        for (let i = bone; i < bone + 4; i++) pose.skin![i].premultiply(swing);
      }
      tongue.visible = false;
      if (c.bow + c.lick > 0) {
        const u = (t * 2.15) % 1;
        const lick = Math.sin(u * Math.PI) ** 2;
        const bones = pose.skin!;
        mouth.copy(nose).applyMatrix4(bones[4]).multiplyScalar(scale);
        mouth.y += lastY;
        const v = c.bow + c.lick;
        delta
          .set(
            c.bow ? 1.22 : 1.28 + 0.103 * lick,
            c.bow ? 0.83 : 1.53 - 0.16 * lick,
            0,
          )
          .sub(mouth)
          .multiplyScalar(v / scale);
        for (let i = 3; i <= 9; i++) {
          const q = i === 3 ? 0.44 : 1,
            el = bones[i].elements;
          el[12] += delta.x * q;
          el[13] += delta.y * q;
          el[14] += delta.z * q;
        }
        if (c.lick > 0.1) {
          mouth.addScaledVector(delta, scale);
          const reach = 0.164 * lick * c.lick;
          tongue.visible = reach > 0.01;
          tongue.scale.set(0.063, reach, 0.043);
          tongue.position.set(
            c.x + Math.sin(c.heading) * (mouth.x + 0.015),
            mouth.y - 0.054 - reach,
            c.z,
          );
          tongue.rotation.z = Math.sin(c.heading) * 0.49;
        }
      }
      if (c.blep > 0.01) {
        mouth.copy(nose).applyMatrix4(pose.skin![4]).multiplyScalar(scale);
        const sin = Math.sin(c.heading),
          cos = Math.cos(c.heading),
          reach = 0.106 * c.blep;
        tongue.visible = true;
        tongue.scale.set(0.068, reach, 0.067);
        tongue.position.set(
          c.x + sin * mouth.x - cos * mouth.z,
          c.y + lastY + mouth.y - 0.075 - reach,
          c.z + cos * mouth.x + sin * mouth.z,
        );
        tongue.rotation.z = sin * 0.31;
      }
      pose.scale = scale;
      pose.position.set(c.x, c.y + lastY + 0.015, c.z);
      shade.position.set(c.x, c.y + 0.018, c.z);
      shade.rotation.z = c.heading;
      shade.visible = c.mode !== "jump";
      group.root.traverse((o) => {
        if (o instanceof T.Mesh) o.castShadow = cast;
      });
      view.nearSpans = detail === "far" ? 0 : 1000;
      view.closeSpans = 0;
      view.eye.set(0, 99, 0);
      group.reset(detail === "close" ? null : view);
      group.place(pose);
      group.finish();
    },
  };
}

// animaJS samples a stance midpoint. Cache it in room space for the entire
// support interval, even when acceleration changes the predicted midpoint.
export function contactPath(scale: number) {
  let x = 0,
    z = 0,
    t = 0,
    vx = 0,
    vz = 0,
    heading = 0,
    last: Rover | undefined,
    mode = "";
  const pins = new Map<
    number,
    { x: number; z: number; heading: number; phase: number }
  >();
  const path = (time: number, out: T.Vector2) =>
    out.set(x + (time - t) * vx, z + (time - t) * vz);
  path.update = (c: Rover, gait: string) => {
    if (c !== last || gait !== mode || c.time - t > 0.12) pins.clear();
    last = c;
    mode = gait;
    t = c.time;
    x = c.x / scale;
    z = c.z / scale;
    heading = Math.PI / 2 - c.heading;
    const speed = c.busy ? 0 : c.speed / scale;
    vx = Math.cos(heading) * speed;
    vz = Math.sin(heading) * speed;
  };
  path.stance = (index: number, u: number, duty: number, mid: number) => {
    if (u > duty) {
      pins.delete(index);
      return;
    }
    const pin = pins.get(index);
    const px = x + (mid - t) * vx,
      pz = z + (mid - t) * vz;
    if (
      pin &&
      u >= pin.phase &&
      Math.abs(pin.heading - heading) < 0.62 &&
      Math.hypot(px - pin.x, pz - pin.z) * scale < 0.55
    ) {
      pin.phase = u;
      return pin;
    }
    const next = { x: px, z: pz, heading, phase: u };
    pins.set(index, next);
    return next;
  };
  return path;
}
