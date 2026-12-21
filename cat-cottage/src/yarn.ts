import { angle, clamp, distance, pt, type Point, type Rover } from "./roam.ts";
import { ease } from "./quadruped.ts";

// All participants face the centre. The ball is stopped by the left
// forepaw and rolls on to the next one, decelerating between taps.
export function paw(c: Rover) {
  return pt(
    c.x + Math.sin(c.heading) * c.reach + 0.17 * Math.cos(c.heading),
    c.z + Math.cos(c.heading) * c.reach - 0.17 * Math.sin(c.heading),
  );
}
export class Rally {
  cats: Rover[];
  from = 1;
  to = 1;
  passes = 0;
  directed = 0;
  time = 0;
  length = 0;
  queue = -1;
  position = pt(0, 0);
  lift = 0;
  roll = 0;
  constructor(cats: Rover[]) {
    this.cats = cats;
    this.position = paw(cats[1]);
  }
  request(cat: Rover) {
    const i = this.cats.indexOf(cat);
    if (i < 0 || i === this.to) return false;
    this.queue = i;
    return true;
  }
  step(dt: number) {
    this.time += dt;
    if (this.time >= this.length + (this.queue >= 0 ? 0.26 : 0.9)) {
      this.from = this.to;
      if (this.queue >= 0) this.directed++;
      this.to =
        this.queue >= 0
          ? this.queue
          : (this.from + (this.passes % 4 === 3 ? 2 : 1)) % 3;
      this.queue = -1;
      this.passes++;
      this.time = 0;
      this.length =
        distance(paw(this.cats[this.from]), paw(this.cats[this.to])) / 4.4;
    }
    const origin = paw(this.cats[this.from]),
      end = paw(this.cats[this.to]);
    const u = clamp(
        (this.time - 0.19) / Math.max(0.01, this.length - 0.19),
        0,
        1,
      ),
      k = u * (1.5 - 0.5 * u);
    const next = pt(
      origin.x + (end.x - origin.x) * k,
      origin.z + (end.z - origin.z) * k,
    );
    this.roll += distance(next, this.position) / 0.24;
    this.position = next;
    this.lift = 0.094 * Math.sin(Math.PI * u);
    this.cats.forEach((c, i) => {
      const diff = angle(Math.atan2(next.x - c.x, next.z - c.z) - c.heading);
      c.watch = clamp(diff, -0.52, 0.52);
      c.bat =
        i === this.from && this.passes
          ? ease(this.time / 0.18) * ease((0.48 - this.time) / 0.26)
          : 0;
    });
  }
}
