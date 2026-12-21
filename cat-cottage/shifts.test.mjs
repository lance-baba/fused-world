import test from "node:test";
import assert from "node:assert/strict";
import { fresh } from "./src/game.ts";
import { readState } from "./src/save.ts";
const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
const { team, DAY, clock } = await import("./src/shifts.ts");
const { passable } = await import("./src/village.ts");
const { doors, nearby, roomFree } = await import("./src/inside.ts");
const { creek, bridge } = await import("./src/valley.ts");
delete globalThis.document;

test("上班、装货、送达、回程、收工和换日完整循环", () => {
  for (const a of team()) {
    for (let day = 0; day < 3; day++) {
      const set = (t) => a.set(day * DAY + t);
      set(0);
      assert.equal(a.action, "居家休息");
      const start = [a.x, a.z];
      assert.equal(nearby(a)?.resident, a.id);
      assert.equal(a.delivered, false);
      set(a.arrive - 0.1);
      assert.equal(a.action, "去上班");
      set(a.arrive + 1);
      assert.equal(a.carrying, false);
      set(a.depart + 0.5);
      assert.ok(a.carrying);
      set(a.reach + 2.59);
      assert.equal(a.delivered, false);
      set(a.reach + 2.61);
      assert.ok(a.delivered && !a.carrying);
      assert.deepEqual([a.x, a.z], a.spec.run.at(-1));
      if (a.id < 3) assert.equal(nearby(a)?.delivery, a.id);
      set(a.leave + 1);
      assert.equal(a.action, "返回工坊");
      set(a.off + 1);
      assert.equal(a.action, "下班回家");
      assert.ok(a.bed < DAY);
      set(a.bed + 0.2);
      assert.deepEqual([a.x, a.z], start);
    }
  }
  assert.equal(clock(0), "06:00");
  assert.equal(clock(60), "11:00");
  assert.equal(clock(180), "06:00");
});
test("五条路线全程不进墙、不涉水、过桥避栏，低帧率与正常步长一致", () => {
  const all = team();
  let min = Infinity;
  for (let j = 0; j <= DAY * 60; j++) {
    const t = j / 60;
    for (const a of all) {
      const x = a.x,
        z = a.z;
      a.set(t);
      assert.ok(Number.isFinite(a.phase + a.speed + a.heading));
      assert.ok(Math.hypot(x - a.x, z - a.z) < (a.spec.v + 0.01) / 60);
      assert.ok(passable(a.x, a.z), [a.id, t, a.x, a.z].join());
      if (Math.abs(a.z - creek(a.x)) < 7.3)
        assert.ok(Math.abs(a.x - bridge(a.x)) <= 1.01);
      for (const b of all.slice(0, a.id))
        min = Math.min(min, Math.hypot(a.x - b.x, a.z - b.z));
    }
  }
  console.log("minimum centre distance", min);
  assert.ok(min > 1.7);
  const low = team();
  for (let tick = 0; tick < DAY * 4; tick++) {
    for (const a of all) {
      const b = low[a.id],
        t = tick * 0.25;
      for (let i = 0; i < 15; i++) a.set(t + i / 60);
      b.set(t + 14 / 60);
      assert.equal(a.x, b.x);
      assert.equal(a.z, b.z);
      assert.equal(a.action, b.action);
    }
  }
});
test("36 个门牌有可达入口，室内走道和柜台分离", () => {
  assert.equal(doors.length, 36);
  for (const d of doors) {
    let open = false;
    for (let dz = 0; dz <= 3; dz += 0.25) {
      const pos = { x: d.x, z: d.z + dz };
      if (passable(pos.x, pos.z) && nearby(pos) === d) open = true;
    }
    assert.ok(open, d.name);
  }
  assert.ok(roomFree(0, 2.94) && roomFree(0, 0));
  assert.ok(
    !roomFree(0, -2) &&
      !roomFree(3.6, 0) &&
      !roomFree(-3.9, -1) &&
      !roomFree(0, 4),
  );
});
test("旧档补时钟，恢复同一趟任务，拒绝损坏时刻", () => {
  const { dayTime, ...s } = fresh();
  assert.equal(readState(s).dayTime, 0);
  for (const n of [1, 42, 67, 134, 178.5, 180.1]) {
    const restored = readState({ ...s, dayTime: n });
    const a = team()[0],
      b = team()[0];
    a.set(n);
    b.set(restored.dayTime);
    assert.deepEqual(
      [a.x, a.z, a.carrying, a.delivered],
      [b.x, b.z, b.carrying, b.delivered],
    );
  }
  for (const invalid of [null, NaN, -1, Infinity, "9", 1800000])
    assert.throws(() => readState({ ...s, dayTime: invalid }));
});

test("从喷泉南侧出发，半格采样实际可通行区域覆盖所有 36 个入口", () => {
  let open = new Set(),
    seen = new Set(),
    q = [[6, 11]];
  for (let j = 0; j < q.length; j++) {
    const [x, z] = q[j];
    const door = nearby({ x, z });
    if (door) open.add(door);
    for (const [i, k] of [
      [0, 0.5],
      [0, -0.5],
      [0.5, 0],
      [-0.5, 0],
    ]) {
      const key = (x + i) * 400 + z + k;
      if (seen.has(key)) continue;
      seen.add(key);
      if (passable(x + i, z + k)) q.push([x + i, z + k]);
    }
  }
  assert.equal(open.size, doors.length);
});

test("从静止起步和刹停时，位移与线性加减速度相符", () => {
  for (const a of team())
    for (const path of [a.run, a.commute]) {
      for (const back of [true, false]) {
        const start = path.at(0, back),
          b = path.at(0.05, back);
        const expected = 0.025 * b.speed;
        assert.ok(
          Math.abs(Math.hypot(b.x - start.x, b.z - start.z) - expected) < 1e-7,
        );
      }
    }
});
