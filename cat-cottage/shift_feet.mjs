// Sample world-space stance drift on the five village routes with and without foot locking.
import { readFileSync as read } from "node:fs";
import assert from "node:assert/strict";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { animalLibrary, makeAnimalMotion } from "animajs";
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({
  width: 1,
  height: 1,
  close() {},
});
async function load(name) {
  const b = read("public/sculpts/" + name + ".glb");
  return new GLTFLoader().parseAsync(
    b.buffer.slice(b.byteOffset, b.byteOffset + b.length),
    "",
  );
}
const dogs = animalLibrary(
  await load("animals-companions"),
  await load("animals-companions-far"),
);
globalThis.document = {
  createElement: () => ({
    getContext: () =>
      new Proxy({}, { get: () => () => ({ addColorStop() {} }) }),
  }),
};
const { team } = await import("./src/shifts.ts");
const { floorAt } = await import("./src/valley.ts");
const { makeSurface } = await import("animajs");
for (const worker of team()) {
  const { key, scale } = worker.spec;
  let model = dogs.get(key);
  if (!model) {
    const { scenes } = await load(key);
    model = animalLibrary({ scenes: [scenes[0]] }, { scenes: [scenes[1]] }).get(
      key,
    );
  }
  function travel(pin) {
    const a = team()[worker.id];
    const ground = makeSurface({
      height: (x, z) => floorAt(x * scale, z * scale) / scale,
      epsilon: 0.025,
    });
    const path = a.path;
    const motion = makeAnimalMotion({
      model,
      ground,
      path: pin ? path : (t, out) => path(t, out),
    });
    let prev = [],
      sum = 0,
      n = 0,
      last;
    for (let j = 0; j < a.bed * 60; j++) {
      a.set(j / 60);
      const p = motion(a.frame());
      assert.ok(p.skin.every((m) => m.determinant() > 0));
      if (last !== a.gait || a.speed < 1) prev = [];
      last = a.gait;
      prev = p.paws.map(({ planted, toe }, i) => {
        if (prev[i] && planted) {
          sum += prev[i].distanceTo(toe) * a.scale;
          n++;
        }
        return planted && a.speed >= 1 ? toe.clone() : null;
      });
    }
    assert.ok(n > 500);
    return sum / n;
  }
  const off = travel(false),
    on = travel(true);
  assert.ok(on < off, key);
  console.log(key, off, on);
}
