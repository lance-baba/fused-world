import { Tracks } from "./tracks.ts";
import { DAY, Lane, Worker, shifts } from "./shifts.ts";
import { angle, clamp } from "./roam.ts";
import type { Loc } from "./valley.ts";

// Open lawns between the cottages. The home threshold is outside the lawn.
export const lawns = [
  [-101, -84, -54, -45],
  [84, 101, -54, -45],
  [-46, -29, 60, 70],
  [34, 46, 60, 70],
  [74, 85, 60, 70],
] as const;
export const habitats = [
  "松果草坪",
  "风麦牧场",
  "杏花猫庭",
  "林荫鹿苑",
  "苜蓿兔丘",
];
export const activities = [
  ["闻草丛", "坐下歇脚", "吐舌散热", "趴着打盹"],
  ["低头吃草", "听风", "望向远处", "休息"],
  ["舔毛洗脸", "坐着晒太阳", "盯着蝴蝶", "蜷起打盹"],
  ["啃嫩草", "侧耳听", "林间张望", "树下休息"],
  ["找苜蓿", "竖耳倾听", "闻花香", "安静休息"],
];
const rests = [
  ["idle", "sit", "pant", "sleep"],
  ["graze", "alert", "idle", "rest"],
  ["groom", "sit", "idle", "sleep"],
  ["graze", "alert", "alert", "rest"],
  ["forage", "alert", "forage", "idle"],
] as const;
export const foods = ["肉干", "苹果", "鱼干", "嫩叶", "苜蓿"];
export const strokes = [
  "挠挠耳后",
  "轻抚鬃毛",
  "挠挠下巴",
  "轻抚额头",
  "摸摸脑袋",
];
export type Care = "call" | "feed" | "pet";
const ease = (x: number) => {
  const v = clamp(x, 0, 1);
  return v * v * (3 - 2 * v);
};
function random(seed: number) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296;
}
// At most one outing on alternate days. No animal has a daily assignment.
export function occasion(day: number, seed: number) {
  if (day % 2 === 0) return -1;
  const draw = random(Math.imul(day, 0x91e10da5) ^ seed);
  draw();
  return [0, 2, 1, 3, 4, 0, 2][Math.floor(draw() * 7)];
}
type Spot = readonly [number, number];
type Leg = {
  lane: Lane;
  begin: number;
  depart: number;
  stop: number;
  end: number;
  from: number;
  kind: number;
  care?: Care;
  home: boolean;
  fast: boolean;
};
const dist = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export class Resident extends Tracks {
  readonly id: number;
  readonly spec;
  readonly outing: Worker;
  action = "";
  carrying = false;
  delivered = false;
  event = false;
  pivot = 0;
  dip = 0;
  yaw = 0;
  care?: Care;
  bond = 0;
  private rest = 1;
  private day = -1;
  private seed = -1;
  private legs: Leg[] = [];
  private greeted = false;
  private reaction = -100;
  private at = 0;
  private moving = false;
  private response?: Care;
  constructor(i: number) {
    super();
    this.id = i;
    this.outing = new Worker(i);
    this.spec = shifts[i];
    this.scale = this.spec.scale;
  }
  get home() {
    return this.action === "居家休息";
  }
  get cargoTime() {
    return this.event ? this.time % DAY : -100;
  }
  get gait():
    | (typeof rests)[number][number]
    | "walk"
    | "stalk"
    | "bound"
    | "run"
    | "canter"
    | "trot" {
    if (this.event) return this.outing.gait;
    if (this.speed < 0.08 && this.pivot < 0.08)
      return rests[this.id][this.rest];
    if (this.id === 4) return this.speed > 1.85 ? "run" : "bound";
    if (this.id === 2 && this.speed < 0.95 && !this.response) return "stalk";
    if (this.id === 0 && this.speed > 3.8) return "run";
    if (this.id === 1 && this.speed > 4.4) return "canter";
    return this.speed > this.spec.v * 0.48 ? "trot" : "walk";
  }
  private plan(
    start: number,
    point: Spot,
    heading: number,
    care?: Care,
    eye?: Loc,
  ) {
    const i = this.id,
      home = this.spec.commute[0],
      [l, r, b, limit] = lawns[i];
    const f =
      i === 3 && [1, 4].includes(occasion(this.day, this.seed)) ? 63.9 : limit;
    const rand = random(
      this.seed ^
        Math.imul(this.day + 1, 132719) ^
        Math.imul(i + 7, 0x74cb9) ^
        Math.floor(start * 100),
    );
    const legs: Leg[] = [];
    let t = start,
      kind = -1,
      energy = 0.86,
      hunger = rand() * 0.5;
    const append = (
      dest: Spot,
      speed: number,
      stay: number,
      k: number,
      returning = false,
      c?: Care,
    ) => {
      const threshold: Spot = [home[0], b + 1.1];
      const lane = new Lane(
        dist(point, threshold) < 0.24 || dist(dest, threshold) < 0.24
          ? [point, dest]
          : returning || point === home
            ? [point, threshold, dest]
            : [point, dest],
        speed,
      );
      const turn = angle(lane.at(0).heading - heading);
      const depart = t + Math.abs(turn) * 0.44 + 0.14,
        stop = depart + lane.duration,
        end = stop + stay;
      legs.push({
        lane,
        begin: t,
        depart,
        stop,
        end,
        from: heading,
        kind: k,
        care: c,
        home: returning,
        fast: speed > this.spec.v * 0.65,
      });
      heading = lane.at(lane.duration).heading;
      point = dest;
      t = end;
    };
    if (care) {
      const dir = eye
        ? Math.atan2(eye.z - point[1], eye.x - point[0])
        : heading + 2.09;
      const gap = [1.45, 2.45, 1.12, 1.28, 1][i];
      const reach = eye
        ? clamp(Math.hypot(eye.x - point[0], eye.z - point[1]) - gap, 0, 5)
        : care === "call"
          ? 3.5
          : 0.65;
      const dest: Spot = [
        clamp(point[0] + reach * Math.cos(dir), l, r),
        clamp(point[1] + reach * Math.sin(dir), b, f),
      ];
      if (dist(point, dest) > 0.25)
        append(
          dest,
          this.spec.v * (care === "call" ? 0.78 : 0.4),
          4.6,
          1,
          false,
          care,
        );
      else {
        // Stay beside the player instead of walking through them.
        const lane = new Lane(
          [point, [point[0] + Math.cos(dir), point[1] + Math.sin(dir)]],
          1,
        );
        const stop = t + Math.abs(angle(dir - heading)) * 0.44 + 0.14;
        legs.push({
          lane,
          begin: t,
          depart: stop,
          stop,
          end: stop + 4.6,
          from: heading,
          kind: 1,
          care,
          home: false,
          fast: false,
        });
        heading = dir;
        t = stop + 4.6;
      }
    }
    while (t < 143) {
      const active =
        energy > 0.32 && rand() < (i === 0 || i === 4 ? 0.64 : 0.37);
      const hungry = hunger > 0.64 && i !== 2;
      const k =
        energy < 0.24
          ? 3
          : hungry
            ? 0
            : (kind + 1 + Math.floor(rand() * 2)) % 3;
      const speed =
        this.spec.v * (active ? 0.77 + rand() * 0.23 : 0.28 + rand() * 0.19);
      let dest: Spot;
      do {
        const edge = rand() < 0.5 ? b + 0.28 : f - 0.28;
        dest = [
          l + (r - l) * rand(),
          k === 0 || k === 3 ? edge : b + (f - b) * rand(),
        ];
      } while (dist(dest, point) < 2.5);
      const length = dist(point, dest);
      // Leave enough time for a relaxed walk back before the day rolls over.
      if (
        t + length / speed + dist(dest, home) / (this.spec.v * 0.65) + 17 >
        175
      )
        break;
      append(dest, speed, k === 3 ? 8 + rand() * 5 : 2.7 + rand() * 4.8, k);
      kind = k;
      energy = k === 3 ? 1 : energy - length * (active ? 0.034 : 0.016);
      hunger = k === 0 ? 0 : hunger + 0.12 + length * 0.021;
    }
    if (dist(point, home) > 0.01)
      append(home, this.spec.v * 0.72, DAY, 3, true);
    this.legs = legs;
  }
  get canRespond() {
    return (
      !this.event &&
      this.at < 135 &&
      this.time - this.reaction > 9 &&
      !this.home &&
      !this.response
    );
  }
  interact(c: Care, eye?: Loc) {
    if (!this.canRespond) return false;
    this.reaction = this.time;
    // Brake along the current tangent before changing direction.
    const d = this.speed * 0.18;
    this.brake = { x: this.x, z: this.z, h: this.heading, v: this.speed };
    this.plan(
      this.at + 0.36,
      [
        this.x + d * Math.cos(this.heading),
        this.z + d * Math.sin(this.heading),
      ],
      this.heading,
      c,
      eye,
    );
    return true;
  }
  private brake?: { x: number; z: number; h: number; v: number };
  set(now: number, seed = 0, eye?: Loc, bond = 0) {
    const day = Math.floor(now / DAY),
      t = now % DAY,
      dt = now - this.time,
      old = this.heading,
      i = this.id;
    this.time = now;
    this.at = t;
    this.bond = bond;
    if (this.day !== day || this.seed !== seed || dt < 0) {
      this.day = day;
      this.seed = seed;
      this.greeted = false;
      this.reaction = -100;
      this.brake = undefined;
      this.event = occasion(day, seed) === i;
      if (!this.event) this.plan(0, this.spec.commute[0], Math.PI / 2);
    }
    this.care = this.response = undefined;
    this.delivered = this.carrying = false;
    this.dip = this.pivot = 0;
    if (this.event) {
      const a = this.outing;
      a.set(now);
      this.x = a.x;
      this.z = a.z;
      this.speed = a.speed;
      this.heading = a.heading;
      this.action =
        (
          {
            去上班: "出门散步",
            返回工坊: "沿原路回去",
            收工整理: "停下歇脚",
            下班回家: "慢慢回家",
          } as Record<string, string>
        )[a.action] ?? a.action;
      this.delivered = a.delivered;
      this.carrying = a.carrying;
      this.phase = a.phase;
      this.refresh();
      return;
    }
    const leg = this.legs.find((l) => t < l.end) ?? this.legs.at(-1)!;
    this.response = leg.care;
    const p = leg.lane.at(Math.min(t, leg.stop) - leg.depart);
    Object.assign(this, p);
    this.rest = leg.kind;
    const u = t - leg.stop;
    this.moving = u < 0;
    if (this.brake && t < leg.begin) {
      const { x, z, h, v } = this.brake,
        k = clamp((now - this.reaction) / 0.36, 0, 1);
      this.heading = h;
      this.speed = v * (1 - k);
      this.x = x + Math.cos(h) * v * 0.36 * k * (1 - k * 0.5);
      this.z = z + Math.sin(h) * v * 0.36 * k * (1 - k * 0.5);
    } else if (t < leg.depart) {
      this.heading =
        leg.from +
        angle(p.heading - leg.from) *
          ease((t - leg.begin) / (leg.depart - leg.begin));
    }
    this.action = this.moving
      ? leg.home
        ? "慢慢回家"
        : leg.care
          ? "走近你"
          : leg.fast
            ? ["追着风跑", "草地小跑", "扑向花影", "轻快小跑", "蹦蹦跳跳"][i]
            : ["循着气味", "悠闲漫步", "放轻脚步", "寻找嫩草", "四处探索"][i]
      : leg.home
        ? "居家休息"
        : activities[i][leg.kind];
    if (!this.moving && leg.care) {
      this.care = leg.care;
      this.rest = leg.care === "feed" ? (i === 2 ? 2 : 0) : 1;
      this.action =
        leg.care === "feed"
          ? "品尝" + foods[i]
          : leg.care === "pet"
            ? ["眯眼歪头", "低头靠近", "仰起下巴", "放松下来", "安静蹲着"][i]
            : bond >= 3
              ? "认出了你"
              : "好奇地望着你";
    }
    if (!this.moving && (this.care === "feed" || (this.rest === 0 && i !== 2)))
      this.dip = ease(u / 0.65) * (0.82 + 0.15 * Math.sin(now * 4));
    if (this.action === "盯着蝴蝶") this.dip = -0.32;
    if (this.care === "pet")
      this.dip = i === 2 ? -0.4 : 0.26 + 0.15 * Math.sin(u * 3);
    if (dt > 0 && dt < 0.32) {
      this.pivot =
        this.speed < 0.08
          ? Math.min(1, (Math.abs(angle(this.heading - old)) / dt) * 0.52)
          : 0;
      this.phase += dt * (this.pivot * 1.52 + this.speed / this.spec.stride);
    }
    // Familiar animals occasionally approach a visitor, once per encounter.
    const gap = eye ? Math.hypot(eye.x - this.x, eye.z - this.z) : Infinity;
    if (gap > 9) this.greeted = false;
    if (
      eye &&
      bond >= 3 &&
      gap > 3.1 &&
      gap < 5.6 &&
      !this.greeted &&
      this.canRespond &&
      now - this.reaction > 32
    ) {
      const [l, r, b, f] = lawns[i];
      if (eye.x >= l && eye.x <= r && eye.z >= b && eye.z <= f) {
        this.greeted = this.interact("call", eye);
      }
    }
    const near =
      eye && Math.hypot(eye.x - this.x, eye.z - this.z) < (bond >= 3 ? 7 : 4);
    const gaze = near
      ? clamp(
          angle(Math.atan2(eye.z - this.z, eye.x - this.x) - this.heading),
          -0.68,
          0.68,
        )
      : this.care === "call"
        ? 0.53
        : 0.19 * Math.sin(now * 1.7 + i);
    this.yaw += (gaze - this.yaw) * (1 - Math.exp(-Math.abs(dt) * 5));
    this.refresh();
  }
  frame() {
    if (this.event) return this.outing.frame();
    return {
      seconds: this.time,
      heading: this.heading,
      gait: this.gait,
      stridePhase: this.phase,
      strideWeight: Math.max(0.61 * this.pivot, clamp(this.speed / 0.75, 0, 1)),
      strideSeconds: clamp(
        this.spec.stride / Math.max(0.01, this.speed),
        0.26,
        1.4,
      ),
      turning: this.pivot > 0.08,
      lookDown: this.dip,
      lookYaw: this.yaw * (1 - Math.abs(this.dip) * 0.83),
      bite: this.care === "feed" ? 0.5 + 0.5 * Math.sin(this.time * 8) : 0,
    };
  }
}
