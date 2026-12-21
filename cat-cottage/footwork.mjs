// Travel the actual park and paddock paths with and without the contact cache.
import { readFileSync as read } from "node:fs";
import assert from "node:assert/strict";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { animalLibrary, makeAnimalMotion } from "animajs";
import { FieldLife } from "./src/pasture.ts";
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
for (const park of ["dogs", "ranch"]) {
  for (const [i, { key }] of new FieldLife(park).animals.entries()) {
    let m = dogs.get(key);
    if (!m) {
      const { scenes } = await load(key);
      m = animalLibrary({ scenes: [scenes[0]] }, { scenes: [scenes[1]] }).get(
        key,
      );
    }
    function slip(pin) {
      const f = new FieldLife(park);
      f.select(i);
      const a = f.current;
      const motion = makeAnimalMotion({
        model: m,
        path: pin ? a.path : (t, out) => a.path(t, out),
      });
      let last = [],
        error = 0,
        n = 0,
        previous = "";
      for (let j = 0; j < 1350; j++) {
        if (j === 210 || j === 960) f.order(a.pony ? "canter" : "fetch");
        f.step(1 / 90);
        const input = a.frame();
        const state = motion(input);
        if (previous !== a.gait || a.speed < 1) last = [];
        previous = a.gait;
        assert.ok(state.skin.every((joint) => joint.determinant() > 0));
        last = state.paws.map(({ planted, toe }, k) => {
          if (last[k] && planted) {
            error += last[k].distanceTo(toe) * a.scale;
            n++;
          }
          return planted && a.speed >= 1 ? toe.clone() : null;
        });
      }
      assert.ok(n > 250);
      return error / n;
    }
    const baseline = slip(false),
      locked = slip(true);
    console.log(key, baseline.toFixed(7), locked.toFixed(7));
    assert.ok(locked < baseline);
  }
}
