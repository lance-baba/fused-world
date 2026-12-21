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
const { Resident } = await import("./src/instinct.ts");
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
  const { addCloseDetail } = await import("animajs/detail");
  const high = addCloseDetail(model, {
    density: [1.24, 0.65, 1.55, 0.94, 1.25][worker.id],
    normalStrength: 0.73,
  });
  assert.ok(high.close);
  const skin = high.close.parts[0].geo.attributes;
  assert.equal(skin.position.count, skin.skinWeight.count);
  console.log(
    key,
    model.parts[0].triangles,
    high.close.parts[0].triangles,
    !!high.close.parts[0].mat.normalMap,
  );
  assert.ok(high.close.parts[0].mat.normalMap);
  assert.ok(high.close.parts[0].triangles > model.parts[0].triangles);
  function travel(pin) {
    const a = new Resident(worker.id);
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
    for (let j = 0; j < 180 * 60; j++) {
      a.set(j / 60, 14);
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
