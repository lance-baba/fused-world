import test from "node:test";
import assert from "node:assert/strict";
import { readState, parseBackup } from "./src/save.ts";
import { fresh } from "./src/game.ts";
import {
  collect,
  earned,
  stamps,
  fieldStamp,
  journalPage,
} from "./src/journal.ts";
import { FieldLife } from "./src/pasture.ts";
import { Rover, free, distance, pt } from "./src/roam.ts";
import { Household } from "./src/household.ts";
import { paw } from "./src/yarn.ts";
const jpeg = "data:image/jpeg;base64,/9j/AA==";
test("旧存档迁移，保留名字、品种、趣事和照片", () => {
  const s = fresh();
  s.names[0] = "柚子";
  s.collected = [1, 4];
  s.shots = [jpeg];
  s.found = [0, 1];
  const { stamps, memories, quilt, lanterns, ...old } = s;
  assert.deepEqual(readState(old), s);
  for (const malformed of [
    { stamps: [12] },
    { stamps: ["0"] },
    { stamps: [1, 1] },
    { memories: { 0: jpeg } },
    { stamps: [0], memories: { 0: "not-a-picture" } },
    { quilt: 3 },
    { lanterns: true },
  ]) {
    assert.throws(() => readState({ ...old, ...malformed }));
  }
});
test("反向集齐四章，重玩不刷印记，花毯、灯会、纪念照随导出保留", () => {
  const s = fresh();
  let n = 0;
  for (let j = 11; j >= 0; j--) {
    assert.ok(
      collect(s, j, () => {
        n++;
        return jpeg;
      }),
    );
    assert.equal(
      collect(s, j, () => {
        n++;
        return jpeg;
      }),
      false,
    );
    for (let i = 0; i < 4; i++)
      assert.equal(earned(s, i), s.stamps.length >= i * 3);
    assert.deepEqual(readState(s), s);
  }
  assert.equal(n, stamps.length);
  s.lanterns = true;
  s.quilt = 3;
  assert.deepEqual(parseBackup(JSON.stringify(s)), s);
  assert.equal((journalPage(s).match(/纪念照" src/g) || []).length, 12);
});
test("三种犬连续往返，减速、衔球、送达后才记录", () => {
  const steps = [1 / 60, 0.115, 0.25];
  for (const dt of steps) {
    const p = new FieldLife("dogs");
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 3; i++) {
        p.select(i);
        p.step(0.47 + r);
        const c = p.current,
          start = pt(c.x, c.z);
        p.order("fetch");
        const seen = new Set();
        for (let t = 0; t < 12; t += dt) {
          const prev = pt(c.x, c.z);
          p.step(dt);
          seen.add(p.stage);
          assert.ok(distance(c, prev) <= 7.61 * dt);
          for (const a of p.animals)
            if (a !== c) assert.ok(distance(a, c) > 2.7);
          if (p.stage === "return") assert.ok(c.carrying);
          else assert.ok(!c.carrying);
          if (p.stage === "done") break;
          assert.equal(fieldStamp(p), -1);
        }
        for (const stage of ["throw", "pick", "return", "done"])
          assert.ok(seen.has(stage));
        assert.ok(distance(start, p.ball) < 1e-7);
        assert.equal(fieldStamp(p), 6 + i);
        p.step(4);
        assert.equal(fieldStamp(p), -1);
      }
  }
});
test("切换犬只与坐下都能打断抛球，取消后不会隔空得奖", () => {
  const p = new FieldLife("dogs");
  p.order("fetch");
  p.step(3.4);
  assert.ok(p.current.carrying);
  p.select(2);
  assert.ok(!p.animals[0].carrying);
  p.order("fetch");
  p.step(1);
  p.order("sit");
  p.step(0.4);
  assert.equal(p.current.gait, "sit");
  assert.equal(fieldStamp(p), -1);
  p.step(6);
  assert.equal(p.stage, "free");
});
test("母马、小马驹保持前后间距，散步、吃草、奔跑均可恢复", () => {
  for (const dt of [1 / 60, 0.115, 0.25]) {
    const p = new FieldLife("ranch");
    const keys = new Set();
    for (let i = 0; i < 3; i++) {
      p.step(i * 0.8);
      for (const j of [0, 1]) {
        p.select(j);
        p.order("canter");
        assert.equal(fieldStamp(p), -1);
        for (let t = 0; t < 10; t += dt) {
          p.step(dt);
          keys.add(fieldStamp(p));
          const [a, b] = p.animals;
          assert.ok(distance(a, b) > 3.36);
          for (const c of [a, b]) {
            assert.ok(Math.abs(c.x) <= 7 && Math.abs(c.z) <= 4.1);
            assert.ok(c.speed < 9);
          }
        }
      }
      p.order("picnic");
      p.step(2.2);
      assert.equal(fieldStamp(p), 11);
      assert.ok(p.animals.every((a) => a.gait === "graze"));
      p.step(4);
      assert.equal(p.stage, "free");
    }
    assert.ok(keys.has(9) && keys.has(10));
  }
});
test("毛线球从前爪出发，点猫指定下一传，取消后爪和视线复位", () => {
  for (const dt of [1 / 60, 0.1, 0.25]) {
    const h = new Household(new Rover(0), () => 0.72);
    h.start("yarn");
    for (let i = 0; i < 20 / dt && !h.rally; i++) h.step(dt);
    const r = h.rally;
    assert.ok(r);
    assert.equal(r.request(r.cats[1]), false);
    assert.ok(r.request(r.cats[0]));
    let bat = false;
    for (let i = 0; i < 10 / dt; i++) {
      const before = { ...r.position };
      h.step(dt);
      assert.ok(free(r.position, 0.32));
      assert.ok(distance(before, r.position) <= dt * 13);
      if (r.passes === 1) assert.equal(r.to, 0);
      if (r.time > r.length)
        assert.ok(distance(paw(r.cats[r.to]), r.position) < 0.001);
      if (h.cats.some((c) => c.bat > 0)) bat = true;
    }
    assert.ok(bat && r.passes >= 4 && r.directed === 1);
    h.cancel();
    assert.ok(h.cats.every((c) => !c.bat && c.watch === undefined));
    assert.equal(h.rally, undefined);
  }
});

test("从喷泉绕行去两座新宅，可原路返回，不能走进围挡与房屋", async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  const { passable, address, park, ranch } = await import("./src/village.ts");
  delete globalThis.document;
  assert.equal(park.residents.length, 3);
  assert.equal(ranch.residents.length, 2);
  for (const sign of [-1, 1]) {
    const path = [
      pt(5.85, 10.8),
      pt(3.7, 8.2),
      pt(2.28, 7.5),
      pt(2.13, 6.1),
      pt(2, 5.5),
      pt(0, 4.3),
      pt(0, -12.8),
      pt(sign * 10, -12.8),
      pt(sign * 10, -15.6),
    ];
    assert.equal(address(path.at(-1)), sign < 0 ? "dogs" : "ranch");
    for (const row of [path, path.slice().reverse()])
      for (let i = 1; i < row.length; i++) {
        const a = row[i - 1],
          b = row[i];
        for (let u = 0; u <= 1; u += 0.01) {
          const x = a.x + (b.x - a.x) * u,
            z = a.z + (b.z - a.z) * u;
          assert.ok(passable(x, z), [x, z].join());
        }
      }
    assert.ok(!passable(10 * sign, -18));
    assert.ok(!passable(4 * sign, -11.6));
    assert.ok(!passable(5 * sign, -6));
  }
});

test("明信片按行适配竖拍，混排时保留横拍照片的宽度", async () => {
  const { rowHeight } = await import("./src/journal.ts");
  assert.equal(rowHeight([852 / 393, 600 / 960]), 419);
  assert.equal(rowHeight([600 / 960]), 247);
  assert.equal(rowHeight([]), 217);
});

test("村道与三座桥双向连通，避开水面、岗位、房屋和林带", async () => {
  const { passable } = await import("./src/village.ts");
  const { wards, closest, creek, floorAt, onRoad } =
    await import("./src/valley.ts");
  function route(x, z, endX, endZ) {
    const n = Math.ceil(Math.hypot(endX - x, endZ - z) * 10);
    let y = floorAt(x, z);
    for (let k = 0; k <= n; k++) {
      const u = x + ((endX - x) * k) / n,
        v = z + ((endZ - z) * k) / n;
      assert.ok(passable(u, v), "blocked " + [u, v]);
      assert.ok(onRoad(u, v), "path " + [u, v]);
      assert.ok(Math.abs(floorAt(u, v) - y) < 0.17, "step " + [u, v]);
      y = floorAt(u, v);
    }
  }
  for (const [i, w] of wards.entries()) {
    assert.equal(closest({ x: w.x, z: w.z + 9 }), i);
    assert.ok(!passable(w.x, w.z - 10));
    assert.ok(!passable(w.x - 20, w.z - 10));
    route(w.x, w.z, 0, w.z);
    route(72 * Math.sign(w.x), 7.6, 72 * Math.sign(w.x), w.z);
    if (i >= 2) route(72 * Math.sign(w.x), w.z, w.x, w.z);
    route(72 * Math.sign(w.x), 7.6, 3 * Math.sign(w.x), 7.6);
  }
  route(0, 4, 0, -52);
  route(0, 10, 0, 64);
  for (let x = -101; x <= 101; x++) {
    if (Math.abs(x - 72 * Math.round(x / 72)) > 2.5)
      assert.ok(!passable(x, creek(x)));
  }
  assert.ok(!passable(107, 0) && !passable(0, -87));
});
test("村务重试与完成幂等，旧档默认未完成，拒绝未知岗位", async () => {
  const { help, tasks } = await import("./src/valley.ts");
  const s = fresh();
  const { work, ...old } = s;
  assert.deepEqual(readState(old).work, []);
  for (const [i, t] of tasks.entries()) {
    assert.equal(help(s.work, i, 1 - t[3]), false);
    assert.equal(s.work.length, i);
    assert.ok(help(s.work, i, t[3]) && help(s.work, i, t[3]));
    assert.deepEqual(parseBackup(JSON.stringify(s)), s);
  }
  assert.equal(s.work.length, 4);
  for (const work of [[3, 3], [4], ["0"], null])
    assert.throws(() => readState({ ...s, work }));
});
