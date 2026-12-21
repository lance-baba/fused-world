import { translate } from "./locale.ts";
import type { State } from "./game.ts";
import type { FieldLife } from "./pasture.ts";
export const chapters = ["花园猫庄", "苹果林合院", "松果犬庄", "风车牧场"];
export const stamps = [
  ["追风小队", "同伴 → 追逐玩耍", "三条尾巴先后拐过花毯，谁都不肯落到最后。"],
  ["借把梳子", "同伴 → 互相舔毛", "你替我洗耳朵，换我替你理额头。"],
  ["第三个枕头", "同伴 → 一起睡觉", "刚好还有一个位置，给最后睡着的那只。"],
  ["斑点小跑", "跟拍小鹿，等它出发", "树影掠过背上的白斑，像果园落了一阵花。"],
  [
    "蹦过小径",
    "跟拍野兔，等它跳起来",
    "刚才还在草边，一竖耳朵，已经跳过半条小路。",
  ],
  ["听见啦", "在合院打招呼", "两位邻居停下脚步，听你把招呼打完。"],
  [
    "飞球高手",
    "选边牧，抛球等它送回",
    "衔住球就往回跑，它比你还期待下一回合。",
  ],
  ["稳稳接住", "选德牧，抛球等它送回", "它轻轻把球放回出发的地方。"],
  [
    "小短腿快递",
    "选腊肠犬，抛球等它送回",
    "明明要多跑好几步，送达时尾巴还是翘着的。",
  ],
  [
    "风车下的脚步",
    "跟拍母马，邀请结伴跑",
    "风帆转过一圈，草地上响起两串蹄声。",
  ],
  ["追上妈妈", "跟拍小马，邀请结伴跑", "小马驹迈开步子，跟着妈妈转过弯。"],
  [
    "苹果野餐",
    "在牧场分苹果，等它们低头",
    "苹果一人一份，草尖沾着甜甜的果汁。",
  ],
] as const;
export const designs = ["杏桃", "薄荷", "海盐", "紫藤"];
export const journalDefaults = () => ({
  stamps: [] as number[],
  memories: {} as Record<string, string>,
  quilt: 0,
  lanterns: false,
});
export function earned(s: State, index: number) {
  return index === 0 || s.stamps.length >= index * 3;
}
export function collect(s: State, id: number, picture: () => string) {
  if (!Number.isInteger(id) || !stamps[id] || s.stamps.includes(id))
    return false;
  const photo = picture();
  if (photo) s.memories[id] = photo;
  s.stamps.push(id);
  return true;
}
export function fieldStamp(life: FieldLife) {
  if (life.stage === "done") return 6 + life.selected;
  if (life.stage === "race" && life.elapsed > 1 && life.current.speed > 3.6)
    return 9 + life.selected;
  if (
    life.stage === "graze" &&
    life.elapsed > 1.6 &&
    life.elapsed < 4.5 &&
    life.animals.every((a) => a.gait === "graze")
  )
    return 11;
  return -1;
}
export function journalPage(s: State) {
  const count = s.stamps.length,
    complete = count === stamps.length;
  const chapter = (name: string, i: number) => {
    const tasks = stamps.slice(i * 3, i * 3 + 3);
    return (
      '<section class="leaf"><h3>0' +
      (i + 1) +
      "　" +
      name +
      "</h3><div>" +
      tasks
        .map(([title, hint], j) => {
          const k = i * 3 + j,
            photo = s.memories[k],
            done = s.stamps.includes(k);
          return (
            '<button class="ticket ' +
            (done ? "inked" : "") +
            '" data-do="stamp' +
            k +
            '">' +
            (photo
              ? '<img alt="纪念照" src="' + photo + '">'
              : "<i>" +
                (done ? "✓" : String(k + 1).padStart(2, "0")) +
                "</i>") +
            "<b>" +
            title +
            "</b><small>" +
            (done ? "查看纪念照" : hint) +
            "</small></button>"
          );
        })
        .join("") +
      "</div></section>"
    );
  };
  return (
    '<div class="journal"><div class="ribbon"><b>' +
    (complete ? "杏子湾 · 满印纪念" : "收集十二个相遇瞬间") +
    "</b><span>" +
    count +
    ' / 12</span></div><progress max="12" value="' +
    count +
    '"></progress><small>' +
    (complete
      ? "集齐啦！去广场点亮灯会，也可以留下一张全村明信片。"
      : "点任意印记去拜访。亲眼看到这一幕，手帐会自动留影。") +
    "</small>" +
    (complete
      ? '<div class="grid"><button data-do="lanterns">' +
        (s.lanterns ? "切回白天" : "点亮灯会") +
        '</button><button data-do="postcard">下载明信片</button></div>'
      : "") +
    chapters.map(chapter).join("") +
    '<h3>客厅花毯</h3><div class="fabrics">' +
    designs
      .map(
        (name, i) =>
          '<button data-do="cloth' +
          i +
          '" aria-pressed="' +
          (s.quilt === i) +
          '" ' +
          (earned(s, i) ? "" : "disabled") +
          ">" +
          name +
          "<small>" +
          (earned(s, i)
            ? s.quilt === i
              ? "已铺好"
              : "换这款"
            : i * 3 + " 枚解锁") +
          "</small></button>",
      )
      .join("") +
    '</div><button data-do="shots">我的照片 · ' +
    s.shots.length +
    "</button></div>"
  );
}
// Use taller frames for portrait rows. Mixed-device pages get a
// softly coloured margin instead of cropping a landscape photograph.
export function rowHeight(ratios: number[]) {
  return Math.round(395 * Math.min(1.06, Math.max(0.55, ...ratios)));
}
export async function postcard(s: State) {
  const images = await Promise.all(
    stamps.map(async (_, i) => {
      if (!s.memories[i]) return;
      const im = new Image();
      im.src = s.memories[i];
      try {
        await im.decode();
        return im;
      } catch {
        return;
      }
    }),
  );
  const rows = chapters.map((_, i) =>
    rowHeight(
      images
        .slice(i * 3, i * 3 + 3)
        .map((im) => (im ? im.height / im.width : 0)),
    ),
  );
  const c = document.createElement("canvas");
  c.width = 1400;
  c.height = 248 + rows.reduce((a, b) => a + b + 92, 0);
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff3d8";
  g.fillRect(0, 0, c.width, c.height);
  g.textAlign = "center";
  g.fillStyle = "#2e5c50";
  g.font = "bold 68px sans-serif";
  g.fillText(translate("杏子湾 · 相遇手帐"), 700, 107);
  g.fillStyle = "#ad6540";
  g.font = "bold 26px sans-serif";
  g.fillText(translate("猫猫又忘了     /     12 个一起度过的瞬间"), 700, 168);
  let y = 213;
  for (const [i, [title]] of stamps.entries()) {
    const x = 53 + (i % 3) * 436,
      h = rows[Math.floor(i / 3)];
    g.fillStyle = "#fffcf3";
    g.fillRect(x, y, 419, h + 74);
    const im = images[i];
    g.fillStyle = ["#efbc8e", "#dbe6b7", "#bddfdb", "#d9c6eb"][
      Math.floor(i / 3)
    ];
    g.fillRect(x + 12, y + 12, 395, h);
    if (im) {
      const usedH = Math.min(h, (395 * im.height) / im.width);
      const srcH = (im.width * usedH) / 395;
      g.drawImage(
        im,
        0,
        (im.height - srcH) / 2,
        im.width,
        srcH,
        x + 12,
        y + 12 + (h - usedH) / 2,
        395,
        usedH,
      );
    } else {
      g.fillStyle = "#71452c";
      g.font = "bold 56px sans-serif";
      g.fillText(String(i + 1).padStart(2, "0"), x + 209, y + h / 2 + 32);
    }
    g.fillStyle = "#643c2b";
    g.font = "bold 29px sans-serif";
    g.fillText(translate("✓   " + title), x + 209, y + h + 52, 400);
    if (i % 3 === 2) y += h + 92;
  }
  return c.toDataURL("image/jpeg", 0.92);
}
