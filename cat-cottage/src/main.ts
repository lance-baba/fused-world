import "./style.css";
import { WebGPURenderer } from "three/webgpu";
import { stage } from "./room";
import {
  fresh,
  plan,
  finish,
  returnHome,
  titles,
  clues,
  fabrics,
  rank,
  stages,
  type State,
} from "./game";

const el = (id: string) => document.getElementById(id)!;
const canvas = document.querySelector("canvas")!;
const panel = el("panel") as HTMLDialogElement;
const doc = document.body.dataset;
const icon = (id: string) =>
  '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
const portrait = (i: number) =>
  '<svg aria-hidden="true" style="color:' +
  ["#ffac51", "#6a5a58", "#a8a39a"][i] +
  '"><use href="#portrait"/></svg>';
const esc = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
let s = fresh(),
  db: IDBDatabase | undefined;
async function restore() {
  db = await new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("cat-cottage", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("home");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  });
  const old = await new Promise<State>((resolve, reject) => {
    const req = db!.transaction("home").objectStore("home").get("v1");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  if (old?.version === 1) s = { ...s, ...old };
  returnHome(s, Date.now());
}
function save() {
  if (!db) return;
  s.last = Math.max(s.last, Date.now());
  const tx = db.transaction("home", "readwrite");
  tx.onabort = () => {
    if (s.shots.length || Object.keys(s.photos).length) {
      const retry = db!.transaction("home", "readwrite");
      retry.objectStore("home").put({ ...s, photos: {}, shots: [] }, "v1");
      retry.oncomplete = () => say("空间不足，仅保存了猫册进度");
      retry.onabort = () => say("存档写入失败，请导出备份");
    } else say("存档写入失败，请导出备份");
  };
  tx.objectStore("home").put(s, "v1");
}
function backup() {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(s)], { type: "application/json" }),
  );
  link.download = "猫猫又忘了.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
let audio: AudioContext | undefined;
function sound(note = 550) {
  if (!s.sound || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime;
  o.frequency.setValueAtTime(note, t);
  o.frequency.exponentialRampToValueAtTime(note * 1.32, t + 0.14);
  g.gain.setValueAtTime(0.001, t);
  g.gain.exponentialRampToValueAtTime(0.055, t + 0.025);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.31);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(t + 0.35);
}
let action: ReturnType<typeof plan> | undefined,
  elapsed = 0,
  clock = 0,
  idle = 0,
  photo = "",
  timer = 0;
function say(message: string, ms = 4700) {
  clearTimeout(timer);
  el("tip").textContent = message;
  if (ms) timer = window.setTimeout(() => (el("tip").textContent = ""), ms);
}
function hud() {
  const i = s.selected,
    r = rank(s, i);
  el("cat").innerHTML =
    portrait(i) +
    "<div>" +
    esc(s.names[i]) +
    "<small><b>" +
    "♥".repeat(r) +
    "</b>" +
    "♥".repeat(3 - r) +
    "</small></div>";
  el("album").innerHTML =
    icon("book") + "猫册 <span>" + s.found.length + " / 12</span>";
  doc.playing = action ? "yes" : "no";
}
function play(a: string, i = s.selected) {
  if (action) {
    say("等它做完这个动作吧", 1700);
    return;
  }
  const e = plan(s, i, a);
  if (e.hint) {
    panel.close();
    say(e.hint);
    return;
  }
  panel.close();
  action = e;
  elapsed = 0;
  idle = 0;
  photo = "";
  s.selected = e.cat;
  sound(416);
  hud();
  say(a === "welcome" ? "有新朋友来啦！" : e.line.split(" → ")[0] + "…", 0);
}
function complete() {
  const e = action!,
    isNew = e.id >= 0 && !s.found.includes(e.id);
  const before = rank(s, e.cat);
  finish(s, e);
  if (isNew && photo) s.photos[e.id] = photo;
  const bonus =
    isNew && s.found.length % 3 === 0
      ? " · 新花色 " + fabrics[s.found.length / 3]
      : "";
  const stat = rank(s, e.cat) > before ? " · " + stages[rank(s, e.cat)] : "";
  const intro = isNew && e.id === 0 && s.found.length === 1;
  say(
    (isNew ? "✦ 新发现「" + titles[e.id] + "」" : e.line) +
      stat +
      bonus +
      (intro ? "　打开猫册看看吧" : ""),
  );
  action = undefined;
  photo = "";
  idle = 0;
  save();
  hud();
  sound(isNew ? 810 : 605);
}
function show(title: string, html: string, symbol = "pet") {
  panel.innerHTML =
    "<h2>" +
    icon(symbol) +
    esc(title) +
    '<button data-do="close" aria-label="关闭">×</button></h2>' +
    html;
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}
const button = (a: string, t: string, cls = "") =>
  '<button class="' + cls + '" data-do="' + a + '">' + t + "</button>";
const grid = (items: string[][]) =>
  '<div class="grid">' +
  items.map(([a, t, cls]) => button(a, t, cls)).join("") +
  "</div>";
function pets() {
  show(
    "小屋伙伴",
    s.names
      .map((n, i) =>
        button(
          "choose" + i,
          portrait(i) +
            "<div>" +
            esc(n) +
            "<small>" +
            (s.met[i]
              ? stages[rank(s, i)]
              : i === 1
                ? "拨羽毛到门边，邀请墨点"
                : "放下纸箱，等栗子出来") +
            "</small></div><i>" +
            (s.met[i] ? (i === s.selected ? "陪伴中" : "换猫") : "邀请") +
            "</i>",
          "row",
        ),
      )
      .join("") +
      "<p>两种不同的互动就能成为熟客。熟客在毯子上睡过一觉就会安家，之后可以改小名和解锁专属动作。</p>" +
      button("rename", "给安家的猫取小名") +
      button("diary", "离线手记"),
  );
}
function book() {
  show(
    "猫册 · " + s.found.length + " / 12",
    button("shots", "我的照片（" + s.shots.length + "）") +
      '<p>点开照片看它刚才在想什么。每发现 3 件趣事，就能换一款地毯。</p><div class="grid">' +
      titles
        .map((name, i) =>
          button(
            "note" + i,
            s.found.includes(i)
              ? (s.photos[i] ? '<img alt="" src="' + s.photos[i] + '">' : "") +
                  name
              : "？　线索 " + (i + 1),
            s.found.includes(i) ? "" : "muted",
          ),
        )
        .join("") +
      "</div>",
    "book",
  );
}
function openNote(i: number) {
  const found = s.found.includes(i);
  show(
    found ? titles[i] : "待发现 · " + (i + 1),
    (s.photos[i] ? '<img alt="发现瞬间" src="' + s.photos[i] + '">' : "") +
      s.notes[i].map((n) => "<p>" + esc(n) + "</p>").join("") +
      "<p>小提示　" +
      clues[i] +
      "</p>" +
      button("album", "翻回猫册"),
    "book",
  );
}
const snap = (width: number) => {
  const c = document.createElement("canvas");
  c.width = Math.min(width, canvas.width);
  c.height = (c.width * canvas.height) / canvas.width;
  c.getContext("2d")!.drawImage(canvas, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.87);
};
function settings() {
  show(
    "小屋设置",
    button("sound", "音效　" + (s.sound ? "开" : "关")) +
      button("calm", "减少动态　" + (s.calm ? "开" : "关")) +
      button("export", "导出存档") +
      "<p>猫猫又忘了 · v0.1.0 · " +
      doc.backend +
      "<br>" +
      (db
        ? "进度自动保存在此浏览器。"
        : "无法使用本地存储，本次进度仅在当前页面有效。") +
      ' 离开不会减少亲密度。</p><a href="?backend=' +
      (doc.backend === "webgpu" ? "webgl2" : "webgpu") +
      '">切换到 ' +
      (doc.backend === "webgpu" ? "WebGL 2 兼容模式" : "WebGPU 优先模式") +
      "</a>",
    "gear",
  );
}
function menu(a: string) {
  idle = 0;
  if (a === "close") {
    panel.close();
    return;
  }
  if (a === "album") return book();
  if (a.startsWith("note")) return openNote(+a.slice(4));
  if (a === "settings") return settings();
  if (a === "sound" || a === "calm") {
    s[a] = !s[a];
    save();
    settings();
    return;
  }
  if (a === "export") return backup();
  if (a === "diary")
    return show(
      "离线手记",
      "<p>" +
        (s.diary.map(esc).join("<br>") ||
          "离开小屋一会儿，回来看看猫咪们做了什么。") +
        "</p>" +
        button("cat", "返回"),
    );
  if (a === "shots")
    return show(
      "我的照片",
      s.shots.length
        ? '<div class="grid">' +
            s.shots
              .map((src, i) =>
                button("pic" + i, '<img alt="照片" src="' + src + '">查看'),
              )
              .join("") +
            "</div>"
        : "<p>按下拍照按钮，留下喜欢的瞬间吧。</p>",
      "photo",
    );
  if (a.startsWith("pic")) {
    const src = s.shots[+a.slice(3)];
    return show(
      "留住这一刻",
      '<img alt="小屋照片" src="' +
        src +
        '"><a download="猫猫又忘了.jpg" href="' +
        src +
        '">保存到设备</a><p>小屋会保留最近 12 张照片。</p>' +
        button("shots", "我的照片"),
      "photo",
    );
  }
  if (a === "photo" || a === "back" || a === "snap") {
    const on = a === "photo";
    el("hud").hidden = on;
    el("finder").hidden = !on;
    if (a === "snap") {
      shutter = true;
      sound(980);
    }
    return;
  }
  if (action) {
    say("等它做完这个动作吧", 1600);
    return;
  }
  if (a === "cat") return pets();
  if (a.startsWith("choose")) {
    const i = +a.slice(6);
    if (!s.met[i]) return play("welcome", i);
    s.selected = i;
    panel.close();
    hud();
    save();
    say(s.names[i] + "，过来玩吧！");
    return;
  }
  if (a === "rename") {
    if (rank(s, s.selected) < 3)
      return show(
        "先让它安家",
        "<p>选中安家的猫咪后，就可以给它取小名了。</p>" +
          button("cat", "看看伙伴"),
      );
    return show(
      "取个小名",
      '<input id="nickname" maxlength="6" aria-label="小名" placeholder="最多 6 个字">' +
        button("confirm", "确定"),
    );
  }
  if (a === "confirm") {
    const name = (el("nickname") as HTMLInputElement).value.trim();
    if (name) s.names[s.selected] = name;
    save();
    hud();
    pets();
    return;
  }
  if (a === "play")
    return show(
      "陪 " + s.names[s.selected] + " 玩",
      grid([
        ["high", "高抛羽毛", "primary"],
        ["low", "贴地滑动"],
        ["call", "叫名字"],
        ["blink", "慢眨眼"],
        ["special", "伸出手"],
        ["sleep", "毯上小睡"],
      ]) + "<p>同一片羽毛，换只猫、换个高度，也许结果就不同了。</p>",
      "play",
    );
  if (a === "decor")
    return show(
      "布置小屋",
      grid([
        ["mirror", "摆面镜子"],
        ["water", "放水碗"],
        ["tunnel", "搭毯子洞"],
        ["box", s.decor === "box" ? "翻成浅盖" : "摆纸箱"],
        ["pair", "双坐垫"],
        ["sun", "窗边毯子"],
        ["mail", "窗边纸箱"],
        ["clear", "收起摆件"],
      ]) +
        "<p>地毯花色 · 每三件趣事解锁一款</p>" +
        grid(
          fabrics.map((n, i) => [
            "fabric" + i,
            i * 3 > s.found.length ? n + " · " + 3 * i + " 件" : n,
            i === s.fabric ? "primary" : i * 3 > s.found.length ? "muted" : "",
          ]),
        ),
      "decor",
    );
  if (a === "clear") {
    s.decor = "";
    save();
    panel.close();
    return;
  }
  if (a.startsWith("fabric")) {
    if (+a.slice(6) * 3 > s.found.length) return;
    s.fabric = +a.slice(6);
    save();
    panel.close();
    return;
  }
  play(a);
}
let shutter = false;
function wire(hit: ReturnType<typeof stage>["hit"]) {
  document.querySelector("nav")!.innerHTML = [
    ["decor", "布置"],
    ["play", "陪玩"],
    ["pet", "摸摸"],
    ["photo", "拍照"],
  ]
    .map(([a, t]) => button(a, icon(a) + t))
    .join("");
  for (const id of ["cat", "album", "settings", "back", "snap"])
    el(id).dataset.do = id;
  el("settings").innerHTML = icon("gear");
  panel.addEventListener("click", (e) => {
    const r = panel.getBoundingClientRect();
    if (
      e.target === panel &&
      (e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom)
    )
      panel.close();
  });
  document.addEventListener("click", (e) => {
    const target = (e.target as Element).closest("button");
    if (target?.dataset.do) {
      sound();
      menu(target.dataset.do);
    }
    if (e.target === canvas) {
      const obj = hit(e.clientX, e.clientY);
      if (obj === "toy") play("high");
      else if (typeof obj === "number")
        play(
          !s.met[obj] ? "welcome" : obj === s.selected ? "pet" : "call",
          obj,
        );
      else menu("play");
    }
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !el("finder").hidden) menu("back");
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) save();
    else {
      returnHome(s, Date.now());
      idle = 0;
    }
  });
}
function fail() {
  el("loading").hidden = true;
  show(
    "小屋渲染中断",
    '<p>请在支持 WebGPU 或 WebGL 2 的浏览器中打开。</p><a href="?">重试</a><br><a href="?backend=webgl2">使用兼容模式</a><br>' +
      button("export", "导出存档"),
  );
  panel.querySelector("button")!.hidden = true;
  panel.oncancel = (e) => e.preventDefault();
}
async function start() {
  try {
    await restore();
  } catch {
    db = undefined;
  }
  const room = stage(s, canvas);
  wire(room.hit);
  const renderer = new WebGPURenderer({
    canvas,
    antialias: true,
    alpha: false,
    forceWebGL:
      new URLSearchParams(location.search).get("backend") === "webgl2",
  });
  await renderer.init();
  renderer.onDeviceLost = () => {
    void renderer.setAnimationLoop(null);
    fail();
  };
  let quality = 1,
    slow = 0;
  function size() {
    renderer.setPixelRatio(
      quality *
        Math.min(
          1.75,
          devicePixelRatio,
          Math.sqrt(2100000 / (innerWidth * innerHeight)),
        ),
    );
    renderer.setSize(innerWidth, innerHeight, false);
    room.resize();
  }
  size();
  window.addEventListener("resize", size);
  let last = performance.now();
  function frame() {
    const now = performance.now(),
      dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (document.hidden || panel.open) return;
    if (dt > 0.042) slow++;
    else slow = Math.max(0, slow - 2);
    if (slow >= 45 && quality > 0.68) {
      quality -= 0.17;
      slow = 0;
      size();
    }
    clock += dt;
    if (
      !action &&
      el("finder").hidden &&
      (idle += dt) > (s.found.length ? 40 : 15)
    ) {
      if (!s.calm && !s.found.length) play("high");
      idle = 0;
    }
    const f = action
      ? Math.min(1, (elapsed += dt) / (action.move === "welcome" ? 1.6 : 3.6))
      : 0;
    const daydream = !s.calm && idle > 26 && idle < 30 && s.found.length > 0;
    room.draw(
      clock,
      action?.move || (daydream ? ["lick", "blink", "pet"][s.selected] : ""),
      daydream ? (idle - 26) / 4 : f,
    );
    renderer.render(room.scene, room.camera);
    if (!doc.backend) {
      doc.backend = "isWebGPUBackend" in renderer.backend ? "webgpu" : "webgl2";
      const info = renderer.info.render;
      doc.stats = info.drawCalls + " draws, " + info.triangles + " triangles";
      el("loading").hidden = true;
      el("hud").hidden = false;
      hud();
      say(
        !db
          ? "本地存储不可用，记得导出进度"
          : !s.found.length
            ? "试试点一下羽毛，看看年糕会做什么？"
            : "欢迎回来，" + s.names[s.selected] + "在等你",
      );
    }
    if (
      action &&
      action.id >= 0 &&
      f >= 0.47 &&
      !photo &&
      !s.found.includes(action.id)
    )
      photo = snap(480);
    if (f === 1) complete();
    if (shutter) {
      shutter = false;
      s.shots = [snap(1440), ...s.shots].slice(0, 12);
      save();
      menu("pic0");
    }
  }
  frame();
  await renderer.setAnimationLoop(frame);
}
start().catch((e) => {
  console.error(e);
  fail();
});
