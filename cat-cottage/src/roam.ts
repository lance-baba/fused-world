import { cat, leap } from "./feline.ts";
import { neutral, rhythm, sample, support } from "./quadruped.ts";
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
export const bounds = { x: 23, z: 20 };
export const furniture = {
  bench: { ...bench, w: 4.6, d: 4.2, h: height },
  table: { x: 4.6, z: -6, w: 6, d: 3.4, h: 3.65 },
  sofa: { x: 3.5, z: -15.9, w: 16, d: 6.5, h: 5.5 },
  books: { x: 21, z: -5, w: 3.1, d: 16, h: 10 },
  tree: { x: -17, z: -10, w: 9, d: 6.6, h: 7.7 },
  plant: { x: -19, z: 15.6, w: 4, d: 4, h: 8 },
  chest: { x: 12, z: 17.8, w: 12, d: 3.5, h: 4.4 },
  basket: { x: -9, z: 15, w: 5.3, d: 4.2, h: 1.8 },
  planter: { x: -19, z: -17.5, w: 4, d: 4, h: 9 },
};
export type Spot = "bench" | "tree" | "sofa" | "table" | "sun";
const station = (x: number, z: number, y = 0) => ({ x, z, y });
export const stops = {
  bench: [station(takeoff.x, takeoff.z), station(bench.x, bench.z, height)],
  sofa: [station(0.3, -9.95), station(0.3, -14.62, 2.64)],
  tree: [
    station(-14.65, -3.8),
    station(-14.65, -9.55, 3.54),
    station(-19.23, -10.45, 7.7),
  ],
  table: [station(4.6, -1.8), station(4.6, -10.15)],
  sun: [station(-19, 3.5)],
} satisfies Record<Spot, ReturnType<typeof station>[]>;
const table = furniture.table;
export const tableLegs = [-1, 1].flatMap((a) =>
  [-1, 1].map((b) => ({
    x: table.x + a * (table.w / 2 - 0.36),
    z: table.z + b * (table.d / 2 - 0.36),
    w: 0.32,
    d: 0.32,
    h: table.h - 0.32,
  })),
);
export const tableClearance = table.h - 0.62;
export const solids = Object.values(furniture);
const tunnel = solids.filter((o) => o !== furniture.table).concat(tableLegs);
export function free(p: Point & { crossing?: boolean }, r = 0.32) {
  return (
    Math.abs(p.x) < bounds.x - r &&
    Math.abs(p.z) < bounds.z - r &&
    !(p.crossing ? tunnel : solids).some(
      (o) =>
        Math.abs(p.x - o.x) < o.w / 2 + r && Math.abs(p.z - o.z) < o.d / 2 + r,
    )
  );
}
// Slab intersection also shortens the camera boom near furniture.
export function obstruction(
  a: Point,
  b: Point,
  r: number,
  from = 0,
  to = 0,
  ignore?: (typeof solids)[number],
) {
  let hit = 1;
  for (const o of solids) {
    if (o === ignore) continue;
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
  pt(-19, 1),
  pt(-11, -16),
  pt(16, -15),
  pt(17, 11),
  pt(2, 16),
  pt(-14, 12),
  pt(11, 1),
];
export const clearance = 1.68;
const portals = solids
  .flatMap((o) =>
    [-1, 1].flatMap((a) =>
      [-1, 1].map((b) =>
        pt(
          o.x + a * (o.w / 2 + clearance + 0.05),
          o.z + b * (o.d / 2 + clearance + 0.05),
        ),
      ),
    ),
  )
  .concat(places)
  .filter((p) => free(p, clearance));
export function separation(a: Point, b: Point, p: Point) {
  const x = b.x - a.x,
    z = b.z - a.z;
  const u = clamp(
    ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1),
    0,
    1,
  );
  return Math.hypot(a.x + u * x - p.x, a.z + u * z - p.z);
}
export function route(a: Point, b: Point, avoid: Point[] = []) {
  const open = (p: Point, q: Point) =>
    clear(p, q, clearance) &&
    avoid.every(
      (o) =>
        separation(p, q, o) >=
        Math.min(2.85, distance(a, o) - 0.00001, distance(b, o) - 0.001),
    );

  if (open(a, b)) return [b];
  const corners = avoid
    .flatMap((o) =>
      Array.from({ length: 10 }, (_, i) =>
        pt(
          o.x + 3.1 * Math.sin((i * Math.PI) / 5),
          o.z + 3.1 * Math.cos((i * Math.PI) / 5),
        ),
      ),
    )
    .filter((o) => free(o, clearance));

  const nodes = [a, b, ...portals, ...corners],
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
      if (!visited.has(i) && d < cost[i] && open(nodes[best], v)) {
        prev[i] = best;
        cost[i] = d;
      }
    });
  }
  const path = [];
  for (let i = 1; i > 0; i = prev[i]) path.unshift(nodes[i]);
  return path;
}
export function foot(phase: number, index: number, run: boolean) {
  return sample(phase, index, run ? cat.gallop : cat.walk);
}
export class Rover {
  controlled = false;
  pace = 1;
  steerAround = false;
  drive?: (dt: number) => void;
  reach = 1.34;
  glance?: number;
  nod?: number;
  blep = 0;
  otherPaw = 0;
  bat = 0;
  watch: number | undefined;
  lick = 0;
  bow = 0;

  paws = [0, 1, 2, 3].map((k) => neutral(cat, k));
  gait = "walk";
  gallop = 0;
  steer = 0;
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
  spot: Spot | undefined;
  level = 0;
  descending = false;
  crossing = false;
  jumpSeconds = 0.39;
  stride = cat.walk.stride;
  private tour: Spot[] = [];
  get onBench() {
    return this.level > 0;
  }
  get locked() {
    return this.busy || this.crossing;
  }
  get station() {
    return stops[this.spot ?? "bench"];
  }
  private get destination() {
    return this.station[this.level + (this.descending ? -1 : 1)];
  }
  private get facing() {
    const a = this.station[this.level],
      b = this.destination;
    return Math.atan2(b.x - a.x, b.z - a.z);
  }
  air = 0;
  squat = 0;
  pitch = 0;
  wait = 0.55;
  activity: "idle" | "sit" | "groom" | "sleep" = "idle";
  relax(action: Rover["activity"]) {
    if (this.locked || this.onBench) return;
    this.spot = undefined;
    this.path = [];
    this.climb = false;
    this.speed = 0;
    this.mode = "rest";
    this.activity = action;
    this.wait = action === "idle" ? 0 : action === "sleep" ? 16 : 8;
  }
  path: Point[] = [];
  fast = false;
  climb = false;
  visits = 0;
  pending: { p: Point; fast: boolean; spot?: Spot } | undefined;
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
  go(p: Point, fast: boolean, spot?: Spot) {
    if (this.locked) return false;
    if (this.onBench) {
      this.pending = { p, fast, spot };
      this.descending = true;
      this.launch();
      return true;
    }
    const path = route(this, p);
    if (!path.length) return false;
    this.activity = "idle";
    this.path = path;
    this.steerAround = false;
    this.spot = spot;
    this.fast = fast;
    this.climb = !!spot && spot !== "sun" && spot !== "table";
    this.descending = false;
    this.wait = 0;
    return true;
  }
  visit(spot: Spot) {
    return this.go(stops[spot][0], distance(this, stops[spot][0]) > 8, spot);
  }
  hop() {
    if (this.onBench && !this.locked) {
      this.descending = true;
      this.pending = undefined;
      this.launch();
      return true;
    }
    return this.visit("bench");
  }
  private launch() {
    this.mode = "gather";
    this.activity = "idle";
    const rise = Math.abs(this.destination.y - this.y);
    this.jumpSeconds =
      (this.descending ? 0.37 : 0.39) + Math.max(0, rise - height) * 0.046;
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
    if (this.visits % 2 === 0) {
      if (!this.tour.length)
        this.tour = ["sofa", "table", "tree", "sun", "bench"];
      const i = Math.floor(this.random() * this.tour.length);
      if (this.visit(this.tour.splice(i, 1)[0])) return;
    }
    const options = places.filter(
      (p) => distance(this, p) > 4 && p !== takeoff,
    );
    this.go(
      options[Math.floor(this.random() * options.length)],
      this.random() > 0.38,
    );
  }
  step(dt: number) {
    for (let left = dt; left > 1e-9; left -= 1 / 90) {
      const h = Math.min(left, 1 / 90),
        before = this.heading,
        x = this.x,
        z = this.z;
      this.tick(h);
      const shift = Math.abs(this.heading - before);
      this.turnPhase += shift * 5.6;
      this.turnWeight +=
        (Math.min(1, (shift / h) * 0.45) - this.turnWeight) *
        (1 - Math.exp(-18 * h));

      const yaw = this.heading - before;
      this.steer +=
        (clamp(yaw / h / 5, -1, 1) - this.steer) * (1 - Math.exp(-h * 12));
      const dx = this.x - x,
        dz = this.z - z,
        dist = Math.hypot(dx, dz);
      const r = rhythm(cat, this.busy ? 0 : dist / h);
      this.stride = r.stride;
      if (!this.busy)
        this.phase =
          (this.phase +
            dist / r.stride +
            shift * 0.45 * (1 - clamp(dist / h / 2, 0, 1))) %
          1;
      this.gait = r.gait;
      this.gallop += (r.gallop - this.gallop) * (1 - Math.exp(-h * 16));
      const sin = Math.sin(this.heading),
        cos = Math.cos(this.heading);
      this.paws.forEach((paw, k) => {
        if (this.busy) {
          const target = leap(
            k,
            this.air,
            this.squat,
            this.mode === "land" ? 1 - this.wait / 0.31 : 0,
          );
          if (this.mode !== "gather") {
            Object.assign(paw, target);
            return;
          }
          support(paw, target, 0, 0, yaw, h, false);
          return;
        }
        const target = neutral(cat, k),
          q = sample(this.phase, k, r);
        const move = clamp(dist / h / 2, 0, 1);
        const pivot =
          this.turnWeight *
          (1 - move) *
          Math.sin(this.turnPhase + Math.PI * (k === 0 || k === 3 ? 1 : 0));
        // In suspension the paws reach beyond the stance envelope.
        const direction = k < 2 ? 1 : -1;
        target.z +=
          move *
          (q.z -
            direction * 0.395 * r.gallop * Math.sin(2 * Math.PI * q.swing));
        target.lift =
          move * q.lift +
          (this.turnWeight > 0.02 ? 0.16 * Math.max(0, pivot) : 0);
        target.curl = move * q.curl;
        support(
          paw,
          target,
          dx * cos - dz * sin,
          dx * sin + dz * cos,
          yaw,
          h,
          move > 0.98 && !q.swing,
        );
      });
    }
  }
  private tick(dt: number) {
    this.time += dt;
    if (this.drive) {
      this.drive(dt);
      return;
    }
    this.wait -= dt;
    if (this.mode === "gather") {
      const turn = angle(this.facing - this.heading);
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
      const down = this.descending,
        start = this.station[this.level],
        end = this.destination;
      const f = (this.air = Math.min(1, this.air + dt / this.jumpSeconds));
      this.x = start.x + (end.x - start.x) * f;
      this.z = start.z + (end.z - start.z) * f;
      // Offset the endpoint chord by gravity in dm/s² and reserve extra
      // clearance for the extended forepaws at the lip of the upper bed.
      const rise = end.y - start.y;
      const arc = 24.525 * this.jumpSeconds ** 2 + Math.abs(rise) * 1.98;
      this.y = start.y + rise * f + arc * f * (1 - f);
      this.pitch =
        (down ? -0.08 : -0.34) * Math.sin(Math.PI * f) + 0.32 * f * f;
      this.squat = Math.max(0, 1 - 6 * f);
      if (f === 1) {
        this.level += down ? -1 : 1;
        this.mode = "land";
        this.wait = 0.31;
      }
      return;
    }
    if (this.mode === "land") {
      const f = Math.min(1, 1 - this.wait / 0.31);
      this.squat = Math.sin(Math.PI * f) ** 2 * 0.83;
      this.pitch *= Math.exp(-dt * 18);
      if (this.wait <= 0) {
        this.mode = this.onBench ? "perch" : "rest";
        this.squat = this.pitch = this.air = 0;
        if (this.onBench) {
          const top = this.level === this.station.length - 1;
          if (top) this.descending = true;
          this.wait = top
            ? this.spot === "bench"
              ? 2.5
              : 5 + this.random() * 2
            : 0.34;
        } else {
          this.wait = 1;
          this.spot = undefined;
          if (this.pending) {
            const { p, fast, spot } = this.pending;
            this.pending = undefined;
            this.go(p, fast, spot);
          }
        }
      }
      return;
    }
    if (this.onBench) {
      const delta = angle(this.facing - this.heading);
      this.heading += clamp(delta, -dt * 3.8, dt * 3.8);
      if (Math.abs(delta) < 0.04 && this.wait > 1 && this.spot !== "bench")
        this.activity = this.spot === "sofa" ? "groom" : "sit";
      if (this.wait < 0.42) this.activity = "idle";
      if (this.wait <= 0) this.launch();
      return;
    }
    if (!this.path.length) {
      if (this.wait <= 0 && !this.controlled) this.choose();
      return;
    }
    while (
      !this.steerAround &&
      this.path.length > 1 &&
      distance(this, this.path[0]) < 1.55 &&
      clear(this, this.path[1], clearance)
    )
      this.path.shift();
    const p = this.path[0],
      d = distance(this, p);
    const turn = angle(Math.atan2(p.x - this.x, p.z - this.z) - this.heading);
    if (d > 0.001) this.heading += clamp(turn, -dt * 6.4, dt * 6.4);
    const cruise =
      (this.crossing ? 3.05 : this.fast ? 14.4 : 4.02) *
      [0.94, 1.08, 1][this.id] *
      this.pace;
    const desired =
      Math.abs(turn) > 0.22
        ? 0
        : Math.min(
            cruise,
            Math.sqrt(62 * d + (this.path.length > 1 ? 5 : 0)),
            cruise / (1 + Math.abs(turn) * 3),
          );
    this.speed += clamp(desired - this.speed, -39 * dt, 32 * dt);
    const advance =
      Math.abs(turn) > 0.22 || this.pace === 0
        ? 0
        : Math.min(d, this.speed * dt);
    if (!advance) this.speed = 0;
    if (d > 0) {
      this.x += ((p.x - this.x) * advance) / d;
      this.z += ((p.z - this.z) * advance) / d;
    }

    this.mode = advance === 0 ? "rest" : this.fast ? "run" : "walk";
    if (d <= advance + 0.00001) {
      this.path.shift();
      if (this.path.length) return;
      this.speed = 0;
      this.mode = "rest";
      if (!this.path.length) {
        if (this.climb) {
          this.climb = false;
          this.launch();
        } else if (this.spot === "table") {
          if (!this.crossing) {
            this.crossing = true;
            this.path = [stops.table[1]];
            this.fast = false;
          } else {
            this.crossing = false;
            this.spot = undefined;
            this.wait = 1.35;
          }
        } else if (this.spot === "sun") {
          this.activity = "sleep";
          this.wait = 7 + this.random() * 4;
        } else if (this.visits > 1 && this.visits % 3 === 2)
          this.relax(this.visits % 2 ? "sit" : "groom");
        else this.wait = 1.1 + this.random() * 2.25;
      }
    }
  }
}
