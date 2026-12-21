import test from "node:test";
import assert from "node:assert/strict";
import { Household } from "./src/household.ts";
import { Rover, distance, free } from "./src/roam.ts";
function watch(h, dt) {
  const before = h.cats.map((c) => ({ ...c }));
  h.step(dt);
  for (const [i, c] of h.cats.entries()) {
    assert.ok(
      distance(before[i], c) <= 17 * dt + 0.001,
      "position discontinuity",
    );
    assert.ok(Number.isFinite(c.heading + c.y + c.phase));
    if (!c.busy && !c.onBench) assert.ok(free(c, 1.21));
    for (const other of h.cats.slice(0, i)) {
      const d = Math.hypot(c.x - other.x, c.y - other.y, c.z - other.z);
      assert.ok(
        d >= (h.active ? 1.36 : 1.35),
        JSON.stringify([h.mode, h.active, c.x, c.z, other.x, other.z]),
      );
    }
  }
}
test("无人操作下三只猫追逐、轮流理毛、同睡，能恢复独立探索", () => {
  for (const dt of [1 / 60, 0.115, 0.25]) {
    const h = new Household(new Rover(0), () => 0.37);
    const seen = new Set();
    for (let i = 0; i < 120 / dt; i++) {
      watch(h, dt);
      if (h.active) seen.add(h.mode);
      if (h.mode === "nap" && h.active && h.elapsed > 3.5)
        assert.ok(h.cats.every((c) => c.activity === "sleep"));
    }
    assert.equal(seen.size, 3, JSON.stringify([...seen]));
  }
});
test("高处和桌底接到集合请求后，先回地面，再完成互动", () => {
  for (const s of ["tree", "sofa", "table", "bench"]) {
    const h = new Household(new Rover(0), () => 0.51);
    h.cancel();
    const c = h.cats[0];
    c.visit(s);
    for (let i = 0; i < 140 && !c.onBench && !c.crossing; i++) watch(h, 0.1);
    assert.ok(c.onBench || c.crossing, s);
    h.start("lick");
    for (let i = 0; i < 230 && !h.active; i++) watch(h, 0.1);
    assert.ok(h.active, s);
    h.cancel();
    assert.ok(!h.active && !h.mode);
  }
});
test("鹿兔绕行、加速、低头觅食，被呼唤后停下再出发", async () => {
  const { Yard } = await import("./src/meadow.ts");
  for (const dt of [1 / 60, 0.115, 0.25]) {
    const yard = new Yard(),
      gaits = new Set();
    let nearest = 99;
    for (let i = 0; i < 130 / dt; i++) {
      yard.step(dt);
      const { deer, hare } = yard;
      nearest = Math.min(nearest, distance(deer, hare));
      for (const a of [deer, hare]) {
        gaits.add(a.gait);
        assert.ok(a.z > 1.58 && a.z < 4.22 && a.x > 4.4 && a.x < 15.7);
      }
    }
    assert.ok(nearest > 2.15, String(nearest));
    for (const gait of ["walk", "trot", "graze", "bound", "run", "forage"])
      assert.ok(gaits.has(gait), gait);
    for (const a of [yard.deer, yard.hare]) assert.ok(a.cycles > 7);
    yard.call();
    yard.step(0.6);
    for (const a of [yard.deer, yard.hare]) assert.equal(a.gait, "alert");
  }
});

test("打断追逐、舔毛和同睡，任一成员都能离开去家具", () => {
  for (const game of ["chase", "lick", "nap"])
    for (const spot of ["sofa", "table", "sun", "bench", "tree"])
      for (let i = 0; i < 3; i++) {
        let seed = i + 3;
        const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        const h = new Household(new Rover(0, rand), rand);
        h.start(game);
        for (let j = 0; j < 240 && (!h.active || h.elapsed < 5); j++)
          watch(h, 0.1);
        assert.ok(h.active);
        const c = (h.focus = h.cats[i]);
        h.cancel();
        assert.ok(c.visit(spot));
        const arrived = () => c.onBench || c.crossing || c.activity === "sleep";
        for (let j = 0; j < 140 && !arrived(); j++) watch(h, 0.1);
        assert.ok(arrived(), [game, spot, i].join(","));
      }
});
test("在集合垫旁重新邀请同伴，出生位置彼此错开", () => {
  for (const [x, z] of [
    [-12.1, 3.5],
    [-4.9, 4.2],
    [-8.5, 6],
  ]) {
    const h = new Household(Object.assign(new Rover(1), { x, z }));
    for (const c of h.cats)
      for (const other of h.cats)
        if (c !== other) assert.ok(distance(c, other) > 3.3);
  }
});
test("小鹿和野兔遇到站在前方的玩家会停住，通道让开后再跑", async () => {
  const { Yard } = await import("./src/meadow.ts");
  for (const key of ["deer", "hare"]) {
    const yard = new Yard(),
      a = yard[key];
    const walker = key === "deer" ? { x: 4.6, z: 2.1 } : { x: 15.5, z: 2.85 };
    for (let i = 0; i < 100; i++) {
      yard.step(0.1, walker);
      assert.ok(distance(a, walker) >= a.radius);
    }
    assert.equal(a.speed, 0);
    const phase = a.phase;
    yard.step(5);
    assert.ok(a.phase > phase);
  }
});

test("合院实模沿曲线变速，支撑脚锁定与无锁对照", async () => {
  const { Yard } = await import("./src/meadow.ts");
  const { readFileSync } = await import("node:fs");
  const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
  const { animalLibrary, makeAnimalMotion } = await import("animajs");
  globalThis.self = globalThis;
  globalThis.createImageBitmap = async () => ({
    width: 1,
    height: 1,
    close() {},
  });
  try {
    for (const [key, actor] of [
      ["roe-fawn", "deer"],
      ["brown-hare", "hare"],
    ]) {
      const bytes = readFileSync("public/sculpts/" + key + ".glb");
      const { scenes } = await new GLTFLoader().parseAsync(
        bytes.buffer.slice(
          bytes.byteOffset,
          bytes.byteOffset + bytes.byteLength,
        ),
        "",
      );
      const model = animalLibrary(
        { scenes: [scenes[0]] },
        { scenes: [scenes[1]] },
      ).get(key);
      function slip(lock) {
        const yard = new Yard(),
          a = yard[actor];
        const motion = makeAnimalMotion({
          model,
          path: lock ? a.path : (t, out) => a.path(t, out),
        });
        let last = [],
          contacts = 0,
          error = 0,
          prev;
        for (let i = 0; i < 90 * 15; i++) {
          yard.step(1 / 90);
          const frame = a.frame(),
            pose = motion(frame);
          if (a.speed < 1 || prev !== a.gait) last = [];
          prev = a.gait;
          last = pose.paws.map(({ toe, planted }, k) => {
            if (last[k] && planted) {
              error += last[k].distanceTo(toe) * a.scale;
              contacts++;
            }
            return planted && a.speed >= 1 ? toe.clone() : null;
          });
        }
        assert.ok(contacts > 300);
        return error / contacts;
      }
      const baseline = slip(false),
        locked = slip(true);
      console.log(key, baseline, locked);
      assert.ok(locked < baseline * 0.7);
    }
  } finally {
    delete globalThis.self;
    delete globalThis.createImageBitmap;
  }
});

test("未跟拍的两只猫也会探索家具，同一时刻独占跳台和桌下通道", () => {
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const h = new Household(new Rover(0, rand), rand);
  const visited = new Set();
  for (let i = 0; i < 2100; i++) {
    watch(h, 0.1);
    const occupied = new Set();
    for (const c of h.cats)
      if (c.locked || c.onBench) {
        assert.ok(!occupied.has(c.spot));
        occupied.add(c.spot);
        visited.add(c);
      }
  }
  for (const c of h.cats.slice(1)) assert.ok(visited.has(c));
});
test("桌后有猫歇脚时，等待出口腾空再通过", () => {
  const h = new Household(new Rover(0, () => 0.8), () => 0.8);
  h.cancel();
  const [c, rest] = h.cats;
  Object.assign(rest, { x: 4.6, z: -10.15, wait: 9 });
  Object.assign(c, { x: 4.6, z: -1.8 });
  c.visit("table");
  let crossed = false;
  for (let i = 0; i < 110; i++) {
    watch(h, 0.1);
    assert.ok(distance(c, rest) > 2.5);
    if (c.crossing) crossed = true;
    if (crossed && !c.crossing) break;
  }
  assert.ok(crossed && !c.crossing);
});

test("沙发前交会，刚落地的猫沿沙发侧边让出起跳位", () => {
  const h = new Household(new Rover(0, () => 0.7), () => 0.7);
  h.cancel();
  const [c, other] = h.cats;
  Object.assign(c, { x: -1.2, z: -7.8 });
  Object.assign(other, { x: 0.3, z: -9.95, wait: 2 });
  c.visit("sofa");
  for (let i = 0; i < 90 && !c.onBench; i++) {
    watch(h, 0.1);
    assert.ok(distance(c, other) > 2.47);
  }
  assert.ok(c.onBench);
});
