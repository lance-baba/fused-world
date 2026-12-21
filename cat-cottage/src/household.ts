import { Rally } from "./yarn.ts";
import {
  Rover,
  clamp,
  clear,
  clearance,
  angle,
  pt,
  distance,
  route,
  separation,
  places,
  stops,
  type Point,
  type Spot,
} from "./roam.ts";
import { ease } from "./quadruped.ts";
export const games = {
  chase: "追逐玩耍",
  lick: "互相舔毛",
  nap: "一起睡觉",
  yarn: "毛线接力",
};
export type Game = keyof typeof games;
export const nest = pt(-8.5, 4.6);

function loop(a: number) {
  return pt(nest.x + 3.72 * Math.sin(a), 1.2 + 6.28 * Math.cos(a));
}
function turn(c: Rover, to: number, h: number) {
  c.heading += clamp(angle(to - c.heading), -4.5 * h, 4.5 * h);
}
function walkTo(c: Rover, target: Point, h: number) {
  const d = distance(c, target),
    a = Math.atan2(target.x - c.x, target.z - c.z);
  if (d < 1e-5) {
    c.speed = 0;
    c.mode = "rest";
    return;
  }
  turn(c, a, h);
  const v = Math.min(3.1, c.speed + 17 * h, Math.sqrt(31 * d), d / h);
  c.speed = Math.abs(angle(a - c.heading)) > 0.2 ? 0 : v;
  c.x += Math.sin(a) * c.speed * h;
  c.z += Math.cos(a) * c.speed * h;
  c.mode = c.speed ? "walk" : "rest";
}
export class Household {
  cats: Rover[];
  rally?: Rally;
  focus: Rover;
  mode?: Game;
  active = false;
  elapsed = 0;
  private cooldown = 6.8;
  private cycle = 0;
  private lineup: Rover[] = [];
  private targets: Point[] = [];
  private retry = new Map<Rover, number>();
  private random: () => number;
  private direction = 1;
  constructor(lead: Rover, random = Math.random) {
    this.random = random;
    this.focus = lead;
    this.cats = [lead];
    for (const sign of [-1, 1]) {
      const preferred = pt(nest.x + sign * 3.6, sign < 0 ? 3.5 : 4.2);
      const start = [preferred, ...places].find((p) =>
        this.cats.every(
          (c) =>
            distance(p, c) > 3.3 &&
            (!c.spot || distance(p, c.station[0]) > 3.3),
        ),
      )!;
      const friend = new Rover((lead.id + this.cats.length) % 3, random);
      Object.assign(friend, start, {
        heading: Math.atan2(lead.x - start.x, lead.z - start.z),
        wait: this.cats.length,
        activity: sign > 0 ? "sit" : "idle",
      });
      this.cats.push(friend);
    }
  }
  cancel() {
    for (const c of this.cats) {
      if (this.mode && !c.locked && !c.onBench) {
        c.relax("idle");
        c.wait = 0.6 + this.random() * 1.7;
      }
      c.controlled = false;
      c.drive = undefined;
      c.pace = 1;
      c.steerAround = false;
      c.lick = c.bow = c.bat = 0;
      c.watch = undefined;
    }
    this.rally = undefined;
    this.mode = undefined;
    this.active = false;
    this.cooldown = 15;
    this.elapsed = 0;
  }
  start(mode: Game) {
    this.cancel();
    this.mode = mode;
    this.direction = this.random() < 0.5 ? -1 : 1;
    const targets =
      mode === "chase"
        ? [-1, 0, 1].map((s) => loop(s * 1.15))
        : [-1, 0, 1].map((s) => pt(nest.x + s * 3.65, nest.z));
    // Select the least total travel so that invitations rarely cross.
    const [a, b, c] = this.cats;
    const score = (row: Rover[]) =>
      row.reduce((n, p, i) => n + distance(p, targets[i]), 0);
    this.lineup = [
      [a, b, c],
      [a, c, b],
      [b, a, c],
      [b, c, a],
      [c, b, a],
      [c, a, b],
    ].sort((a, b) => score(a) - score(b))[0];
    this.targets = targets;
    for (const cat of this.cats) {
      cat.controlled = true;
      if (!cat.locked && !cat.onBench) cat.relax("idle");
    }
  }
  private gather() {
    let ready = true;
    for (const [i, c] of this.lineup.entries()) {
      const dest = this.targets[i];
      if (c.locked) {
        ready = false;
        continue;
      }
      if (c.onBench) {
        if (!c.descending || c.level === c.station.length - 1) c.go(dest, true);
        ready = false;
        continue;
      }
      if (distance(c, dest) > 0.001) {
        ready = false;
        if (c.path.at(-1) !== dest) c.go(dest, true);
      } else {
        c.relax("idle");
        c.wait = 1;
      }
    }
    if (!ready) return;
    this.active = true;
    this.elapsed = 0;
    this.lineup.forEach((c, i) => {
      const sign = i - 1;
      let t = 0,
        a = sign * 1.15;
      const target =
        this.mode === "yarn"
          ? pt(nest.x + sign * 3.35, nest.z + (sign ? 1.35 : -2.6))
          : this.mode === "nap"
            ? pt(nest.x + sign * 1.395, nest.z + 0.25 * Math.abs(sign))
            : pt(
                nest.x + [-1.27, 1.27, 3.75][i],
                nest.z + (i === 2 ? -1.55 : 0),
              );
      c.drive = (h) => {
        t += h;
        if (this.mode === "chase") {
          // Follow the same oval. The trailing animals react later to speed changes.
          const u = t - 1;
          const ahead = this.lineup[i + this.direction];
          // The leader sets the pace. Followers close gaps on the straights
          // and leave braking space before the next bend.
          const response = ahead
            ? clamp((distance(c, ahead) - 4.6) * 1.35, -3, 2.5)
            : 0;
          const v =
            (9.8 +
              3.6 * Math.sin(3.1 * u + sign * 0.35 * this.direction) +
              response) *
            ease(u / 0.68) *
            ease((9 - u) / 0.84);
          const rate = v / Math.hypot(3.72 * Math.cos(a), 6.28 * Math.sin(a));
          a += this.direction * rate * h;
          const p = loop(a);
          c.speed = distance(c, p) / h;
          c.x = p.x;
          c.z = p.z;
          turn(
            c,
            Math.atan2(
              this.direction * 3.72 * Math.cos(a),
              -this.direction * 6.28 * Math.sin(a),
            ),
            h,
          );
          c.mode = v > 6 ? "run" : v > 0 ? "walk" : "rest";
          return;
        }
        walkTo(c, target, h);
        if (c.speed || distance(c, target) > 0.001) return;
        const yaw =
          this.mode === "yarn"
            ? Math.atan2(nest.x - c.x, nest.z - c.z)
            : this.mode === "nap"
              ? -0.09 * sign
              : i === 0
                ? Math.PI / 2
                : i === 1
                  ? -Math.PI / 2
                  : -0.65;
        turn(c, yaw, h);
        if (Math.abs(angle(c.heading - yaw)) > 0.04) return;
        if (this.mode === "yarn") return;
        if (this.mode === "nap") {
          if (t > 2.6 + i * 0.31) c.activity = "sleep";
          else if (t > 2.1) c.activity = "sit";
        } else if (i === 2) c.activity = "sit";
        else if (t > 2.6) {
          const phase = (t - 2.6) % 6.4;
          const stroke = phase % 3.2;
          const weight = ease(stroke / 0.42) * ease((3.2 - stroke) / 0.46);
          const licking = phase < 3.2 === (i === 0);
          c.lick = licking ? weight : 0;
          c.bow = licking ? 0 : weight;
        }
      };
    });
  }
  private stroll(c: Rover) {
    if (c.locked || c.onBench || c.path.length || c.wait > 0) return;
    const roll = this.random();
    if (roll < 0.25) {
      c.relax(this.random() < 0.5 ? "sit" : "groom");
      return;
    }
    if (roll < 0.58) {
      const available = (Object.keys(stops) as Spot[]).filter((key) => {
        const dest = stops[key][0];
        return this.cats.every(
          (o) =>
            o === c ||
            ((key !== "table" || distance(o, stops.table[1]) > 3.1) &&
              o.spot !== key &&
              o.pending?.spot !== key &&
              distance(o, dest) > 3.1 &&
              distance(o.path.at(-1) ?? o, dest) > 3.1),
        );
      });
      if (
        available.length &&
        c.visit(available[Math.floor(this.random() * available.length)])
      )
        return;
    }
    const options = places.filter(
      (p) =>
        distance(c, p) > 4 &&
        this.cats.every(
          (o) => o === c || distance(p, o.path.at(-1) ?? o) > 3.2,
        ) &&
        !Object.values(stops).some((row) => distance(row[0], p) < 3),
    );
    if (options.length)
      c.go(
        options[Math.floor(this.random() * options.length)],
        this.random() < 0.38,
      );
  }
  private traffic(c: Rover) {
    c.pace = 1;
    if (c.busy || c.onBench || !c.path.length) return;
    const p = c.path[0],
      end = c.path.at(-1)!;
    const others = this.cats.filter((o) => o !== c);
    // A cat in the tunnel cannot sidestep. Reserve the exit as well as
    // the entrance, and interrupt a resting occupant before entry.
    if (
      c.spot === "table" &&
      (c.crossing || distance(c, stops.table[0]) < 3.5)
    ) {
      const exit = stops.table[1];
      for (const o of others) {
        if (distance(o, exit) >= 3.05 || o.crossing) continue;
        if (!o.locked && !o.onBench && !o.path.length) {
          const side = o.x >= exit.x ? 1 : -1;
          o.go(pt(exit.x + side * 4.9, -10.4), true);
        }
        c.pace = 0;
      }
    }
    if (c.crossing) return;
    // If the player calls a cat to an occupied spot, keep the approach
    // clear until the current occupant finishes landing or crossing.
    if (c.spot && !this.mode) {
      const rival = others.find((o) => o.spot === c.spot);
      if (rival) {
        if (c !== this.focus) {
          c.relax("idle");
          c.wait = 0.45;
          return;
        }
        if (rival.onBench && !rival.locked && rival.descending)
          rival.wait = Math.min(rival.wait, 0.45);
        if (!rival.locked && !rival.onBench) {
          rival.relax("idle");
          rival.wait = 0.25;
        } else if (distance(c, c.station[0]) < 3.25) {
          c.pace = 0;
          return;
        }
      }
    }
    const blocks = others.flatMap((o) =>
      o.spot && o.spot !== "sun"
        ? [o, o.station[0], ...(o.spot === "table" ? [stops.table[1]] : [])]
        : [o],
    );
    for (const o of blocks) {
      const d = distance(c, o);
      if (d > 5.4 || separation(c, p, o) >= Math.min(2.85, d - 0.0001))
        continue;
      const limit = clamp((d - 2.7) / 1.8, 0, 1);
      c.pace = Math.min(c.pace, limit);
      if ((this.retry.get(c) ?? 0) > c.time) continue;
      this.retry.set(c, c.time + 0.42 + this.random() * 0.12);
      if (distance(end, o) < 2.7) {
        if (!this.mode && c !== this.focus) {
          c.relax("idle");
          c.wait = 0.12;
          return;
        }
        const blocker = others.find((b) => b === o);
        if (
          blocker &&
          !blocker.locked &&
          !blocker.onBench &&
          (!blocker.path.length || (!this.mode && blocker.pace === 0))
        ) {
          // Near a reserved landing, a global route may point straight
          // through the incoming cat. Pick a locally clear escape first.
          const neighbors = this.cats.filter((b) => b !== blocker);
          const side = Array.from({ length: 24 }, (_, i) =>
            pt(
              blocker.x + 3.85 * Math.cos((i * Math.PI) / 12),
              blocker.z + 3.85 * Math.sin((i * Math.PI) / 12),
            ),
          ).filter(
            (v) =>
              distance(v, end) > 3.15 &&
              clear(blocker, v, clearance) &&
              neighbors.every(
                (n) =>
                  separation(blocker, v, n) >=
                  Math.min(2.85, distance(blocker, n) - 0.00001),
              ),
          );
          side.sort((u, v) => distance(v, c) - distance(u, c));
          if (side.length) blocker.go(side[0], true);
        }
      }
      const path = route(c, end, blocks);
      if (path.length) {
        c.path = path;
        c.steerAround = true;
      } else if (!this.mode && c !== this.focus) {
        c.relax("idle");
        c.wait = 0.18;
      }
      break;
    }
  }
  step(dt: number) {
    for (let left = dt; left > 1e-8; left -= 1 / 45) {
      const h = Math.min(left, 1 / 45);
      this.elapsed += h;
      if (
        !this.mode &&
        (this.cooldown -= h) <= 0 &&
        !this.focus.locked &&
        !this.focus.onBench &&
        !(this.focus.activity === "sleep" && this.focus.wait > 0)
      ) {
        this.start((["chase", "lick", "nap"] as const)[this.cycle++ % 3]);
      }
      if (this.mode) {
        if (!this.active) this.gather();
        if (
          this.elapsed >
          (!this.active
            ? 20
            : this.mode === "yarn"
              ? 32
              : this.mode === "chase"
                ? 10.2
                : this.mode === "nap"
                  ? 13
                  : 9.15)
        )
          this.cancel();
      }
      for (const c of this.cats) {
        c.controlled = !!this.mode || c !== this.focus;
        if (!this.mode && c !== this.focus) this.stroll(c);
        if (!this.active) this.traffic(c);
        c.step(h);
      }
      if (this.active && this.mode === "yarn" && this.elapsed > 2.65) {
        this.rally ??= new Rally(this.lineup);
        this.rally.step(h);
      }
    }
  }
}
