import * as T from "three/webgpu";
import {
  makeAnimalGroup,
  makeAnimalMotion,
  makeSurface,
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
  if (c.busy) return "jump";
  if (c.mode === "rest" || c.mode === "perch") return c.activity;
  return c.gait === "gallop" ? "run" : c.gait === "trot" ? "trot" : "walk";
}
export async function companion(scene: T.Scene, index: number): Promise<Rig> {
  const [key, , scale] = breeds[index];
  const library = await loadAnimalSculpt("./sculpts", key);
  const model = addCloseDetail(library.get(key)!, {
    density: key === "norwegian-forest-cat" ? 0.88 : 1,
  });
  const root = new T.Group();
  const group = makeAnimalGroup(root, model, 1);
  root.traverse((o) => {
    if ((o as T.Mesh).isMesh) o.castShadow = o.receiveShadow = true;
  });
  const zoom = key === "kitten" ? 0.74 : 1;
  const shade = shadow(root, 0, 0, 1.95 * zoom, 3.9 * zoom, 0.018);
  let vx = 0,
    vz = 0;
  const sample = makeAnimalMotion({
    model,
    ground: makeSurface(),
    path: (time, out) => out.set(time * vx, time * vz),
  } as AnimalMotionOptions<typeof key>);
  // Blend the old skin palette into the next action in joint space.
  const base: T.Matrix4[] = [],
    last: T.Matrix4[] = [];
  const pos = new T.Vector3(),
    q = new T.Quaternion(),
    size = new T.Vector3();
  const other = new T.Vector3(),
    rot = new T.Quaternion(),
    s = new T.Vector3();
  let previous = "",
    start = 0,
    baseY = 0,
    lastY = 0,
    owner: Rover | undefined;
  scene.add(root);
  return {
    root,
    zoom,
    pose(c) {
      const gait = motion(c),
        t = c.time;
      const speed = c.busy ? 0 : c.speed / scale;
      vx = Math.sin(c.heading) * speed;
      vz = Math.cos(c.heading) * speed;
      const duration = (c.mode === "land" ? !c.onBench : c.onBench)
        ? 0.37
        : 0.39;
      const phase =
        c.mode === "gather"
          ? -Math.max(0, c.wait) / duration
          : c.mode === "land"
            ? 1 + (0.31 - c.wait) / duration
            : c.air;
      const stride = gait === "run" ? 5.05 : gait === "trot" ? 3.36 : 2.34;
      const pose = sample({
        seconds: t,
        heading: Math.PI / 2 - c.heading,
        gait,
        stridePhase: c.phase,
        strideWeight: clamp(c.speed / 2, 0, 1),
        strideSeconds: clamp(stride / Math.max(c.speed, 1), 0.28, 1.1),
        jumpSeconds: duration,
        jumpPhase: phase,
        lookYaw: Math.abs(c.steer) > 0.05 ? -0.32 * c.steer : undefined,
      })!;
      const bones = pose.skin!;
      if (owner !== c) {
        owner = c;
        previous = gait;
        start = -1;
      }
      if (previous !== gait) {
        start = t;
        baseY = lastY;
        previous = gait;
        last.forEach((m, i) => (base[i] ??= new T.Matrix4()).copy(m));
      }
      const u = clamp(
        (t - start) / (c.busy ? 0.09 : c.speed > 0 ? 0.145 : 0.29),
        0,
        1,
      );
      const blend = u * u * (3 - 2 * u);
      for (let i = 0; i < bones.length; i++) {
        const m = bones[i];
        if (blend < 1 && base[i]) {
          base[i].decompose(pos, q, size);
          m.decompose(other, rot, s);
          m.compose(
            pos.lerp(other, blend),
            q.slerp(rot, blend),
            size.lerp(s, blend),
          );
        }
        (last[i] ??= new T.Matrix4()).copy(m);
      }
      // Rover supplies the complete arc (including the raised destination).
      const rise =
        c.mode === "jump" ? 4.905 * duration ** 2 * c.air * (1 - c.air) : 0;
      lastY = T.MathUtils.lerp(baseY, (pose.position.y - rise) * scale, blend);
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
