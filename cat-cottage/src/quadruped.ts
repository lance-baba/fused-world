// Local +Z forward. Feet ordered front L/R, rear L/R. Distances in scene units.
export type Cycle = {
  stride: number;
  duty: number;
  lift: number;
  touch: number[];
};
export type Anatomy = {
  fore: number;
  hind: number;
  width: number[];
  height: number;
  upper: number[];
  lower: number[];
  walk: Cycle;
  trot: Cycle;
  gallop: Cycle;
  transition: [number, number, number, number];
};
const unit = (n: number) => Math.max(0, Math.min(1, n));
export function ease(n: number) {
  const x = unit(n);
  return x * x * (3 - 2 * x);
}
function mix(a: number, b: number, f: number) {
  return a + (b - a) * f;
}
export function rhythm(a: Anatomy, speed: number) {
  const [lo, mid, hi, top] = a.transition;
  const trot = ease((speed - lo) / (mid - lo)),
    gallop = ease((speed - hi) / (top - hi));
  const blend = (x: number, y: number, z: number) =>
    mix(mix(x, y, trot), z, gallop);
  const { walk: w, trot: t, gallop: g } = a;
  return {
    stride: blend(w.stride, t.stride, g.stride),
    duty: blend(w.duty, t.duty, g.duty),
    lift: blend(w.lift, t.lift, g.lift),
    touch: w.touch.map((x, i) => blend(x, t.touch[i], g.touch[i])),
    gallop,
    gait: gallop > 0.5 ? "gallop" : trot > 0.5 ? "trot" : "walk",
  };
}
export function sample(phase: number, k: number, r: Cycle) {
  const u = (phase - r.touch[k] + 2) % 1;
  const swing = unit((u - r.duty) / (1 - r.duty));
  return {
    z: r.stride * (u < r.duty ? r.duty / 2 - u : r.duty * (ease(swing) - 0.5)),
    lift: r.lift * Math.sin(Math.PI * swing) ** 2,
    curl: 0.46 * Math.sin(2 * Math.PI * swing),
    swing,
  };
}
export function neutral(a: Anatomy, k: number) {
  return {
    x: (k % 2 ? 1 : -1) * a.width[k >> 1],
    z: k < 2 ? a.fore : -a.hind,
    lift: 0,
    curl: 0,
    planted: false,
  };
}
type Paw = ReturnType<typeof neutral>;
// Express the old world contact in the new body frame. A stance does not
// depend on the current stride length, even during a gait transition.
export function support(
  p: Paw,
  target: Paw,
  dx: number,
  dz: number,
  yaw: number,
  dt: number,
  stance: boolean,
) {
  const x = p.x * Math.cos(yaw) - p.z * Math.sin(yaw) - dx;
  const z = p.z * Math.cos(yaw) + p.x * Math.sin(yaw) - dz;
  const locked =
    stance && p.planted && Math.hypot(x - target.x, z - target.z) < 0.64;
  const weight = 1 - Math.exp(-dt * (target.lift > 0 || stance ? 95 : 40));
  p.x = locked ? x : mix(x, target.x, weight);
  p.z = locked ? z : mix(z, target.z, weight);
  p.lift = mix(p.lift, target.lift, weight);
  if (!target.lift && p.lift < 0.0001) p.lift = 0;
  p.curl = mix(p.curl, target.curl, weight);
  if (stance && p.lift < 0.035) {
    p.lift = p.curl = 0;
  }
  p.planted = stance && !p.lift && (locked || !p.planted);
}
// Solve the elbow/stifle in the sagittal plane, with a soft reach limit.
export function joint(a: Anatomy, pair: number, dy: number, dz: number) {
  const d = Math.max(0.001, Math.hypot(dy, dz));
  const u = a.upper[pair],
    v = a.lower[pair];
  const along = 0.5 + (u * u - v * v) / (2 * d * d);
  const h = u * u - (d * along) ** 2;
  const flex =
    ((pair ? 1 : -1) *
      Math.sqrt(0.006 + 0.5 * (h + Math.sqrt(h * h + 0.0004)))) /
    d;
  return { y: dy * along + dz * flex, z: dz * along - dy * flex };
}
