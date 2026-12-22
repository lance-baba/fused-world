import { bloomDefaults } from "./bloom.ts";
import { journalDefaults } from "./journal.ts";
import { profiles, touches } from "./acting.ts";
export const titles = [
  "刚才要干嘛",
  "镜子那边",
  "顺便喝一口",
  "洞还没走完",
  "刚好装得下",
  "听见啦",
  "下巴寄存",
  "轮到你了",
  "面包出炉",
  "再给你一次",
  "借半边太阳",
  "纸箱收发室",
];
export const clues = [
  "试试把羽毛抛高，再让它贴地滑过去",
  "在布置中摆一面镜子",
  "把小水碗放在爪边",
  "搭一个小小的毯子洞",
  "摆个空纸箱试试",
  "叫一叫它的名字",
  "年糕安家后，试试伸手",
  "墨点安家后，试试伸手",
  "栗子安家后，试试伸手",
  "邀请墨点，再摆上双坐垫",
  "让年糕和栗子都睡过毯子，再把毯子移到窗边",
  "邀请墨点和栗子，再把纸箱送到窗边",
];
export const fabrics = ["鼠尾草", "蜜桃粉", "晴空蓝", "蜂蜜黄", "丁香紫"];
export const names = profiles.map((p) => p.name as string);
export const stages = ["初来乍到", "有点熟了", "小屋熟客", "已经安家"];
export function fresh() {
  return {
    version: 1,
    daydreams: 0,
    quirks: {} as import("./catos.ts").Notes,
    bloom: bloomDefaults(),
    ...journalDefaults(),
    dayTime: 0,
    bonds: [0, 0, 0, 0, 0],
    valleySeed: 0,
    work: [] as number[],
    names: [...names],
    met: [true, false, false],
    likes: [[], [], []] as string[][],
    slept: [false, false, false],
    expressions: [[], [], []] as string[][],
    portraits: {} as Record<string, string>,
    found: [] as number[],
    notes: titles.map(() => [] as string[]),
    last: Date.now(),
    diary: [] as string[],
    fabric: 0,
    sound: true,
    music: true,
    calm: false,
    selected: 0,
    breeds: [0, 3, 2],
    collected: [] as number[],
    decor: "",
    photos: {} as Record<string, string>,
    shots: [] as string[],
  };
}
export type State = ReturnType<typeof fresh>;
export function rank(s: State, i: number) {
  return s.slept[i] ? 3 : Math.min(2, s.likes[i].length);
}
type Result = {
  cat: number;
  move: string;
  id: number;
  line: string;
  hint: string;
};
export function plan(s: State, i: number, a: string): Result {
  const act = (move: string, line: string, id = -1, cat = i) => ({
    cat,
    move,
    line,
    id,
    hint: "",
  });
  const wait = (hint: string) => ({ ...act("", ""), hint });
  if (a === "welcome" && s.met[i]) return wait("它已经在这里了");
  if (a === "welcome")
    return act(
      a,
      i === 1 ? "羽毛落在门口，墨点跟进来了！" : "箱子怎么变重了？原来是栗子！",
    );
  if (!s.met[i])
    return wait(i === 1 ? "先把羽毛拨到门边吧" : "放下纸箱，等栗子出来吧");
  switch (a) {
    case "high":
      return [
        act("lick", "羽毛飞起来 → 举爪 → 咦，先洗个脸", 0),
        act("hug", "羽毛飘到鼻尖 → 双爪一合 → 抱住啦！", 0),
        act("hide", "扑到羽毛 → 藏进箱子 → 只剩耳朵", 0),
      ][i];
    case "low":
      return act("pin", "贴地滑行 → 压低身体 → 一爪按住！", 0);
    case "mirror":
      return act(a, "歪头 → 那边也歪头 → 绕去背后找找", 1);
    case "water":
      return act(a, "爪子碰水 → 舔一口 → 继续洗脸", 2);
    case "tunnel":
      return act(a, "钻进洞 → 出了洞 → 尾巴先站起来", 3);
    case "box":
      return act(
        a,
        s.decor === "box"
          ? "翻成浅盖 → 四脚放好 → 这也能坐！"
          : "发现纸箱 → 把自己装进去 → 满足",
        4,
      );
    case "call":
      return act(
        a,
        rank(s, i) < 2
          ? "听到名字 → 耳朵转过来 → 脸先不动"
          : "听到名字 → 转耳朵 → 再挪近一点",
        5,
      );
    case "blink":
      return act(a, "慢慢眨眼 → 收到一枚困困的回应");
    case "scratch":
      return act(a, "扬起下巴 → 眯起眼睛 → 再蹭一下");
    case "pet":
    case "nose":
    case "cheek": {
      const slot = touches.findIndex((x) => x === a);
      return act(
        a,
        ["揉揉额头", "挠挠脸颊", "点点鼻尖"][slot] +
          " → " +
          profiles[i].faces[slot],
      );
    }
    case "snack":
      return act(
        a,
        [
          "饼干呢？ → 嘴里已经有一块了！",
          "两口吃掉 → 又盯上了你的手",
          "闻一闻 → 偷偷吃完 → 舔舔嘴",
        ][i],
      );
    case "sleep":
      return act(
        a,
        rank(s, i) < 2
          ? "打了个盹。试试两种不同的互动，再来睡觉吧"
          : "在毯子上睡着了，今晚就住在这里吧",
      );
    case "special":
      return rank(s, i) < 3
        ? wait("试两种不同的互动，再让它在毯子上小睡安家")
        : act(
            ["chin", "return", "knead"][i],
            [
              "伸出手 → 下巴放好 → 请不要拿走",
              "接到羽毛 → 递回手边 → 该你啦",
              "左踩踩 → 右踩踩 → 烤出一只猫面包",
            ][i],
            6 + i,
          );
    case "pair":
      return s.met[1]
        ? act(a, "年糕洗脸 → 墨点愣住 → 把羽毛推回去", 9, 0)
        : wait(clues[9]);
    case "sun":
      return s.slept[0] && s.slept[2]
        ? act(a, "栗子睡着了 → 年糕挤进来 → 太阳分你一半", 10, 0)
        : wait(clues[10]);
    case "mail":
      return s.met[1] && s.met[2]
        ? act(a, "墨点递羽毛 → 箱里伸出小爪 → 原件退回", 11, 2)
        : wait(clues[11]);
    default:
      return wait("换件玩具试试");
  }
}
export function finish(s: State, e: Result) {
  if (e.hint) return;
  const { cat: i, move, id } = e;
  s.selected = i;
  if (touches.some((a) => a === move) && !s.expressions[i].includes(move))
    s.expressions[i].push(move);
  if (move === "welcome") s.met[i] = true;
  else if (move === "sleep") {
    if (rank(s, i) >= 2) s.slept[i] = true;
  } else {
    const kind =
      id === 0
        ? "feather"
        : move === "scratch" || touches.some((a) => a === move)
          ? "pet"
          : move;
    if (!s.likes[i].includes(kind)) s.likes[i].push(kind);
  }
  if (
    [
      "box",
      "water",
      "mirror",
      "tunnel",
      "pair",
      "sun",
      "mail",
      "sleep",
    ].includes(move)
  )
    s.decor = move === "box" && s.decor === "box" ? "lid" : move;
  if (id >= 0) {
    if (!s.found.includes(id)) s.found.push(id);
    const note = s.names[i] + " · " + e.line;
    if (!s.notes[id].includes(note))
      s.notes[id] = [note, ...s.notes[id]].slice(0, 12);
  }
}
export function returnHome(s: State, now: number) {
  if (now - s.last > 60000)
    s.diary = s.names.flatMap((n, i) =>
      s.met[i]
        ? [
            n +
              [
                "在窗边蹲了好久，最后只洗了半边脸。",
                "把羽毛放回了你的坐垫。",
                "从纸箱里露出了一只耳朵。",
              ][i],
          ]
        : [],
    );
  s.last = Math.max(s.last, now);
}

// Distance in CSS pixels, height in room units. A tap always tosses the toy.
export function releaseToy(distance: number, height: number) {
  return distance < 9 || height >= 0.9 ? "high" : "low";
}
