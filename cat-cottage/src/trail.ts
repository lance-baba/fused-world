import * as T from "three/webgpu";
import {
  angle,
  clamp,
  free,
  obstruction,
  pt,
  Rover,
  places,
  distance,
  type Point,
} from "./roam.ts";
import { house, loadHouse } from "./house.ts";
import { walkingCat } from "./stride.ts";

export function trail(assets: Awaited<ReturnType<typeof loadHouse>>) {
  const scene = house(assets),
    camera = new T.PerspectiveCamera(52, 1, 0.065, 78);
  const rigs = new Map<number, ReturnType<typeof walkingCat>>();
  let c = new Rover(0),
    auto = true,
    yaw = Math.PI,
    pitch = 0.4,
    offset = 0,
    range = 5.68;
  const eye = new T.Vector3(),
    focus = new T.Vector3();
  let stick = pt(0, 0),
    photo = false,
    landingView = false,
    seatAngle = 0,
    called = false;
  const keys = new Set<string>();
  const reset = () => {
    keys.clear();
    stick = pt(0, 0);
  };
  function enter(id: number) {
    reset();
    eye.y = 0;
    c = new Rover(id);
    auto = true;
    offset = -0.16;
    landingView = called = photo = false;
    yaw = Math.PI;
    pitch = 0.4;
    range = 5.68;
    if (!rigs.has(id)) rigs.set(id, walkingCat(scene, id));
    rigs.forEach((v, k) => (v.root.visible = k === id));
  }
  function follow(value: boolean) {
    if (auto === value) return;
    if (value) {
      offset = 0;
      pitch = 0.4;
      called = false;
    } else if (!free(eye, 0.29)) {
      // Recover a floor position if a follow camera was above low furniture.
      const safe = places
        .filter((p) => free(p, 0.3))
        .sort((a, b) => distance(a, eye) - distance(b, eye))[0];
      eye.x = safe.x;
      eye.z = safe.z;
      yaw = Math.atan2(c.x - eye.x, c.z - eye.z);
      pitch = 0.48;
    } else {
      pitch = Math.atan2(
        eye.y - focus.y,
        Math.hypot(eye.x - focus.x, eye.z - focus.z),
      );
      eye.y = clamp(eye.y, 1.4, 5.7);
    }
    auto = value;
  }
  function command(name: string) {
    if (name === "follow") {
      follow(!auto);
      return;
    }
    if (name === "photo") {
      photo = true;
      return;
    }
    if (c.busy) return;
    if (name === "hop") {
      follow(true);
      called = false;
      c.hop();
    }
    if (name === "dash") {
      called = false;
      const far = places.filter((p) => distance(c, p) > 9 && p !== places[6]);
      c.go(far[Math.floor(Math.random() * far.length)], true);
    }
    if (name === "call") {
      follow(false);
      called = true;
      pitch = 0.6;
      const target = pt(
        eye.x + Math.sin(yaw) * 2.65,
        eye.z + Math.cos(yaw) * 2.65,
      );
      const candidates = [
        target,
        ...places,
        ...Array.from({ length: 16 }, (_, i) =>
          pt(
            eye.x + Math.sin(i * 0.393) * 2.65,
            eye.z + Math.cos(i * 0.393) * 2.65,
          ),
        ),
      ]
        .filter((p) => free(p, 1.25))
        .sort((a, b) => distance(a, target) - distance(b, target));
      for (const p of candidates) if (c.go(p, true)) break;
    }
  }
  function move(dx: number, dz: number) {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.14));
    for (let j = 0; j < steps; j++) {
      if (free(pt(eye.x + dx / steps, eye.z), 0.29)) eye.x += dx / steps;
      if (free(pt(eye.x, eye.z + dz / steps), 0.29)) eye.z += dz / steps;
    }
  }
  function turn(dx: number, dy: number) {
    if (auto) offset -= dx;
    else yaw -= dx;
    pitch = clamp(pitch + dy, auto ? 0.08 : -0.62, 1.14);
  }
  function draw(dt: number, aspect: number) {
    if (camera.aspect !== aspect) {
      camera.aspect = aspect;
      camera.fov = aspect < 1 ? 67 : 52;
      camera.updateProjectionMatrix();
    }
    c.step(dt);
    const smooth = 1 - Math.exp(-dt * 6);
    const strafe =
      stick.x + Number(keys.has("KeyD")) - Number(keys.has("KeyA"));
    const forward =
      stick.z + Number(keys.has("KeyW")) - Number(keys.has("KeyS"));
    const mag = Math.hypot(strafe, forward);
    if (mag > 0.04) follow(false);
    if (auto) {
      if (
        !landingView &&
        ((c.climb && distance(c, { x: -1.28, z: 6 }) < 3.5) ||
          c.busy ||
          c.onBench)
      ) {
        landingView = true;
        seatAngle = 2.65 - offset;
      }
      if (!c.busy && !c.climb && !c.onBench && c.speed > 0) landingView = false;
      const base = (landingView ? seatAngle : c.heading) + offset;
      const arm = aspect < 1 ? 7.55 : 5.72;
      // Prefer a trailing view. Seek an open flank when a wall would push
      // the lens into the animal, and shorten the arm during the transition.
      const ground = c.y;
      focus.set(c.x, ground + 1.08, c.z);
      const future = c.path[0] ?? c;
      const advance = Math.min(
        1,
        (0.42 * c.speed + 0.63) / Math.max(0.01, distance(c, future)),
      );
      const next = pt(
        c.x + (future.x - c.x) * advance,
        c.z + (future.z - c.z) * advance,
      );
      function reach(a: number, origin: Point = c) {
        const end = pt(
          origin.x - Math.sin(a) * arm,
          origin.z - Math.cos(a) * arm,
        );
        let u = obstruction(
          origin,
          end,
          0.38,
          focus.y,
          focus.y + arm * Math.tan(pitch),
        );
        // Stay in front of the cabinet and foliage even when the camera rises.
        if (end.z > 9.9 && origin.z < 9.9 && end.x < 1.6 && end.x > -5.95)
          u = Math.min(u, (9.9 - origin.z) / (end.z - origin.z));
        for (const [k, bound] of [
          ["x", 10.59],
          ["z", 11.59],
        ] as const) {
          const diff = end[k] - origin[k];
          if (Math.abs(diff) > 0.0001)
            u = Math.min(u, (Math.sign(diff) * bound - origin[k]) / diff);
        }
        return arm * u;
      }
      let best = base,
        bestScore = -Infinity;
      for (let k = -16; k <= 16; k++) {
        const a = base + (k * Math.PI) / 16;
        const room = reach(a),
          ahead = reach(a, next);
        const score =
          Math.min(arm * 0.83, room) * 0.55 +
          Math.min(arm * 0.83, ahead) * 0.45 -
          1.38 * Math.abs(angle(a - base)) -
          0.55 * Math.abs(angle(a - yaw));
        if (score > bestScore) {
          bestScore = score;
          best = a;
        }
      }
      yaw += clamp(
        angle(best - yaw) * (1 - Math.exp(-3.65 * dt)),
        -dt * 2.32,
        dt * 2.32,
      );
      const limit = reach(yaw);
      range = Math.min(limit, range + (limit - range) * smooth);
      const rise = (arm - range) * 1.09;
      const desiredY = Math.min(
        6.85,
        1.08 + ground * 0.51 + range * Math.tan(pitch) + rise,
      );
      eye.set(
        c.x - range * Math.sin(yaw),
        eye.y === 0 ? desiredY : eye.y + (desiredY - eye.y) * smooth,
        c.z - range * Math.cos(yaw),
      );
    } else {
      const speed =
        (dt *
          (keys.has("ShiftLeft") ||
          keys.has("ShiftRight") ||
          (mag > 0.96 && stick.z > 0.92)
            ? 8.6
            : 4.7)) /
        Math.max(1, mag);
      move(
        (forward * Math.sin(yaw) - strafe * Math.cos(yaw)) * speed,
        (forward * Math.cos(yaw) + strafe * Math.sin(yaw)) * speed,
      );
      if (
        called &&
        c.mode === "rest" &&
        !c.path.length &&
        distance(c, eye) < 4
      ) {
        const turn = angle(Math.atan2(eye.x - c.x, eye.z - c.z) - c.heading);
        c.heading += clamp(turn, -dt * 3.5, dt * 3.5);
        c.wait = Math.max(0.26, c.wait);
      }
      if (mag > 0.04) called = false;
      eye.y += ((called ? 3.06 : 4.35) - eye.y) * smooth;
      focus.set(
        eye.x + Math.sin(yaw),
        eye.y - Math.tan(pitch),
        eye.z + Math.cos(yaw),
      );
    }
    camera.position.copy(eye);
    camera.lookAt(focus);
    camera.updateMatrixWorld();
    rigs.get(c.id)!.pose(c, c.mode === "rest" ? 1 : 0);
    const take = photo;
    photo = false;
    const bearing = angle(Math.atan2(c.x - eye.x, c.z - eye.z) - yaw);
    return { auto, c, take, player: eye, bearing };
  }
  return {
    enter,
    draw,
    camera,
    scene,
    command,
    keys,
    turn,
    reset,
    stick: (p: Point) => (stick = p),
  };
}
