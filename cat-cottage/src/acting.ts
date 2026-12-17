// Dimensionless channels. The rig translates these to its own proportions.
// An action's envelope always returns to the live idle pose at both ends.
export const profiles = [
  {
    name: "年糕",
    coat: "#d99052",
    stripe: "#94481f",
    iris: "#a8bc78",
    accent: "#e85543",
    width: 0.653,
    height: 0.565,
    ear: 0.88,
    tempo: 0.93,
    temper: "圆脸慢性子，常常洗到忘记羽毛。",
    faces: ["揉成小年糕", "往你手心蹭", "伸舌头了"],
  },
  {
    name: "墨点",
    coat: "#322f32",
    stripe: "#24232d",
    iris: "#99c7a4",
    accent: "#399f8d",
    width: 0.6,
    height: 0.564,
    ear: 1.06,
    tempo: 1.14,
    temper: "白袜小机灵，总要两只爪一起上。",
    faces: ["眯眼偷看", "歪头贴贴", "俏皮眨眨眼"],
  },
  {
    name: "栗子",
    coat: "#aa9681",
    stripe: "#443931",
    iris: "#83a65b",
    accent: "#ef9942",
    width: 0.632,
    height: 0.54,
    ear: 0.81,
    tempo: 1,
    temper: "慢热小探险家，最爱从箱子里偷看。",
    faces: ["耳朵放假", "小猫打盹", "吓了一小跳"],
  },
] as const;
export const touches = ["pet", "cheek", "nose"] as const;
export function duration(i: number, move: string) {
  const seconds: Record<string, number> = {
    scratch: 4.1,
    blink: 2.35,
    welcome: 2.2,
    call: 2.15,
    nose: 2.35,
    pet: 2.8,
    cheek: 2.7,
    sleep: 5.2,
    lick: 4.3,
    water: 4.5,
    snack: 4.6,
    sun: 5.4,
    pair: 4.7,
    mail: 4.3,
  };
  const base = seconds[move] ?? 3.6;
  return ["pair", "mail", "sun"].includes(move)
    ? base
    : base / profiles[i].tempo;
}
export const ease = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const beat = (x: number, a: number, b: number, c: number, d: number) =>
  ease(a, b, x) * (1 - ease(c, d, x));
export function sample(
  i: number,
  t: number,
  move: string,
  f: number,
  calm: boolean,
) {
  const wave = (a: number, b: number, c: number, d: number) =>
    beat(f, a, b, c, d);
  const h = wave(0, 0.27, 0.73, 1),
    r = wave(0.15, 0.36, 0.64, 0.88);
  const time = t * profiles[i].tempo;
  const phase = calm ? 0 : time + i * 1.8;
  const idle = calm ? 0 : 1,
    breath = Math.sin(phase * 2.4) * idle;
  const eyes = 1 - idle * beat(phase % 4.37, 2.6, 2.7, 2.73, 2.87);
  const twitch = idle * beat(phase % 5.4, 1.1, 1.16, 1.2, 1.36);
  const p = {
    eyes,
    wink: 0,
    pupil: 1,
    smile: 0,
    jaw: 0,
    tongue: 0,
    yaw: idle * 0.085 * Math.sin(phase * 1.6),
    pitch: 0,
    tilt: idle * 0.054 * Math.sin(phase * 1.2),
    earL: twitch * 0.19,
    earR: 0.17 * idle * beat(phase % 5.4, 1.2, 1.31, 1.4, 1.6),
    breath,
    down: 0,
    left: 0,
    right: 0,
    reach: 0,
    wipe: 0,
    contact: 0,
    spread: 0,
    step: 0,
    lean: 0,
    tail: 0.15 * idle * Math.sin(phase * 1.9),
    gazeX: 0,
    gazeY: 0,
    flush: 0,
  };
  const smile = (weight: number) => {
    p.eyes *= 1 - weight;
    p.smile = weight;
    p.flush = weight;
  };
  const stare = (weight: number) => {
    p.pupil += 0.23 * weight;
    p.eyes += (1.09 - p.eyes) * weight;
    p.pitch -= 0.145 * weight;
    p.gazeY = 0.85 * weight;
  };
  const chew = (x: number) => 0.5 + 0.5 * Math.cos(x * Math.PI * 2);
  switch (move) {
    case "lick":
    case "water": {
      const wash = wave(0.345, 0.44, 0.66, 0.75),
        look = wave(0.68, 0.77, 0.89, 1);
      if (move === "lick") stare(wave(0, 0.13, 0.24, 0.35));
      else {
        p.down = 0.69 * wave(0, 0.14, 0.26, 0.43);
        p.yaw += 0.29 * h;
      }
      p.right =
        wave(0.135, 0.32, 0.65, 0.826) * (0.98 - 0.073 * wash * chew(f * 8));
      p.pitch += 0.31 * wash + 0.16 * look;
      p.tilt -= 0.168 * wash - 0.19 * look;
      smile(wash);
      p.tongue = wash * (0.23 + 0.77 * chew(f * 8));
      p.jaw = 0.54 * wash;
      p.yaw += look * Math.sin(f * 23) * 0.32;
      // Wet the paw, sweep up over the cheek, then brush down and release.
      p.wipe = wave(0.535, 0.643, 0.66, 0.786);
      p.contact = wave(0.315, 0.419, 0.705, 0.792);
      p.down += 0.22 * wash + 0.18 * p.wipe;
      p.pitch += 0.19 * wash + 0.11 * chew(f * 9) * wash;
      p.yaw += 0.19 * wash - 0.32 * p.wipe;
      p.tilt -= 0.23 * p.wipe;
      p.lean += 0.093 * wash - 0.09 * p.wipe;
      p.earR += 0.24 * look + 0.5 * p.wipe;
      p.tongue *= 1 - p.wipe;
      p.jaw *= 1 - p.wipe;
      break;
    }
    case "scratch": {
      const lift = wave(0.02, 0.29, 0.72, 0.98);
      const rub = Math.sin(f * 24 + i) * r;
      p.pitch -= lift * (0.44 + 0.035 * rub);
      p.lean += 0.055 * rub;
      p.tilt += 0.098 * rub;
      smile(wave(0.18, 0.39, 0.68, 0.91));
      p.earL += 0.19 * lift;
      p.earR += 0.23 * wave(0.11, 0.36, 0.69, 0.96);
      p.tail += 0.28 * lift * Math.sin(f * 8);
      break;
    }
    case "cheek":
    case "pet":
    case "chin": {
      const cheek = move === "cheek";
      smile(wave(0.04, 0.27, 0.63, 0.97));
      p.lean = (cheek ? 0.24 : 0.055) * h;
      p.pitch -= h * (0.21 + 0.06 * Math.sin(f * 19));
      p.tilt += h * (cheek ? -0.335 : 0.18) + 0.066 * h * Math.sin(f * 16);
      p.earL += h * (i === 2 ? 0.6 : 0.27);
      p.earR += h * (cheek ? 0.54 : i === 2 ? 0.64 : 0.225);
      p.jaw = [0.58, 0.41, 0.28][i] * r;
      p.tail += h * 0.47 * Math.sin(f * 11);
      if (!cheek && i === 1) p.wink = wave(0.32, 0.48, 0.62, 0.8);
      if (cheek && i === 2) {
        p.down = 0.58 * h;
        p.smile = 0;
        p.pitch += 0.33 * h;
      }
      if (move === "chin") {
        p.down = 0.49 * h;
        p.pitch -= 0.12 * h;
      }
      break;
    }
    case "nose": {
      stare(h);
      p.earL += 0.31 * h;
      p.earR += 0.31 * h;
      p.pitch -= 0.22 * wave(0.06, 0.23, 0.35, 0.55);
      p.tilt += 0.18 * r * (i === 0 ? -1 : 1);
      p.jaw = [0.44, 0.68, 0.94][i] * h;
      p.flush = h;
      if (i === 0) {
        p.tongue = r;
        smile(r);
      }
      if (i === 1) p.wink = r;
      if (i === 2) p.down = 0.21 * r;
      break;
    }
    case "snack": {
      const eat = wave(0.26, 0.4, 0.71, 0.81);
      stare(wave(0.02, 0.12, 0.23, 0.38));
      smile(eat);
      p.gazeY -= 0.64 * h;
      p.pitch += h * 0.25 + eat * 0.08 * chew(f * 10);
      p.down = 0.25 * eat;
      p.jaw = eat * (0.34 + 0.66 * chew(f * 10));
      p.tongue = wave(0.71, 0.8, 0.85, 0.94);
      p.earR += 0.17 * eat;
      p.earL += 0.17 * eat;
      break;
    }
    case "sleep":
    case "sun":
      p.eyes *= 1 - h;
      p.down = 0.94 * h;
      p.pitch += h * 0.32;
      p.tilt += h * 0.137;
      p.earL += h * 0.33;
      p.earR += h * 0.33;
      p.jaw = wave(0.04, 0.17, 0.235, 0.34);
      break;
    case "blink":
      p.eyes *= 1 - wave(0.04, 0.36, 0.53, 0.94);
      p.tilt += 0.115 * h;
      p.pitch += 0.13 * h;
      break;
    case "call":
      p.earL += wave(0, 0.12, 0.3, 0.6) * 0.49;
      p.earR += wave(0.07, 0.18, 0.42, 0.76) * 0.4;
      p.gazeX += 0.64 * h;
      p.yaw += 0.21 * r;
      p.tilt -= 0.165 * r;
      p.jaw = 0.38 * r;
      break;
    case "mirror":
      p.tilt += Math.sin(f * 12) * 0.4 * h;
      p.yaw -= h * 0.18;
      p.right = wave(0.53, 0.64, 0.72, 0.94) * 0.87;
      p.jaw = 0.5 * r;
      break;
    case "hug":
    case "return":
    case "hide":
    case "mail": {
      stare(wave(0, 0.15, 0.29, 0.46));
      const catchIt = wave(0.17, 0.32, 0.64, 0.84);
      p.left = move === "mail" ? 0 : catchIt;
      p.right = catchIt;
      smile(r);
      p.jaw = 0.8 * r;
      p.pitch += 0.135 * r;
      p.tilt -= 0.12 * r;
      if (move === "hide") p.down = 0.95 * wave(0.4, 0.59, 0.76, 0.95);
      break;
    }
    case "pin":
      p.pitch += 0.29 * h;
      p.down = 0.6 * r;
      p.reach = 0.79 * r;
      p.pupil += 0.21 * h;
      p.gazeY = -h;
      break;
    case "knead":
      p.down = 0.59 * h;
      smile(r);
      p.left = h * 0.135 * chew(f * 4);
      p.right = h * 0.135 * (1 - chew(f * 4));
      p.spread = h;
      p.lean = 0.048 * h * Math.cos(f * 8 * Math.PI);
      p.tilt += h * 0.05 * Math.sin(f * 8 * Math.PI);
      break;
    case "box":
      p.earL += 0.2 * h;
      p.earR += 0.2 * h;
      p.down = 0.86 * h;
      p.jaw = 0.46 * r;
      smile(r);
      break;
    case "tunnel":
    case "welcome":
      p.down = (move === "tunnel" ? 0.99 : 0.13) * h;
      p.step = h * Math.sin(f * Math.PI * 6);
      p.tilt += 0.083 * p.step;
      p.tail += h * 0.26;
      if (move === "welcome") {
        p.jaw = 0.66 * r;
        p.flush = r;
      }
      break;
  }
  return p;
}

export function eyeOpen({ eyes, wink }: ReturnType<typeof sample>) {
  const target = Math.max(0, 1 - eyes);
  return [eyes * (1 - wink) + target * wink, eyes];
}
