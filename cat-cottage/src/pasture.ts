import { Tracks } from "./tracks.ts";
import { angle, clamp, distance, pt, type Point } from "./roam.ts";
export const dogs = ["border-collie", "shepherd-dog", "dachshund"] as const;
export const horses = ["horse", "foal"] as const;
export const names = {
  "border-collie": "边境牧羊犬",
  "shepherd-dog": "德国牧羊犬",
  dachshund: "腊肠犬",
  horse: "栗色母马",
  foal: "小马驹",
};
export type FieldKey = keyof typeof names;
export type Place = "dogs" | "ranch";
export type Order = "fetch" | "sit" | "canter" | "picnic";
export class Runner extends Tracks {
  key: FieldKey;
  lane: number;
  rest = 0;
  target: Point;
  trips = 0;
  turn = 0;
  rolling = false;
  dip = 0;
  carrying = false;
  command?: Order;
  constructor(key: FieldKey, lane: number) {
    super();
    this.key = key;
    this.lane = lane;
    this.scale =
      key === "horse" || key === "foal"
        ? 1.48
        : key === "dachshund"
          ? 2.35
          : 2.08;
    this.z = lane;
    this.x = lane === 0 ? -2 : lane > 0 ? 2.8 : -4;
    this.heading = this.x > 0 ? Math.PI : 0;
    this.target = pt(-this.x * 1.4, lane + 0.35);
  }
  get pony() {
    return this.key === "foal" || this.key === "horse";
  }
  get stride() {
    if (this.pony)
      return (
        (this.key === "foal" ? 0.72 : 1) *
        (this.speed > 5 ? 4.46 : this.speed > 2.3 ? 3.19 : 2.35)
      );
    return (
      (this.key === "dachshund"
        ? 0.59
        : this.key === "border-collie"
          ? 0.87
          : 1) * (this.speed > 4.6 ? 3.36 : this.speed > 2 ? 2.56 : 1.68)
    );
  }
  get gait():
    "graze" | "walk" | "canter" | "trot" | "sit" | "idle" | "pant" | "run" {
    if (this.pony)
      return this.speed < 0.08
        ? "graze"
        : this.speed > 5
          ? "canter"
          : this.speed > 2.3
            ? "trot"
            : "walk";
    if (this.speed < 0.08) {
      if (this.turn > 0.1) return "walk";
      if (this.command === "sit") return "sit";
      if (this.command === "fetch") return "idle";
      return this.trips % 3 === 1
        ? "pant"
        : this.trips % 3 === 2
          ? "sit"
          : "idle";
    }
    return this.speed > 4.6 ? "run" : this.speed > 2 ? "trot" : "walk";
  }
  frame() {
    this.refresh();
    const pivot = this.turn > 0.1 && this.speed < 0.08;
    return {
      seconds: this.time,
      heading: this.heading,
      gait: this.gait,
      stridePhase: this.phase,
      strideSeconds: clamp(this.stride / Math.max(0.1, this.speed), 0.26, 1.23),
      strideWeight: pivot ? 0.62 : clamp(this.speed / 1.2, 0, 1),
      turning: pivot,
      lookDown: this.pony ? undefined : this.dip * 0.94,
    };
  }
  walk(dt: number) {
    this.time += dt;
    this.rest -= dt;
    this.dip += clamp(Number(this.rolling) - this.dip, -dt * 3.8, dt * 3.8);
    const d = distance(this, this.target);
    const delta = angle(
      Math.atan2(this.target.z - this.z, this.target.x - this.x) - this.heading,
    );
    const waiting = this.rest > 0 || d < 1e-5 || this.command === "sit";
    const yaw = waiting ? 0 : clamp(delta, -4.5 * dt, 4.5 * dt);
    this.heading += yaw;
    this.turn +=
      ((Math.abs(yaw) / dt) * 0.22 - this.turn) * (1 - Math.exp(-16 * dt));
    const pace =
      this.command === "fetch" ? 7.6 : [3.8, 1.82, 5.5][this.trips % 3];
    const desired =
      waiting || Math.abs(delta) > 0.17
        ? 0
        : Math.min(
            pace * (this.key === "dachshund" ? 0.72 : 1),
            Math.sqrt(28 * d),
          );
    const advance =
      waiting || Math.abs(delta) > 0.17
        ? 0
        : Math.min(
            d,
            dt * (this.speed + clamp(desired - this.speed, -17 * dt, 12 * dt)),
          );
    this.speed = advance / dt;
    this.phase += advance / this.stride + Math.abs(yaw) * 0.42;
    if (advance) {
      this.x += ((this.target.x - this.x) * advance) / d;
      this.z += ((this.target.z - this.z) * advance) / d;
    }
    if (d < 1e-5 && !this.command && this.rest <= 0) {
      this.trips++;
      const seed = this.trips * 2.33 + this.lane;
      this.rest = 1.7 + 1.17 * Math.cos(seed);
      this.target = pt(
        (this.x > 0 ? -1 : 1) * (4.4 + 1.38 * Math.sin(seed)),
        this.lane + 0.57 * Math.cos(seed),
      );
    }
  }
}
export class FieldLife {
  animals: Runner[];
  selected = 0;
  place: Place;
  time = 0;
  elapsed = 0;
  running?: Order;
  stage:
    "free" | "throw" | "pick" | "return" | "done" | "race" | "graze" | "sit" =
    "free";
  start = pt(0, 0);
  end = pt(0, 0);
  ball = { x: 0, y: 0, z: 0 };
  private clock = 0;
  private curve = 1.9;
  private rate = 0;
  private side = 1;
  constructor(place: Place) {
    this.place = place;
    this.animals =
      place === "dogs"
        ? [
            new Runner(dogs[0], 0),
            new Runner(dogs[1], -3.9),
            new Runner(dogs[2], 3.9),
          ]
        : horses.map((k) => new Runner(k, 0));
    if (place === "ranch") this.herd(0);
  }
  get current() {
    return this.animals[this.selected];
  }
  select(i: number) {
    if (i === this.selected || !this.animals[i]) return;
    if (this.place === "dogs") this.stop();
    this.selected = i;
  }
  stop() {
    const a = this.current;
    if (!a.pony && this.running) {
      a.rest = 0.48;
      a.target = pt(a.x > 0 ? -4.6 : 4.6, a.lane);
      a.speed = 0;
    }
    a.rolling = a.carrying = false;
    a.command = this.running = undefined;
    this.stage = "free";
  }
  order(order: Order) {
    if ((this.place === "dogs") !== (order === "fetch" || order === "sit"))
      return;
    this.stop();
    const a = this.current;
    this.running = a.command = order;
    this.elapsed = this.clock = 0;
    if (order === "fetch") {
      this.start = pt(a.x, a.z);
      this.side = a.x > 0 ? -1 : 1;
      this.end = pt(this.side * 6.85, a.z);
      this.ball = { ...this.start, y: 1.7 };
      this.stage = "throw";
      a.target = pt(this.end.x - this.side * this.reach, a.z);
      a.rest = 0.32;
    } else
      this.stage =
        order === "picnic" ? "graze" : order === "canter" ? "race" : "sit";
  }
  get reach() {
    return [1.18, 1.5, 0.964][this.selected];
  }
  private retrieve() {
    const a = this.current;
    if (this.stage === "throw") {
      const u = Math.min(1, this.elapsed / 1.12);
      this.ball.x = this.start.x + (this.end.x - this.start.x) * u;
      this.ball.z = this.start.z;
      this.ball.y =
        0.16 +
        (1 - u) * 1.54 +
        6.7 * u * (1 - u) +
        Math.max(0, 0.32 * Math.sin((this.elapsed - 1.12) * 14)) *
          clamp(1 - (this.elapsed - 1.12) * 2.3, 0, 1) *
          Number(u === 1);
      if (distance(a, a.target) < 1e-5 && u === 1) {
        this.stage = "pick";
        this.clock = 0;
        a.rolling = true;
      }
    } else if (this.stage === "pick" && this.clock > 0.46) {
      a.carrying = true;
      a.rolling = false;
      this.stage = "return";
      this.clock = 0;
      a.target = pt(this.start.x + this.side * this.reach, a.z);
    } else if (this.stage === "return" && distance(a, a.target) < 1e-5) {
      this.stage = "done";
      this.clock = 0;
      a.carrying = false;
      a.rolling = true;
      Object.assign(this.ball, this.start, { y: 0.16 });
    } else if (this.stage === "done") {
      if (this.clock > 0.55) a.rolling = false;
      if (this.clock > 3) this.stop();
    }
  }
  private herd(h: number) {
    const race = this.running === "canter",
      feed = this.running === "picnic";
    const pace = feed
      ? 0
      : race
        ? 6.8
        : Math.sin(this.time * 0.63) > -0.56
          ? 2.4 + 0.86 * Math.sin(this.time * 1.34)
          : 0;
    const tangent = Math.hypot(
      7 * Math.sin(this.curve),
      4.1 * Math.cos(this.curve),
    );
    this.rate += clamp(
      pace / Math.max(tangent, 5.55) - this.rate,
      -1.7 * h,
      1.35 * h,
    );
    this.curve += this.rate * h;
    this.animals.forEach((a, i) => {
      const t = this.curve - i * 0.88;
      const prev = pt(a.x, a.z);
      a.x = 7 * Math.cos(t);
      a.z = 4.1 * Math.sin(t);
      a.heading = Math.atan2(4.1 * Math.cos(t), -7 * Math.sin(t));
      a.time = this.time;
      a.speed = h ? distance(a, prev) / h : 0;
      if (h) a.phase += distance(a, prev) / a.stride;
    });
    if (this.elapsed > (race ? 10 : 6) && this.running) this.stop();
  }
  step(dt: number) {
    for (let left = dt; left > 1e-7; left -= 1 / 90) {
      const h = Math.min(left, 1 / 90);
      this.time += h;
      this.elapsed += h;
      this.clock += h;
      if (this.place === "ranch") this.herd(h);
      else {
        this.animals.forEach((a) => a.walk(h));
        if (this.running === "fetch") this.retrieve();
        if (this.running === "sit" && this.elapsed > 5) this.stop();
      }
    }
  }
}
