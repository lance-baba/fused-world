import * as T from "three/webgpu";
import { loadAnimalPack, loadAnimalSculpt } from "animajs/loader";
import {
  makeAnimalGroup,
  makeAnimalMotion,
  type AnimalModel,
  type AnimalMotionOptions,
} from "animajs";
import { group, shadow } from "./art.ts";
import { wards, elevation } from "./valley.ts";

type Key = (typeof wards)[number]["key"] | "brown-hare";
async function keeper(scene: T.Scene, index: number, key: Key) {
  const w = wards[index];
  const lib =
    key === "border-collie"
      ? await loadAnimalPack("./sculpts", "companions")
      : await loadAnimalSculpt("./sculpts", key);
  const model = lib.get(key)! as AnimalModel<Key>;
  const host = group(
    scene,
    w.x + (index === 3 ? (key === "brown-hare" ? 1.38 : -0.85) : 0),
    elevation(w.x, w.z),
    w.z - 1.4,
  );
  host.visible = false;
  const rig = makeAnimalGroup(host, model, 1);
  const motion = makeAnimalMotion({
    model,
    path: (_t: number, out: T.Vector2) => out.set(0, 0),
  } as AnimalMotionOptions<Key>);
  const scale = key === "brown-hare" ? 1.65 : [1.72, 1.34, 2.12, 1.43][index];
  const span = model.span * scale;
  shadow(host, 0, 0, span * 0.54, span * 0.84).position.y = 0.024;
  return (t: number, active: boolean) => {
    host.visible = active;
    if (!active) return;
    const gait =
      key === "brown-hare"
        ? "forage"
        : (["pant", "graze", "sit", "alert"] as const)[index];
    const pose = motion({
      seconds: t,
      gait,
      heading: key === "brown-hare" ? 2.2 : 1.02,
      strideWeight: 0,
      stridePhase: 0,
      strideSeconds: 1,
      lookYaw: 0.32 * Math.sin(t * 0.74),
    })!;
    pose.scale = scale;
    // The skinning adapter removes the parent transform when placing a world-space pose.
    pose.position.multiplyScalar(scale).add(host.position);
    rig.reset();
    rig.place(pose);
    rig.finish();
  };
}
export function keepers(scene: T.Scene) {
  const loaded = new Map<number, Array<(t: number, active: boolean) => void>>(),
    pending = new Set<number>();
  return (index: number, time: number) => {
    for (const [k, updates] of loaded)
      if (k !== index) updates.forEach((update) => update(time, false));
    if (index < 0) return false;
    const list = loaded.get(index);
    if (list) {
      list.forEach((update) => update(time, true));
      return true;
    }
    if (!pending.has(index)) {
      pending.add(index);
      const keys: Key[] = [wards[index].key];
      if (index === 3) keys.push("brown-hare");
      Promise.all(keys.map((key) => keeper(scene, index, key)))
        .then((f) => loaded.set(index, f))
        .catch((error) => {
          console.warn(error);
          window.setTimeout(() => pending.delete(index), 5000);
        });
    }
    return false;
  };
}
