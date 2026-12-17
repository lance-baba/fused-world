export type Point = { x: number; z: number };
export const pt = (x: number, z: number): Point => ({ x, z });
export const clamp = (x: number, a: number, b: number) =>
  Math.min(b, Math.max(a, x));
export const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.z - b.z);
export const bench = pt(3, 6),
  takeoff = pt(-1.28, 6),
  height = 1.32;
// Shared architectural footprint, in decimetres.
export const solids = [
  { x: -4, z: 0, w: 4, d: 0.32, h: 8 },
  { x: 6.5, z: 0, w: 9, d: 0.32, h: 8 },
  { x: -6, z: -6, w: 0.24, d: 5.6, h: 8 },
  { x: -6, z: 6, w: 0.24, d: 5.6, h: 8 },
  { ...bench, w: 4.6, d: 4.2, h: height },
  { x: 3.7, z: -6, w: 5, d: 3.2, h: 1.58 },
  { x: 9.9, z: -7, w: 2, d: 7, h: 4.5 },
  { x: 10, z: 7, w: 1.8, d: 6, h: 3.6 },
  { x: -2.1, z: 11.24, w: 5, d: 1.5, h: 2.5 },
];
export function free(p: Point, r = 0.32) {
  return (
    Math.abs(p.x) < 11 - r &&
    Math.abs(p.z) < 12 - r &&
    !solids.some(
      (o) =>
        Math.abs(p.x - o.x) < o.w / 2 + r && Math.abs(p.z - o.z) < o.d / 2 + r,
    )
  );
}
// Slab intersection also shortens the camera boom in doorways.
export function obstruction(a: Point, b: Point, r: number, from = 0, to = 0) {
  let hit = 1;
  for (const o of solids) {
    let near = 0,
      far = 1;
    for (const k of ["x", "z"] as const) {
      const extent = (k === "x" ? o.w : o.d) / 2 + r,
        delta = b[k] - a[k];
      const center = o[k] - a[k];
      if (Math.abs(delta) < 1e-8) {
        if (Math.abs(center) > extent) far = -1;
        continue;
      }
      const u = (center - extent) / delta,
        v = (center + extent) / delta;
      near = Math.max(near, Math.min(u, v));
      far = Math.min(far, Math.max(u, v));
    }
    if (near <= far && from + (to - from) * near < o.h + r)
      hit = Math.min(hit, near);
  }
  return hit;
}
export const clear = (a: Point, b: Point, r: number) =>
  free(a, r) && free(b, r) && obstruction(a, b, r) === 1;
export const places = [
  pt(-8.5, 6),
  pt(-8.5, -9),
  pt(-0.35, -8.5),
  pt(7.5, -2.35),
  pt(0, 2),
  pt(7.3, 9.65),
  takeoff,
  pt(-8.45, 1.9),
  pt(-3.7, -7),
  pt(0, -2),
  pt(-3.8, 8.8),
];
const clearance = 1.24;
const portals = solids
  .flatMap((o) =>
    [-1, 1].flatMap((a) =>
      [-1, 1].map((b) =>
        pt(o.x + a * (o.w / 2 + 1.29), o.z + b * (o.d / 2 + 1.29)),
      ),
    ),
  )
  .concat(places)
  .filter((p) => free(p, clearance));
export function route(a: Point, b: Point) {
  if (clear(a, b, clearance)) return [b];
  const nodes = [a, b, ...portals],
    cost = nodes.map(() => Infinity),
    prev = nodes.map(() => -1),
    visited = new Set<number>();
  cost[0] = 0;
  for (;;) {
    let best = -1;
    for (let i = 0; i < nodes.length; i++)
      if (!visited.has(i) && cost[i] < (cost[best] ?? Infinity)) best = i;
    if (best < 0) return [];
    if (best === 1) break;
    visited.add(best);
    nodes.forEach((v, i) => {
      const d = cost[best] + distance(nodes[best], v);
      if (!visited.has(i) && d < cost[i] && clear(nodes[best], v, clearance)) {
        prev[i] = best;
        cost[i] = d;
      }
    });
  }
  const path = [];
  for (let i = 1; i > 0; i = prev[i]) path.unshift(nodes[i]);
  return path;
}
export const stride = (run: boolean) => (run ? 3.45 : 2.34);
export function foot(phase: number, index: number, run: boolean) {
  // Ipsilateral rear foot precedes the forefoot. At speed the pelvis
  // leads, the forefeet catch, then all four gather under the belly.
  const offset = (run ? [0.35, 0.44, 0, 0.09] : [0.22, 0.72, 0, 0.5])[index];
  const u = (phase - offset + 1) % 1,
    stance = run ? 0.32 : 0.62;
  const f = clamp((u - stance) / (1 - stance), 0, 1);
  const z = u < stance ? stance / 2 - u : stance * (f * f * (3 - 2 * f) - 0.5);
  return {
    z: z * stride(run),
    lift: Math.sin(Math.PI * f) ** 2 * (run ? 0.48 : 0.257),
    curl: Math.sin(2 * Math.PI * f) * 0.46,
  };
}
export class Rover {
  x = -8.5;
  z = 6;
  y = 0;
  heading = Math.PI;
  phase = 0;
  turnPhase = 0;
  turnWeight = 0;
  speed = 0;
  time = 0;
  mode: "walk" | "run" | "rest" | "jump" | "perch" | "gather" | "land" = "rest";
  onBench = false;
  air = 0;
  squat = 0;
  pitch = 0;
  wait = 0.55;
  path: Point[] = [];
  fast = false;
  climb = false;
  visits = 0;
  pending: Point | undefined;
  id: number;
  private random: () => number;
  constructor(id: number, random = Math.random) {
    this.id = id;
    this.random = random;
  }
  get busy() {
    return (
      this.mode === "jump" || this.mode === "land" || this.mode === "gather"
    );
  }
  go(p: Point, fast: boolean, climb = false) {
    if (this.busy) return false;
    if (this.onBench) {
      this.pending = climb ? undefined : p;
      this.launch();
      return true;
    }
    const path = route(this, p);
    if (!path.length) return false;
    this.path = path;
    this.fast = fast;
    this.climb = climb;
    this.wait = 0;
    return true;
  }
  hop() {
    return this.go(takeoff, true, true);
  }
  private launch() {
    this.mode = "gather";
    this.wait = 0.31;
    this.speed = 0;
    this.path = [];
  }
  private choose() {
    this.visits++;
    if (this.visits === 1) {
      this.go(places[1], false);
      return;
    }
    if (this.visits % 5 === 3) {
      this.hop();
      return;
    }
    const options = places.filter(
      (p) => distance(this, p) > 4 && p !== takeoff,
    );
    this.go(
      options[Math.floor(this.random() * options.length)],
      this.visits % 2 === 0,
    );
  }
  step(dt: number) {
    for (let left = dt; left > 0; left -= 1 / 90) {
      const h = Math.min(left, 1 / 90),
        before = this.heading;
      this.tick(h);
      const shift = Math.abs(this.heading - before);
      this.turnPhase += shift * 5.6;
      this.turnWeight +=
        (Math.min(1, (shift / h) * 0.45) - this.turnWeight) *
        (1 - Math.exp(-18 * h));
    }
  }
  private tick(dt: number) {
    this.time += dt;
    this.wait -= dt;
    if (this.mode === "gather") {
      const turn = angle(
        ((this.onBench ? -1 : 1) * Math.PI) / 2 - this.heading,
      );
      this.heading += clamp(turn, -dt * 5, dt * 5);
      if (Math.abs(turn) > 0.08) {
        this.wait = 0.31;
        return;
      }
      this.squat = clamp(1 - this.wait / 0.31, 0, 1) ** 2;
      if (this.wait <= 0) {
        this.air = 0;
        this.mode = "jump";
      }
      return;
    }
    if (this.mode === "jump") {
      const down = this.onBench,
        f = (this.air = Math.min(1, this.air + dt / (down ? 0.62 : 0.69)));
      this.x = takeoff.x + (bench.x - takeoff.x) * (down ? 1 - f : f);
      this.y =
        height * (down ? 1 - f : f) + 4 * (down ? 0.71 : 1.36) * f * (1 - f);
      this.pitch = (down ? 0.18 : -0.19) + 0.42 * (2 * f - 1);
      this.squat = Math.max(0, 1 - 6 * f);
      if (f === 1) {
        this.onBench = !down;
        this.mode = "land";
        this.wait = 0.31;
      }
      return;
    }
    if (this.mode === "land") {
      const f = Math.min(1, 1 - this.wait / 0.31);
      this.squat = Math.sin(Math.PI * f) ** 2 * 0.83;
      this.pitch *= Math.exp(-dt * 13);
      if (this.wait <= 0) {
        this.mode = this.onBench ? "perch" : "rest";
        this.wait = this.onBench ? 2.5 : 1;
        this.squat = this.pitch = this.air = 0;
        if (!this.onBench && this.pending) {
          const p = this.pending;
          this.pending = undefined;
          this.go(p, true);
        }
      }
      return;
    }
    if (this.onBench) {
      if (this.wait < 2.2)
        this.heading += clamp(
          angle(-Math.PI / 2 - this.heading),
          -dt * 2.55,
          dt * 2.55,
        );
      if (this.wait <= 0) this.launch();
      return;
    }
    if (!this.path.length) {
      if (this.wait <= 0) this.choose();
      return;
    }
    const p = this.path[0],
      d = distance(this, p);
    const turn = angle(Math.atan2(p.x - this.x, p.z - this.z) - this.heading);
    if (d > 0.001) this.heading += clamp(turn, -dt * 4.4, dt * 4.4);
    const cruise = (this.fast ? 7.5 : 2.43) * [0.94, 1.08, 1][this.id];
    const desired =
      Math.abs(turn) > 0.22 ? 0 : Math.min(cruise, Math.sqrt(24 * d));
    this.speed += clamp(desired - this.speed, -17 * dt, 11 * dt);
    const advance = Math.abs(turn) > 0.22 ? 0 : Math.min(d, this.speed * dt);
    if (d > 0) {
      this.x += ((p.x - this.x) * advance) / d;
      this.z += ((p.z - this.z) * advance) / d;
    }
    this.phase = (this.phase + advance / stride(this.fast)) % 1;
    this.mode = advance === 0 ? "rest" : this.fast ? "run" : "walk";
    if (d <= advance + 0.00001) {
      this.path.shift();
      this.speed = 0;
      this.mode = "rest";
      if (!this.path.length) {
        if (this.climb) {
          this.climb = false;
          this.launch();
        } else this.wait = 1.1 + this.random() * 2.25;
      }
    }
  }
}
