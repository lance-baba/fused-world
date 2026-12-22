import * as T from "three/webgpu";
import { center } from "./bloom.ts";
import type { Encounter } from "./catos.ts";
import { shadow } from "./art.ts";

export function playthings(scene: T.Scene, camera: T.PerspectiveCamera) {
  const root = new T.Group();
  scene.add(root);
  const sphere = new T.SphereGeometry(1, 16, 12),
    cube = new T.BoxGeometry(),
    disc = new T.CylinderGeometry(1, 1, 1, 32),
    ring = new T.TorusGeometry(1, 0.063, 7, 30);
  const colors = [
    "#ee6851",
    "#f6bc49",
    "#619d94",
    "#ff163b",
    "#89d3f9",
    "#fff2d7",
    "#d88e53",
    "#483645",
    "#b67ab5",
    "#487aba",
  ].map((color) => new T.MeshLambertMaterial({ color }));
  function toy(i: number) {
    const base = new T.Group(),
      g = new T.Group();
    root.add(base);
    base.add(g);
    shadow(base, 0, 0, i === 6 ? 1.8 : 1.21, i === 6 ? 1.5 : 1.15, 0.025);
    function piece(
      geo: T.BufferGeometry,
      c: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      r = 0,
    ) {
      const obj = new T.Mesh(geo, colors[c]);
      obj.position.set(x, y, z);
      obj.scale.set(w, h, d);
      obj.rotation.z = r;
      g.add(obj);
      return obj;
    }
    switch (i) {
      case 0:
        piece(cube, 6, 0, 0.09, 0.25, 0.052, 0.055, 1.17);
        for (let a = -1; a <= 1; a++)
          piece(
            sphere,
            a + 1,
            0.18 * a,
            0.36,
            -0.23,
            0.117,
            0.42,
            0.09,
            -a * 0.53,
          );
        piece(sphere, 1, 0, 0.13, 0, 0.13, 0.13, 0.14);
        break;
      case 1:
        piece(cube, 6, 0, 0.08, 0, 1.45, 0.1, 1.05);
        for (const a of [-1, 1]) {
          piece(cube, 6, a * 0.7, 0.27, 0, 0.07, 0.43, 1.05);
          piece(cube, 6, 0, 0.27, a * 0.52, 1.46, 0.43, 0.06);
          piece(cube, 1, a * 0.83, 0.43, 0, 0.31, 0.044, 1, -a * 0.4);
        }
        piece(cube, 5, 0.22, 0.27, 0.56, 0.46, 0.22, 0.01);
        break;
      case 2:
        piece(sphere, 0, 0, 0.37, 0, 0.37, 0.37, 0.37);
        for (let a = 0; a < 7; a++)
          piece(
            ring,
            a % 2 ? 5 : 1,
            0,
            0.37,
            0,
            0.368,
            0.37,
            0.21,
          ).rotation.set(0.3 * a, 0.55 * a, 0.21);
        break;
      case 3:
        piece(sphere, 3, 0, 0.07, 0, 0.165, 0.065, 0.165);
        piece(sphere, 5, 0, 0.118, 0, 0.07, 0.022, 0.07);
        break;
      case 4:
        piece(disc, 9, 0, 0.14, 0, 0.54, 0.2, 0.54);
        piece(disc, 5, 0, 0.23, 0, 0.55, 0.09, 0.55);
        piece(disc, 4, 0, 0.28, 0, 0.47, 0.03, 0.47);
        piece(sphere, 5, 0.18, 0.3, 0, 0.13, 0.01, 0.03);
        break;
      case 5:
        piece(disc, 5, 0, 0.085, 0, 0.61, 0.09, 0.61);
        piece(sphere, 0, -0.09, 0.21, 0, 0.4, 0.116, 0.19);
        for (const a of [-1, 1])
          piece(sphere, 1, 0.34, 0.2, 0.07 * a, 0.18, 0.08, 0.08).rotation.y =
            a * 0.64;
        piece(sphere, 7, -0.29, 0.304, 0.02, 0.04, 0.04, 0.04);
        break;
      case 6:
        piece(sphere, 2, 0, 0.22, 0, 0.95, 0.22, 0.76);
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            piece(sphere, 5, a * 0.31, 0.421, b * 0.21, 0.055, 0.03, 0.055);
        break;
      case 7:
        for (const a of [-1, 1]) {
          piece(sphere, 8, a * 0.23, 0.5, 0, 0.197, 0.33, 0.07, -a * 0.6);
          piece(sphere, 0, a * 0.18, 0.23, 0, 0.136, 0.18, 0.06, a * 0.52);
          piece(sphere, 5, a * 0.29, 0.55, 0.06, 0.064, 0.08, 0.024);
        }
        piece(sphere, 7, 0, 0.34, 0, 0.05, 0.21, 0.055);
        break;
      case 8:
        piece(sphere, 1, 0, 0.34, 0, 0.32, 0.33, 0.32);
        piece(disc, 6, 0, 0.16, 0, 0.384, 0.105, 0.384);
        piece(ring, 6, 0, 0.69, 0, 0.128, 0.128, 0.27);
        break;
      case 9:
        piece(disc, 7, 0, 0.17, 0, 0.615, 0.24, 0.615);
        piece(disc, 5, 0, 0.31, 0, 0.617, 0.117, 0.617);
        piece(disc, 2, 0.2, 0.4, 0, 0.2, 0.12, 0.2);
        for (const a of [-1, 1])
          piece(sphere, 4, a * 0.14, 0.2, 0.599, 0.04, 0.04, 0.04);
        break;
    }
    return { base, g };
  }
  const objects = Array.from({ length: 10 }, (_, i) => toy(i));
  function draw(run: Encounter, calm = false) {
    root.visible = true;
    const t = run.tick / 90,
      c = run.cats[0];
    objects.forEach(({ base, g }, i) => {
      const j = i === run.r.first ? 0 : 1;
      base.visible = j === 0 || (i === run.second && run.tick >= run.r.cue);
      if (!base.visible) return;
      const point = run.points[j],
        active = j === run.target && !run.finished;
      const hit = active ? c.bat : 0;
      base.position.set(point.x, 0.042, point.z);
      g.rotation.set(0, 0, 0);
      g.position.set(0, 0, 0);
      if (i === 7 || i === 0) {
        g.rotation.z = 0.19 * Math.sin(9 * t) + hit * 0.43;
        g.position.y = (i === 7 ? 0.43 : 0.08) * (1 + Math.sin(t * 4));
      }
      if (i === 2 || i === 8) {
        g.position.x = hit * 0.34;
        g.rotation.z = -hit * 0.8;
      }
      if (i === 9 || i === 3) {
        g.position.x = 0.36 * Math.sin(t * (i === 3 ? 6 : 1.7));
        g.position.z = 0.18 * Math.sin(t * 3);
      }
      if (i === 6) g.scale.y = 1 - hit * 0.41;
    });
    const a = (camera.aspect = innerWidth / innerHeight),
      wide = run.r.trio;
    const focus =
      wide || calm
        ? 0
        : run.phase === "resolve" || (run.finished && !run.remembers)
          ? Math.min(1, run.elapsed / 80)
          : run.phase === "recall"
            ? Math.max(0, 1 - run.elapsed / 65)
            : 0;
    const span = Math.max(
      wide ? 9.6 : 7.2 - 2.4 * focus,
      (wide ? 7.9 : 6.3 - 1.12 * focus) * a,
    );
    camera.fov = (2 * Math.atan(span / (2 * a * 9)) * 180) / Math.PI;
    const x = center.x + (c.x - center.x) * focus,
      z = center.z + (wide ? -0.26 : 0.85);
    camera.position.set(x, wide ? 5.7 : 4.08, z + 8);
    camera.lookAt(x, wide ? 0.24 : 0.58, z);
    camera.updateProjectionMatrix();
  }
  return {
    draw,
    hide() {
      root.visible = false;
    },
  };
}
