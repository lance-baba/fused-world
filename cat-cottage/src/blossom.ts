import { translate } from "./locale.ts";
import * as T from "three/webgpu";
import { center, palette, type Bloom } from "./bloom.ts";
import { clamp, pt, type Point } from "./roam.ts";

// The portrait, play mat and free camera share the loaded rig and room.
export function blossom(scene: T.Scene, camera: T.PerspectiveCamera) {
  const fly = new T.Group(),
    wings = [new T.Group(), new T.Group()];
  const ball = new T.SphereGeometry(1, 14, 9);
  function oval(
    parent: T.Group,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
  ) {
    const mesh = new T.Mesh(ball, new T.MeshBasicMaterial({ color }));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.rotation.z = r;
    parent.add(mesh);
  }
  fly.add(...wings);
  oval(fly, "#482636", 0, 0, 0, 0.038, 0.175, 0.04);
  wings.forEach((wing, i) => {
    const k = i ? 1 : -1;
    for (const [x, y, w, h, r] of [
      [0.18, 0.114, 0.137, 0.245, -0.84],
      [0.148, -0.105, 0.104, 0.139, 1.02],
    ]) {
      oval(wing, "#6b3429", x * k, y, 0, w, h, 0.024, r * k);
      oval(
        wing,
        y > 0 ? "#ffb225" : "#ff7333",
        x * k,
        y,
        0.007,
        w * 0.85,
        h * 0.86,
        0.026,
        r * k,
      );
      oval(
        wing,
        "#fffbca",
        x * k * 1.34,
        y * 1.52,
        0.028,
        w * 0.26,
        h * 0.2,
        0.01,
        r * k,
      );
    }
    oval(wing, "#482636", 0.05 * k, 0.185, 0, 0.009, 0.09, 0.009, -0.6 * k);
  });
  const dust = new T.InstancedMesh(ball, new T.MeshBasicMaterial(), 64);
  dust.frustumCulled = false;
  const temp = new T.Object3D();
  for (let i = 0; i < 64; i++)
    dust.setColorAt(
      i,
      new T.Color(["#ffba4a", "#ff9375", "#fff9bc", "#fff3e3"][i % 4]),
    );
  const fill = scene.getObjectByName("portraitFill") as T.DirectionalLight;
  const ambient = fill.intensity;
  scene.add(fly, dust);
  const hide = () => {
    dust.visible = fly.visible = false;
    fill.intensity = ambient;
  };
  hide();
  function shower(p: Point, time: number, on: boolean) {
    dust.visible = on;
    if (!on) return;
    for (let i = 0; i < 64; i++) {
      const a = i * 13.76 + time * 0.64;
      const y = (6 + i * 1.51 - ((time * (0.52 + (i % 4) * 0.09)) % 6)) % 6;
      temp.position.set(
        p.x + Math.sin(i * 8) * 3.24 + 0.48 * Math.cos(a),
        y,
        p.z + Math.cos(i * 11) * 2.6,
      );
      temp.rotation.set(a, i, a * 0.5);
      temp.scale.set(0.068, 0.018, 0.101).multiplyScalar(Math.min(1, y, 6 - y));
      temp.updateMatrix();
      dust.setMatrixAt(i, temp.matrix);
    }
    dust.instanceMatrix.needsUpdate = true;
  }
  function paint(g: Bloom, cover: boolean, calm: boolean) {
    const c = g.cat,
      t = g.elapsed,
      a = innerWidth / innerHeight,
      vertical = a < 0.93;
    const k = cover ? 1 : g.done ? clamp((g.burst - 0.46) / 1.24, 0, 1) : 0;
    const u = k * k * (3 - 2 * k);
    const mobile = vertical;
    fill.intensity = ambient + 1.6 * u;
    const size = clamp(1.4 / a, 1, 1.48);
    const fov = Math.max(
      49,
      (Math.atan(5.62 / (11.6 * size * a)) * 360) / Math.PI,
    );
    const shift = (!vertical ? 1.33 : 0) * u;
    const portraitFov = mobile
      ? 45
      : Math.max(32, (Math.atan(1.78 / (5.8 * a)) * 360) / Math.PI);
    camera.fov = fov + (portraitFov - fov) * u;
    camera.aspect = a;
    const x = center.x + (c.x - center.x) * u,
      z = center.z + (c.z - center.z) * u;
    camera.position.set(
      x,
      9.35 * size * (1 - u) + (mobile ? 2.35 : 2.04) * u,
      z + 7.2 * size * (1 - u) + (mobile ? 7.35 : 5.63) * u,
    );
    camera.lookAt(x - shift, 0.23 + u * (mobile ? 0.86 : 0.85), z);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const drift = calm ? 0 : Math.sin(t * 1.45);
    if (cover) c.heading = mobile ? 0.07 : -0.13;
    fly.visible = true;
    fly.position.set(
      g.lure.x * (1 - u) +
        (c.x + (mobile ? Math.min(0.86, a * 1.75) : -1.05) + drift * 0.1) * u,
      0.64 + 0.08 * drift + u * ((mobile ? 1.54 : 1.05) + 0.1 * drift),
      g.lure.z * (1 - u) + (c.z + 0.78) * u,
    );
    fly.rotation.set(-0.96 * (1 - u) - 0.2, 0, -0.32 + 0.22 * drift);
    fly.scale.setScalar(1.52 - 0.68 * u);
    wings[0].rotation.y = 0.68 + 0.62 * Math.sin(t * (calm ? 3 : 19));
    wings[1].rotation.y = -wings[0].rotation.y;
    shower(c, t, g.done && !calm);
  }
  const floor = new T.Plane(new T.Vector3(0, 1, 0), 0),
    ray = new T.Raycaster();
  function aim(g: Bloom, x: number, y: number) {
    ray.setFromCamera(
      new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2),
      camera,
    );
    const p = ray.ray.intersectPlane(floor, new T.Vector3());
    if (p && !g.done) {
      const q = project(g.flowers[g.caught]);
      g.aim(pt(p.x, p.z), Math.hypot(x - q.x, y - q.y) < 38 ? g.caught : -1);
    }
  }
  function project(p: Point) {
    const q = new T.Vector3(p.x, 0.045, p.z).project(camera);
    return {
      x: (1 + q.x) * innerWidth * 0.5,
      y: (1 - q.y) * innerHeight * 0.5,
    };
  }
  return { paint, project, hide, aim, shower };
}

// A print-sized keepsake. All images stay in the browser, even when the
// player chooses to download the card. Lost photos leave a coloured seal.
export async function keepsake(
  photos: Record<string, string>,
  names: string[],
  days: number,
) {
  const paper = document.createElement("canvas");
  paper.width = 1200;
  paper.height = 960;
  const ctx = paper.getContext("2d")!;
  ctx.fillStyle = "#fff1d4";
  ctx.fillRect(0, 0, 1200, 960);
  ctx.strokeStyle = "#cb8c58";
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 9]);
  ctx.strokeRect(26, 26, 1148, 908);
  ctx.fillStyle = "#743d27";
  ctx.textAlign = "center";
  ctx.font = "bold 38px serif";
  ctx.fillText(translate("杏 子 湾　 ·　 五 色 花 笺"), 600, 110);
  ctx.font = "bold 72px serif";
  ctx.fillText(translate("猫猫又忘了"), 600, 211);
  ctx.font = "32px sans-serif";
  ctx.fillText(
    translate("忘了追上那只蝴蝶，还记得你回家的脚步。"),
    600,
    276,
    1090,
  );
  const images = await Promise.all(
    names.map(async (_, i) => {
      if (!photos[i]) return;
      const im = new Image();
      im.src = photos[i];
      try {
        await im.decode();
        return im;
      } catch {
        return;
      }
    }),
  );
  images.forEach((im, i) => {
    ctx.save();
    ctx.translate(172 + 214 * i, 507 + Math.sin(i * 2) * 14);
    ctx.rotate(Math.cos(i * 3) * 0.055);
    ctx.fillStyle = "#fffdf5";
    ctx.fillRect(-106, -156, 212, 312);
    ctx.fillStyle = palette[i];
    ctx.fillRect(-94, -144, 188, 232);
    if (im) {
      const scale = Math.min(im.width / 188, im.height / 232);
      const w = 188 * scale,
        h = 232 * scale;
      // Desktop portraits place the subject to the right of the headline.
      const offset = im.width / im.height >= 0.93 ? im.height * 0.41 : 0;
      ctx.drawImage(
        im,
        Math.min(im.width - w, (im.width - w) / 2 + offset),
        (im.height - h) / 2,
        w,
        h,
        -94,
        -144,
        188,
        232,
      );
    }
    ctx.font = "bold 25px sans-serif";
    ctx.fillStyle = "#663920";
    ctx.fillText(translate(names[i]), 0, 131, 186);
    ctx.restore();
  });
  ctx.fillStyle = "#784633";
  ctx.font = "34px serif";
  ctx.fillText(
    translate("一起扑蝶的第 " + days + " 天　·　五位小伙伴留爪"),
    600,
    769,
  );
  ctx.font = "26px sans-serif";
  ctx.fillText(
    translate(
      "花毯初见　 /　 借把梳子　 /　 留张合影　 /　 草地上的朋友　 /　 五色花笺",
    ),
    600,
    861,
    1080,
  );
  return paper.toDataURL("image/jpeg", 0.93);
}
