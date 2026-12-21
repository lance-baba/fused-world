import test from "node:test";
import assert from "node:assert/strict";
import {
  Bloom,
  center,
  celebrate,
  dateKey,
  achievements,
} from "./src/bloom.ts";
import { fresh } from "./src/game.ts";
import { readState } from "./src/save.ts";
function play(level, day, breed, dt = 0.02, delay = 0.6) {
  const g = new Bloom(level, day, breed);
  g.step(2);
  assert.equal(g.caught, 0);
  for (let i = 0; i < 3 + level; i++) {
    g.aim(g.flowers[i], i);
    for (let j = 0; j < 8 / dt && g.caught === i; j++) {
      g.step(dt);
      assert.ok(
        Math.abs(g.cat.x - center.x) <= 4.33 &&
          Math.abs(g.cat.z - center.z) <= 4.01,
      );
    }
    assert.equal(
      g.caught,
      i + 1,
      JSON.stringify([
        level,
        day,
        breed,
        dt,
        i,
        g.cat.x,
        g.cat.z,
        g.cat.heading,
        g.lure,
      ]),
    );
    g.step(delay);
  }
  return g;
}
for (let i = 0; i < 5; i++)
  test("all flower patterns, cat " + i, () => {
    for (const dt of [0.016, 0.05, 0.2])
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 10; k++) {
          const g = play(j, 20261220 + k, i, dt);
          assert.equal(g.record, j + 3);
        }
  });
test("first keepsake, no duplicate credit, new day, chapter unlock and legacy save", () => {
  const s = fresh();
  delete s.bloom;
  const state = readState(s),
    b = state.bloom;
  const day = dateKey(new Date(2026, 11, 21, 23, 59));
  assert.equal(day, 20261221);
  const photo = () => "data:image/jpeg;base64,/9j/test";
  assert.equal(celebrate(b, new Bloom(0, day, 1), 1, photo), false);
  for (let i = 0; i < 5; i++) {
    const g = play(2, day, i);
    assert.ok(celebrate(b, g, i, photo));
    assert.equal(celebrate(b, g, i, photo), false);
  }
  celebrate(b, play(0, day + 1, 0, 0.04, 6), 0, () => assert.fail());
  assert.deepEqual([b.days, b.games, b.best, b.today], [2, 6, 5, 1]);
  assert.deepEqual(readState(state).bloom, b);
  assert.deepEqual(achievements(state), [true, false, false, false, true]);
  state.stamps.push(1);
  state.collected.push(2);
  state.bonds[2] = 3;
  assert.ok(achievements(state).every(Boolean));
  for (const patch of [
    { photos: { 2: "bad" } },
    { petals: 32 },
    { today: 6 },
    { best: -1 },
    { games: 0 },
    { rain: 2 },
  ])
    assert.throws(() => readState({ ...state, bloom: { ...b, ...patch } }));
});

test("free dragging, missed aims, a visible paw stroke and double-tap protection", () => {
  const g = new Bloom(0, 20261221, 0);
  g.aim({ x: Infinity, z: 0 });
  g.step(1);
  assert.equal(g.cat.x, center.x);
  g.aim({ x: 1e6, z: -1e6 });
  g.step(2);
  assert.equal(g.caught, 0);
  assert.ok(Math.hypot(g.cat.x - center.x, g.cat.z - center.z) > 2);
  g.aim(g.flowers[0]);
  for (let i = 0; i < 400 && !g.caught; i++) g.step(0.01);
  assert.equal(g.caught, 1);
  g.aim(g.flowers[1], 1);
  g.step(0.18);
  assert.ok(g.cat.bat > 0.9);
  g.step(7);
  assert.equal(g.caught, 1);
  assert.equal(g.cat.bat, 0);
  g.aim(g.flowers[1], 1);
  g.step(4);
  assert.equal(g.caught, 2);
  assert.equal(g.record, 1);
});
test("today's flower positions persist through restart and change tomorrow", () => {
  const a = new Bloom(1, 20261231, 0),
    b = new Bloom(1, 20261231, 3),
    c = new Bloom(1, 20270101, 3);
  assert.deepEqual(a.flowers, b.flowers);
  assert.notDeepEqual(a.flowers, c.flowers);
  a.step(0.5);
  assert.notDeepEqual(a.flowers, b.flowers);
});
test("missing photos keep progress, forged credits and slots are rejected", () => {
  const s = fresh();
  const first = play(0, 20261221, 0);
  celebrate(s.bloom, first, 0, () => "");
  assert.deepEqual(readState(s).bloom, s.bloom);
  for (const patch of [
    { petals: 3 },
    { photos: [] },
    { photos: { 1: "data:image/jpeg;base64,/9j/test" } },
  ]) {
    assert.throws(() => readState({ ...s, bloom: { ...s.bloom, ...patch } }));
  }
});
