import { clamp, distance, pt, type Point } from "./roam.ts";
import type { Vector2 } from "three/webgpu";

// Overlapping grazing circuits. The central strip is reserved for only one
// animal at a time. Distance along each curve drives both gait and pose.
export class Grazer {
  deer: boolean;
  x = 0;
  z = 0;
  heading = 0;
  speed = 0;
  phase = 0;
  time = 0;
  wait: number;
  alert = 0;
  travel = 0;
  fast = false;
  angle: number;
  scale: number;
  cycles = 0;
  blocked = false;
  constructor(deer: boolean) {
    this.deer = deer;
    this.scale = deer ? 3.35 : 2.55;
    this.wait = deer ? 1.55 : 2.7;
    this.angle = deer ? 2.24 : 4.88;
    this.locate();
  }
  get radius() {
    return this.deer ? 1.45 : 1;
  }
  get stride() {
    return this.deer ? (this.fast ? 2.38 : 1.83) : this.fast ? 2.35 : 1.245;
  }
  get gait(): "alert" | "bound" | "run" | "graze" | "forage" | "trot" | "walk" {
    if (this.speed < 0.08)
      return this.alert > 0 || this.blocked
        ? "alert"
        : this.deer
          ? "graze"
          : "forage";
    return this.deer
      ? this.fast
        ? "trot"
        : "walk"
      : this.fast
        ? "run"
        : "bound";
  }
  private at(a: number) {
    return pt(
      (this.deer ? 7.43 : 12.69) + 2.94 * Math.cos(a),
      2.9 + 1.24 * Math.sin(a),
    );
  }
  private locate() {
    Object.assign(this, this.at(this.angle));
    this.heading = Math.atan2(
      1.24 * Math.cos(this.angle),
      -2.94 * Math.sin(this.angle),
    );
  }
  step(h: number, gate: boolean, walker?: Point) {
    this.time += h;
    this.alert -= h;
    this.wait -= h;
    const a = this.angle;
    const tangent = Math.hypot(2.94 * Math.sin(a), 1.24 * Math.cos(a));
    const ahead = this.at(a + 0.23);
    const approaching = this.deer ? ahead.x > this.x : ahead.x < this.x;
    const gap = this.deer ? 7.35 - this.x : this.x - 12.65;
    const near = walker ? distance(walker, this) : Infinity;
    this.blocked =
      (!gate && approaching && gap < 0.04) ||
      (!!walker && near < this.radius + 0.29 && distance(walker, ahead) < near);
    const speed = this.deer ? 2.38 : 1.92;
    const dash =
      (this.cycles % 3 === 0 || this.cycles % 3 === 2) &&
      Math.abs(Math.sin(a)) > 0.54;
    let desired = Math.min(dash ? 5.5 : speed, tangent * 1.96);
    if (!gate && approaching)
      desired = Math.min(desired, Math.sqrt(22 * Math.max(0, gap)));
    if (walker && distance(walker, ahead) < near)
      desired = Math.min(
        desired,
        Math.sqrt(20 * Math.max(0, near - this.radius - 0.08)),
      );
    if (this.blocked || this.wait > 0 || this.alert > 0) desired = 0;
    this.speed += clamp(desired - this.speed, -14 * h, 10 * h);
    const b = a + (h * this.speed) / tangent;
    const next = this.at(b);
    if (
      walker &&
      distance(walker, next) < this.radius &&
      distance(walker, next) < near
    ) {
      this.speed = 0;
      return;
    }
    if (!gate && approaching && gap <= 0) {
      this.speed = 0;
      return;
    }
    const d = distance(this, next);
    this.angle = b;
    this.locate();
    this.fast = this.speed > (this.fast ? 3.02 : 3.63);
    this.phase += d / this.stride;
    this.travel += d;
    if (this.travel > 8.3 + 2 * Math.sin(this.cycles * 2.71)) {
      this.travel = 0;
      this.cycles++;
      this.wait = 1.65 + 1.33 * Math.cos(this.cycles) ** 2;
    }
  }
  // Approximate the local tangent at sub-frame stride samples. Pin each
  // stance in world space until the foot swings or exceeds reach.
  private pins = new Map<
    number,
    { x: number; z: number; heading: number; u: number }
  >();
  private last = -1;
  private previous = "";
  path = Object.assign(
    (t: number, out: Vector2) => {
      const delta = (t - this.time) * this.speed;
      return out.set(
        (this.x + delta * Math.cos(this.heading)) / this.scale,
        (this.z + delta * Math.sin(this.heading)) / this.scale,
      );
    },
    {
      stance: (i: number, u: number, duty: number, mid: number) => {
        if (u > duty) {
          this.pins.delete(i);
          return;
        }
        const p = this.pins.get(i);
        const d = (mid - this.time) * this.speed;
        const x = (this.x + d * Math.cos(this.heading)) / this.scale,
          z = (this.z + d * Math.sin(this.heading)) / this.scale;
        if (
          p &&
          u >= p.u &&
          Math.cos(p.heading - this.heading) > 0.75 &&
          Math.hypot(p.x - x, p.z - z) * this.scale < 0.4
        ) {
          p.u = u;
          return p;
        }
        const point = { x, z, heading: this.heading, u };
        this.pins.set(i, point);
        return point;
      },
    },
  );
  frame() {
    if (this.time - this.last > 0.14 || this.gait !== this.previous)
      this.pins.clear();
    this.last = this.time;
    this.previous = this.gait;
    return {
      seconds: this.time,
      gait: this.gait,
      heading: this.heading,
      stridePhase: this.phase,
      strideSeconds: clamp(this.stride / Math.max(this.speed, 0.1), 0.28, 1.14),
      strideWeight: clamp(this.speed / 1.45, 0, 1),
    };
  }
}
export class Yard {
  deer = new Grazer(true);
  hare = new Grazer(false);
  private owner: Grazer | undefined;
  call() {
    this.deer.alert = 3.6;
    this.hare.alert = 3.6;
  }
  step(dt: number, walker?: Point) {
    for (let left = dt; left > 1e-8; left -= 1 / 90) {
      const h = Math.min(left, 1 / 90);
      const { deer, hare } = this;
      if (
        (this.owner === deer && deer.x < 7.35) ||
        (this.owner === hare && hare.x > 12.65)
      )
        this.owner = undefined;
      if (!this.owner) {
        if (deer.x >= 7.35) this.owner = deer;
        else if (hare.x <= 12.65) this.owner = hare;
      }
      deer.step(h, this.owner !== hare, walker);
      hare.step(h, this.owner !== deer, walker);
    }
  }
}
