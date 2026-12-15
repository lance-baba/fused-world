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
