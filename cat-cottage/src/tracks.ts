import type { Vector2 } from "three/webgpu";
// The locomotion sampler uses +X as forward and local model units.
export abstract class Tracks {
  abstract get gait(): string;
  time = 0;
  scale = 1;
  x = 0;
  z = 0;
  heading = 0;
  speed = 0;
  phase = 0;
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
  protected refresh() {
    if (this.time - this.last > 0.14 || this.gait !== this.previous)
      this.pins.clear();
    this.last = this.time;
    this.previous = this.gait;
  }
}
