import { transitions } from "./transitions.ts";
import * as T from "three/webgpu";
import {
  makeAnimalGroup,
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
  pose: (c: Rover, attention?: number) => void;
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
    density: key === "norwegian-forest-cat" ? 0.88 : 1,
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
  scene.add(root);
  return {
    root,
    zoom,
    pose(c) {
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
        lookDown: c.crossing ? 0.44 : undefined,
        strideSeconds: clamp(c.stride / Math.max(c.speed, 1), 0.24, 1.15),
        jumpSeconds: duration,
        jumpPhase: phase,
        lookYaw: Math.abs(c.steer) > 0.05 ? -0.32 * c.steer : undefined,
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
      pose.scale = scale;
      pose.position.set(c.x, c.y + lastY + 0.015, c.z);
      shade.position.set(c.x, c.y + 0.018, c.z);
      shade.rotation.z = c.heading;
      shade.visible = c.mode !== "jump";
      group.reset();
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
