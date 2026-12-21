import { Tracks } from "./tracks.ts";
import { angle, clamp, pt, type Point, distance } from "./roam.ts";
import { floorAt } from "./valley.ts";

export const DAY = 180;
export const shifts = [
  {
    name: "边牧",
    key: "border-collie",
    role: "巡林邮差",
    goods: "信件",
    to: "杏花渡花铺",
    start: 1,
    v: 4.36,
    scale: 1.72,
    stride: 2.3,
    commute: [
      [-92, -56],
      [-92, -51],
      [-73, -51],
    ],
    run: [
      [-73, -51],
      [-73, 65],
      [-63, 65],
    ],
  },
  {
    name: "母马",
    key: "horse",
    role: "运粮员",
    goods: "麦袋",
    to: "青苹谷面包房",
    start: 3,
    v: 4.9,
    scale: 1.23,
    stride: 2.8,
    commute: [
      [92, -56],
      [92, -50],
      [72, -50],
    ],
    run: [
      [72, -50],
      [72, 68.6],
      [28, 68.6],
      [28, 59.6],
    ],
  },
  {
    name: "虎斑猫",
    key: "domestic-cat",
    role: "花艺师",
    goods: "杏花",
    to: "松针岭驿站",
    start: 5,
    v: 2.87,
    scale: 2.45,
    stride: 1.42,
    commute: [
      [-39, 59.5],
      [-39, 66],
      [-59, 66],
    ],
    run: [
      [-59, 66],
      [-71, 66],
      [-71, -49],
      [-67, -49],
    ],
  },
  {
    name: "小鹿",
    key: "roe-fawn",
    role: "育苗员",
    goods: "幼苗",
    to: "西岸苗床",
    start: 2,
    v: 2.7,
    scale: 1.65,
    stride: 1.43,
    commute: [
      [39, 59.5],
      [39, 64.45],
      [56, 64.45],
    ],
    run: [
      [56, 64.45],
      [-13, 64.45],
      [-13, 56],
    ],
  },
  {
    name: "野兔",
    key: "brown-hare",
    role: "播种员",
    goods: "种子",
    to: "东岸苗床",
    start: 7,
    v: 2.24,
    scale: 1.65,
    stride: 1.32,
    commute: [
      [79, 59.5],
      [79, 66.2],
      [61, 66.2],
    ],
    run: [
      [61, 66.2],
      [-7, 66.2],
      [-7, 56],
    ],
  },
] as const;
type XY = readonly [number, number];
const mix = (a: Point, b: Point, k: number) =>
  pt(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k);
const smooth = (u: number) => {
  u = clamp(u, 0, 1);
  return u * u * (3 - 2 * u);
};
// Round corners, then integrate a speed envelope along arc length.
// The same table runs in reverse on the way home.
export class Lane {
  samples: { p: Point; h: number; s: number; t: number; v: number }[] = [];
  duration = 0;
  constructor(nodes: readonly XY[], v: number) {
    const path = nodes.map(([x, z]) => pt(x, z)),
      points = [path[0]];
    function line(p: Point) {
      const a = points.at(-1)!,
        n = Math.ceil(distance(a, p) / 0.14);
      for (let j = 1; j <= n; j++) points.push(mix(a, p, j / n));
    }
    for (let j = 1; j < path.length - 1; j++) {
      const b = path[j],
        a = path[j - 1],
        c = path[j + 1];
      const r = Math.min(3, distance(a, b) * 0.44, distance(b, c) * 0.44);
      const left = mix(b, a, r / distance(a, b)),
        right = mix(b, c, r / distance(b, c));
      line(left);
      for (let k = 1; k <= 24; k++) {
        const u = k / 24;
        points.push(mix(mix(left, b, u), mix(b, right, u), u));
      }
    }
    line(path.at(-1)!);
    const list = this.samples;
    let s = 0;
    for (const [i, p] of points.entries()) {
      const prev = points[i - 1] ?? p,
        next = points[i + 1] ?? p;
      s += distance(prev, p);
      const slope =
        (floorAt(next.x, next.z) - floorAt(prev.x, prev.z)) /
        distance(prev, next);
      list.push({
        p,
        h: Math.atan2(next.z - prev.z, next.x - prev.x),
        s,
        t: 0,
        v: !i || i === points.length - 1 ? 0 : v / Math.hypot(1, slope),
      });
    }
    for (let i = 1; i < list.length; i++) {
      const a = list[i - 1],
        b = list[i],
        d = b.s - a.s;
      b.v = Math.min(
        b.v,
        Math.sqrt(a.v * a.v + 7 * d),
        Math.sqrt((5 * d) / (0.00001 + Math.abs(angle(b.h - a.h)))),
      );
    }
    for (let i = list.length - 2; i >= 0; i--) {
      const a = list[i],
        b = list[i + 1];
      a.v = Math.min(a.v, Math.sqrt(b.v * b.v + 8 * (b.s - a.s)));
    }
    for (let i = 1; i < list.length; i++) {
      const a = list[i - 1],
        b = list[i];
      b.t = a.t + (2 * (b.s - a.s)) / (b.v + a.v);
    }
    this.duration = list.at(-1)!.t;
  }
  at(t: number, back = false) {
    const a = this.samples;
    t = clamp(back ? this.duration - t : t, 0, this.duration);
    let lo = 0,
      hi = a.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (a[m].t < t) lo = m;
      else hi = m;
    }
    const l = a[lo],
      r = a[hi],
      fraction = (t - l.t) / (r.t - l.t),
      speed = l.v + (r.v - l.v) * fraction,
      // Integrate the velocity ramp so a starting paw doesn't slide forward.
      u = (fraction * (l.v + speed)) / (l.v + r.v);
    return {
      ...mix(l.p, r.p, u),
      heading: l.h + angle(r.h - l.h) * u + (back ? Math.PI : 0),
      speed,
    };
  }
}
export function clock(t: number) {
  const min = Math.floor(360 + 5 * (t % DAY));
  return (
    String(Math.floor(min / 60)).padStart(2, "0") +
    ":" +
    String(min % 60).padStart(2, "0")
  );
}
export class Worker extends Tracks {
  spec;
  commute: Lane;
  run: Lane;
  arrive: number;
  depart: number;
  reach: number;
  leave: number;
  returned: number;
  off: number;
  bed: number;
  action = "";
  carrying = false;
  delivered = false;
  pivot = 0;
  dip = 0;
  readonly id: number;
  constructor(id: number) {
    super();
    this.id = id;
    const a = (this.spec = shifts[id]);
    this.scale = a.scale;
    this.commute = new Lane(a.commute, a.v * 0.78);
    this.run = new Lane(a.run, a.v);
    this.arrive = a.start + this.commute.duration;
    this.depart = this.arrive + 5;
    this.reach = this.depart + this.run.duration;
    this.leave = this.reach + 8;
    this.returned = this.leave + this.run.duration;
    this.off = this.returned + 6;
    this.bed = this.off + this.commute.duration;
    this.set(0);
  }
  get gait():
    | "idle"
    | "sit"
    | "walk"
    | "trot"
    | "alert"
    | "bound"
    | "run"
    | "forage"
    | "graze" {
    if (this.speed < 0.08 && this.pivot < 0.08) {
      if (this.id === 3) return this.dip > 0.35 ? "graze" : "alert";
      if (this.id === 4) return this.dip > 0.35 ? "forage" : "alert";
      if (this.id === 1) return this.dip > 0.35 ? "graze" : "idle";
      return this.action === "居家休息" ? "sit" : "idle";
    }
    if (this.id === 4) return this.speed > 1.8 ? "run" : "bound";
    return this.speed > this.spec.v * 0.49 ? "trot" : "walk";
  }
  set(time: number) {
    const t = time % DAY,
      a = this.spec,
      dt = time - this.time,
      old = this.heading;
    this.time = time;
    this.carrying = t >= this.arrive + 2.5 && t < this.reach + 2.6;
    this.delivered = t >= this.reach + 2.6;
    this.dip = 0;
    const still = (
      lane: Lane,
      back: boolean,
      next: Lane,
      nextBack: boolean,
      u: number,
      duration: number,
      action: string,
    ) => {
      const here = lane.at(lane.duration, back);
      const turn = angle(next.at(0, nextBack).heading - here.heading);
      here.heading += turn * smooth((u - duration + 1.65) / 1.62);
      if (action !== "居家休息")
        this.dip = smooth((u - 1) / 1.2) * (1 - smooth((u - 2.75) / 0.86));
      this.action = action;
      return here;
    };
    if (t < a.start || t >= this.bed)
      Object.assign(
        this,
        still(
          this.commute,
          true,
          this.commute,
          false,
          t >= this.bed ? t - this.bed : t + DAY - this.bed,
          DAY - this.bed + a.start,
          "居家休息",
        ),
      );
    else if (t < this.arrive) {
      this.action = "去上班";
      Object.assign(this, this.commute.at(t - a.start));
    } else if (t < this.depart)
      Object.assign(
        this,
        still(
          this.commute,
          false,
          this.run,
          false,
          t - this.arrive,
          5,
          "准备" + a.goods,
        ),
      );
    else if (t < this.reach) {
      this.action = ["送信", "运粮", "送花", "运苗", "送种"][this.id];
      Object.assign(this, this.run.at(t - this.depart));
    } else if (t < this.leave)
      Object.assign(
        this,
        still(
          this.run,
          false,
          this.run,
          true,
          t - this.reach,
          8,
          ["投递", "卸粮", "插花", "移栽", "播种"][this.id],
        ),
      );
    else if (t < this.returned) {
      this.action = "返回工坊";
      Object.assign(this, this.run.at(t - this.leave, true));
    } else if (t < this.off)
      Object.assign(
        this,
        still(
          this.run,
          true,
          this.commute,
          true,
          t - this.returned,
          6,
          "收工整理",
        ),
      );
    else {
      this.action = "下班回家";
      Object.assign(this, this.commute.at(t - this.off, true));
    }
    this.pivot =
      this.speed < 0.08 && dt > 0 && dt < 0.3
        ? Math.min(1, (Math.abs(angle(this.heading - old)) / dt) * 0.53)
        : 0;
    if (dt > 0 && dt < 0.3)
      this.phase += dt * (this.pivot * 1.6 + this.speed / this.spec.stride);
    this.refresh();
  }
  frame() {
    return {
      seconds: this.time,
      heading: this.heading,
      gait: this.gait,
      stridePhase: this.phase,
      strideWeight: Math.max(0.56 * this.pivot, clamp(this.speed / 0.8, 0, 1)),
      strideSeconds: clamp(
        this.spec.stride / Math.max(0.01, this.speed),
        0.26,
        1.4,
      ),
      turning: this.pivot > 0.08,
      lookDown: this.dip * 0.88,
      lookYaw: 0.12 * Math.sin(this.time * 1.1),
    };
  }
}
export const team = () => shifts.map((_, i) => new Worker(i));
