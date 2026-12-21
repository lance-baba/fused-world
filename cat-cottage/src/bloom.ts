// One local calendar day = one reproducible set of flower arrangements.
// No streak penalties. Each cat keeps its own first photo.
import { angle, clamp, distance, pt, Rover, type Point } from "./roam.ts";
export const center = pt(-8.5, 4.6);
export const palette = ["#eb7656", "#e8ae35", "#659c6c", "#8982d3", "#4497bd"];
export function dateKey(date = new Date()) {
  return (
    date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate()
  );
}
export const bloomDefaults = () => ({
  games: 0,
  day: 0,
  days: 0,
  today: 0,
  best: 0,
  petals: 0,
  photos: {} as Record<string, string>,
  rain: true,
});
type Book = ReturnType<typeof bloomDefaults>;
export function validBook(b: Book) {
  const n = (v: number, max = 99999999) =>
    Number.isSafeInteger(v) && v >= 0 && v <= max;
  return (
    !!b &&
    typeof b === "object" &&
    !Array.isArray(b) &&
    n(b.games) &&
    n(b.day) &&
    n(b.days, b.games) &&
    n(b.today, b.best) &&
    n(b.best, 5) &&
    n(b.petals, 31) &&
    b.petals.toString(2).replaceAll("0", "").length <= b.games &&
    typeof b.rain === "boolean" &&
    !!b.photos &&
    typeof b.photos === "object" &&
    !Array.isArray(b.photos) &&
    Object.keys(b.photos).every((k) => !!(b.petals & (1 << Number(k)))) &&
    (b.games === 0
      ? !(b.day || b.days || b.best || b.petals || b.today)
      : !!(b.day && b.days && b.best && b.petals && b.today))
  );
}
export function celebrate(
  b: Book,
  game: Bloom,
  breed: number,
  picture: () => string,
) {
  if (
    !game.done ||
    game.saved ||
    !Number.isInteger(breed) ||
    breed < 0 ||
    breed > 4
  )
    return false;
  const photo = !b.photos[breed] ? picture() : "";
  game.saved = true;
  if (photo) b.photos[breed] = photo;
  b.games = Math.min(99999999, b.games + 1);
  if (b.day !== game.day) {
    b.day = game.day;
    b.today = 0;
    b.days = Math.min(b.days + 1, b.games);
  }
  b.today = Math.max(b.today, game.record);
  b.best = Math.max(b.best, game.record);
  b.petals |= 1 << breed;
  return true;
}
export const chapters = [
  ["花毯初见", "引蝴蝶去花朵旁，等猫咪伸爪", "第一朵花落在了它的爪尖。"],
  [
    "借把梳子",
    "邀请客厅伙伴互相舔毛",
    "有朋友的地方，连耳朵后面也洗得干干净净。",
  ],
  ["留张合影", "在大客厅给喜欢的猫拍照", "快门响了，它恰好也在看你。"],
  [
    "草地上的朋友",
    "和任意一位村庄伙伴互动三次",
    "听见熟悉的脚步，它会跑过来迎接你。",
  ],
  [
    "五色花笺",
    "和五种猫咪各玩完一次扑蝶",
    "五张花笺拼在一起，整个客厅都下起了花雨。",
  ],
];
export function achievements(s: {
  bloom: Book;
  stamps: number[];
  collected: number[];
  bonds: number[];
}) {
  return [
    s.bloom.games > 0,
    s.stamps.includes(1),
    s.collected.length > 0,
    s.bonds.some((n) => n >= 3),
    s.bloom.petals === 31,
  ];
}
export const games = ["杏花初开", "微风拂过", "满庭飞花"];
export class Bloom {
  cat = new Rover(0);
  flowers: Point[] = [];
  caught = 0;
  saved = false;
  record = 0;
  combo = 0;
  elapsed = 0;

  last = -99;
  target = -1;
  lure = pt(0, 0);
  cursor = pt(0, 0);

  day: number;
  level: number;
  private wave = 0;
  private acted = false;
  constructor(level: number, day: number, breed: number) {
    this.level = level;
    this.day = day;
    let seed = (day ^ Math.imul(0x45d9f3b, 1 + level)) >>> 0;
    const rand = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    rand();
    rand();
    this.wave = rand() * Math.PI * 2;
    const total = 3 + level;
    for (let j = 0; j < total; j++) {
      const a = (Math.PI * 2 * j) / total + this.wave;
      this.flowers.push(
        pt(center.x + Math.sin(a) * 3.76, center.z + Math.cos(a) * 3.35),
      );
    }

    this.cursor = pt(center.x + 1.82, center.z - 0.52);
    this.lure = { ...this.cursor };
    const c = this.cat;
    c.x = center.x;
    c.z = center.z;
    c.heading = 0.36;
    c.activity = "sit";
    c.reach = [1.4, 1.06, 1.54, 1.22, 1.4][breed];
    c.drive = (h) => this.tick(h);
  }
  get done() {
    return this.caught === this.flowers.length;
  }
  get burst() {
    return this.elapsed - this.last;
  }
  step(dt: number) {
    this.cat.step(dt);
  }
  aim(p: Point, lock = -1) {
    if (this.done || this.burst < 0.32 || !Number.isFinite(p.x + p.z)) return;
    this.acted = true;
    this.target = lock >= this.caught && lock < this.flowers.length ? lock : -1;
    this.cursor = pt(
      clamp(p.x, center.x - 4.15, center.x + 4.15),
      clamp(p.z, center.z - 3.9, center.z + 3.9),
    );
  }
  private tick(h: number) {
    const c = this.cat;
    this.elapsed += h;

    if (this.level > 0) {
      const w = this.wave + Math.sin(this.elapsed * 0.74) * this.level * 0.23;
      for (let j = this.caught; j < this.flowers.length; j++) {
        const a = (Math.PI * 2 * j) / this.flowers.length + w;
        this.flowers[j] = pt(
          center.x + Math.sin(a) * 3.76,
          center.z + Math.cos(a) * 3.35,
        );
      }
    }
    c.bat = this.burst < 0.4 ? Math.sin((Math.PI * this.burst) / 0.4) : 0;
    if (this.done || !this.acted || this.burst < 0.4) {
      c.speed = 0;
      c.mode = "rest";
      if (this.done && this.burst > 0.45) {
        const delta = angle(0.14 - c.heading);
        c.heading += clamp(delta, -h * 4, h * 4);
        c.activity = Math.abs(delta) < 0.14 ? "sit" : "idle";
        c.watch = undefined;
      }
      return;
    }
    const goal = this.flowers[this.caught];
    if (this.target >= 0) this.cursor = this.flowers[this.target];
    const fly = Math.min(
      1,
      (h * 12) / Math.max(0.001, distance(this.cursor, this.lure)),
    );
    this.lure.x += (this.cursor.x - this.lure.x) * fly;
    this.lure.z += (this.cursor.z - this.lure.z) * fly;
    const delta = angle(
      Math.atan2(this.lure.x - c.x, this.lure.z - c.z) - c.heading,
    );
    c.heading += clamp(delta, -h * 5.6, h * 5.6);
    c.watch = clamp(delta, -0.49, 0.49);
    const d = distance(c, this.lure) - c.reach;
    const v =
      Math.min(7.6, Math.sqrt(28 * Math.abs(d))) * Math.max(0, Math.cos(delta));
    const desired = d > 0.035 ? v : d < -0.07 ? -Math.min(1.8, v) : 0;
    const speed = c.speed + clamp(desired - c.speed, -h * 17, h * 13);
    const step = clamp(speed * h, Math.min(0, d), Math.max(0, d));
    c.x = clamp(
      c.x + step * Math.sin(c.heading),
      center.x - 4.32,
      center.x + 4.32,
    );
    c.z = clamp(c.z + step * Math.cos(c.heading), center.z - 4, center.z + 4);
    c.speed = step / h;
    c.mode = Math.abs(c.speed) < 0.03 ? "rest" : c.speed > 5 ? "run" : "walk";
    c.activity = "idle";
    if (
      distance(goal, this.lure) < 0.56 &&
      Math.abs(d) < 0.28 &&
      Math.abs(delta) < 0.31 &&
      Math.abs(speed) < 2.9
    ) {
      this.combo = this.burst <= 5 ? this.combo + 1 : 1;
      this.record = Math.max(this.record, this.combo);
      this.last = this.elapsed;
      this.caught++;
      this.target = -1;
      this.acted = false;

      c.speed = 0;
      c.mode = "rest";
    }
  }
}
