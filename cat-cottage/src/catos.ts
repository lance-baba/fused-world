import { Rover, angle, clamp, pt, distance, type Point } from "./roam.ts";
import { center } from "./bloom.ts";
import { catalog, type Beat } from "./catalog.ts";

// Save stimulus timing, not video frames. The same fixed steps drive live play and replay.
export type Recipe = {
  id: number;
  breed: number;
  first: number;
  cue: number;
  trio: boolean;
};
export type Notes = Record<string, { take: Recipe; count: number }>;
// Preferred stimuli and persistence affect whether an interrupted goal resumes.
export const favorites = [2, 0, 7, 6, 8];
const persistence = [0.55, 0.19, 0.68, 0.4, 0.54];
export const social = [0, 2, 4, 6, 8];
export function pair(a: number, b: number) {
  return catalog.findIndex((row) => row.key === [a, b].sort().join(""));
}
export function recipe(id: number, breed: number): Recipe {
  const key = catalog[id].key;
  return { id, breed, first: +key[0], cue: 150, trio: key.endsWith("+") };
}
export function validNotes(notes: Notes) {
  const int = (n: number, m: number) => Number.isInteger(n) && n >= 0 && n < m;
  return (
    !!notes &&
    typeof notes === "object" &&
    !Array.isArray(notes) &&
    Object.entries(notes).every(([key, n]) => {
      const r = n?.take;
      return (
        !!r &&
        Object.keys(n).length === 2 &&
        Object.keys(r).length === 5 &&
        int(r.id, catalog.length) &&
        key === String(r.id) &&
        int(n.count, 1000000) &&
        n.count > 0 &&
        int(r.breed, 5) &&
        int(r.first, 10) &&
        catalog[r.id].key.includes(String(r.first)) &&
        int(r.cue, 271) &&
        r.cue >= 120 &&
        typeof r.trio === "boolean" &&
        (r.id < 75 || r.trio)
      );
    })
  );
}
export function discover(notes: Notes, r: Recipe) {
  const old = notes[r.id];
  notes[r.id] = {
    count: Math.min(999999, (old?.count ?? 0) + 1),
    take: old?.take ?? { ...r },
  };
  return !old;
}
export function react(
  notes: Notes,
  first: number,
  breed: number,
  trio: boolean,
) {
  const copy = social.indexOf(first);
  if (trio && copy >= 0) return recipe(75 + copy, breed);
  const choices = [0, 1, 2].map((i) => 3 * first + ((i + breed) % 3));
  const seen = (i: number) => notes[i]?.count ?? 0;
  return {
    ...recipe(choices.sort((a, b) => seen(a) - seen(b))[0], breed),
    trio,
  };
}
const duration: Record<Beat, number> = {
  bat: 78,
  scan: 96,
  stalk: 86,
  hop: 88,
  sniff: 92,
  sneeze: 62,
  sit: 133,
  peek: 80,
  knead: 145,
  nap: 174,
  spin: 122,
  freeze: 90,
  shake: 69,
  blep: 108,
  lick: 97,
};
const pulse = (f: number) =>
  f <= 0 || f >= 1 ? 0 : Math.sin(Math.PI * f) ** 2;
function act(c: Rover, beat: Beat, f: number, h: number) {
  const p = pulse(f),
    s = Math.sin(f * Math.PI * 2);
  c.activity = "idle";
  c.crossing = false;
  c.mode = "rest";
  c.speed = c.y = c.air = c.squat = c.blep = c.bat = c.otherPaw = 0;
  let yaw = 0,
    nod = 0.25;
  switch (beat) {
    case "scan":
      yaw = 0.93 * s;
      nod = -0.28 * p;
      break;
    case "shake":
      yaw = 0.75 * Math.sin(f * 9 * Math.PI) * p;
      break;
    case "sniff":
      nod += p * (0.63 + 0.1 * Math.sin(f * 6 * Math.PI));
      break;
    case "sneeze":
      nod += 0.76 * pulse((f - 0.36) * 3) - 0.32 * pulse(f * 2.8);
      break;
    case "peek":
      yaw = 0.52 * p;
      nod += 0.44 * p;
      break;
    case "blep":
      c.blep = Math.min(1, p * 6);
      nod -= 0.35 * p;
      break;
    case "lick":
      c.bat = 0.84 * p;
      c.blep = pulse((f * 3) % 1) * p;
      nod += 0.55 * p;
      break;
    case "bat":
      c.bat = 1.35 * pulse(f * 1.32);
      nod += 0.38 * p;
      break;
    case "knead":
      c.bat = 0.57 * pulse((f * 3) % 1);
      c.otherPaw = 0.57 * pulse((f * 3 - 0.5) % 1) * Math.min(1, (1 - f) * 12);
      nod += 0.23 + 0.11 * Math.sin(8 * f * Math.PI);
      break;
    case "nap":
      c.activity = "sleep";
      nod = 0;
      break;
    case "sit":
      c.activity = "sit";
      nod = 0;
      break;
    case "stalk":
      c.crossing = true;
      yaw = 0.13 * s;
      nod = 0.5;
      break;
    case "spin":
      if (f < 1) c.heading += (h * 2 * Math.PI * 90) / duration.spin;
      break;
    case "hop": {
      if (f >= 1) break;
      c.jumpSeconds = 0.36;
      const t = (f * duration.hop) / 90 - 0.31;
      c.wait = t < 0 ? -t : 0.67 - t;
      c.mode = t < 0 ? "gather" : t < 0.36 ? "jump" : "land";
      c.air = clamp(t / 0.36, 0, 1);
      c.y = 3.18 * c.air * (1 - c.air);
      c.squat =
        t < 0
          ? ((t + 0.31) / 0.31) ** 2
          : t < 0.36
            ? Math.max(0, 1 - c.air * 6)
            : pulse((t - 0.36) / 0.31);
      break;
    }
    case "freeze":
      nod = 0.02;
      break;
  }
  c.glance = yaw;
  c.nod = nod;
}
export class Encounter {
  tick = 0;
  private carry = 0;
  cats: Rover[];
  ids: number[];
  target = 0;
  beat: Beat = "sniff";
  private began = 0;
  private index = -1;
  phase: "approach" | "intent" | "switch" | "resolve" | "recall" | "done" =
    "approach";
  points = [
    pt(center.x - 2.05, center.z + 1.6),
    pt(center.x + 2.05, center.z + 1.6),
  ];
  r: Recipe;
  constructor(r: Recipe) {
    this.r = r;
    this.ids = r.trio
      ? [r.breed, (r.breed + 1) % 5, (r.breed + 3) % 5]
      : [r.breed];
    this.cats = this.ids.map((id, i) => {
      const c = new Rover(id);
      c.x = center.x + (i === 1 ? -2.32 : i === 2 ? 2.32 : 0);
      c.z = center.z - (i ? 2.55 : 0.55);
      c.heading = i ? 0 : -0.74;
      c.drive = (h) => this.drive(c, i, h);
      return c;
    });
  }
  get second() {
    return this.r.id >= 30 && this.r.id < 75
      ? +catalog[this.r.id].key.replace(String(this.r.first), "")
      : -1;
  }
  get canInterrupt() {
    return this.phase === "approach" || this.phase === "intent";
  }
  interrupt(toy: number) {
    if (!this.canInterrupt || toy === this.r.first) return false;
    this.r.id = pair(this.r.first, toy);
    this.r.cue = clamp(this.tick + 1, 120, 270);
    return true;
  }
  get remembers() {
    if (this.second < 0 || this.r.id === 30) return false;
    const { first, breed, cue } = this.r;
    const preference = favorites[breed];
    const attachment =
      persistence[breed] +
      (first === preference ? 0.48 : 0) -
      (this.second === preference ? 0.4 : 0) +
      (cue - 150) / 290;
    return attachment > 0.59;
  }
  get elapsed() {
    return this.tick - this.began;
  }
  get finished() {
    return this.phase === "done";
  }
  private drive(c: Rover, i: number, h: number) {
    const beats = catalog[this.r.id].beats;
    if (i) {
      const delay = i * 29;
      const time = this.elapsed - delay;
      const copy = this.r.id >= 75 && this.index >= 0;
      if (copy && (time >= 0 || this.index > 0)) {
        const b = time < 0 ? beats[this.index - 1] : this.beat;
        act(
          c,
          b,
          time < 0 ? 1 + time / duration[b] : Math.min(1, time / duration[b]),
          h,
        );
      } else {
        act(c, "freeze", 0, h);
        c.glance = clamp(
          -Math.atan2(this.cats[0].x - c.x, this.cats[0].z - c.z),
          -0.87,
          0.87,
        );
      }
      return;
    }
    const point = this.points[this.target];
    if (
      this.phase === "approach" ||
      this.phase === "switch" ||
      this.phase === "recall"
    ) {
      const turn = angle(Math.atan2(point.x - c.x, point.z - c.z) - c.heading);
      c.heading += clamp(turn, -h * 5.1, h * 5.1);
      const gap =
        distance(point, c) - [1.48, 1.17, 1.56, 1.39, 1.47][this.r.breed];
      const v = Math.min(
        c.speed + 15 * h,
        3.9 + (this.r.breed === 1 ? 1 : 0),
        Math.sqrt(25 * Math.max(0, gap)),
      );
      c.speed = Math.abs(turn) < 0.24 ? v : 0;
      const step = Math.min(Math.max(0, gap), c.speed * h);
      c.x += Math.sin(c.heading) * step;
      c.z += Math.cos(c.heading) * step;
      c.mode = c.speed ? "walk" : "rest";
      c.activity = "idle";
      c.crossing = false;
      c.bat = c.blep = c.otherPaw = 0;
      c.nod = 0.38;
      c.glance = -clamp(turn, -0.57, 0.57);
      if (gap < 0.015 && Math.abs(turn) < 0.04) {
        c.speed = 0;
        if (this.phase === "approach") {
          this.phase = "intent";
          this.beat = (
            [
              "bat",
              "sniff",
              "stalk",
              "stalk",
              "sniff",
              "sniff",
              "knead",
              "scan",
              "peek",
              "peek",
            ] as Beat[]
          )[this.r.first];
        } else if (this.phase === "recall") {
          this.phase = "done";
          this.beat = "peek";
        } else {
          this.phase = "resolve";
          this.index = 0;
          this.beat = beats[0];
        }
        this.began = this.tick;
      }
      return;
    }
    if (
      this.phase === "intent" &&
      this.tick >= (this.second < 0 ? 215 : this.r.cue)
    ) {
      this.began = this.tick;
      if (this.second >= 0) {
        this.phase = "switch";
        this.target = 1;
        this.drive(c, i, h);
        return;
      }
      this.phase = "resolve";
      this.index = 0;
      this.beat = beats[0];
    }
    const f = Math.min(1, this.elapsed / duration[this.beat]);
    act(c, this.beat, f, h);
    if (this.phase === "intent" && f === 1) {
      c.glance = 0.36 * Math.sin(this.elapsed / 17);
      c.nod = 0.42;
    }
    if (this.phase === "resolve" && this.elapsed >= duration[this.beat]) {
      if (this.index + 1 < beats.length) {
        this.beat = beats[++this.index];
        this.began = this.tick;
      } else if (this.r.id < 75 || this.elapsed >= duration[this.beat] + 58) {
        if (this.remembers) this.began = this.tick;
        this.phase = this.remembers ? "recall" : "done";
        this.target = this.remembers ? 0 : this.target;
      }
    }
  }
  step(dt: number) {
    this.carry += dt * 90;
    while (this.carry >= 1) {
      this.tick++;
      this.cats.forEach((c) => c.step(1 / 90));
      this.carry--;
    }
  }
}
