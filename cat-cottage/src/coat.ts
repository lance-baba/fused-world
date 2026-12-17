import * as T from "three/webgpu";
import { batch, surface, mesh, group, type Parent } from "./art.ts";
import { profiles } from "./acting.ts";
let masks: HTMLImageElement | undefined, coat: HTMLImageElement | undefined;

export async function loadCoat() {
  const read = async (name: string) => {
    const img = new Image();
    img.src = "./" + name + ".webp";
    await img.decode();
    return img;
  };
  [masks, coat] = await Promise.all([read("masks"), read("coat")]);
}
const centers = [365, 1091, 1820];
export function faceMap(i: number) {
  return surface(640, 640, (c) => {
    c.fillStyle = profiles[i].coat;
    c.fillRect(0, 0, 640, 640);
    if (!masks || !coat) return;
    c.drawImage(masks, centers[i] - 312, 133, 624, 572, 0, 0, 640, 640);
    // Replace the entire orbital area with continuous short hair. The lid
    // margin and iris move independently, including at full closure.
    const pixels = c.getImageData(0, 0, 640, 640),
      data = pixels.data;
    c.drawImage(
      coat,
      (i % 2) * 627 + 6,
      Math.floor(i / 2) * 627 + 6,
      615,
      615,
      0,
      0,
      640,
      640,
    );
    const hair = c.getImageData(0, 0, 640, 640).data;
    for (let v = 217; v < 400; v++)
      for (let u = 100; u < 540; u++) {
        const dx = (Math.abs(u - 320) - 128) / 79,
          dy = (v - 306 + dx * 10) / 72;
        const r = dx * dx + dy * dy;
        if (r >= 1) continue;
        const shadow = 0.68 + 0.31 * r - 0.17 * Math.exp(-12 * dy * dy);
        const blend = Math.min(1, (1 - r) * 2.15);
        for (let j = 0; j < 3; j++) {
          const k = (640 * v + u) * 4 + j;
          data[k] += blend * (hair[k] * shadow - data[k]);
        }
      }
    c.putImageData(pixels, 0, 0);
  });
}
export function fibers(i: number) {
  return surface(512, 512, (c) => {
    c.fillStyle = i === 3 ? "#ede9df" : profiles[i].coat;
    c.fillRect(0, 0, 512, 512);
    if (coat)
      c.drawImage(
        coat,
        (i % 2) * 627 + 6,
        Math.floor(i / 2) * 627 + 6,
        615,
        615,
        0,
        0,
        512,
        512,
      );
    if (i === 3) {
      const shadow = c.createLinearGradient(0, 90, 0, 360);
      shadow.addColorStop(0, "#361d16ba");
      shadow.addColorStop(0.55, "#361d1644");
      shadow.addColorStop(1, "#361d1600");
      c.fillStyle = shadow;
      c.fillRect(0, 0, 512, 512);
    }
  });
}
// Rounded, concave pinna with raised lateral cartilage and fur on the back.
export function ear(parent: Parent, s: number, i: number) {
  const pivot = group(parent, 0.623 * s, 0.43, -0.084);
  const geo = new T.PlaneGeometry(1, 1, 18, 18),
    pos = geo.attributes.position;
  for (let k = 0; k < pos.count; k++) {
    const u = geo.attributes.uv.getX(k),
      v = geo.attributes.uv.getY(k);
    const arch = Math.sin(u * Math.PI),
      w = (1 - v) ** 0.72;
    const x = (u - 0.5) * 0.833 * w + 0.272 * v;
    pos.setXYZ(
      k,
      x,
      -0.239 + 0.999 * v + 0.141 * arch - 0.17 * (1 - u) * (1 - v),
      0.258 * (1 - arch) * w - 0.112 * v + 0.033 * Math.sin(v * 6),
    );
  }
  geo.computeVertexNormals();
  const map = surface(256, 320, (c) => {
    c.fillStyle = profiles[i].coat;
    c.fillRect(0, 0, 256, 320);
    if (!masks) return;
    for (let j = 0; j < 320; j++) {
      const f = j / 320,
        y = 13 + f * 301,
        half = 20 + f ** 0.72 * 109;
      const cx = centers[i] + s * (299 - 104 * f);
      c.save();
      if (s < 0) {
        c.translate(256, 0);
        c.scale(-1, 1);
      }
      c.drawImage(masks, cx - half, y, 2 * half, 1.2, 0, j, 256, 1);
      c.restore();
    }
  });
  mesh(pivot, geo, new T.MeshLambertMaterial({ map, side: T.DoubleSide }));
  const size = profiles[i].ear;
  pivot.scale.set(s * size, size, size);
  return pivot;
}
function irisMap(i: number) {
  return surface(256, 256, (c) => {
    const radial = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    for (const [r, tint] of [
      [0, "#090b0d"],
      [0.62, "#100f0e"],
      [0.66, "#796448"],
      [0.82, profiles[i].iris],
      [0.96, "#493421"],
      [1, "#211711"],
    ] as const)
      radial.addColorStop(r, tint);
    c.fillStyle = radial;
    c.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 351; j++) {
      const x = Math.cos(j * 2.4),
        y = Math.sin(j * 2.4);
      c.strokeStyle = j % 2 ? "#ffedab44" : "#30190a55";
      c.beginPath();
      c.moveTo(128 + 84 * x, 128 + 84 * y);
      c.lineTo(128 + 122 * x, 128 + 122 * y);
      c.stroke();
    }
    const shade = c.createLinearGradient(0, 0, 0, 256);
    shade.addColorStop(0, "#0a0807eb");
    shade.addColorStop(0.52, "#13090644");
    shade.addColorStop(1, "#feeab411");
    c.fillStyle = shade;
    c.fillRect(0, 0, 256, 256);
  });
}
export function eye(p: Parent, s: number, i: number) {
  const socket = group(p, s * 0.397, 0.042, 0.749);
  socket.rotation.y = s * 0.4;
  const lens = new T.PlaneGeometry(1, 1, 22, 12);
  const map = irisMap(i);
  const glass = new T.MeshBasicMaterial({ map, side: T.DoubleSide });
  const cornea = mesh(socket, lens, glass);
  cornea.name = "cornea";
  const reflection = group(socket);
  const gleam = new T.MeshBasicMaterial({ color: "#d5dfea" });
  for (let j = 0; j < 2; j++) {
    const glint = mesh(
      reflection,
      new T.SphereGeometry(0.015, 8, 6),
      gleam,
      -0.049 + j * 0.024,
      0.047,
      0.097,
    );
    glint.scale.set(0.68, 1.1, 0.37);
  }
  batch(reflection);
  const coords = lens.attributes.uv.array.slice();
  let last = -1;
  return (open: number, size: number, joy: number, x: number, y: number) => {
    const amount = Math.max(0.069, open);
    const key = open + joy * 2;
    if (last !== key) {
      for (let k = 0; k < lens.attributes.position.count; k++) {
        const u = coords[2 * k] * 2 - 1,
          v = coords[2 * k + 1] * 2 - 1;
        const rim = (1 - u * u) ** 0.665;
        const yy =
          0.021 * s * u +
          rim * (v * 0.14 * amount + 0.026 * (1 - open) * (joy * 2 - 1));
        const z = 0.049 + 0.049 * (1 - u * u - (yy / 0.179) ** 2);
        lens.attributes.position.setXYZ(k, 0.195 * u, yy, z);
        lens.attributes.uv.setXY(k, 0.5 + 0.549 * u, 0.5 + yy / 0.36);
      }
      lens.attributes.position.needsUpdate = true;
      lens.attributes.uv.needsUpdate = true;
      lens.computeBoundingSphere();
      last = key;
    }
    glass.color.setScalar(Math.min(1, 0.085 + open * 2));
    const radius = 1 / (1 + 0.63 * (size - 1));
    map.repeat.set(radius, 1);
    map.offset.set((1 - radius) * 0.5 - 0.086 * x, 0.019 - 0.055 * y);
    reflection.visible = amount > 0.57;
    reflection.position.set(0.013 * x, 0.009 * y, 0);
  };
}
