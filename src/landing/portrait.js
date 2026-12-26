// Metres in the head frame. One surface from brow to chin, including the
// nose. Accessories query the same surface, even on the narrower rain face.
import { clamp, mix } from '../view/mesh.js'
const { abs, exp } = Math
const bell = (x, y) => exp(-x * x - y * y)
const contour = [
  // height, half width, front plane, back plane
  [3, 14, -82, -59],
  [9, 32, -99, -34],
  [18, 46, -108, -8],
  [28, 57, -110, 12],
  [37, 65, -109, 24],
  [46, 72, -111, 34],
  [53, 76, -113, 41],
  [61, 81, -114, 49],
  [69, 86, -114, 57],
  [74, 89, -114, 62],
  [78, 91, -114, 66],
  [82, 93, -115, 70],
  [87, 95, -115, 75],
  [92, 97, -116, 79],
  [100, 99, -117, 85],
  [108, 100, -117, 89],
  [118, 101, -117, 94],
  [128, 102, -118, 96],
  [138, 103, -119, 98],
  [147, 104, -120, 100],
  [158, 105, -120, 102],
  [174, 107, -119, 104],
  [200, 103, -111, 101],
  [222, 90, -94, 89],
  [247, 46, -52, 50],
  [254, 3, -3, 3],
]
// Closest samples at the nose and lip centre. The hidden back of the
// skull only needs four segments under the hair.
const across = [
  0, 0.053, 0.104, 0.155, 0.206, 0.268, 0.351, 0.451, 0.556, 0.662, 0.757, 0.84, 0.91, 0.96, 0.99, 1,
]
export function sculpt(patch, head, skin, guest, rain) {
  const faceRows = contour.map(([y, w, f, b]) => [
    y / 1000,
    (w / 1000) * (1 + (rain ? -0.057 : guest ? 0.033 : 0.105) * clamp((126 - y) / 76)),
    (f + b) / 2000,
    (b - f) / 2000,
  ])
  const planes = (x, y) => {
    const a = abs(x)
    const nose = guest ? (rain ? 0.9 : 0.83) : 1
    return (
      // Orbit, brow ridge, cheek pads and masseter.
      0.0056 * bell((a - 0.044) / 0.031, (y - 0.119) / 0.017) -
      0.0044 * bell((a - 0.039) / 0.039, (y - 0.144) / 0.012) -
      0.0069 * bell((a - 0.059) / 0.029, (y - 0.091) / 0.021) +
      0.0035 * bell((a - 0.064) / 0.019, (y - 0.061) / 0.022) -
      nose *
        (0.011 * bell(x / 0.012, (y - 0.106) / 0.027) +
          0.018 * bell(x / 0.012, (y - 0.087) / 0.0082) +
          0.0071 * bell((a - 0.012) / 0.0065, (y - 0.081) / 0.0055) +
          0.0046 * bell(x / 0.005, (y - 0.078) / 0.004)) -
      0.0026 * bell((a - 0.006) / 0.005, (y - 0.066) / 0.009) -
      0.0036 * bell(x / 0.023, (y - 0.054) / 0.011) +
      0.0018 * bell((a - 0.029) / 0.009, (y - 0.051) / 0.009) -
      0.0023 * bell(x / 0.026, (y - 0.025) / 0.012)
    )
  }
  const curve = (q) => Math.pow(Math.max(0, 1 - abs(q) ** 2.34), 1 / 2.34)
  function face(x, y) {
    let i = 1
    while (i < faceRows.length - 1 && faceRows[i][0] < y) i++
    const a = faceRows[i - 1],
      b = faceRows[i]
    const t = clamp((y - a[0]) / (b[0] - a[0]))
    const at = (k) => a[k] + t * (b[k] - a[k])
    return at(2) - at(3) * curve(x / at(1)) + planes(x, y)
  }
  const count = across.length - 1
  const cols = count * 2 + 4
  patch(head, cols, faceRows.length - 1, 20, (u, v) => {
    const i = (u === 1 ? 0 : Math.round(u * cols)) - count
    const [y, w, centre, depth] = faceRows[Math.round(v * (faceRows.length - 1))]
    if (i > count) {
      const theta = ((i - count) * Math.PI) / 4
      return [-w * Math.cos(theta), y, centre + depth * Math.sin(theta), mix(skin, 0x743024, 0.22)]
    }
    const q = -Math.sign(i) * across[abs(i)]
    const x = q * w,
      a = abs(x)
    const cheeks = bell((a - 0.057) / 0.033, (y - 0.09) / 0.019)
    const orbit = bell((a - 0.045) / 0.032, (y - 0.132) / 0.018)
    const crease = bell((a - 0.044) / 0.027, (y - 0.134) / 0.004)
    const nostril = bell((a - 0.0102) / 0.0048, (y - 0.078) / 0.0028)
    const philtrum = bell(x / 0.015, (y - 0.073) / 0.006)
    const soot = guest ? 0 : 0.48 * bell((x + 0.079) / 0.02, (y - 0.068) / 0.022)
    const chin = bell(x / 0.022, (y - 0.041) / 0.0045)
    const root = clamp((y - 0.147 + x * 0.13) * 22) * 0.39 + 0.18 * abs(q) ** 6
    const blush = mix(
      skin,
      rain ? 0xb44a47 : 0xef685a,
      0.43 * cheeks + 0.3 * bell(x / 0.018, (y - 0.088) / 0.014),
    )
    const shade =
      0.28 * orbit +
      0.18 * crease +
      0.15 * chin +
      0.25 * philtrum +
      0.73 * nostril +
      0.14 * clamp((0.025 - y) * 50)
    return [x, y, face(x, y), mix(blush, 0x542134, clamp(shade + root + soot))]
  })
  return face
}
