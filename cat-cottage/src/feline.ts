import { ease, neutral, type Anatomy } from "./quadruped.ts";
export const cat: Anatomy = {
  fore: 0.86,
  hind: 0.87,
  width: [0.21, 0.25],
  height: 1.46,
  upper: [0.59, 0.62],
  lower: [0.73, 0.58],
  walk: { stride: 2.34, duty: 0.62, lift: 0.205, touch: [0.23, 0.73, 0, 0.5] },
  trot: { stride: 3.36, duty: 0.45, lift: 0.29, touch: [0.5, 1, 0, 0.5] },
  gallop: {
    stride: 5.05,
    duty: 0.265,
    lift: 0.47,
    touch: [0.44, 0.54, 0, 0.1],
  },
  transition: [4.4, 6.4, 8.5, 12.4],
};
// Rear toes leave last. At first forepaw contact the hind paws still trail.
export function leap(k: number, air: number, squat: number, landing: number) {
  const p = neutral(cat, k),
    rear = k >= 2,
    lead = k % 2;
  const reach = ease((air - 0.08) / 0.54),
    lower = ease((air - 0.63) / 0.37);
  const push = ease(air / 0.22);
  const contact = ease(
    (landing - (rear ? 0.07 : 0) - lead * 0.025) / (rear ? 0.36 : 0.18),
  );
  if (rear) {
    p.z += (-1.01 * push + 0.69 * reach) * (1 - contact);
    p.lift = (0.41 * push + 0.14 * reach - 0.16 * lower) * (1 - contact);
    p.curl = 0.86 * push * (1 - contact);
  } else {
    p.z +=
      (0.14 * squat * (1 - push) + 0.34 * push + 0.45 * reach - 0.79 * lower) *
      (1 - contact);
    p.lift =
      (0.22 * squat * (1 - push) +
        0.77 * push -
        0.16 * reach -
        (0.61 - lead * 0.065) * lower) *
      (1 - contact);
    p.curl = (0.65 * push - 0.82 * reach + 0.17 * lower) * (1 - contact);
  }
  if (p.lift < 1e-6) p.lift = 0;
  return p;
}
