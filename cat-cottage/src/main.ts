import { soundtrack } from "./music.ts";
import {
  language,
  localizePage,
  isDefaultName,
  selectLanguage,
  translate,
  writeText,
  markup,
} from "./locale.ts";
import {
  Bloom,
  achievements,
  celebrate,
  chapters,
  dateKey,
  games as rounds,
  palette,
} from "./bloom.ts";
import { blossom, keepsake } from "./blossom.ts";
import "./blossom.css";
import { habitats, foods, strokes, type Care } from "./instinct.ts";
import { shifts, clock as townClock, DAY } from "./shifts.ts";
import { field } from "./field.ts";
import { names as animalNames, type Place } from "./pasture.ts";
import {
  collect,
  earned,
  journalPage,
  stamps,
  fieldStamp,
  postcard,
} from "./journal.ts";
import { games } from "./household.ts";
import { village, address, estate, meadow, type View } from "./village";
import { breeds } from "./companions";
import { trail } from "./trail";
import { loadHouse } from "./house";
import { loadCoat } from "./coat";
import "./style.css";
import "./language.css";
import { duration, profiles, touches } from "./acting";
import { readState, parseBackup, fileLimit } from "./save";
import { daydreams } from "./daydream.ts";
import { laboratory } from "./lab.ts";
import "./lab.css";
import { version } from "../package.json";

import {
  wards,
  closest,
  distanceTo,
  elevation,
  help,
  tasks,
} from "./valley.ts";
import { Vector3, WebGPURenderer } from "three/webgpu";
import { stage, loadInterior } from "./room";
import {
  fresh,
  releaseToy,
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
const catName = (name: string) =>
  isDefaultName(name)
    ? esc(name)
    : '<bdi translate="no">' + esc(name) + "</bdi>";
function noteText(note: string) {
  const separator = note.indexOf(" · ");
  return separator < 0
    ? esc(note)
    : catName(note.slice(0, separator)) + esc(note.slice(separator));
}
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
  if (old !== undefined) s = readState(old);
  returnHome(s, Date.now());
}
function save() {
  if (!db || importing) return;
  s.last = Math.max(s.last, Date.now());
  const tx = db.transaction("home", "readwrite");
  tx.onabort = () => {
    if (
      s.shots.length ||
      Object.keys(s.memories).length ||
      Object.keys(s.photos).length ||
      Object.keys(s.portraits).length ||
      Object.keys(s.bloom.photos).length
    ) {
      const retry = db!.transaction("home", "readwrite");
      retry.objectStore("home").put(
        {
          ...s,
          bloom: { ...s.bloom, photos: {} },
          photos: {},
          portraits: {},
          shots: [],
          memories: {},
        },
        "v1",
      );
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
  link.download = translate("猫猫又忘了.json");
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
let pending: State | undefined;
let importing = false;
function replaceHome(next: State) {
  const apply = () => {
    Object.assign(s, next);
    unlock();
    syncAudio();
    importing = false;
    panel.oncancel = null;
    closeUp = false;
    panel.close();
    hud();
    say(db ? "小屋搬过来啦！" : "已在当前页面载入，本地存储不可用");
  };
  if (!db) return apply();
  // Do not announce a successful replacement before the write commits.
  // An aborted transaction leaves the current home and its photos intact.
  importing = true;
  panel.oncancel = (e) => e.preventDefault();
  show("正在导入", "<p>正在保存猫咪和照片…</p>");
  panel.querySelector("button")!.hidden = true;
  function failed() {
    importing = false;
    panel.oncancel = null;
    show(
      "未能导入",
      "<p>无法保存新存档。原来的小屋已保留，请检查存储空间。</p>" +
        button("settings", "返回设置"),
    );
  }
  try {
    next.last = Math.max(next.last, Date.now());
    const tx = db.transaction("home", "readwrite");
    tx.oncomplete = apply;
    tx.onabort = failed;
    tx.objectStore("home").put(next, "v1");
  } catch {
    failed();
  }
}
function pickBackup() {
  const picker = document.createElement("input");
  picker.type = "file";
  picker.accept = ".json,application/json";
  picker.onchange = async () => {
    const file = picker.files?.[0];
    if (!file) return;
    try {
      if (file.size > fileLimit) throw Error();
      pending = parseBackup(await file.text());
      show(
        "导入小屋",
        "<p>" +
          pending.names.map(catName).join(" · ") +
          "<br>已发现 " +
          pending.found.length +
          " 件趣事，保存了 " +
          pending.shots.length +
          " 张照片。</p><p>确认后将替换这里的进度。可以先备份当前小屋。</p>" +
          button("export", "备份当前存档") +
          button("replace", "确认替换", "primary") +
          button("cancel", "取消"),
      );
    } catch {
      pending = undefined;
      show(
        "没有导入",
        "<p>文件内容或版本不符合要求。请选择小屋导出的 JSON 文件，最大 32 MB。原进度没有改变。</p>" +
          button("settings", "返回设置"),
      );
    }
  };
  picker.click();
}

let audio: AudioContext | undefined;
let mix: ReturnType<typeof soundtrack> | undefined;
function syncAudio() {
  mix?.sync(s.music, s.sound, document.hidden);
}
function unlock() {
  if (!window.AudioContext || document.hidden || !(s.sound || s.music)) return;
  if (!audio) {
    try {
      audio = new AudioContext();
      mix = soundtrack(audio);
      syncAudio();
    } catch {
      return;
    }
  }
  if (audio.state === "suspended") void audio.resume().catch(() => {});
}
function sound(note = 550) {
  if (!s.sound || !audio || !mix) return;
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime;
  o.frequency.setValueAtTime(note, t);
  o.frequency.exponentialRampToValueAtTime(note * 1.32, t + 0.14);
  g.gain.setValueAtTime(0.001, t);
  g.gain.exponentialRampToValueAtTime(0.055, t + 0.025);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.31);
  o.connect(g).connect(mix.fx);
  o.start();
  o.stop(t + 0.35);
}
function voice(cat: number, soft: boolean) {
  if (!s.sound || !audio) return;
  const context = audio;
  const start = context.currentTime;
  const gain = context.createGain();
  const osc = context.createOscillator();
  const end = soft ? 1.65 : 0.61;
  const pitch = [462, 570, 510][cat];
  osc.type = soft ? "triangle" : "sine";
  if (soft) {
    osc.frequency.value = 76 + 6 * cat;
    for (let i = 0; i < 43; i++) {
      const beat = i / 27;
      gain.gain.setValueAtTime(0.015, start + beat);
      gain.gain.linearRampToValueAtTime(
        0.019 + 0.078 * Math.sin((beat / end) * Math.PI),
        start + beat + 0.019,
      );
    }
  } else {
    osc.setPeriodicWave(
      context.createPeriodicWave(
        new Float32Array(5),
        Float32Array.from([0, 0.68, 0.19, 0.12, 0.04]),
      ),
    );
    osc.frequency.setValueAtTime(pitch * 0.73, start);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.13, start + 0.15);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.7, start + end);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.068, start + 0.108);
  }
  gain.gain.exponentialRampToValueAtTime(0.0001, start + end);
  osc.connect(gain).connect(mix!.fx);
  osc.start();
  osc.stop(start + end + 0.01);
}
let fullBody = false,
  framing = 0,
  closeUp = false,
  zoom = 0,
  lookX = 0,
  lookY = 0,
  aimX = 0,
  aimY = 0,
  attention = 0;
let action: ReturnType<typeof plan> | undefined,
  elapsed = 0,
  clock = 0,
  idle = 0,
  photo = "",
  timer = 0;
function say(message: string, ms = 4700) {
  clearTimeout(timer);
  writeText(el("tip"), message);
  if (ms) timer = window.setTimeout(() => writeText(el("tip"), ""), ms);
}
function hud() {
  const i = s.selected,
    r = rank(s, i);
  markup(
    el("cat"),
    portrait(i) +
      "<div>" +
      catName(s.names[i]) +
      "<small><b>" +
      "♥".repeat(r) +
      "</b>" +
      "♥".repeat(3 - r) +
      "</small></div>",
  );
  markup(
    el("album"),
    icon("book") + "猫册 <span>" + s.found.length + " / 12</span>",
  );
  doc.playing = action ? "yes" : "no";
  if (!closeUp) fullBody = false;
  writeText(el("frame"), fullBody ? "看近景" : "看全身");
  doc.view = closeUp ? "portrait" : "room";
  el("react").hidden = !closeUp;
  document.querySelector("nav")!.hidden = closeUp;
  writeText(el("faceCount"), s.expressions.flat().length + " / 9");
  el("actions")
    .querySelectorAll("button")
    .forEach((btn, j) =>
      btn.classList.toggle("known", s.expressions[i].includes(touches[j])),
    );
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
  if (e.move === "scratch" || touches.some((v) => v === e.move)) closeUp = true;
  else if (e.move !== "snack") closeUp = false;
  panel.close();
  action = e;
  elapsed = 0;
  idle = 0;
  photo = "";
  s.selected = e.cat;
  sound(416);
  if (touches.some((v) => v === a) || a === "scratch" || a === "chin")
    voice(e.cat, true);
  if (a === "welcome" || a === "call") voice(e.cat, false);
  hud();
  say(a === "welcome" ? "有新朋友来啦！" : e.line.split(" → ")[0] + "…", 0);
}
function complete() {
  const e = action!,
    isNew = e.id >= 0 && !s.found.includes(e.id);
  const before = rank(s, e.cat);
  const face = touches.some((t) => t === e.move);
  const discovered = face && !s.expressions[e.cat].includes(e.move);
  finish(s, e);
  if (face && photo) s.portraits[e.cat + "-" + e.move] = photo;
  if (isNew && photo) s.photos[e.id] = photo;
  const bonus =
    isNew && s.found.length % 3 === 0
      ? " · 新花色 " + fabrics[s.found.length / 3]
      : "";
  const stat = rank(s, e.cat) > before ? " · " + stages[rank(s, e.cat)] : "";
  const intro = isNew && e.id === 0 && s.found.length === 1;
  say(
    (discovered
      ? "收到了新表情 · " + e.line.split(" → ").at(-1)
      : isNew
        ? "✦ 新发现「" + titles[e.id] + "」"
        : e.line) +
      stat +
      bonus +
      (intro ? "　打开猫册看看吧" : ""),
  );
  dropToy();
  action = undefined;
  photo = "";
  idle = 0;
  save();
  hud();
  sound(isNew ? 810 : 605);
}
function show(title: string, html: string, symbol = "pet") {
  markup(
    panel,
    "<h2>" +
      icon(symbol) +
      esc(title) +
      '<button data-do="close" aria-label="关闭">×</button></h2>' +
      html,
  );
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
            catName(n) +
            "<small>" +
            (s.met[i]
              ? stages[rank(s, i)] + " · " + profiles[i].temper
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
    button(
      "faces",
      "表情手帐　" + s.expressions.flat().length + " / 9",
      "primary",
    ) +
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
function faces() {
  const rows = profiles.map((p, i) => {
    const items = touches.map((move, j) => {
      const known = s.expressions[i].includes(move);
      const img = s.portraits[i + "-" + move];
      return button(
        "face-" + i + "-" + move,
        (img ? '<img alt="" src="' + img + '">' : portrait(i)) +
          "<span>" +
          (known ? p.faces[j] : ["摸摸额头", "挠挠脸颊", "点点鼻尖"][j]) +
          "</span>",
        known ? "" : "muted",
      );
    });
    return (
      "<h3>" +
      catName(s.names[i]) +
      '</h3><div class="stickers">' +
      items.join("") +
      "</div>"
    );
  });
  show(
    "表情手帐 · " + s.expressions.flat().length + " / 9",
    "<p>轻点一格，与它重演这一刻。</p>" +
      rows.join("") +
      button("album", "翻回猫册"),
    "book",
  );
}
function openNote(i: number) {
  const found = s.found.includes(i);
  show(
    found ? titles[i] : "待发现 · " + (i + 1),
    (s.photos[i] ? '<img alt="发现瞬间" src="' + s.photos[i] + '">' : "") +
      s.notes[i].map((n) => "<p>" + noteText(n) + "</p>").join("") +
      "<p>小提示　" +
      clues[i] +
      "</p>" +
      button("album", "翻回猫册"),
    "book",
  );
}
function sticker() {
  const c = document.createElement("canvas");
  c.width = c.height = 320;
  const size = Math.min(canvas.width, canvas.height);
  c.getContext("2d")!.drawImage(
    canvas,
    (canvas.width - size) / 2,
    (canvas.height - size) / 2,
    size,
    size,
    0,
    0,
    320,
    320,
  );
  return c.toDataURL("image/jpeg", 0.9);
}
const snap = (width: number) => {
  const c = document.createElement("canvas");
  c.width = Math.min(width, canvas.width);
  c.height = (c.width * canvas.height) / canvas.width;
  c.getContext("2d")!.drawImage(canvas, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.87);
};
function settings(sessionOnly = false) {
  const toggle = (key: "sound" | "music" | "calm", label: string) =>
    '<button data-do="' +
    key +
    '" role="switch" aria-checked="' +
    s[key] +
    '">' +
    label +
    '<span aria-hidden="true">' +
    (s[key] ? "开" : "关") +
    "</span></button>";
  show(
    "小屋设置",
    '<div class="preferences"><strong>语言</strong><div class="grid">' +
      ["zh", "en"]
        .map(
          (code, i) =>
            '<button lang="' +
            code +
            '" data-do="lang-' +
            code +
            '" aria-pressed="' +
            (language === code) +
            '">' +
            (i ? "English" : "中文") +
            "</button>",
        )
        .join("") +
      "</div>" +
      toggle("music", "背景音乐") +
      toggle("sound", "音效") +
      toggle("calm", "减少动态") +
      button("export", "导出存档") +
      (walking
        ? button("close", "返回游戏", "primary")
        : button("import", "导入存档")) +
      "</div>" +
      (sessionOnly ? "<p>语言偏好仅本次有效。</p>" : "") +
      "<p>猫猫又忘了 · v" +
      version +
      " · " +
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
let trip: ReturnType<typeof trail> | undefined;
let classic = false;
let walking = false,
  preparing = false,
  guideUntil = 0;
const guide = (message: string, duration = 2400) => {
  writeText(el("guide"), message);
  guideUntil = performance.now() + duration;
};
async function explore() {
  if (walking || preparing) return;
  if (action) {
    say("等它做完这个动作吧", 1500);
    return;
  }
  preparing = true;
  el("hud").hidden = true;
  writeText(el("loading"), "正在拉开木门…");
  el("loading").hidden = false;
  try {
    trip ??= trail(await loadHouse());
    classic = false;
    try {
      await trip.select(s.breeds[s.selected]);
    } catch (e) {
      console.warn(e);
      classic = true;
    }
    trip.enter(s.selected, classic);
    trip.dye(s.quilt);
    journalCount();
    if (!classic && new URLSearchParams(location.search).get("solo") !== "1") {
      try {
        await trip.together(true, s.breeds);
      } catch (error) {
        console.warn(error);
      }
    }

    doc.breed = classic ? "classic" : breeds[s.breeds[s.selected]][0];
    delete doc.motion;
    walking = true;
    el("walk").hidden = false;
    doc.view = "roam";
    guide(
      classic
        ? "模型未加载，点上方猫名重试"
        : trip.roster.length
          ? "点「同伴」一起玩 · 点猫名换跟拍"
          : "单猫散步 · 点「同伴」邀请另外两只",
      4800,
    );
  } catch (e) {
    console.error(e);
    el("hud").hidden = false;
    say("没能打开木门，请检查网络后重试");
  } finally {
    el("loading").hidden = true;
    preparing = false;
  }
}
function leave() {
  if (preparing) return;
  closeBreeds();
  trip?.reset();
  walking = false;
  idle = 0;
  el("walk").hidden = true;
  el("hud").hidden = false;
  el("joystick").firstElementChild!.removeAttribute("style");
  delete doc.motion;
  delete doc.follow;
  hud();
  say("");
}
let town: ReturnType<typeof village> | undefined;
type Field = Awaited<ReturnType<typeof field>>;
const fields = new Map<Place, Field>();
let outdoors: Field | undefined,
  outsidePhoto = false,
  readyYard = false,
  greet = false;
let praiseTime = 0;
function praise(message: string) {
  writeText(el("praise"), message);
  clearTimeout(praiseTime);
  praiseTime = window.setTimeout(() => writeText(el("praise"), ""), 3400);
}
function journalCount() {
  doc.stamps = String(s.stamps.length);
  for (const id of ["journal", "journeyBook"])
    writeText(el(id), "手帐 " + s.stamps.length + "/12");
}
function stamp(id: number) {
  if (
    id < 0 ||
    !collect(s, id, () =>
      snap(Math.min(540, Math.round((620 * canvas.width) / canvas.height))),
    )
  )
    return;
  journalCount();
  if (s.sound) mix?.reward();
  const count = s.stamps.length;
  praise(
    count === 12
      ? "满印啦！打开手帐，点亮杏子湾灯会"
      : "✦ " +
          stamps[id][0] +
          "　" +
          count +
          "/12" +
          (count % 3 === 0 ? " · 解锁新花毯" : " · 已留影"),
  );
  if (id === 1 && s.bloom.games && count !== 12) praise(chapterNotice(1));
  save();
}
function chapterNotice(i: number) {
  return leaves() === 5
    ? "纪念册集齐啦！打开手帐，拆开伙伴们的回信"
    : "纪念册　·　" + chapters[i][0] + "　" + leaves() + "/5　·　从手帐继续";
}
function outdoorsCapture() {
  if (!outsidePhoto) return;
  outsidePhoto = false;
  if (s.sound) mix?.shutter();
  s.shots = [snap(1440), ...s.shots].slice(0, 12);
  save();
  praise("已收进手帐 · 我的照片");
}
function syncField(f: Field) {
  const life = f.life,
    dog = life.place === "dogs";
  const labels = dog ? ["边牧", "德牧", "腊肠犬"] : ["母马", "小马驹"];
  const select = el("switchAnimal");
  select.replaceChildren();
  labels.forEach((label, i) => {
    const b = document.createElement("button");
    writeText(b, label);
    b.id = life.animals[i].key;
    b.setAttribute("aria-pressed", String(i === life.selected && !f.wide));
    b.onclick = () => {
      life.select(i);
      f.zoom(false);
      syncField(f);
      sound();
    };
    select.append(b);
  });
  writeText(el("panorama"), f.wide ? "近看" : "全景");
  writeText(
    el("lotTitle"),
    f.wide ? (dog ? "松果犬庄" : "风车牧场") : animalNames[life.current.key],
  );
  writeText(el("excite"), dog ? "抛球" : "结伴跑");
  writeText(el("relax"), dog ? "坐下" : "分苹果");
}
async function visitField(place: Place, index = 0) {
  if (preparing) return;
  if (!town || el("orchard").hidden) visit("map");
  preparing = true;
  town!.reset();
  writeText(
    el("loading"),
    place === "dogs" ? "正在找网球…" : "正在推开牧场的门…",
  );
  el("loading").hidden = false;
  try {
    const f = fields.get(place) ?? (await field(place));
    fields.set(place, f);
    outdoors = f;
    f.life.stop();
    f.life.select(index);
    f.zoom(false);
    doc.view = place;
    outsidePhoto = false;
    el("walk").append(el("joystick"));
    for (const id of ["districts", "residents", "corners"])
      el(id).hidden = true;
    el("fields").hidden = false;
    syncField(f);
  } catch (error) {
    console.warn(error);
    visit("map");
    praise("邻居还没到，点住宅再试一次");
  } finally {
    el("loading").hidden = true;
    preparing = false;
  }
}
async function goStamp(i: number) {
  panel.close();
  if (i < 3) {
    visit("home");
    if (classic) {
      guide("先点猫名重新载入模型");
      return;
    }
    if (!trip!.roster.length) {
      preparing = true;
      try {
        await trip!.together(true, s.breeds);
      } catch {
        guide("邀请失败，请稍后重试");
        return;
      } finally {
        preparing = false;
      }
    }
    trip!.command(["chase", "lick", "nap"][i]);
    guide("等伙伴们到齐…");
  } else if (i < 6) {
    visit((["roe-fawn", "brown-hare", "yard"] as const)[i - 3]);
    praise(stamps[i][1]);
  } else {
    await visitField(
      i < 9 ? "dogs" : "ranch",
      i < 9 ? i - 6 : i === 10 ? 1 : 0,
    );
    if (outdoors) praise(stamps[i][1]);
  }
}
function assignment(i: number, hint = "") {
  const w = wards[i],
    task = tasks[i];
  town?.reset();
  show(
    w.work,
    "<h3>" +
      w.role +
      "</h3><p>" +
      (s.work.includes(i) ? w.result : task[0]) +
      "</p>" +
      (s.work.includes(i)
        ? "<p>小故事 " +
          s.work.length +
          " / 4 · " +
          (s.work.length === 4
            ? "四户到齐，喷泉旁挂起了庆祝的彩旗。"
            : "下一站，去全村地图找没有打勾的街区。") +
          "</p>" +
          button("close", "知道了")
        : "<p>" +
          hint +
          "</p>" +
          grid([
            ["job" + i + "0", task[1]],
            ["job" + i + "1", task[2]],
          ])),
    "book",
  );
}
async function chooseBreed(index: number) {
  const [key, name] = breeds[index];
  if (preparing || !walking) return;
  preparing = true;
  closeBreeds();
  guide("正在迎接" + name + "…");
  try {
    const inRoom = trip!.roster.includes(index);
    await trip!.select(index);
    if (!inRoom) trip!.command("sit");
    const old = s.breeds.indexOf(index);
    if (old >= 0 && old !== s.selected) s.breeds[old] = s.breeds[s.selected];
    s.breeds[s.selected] = index;
    save();
    classic = false;
    doc.breed = key;
    delete doc.motion;
    guide(inRoom ? "跟上" + name : name + "来了");
  } catch (e) {
    console.warn(e);
    guide("暂时没接到它，请重试");
  } finally {
    preparing = false;
  }
}
let studio: ReturnType<typeof blossom> | undefined;
let lab: ReturnType<typeof laboratory> | undefined;
function enterLab() {
  if (preparing || classic || !trip) return;
  const title = !!round;
  lounge();
  el("walk").hidden = true;
  doc.view = "catos";
  lab ??= laboratory(el("catos"), canvas, trip, sound, save);
  lab.open(s.quirks, s.daydreams, breedId(), s.calm, (room) =>
    title && !room ? opening() : lounge(),
  );
}
let round: Bloom | undefined;
let cover = false;
const breedId = () => s.breeds[s.selected];
const leaves = () => achievements(s).filter(Boolean).length;
function lounge() {
  panel.close();
  round = undefined;
  studio?.hide();
  trip?.show();
  el("blossom").hidden = true;
  visit("home");
  delete doc.progress;
}
function opening(level = -1) {
  if (preparing || classic || !trip) return;
  lounge();
  studio ??= blossom(trip.scene, trip.camera);
  const i = breedId(),
    b = s.bloom;
  cover = level < 0;
  round = new Bloom(Math.max(0, level), dateKey(), i);
  doc.view = cover ? "cover" : "bloom";
  el("walk").hidden = true;
  const root = el("blossom");
  root.hidden = false;
  markup(
    root,
    cover
      ? '<button id="titleSettings" data-do="settings" aria-label="设置">⚙　中文 / English</button><div class="titlepage"><div class="ink"><small>杏 子 湾　 /　 V ' +
          version +
          "</small><h1>猫猫又忘了</h1><p>" +
          (b.games
            ? "今天的花笺　·　" +
              leaves() +
              " / 5　　扑蝶纪录　" +
              b.best +
              " 连"
            : "陪一只猫，从一朵花开始。") +
          '</p><div class="startrow">' +
          button("catos", "CatOS　猫咪实验室", "sun") +
          button("bloom0", "✿　和猫咪扑蝶", "butterfly") +
          "<div>" +
          button("lounge", "自由探索") +
          button("petals", "纪念册") +
          "</div></div></div>" +
          (!db ? "<aside>当前浏览器无法保存进度</aside>" : "") +
          "</div>"
      : '<div class="flowerbar">' +
          button("titlepage", "‹　返回") +
          "<b>" +
          rounds[level] +
          '　<span id="score"></span></b>' +
          button("bloom" + level, "重来") +
          '</div><div id="buds">' +
          round.flowers
            .map(
              (_, j) =>
                '<span class="bud"><i>✿</i><b>' + (j + 1) + "</b></span>",
            )
            .join("") +
          '</div><button id="bloomTarget" aria-label="引蝶到下一朵花"></button><div id="bloomHint" role="status"></div>',
  );
  if (!cover)
    el("bloomTarget").onclick = () => {
      if (round && !round.done)
        round.aim(round.flowers[round.caught], round.caught);
    };
}
function bloomFrame(dt: number, render: () => void) {
  const g = round!,
    v = studio!,
    before = g.caught;
  if (g.saved) {
    v.paint(g, false, s.calm);
    render();
    return;
  }
  g.step(dt);
  v.paint(g, cover, s.calm);
  trip!.portrait(g.cat);
  render();
  if (cover) return;
  if (before !== g.caught) sound([440, 554, 659, 880, 988][before]);
  const target = el("bloomTarget") as HTMLButtonElement;
  target.hidden = g.done;
  target.disabled = g.burst < 0.32;
  const n = g.caught;
  if (doc.progress !== String(n)) {
    doc.progress = String(n);
    writeText(el("score"), n + " / " + g.flowers.length);
  }
  const msg = g.done
    ? "收齐啦！看镜头…"
    : g.burst < 0.85
      ? g.combo > 1
        ? g.combo + " 连扑！"
        : "抓到了！"
      : g.target === n
        ? "等它伸爪…"
        : n
          ? "点亮第 " + (n + 1) + " 朵花　·　5 秒内接上连扑"
          : "点金色花朵，或在地毯上拖动引蝶";
  writeText(el("bloomHint"), msg);
  el("buds").classList.toggle("flying", g.target === n);
  if (g.done) {
    el("buds").hidden = true;
    if (g.burst > 2.12) {
      const id = breedId(),
        fresh = !(s.bloom.petals & (1 << id));
      if (celebrate(s.bloom, g, id, () => snap(640))) {
        save();
        if (s.sound) mix?.reward();
        voice(s.selected, true);
        doc.view = "souvenir";
        markup(
          el("blossom"),
          '<div class="titlepage"><div class="ink"><small>' +
            rounds[g.level] +
            "　 /　 " +
            g.flowers.length +
            ' 朵全收集</small><h1 class="win">' +
            (fresh ? "收到新花笺" : "又抓到啦") +
            "</h1><p>" +
            breeds[id][1] +
            "　·　本局 " +
            g.record +
            " 连扑　 /　今日 " +
            s.bloom.today +
            ' 连</p><div class="startrow">' +
            button("petals", "✿　翻开纪念册　" + leaves() + " / 5", "sun") +
            "<div>" +
            button(
              "bloom" + ((g.level + 1) % 3),
              g.level === 2 ? "再玩一轮" : "下一关",
            ) +
            button("lounge", "自由探索") +
            "</div></div></div></div>",
        );
      }
    }
    return;
  }
  g.flowers.forEach((p, j) => {
    const item = el("buds").children[j] as HTMLElement,
      q = v.project(p);
    item.style.left = q.x + "px";
    item.style.top = q.y + "px";
    item.className = "bud " + (j === n ? "gold" : j < n ? "pressed" : "");
    if (j === n) {
      target.style.left = q.x + "px";
      target.style.top = q.y + "px";
    }
  });
}
async function letter() {
  const src = await keepsake(
    s.bloom.photos,
    breeds.map((b) => b[1]),
    s.bloom.days,
  );
  if (!panel.open || !panel.querySelector(".petalbook")) return;
  show(
    "五位伙伴的回信",
    '<img class="firstphoto" alt="忘了追上那只蝴蝶，还记得你回家的脚步。" src="' +
      src +
      '"><a href="' +
      src +
      '" class="photolink" download="杏子湾·五色花笺.jpg">保存五色花笺</a><div class="grid">' +
      button("petals", "回纪念册") +
      button("lounge", "回家看花雨", "sun") +
      "</div>",
    "book",
  );
}
function petals() {
  const b = s.bloom,
    done = achievements(s),
    total = leaves();
  let cards = "";
  for (let i = 0; i < 5; i++) {
    const pic = b.photos[i];
    cards +=
      '<button data-do="kit' +
      i +
      '" style="--tint:' +
      palette[i] +
      '">' +
      (pic ? '<img alt="" src="' + pic + '">' : "<i>✿</i>") +
      (i === 2 && language === "en" ? "Forest cat" : breeds[i][1]) +
      (b.petals & (1 << i) ? " ✓" : "") +
      "</button>";
  }
  show(
    "杏子湾纪念册　" + total + "/5",
    '<div class="petalbook"><p>一起玩了 ' +
      b.games +
      " 局　·　" +
      b.days +
      " 天　·　最高 " +
      b.best +
      ' 连扑</p><div class="keepsakes">' +
      cards +
      "</div>" +
      (total === 5
        ? button("letter", "拆开五位伙伴的回信", "sun")
        : "<p>点猫咪收集初遇照，花位每天更新。</p>") +
      chapters
        .map(([title, hint, story], i) =>
          button(
            "leaf" + i,
            "<strong>" +
              (done[i] ? "✓　" : "0" + (i + 1) + "　") +
              title +
              "</strong><small>" +
              (done[i] ? story : hint) +
              "</small>",
            done[i] ? "leaf got" : "leaf",
          ),
        )
        .join("") +
      (total === 5
        ? button(
            "rain",
            "客厅花雨 · " + (s.calm ? "减少动态中" : b.rain ? "开" : "关"),
          )
        : "<p>集齐五章，解锁客厅花雨。</p>") +
      '<div class="grid">' +
      button("titlepage", "扉页") +
      button("lounge", "大客厅") +
      button("journal", "相遇手帐") +
      "</div></div>",
    "book",
  );
}
async function invite(i: number) {
  if (preparing) return;
  if (i !== breedId() || classic) await chooseBreed(i);
  if (i === breedId() && !classic) opening(0);
  else show("还没等到它", button("petals", "回纪念册"));
}
function flowerMenu(a: string) {
  if (a === "titlepage") opening();
  else if (a === "lounge") lounge();
  else if (a === "petals") petals();
  else if (a === "letter" && leaves() === 5)
    void letter().catch(() => praise("没有生成花笺，请重试"));
  else if (a === "rain") {
    s.bloom.rain = !s.bloom.rain;
    save();
    petals();
  } else if (/^bloom[0-2]$/.test(a)) opening(+a[5]);
  else if (/^kit[0-4]$/.test(a)) {
    const i = +a[3],
      src = s.bloom.photos[i],
      name = breeds[i][1];
    show(
      name + " · 初遇",
      (src
        ? '<img class="firstphoto" alt="' +
          name +
          '" src="' +
          src +
          '"><a class="photolink" href="' +
          src +
          '" download="' +
          name +
          '·初遇.jpg">保存原图</a>'
        : "<p>和它玩完一局，留下第一张花笺。</p>") +
        '<div class="grid">' +
        button("petals", "返回") +
        button("invite" + i, "一起扑蝶", "sun") +
        "</div>",
    );
  } else if (/^invite[0-4]$/.test(a)) void invite(+a[6]);
  else if (a === "leaf0") opening(0);
  else if (a === "leaf1") {
    lounge();
    void goStamp(1);
  } else if (a === "leaf2") {
    lounge();
    guide("等它摆好姿势，点右上角相机拍照", 7000);
  } else if (a === "leaf3") {
    lounge();
    watch(s.bonds.indexOf(Math.max(...s.bonds)));
    praise("点「陪伴」和它打招呼，等它回应");
  } else if (a === "leaf4") {
    const i = breeds.findIndex((_, j) => !(s.bloom.petals & (1 << j)));
    if (i < 0) lounge();
    else void invite(i);
  } else return false;
  return true;
}

function journalMenu(a: string) {
  if (a === "catos") {
    enterLab();
    return true;
  }
  if (flowerMenu(a)) return true;
  if (a === "sunrise" && town) {
    panel.close();
    s.dayTime = ((Math.floor(s.dayTime / DAY) + 1) % 10000) * DAY;
    if (town.following >= 0) town.follow(town.following);
    save();
    return true;
  }
  if (/^care-(call|feed|pet)$/.test(a) && town) {
    const animal = companionNear();
    panel.close();
    if (
      animal?.interact(
        a.slice(5) as Care,
        town.following < 0 ? town.walker : undefined,
      )
    ) {
      const id = animal.id;
      s.bonds[id] = Math.min(99, s.bonds[id] + 1);
      save();
      praise(
        s.bloom.games && s.bonds[id] === 3
          ? chapterNotice(3)
          : animal.spec.name + " · " + friend(id) + "　♡ " + s.bonds[id],
      );
    }
    return true;
  }

  if (/^track[0-4]$/.test(a)) {
    watch(Number(a[5]));
    return true;
  }
  if (a.startsWith("job")) {
    const i = Number(a[3]);
    if (
      !town ||
      doc.view !== "street" ||
      town.ready !== i ||
      distanceTo(town.camera.position, wards[i]) > 14
    )
      return true;
    const ok = help(s.work, i, Number(a[4]));
    if (ok) {
      save();
      sound(740);
    }
    assignment(i, ok ? "" : tasks[i][4]);
    return true;
  }

  if (a === "journal") {
    closeBreeds();
    trip?.reset();
    town?.reset();
    show(
      "杏子湾手帐",
      (classic
        ? ""
        : button(
            "petals",
            "✿　纪念册　" + leaves() + "/5　·　和猫咪扑蝶",
            "sun",
          )) +
        (classic ? "" : button("catos", "CatOS　猫咪实验室")) +
        button("settings", "⚙　设置", "journalSettings") +
        journalPage(s),
      "book",
    );
  } else if (a === "lanterns" && s.stamps.length === 12) {
    s.lanterns = !s.lanterns;
    save();
    panel.close();
    visit("map");
    praise(s.lanterns ? "杏子湾灯会 · 谢谢你来过我们每一个家" : "太阳升起来了");
  } else if (a === "postcard" && s.stamps.length === 12) {
    void postcard(s)
      .then((src) => {
        const link = document.createElement("a");
        link.href = src;
        link.download = translate("杏子湾·相遇手帐.jpg");
        link.click();
      })
      .catch(() => show("没有生成明信片", "请检查照片或稍后重试。"));
  } else if (a.startsWith("cloth")) {
    const i = Number(a.slice(5));
    if (earned(s, i)) {
      s.quilt = i;
      trip?.dye(i);
      save();
      journalMenu("journal");
      panel.scrollTop = panel.scrollHeight;
    }
  } else if (a.startsWith("stamp")) {
    const i = Number(a.slice(5));
    if (!s.stamps.includes(i)) void goStamp(i);
    else
      show(
        stamps[i][0],
        (s.memories[i]
          ? '<img alt="纪念照" src="' + s.memories[i] + '">'
          : "") +
          "<p>" +
          stamps[i][2] +
          "</p>" +
          button("repeat" + i, "再去看看") +
          button("journal", "返回手帐"),
        "book",
      );
  } else if (a.startsWith("repeat")) void goStamp(Number(a.slice(6)));
  else return false;
  return true;
}

function visit(view: View | "home") {
  outdoors = undefined;
  outsidePhoto = greet = false;
  el("fields").hidden = true;
  closeBreeds();
  trip?.reset();
  town?.reset();
  el(view === "street" ? "orchard" : "walk").append(el("joystick"));
  if (view === "home") {
    el("walk").hidden = false;
    el("orchard").hidden = true;
    doc.view = "roam";
    guide("");
    return;
  }
  town ??= village();
  if (!s.valleySeed) {
    s.valleySeed = 1 + Math.floor(Math.random() * 2147483646);
    save();
  }
  el("walk").hidden = true;
  el("orchard").hidden = false;
  doc.view = view;
  town.see(view);
  town.evening(s.lanterns);
  const map = view === "map";
  el("districts").hidden = !map;
  el("residents").hidden = map || view === "street";
  el("corners").hidden = view !== "street";
  writeText(el("gate"), "进合院");
  writeText(
    el("lotTitle"),
    {
      street: "杏子湾小径",
      map: "杏子湾 · 动物村",
      yard: "苹果林合院",
      "roe-fawn": "林间小鹿",
      "brown-hare": "欧洲野兔",
    }[view],
  );
  writeText(
    el("lotInfo"),
    view === "street"
      ? "沿喷泉后小路去犬庄和牧场"
      : map
        ? "拖动环顾 · 选择要拜访的家"
        : "拖动环顾 · 打招呼让它们抬头",
  );
  for (const b of el("residents").querySelectorAll("button"))
    b.setAttribute("aria-pressed", String(view === b.id));
  if (!map)
    void town
      .load()
      .then(() => {
        readyYard = true;
      })
      .catch(() => {
        if (doc.view === view)
          writeText(el("lotInfo"), "有邻居没能到达，点合院重试");
      });
}
function closeBreeds() {
  el("friends").hidden = true;
  el("pack").setAttribute("aria-expanded", "false");
  el("itinerary").hidden = true;
  el("outing").setAttribute("aria-expanded", "false");
  el("species").hidden = true;
  el("where").setAttribute("aria-expanded", "false");
}
// Keep projected labels clear of the journal, Follow and the bottom row.
// Read layout only when the viewport or label dimensions can change.
let mapLayout = "",
  pinTop = 26,
  pinBottom = 68;
function measureMap() {
  const key = [innerWidth, innerHeight, language, s.work.length].join("/");
  if (key === mapLayout) return;
  mapLayout = key;
  const controls = Array.from(
    document.querySelectorAll<HTMLElement>("#orchard .tools button"),
  );
  const toolbar = Math.max(
    ...controls.map((button) => button.getBoundingClientRect().bottom),
  );
  const label = Math.max(
    ...Array.from(el("pins").children, (b) => b.getBoundingClientRect().height),
  );
  pinTop = Math.max(26, (100 * (toolbar + label * 1.08 + 7)) / innerHeight);
  pinBottom = Math.min(
    68,
    (100 * (el("districts").getBoundingClientRect().top - 6)) / innerHeight,
  );
}
const markers = wards.map((w, i) => {
  const pin = document.createElement("button");
  pin.id = "ward" + i;
  markup(pin, "<b>" + w.name + "</b><small>" + w.place + "</small>");
  pin.onclick = () => {
    visit("street");
    town!.jump(i);
  };
  el("pins").append(pin);
  const pos = new Vector3();
  return () => {
    pos.set(w.x, elevation(w.x, w.z) + 6, w.z - 10).project(town!.camera);
    const margin =
      language === "en" ? Math.max(14, Math.min(30, 7500 / innerWidth)) : 14;
    pin.style.left =
      Math.max(margin, Math.min(100 - margin, 50 + 50 * pos.x)) + "%";
    pin.style.top =
      Math.max(pinTop, Math.min(pinBottom, 50 - 50 * pos.y)) + "%";
    pin.classList.toggle("served", s.work.includes(i));
  };
});
function watch(i: number) {
  if (!shifts[i]) return;
  panel.close();
  visit("street");
  town!.follow(i);
}
function friend(i: number) {
  return s.bonds[i] >= 8
    ? "老朋友"
    : s.bonds[i] >= 3
      ? "认得你"
      : s.bonds[i]
        ? "有点熟悉"
        : "初次见面";
}
function itinerary() {
  town!.reset();
  show(
    "去找谁玩？",
    '<p>拖动环顾，摇杆或 WASD 自己走。点动物就能摸摸它，或选「陪伴」唤它、喂食。熟悉后，它也会主动靠近。</p><div class="roll">' +
      town!.staff.workers
        .map((a) =>
          button(
            "track" + a.id,
            "<strong>" +
              a.spec.name +
              " · " +
              habitats[a.id] +
              "</strong><small>" +
              (a.event && !a.home ? "奇遇 · " : "") +
              a.action +
              "　" +
              friend(a.id) +
              "</small>",
          ),
        )
        .join("") +
      "</div><p>动物有时会捎东西过桥。每天去向不同，入夜后会回家。</p>" +
      button("sunrise", "在这里睡到明早"),
    "book",
  );
}
function companionNear() {
  if (!town || town.inside) return;
  return (
    town.staff.workers[town.following] ??
    town.staff.workers.find((a) => distanceTo(a, town!.walker) < 5.8)
  );
}
function careMenu() {
  const a = companionNear();
  if (!a) return;
  town!.reset();
  const i = a.id;
  if (!a.canRespond) {
    praise(
      a.home
        ? "让它安心睡吧"
        : a.event
          ? "今天有一趟奇遇，陪它一起走吧"
          : a.time % DAY >= 135
            ? "天色晚了，让它慢慢回家吧"
            : "等它享受完这一刻吧",
    );
    return;
  }
  show(
    a.spec.name + " · " + friend(i),
    "<p>" +
      habitats[i] +
      "　亲近 " +
      s.bonds[i] +
      '</p><div class="roll">' +
      button("care-call", "轻轻唤它") +
      button("care-pet", strokes[i]) +
      button("care-feed", "分享" + foods[i]) +
      "</div>",
    "book",
  );
}
function shiftHud() {
  if (!town) return;
  const a = town.staff.workers[town.following],
    inside = town.inside;
  const door = town.door;
  const street = doc.view === "street";
  doc.tracking = a ? String(a.id) : "";
  doc.bond = a ? String(s.bonds[a.id]) : "";
  doc.care = a?.care ?? "";
  doc.event = String(town.staff.workers.findIndex((a) => a.event));
  doc.task = a?.action ?? "";
  doc.cargo = a?.carrying ? "yes" : "no";
  doc.received = town.staff.workers.map((a) => Number(a.delivered)).join("");
  doc.inside = inside?.name ?? "";
  const time = townClock(s.dayTime);
  const label = "跟随 · " + time;
  writeText(el("roster"), label);
  const near = companionNear();
  el("nextStop").hidden = !near || !street;
  if (near) {
    const tag =
      near.event && !near.home
        ? "奇遇 · " + near.spec.goods
        : near.home
          ? "休息中"
          : near.care
            ? "♡ " + s.bonds[near.id]
            : "陪伴 · " + near.spec.name;
    writeText(el("nextStop"), tag);
  }
  el("enterDoor").hidden = !street || !!inside || !door;
  if (door) {
    const label = "进屋 · " + door.name;
    writeText(el("enterDoor"), label);
  }
  if (!street) return;
  const pos = town.walker,
    i = closest(pos),
    w = wards[i],
    d = w ? distanceTo(pos, w) : Infinity;
  const title = inside
    ? inside.name
    : a
      ? a.spec.name + " · " + a.action
      : w
        ? w.name + " · " + w.place
        : "喷泉广场";
  const worker = inside ? town.staff.workers[inside.resident] : undefined;
  const info = inside
    ? inside.delivery >= 0 && town.staff.workers[inside.delivery].delivered
      ? (town.staff.workers[inside.delivery].delivered ? "已收到" : "等待") +
        town.staff.workers[inside.delivery].spec.goods
      : worker
        ? worker.spec.name + " · " + worker.action
        : "拖动环顾 · 摇杆走动"
    : a
      ? !town.staff.loaded.has(a.id)
        ? "正在找伙伴…"
        : a.carrying
          ? a.spec.goods + " → " + a.spec.to
          : a.delivered
            ? "已送达 · " + a.spec.to
            : a.event && !a.home
              ? "奇遇 · " + a.spec.to
              : habitats[a.id] + " · " + friend(a.id)
      : w
        ? w.role + " · " + Math.round(d) + " 步"
        : "北上松林和麦坡 · 南下过桥";
  writeText(el("lotTitle"), title);
  writeText(el("lotInfo"), info);
  el("duty").hidden = !!a || !!inside || d > 14 || town.ready !== i;
  const job = s.work.includes(i) ? "已读过" : "小故事";
  writeText(el("duty"), job);
  doc.ward = String(i);
  el("heading").setAttribute(
    "transform",
    "translate(" +
      pos.x +
      " " +
      pos.z +
      ") rotate(" +
      (-town.camera.rotation.y * 180) / Math.PI +
      ")",
  );
  const gate = inside
    ? "出门"
    : a
      ? "自己走"
      : { dogs: "进犬庄", ranch: "进牧场", home: "进猫庄", yard: "进合院" }[
          w ? w.home : address(pos)
        ];
  writeText(el("gate"), gate);
}
function bindTrip() {
  el("roster").onclick = itinerary;
  el("nextStop").onclick = careMenu;
  el("enterDoor").onclick = () => {
    if (!town?.door) return;
    const door = town.door;
    if (town.following >= 0) town.follow(-1);
    town.doorway(door);
  };

  el("duty").onclick = () => {
    const i = town!.ready;
    if (i >= 0 && distanceTo(town!.camera.position, wards[i]) <= 14)
      assignment(i);
  };

  for (const k of ["dogs", "ranch"] as const)
    el(k).onclick = () => void visitField(k);
  el("toMap").onclick = () => visit("map");
  el("outsideShot").onclick = () => {
    if (!preparing) outsidePhoto = true;
  };
  el("panorama").onclick = () => {
    if (!outdoors) return;
    outdoors.zoom(!outdoors.wide);
    syncField(outdoors);
  };
  for (const id of ["excite", "relax"])
    el(id).onclick = () => {
      if (!outdoors) return;
      const dog = outdoors.life.place === "dogs";
      outdoors.zoom(false);
      outdoors.life.order(
        id === "excite" ? (dog ? "fetch" : "canter") : dog ? "sit" : "picnic",
      );
      syncField(outdoors);
      sound(dog ? 670 : 485);
    };
  el("village").onclick = () => visit("map");
  el("home").onclick = el("estate").onclick = () => visit("home");
  writeText(
    el("estate").querySelector("small")!,
    estate.residents.length + " 款猫咪 · 进入客厅",
  );
  writeText(
    el("meadow").querySelector("small")!,
    meadow.residents.length + " 位邻居 · 鹿与兔",
  );
  el("returnMap").onclick = () => visit("map");
  el("street").onclick = () => visit("street");
  el("meadow").onclick = () => visit("yard");
  el("gate").onclick = () => {
    if (town!.inside) {
      town!.doorway();
      return;
    }
    if (town!.following >= 0) {
      town!.follow(-1);
      return;
    }
    const pos = town!.camera.position,
      i = closest(pos);
    const target = i < 0 ? address(pos) : wards[i].home;
    if (target === "dogs" || target === "ranch") void visitField(target);
    else visit(target);
  };
  for (const v of ["map", "yard", "roe-fawn", "brown-hare"] as const)
    el(v).onclick = () => visit(v);
  el("bell").onclick = () => {
    greet = true;
    town!.call();
    sound();
    writeText(el("lotInfo"), "听见啦！它们抬头了");
  };
  el("outing").onclick = () => {
    const closed = el("itinerary").hidden;
    closeBreeds();
    trip?.reset();
    el("itinerary").hidden = !closed;
    el("outing").setAttribute("aria-expanded", String(closed));
  };
  for (const b of el("itinerary").querySelectorAll("button"))
    b.onclick = () => {
      closeBreeds();
      trip!.command(b.dataset.stop!);
      guide("去" + b.textContent + "啦");
    };

  el("pack").onclick = () => {
    const open = el("friends").hidden;
    closeBreeds();
    if (!open || preparing) return;
    trip!.reset();
    const multi = trip!.roster.length > 1;
    el("friends").hidden = false;
    el("pack").setAttribute("aria-expanded", "true");
    writeText(el("toggleCats"), multi ? "单猫散步" : "邀请同伴");
    writeText(
      el("togetherNames"),
      multi
        ? trip!.roster.map((i) => breeds[i][1]).join(" · ")
        : "再邀请两只猫就能一起玩",
    );
    for (const b of el("friends").querySelectorAll<HTMLButtonElement>(
      "[data-game]",
    ))
      b.disabled = !multi;
  };
  for (const b of el("friends").querySelectorAll("button")) {
    b.onclick = async () => {
      if (preparing || !walking) return;
      closeBreeds();
      if (b.dataset.game) {
        trip!.command(b.dataset.game);
        guide(
          b.dataset.game === "apart" ? "去自己喜欢的地方吧" : "等伙伴们跑过来…",
          1800,
        );
      } else {
        preparing = true;
        try {
          const join = trip!.roster.length === 0;
          await trip!.together(join, s.breeds);
          guide(join ? "同伴来啦" : "单猫散步");
        } catch (error) {
          console.warn(error);
          guide("同伴还没到，请再试一次");
        } finally {
          preparing = false;
        }
      }
    };
  }
  el("where").onclick = () => {
    const pane = el("species");
    if (!pane.hidden) {
      closeBreeds();
      return;
    }
    closeBreeds();
    trip?.reset();
    pane.hidden = false;
    el("where").setAttribute("aria-expanded", "true");
    markup(
      pane,
      "<strong>客厅猫册 · 已拍 " +
        s.collected.length +
        "/5</strong><small>点在场的猫切换跟拍，其他品种会替换当前外形</small>",
    );
    breeds.forEach(([key, name], index) => {
      const b = document.createElement("button");
      b.dataset.breed = key;
      writeText(
        b,
        name +
          (trip!.roster.includes(index) ? " · 在场" : "") +
          (s.collected.includes(index) ? "　✓" : ""),
      );
      b.setAttribute(
        "aria-pressed",
        String(!classic && index === s.breeds[s.selected]),
      );
      b.onclick = () => chooseBreed(index);
      pane.append(b);
    });
  };
  el("wideRoom").onclick = () => {
    closeBreeds();
    trip!.command("wide");
  };
  for (const act of ["groom", "sleep"])
    el(act).onclick = () => {
      closeBreeds();
      trip!.command(doc.activity === act ? "idle" : act);
      guide("");
    };

  markup(el("capture"), icon("photo"));
  el("leave").onclick = leave;
  for (const [id, cmd] of [
    ["callCat", "call"],
    ["dash", "dash"],
    ["hop", "hop"],
    ["follow", "follow"],
    ["capture", "photo"],
  ]) {
    el(id).onclick = () => {
      if (!walking) return;
      sound();
      closeBreeds();
      trip!.command(cmd);
      if (cmd === "call") voice(s.selected, false);
      guide(
        {
          follow: "拖动画面转向 · 摇杆或 WASD 行走",
          call: s.names[s.selected] + "，过来呀",
          dash: "跑起来啦",
          hop: doc.motion === "perch" ? "准备跳下来" : "去矮榻边看看",
          photo: "",
        }[cmd] ?? "",
      );
    };
  }
  let drag: { id: number; x: number; y: number; travel: number } | undefined;
  canvas.addEventListener("pointerdown", (e) => {
    if (!walking || drag || preparing || panel.open || lab?.active) return;
    if (round) {
      if (!cover && !round.done) {
        canvas.setPointerCapture(e.pointerId);
        studio!.aim(round, e.clientX, e.clientY);
      }
      return;
    }
    closeBreeds();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, travel: 0 };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (round) {
      if (!cover && canvas.hasPointerCapture(e.pointerId))
        studio!.aim(round, e.clientX, e.clientY);
      return;
    }
    if (!walking || drag?.id !== e.pointerId) return;
    const control = el("orchard").hidden ? trip! : (outdoors ?? town!);
    control.turn(
      ((e.clientX - drag.x) * 4.5) / innerWidth,
      ((e.clientY - drag.y) * 2.8) / innerHeight,
    );
    drag.travel += Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (
      doc.view === "street" &&
      town &&
      drag?.id === e.pointerId &&
      drag.travel < 9
    ) {
      const a = companionNear();
      if (
        a &&
        town.staff.hit(
          a.id,
          town.camera,
          (2 * e.clientX) / innerWidth - 1,
          1 - (2 * e.clientY) / innerHeight,
        )
      ) {
        if (a.canRespond) journalMenu("care-pet");
        else careMenu();
        return;
      }
    }
    if (
      doc.view === "roam" &&
      drag?.id === e.pointerId &&
      drag.travel < 9 &&
      trip?.sendBall(
        (2 * e.clientX) / innerWidth - 1,
        1 - (2 * e.clientY) / innerHeight,
      )
    )
      sound(440);
  });
  canvas.addEventListener("lostpointercapture", (e) => {
    if (drag?.id === e.pointerId) drag = undefined;
  });
  const pad = el("joystick"),
    dot = pad.firstElementChild as HTMLElement;
  function stick(e: PointerEvent) {
    if (!pad.hasPointerCapture(e.pointerId)) return;
    const r = pad.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2;
    const scale = 32 / Math.max(32, Math.hypot(x, y));
    dot.style.transform = "translate(" + x * scale + "px," + y * scale + "px)";
    (doc.view === "street" ? town : trip)?.stick({
      x: (x * scale) / 32,
      z: (-y * scale) / 32,
    });
  }
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId);
    stick(e);
  };
  pad.onpointermove = stick;
  pad.onlostpointercapture = () => {
    dot.style.transform = "";
    (doc.view === "street" ? town : trip)?.stick({ x: 0, z: 0 });
  };
  window.addEventListener("keydown", (e) => {
    if (!walking || preparing || panel.open) return;
    if (lab?.active) {
      if (e.key === "Escape") lab.back();
      return;
    }
    if (round) {
      if (e.key === "Escape") {
        if (cover) lounge();
        else opening();
      }
      if (e.code === "Space" && !cover && !round.done && !e.repeat) {
        e.preventDefault();
        round.aim(round.flowers[round.caught], round.caught);
      }
      return;
    }
    if (!el("orchard").hidden) {
      if (
        e.key === "Escape" &&
        doc.view === "street" &&
        (town?.inside || town!.following >= 0)
      )
        el("gate").click();
      else if (e.key === "Escape") visit(doc.view === "map" ? "home" : "map");
      else if (doc.view === "street") town?.keys.add(e.code);
      return;
    }
    if (
      (!el("species").hidden ||
        !el("itinerary").hidden ||
        !el("friends").hidden) &&
      e.key === "Escape"
    ) {
      closeBreeds();
      return;
    }
    if (e.key === "Escape") {
      leave();
      return;
    }
    if (
      ["KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "ShiftRight"].includes(
        e.code,
      )
    ) {
      e.preventDefault();
      trip!.keys.add(e.code);
    }
  });
  window.addEventListener("keyup", (e) => {
    trip?.keys.delete(e.code);
    town?.keys.delete(e.code);
  });
  window.addEventListener("blur", () => {
    trip?.reset();
    town?.reset();
    drag = undefined;
    dot.style.transform = "";
  });
}

function menu(a: string) {
  if (walking && journalMenu(a)) return;
  if (a === "explore") {
    void explore();
    return;
  }
  idle = 0;
  if (held) dropToy();
  if (a === "close") {
    pending = undefined;
    panel.close();
    return;
  }
  if (a === "album") return book();
  if (a === "faces") return faces();
  if (a === "cancel") {
    pending = undefined;
    return settings();
  }
  if (a === "import") {
    if (action) {
      panel.close();
      say("等这个动作结束，再导入存档吧");
      return;
    }
    return pickBackup();
  }
  if (a === "replace" && pending && !action) {
    const next = pending;
    pending = undefined;
    replaceHome(next);
    return;
  }

  if (a.startsWith("note")) return openNote(+a.slice(4));
  if (a === "settings") return settings();
  if (a === "lang-zh" || a === "lang-en") {
    const saved = selectLanguage(a === "lang-en" ? "en" : "zh");
    settings(!saved);
    panel.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
    return;
  }
  if (a === "music" || a === "sound" || a === "calm") {
    s[a] = !s[a];
    unlock();
    syncAudio();
    if (a === "sound" && s.sound) sound(660);
    save();
    settings();
    panel.querySelector<HTMLButtonElement>('[data-do="' + a + '"]')?.focus();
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
    }
    return;
  }
  if (action) {
    panel.close();
    say("等它做完这个动作吧", 1600);
    return;
  }
  if (a === "cat") return pets();
  if (a === "frame") {
    fullBody = !fullBody;
    hud();
    say("");
    return;
  }
  if (a === "wide") {
    closeUp = false;
    hud();
    say("");
    return;
  }
  if (a.startsWith("face-")) {
    const [, n, move] = a.split("-");
    if (!s.met[+n]) return pets();
    play(move, +n);
    return;
  }
  if (a.startsWith("choose")) {
    const i = +a.slice(6);
    if (!s.met[i]) return play("welcome", i);
    s.selected = i;
    if (closeUp) zoom = 1;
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
        ["snack", "小鱼饼干"],
        ["blink", "慢眨眼"],
        ["special", "伸出手"],
        ["sleep", "毯上小睡"],
      ]) + "<p>把羽毛拖到空中或沿着地毯滑动，松手看看它会怎么接。</p>",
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
let held:
  { pointer: number; x: number; y: number; distance: number } | undefined;
let toy: { x: number; y: number } | undefined;
function dropToy() {
  held = undefined;
  toy = undefined;
}
function wire(room: ReturnType<typeof stage>) {
  bindTrip();
  const { hit, touchAt, toyAt } = room;
  let handled = -1;
  canvas.addEventListener("pointerdown", (e) => {
    if (walking || preparing) return;
    handled = -1;
    if (
      !e.isPrimary ||
      e.button !== 0 ||
      action ||
      closeUp ||
      !el("finder").hidden ||
      hit(e.clientX, e.clientY) !== "toy"
    )
      return;
    held = { pointer: e.pointerId, x: e.clientX, y: e.clientY, distance: 0 };
    canvas.setPointerCapture(e.pointerId);
    say("往上抛，或沿着地毯滑一滑", 0);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!held || held.pointer !== e.pointerId) return;
    held.distance = Math.max(
      held.distance,
      Math.hypot(e.clientX - held.x, e.clientY - held.y),
    );
    if (held.distance >= 9) toy = toyAt(e.clientX, e.clientY);
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!held || held.pointer !== e.pointerId) return;
    handled = e.pointerId;
    const cmd = releaseToy(held.distance, toy?.y ?? 0);
    held = undefined;
    play(cmd);
  });
  canvas.addEventListener("lostpointercapture", (e) => {
    if (held?.pointer === e.pointerId) {
      dropToy();
      say("");
    }
  });
  const point = (e: PointerEvent) => {
    if (walking || action || s.calm) return;
    if (held && toy) {
      aimX = Math.max(-1, Math.min(1, toy.x * 0.83));
      aimY = Math.max(-1, Math.min(1, (toy.y - 1.4) * 0.91));
      return;
    }
    attention = 2;
    idle = 0;
    aimX = Math.max(-1, Math.min(1, (e.clientX / innerWidth - 0.5) * 2.7));
    aimY = Math.max(-1, Math.min(1, (0.5 - e.clientY / innerHeight) * 2.6));
  };
  canvas.addEventListener("pointermove", point);
  canvas.addEventListener("pointerdown", point);
  canvas.addEventListener("pointerleave", () => (attention = 0));
  markup(
    el("actions"),
    touches
      .map((m, j) => button(m, ["揉额头", "挠脸颊", "点鼻尖"][j]))
      .join(""),
  );
  markup(el("closePhoto"), icon("photo"));
  el("showFaces").insertAdjacentHTML("afterbegin", icon("pet"));

  markup(
    document.querySelector("nav")!,
    [
      ["decor", "布置"],
      ["play", "陪玩"],
      ["pet", "摸摸"],
      ["photo", "拍照"],
    ]
      .map(([a, t]) => button(a, icon(a) + t))
      .join(""),
  );
  for (const id of ["cat", "album", "settings", "back", "snap"])
    el(id).dataset.do = id;
  markup(el("settings"), icon("gear"));
  panel.addEventListener("click", (e) => {
    const r = panel.getBoundingClientRect();
    if (
      !importing &&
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
      if (target.dataset.do !== "sound") sound();
      menu(target.dataset.do);
    }
    if (e.target === canvas && !walking && !preparing) {
      if (
        handled !== -1 &&
        ((e as PointerEvent).pointerId === handled || !("pointerId" in e))
      ) {
        handled = -1;
        return;
      }
      const obj = hit(e.clientX, e.clientY);
      if (closeUp) {
        const zone = touchAt(e.clientX, e.clientY);
        if (zone) play(zone);
        else if (typeof obj === "number" && obj !== s.selected)
          menu("choose" + obj);
        else say("点一下它的额头、脸颊、鼻尖或下巴");
        return;
      }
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
    if (e.key === "Escape" && !panel.open) {
      if (!el("finder").hidden) menu("back");
      else if (closeUp) menu("wide");
    }
  });
  document.addEventListener("pointerdown", unlock, true);
  document.addEventListener("click", unlock, true);
  document.addEventListener("keydown", unlock, true);
  document.addEventListener("visibilitychange", () => {
    syncAudio();
    if (document.hidden) {
      if (audio?.state === "running") void audio.suspend().catch(() => {});
    } else if (audio) unlock();
    if (document.hidden) {
      town?.reset();
      trip?.reset();
      if (held) dropToy();
      save();
    } else {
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
  localizePage();
  try {
    await restore();
  } catch {
    db = undefined;
  }
  await Promise.all([loadCoat(), loadInterior()]);
  const room = stage(s, canvas);
  wire(room);
  const renderer = new WebGPURenderer({
    canvas,
    antialias: true,
    alpha: false,
    forceWebGL:
      new URLSearchParams(location.search).get("backend") === "webgl2",
  });
  renderer.shadowMap.enabled = true;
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
    if (
      preparing ||
      (walking &&
        (!el("species").hidden ||
          !el("itinerary").hidden ||
          !el("friends").hidden))
    )
      return;
    if (lab?.active && trip) {
      const active = trip;
      lab.frame(dt, () => renderer.render(active.scene, active.camera));
      return;
    }
    if (round && trip) {
      const active = trip;
      bloomFrame(dt, () => renderer.render(active.scene, active.camera));
      return;
    }
    if (town && walking) {
      const before = s.dayTime;
      s.dayTime = (s.dayTime + dt) % (DAY * 10000);
      if (Math.floor(before / 20) !== Math.floor(s.dayTime / 20)) save();
    }
    if (outdoors) {
      outdoors.draw(dt, innerWidth / innerHeight);
      renderer.render(outdoors.scene, outdoors.camera);
      const life = outdoors.life;
      doc.animal = life.current.key;
      doc.play = life.stage;
      doc.gait = life.current.gait;
      const label = {
        throw: "追球中",
        pick: "找到了！",
        return: "叼回来啦",
        done: "球送到啦",
        sit: "坐下等你",
        race: "结伴跑",
        graze: "苹果野餐",
        free: "自由活动",
      }[life.stage];
      const info = label + " · 拖动画面转视角";
      writeText(el("lotInfo"), info);
      if (!outdoors.wide) stamp(fieldStamp(life));
      outdoorsCapture();
      return;
    }
    if (town && !el("orchard").hidden) {
      town.draw(
        dt,
        innerWidth / innerHeight,
        s.work,
        s.dayTime,
        s.valleySeed,
        s.bonds,
      );
      shiftHud();
      if (doc.view === "map") {
        measureMap();
        markers.forEach((update) => update());
        const info = "点「跟随」去找动物";
        writeText(el("lotInfo"), info);
      }

      doc.deer = town.herdYard.deer.gait;
      doc.hare = town.herdYard.hare.gait;
      renderer.render(town.currentScene, town.camera);
      if (readyYard) {
        if (greet && doc.deer === "alert" && doc.hare === "alert") {
          stamp(5);
          greet = false;
        }
        if (doc.view === "roe-fawn" && ["walk", "trot"].includes(doc.deer))
          stamp(3);
        if (doc.view === "brown-hare" && ["bound", "run"].includes(doc.hare))
          stamp(4);
      }
      outdoorsCapture();
      return;
    }
    if (walking && trip) {
      const { dream, auto, wide, c, take, bearing, home, roster } = trip.draw(
        dt,
        innerWidth / innerHeight,
        s.calm,
      );
      const rain =
        s.bloom.rain && !s.calm && s.bloom.petals === 31 && leaves() === 5;
      if (rain) studio ??= blossom(trip.scene, trip.camera);
      studio?.shower(c, c.time, rain);
      renderer.render(trip.scene, trip.camera);
      if (guideUntil < now && el("guide").textContent) guide("");
      if (dream >= 0 && !classic && !(s.daydreams & (1 << dream))) {
        s.daydreams |= 1 << dream;
        save();
        sound(830);
        guide("✦ CatOS　" + daydreams[dream][0] + "　·　客厅彩蛋", 4400);
      }
      const social = home?.mode;
      doc.company = String(roster.length || 1);
      doc.game = social
        ? home.active &&
          home.elapsed >
            { chase: 1.35, lick: 3.05, nap: 3.72, yarn: 2.68 }[social]
          ? social
          : "gather"
        : "free";
      if (home?.rally) {
        const count = String(home.rally.directed);
        if (doc.passes !== count) {
          doc.passes = count;
          guide("点另一只猫传球 · 已传 " + count + " 次", 4500);
        }
      } else if (doc.passes !== undefined) delete doc.passes;
      if (
        auto &&
        !wide &&
        home?.active &&
        home.elapsed >
          { chase: 2, lick: 3.3, nap: 3.9, yarn: Infinity }[home.mode!]
      )
        stamp(["chase", "lick", "nap"].indexOf(home.mode!));
      (el("pack") as HTMLButtonElement).disabled = classic;
      const state =
        (social ? (home.active ? games[social] : "集合中") : "") ||
        (c.crossing
          ? "钻桌底"
          : c.spot === "sun" && c.activity === "sleep"
            ? "晒太阳"
            : c.onBench && c.mode === "perch" && c.spot === "tree"
              ? "猫树 " + c.level + " 层"
              : c.onBench && c.mode === "perch" && c.spot === "sofa"
                ? c.activity === "groom"
                  ? "沙发洗脸"
                  : "沙发歇脚"
                : "") ||
        { groom: "洗脸", sit: "坐下", sleep: "打盹", idle: "" }[c.activity] ||
        {
          rest: "张望",
          walk: "散步",
          run: "飞奔",
          jump: "腾空",
          perch: "歇脚",
          land: "落地",
          gather: "蓄力",
        }[c.mode];
      const arrow =
        auto || Math.abs(bearing) < 0.39 ? "" : bearing > 0 ? "← " : "→ ";
      if (
        doc.spot !== (c.spot ?? "") ||
        doc.state !== state ||
        doc.activity !== c.activity ||
        doc.wide !== String(wide) ||
        doc.motion !== c.mode ||
        doc.follow !== String(auto) ||
        doc.arrow !== arrow
      ) {
        doc.spot = c.spot ?? "";
        doc.state = state;
        doc.activity = c.activity;
        doc.wide = String(wide);
        writeText(el("wideRoom"), wide ? "近看" : "全景");
        for (const a of ["sleep", "groom"]) {
          const b = el(a) as HTMLButtonElement;
          b.disabled = c.locked || c.onBench || classic;
          writeText(
            b,
            c.activity === a ? "去玩吧" : a === "sleep" ? "打盹" : "洗脸",
          );
        }
        doc.arrow = arrow;
        doc.motion = c.mode;
        doc.follow = String(auto);
        writeText(
          el("where"),
          arrow +
            (classic ? s.names[s.selected] : breeds[s.breeds[s.selected]][1]) +
            " · " +
            state +
            " ▾",
        );
        writeText(el("follow"), auto ? "自由走" : "跟上猫");
        writeText(el("hop"), c.onBench ? "跳下来" : "跳上榻");
        for (const id of ["hop", "dash", "callCat", "outing"])
          (el(id) as HTMLButtonElement).disabled = c.locked;
      }
      if (take) {
        const breed = s.breeds[s.selected];
        const first = !classic && !s.collected.length;
        if (!classic && !s.collected.includes(breed)) s.collected.push(breed);
        if (s.sound) mix?.shutter();
        s.shots = [snap(1440), ...s.shots].slice(0, 12);
        save();
        guide(
          first && s.bloom.games
            ? "已收进猫册 · " + chapterNotice(2)
            : "已收进猫册 · 我的照片",
          4000,
        );
      }
      return;
    }
    clock += dt;
    if (
      !held &&
      !action &&
      !closeUp &&
      el("finder").hidden &&
      (idle += dt) > (s.found.length ? 40 : 15)
    ) {
      if (!s.calm && !s.found.length) play("high");
      idle = 0;
    }
    const smooth = 1 - Math.exp(-dt * 9);
    if (held) attention = 2;
    else attention -= dt;
    lookX += ((attention > 0 ? aimX : 0) - lookX) * smooth;
    lookY += ((attention > 0 ? aimY : 0) - lookY) * smooth;
    zoom = s.calm ? Number(closeUp) : zoom + (Number(closeUp) - zoom) * smooth;
    framing = s.calm
      ? Number(fullBody)
      : framing + (Number(fullBody) - framing) * smooth;
    const f = action
      ? Math.min(1, (elapsed += dt) / duration(action.cat, action.move))
      : 0;
    const daydream = !s.calm && idle > 26 && idle < 30 && s.found.length > 0;
    room.draw(
      clock,
      action?.move || (daydream ? ["lick", "blink", "pet"][s.selected] : ""),
      daydream ? (idle - 26) / 4 : f,
      { close: zoom, full: framing, x: lookX, y: lookY, toy },
    );
    renderer.render(room.scene, room.camera);
    if (action && !photo && f >= 0.5 && touches.some((v) => v === action!.move))
      photo = sticker();
    if (!doc.backend) {
      doc.version = version;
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
            ? "点一下羽毛，或拖着它在地上滑一滑"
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
      if (s.sound) mix?.shutter();
      s.shots = [snap(1440), ...s.shots].slice(0, 12);
      save();
      menu("pic0");
    }
  }
  frame();
  const query = new URLSearchParams(location.search);
  if (query.get("roam") !== "0") {
    await explore();
    const place = query.get("village");
    if (
      walking &&
      !classic &&
      !place &&
      !query.has("journal") &&
      !query.has("solo") &&
      !query.has("roam")
    )
      query.has("catos") ? enterLab() : opening(query.has("bloom") ? 0 : -1);
    if (walking && place && /^follow[0-4]$/.test(place))
      watch(Number(place[6]));
    if (walking && place === "1") visit("map");
    if (walking && place && /^ward[0-3]$/.test(place)) {
      visit("street");
      town!.jump(Number(place[4]));
      if (query.get("inside") === "1" && town!.door) town!.doorway(town!.door);
    }
    if (walking && (place === "dogs" || place === "ranch"))
      await visitField(place);
    if (walking && query.get("journal") === "1") journalMenu("journal");
  }
  await renderer.setAnimationLoop(frame);
}
start().catch((e) => {
  console.error(e);
  fail();
});
