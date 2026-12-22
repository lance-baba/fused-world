import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog, toys, verbs } from "./src/catalog.ts";
import {
  pair,
  recipe,
  react,
  discover,
  Encounter,
  validNotes,
} from "./src/catos.ts";
import { fresh } from "./src/game.ts";
import { readState } from "./src/save.ts";
import { translate } from "./src/locale.ts";
import { distance } from "./src/roam.ts";
test("all ten stimuli, 45 unordered collisions and five social cues are reachable", () => {
  const seen = new Set();
  for (let a = 0; a < 10; a++) {
    const notes = {};
    for (let j = 0; j < 3; j++) {
      const r = react(notes, a, 2, false);
      assert.ok(discover(notes, r));
      seen.add(r.id);
    }
    seen.add(react({}, a, 0, true).id);
    for (let b = 0; b < a; b++) {
      assert.equal(pair(a, b), pair(b, a));
      seen.add(pair(a, b));
    }
  }
  assert.deepEqual(
    [...seen].sort((a, b) => a - b),
    catalog.map((_, i) => i),
  );
  assert.equal(catalog.length, 80);
  for (const lang of ["en", "zh"]) {
    const titles = catalog.map((e) => translate(e.title, lang));
    assert.equal(new Set(titles).size, 80);
    for (const label of [...toys, ...Object.values(verbs), ...titles])
      assert.ok(translate(label, lang).length);
  }
});
test("five breeds finish all 80 chains without teleporting, losing footing or overlapping companions", () => {
  for (let id = 0; id < 80; id++)
    for (let breed = 0; breed < 5; breed++) {
      const e = new Encounter(recipe(id, breed)),
        c = e.cats[0],
        beats = new Set();
      for (let i = 0; i < 610 && !e.finished; i++) {
        const before = { ...c };
        e.step(1 / 45);
        assert.ok(
          distance(before, c) < 0.12 &&
            Math.abs(c.y - before.y) < 0.22 &&
            c.y >= 0,
          id + " frame " + i,
        );
        for (const other of e.cats.slice(1))
          assert.ok(distance(other, c) > 2.4);
        if (e.phase === "resolve") beats.add(e.beat);
      }
      assert.ok(e.finished, id + " " + breed);
      assert.deepEqual([...beats], [...new Set(catalog[id].beats)]);
      assert.ok(distance(e.points[e.target], c) <= 1.59);
    }
});
test("changing a distraction stores its actual timing and replay is independent of frame rate", () => {
  const e = new Encounter(react({}, 8, 2, false));
  e.step(1.8);
  assert.ok(e.interrupt(6));
  const r = structuredClone(e.r);
  assert.equal(r.cue, 163);
  const copy = new Encounter(r);
  for (let i = 0; i < 72; i++) e.step(1 / 30);
  for (let i = 0; i < 378; i++) copy.step(1 / 90);
  assert.deepEqual(
    [e.tick, e.phase, e.beat, e.cats[0].x],
    [copy.tick, copy.phase, copy.beat, copy.cats[0].x],
  );
  assert.ok(!e.interrupt(3));
});
test("old saves migrate and all discoveries survive a backup without accepting malformed replays", () => {
  const s = fresh();
  delete s.quirks;
  assert.deepEqual(readState(s).quirks, {});
  s.quirks = {};
  for (let i = 0; i < 80; i++) discover(s.quirks, recipe(i, 3));
  assert.equal(discover(s.quirks, recipe(3, 1)), false);
  assert.equal(s.quirks[3].take.breed, 3);
  assert.ok(validNotes(s.quirks));
  assert.deepEqual(readState(JSON.parse(JSON.stringify(s))).quirks, s.quirks);
  for (const bad of [
    { id: 0 },
    { breed: 7 },
    { trio: false },
    { first: 1 },
    { cue: -1 },
    { cue: 1e12 },
    { unsafe: 1 },
  ]) {
    const n = structuredClone(s);
    Object.assign(n.quirks[75].take, bad);
    assert.throws(() => readState(n));
  }
});
import { Daydream } from "./src/daydream.ts";
import { Rover } from "./src/roam.ts";
test("ambient surprises need sustained rest, suppress social poses and release when the owner changes", () => {
  const d = new Daydream(),
    c = new Rover(0),
    other = new Rover(1);
  for (const [i, activity] of ["sit", "groom", "sleep", "sit"].entries()) {
    c.activity = activity;
    c.spot = i === 3 ? "tree" : undefined;
    const seen = [];
    for (let j = 0; j < 50; j++) assert.equal(d.step(c, 0.1, true), -1);
    for (let j = 0; j < 70; j++) {
      const result = d.step(c, 0.1, false);
      if (result >= 0) {
        seen.push(result);
        if (i === 1) assert.ok(c.blep > 0.9);
      }
    }
    assert.deepEqual(seen, [i]);
    d.step(other, 0.03, false);
    assert.equal(c.blep, 0);
    assert.equal(c.glance, undefined);
  }
  for (const n of [-1, 16, "5", 3.5])
    assert.throws(() => readState({ ...fresh(), daydreams: n }));
});
test("memory depends on timing, preference and order, not the achievement index", () => {
  const r = recipe(pair(2, 4), 0);
  assert.ok(new Encounter(r).remembers);
  assert.ok(!new Encounter({ ...r, first: 4 }).remembers);
  const e = recipe(pair(1, 4), 0);
  assert.ok(!new Encounter(e).remembers);
  assert.ok(new Encounter({ ...e, cue: 205 }).remembers);
  for (const row of catalog) {
    assert.doesNotMatch(translate(row.log, "en"), /[一-鿿]/);
    assert.ok(row.log.length >= 8);
  }
});
test("late reverse-order interrupts preserve their cue and return or forget on replay", () => {
  for (let id = 30; id < 75; id++) {
    const [a, b] = catalog[id].key.split("").map(Number);
    const e = new Encounter(react({}, b, id % 5, true));
    e.step(2.27);
    assert.ok(e.interrupt(a));
    assert.equal(e.r.id, id);
    assert.equal(e.r.first, b);
    assert.equal(e.second, a);
    assert.ok(validNotes({ [id]: { take: e.r, count: 1 } }));
    const replay = new Encounter({ ...e.r });
    replay.step(2.27);
    for (let i = 0; i < 54; i++) {
      e.step(0.25);
      replay.step(0.125);
      replay.step(0.125);
      assert.deepEqual(
        [e.phase, e.cats[0].x, e.cats[0].z, e.beat],
        [replay.phase, replay.cats[0].x, replay.cats[0].z, replay.beat],
      );
    }
    assert.ok(e.finished);
    assert.equal(e.target, e.remembers ? 0 : 1);
  }
});
test("the water dish triggers three distinct delayed tongue poses and all three settle", () => {
  const e = new Encounter(react({}, 4, 0, true));
  const times = [0, 0, 0];
  for (let i = 0; i < 850; i++) {
    e.step(1 / 90);
    e.cats.forEach((c, j) => {
      if (c.blep > 0.8 && !times[j]) times[j] = e.tick;
    });
  }
  assert.ok(times[0] > 0);
  assert.deepEqual(
    times.map((t) => t - times[0]),
    [0, 29, 58],
  );
  assert.ok(
    e.finished && e.cats.every((c) => !c.blep && !c.busy && c.speed === 0),
  );
});
