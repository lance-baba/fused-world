// Original 6/8 lullaby for music box and plucked bass. The second phrase
// answers the first an octave lower, leaving a bar of space at the cadence.
const changes = [
  [48, 55, 64, 67],
  [43, 50, 59, 62],
  [45, 52, 60, 64],
  [41, 48, 57, 60],
  [50, 57, 65, 69],
  [43, 50, 59, 62],
  [48, 55, 64, 67],
  [43, 50, 59, 65],
  [45, 52, 60, 64],
  [40, 47, 55, 59],
  [41, 48, 57, 64],
  [48, 55, 64, 67],
  [50, 57, 65, 69],
  [43, 50, 59, 62],
  [48, 55, 64, 67],
  [48, 55, 62, 64],
];
const tune = [
  [76, 0, 79, 81, 0, 79],
  [74, 0, 0, 71, 0, 74],
  [76, 0, 72, 69, 0, 0],
  [72, 0, 0, 0, 0, 0],
  [74, 0, 77, 81, 0, 77],
  [79, 0, 0, 74, 0, 71],
  [72, 0, 76, 79, 0, 0],
  [74, 0, 0, 0, 0, 0],
  [69, 0, 72, 76, 0, 72],
  [67, 0, 0, 64, 0, 67],
  [69, 0, 72, 76, 0, 74],
  [72, 0, 0, 0, 0, 67],
  [65, 0, 69, 74, 0, 77],
  [76, 0, 74, 71, 0, 67],
  [72, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0],
];
export const cycle = changes.length * 6;
export function notes(tick: number) {
  const bar = Math.floor((tick % cycle) / 6),
    beat = tick % 6;
  const chord = changes[bar];
  return [chord[[0, 1, 2, 1, 3, 2][beat]], tune[bar][beat]];
}
export function soundtrack(ctx: AudioContext) {
  const music = ctx.createGain(),
    fx = ctx.createGain();
  music.gain.value = fx.gain.value = 0;
  music.connect(ctx.destination);
  fx.connect(ctx.destination);
  let timer: number | undefined,
    next = 0,
    tick = 0;
  function tone(
    out: GainNode,
    hz: number,
    start: number,
    length: number,
    volume: number,
    type: OscillatorType = "sine",
  ) {
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.frequency.value = hz;
    o.type = type;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(volume, start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.00001, start + length);
    o.connect(g).connect(out);
    o.start(start);
    o.stop(start + length + 0.02);
  }
  function schedule() {
    const now = ctx.currentTime;
    if (next < now) next = now + 0.04;
    while (next < now + 0.64) {
      const [bass, melody] = notes(tick);
      const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
      tone(
        music,
        hz(bass),
        next,
        1.58,
        tick % 6 === 0 ? 0.044 : 0.019,
        "triangle",
      );
      if (melody) {
        tone(music, hz(melody), next, 1.85, 0.039);
        tone(music, hz(melody) * 2.002, next, 0.52, 0.009);
      }
      tick = (tick + 1) % cycle;
      next += 0.32;
    }
  }
  function sync(on: boolean, effects: boolean, hidden: boolean) {
    const now = ctx.currentTime;
    fx.gain.setTargetAtTime(effects ? 1 : 0, now, 0.012);
    music.gain.setTargetAtTime(on ? 1 : 0, now, on ? 0.14 : 0.022);
    if (on && !hidden && timer === undefined) {
      schedule();
      timer = window.setInterval(schedule, 200);
    } else if ((!on || hidden) && timer !== undefined) {
      window.clearInterval(timer);
      timer = undefined;
    }
  }
  function reward() {
    [659.25, 783.99, 987.77, 1318.51].forEach((freq, i) =>
      tone(fx, freq, ctx.currentTime + i * 0.115, 0.73, 0.047),
    );
  }
  function shutter() {
    const start = ctx.currentTime;
    tone(fx, 1200, start, 0.056, 0.047, "triangle");
    tone(fx, 530, start + 0.063, 0.09, 0.055, "triangle");
  }
  return { sync, fx, reward, shutter };
}
