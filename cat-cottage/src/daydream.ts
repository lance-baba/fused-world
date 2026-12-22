import type { Rover } from "./roam.ts";
export const daydreams = [
  ["待机时走神", "让猫坐好后等一等"],
  ["洗脸忘收舌", "耐心等猫洗脸"],
  ["梦里抓小鱼", "让猫打个盹"],
  ["猫树信号差", "看猫在树顶坐好"],
];
// Layer a single fleeting reflex onto an uninterrupted rest. Never take
// control of the route, paws in transit or a shared social pose.
export class Daydream {
  private owner?: Rover;
  private kind = -1;
  private age = 0;
  step(c: Rover, dt: number, social: boolean) {
    const old = this.owner;
    if (old) {
      old.nod = old.glance = undefined;
      old.blep = 0;
    }
    const kind =
      social || c.locked || c.path.length || c.speed > 0.01
        ? -1
        : c.activity === "groom"
          ? 1
          : c.activity === "sleep"
            ? 2
            : c.activity === "sit"
              ? c.spot === "tree"
                ? 3
                : 0
              : -1;
    if (this.kind !== kind || c !== old) {
      this.age = 0;
      this.kind = kind;
      this.owner = c;
    }
    const before = this.age;
    this.age += dt;
    if (kind < 0) return -1;
    const start = kind === 2 ? 3.3 : 1.85,
      t = (this.age - start) / 1.65;
    if (t > 0 && t < 1) {
      const weight = Math.sin(Math.PI * t) ** 2;
      if (kind === 1) c.blep = Math.min(1, weight * 2);
      else if (kind === 2) {
        c.nod = 0.24 * weight;
        c.glance = 0.26 * weight * Math.sin(15 * t);
      } else {
        c.glance = 0.91 * Math.sin(2 * t * Math.PI);
        c.nod = (kind === 3 ? 0.62 : -0.28) * weight;
      }
    }
    return before < start + 0.74 && this.age >= start + 0.74 ? kind : -1;
  }
}
