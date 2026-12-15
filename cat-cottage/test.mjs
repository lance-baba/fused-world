import test from "node:test";
import assert from "node:assert/strict";
import { fresh, plan, finish, returnHome, rank } from "./src/game.ts";
function play(s, i, a) {
  const event = plan(s, i, a);
  assert.ok(!event.hint, event.hint);
  finish(s, event);
  return event;
}
test("羽毛换高度与猫，多个结果只占一格", () => {
  const s = fresh();
  assert.equal(play(s, 0, "high").move, "lick");
  assert.equal(play(s, 0, "low").move, "pin");
  assert.ok(plan(s, 1, "high").hint);
  play(s, 1, "welcome");
  assert.equal(play(s, 1, "high").move, "hug");
  assert.deepEqual(s.found, [0]);
  assert.equal(s.notes[0].length, 3);
});
test("同一种互动不刷亲密，睡醒后安家", () => {
  const s = fresh();
  for (let i = 0; i < 3; i++) play(s, 0, "pet");
  assert.equal(rank(s, 0), 1);
  assert.ok(plan(s, 0, "special").hint);
  play(s, 0, "blink");
  assert.equal(rank(s, 0), 2);
  play(s, 0, "sleep");
  assert.equal(rank(s, 0), 3);
});
test("可从新档完成所有十二条，合照条件生效", () => {
  const s = fresh();
  for (const a of ["pair", "sun", "mail"]) assert.ok(plan(s, 0, a).hint);
  for (let i = 0; i < 3; i++) {
    if (i) play(s, i, "welcome");
    for (const a of ["high", "call", "sleep", "special"]) play(s, i, a);
  }
  for (const a of ["mirror", "water", "tunnel", "box", "pair", "sun", "mail"])
    play(s, 0, a);
  assert.deepEqual(
    s.found.sort((a, b) => a - b),
    Array.from({ length: 12 }, (_, i) => i),
  );
});
test("离线回拨和再次进入不重复结算", () => {
  const s = fresh();
  s.last = 1000;
  returnHome(s, 30);
  assert.equal(s.last, 1000);
  returnHome(s, 1e9);
  const diary = [...s.diary];
  assert.ok(diary.length > 0 && diary.length <= 3);
  returnHome(s, 1e9 + 1);
  assert.deepEqual(s.diary, diary);
});
test("装箱和翻盖交替，换摆件后从深箱重新开始", () => {
  const s = fresh();
  play(s, 0, "box");
  assert.equal(s.decor, "box");
  play(s, 0, "box");
  assert.equal(s.decor, "lid");
  play(s, 0, "water");
  play(s, 0, "box");
  assert.equal(s.decor, "box");
  assert.equal(s.notes[4].length, 2);
});
test("不允许未结识的猫安家，重复邀请不刷爱心", () => {
  const s = fresh();
  assert.ok(plan(s, 1, "sleep").hint);
  play(s, 1, "welcome");
  assert.ok(plan(s, 1, "welcome").hint);
  assert.equal(rank(s, 1), 0);
});
test("亲密互动按种类计数，不把同一玩具的高低当作两种", () => {
  const s = fresh();
  play(s, 0, "high");
  play(s, 0, "low");
  assert.equal(rank(s, 0), 1);
});

test("箱沿不穿爪，所有组合在横竖屏的关键帧位置有效", async () => {
  // Run the real scene graph and animation math with a no-op texture painter.
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  const { stage } = await import("./src/room.ts");
  const s = fresh();
  const viewport = { clientWidth: 960, clientHeight: 600 };
  const room = stage(s, viewport);
  for (const [w, h] of [
    [960, 600],
    [393, 852],
  ]) {
    viewport.clientWidth = w;
    viewport.clientHeight = h;
    room.resize();
    room.draw(1, "", 0);
    room.scene.updateMatrixWorld();
    const guest = room.scene.children.find((c) => c.userData.cat === 2);
    const box = room.scene.children.find(
      (c) =>
        c.position.x === guest.position.x &&
        c !== guest &&
        c.position.y > 0 &&
        c.position.z < 0,
    );
    const right = guest.children
      .find((x) => x.isGroup)
      .children.filter((c) => c.isGroup)
      .at(-1);
    assert.ok(right, "guest arm");
    const point = right.localToWorld(
      right.position.clone().set(0, -0.69, 0.61),
    );
    assert.ok(
      point.z < box.position.z + box.scale.z * 0.76,
      "front paw protrudes from box",
    );
    for (const action of [
      "sleep",
      "pair",
      "sun",
      "mail",
      "tunnel",
      "return",
      "mirror",
      "call",
      "welcome",
      "chin",
      "pin",
      "lick",
      "hide",
      "knead",
      "box",
      "hug",
      "water",
    ]) {
      for (const f of [0, 0.5, 1]) {
        room.draw(3 + f, action, f);
        room.scene.updateMatrixWorld();
        room.scene.traverseVisible((o) =>
          assert.ok(o.matrixWorld.elements.every(Number.isFinite)),
        );
      }
    }
  }
  delete globalThis.document;
});

test("三个部位的反应分猫记录，九个表情独立于趣事", () => {
  const s = fresh();
  for (let i = 0; i < 3; i++) {
    if (i) play(s, i, "welcome");
    for (const a of ["pet", "cheek", "nose"]) {
      const e = plan(s, i, a);
      assert.equal(e.move, a);
      assert.equal(s.expressions[i].includes(a), false);
      play(s, i, a);
      play(s, i, a);
    }
    assert.deepEqual(s.expressions[i], ["pet", "cheek", "nose"]);
  }
  assert.deepEqual(s.found, []);
});
test("舔爪动作先追视，再抬爪，舔完才回头找羽毛", async () => {
  const { sample } = await import("./src/acting.ts");
  const at = (f) => sample(0, 1, "lick", f, false);
  assert.ok(at(0.13).pupil > 1 && at(0.13).right < 0.18);
  assert.ok(at(0.32).right > 0.75 && at(0.32).tongue === 0);
  assert.ok(at(0.53).eyes < 0.1 && at(0.53).tongue > 0.05);
  assert.ok(at(0.85).eyes > 0.85 && at(0.85).right < 0.1);
});
test("表情动作的起止帧回到待机，休息不压扁脑袋", async () => {
  const { sample } = await import("./src/acting.ts");
  for (let i = 0; i < 3; i++)
    for (const a of [
      "pet",
      "nose",
      "cheek",
      "snack",
      "hug",
      "sleep",
      "lick",
      "tunnel",
      "mirror",
      "water",
      "blink",
      "return",
      "call",
      "knead",
      "chin",
      "welcome",
      "pin",
      "mail",
      "hide",
    ]) {
      const idle = sample(i, 2, "", 0, false);
      for (const f of [0, 1])
        for (const [k, v] of Object.entries(sample(i, 2, a, f, false)))
          assert.ok(Math.abs(v - idle[k]) < 0.0001, a + " " + k);
      for (let j = 0; j <= 100; j++)
        assert.ok(
          Object.values(sample(i, 2, a, j / 100, false)).every(Number.isFinite),
        );
    }
});
test("三只猫鼻尖反应不同，减少动态保留互动但关闭闲时动作", async () => {
  const { sample } = await import("./src/acting.ts");
  const shots = [0, 1, 2].map((i) => sample(i, 2, "nose", 0.5, true));
  assert.equal(new Set(shots.map((p) => p.jaw)).size, 3);
  assert.deepEqual(sample(1, 2, "", 0, true), sample(1, 10, "", 0, true));
});

test("上一版备份可跨站点导入，表情册不影响旧照片", async () => {
  const { parseBackup } = await import("./src/save.ts");
  const old = fresh();
  play(old, 0, "high");
  old.names[0] = "小红豆";
  old.photos[0] = "data:image/jpeg;base64,/9j/2Q==";
  delete old.portraits;
  delete old.expressions;
  const restored = parseBackup(JSON.stringify(old));
  assert.deepEqual(restored, { ...fresh(), ...old });
});
test("不接受外部图片、危险文件和坏档", async () => {
  const { parseBackup } = await import("./src/save.ts");
  for (const changes of [
    { selected: 3 },
    { found: [0, 0] },
    { found: ["7"] },
    { met: [false, false, false] },
    { version: 10 },
    { shots: ["https://invalid.example/test.jpg"] },
    { photos: { x: "data:image/jpeg;base64,xx" } },
    { likes: [null, null, null] },
    { expressions: [["fake"], [], []] },
  ]) {
    assert.throws(() =>
      parseBackup(JSON.stringify({ ...fresh(), ...changes })),
    );
  }
});

test("互动镜头在两种比例下都能从屏幕点中额头、脸颊和鼻尖", async () => {
  const { stage } = await import("./src/room.ts");
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  const s = fresh();
  const vp = { clientWidth: 960, clientHeight: 600 };
  const scene = stage(s, vp);
  for (const [w, h] of [
    [960, 600],
    [393, 852],
  ]) {
    vp.clientWidth = w;
    vp.clientHeight = h;
    scene.resize();
    for (s.selected = 0; s.selected < 3; s.selected++) {
      scene.draw(0.5, "", 0, { close: 1, x: 0, y: 0 });
      scene.camera.updateMatrixWorld();
      scene.scene.updateMatrixWorld();
      const cat = scene.scene.children.find(
        (o) => o.userData.cat === s.selected,
      );
      const head = cat.getObjectByName("head");
      assert.ok(head);
      for (const [zone, x, y, z] of [
        ["nose", 0, -0.18, 0.89],
        ["pet", 0, 0.41, 0.72],
        ["cheek", 0.59, -0.28, 0.65],
      ]) {
        const screen = head
          .localToWorld(head.position.clone().set(x, y, z))
          .project(scene.camera);
        assert.ok(Math.abs(screen.x) < 0.91 && Math.abs(screen.y) < 0.69);
        assert.equal(
          scene.touchAt(((1 + screen.x) * w) / 2, ((1 - screen.y) * h) / 2),
          zone,
        );
      }
    }
  }
  delete globalThis.document;
});

test("墨点点鼻尖与揉额头时轮流睁开不同的眼睛", async () => {
  const { sample, eyeOpen } = await import("./src/acting.ts");
  for (const move of ["pet", "nose"]) {
    const pose = sample(1, 1.3, move, 0.5, false);
    const [left, right] = eyeOpen(pose);
    assert.ok(
      move === "pet" ? left > 0.9 && right < 0.1 : left < 0.1 && right > 0.9,
    );
  }
});
test("迎接动画被中断时，重新加载会回到已认识的伙伴", async () => {
  const { readState } = await import("./src/save.ts");
  const before = fresh();
  assert.deepEqual(readState({ ...before, selected: 1 }), before);
});
test("拖动羽毛，松手的高度决定出爪方式，微小手抖不算拖动", async () => {
  const { releaseToy } = await import("./src/game.ts");
  assert.equal(releaseToy(2, 0.2), "high");
  assert.equal(releaseToy(120, 0.35), "low");
  assert.equal(releaseToy(145, 1.28), "high");
});

test("三个伙伴的全部成长与收集记录能反复导入，不丢照片和花色", async () => {
  const { parseBackup } = await import("./src/save.ts");
  const s = fresh();
  const photo = "data:image/jpeg;base64,/9j/2Q==";
  for (let i = 0; i < 3; i++) {
    if (i) play(s, i, "welcome");
    for (const action of [
      "pet",
      "nose",
      "cheek",
      "snack",
      "high",
      "low",
      "call",
      "sleep",
      "special",
    ]) {
      play(s, i, action);
      if (["pet", "nose", "cheek"].includes(action))
        s.portraits[i + "-" + action] = photo;
    }
  }
  for (const a of ["mirror", "water", "tunnel", "box", "pair", "sun", "mail"])
    play(s, 0, a);
  for (const id of s.found) s.photos[id] = photo;
  s.fabric = 4;
  s.shots = Array(12).fill(photo);
  assert.equal(s.expressions.flat().length, 9);
  assert.equal(s.found.length, 12);
  for (let i = 0; i < 3; i++) assert.equal(rank(s, i), 3);
  assert.deepEqual(parseBackup(JSON.stringify(s)), s);
});

test("羽毛拾取与投影可往返，合批后初始视角仍在绘制预算内", async () => {
  const { stage } = await import("./src/room.ts");
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    const s = fresh();
    const vp = { clientWidth: 960, clientHeight: 600 };
    const room = stage(s, vp);
    for (const [w, h] of [
      [960, 600],
      [393, 852],
    ]) {
      vp.clientWidth = w;
      vp.clientHeight = h;
      room.resize();
      room.draw(0.5, "", 0);
      room.scene.updateMatrixWorld();
      const toy = room.scene.children.find((o) => o.userData.toy);
      const screen = toy
        .localToWorld(toy.position.clone().set(0, 0.35, 0))
        .project(room.camera);
      const x = ((screen.x + 1) * w) / 2,
        y = ((1 - screen.y) * h) / 2;
      assert.equal(room.hit(x, y), "toy");
      assert.ok(room.toyAt(x, y).y < 0.9);
      assert.ok(room.toyAt(x, h * 0.4).y > 0.9);
      let draws = 0,
        triangles = 0;
      room.scene.traverseVisible((o) => {
        if (!o.isMesh) return;
        draws++;
        triangles +=
          (o.geometry.index ?? o.geometry.attributes.position).count / 3;
      });
      assert.ok(
        draws <= 150 && triangles <= 180000,
        JSON.stringify({ draws, triangles }),
      );
    }
  } finally {
    delete globalThis.document;
  }
});
