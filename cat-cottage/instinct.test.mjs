import test from "node:test";
import assert from "node:assert/strict";
import { fresh } from "./src/game.ts";
import { readState } from "./src/save.ts";
const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
const { Resident, occasion } = await import("./src/instinct.ts");
const { passable } = await import("./src/village.ts");
const { nearby } = await import("./src/inside.ts");
const { DAY } = await import("./src/shifts.ts");
delete globalThis.document;
test("每种动物都有多种休憩与移动动作，路线换日变化，偶发外出不占用普通日", () => {
  const events = new Set();
  for (let day = 0; day < 120; day++) {
    const id = occasion(day, 14);
    if (day % 2 === 0) assert.equal(id, -1);
    else events.add(id);
  }
  assert.equal(events.size, 5);
  for (let i = 0; i < 5; i++) {
    const a = new Resident(i),
      seen = new Set(),
      spots = new Set();
    for (let day = 0; day < 8; day += 2) {
      for (let j = 0; j < DAY * 10; j++) {
        const t = day * DAY + j / 10;
        a.set(t, 14);
        assert.ok(!a.event && !a.carrying && !a.delivered);
        seen.add(a.gait);
        if (j === 160) spots.add(a.x);
      }
    }
    assert.ok(seen.size >= 4, [i, ...seen].join());
    assert.equal(spots.size, 4);
  }
});
test("不同种子下自由活动、五种奇遇与归家都在通行区，检查跨日连续性和相互间距", () => {
  const team = Array.from({ length: 5 }, (_, i) => new Resident(i));
  let clearance = 100;
  for (const seed of [14, 99]) {
    for (let tick = 0; tick < DAY * 10 * 10; tick++) {
      const t = tick / 10;
      for (const a of team) {
        const x = a.x,
          z = a.z;
        a.set(t, seed);
        assert.ok(passable(a.x, a.z), [a.id, t, a.x, a.z].join());
        assert.ok(
          !tick || Math.hypot(a.x - x, a.z - z) < a.spec.v * 0.101,
          [a.id, t, x, z, a.x, a.z].join(),
        );
        if (a.home) assert.equal(nearby(a)?.resident, a.id);
        for (let i = 0; i < a.id; i++)
          clearance = Math.min(
            clearance,
            Math.hypot(a.x - team[i].x, a.z - team[i].z),
          );
      }
    }
  }
  console.log("clearance", clearance);
  assert.ok(clearance > 1.7);
});
test("玩家轻唤、抚摸和喂食会改变动作，持续点击不能叠加", () => {
  for (let id = 0; id < 5; id++)
    for (const kind of ["call", "pet", "feed"]) {
      const a = new Resident(id);
      a.set(8, 8);
      assert.ok(a.interact(kind));
      assert.ok(!a.interact(kind));
      let response = false;
      for (let j = 1; j <= 12 * 60; j++) {
        const { x, z } = a;
        a.set(8 + j / 60, 8);
        assert.ok(Math.hypot(a.x - x, a.z - z) <= a.spec.v / 60 + 0.0001);
        assert.ok(passable(a.x, a.z));
        if (a.care === kind) response = true;
      }
      assert.ok(response);
      assert.ok(a.canRespond);
    }
});
test("亲近度与随机种子可保存，旧档可读且非法值被拒绝", () => {
  const { bonds, valleySeed, ...old } = fresh();
  assert.deepEqual(readState(old).bonds, bonds);
  const ok = { ...old, bonds: [1, 0, 2, 3, 99], valleySeed: 82 };
  assert.deepEqual(readState(ok), ok);
  for (const invalid of [
    [0],
    null,
    [0, 1, -1, 0, 0],
    [0, 1, 0.5, 0, 0],
    [0, 0, 0, 0, 100],
  ])
    assert.throws(() => readState({ ...ok, bonds: invalid }));
  assert.throws(() => readState({ ...ok, valleySeed: -2 }));
});
test("熟悉后才会主动迎接同一片草坪上的来客，离开再回来有冷却", () => {
  const a = new Resident(0);
  a.set(15, 14);
  const player = { x: a.x + 4, z: a.z };
  a.set(15.1, 14, player, 0);
  assert.ok(a.canRespond);
  a.set(15.2, 14, player, 3);
  assert.ok(!a.canRespond);
  const start = Math.hypot(a.x - player.x, a.z - player.z);
  let greeted = false;
  for (let j = 1; j <= 12 * 60; j++) {
    a.set(15.2 + j / 60, 14, player, 3);
    if (a.care === "call") {
      assert.equal(a.action, "认出了你");
      assert.ok(Math.hypot(a.x - player.x, a.z - player.z) < start);
      greeted = true;
    }
  }
  assert.ok(greeted && a.canRespond);
});
test("奇遇的道具只在对应日出现，送达后留到换日", () => {
  for (const [i, seed] of [14, 3, 1, 2, 12].entries()) {
    const a = new Resident(i);
    for (const day of [0, 1, 2]) {
      a.set(day * DAY + a.outing.depart + 1, seed);
      assert.equal(a.carrying, day === 1);
      assert.equal(a.delivered, false);
      a.set(day * DAY + a.outing.reach + 3, seed);
      assert.equal(a.delivered, day === 1);
      assert.equal(a.carrying, false);
      if (day === 1) assert.ok(!a.interact("feed"));
    }
  }
});

test("一百个种子重复互动，检查三十六万个位置和晚间回家", () => {
  let n = 0,
    miss = 0,
    dist = 100,
    example;
  for (let seed = 1; seed <= 100; seed++) {
    const all = Array.from({ length: 5 }, (_, i) => new Resident(i));
    const start = 180 * (seed % 2);
    for (let k = 0; k < 720; k++) {
      for (const a of all) {
        a.set(start + k * 0.25, seed);
        if (k % 61 === seed % 61) a.interact(["feed", "call", "pet"][seed % 3]);
        if (
          !passable(a.x, a.z) ||
          (k === 719 && nearby(a)?.resident !== a.id)
        ) {
          if (miss < 4)
            console.log("blocked", seed, k, a.id, a.x, a.z, a.action);
          miss++;
        }
        for (let j = 0; j < a.id; j++) {
          const b = all[j],
            d = Math.hypot(a.x - b.x, a.z - b.z);
          if (d < dist) {
            dist = d;
            example = [seed, k, j, a.id, a.x, a.z, b.x, b.z];
          }
        }
        n++;
      }
    }
  }
  assert.equal(n, 360000);
  assert.equal(miss, 0);
  assert.ok(dist > 1.7, example?.join());
  console.log("Closest after repeated invitations", dist);
});
