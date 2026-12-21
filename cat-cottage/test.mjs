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
    const right = guest.getObjectByName("right-arm");
    const paw = right.children.find((o) => o.isGroup);
    assert.ok(paw, "guest paw");
    const point = paw.localToWorld(paw.position.clone().set(0, 0, 0.28));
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
        ["scratch", 0, -0.68, 0.68],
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

test("坐姿收窄头身比，洗脸时支撑爪着地、抬爪擦过眼侧", async () => {
  const { cat } = await import("./src/kitten.ts");
  const T = await import("three/webgpu");
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    for (let i = 0; i < 3; i++) {
      const c = cat(new T.Group(), i);
      const pos = (o) => o.getWorldPosition(new T.Vector3());
      c.pose(0, "", 0, false);
      assert.ok(c.head.scale.x < 0.7 && pos(c.head).y > 2.1);
      const support = pos(c.paws[0]);
      for (let k = 0; k <= 100; k++) {
        c.pose(1, "lick", k / 100, false);
        assert.ok(pos(c.paws[0]).distanceTo(support) < 0.03);
      }
      c.pose(1, "lick", 0.65, false);
      assert.ok(pos(c.paws[1]).y > pos(c.head).y);
    }
  } finally {
    delete globalThis.document;
  }
});

test("三猫舔爪、擦眼及耳边回落的接触点跟着头部转动", async () => {
  const T = await import("three/webgpu");
  const { cat } = await import("./src/kitten.ts");
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    for (let i = 0; i < 3; i++) {
      const c = cat(new T.Group(), i);
      for (const t of [0, 1.7, 5.1])
        for (const move of ["water", "lick"]) {
          for (const f of [0.44, 0.5, 0.53, 0.65, 0.7]) {
            c.pose(t, move, f, false);
            const paw = c.head.worldToLocal(
              c.paws[1].getWorldPosition(new T.Vector3()),
            );
            if (f < 0.54) {
              assert.ok(paw.distanceTo(new T.Vector3(0, -0.48, 1.02)) < 0.33);
              assert.ok(paw.z > 1.17);
            } else {
              assert.ok(paw.x > 0.42 && paw.x < 0.78);
              assert.ok(paw.y > 0 && paw.y < 0.78);
              assert.ok(
                Math.abs(
                  paw.z -
                    0.843 * Math.sqrt(1 - paw.x ** 2 - (paw.y / 0.895) ** 2) -
                    0.21,
                ) < 0.08,
              );
            }
          }
        }
    }
  } finally {
    delete globalThis.document;
  }
});

test("低头时下巴仍在方形手帐画面内", async () => {
  const { stage } = await import("./src/room.ts");
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    const s = fresh();
    s.selected = 2;
    const vp = { clientWidth: 384, clientHeight: 384 };
    const room = stage(s, vp);
    const head = room.scene.children
      .find((o) => o.userData.cat === 2)
      .getObjectByName("head");
    for (const [w, h] of [
      [384, 384],
      [960, 600],
      [393, 852],
    ]) {
      vp.clientWidth = w;
      vp.clientHeight = h;
      room.resize();
      for (const move of ["pet", "nose", "cheek"]) {
        for (const f of [0.42, 0.5, 0.58]) {
          room.draw(1.35 + f, move, f, { close: 1, x: 0, y: 0 });
          const chin = head
            .localToWorld(head.position.clone().set(0, -0.65, 0.88))
            .project(room.camera);
          assert.ok(
            (Math.abs(chin.y) * h) / Math.min(w, h) < 0.78,
            move + " " + chin.y,
          );
        }
      }
    }
  } finally {
    delete globalThis.document;
  }
});

test("眼睑遮挡角膜，眨眼不压扁眼球，短毛猫眼窝有深度", async () => {
  const T = await import("three/webgpu");
  const { cat } = await import("./src/kitten.ts");
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    const c = cat(new T.Group(), 0);
    const cornea = c.head.getObjectByName("cornea");
    assert.ok(cornea);
    const gap = () => {
      const pos = cornea.geometry.attributes.position;
      const n = cornea.geometry.parameters.widthSegments + 1;
      return Math.max(
        ...Array.from({ length: n }, (_, i) =>
          Math.abs(pos.getY(i) - pos.getY(pos.count - n + i)),
        ),
      );
    };
    c.pose(1, "", 0, false);
    const full = gap();
    assert.ok(full > 0.22);
    c.pose(1, "blink", 0.45, false);
    assert.ok(gap() < full * 0.12);
    assert.equal(cornea.scale.y, 1);
  } finally {
    delete globalThis.document;
  }
});
test("挠下巴先抬头再合眼，不重复计数或覆盖手帐", async () => {
  const { sample } = await import("./src/acting.ts");
  const s = fresh();
  play(s, 0, "pet");
  play(s, 0, "scratch");
  assert.equal(rank(s, 0), 1);
  assert.deepEqual(s.expressions[0], ["pet"]);
  for (let i = 0; i < 3; i++) {
    const pose = (f) => sample(i, 1, "scratch", f, true);
    assert.ok(pose(0.2).pitch < -0.22 && pose(0.2).eyes > 0.5);
    assert.ok(pose(0.5).eyes < 0.05 && pose(0.5).pitch < -0.35);
    assert.deepEqual(pose(1), sample(i, 1, "", 1, true));
  }
});
test("肩胸共用连续网格，移动的猫和道具在同一块地面投影", async () => {
  const { stage } = await import("./src/room.ts");
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    const room = stage(fresh(), { clientWidth: 960, clientHeight: 600 });
    room.draw(0, "", 0);
    assert.ok(room.scene.getObjectByName("oak")?.receiveShadow);
    assert.ok(
      room.scene.children.some((x) => x.isDirectionalLight && x.castShadow),
    );
    for (const c of room.scene.children.filter(
      (x) => x.userData.cat !== undefined,
    )) {
      const torso = c.getObjectByName("torso");
      assert.ok(torso?.castShadow && torso.receiveShadow);
      torso.geometry.computeBoundingBox();
      assert.ok(torso.geometry.boundingBox.max.x >= 0.61);
      assert.ok(
        c.getObjectByName("left-arm").getObjectByName("foreleg")?.castShadow,
      );
    }
  } finally {
    delete globalThis.document;
  }
});
test("全身机位在横屏、竖屏与方形手帐留出耳尖和前爪", async () => {
  const { stage } = await import("./src/room.ts");
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    const s = fresh(),
      vp = { clientWidth: 384, clientHeight: 384 };
    const room = stage(s, vp);
    for (const [w, h] of [
      [960, 600],
      [393, 852],
      [384, 384],
    ]) {
      vp.clientWidth = w;
      vp.clientHeight = h;
      room.resize();
      for (s.selected = 0; s.selected < 3; s.selected++) {
        room.draw(0.6, "", 0, { close: 1, full: 1, x: 0, y: 0 });
        room.scene.updateMatrixWorld();
        const shown = room.scene.children.filter(
          (o) => o.userData.cat !== undefined && o.visible,
        );
        assert.equal(shown.length, 1);
        const head = shown[0].getObjectByName("head");
        for (const part of ["ear", "foreleg"]) {
          const m = head.parent.getObjectByName(part);
          const pos = m.geometry.attributes.position;
          for (let j = 0; j < pos.count; j++) {
            const point = m
              .localToWorld(m.position.clone().fromBufferAttribute(pos, j))
              .project(room.camera);
            assert.ok(
              (Math.abs(point.y) * h) / Math.min(w, h) < 0.92,
              part + " " + point.y,
            );
          }
        }
      }
    }
  } finally {
    delete globalThis.document;
  }
});
test("家具阻挡直线路径，任意巡游点之间的路线都留有肩宽", async () => {
  const { route, places, clear } = await import("./src/roam.ts");
  for (const a of places)
    for (const b of places) {
      let last = a;
      const path = route(a, b);
      assert.ok(path.length > 0);
      for (const point of path) {
        assert.ok(clear(last, point, 1.21));
        last = point;
      }
      assert.deepEqual(last, b);
    }
  assert.equal(clear({ x: 6, z: 5 }, { x: 6, z: -5 }, 0.25), false);
});
test("自由巡游包括走、跑、跃上和跳下，起落完整且不会穿墙", async () => {
  const { Rover, free } = await import("./src/roam.ts");
  const c = new Rover(0, () => 0.25);
  const states = new Set();
  let highest = 0;
  for (let i = 0; i < 7200; i++) {
    c.step(1 / 60);
    states.add(c.mode);
    highest = Math.max(highest, c.y);
    if (!c.onBench && c.mode !== "jump") assert.ok(free(c, 1.21));
    assert.ok(c.y >= 0 && Number.isFinite(c.heading));
  }
  assert.ok(highest > 1.6);
  for (const mode of ["walk", "run", "jump", "rest", "perch"])
    assert.ok(states.has(mode), mode);
});
test("行走时支撑爪的世界落点固定，跑动有腾空期", async () => {
  const { foot } = await import("./src/roam.ts");
  const x = foot(0.34, 0, false),
    y = foot(0.46, 0, false);
  assert.equal(x.lift, 0);
  assert.ok(Math.abs(x.z - y.z - 0.12 * 2.34) < 1e-6);
  assert.ok(
    Array.from({ length: 100 }, (_, i) =>
      [0, 1, 2, 3].every((k) => foot(i / 100, k, true).lift > 0),
    ).some(Boolean),
  );
});
test("三只猫都能在客厅中途改道，起跳时蓄力，着地后恢复站立", async () => {
  const { Rover, bench, takeoff, distance, height } =
    await import("./src/roam.ts");
  for (let i = 0; i < 3; i++)
    for (const dt of [1 / 60, 0.115, 0.25]) {
      const c = new Rover(i);
      c.step(2.625);
      assert.ok(c.hop());
      const seen = new Set();
      for (let n = 0; n < 1800; n++) {
        c.step(dt);
        seen.add(c.mode);
        assert.ok(c.squat >= 0 && c.squat <= 1);
        if (c.busy) assert.equal(c.hop(), false);
        if (c.mode === "perch") {
          assert.equal(c.y, height);
          assert.ok(distance(c, bench) < 1e-6);
        }
        if (seen.has("perch") && c.mode === "rest") break;
      }
      assert.ok(
        seen.has("perch") &&
          seen.has("jump") &&
          seen.has("gather") &&
          seen.has("land"),
      );
      assert.equal(c.y, 0);
      assert.ok(distance(c, takeoff) < 1e-6);
    }
});
test("自由视角被客厅边界拦住，跟随恢复后可以呼唤和拍照", async () => {
  const T = await import("three/webgpu");
  const { trail } = await import("./src/trail.ts");
  const { free } = await import("./src/roam.ts");
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    const trip = trail({ oak: new T.Texture(), garden: new T.Texture() });
    trip.enter(1);
    trip.draw(0.01, 1.6);
    trip.keys.add("KeyA");
    for (let n = 0; n < 12; n++) {
      const { auto, player } = trip.draw(0.25, 1.6);
      assert.equal(auto, false);
      assert.ok(free(player, 0.28));
    }
    trip.reset();
    trip.command("follow");
    assert.ok(trip.draw(0.1, 0.46).auto);
    trip.command("call");
    trip.command("photo");
    const frame = trip.draw(0.1, 0.46);
    assert.equal(frame.auto, false);
    assert.ok(frame.take);
    assert.equal(trip.draw(0.1, 0.46).take, false);
    trip.scene.traverseVisible((o) => {
      if (o.isMesh)
        assert.ok(
          o.geometry.attributes.position.array.every(Number.isFinite),
          o.name,
        );
    });
  } finally {
    delete globalThis.document;
  }
});
test("加速经过对角小跑进入疾驰，支撑脚锁在地板上", async () => {
  const { Rover, places } = await import("./src/roam.ts");
  const c = new Rover(2);
  c.go(places[1], true);
  let contacts = 0;
  const gaits = new Set();
  for (let i = 0; i < 120; i++) {
    const prev = c.paws.map((p) => ({ ...p, z: c.z - p.z }));
    c.step(1 / 90);
    gaits.add(c.gait);
    c.paws.forEach((p, k) => {
      if (p.planted && prev[k].planted) {
        assert.ok(Math.abs(c.z - p.z - prev[k].z) < 1e-6);
        contacts++;
      }
    });
  }
  assert.ok(contacts > 100);
  assert.deepEqual([...gaits], ["walk", "trot", "gallop"]);
});
test("上跳和下跳均由前爪先着地，随后后脚跟进", async () => {
  const { Rover, takeoff } = await import("./src/roam.ts");
  const c = new Rover(1);
  Object.assign(c, takeoff);
  c.hop();
  let arrivals = 0;
  for (let i = 0; i < 600; i++) {
    const old = c.mode;
    c.step(1 / 90);
    if (old === "jump" && c.mode === "land") {
      arrivals++;
      assert.equal(c.paws[0].lift, 0);
      assert.ok(c.paws[2].lift > 0.2);
    }
    if (c.mode === "perch" && old === "land")
      assert.ok(c.paws.every((p) => p.lift === 0));
  }
  assert.equal(arrivals, 2);
});
test("同一套四足求解器能使用不同骨长和触地节奏", async () => {
  const { cat } = await import("./src/feline.ts");
  const { joint, rhythm, sample, neutral } = await import("./src/quadruped.ts");
  const larger = {
    ...cat,
    fore: 1.2,
    upper: [0.81, 0.92],
    lower: [0.98, 0.86],
    transition: [6, 8, 11, 15],
  };
  assert.equal(neutral(larger, 0).z, 1.2);
  assert.equal(rhythm(larger, 6).gait, "walk");
  assert.equal(rhythm(cat, 6).gait, "trot");
  const trot = rhythm(larger, 9);
  for (let n = 0; n < 100; n++) {
    const heights = [0, 1, 2, 3].map((k) => sample(n / 100, k, trot).lift);
    assert.ok(
      Math.abs(heights[0] - heights[3]) < 1e-6 &&
        Math.abs(heights[1] - heights[2]) < 1e-6,
    );
  }
  for (let pair = 0; pair < 2; pair++) {
    const j = joint(larger, pair, 1.4, 0);
    assert.equal(Math.sign(j.z), pair ? -1 : 1);
    assert.ok(Math.abs(Math.hypot(j.y, j.z) - larger.upper[pair]) < 0.01);
    assert.ok(Math.abs(Math.hypot(1.4 - j.y, j.z) - larger.lower[pair]) < 0.01);
  }
});
test("拐弯时支撑爪按世界坐标锁定", async () => {
  const { support } = await import("./src/quadruped.ts");
  const p = { x: 0.23, z: 0.85, lift: 0, curl: 0, planted: true };
  const angle = 0.1,
    dx = 0.04,
    dz = 0.09;
  support(p, { ...p }, dx, dz, angle, 1 / 90, true);
  assert.ok(p.planted);
  const x = p.x + dx,
    z = p.z + dz;
  assert.ok(Math.abs(x * Math.cos(angle) + z * Math.sin(angle) - 0.23) < 1e-8);
  assert.ok(Math.abs(z * Math.cos(angle) - x * Math.sin(angle) - 0.85) < 1e-8);
});
test("三猫在所有地面目的地之间冲刺，途中检查净距和连续支撑点", async () => {
  const { Rover, free, places, distance } = await import("./src/roam.ts");
  for (let id = 0; id < 3; id++)
    for (const a of places)
      for (const b of places)
        for (const dt of [1 / 90, 1 / 24, 0.115]) {
          if (a === b) continue;
          const c = Object.assign(new Rover(id), a);
          assert.ok(c.go(b, true));
          let last = [];
          for (let i = 0; i < 1000 && c.path.length; i++) {
            c.step(dt);
            assert.ok(free(c, 1.21));
            const cos = Math.cos(c.heading),
              sin = Math.sin(c.heading);
            last = c.paws.map((p, k) => {
              const contact = {
                x: c.x + p.x * cos + p.z * sin,
                z: c.z - p.x * sin + p.z * cos,
                planted: p.planted,
              };
              assert.ok(Number.isFinite(contact.x + contact.z + p.lift));
              // Only adjacent solver ticks can prove there was no intervening swing.
              if (dt === 1 / 90 && p.planted && last[k]?.planted)
                assert.ok(distance(contact, last[k]) < 1e-8);
              return contact;
            });
          }
          assert.ok(distance(c, b) < 1e-5);
        }
});
test("大客厅四边可达，家具和外墙限制玩家与猫", async () => {
  const { free, route, places, solids } = await import("./src/roam.ts");
  for (const p of [
    { x: -19, z: 1 },
    { x: 18, z: 9 },
    { x: -10, z: -16 },
    { x: 2, z: 16 },
  ]) {
    assert.ok(free(p, 1.25));
    assert.ok(route(places[0], p).length);
  }
  assert.ok(!free({ x: 23, z: 0 }));
  for (const solid of solids) assert.ok(!free(solid));
});
test("休息动作可以被呼唤打断，上榻时不能强切", async () => {
  const { Rover, places, takeoff } = await import("./src/roam.ts");
  const c = new Rover(1);
  for (const action of ["sit", "groom", "sleep"]) {
    c.relax(action);
    c.step(1);
    assert.equal(c.activity, action);
    assert.ok(c.go(places[1], true));
    assert.equal(c.activity, "idle");
  }
  Object.assign(c, takeoff);
  c.hop();
  c.step(0.1);
  assert.ok(c.busy);
  c.relax("sleep");
  assert.equal(c.activity, "idle");
});
test("旧存档补齐客厅猫册，照片记录和品种选择可迁移", async () => {
  const { readState, parseBackup } = await import("./src/save.ts");
  const old = fresh();
  delete old.breeds;
  delete old.collected;
  const s = readState(old);
  assert.deepEqual(s.breeds, [0, 3, 2]);
  assert.deepEqual(s.collected, []);
  s.collected = [0, 4];
  s.breeds[1] = 4;
  assert.deepEqual(parseBackup(JSON.stringify(s)), s);
  for (const collected of [[0, 0], [5], [-1], ["cat"]])
    assert.throws(() => readState({ ...s, collected }));
  assert.throws(() => readState({ ...s, breeds: [1, 2, 9] }));
});
test("五款 GLB 的近远层正确，原生关节在步态与起落阶段都有效", async () => {
  const { readFileSync } = await import("node:fs");
  const { makeAnimalMotion, makeSurface } = await import("animajs");
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  const { breeds, motion } = await import("./src/companions.ts");
  delete globalThis.document;
  const { Rover, places } = await import("./src/roam.ts");
  assert.equal(new Set(breeds.map(([k]) => k)).size, 5);
  for (const [key] of breeds) {
    const file = readFileSync(
      new URL("./public/sculpts/" + key + ".glb", import.meta.url),
    );
    assert.equal(file.toString("ascii", 0, 4), "glTF");
    const { scenes } = JSON.parse(
      file.toString("utf8", 20, 20 + file.readUInt32LE(12)),
    );
    assert.deepEqual(
      scenes.map((s) => [s.extras.key, s.extras.lod]),
      [
        [key, 0],
        [key, 1],
      ],
    );
    const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
    const { animalLibrary } = await import("animajs");
    // Node tests decode the skeleton and geometry. Chromium checks the texture.
    globalThis.self = globalThis;
    globalThis.createImageBitmap = async () => ({
      width: 1,
      height: 1,
      close() {},
    });
    let model;
    try {
      const parsed = await new GLTFLoader().parseAsync(
        file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
        "",
      );
      model = animalLibrary(
        { scenes: [parsed.scenes[0]] },
        { scenes: [parsed.scenes[1]] },
      ).get(key);
    } finally {
      delete globalThis.createImageBitmap;
      delete globalThis.self;
    }
    assert.ok(model.distant);
    const sample = makeAnimalMotion({
      model,
      ground: makeSurface(),
      path: (t, out) => out.set(t * 0.53, 0),
    });
    const c = new Rover(2);
    c.go(places[1], true);
    const gaits = new Set(["groom", "sleep", "jump", "sit", "idle"]);
    for (let j = 0; j < 60; j++) {
      c.step(1 / 90);
      gaits.add(motion(c));
    }
    assert.ok(gaits.has("walk") && gaits.has("trot") && gaits.has("run"));
    for (const gait of gaits)
      for (const f of [-0.4, 0, 0.25, 0.5, 0.75, 1, 1.4]) {
        const pose = sample({
          seconds: 2 + f,
          gait,
          jumpPhase: f,
          jumpSeconds: 0.39,
        });
        assert.equal(pose.skin.length, model.anchors.skin);
        for (const m of pose.skin)
          assert.ok(
            m.elements.every(Number.isFinite) && m.determinant() > 0,
            key + gait,
          );
      }
  }
});
test("无人操作能完成四种探索并从两层猫树安全原路返回", async () => {
  const { Rover, free } = await import("./src/roam.ts");
  for (const dt of [1 / 90, 0.115, 0.25]) {
    const c = new Rover(2, () => 0.24),
      seen = new Set(),
      levels = [];
    let height = 0;
    for (let i = 0; i < 160 / dt; i++) {
      c.step(dt);
      if (c.mode === "perch") {
        seen.add(c.spot);
        if (c.spot === "tree" && height !== c.level) {
          levels.push(c.level);
          height = c.level;
        }
      }
      if (c.spot === "tree" && !c.onBench && !c.busy && height) {
        levels.push(0);
        height = 0;
      }
      if (c.crossing && Math.abs(c.z + 6) < 0.5) {
        assert.equal(c.x, 4.6);
        assert.ok(c.speed < 4.4);
        seen.add("table");
      }
      if (c.spot === "sun" && c.activity === "sleep") seen.add("sun");
      if (!c.busy && !c.onBench) assert.ok(free(c, 1.21));
    }
    for (const key of ["sofa", "tree", "table", "sun"])
      assert.ok(seen.has(key), key);
    assert.deepEqual(levels.slice(0, 4), [1, 2, 1, 0]);
  }
});
test("沙发或猫树上改道先下地，桌下不能横穿桌腿", async () => {
  const { Rover, places, distance } = await import("./src/roam.ts");
  for (const spot of ["sofa", "tree", "table", "sun"]) {
    const c = new Rover(0);
    assert.ok(c.visit(spot));
    for (let j = 0; j < 400; j++) {
      c.step(0.05);
      if (
        spot === "table"
          ? c.crossing
          : spot === "sun"
            ? c.activity === "sleep"
            : c.mode === "perch" && c.level === (spot === "tree" ? 2 : 1)
      )
        break;
    }
    if (spot === "table") {
      assert.ok(c.crossing);
      assert.equal(c.go(places[1], true), false);
      while (c.crossing) c.step(0.05);
    } else if (spot !== "sun") assert.ok(c.onBench);
    assert.ok(c.go(places[1], true));
    for (let j = 0; j < 400 && distance(c, places[1]) > 0.01; j++) c.step(0.05);
    assert.ok(distance(c, places[1]) < 0.01);
    assert.equal(c.y, 0);
  }
});
test("居民按栖息地分开，同类第三款入住时分庄，重复登记报错", async () => {
  const { allocate } = await import("./src/estates.ts");
  const animals = ["deer", "hare", "cat", "cat", "bird"].map((family, i) => ({
    family,
    key: String(i),
    habitat: i === 4 ? "air" : "garden",
  }));
  const before = allocate(animals);
  assert.equal(before.length, 2);
  assert.equal(before[0].residents.length, 4);
  const after = allocate(animals.concat({ ...animals[2], key: "5" }));
  assert.equal(after.length, 3);
  assert.deepEqual(
    after.find((l) => !l.shared).residents.map((a) => a.key),
    ["2", "3", "5"],
  );
  assert.throws(() => allocate([...animals, animals[0]]));
});
test("真实骨架在变速时锁定支撑脚，换步后释放落点", async () => {
  const { readFileSync } = await import("node:fs");
  const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
  const { animalLibrary, makeAnimalMotion } = await import("animajs");
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  const { contactPath, breeds } = await import("./src/companions.ts");
  delete globalThis.document;
  const { Rover } = await import("./src/roam.ts");
  globalThis.self = globalThis;
  globalThis.createImageBitmap = async () => ({
    width: 1,
    height: 1,
    close() {},
  });
  try {
    for (const [key, , scale] of breeds) {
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
        const path = contactPath(scale);
        const sample = makeAnimalMotion({
          model,
          path: lock ? path : (t, out) => path(t, out),
        });
        const c = new Rover(0);
        c.x = c.z = 0;
        c.heading = Math.PI / 2;
        let last = [],
          error = 0,
          contacts = 0;
        for (let j = 0; j < 270; j++) {
          c.time += 1 / 90;
          c.speed = 3.1 + 1.18 * Math.sin(9 * c.time);
          const stride = 2.34 + 0.38 * Math.sin(7 * c.time);
          c.phase = (c.phase + c.speed / 90 / stride) % 1;
          c.heading += 0.012;
          c.x += (Math.sin(c.heading) * c.speed) / 90;
          c.z += (Math.cos(c.heading) * c.speed) / 90;
          path.update(c, "walk");
          const pose = sample({
            seconds: c.time,
            gait: "walk",
            strideWeight: 1,
            stridePhase: c.phase,
            strideSeconds: stride / c.speed,
          });
          last = pose.paws.map(({ toe, planted }, i) => {
            if (planted && last[i]) {
              error += last[i].distanceTo(toe) * scale;
              contacts++;
            }
            return planted ? toe.clone() : null;
          });
        }
        assert.ok(contacts > 450);
        return error / contacts;
      }
      const plain = slip(false),
        fixed = slip(true);
      console.log(key, plain.toFixed(6), fixed.toFixed(6));
      assert.ok(fixed < plain * 0.4);
    }
  } finally {
    delete globalThis.self;
    delete globalThis.createImageBitmap;
  }
});
test("村道通往两院，绕开喷泉、篱笆和动物", async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  const { passable, estate, meadow } = await import("./src/village.ts");
  delete globalThis.document;
  const { Yard } = await import("./src/meadow.ts");
  const yard = new Yard();
  for (let i = 0; i < 160; i++) {
    yard.step(0.1);
    for (const a of [yard.deer, yard.hare])
      assert.ok(!passable(a.x, a.z, yard));
  }
  assert.equal(estate.residents.length, 5);
  assert.deepEqual(
    meadow.residents.map((r) => r.key),
    ["roe-fawn", "brown-hare"],
  );
  for (const x of [-10, 10])
    for (let z = 1; z <= 12; z += 0.1) assert.ok(passable(x, z));
  for (const [x, z] of [
    [0, 7],

    [4, 5.58],
    [18, 6],
    [2.61, 6.6],
  ])
    assert.ok(!passable(x, z));
});
