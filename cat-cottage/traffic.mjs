// Extended replay. Switching between cats at the same time as a furniture
// request stresses reservations left by the previous follower.
import assert from "node:assert/strict";
import { Household } from "./src/household.ts";
import { Rover, stops, free } from "./src/roam.ts";

const games = ["lick", "nap", "chase"];
const locations = Object.keys(stops);
let requests = 0,
  arrived = 0,
  minimum = Infinity;
for (let run = 1; run <= 40; run++) {
  let seed = run;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const choose = (items) => items[Math.floor(random() * items.length)];
  const h = new Household(new Rover(0, random), random);
  for (let action = 0; action < 10; action++) {
    const c = (h.focus = choose(h.cats));
    let target;
    if (random() < 0.34) h.start(choose(games));
    else if (!c.locked) {
      h.cancel();
      target = choose(locations);
      assert.ok(c.visit(target));
      requests++;
    }
    for (let tick = 0; tick < 148; tick++) {
      h.step(0.1);
      if (
        target &&
        c.spot === target &&
        (c.crossing || c.onBench || c.activity === "sleep")
      ) {
        arrived++;
        target = undefined;
      }
      for (const [i, a] of h.cats.entries()) {
        if (!a.busy && !a.onBench) assert.ok(free(a, 1.21));
        for (const b of h.cats.slice(0, i)) {
          minimum = Math.min(
            minimum,
            Math.hypot(a.x - b.x, a.z - b.z, a.y - b.y),
          );
          assert.ok(
            minimum >= 1.35,
            JSON.stringify({ run, action, tick, minimum }),
          );
        }
      }
    }
    assert.equal(target, undefined, JSON.stringify({ run, action, target }));
  }
}
assert.equal(arrived, requests);
console.log({ requests, arrived, minimum });
