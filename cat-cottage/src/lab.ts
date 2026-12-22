import type { trail } from "./trail.ts";
import { daydreams } from "./daydream.ts";
import { breeds } from "./companions.ts";
import { markup, translate, writeText } from "./locale.ts";
import { catalog, toys, verbs } from "./catalog.ts";
import {
  Encounter,
  favorites,
  discover,
  react,
  recipe,
  type Notes,
  type Recipe,
} from "./catos.ts";
import { playthings } from "./playthings.ts";
const code = (i: number) => "#" + String(i + 1).padStart(3, "0");
const icons = ["🪶", "📦", "🧶", "🔴", "💧", "🐟", "🛏", "🦋", "🔔", "🤖"];
const btn = (key: string, label: string, cls = "") =>
  '<button class="' + cls + '" data-os="' + key + '">' + label + "</button>";
const clue = (key: string) =>
  key
    .split("")
    .map((i) => (i === "+" ? "三只猫" : toys[+i]))
    .join(" + ");
const moves = (id: number) =>
  catalog[id].beats.map((b) => verbs[b]).join(" → ");
export function laboratory(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  trip: ReturnType<typeof trail>,
  sound: (n: number) => void,
  save: () => void,
) {
  const props = playthings(trip.scene, trip.camera);
  let notes: Notes,
    run: Encounter,
    dreams = 0,
    leave: (room: boolean) => void,
    serial = 0,
    loading = false,
    replay = false,
    slow = false,
    trio = false,
    breed = 0,
    auto = false,
    book = false,
    filter = 0,
    awarded = false,
    hold = 0,
    calm = false,
    card = false;
  const el = (id: string) => root.querySelector<HTMLElement>("." + id)!;
  const rank = () =>
    ["初级铲屎官", "猫咪观察员", "资深铲屎官", "猫语翻译家", "猫咪程序员"][
      [1, 10, 35, 80].filter((n) => Object.keys(notes).length >= n).length
    ];
  const total = () => Object.keys(notes).length + " / " + catalog.length;
  function controls() {
    markup(
      el("osbar"),
      btn("exit", "‹　CatOS") +
        btn("breed", breeds[breed][1] + " " + icons[favorites[breed]]) +
        btn("crew", trio ? "三只猫" : "单猫", trio ? "hot" : "") +
        btn("book", "习性图鉴　" + total(), "hot"),
    );
    el("osbar")
      .querySelector("[data-os=breed]")!
      .setAttribute(
        "aria-label",
        translate(
          "换猫 · " + breeds[breed][1] + " · 偏爱 " + toys[favorites[breed]],
        ),
      );
    el("osbar")
      .querySelector("[data-os=exit]")!
      .setAttribute("aria-label", translate("退出实验室"));
    markup(
      el("osactions"),
      btn("auto", auto ? "▶ 自动观察" : "• 手动观察", auto ? "hot" : "") +
        btn("speed", slow ? "½× 慢放" : "1× 原速") +
        btn("shuffle", "↻　换个组合", "hot"),
    );
  }
  function select() {
    for (const b of root.querySelectorAll<HTMLButtonElement>(
      ".ostoys button",
    )) {
      const i = Number(b.dataset.os!.slice(3));
      b.classList.toggle("hot", i === run.r.first || i === run.second);
    }
  }
  async function start(r: Recipe, watch = false) {
    const ticket = ++serial;
    book = false;
    el("ossheet").hidden = true;
    card = false;
    loading = true;
    el("oswin").hidden = true;
    writeText(el("oshint"), "准备爪爪中");
    const next = new Encounter({ ...r });
    run = next;
    replay = watch;
    try {
      await trip.ensureCast(next.ids);
    } catch {
      if (ticket === serial) {
        writeText(el("oshint"), "还在加载小猫，请重试");
      }
      return;
    }
    if (ticket !== serial) return;
    loading = false;
    awarded = false;
    hold = 0;
    breed = r.breed;
    trio = r.trio;
    controls();
    select();
    root.dataset.phase = "approach";
  }
  function shuffle() {
    const all = catalog
      .map((_, i) => i)
      .filter((i) => (trio || i < 75) && i !== run?.r.id);
    const fresh = all.filter((i) => !notes[i]);
    const pool = fresh.length ? fresh : all;
    const preferred = pool.filter((i) =>
      catalog[i].key.includes(String(favorites[breed])),
    );
    const candidates =
      preferred.length && Math.random() < 0.45 ? preferred : pool;
    const r = recipe(
      candidates[Math.floor(Math.random() * candidates.length)],
      breed,
    );
    if (r.id >= 30 && r.id < 75 && Math.random() < 0.5)
      r.first = +catalog[r.id].key[1];
    r.trio = trio;
    void start(r);
  }
  function library() {
    book = true;
    const sheet = el("ossheet");
    sheet.hidden = false;
    const tabs = [
      "全部记录",
      "单个习性",
      "组合故障",
      "猫咪连锁",
      "还没发现",
      "客厅彩蛋",
    ];
    const rows =
      filter === 5
        ? daydreams
            .map(([title, hint], i) => {
              const got = !!(dreams & (1 << i));
              return btn(
                "room",
                "<small>✧　" +
                  (got ? "已发现" : "还没发现") +
                  "</small><strong>" +
                  (got ? title : "???") +
                  "</strong><span>" +
                  hint +
                  "</span><b>去客厅观察 →</b>",
                got ? "known" : "",
              );
            })
            .join("")
        : catalog
            .map(({ key, title }, i) => {
              const found = notes[i];
              if (
                (filter === 1 && i >= 30) ||
                (filter === 2 && (i < 30 || i >= 75)) ||
                (filter === 3 && i < 75) ||
                (filter === 4 && found)
              )
                return "";
              return btn(
                (found ? "watch" : "try") + i,
                "<small>" +
                  code(i) +
                  "　" +
                  (found ? "× " + found.count : "查看线索") +
                  "</small><strong>" +
                  (found ? title : "?　" + clue(key)) +
                  "</strong><span>" +
                  (found
                    ? clue(key) + " · " + moves(i)
                    : i < 30
                      ? "反复玩同一件道具，留意不同反应"
                      : i < 75
                        ? "先后摆出两件道具"
                        : "选择三只猫，只放一件道具") +
                  "</span><b>" +
                  (found ? "▷ 看回放" : "＋ 试一试") +
                  "</b>",
                found ? "known" : "",
              );
            })
            .join("");
    markup(
      sheet,
      '<div class="ospaper"><div class="oshead"><strong>习性图鉴　' +
        total() +
        " · " +
        rank() +
        "</strong>" +
        btn("close", "继续观察　×") +
        '</div><div class="oslinks">' +
        tabs
          .map((t, i) => btn("tab" + i, t, filter === i ? "hot" : ""))
          .join("") +
        '</div><div class="osgrid">' +
        (rows || "✦　" + total()) +
        "</div></div>",
    );
  }
  function back(room = false) {
    if (book) {
      el("ossheet").hidden = true;
      book = false;
      return;
    }
    ++serial;
    root.hidden = true;
    root.innerHTML = "";
    props.hide();
    leave(room);
  }
  function snapshot() {
    const out = document.createElement("canvas"),
      pen = out.getContext("2d")!;
    out.width = 960;
    out.height = 964;
    pen.fillStyle = "#fff4da";
    pen.fillRect(0, 0, out.width, out.height);
    const ratio = Math.max(912 / canvas.width, 620 / canvas.height),
      w = canvas.width * ratio,
      h = canvas.height * ratio;
    pen.save();
    pen.beginPath();
    pen.roundRect(24, 24, 912, 620, 29);
    pen.clip();
    pen.drawImage(canvas, (960 - w) / 2, 334 - h / 2, w, h);
    pen.restore();
    pen.fillStyle = "#ad5e34";
    pen.font = "bold 28px sans-serif";
    pen.fillText(
      "CatOS    /    " +
        code(run.r.id) +
        "     ·     " +
        translate(breeds[breed][1]),
      54,
      711,
    );
    pen.font = "bold 55px sans-serif";
    pen.fillStyle = "#4b3129";
    pen.fillText(translate(catalog[run.r.id].title), 52, 781, 856);
    pen.font = "32px sans-serif";
    pen.fillText(translate(moves(run.r.id)), 54, 847, 856);
    pen.font = "28px sans-serif";
    pen.fillStyle = "#9a5933";
    pen.fillText(translate(catalog[run.r.id].log), 54, 910, 856);
    const a = document.createElement("a");
    a.href = out.toDataURL();
    a.download = "CatOS-" + (run.r.id + 1) + ".png";
    a.click();
  }
  root.onclick = (e) => {
    const a = (e.target as Element).closest("button")?.dataset.os;
    if (!a) return;
    sound(445);
    if (a === "room") {
      book = false;
      back(true);
    } else if (a === "close" || a === "exit") back();
    else if (a === "book") library();
    else if (a.startsWith("tab")) {
      filter = +a.slice(3);
      library();
    } else if (a.startsWith("watch")) {
      auto = false;
      void start(notes[+a.slice(5)].take, true);
    } else if (a.startsWith("try")) {
      auto = false;
      const i = +a.slice(3);
      void start(react(notes, +catalog[i].key[0], breed, i >= 75));
    } else if (a === "shuffle") shuffle();
    else if (a === "speed") {
      slow = !slow;
      controls();
    } else if (a === "auto") {
      auto = !auto;
      controls();
    } else if (a === "breed" || a === "crew") {
      const b = a === "breed" ? (breed + 1) % 5 : breed,
        t = a === "crew" ? !trio : trio;
      void start(react(notes, run?.r.first ?? 0, b, t));
    } else if (run) {
      if (a === "again") {
        auto = false;
        void start(run.r, true);
      } else if (a === "card") card = true;
      else if (a.startsWith("toy")) {
        const i = +a.slice(3);
        if (!replay && run.interrupt(i)) select();
        else void start(react(notes, i, breed, trio));
      }
    }
  };
  function result() {
    const i = run.r.id,
      fresh = !replay && discover(notes, run.r);
    if (!replay) {
      save();
      controls();
      sound(fresh ? 932 : 698);
    }
    const win = el("oswin");
    win.hidden = false;
    markup(
      win,
      "<div><small>" +
        (replay ? "▷ 回放中" : fresh ? "✦ 收录成功" : "又出现了") +
        "　/　" +
        code(i) +
        "</small><strong>" +
        catalog[i].title +
        "</strong><p>" +
        catalog[i].log +
        "</p><span>" +
        moves(i) +
        "</span></div><div class=oslinks>" +
        btn("again", "▷ 再看一遍", "hot") +
        btn("card", "保存卡片") +
        "</div>",
    );
  }
  return {
    get active() {
      return !root.hidden;
    },
    back,
    open(
      log: Notes,
      mask: number,
      id: number,
      reduced: boolean,
      exit: (room: boolean) => void,
    ) {
      dreams = mask;
      calm = reduced;
      root.classList.toggle("still", calm);
      notes = log;
      breed = id;
      leave = exit;
      trio = slow = auto = card = book = false;
      filter = 0;
      root.hidden = false;
      markup(
        root,
        '<div class="osbar"></div><div class="oshint" role="status"></div><div class="oswin" role="status" hidden></div><div class="osdock"><div class="ostoys">' +
          toys
            .map((t, i) => btn("toy" + i, "<i>" + icons[i] + "</i>" + t))
            .join("") +
          '</div><div class="osactions"></div></div><div class="ossheet" hidden></div>',
      );
      controls();
      if (notes[30]) shuffle();
      else void start(recipe(30, id));
    },
    frame(dt: number, draw: () => void) {
      if (book || loading || !run) return;
      run.step(dt * (slow ? 0.5 : 1));
      props.draw(run, calm);
      trip.stageCats(run.cats, run.ids);
      draw();
      if (card) {
        snapshot();
        card = false;
      }
      if (root.dataset.phase !== run.phase) root.dataset.phase = run.phase;
      const hint = run.finished
        ? "先点一件，再点另一件试试"
        : run.canInterrupt
          ? run.second < 0
            ? "再点一个打断它"
            : "第一个目标　·　" + toys[run.r.first]
          : run.phase === "switch"
            ? "目标切换　→　" + toys[run.second]
            : run.phase === "recall"
              ? "想起来了"
              : (run.r.id >= 75 ? "它们也学会了　·　" : "") + verbs[run.beat];
      writeText(el("oshint"), (replay ? "▷ 回放中　·　" : "") + hint);
      if (run.finished) {
        if (!awarded) {
          awarded = true;
          result();
        }
        hold += dt;
        if (auto && hold > 4) shuffle();
      }
    },
  };
}
