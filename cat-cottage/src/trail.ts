import { Daydream } from "./daydream.ts";
import { Household, games, nest, type Game } from "./household.ts";
import * as T from "three/webgpu";
import {
  bounds,
  clearance,
  furniture,
  stops,
  type Spot,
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
import { companion, type Rig } from "./companions.ts";
import { walkingCat } from "./stride.ts";

export function trail(assets: Awaited<ReturnType<typeof loadHouse>>) {
  const scene = house(assets),
    camera = new T.PerspectiveCamera(52, 1, 0.065, 78);
  let original: HTMLCanvasElement | undefined,
    dyeIndex = 0;
  const wool = new T.Group();
  scene.add(wool);
  const coral = new T.MeshLambertMaterial({ color: "#df443b" });
  const peach = new T.MeshLambertMaterial({ color: "#ffaf74" });
  wool.add(new T.Mesh(new T.SphereGeometry(0.242, 16, 10), coral));
  const stitch = new T.TorusGeometry(0.241, 0.014, 4, 28);
  for (let i = 0; i < 10; i++) {
    const loop = new T.Mesh(stitch, i % 3 ? coral : peach);
    loop.rotation.set(i * 0.37, 1.3 + i * 0.48, i * 0.34);
    wool.add(loop);
  }
  wool.visible = false;
  const dreams = new Daydream();
  const pendingModels = new Map<number, Promise<Rig>>();
  const rigs = new Map<number, Rig>();
  let current: Rig,
    wide = false;
  let home: Household | undefined,
    roster: number[] = [],
    selected = -1;
  let groupYaw = 0,
    groupPitch = 0,
    opening = 0;
  async function load(index: number) {
    if (rigs.has(index)) return rigs.get(index)!;
    if (!pendingModels.has(index))
      pendingModels.set(
        index,
        companion(scene, index)
          .then((v) => {
            v.root.visible = false;
            rigs.set(index, v);
            return v;
          })
          .finally(() => pendingModels.delete(index)),
      );
    return pendingModels.get(index)!;
  }
  function show() {
    rigs.forEach(
      (v, i) => (v.root.visible = home ? roster.includes(i) : v === current),
    );
  }
  async function select(index: number) {
    current = await load(index);
    selected = index;
    if (home) {
      opening = 0;
      if (!roster.includes(index)) {
        home.cancel();
        roster[home.cats.indexOf(c)] = index;
      }
      c = home.focus = home.cats[roster.indexOf(index)];
      landingView = called = wide = false;
      offset = -2.6;
      eye.y = 0;
      auto = true;
    }
    show();
  }
  async function together(on: boolean, styles: number[] = []) {
    if (!on) {
      home?.cancel();
      home = undefined;
      roster = [];
      show();
      return;
    }
    if (home || selected < 0) return;
    const others = [...new Set([...styles, 1, 4, 0, 3, 2])]
      .filter((i) => i !== selected)
      .slice(0, 2);
    try {
      await Promise.all(
        others.map(async (i) => {
          const v = await load(i);
          v.root.visible = false;
        }),
      );
    } catch (e) {
      show();
      throw e;
    }
    roster = [selected, ...others];
    home = new Household(c);
    opening = c.time === 0 ? 4.2 : 0;
    show();
  }
  let c = new Rover(0),
    auto = true,
    yaw = Math.PI,
    pitch = 0.4,
    offset = 0,
    range = 4.8;
  const eye = new T.Vector3(),
    focus = new T.Vector3();
  let stick = pt(0, 0),
    photo = false,
    landingView = false,
    seatAngle = 0,
    orbit = 0,
    vertical = 0,
    called = false;
  const keys = new Set<string>();
  const reset = () => {
    keys.clear();
    stick = pt(0, 0);
  };
  function enter(id: number, useClassic = false) {
    reset();
    home = undefined;
    roster = [];
    show();
    eye.y = 0;
    c = new Rover(id);
    auto = true;
    wide = false;
    offset = -2.5;
    landingView = called = photo = false;
    yaw = Math.PI + offset;
    pitch = 0.16;
    range = 4.8;
    if (useClassic || !current) {
      if (!rigs.has(-id - 1))
        rigs.set(-id - 1, { ...walkingCat(scene, id), zoom: 1 });
      current = rigs.get(-id - 1)!;
      rigs.forEach((v) => (v.root.visible = v === current));
    }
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
    opening = 0;
    if (name === "photo") {
      photo = true;
      return;
    }
    if (name === "wide") {
      wide = !wide;
      follow(true);
      return;
    }
    wide = false;
    if (home && Object.hasOwn(games, name)) {
      called = landingView = false;
      groupYaw = groupPitch = 0;
      follow(true);
      home.start(name as Game);
      return;
    }
    if (home && name !== "follow") home.cancel();
    if (name === "apart") return;
    if (
      name === "sit" ||
      name === "groom" ||
      name === "sleep" ||
      name === "idle"
    ) {
      if (!c.locked && !c.onBench) {
        follow(true);
        called = false;
        landingView = false;
        c.relax(name);
        if (name !== "idle") {
          offset = -2.88;
          pitch = 0.18;
        }
      }
      return;
    }
    if (name === "follow") {
      follow(!auto);
      return;
    }

    if (c.locked) return;
    if (Object.hasOwn(stops, name)) {
      follow(true);
      called = false;
      landingView = false;
      offset = 0;
      pitch = 0.24;
      c.visit(name as Spot);
      return;
    }
    landingView = false;
    if (name === "hop") {
      follow(true);
      called = false;
      c.hop();
    }
    if (name === "dash") {
      called = false;
      if (auto) {
        offset = -0.58;
        pitch = 0.38;
      }
      const far = places.filter((p) => distance(c, p) > 9 && p !== places[6]);
      c.go(far[Math.floor(Math.random() * far.length)], true);
    }
    if (name === "call") {
      follow(false);
      called = true;
      pitch = 0.45;
      const target = pt(
        eye.x + Math.sin(yaw) * 4.25,
        eye.z + Math.cos(yaw) * 4.25,
      );
      const candidates = [
        target,
        ...places,
        ...Array.from({ length: 16 }, (_, i) =>
          pt(
            eye.x + Math.sin(i * 0.393) * 4.25,
            eye.z + Math.cos(i * 0.393) * 4.25,
          ),
        ),
      ]
        .filter((p) => free(p, clearance + 0.01))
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
    opening = 0;
    wide = false;
    if (home?.active && auto) {
      groupYaw = clamp(groupYaw - dx, -0.68, 0.68);
      groupPitch = clamp(groupPitch + dy, -0.12, 0.55);
      return;
    }
    if (auto) {
      offset -= dx;
      if (landingView) {
        orbit = clamp(orbit - dx, -1, 1);
        vertical = clamp(vertical + dy, -0.15, 0.65);
      }
    } else yaw -= dx;
    pitch = clamp(pitch + dy, auto ? 0.08 : -0.62, 1.14);
  }
  function draw(dt: number, aspect: number, calm = false) {
    const fov = wide ? (aspect < 1 ? 81 : 62) : aspect < 1 ? 67 : 52;
    if (camera.aspect !== aspect || camera.fov !== fov) {
      camera.aspect = aspect;
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    if (home)
      home.cats.forEach(
        (cat, i) => (cat.reach = [1.4, 1.06, 1.54, 1.22, 1.4][roster[i]]),
      );
    if (home) home.step(dt);
    else c.step(dt);
    const dream = dreams.step(c, dt, calm || !!home?.mode);
    const smooth = 1 - Math.exp(-dt * 6);
    const strafe =
      stick.x + Number(keys.has("KeyD")) - Number(keys.has("KeyA"));
    const forward =
      stick.z + Number(keys.has("KeyW")) - Number(keys.has("KeyS"));
    const mag = Math.hypot(strafe, forward);
    if (mag > 0.04) {
      wide = false;
      opening = 0;
      follow(false);
    }
    if (auto) {
      if (
        !landingView &&
        ((c.spot && distance(c, c.station[0]) < 3.35) ||
          c.crossing ||
          c.busy ||
          c.onBench)
      ) {
        landingView = true;
        orbit = vertical = 0;
        seatAngle =
          { bench: 2.65, sofa: 3.02, tree: -2.5, sun: -0.27, table: 3.14 }[
            c.spot ?? "bench"
          ] - offset;
      }
      if (!c.spot && c.speed > 0) landingView = false;
      const base = (landingView ? seatAngle : c.heading) + offset;
      const arm =
        (aspect < 1 ? 7.2 : 5.08) * (c.busy || c.onBench ? 1.18 : current.zoom);
      // Prefer a trailing view. Seek an open flank when a wall would push
      // the lens into the animal, and shorten the arm during the transition.
      const ground = c.y;
      focus.set(
        c.x,
        ground + (c.activity === "sleep" ? 0.68 : 1.29) * current.zoom,
        c.z,
      );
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
          landingView && c.spot && c.spot !== "sun"
            ? furniture[c.spot]
            : undefined,
        );
        for (const [k, bound] of [
          ["x", bounds.x - 0.43],
          ["z", bounds.z - 0.43],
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
        13.85,
        focus.y - ground * 0.06 + range * Math.tan(pitch) + rise,
      );
      eye.set(
        c.x - range * Math.sin(yaw),
        eye.y === 0 ? desiredY : eye.y + (desiredY - eye.y) * smooth,
        c.z - range * Math.cos(yaw),
      );
      if (landingView && c.spot === "table") {
        // Low frontal view through the open bay, never through the apron.
        eye.set(
          4.6 + arm,
          clamp(1.35 + vertical * 2, 0.85, 2.47),
          -6 + clamp((c.z + 6) * (1 - arm / 2.64) + orbit, -3.4, 3.4),
        );
        focus.y = 1.03;
      }
      if (landingView && c.spot === "sofa") {
        eye.set(
          c.x - 1.1 - Math.sin(orbit) * arm,
          Math.max(3.3, focus.y + 1.05 + vertical * arm),
          c.z + Math.cos(orbit) * arm,
        );
      }
      if (landingView && c.spot === "tree") {
        eye.set(
          Math.max(-22.4, c.x + arm * (0.34 - Math.sin(orbit))),
          clamp(focus.y + 1.26 + vertical * arm, 3.8, 14.3),
          c.z + Math.cos(orbit) * arm * 1.11,
        );
      }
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
        !home?.mode &&
        called &&
        c.mode === "rest" &&
        !c.path.length &&
        distance(c, eye) < 5.7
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
    if (auto && home?.active && !wide) {
      const chase = home.mode === "chase",
        lick = home.mode === "lick";
      const size = aspect < 1 ? Math.min(2.1, 0.92 / aspect) : 1;
      const radius =
        home.mode === "yarn" ? 9.1 : chase ? 13.5 : lick ? 5.6 : 5.62;
      const targetX =
        nest.x + (chase ? 0.23 * (c.x - nest.x) : lick ? 0.12 : 0);
      const targetZ = chase ? 1.5 : nest.z;
      const phi = groupYaw + (chase ? 0.12 : lick ? -0.21 : 0.16);
      const lift =
        home.mode === "yarn" ? 7.5 : chase ? 10.8 : lick ? 2.67 : 2.94;
      camera.position.set(
        clamp(targetX + Math.sin(phi) * radius * size, -20, -2),
        clamp((lift + groupPitch * radius) * size, 1.65, 14.5),
        Math.min(18.75, targetZ + Math.cos(phi) * radius * size),
      );
      camera.lookAt(targetX, chase ? 0.9 : lick ? 1.09 : 0.67, targetZ);
    } else if (wide) {
      camera.position.set(
        clamp(c.x * 0.38, -9, 9),
        14.1,
        Math.min(19, c.z + 17),
      );
      camera.lookAt(c.x * 0.76, 0.15, c.z * 0.75 - 1.6);
    } else {
      camera.position.copy(eye);
      camera.lookAt(focus);
    }
    if (auto && home && opening > 0) {
      // Introduce all three residents before settling behind the active cat.
      opening = Math.max(0, opening - dt);
      const u = Math.min(1, opening / 2.65);
      const w = u * u * (3 - 2 * u);
      camera.position.lerp(
        new T.Vector3(
          nest.x,
          aspect < 1 ? 9.85 : 4.56,
          aspect < 1 ? 18.6 : 12.27,
        ),
        w,
      );
      camera.lookAt(focus.clone().lerp(new T.Vector3(nest.x, 1.04, nest.z), w));
    }
    camera.updateMatrixWorld();
    if (home) {
      const close = home.cats.map(
        (cat) =>
          camera.position.distanceTo(new T.Vector3(cat.x, cat.y + 1, cat.z)) <
          14,
      );
      const cast = !home.active && close.filter(Boolean).length <= 1;
      home.cats.forEach((cat, i) => {
        const detail =
          cat === c && close[i]
            ? "close"
            : close[i] || home?.active
              ? "near"
              : "far";
        rigs.get(roster[i])!.pose(cat, 0, detail, cat === c && cast);
      });
    } else current.pose(c, c.mode === "rest" ? 1 : 0);
    wool.visible = !!home?.rally;
    if (home?.rally) {
      const { position, roll, lift } = home.rally;
      wool.position.set(position.x, 0.265 + lift, position.z);
      wool.rotation.set(roll, 0.46, -roll * 0.5);
    }
    const take = photo;
    photo = false;
    const bearing = angle(Math.atan2(c.x - eye.x, c.z - eye.z) - yaw);
    return { dream, auto, wide, c, take, player: eye, bearing, home, roster };
  }
  return {
    show,
    ensureCast(ids: number[]) {
      return Promise.all(ids.map(load));
    },
    stageCats(cats: Rover[], ids: number[]) {
      wool.visible = false;
      rigs.forEach((rig, id) => {
        const i = ids.indexOf(id);
        rig.root.visible = i >= 0;
        if (i >= 0) rig.pose(cats[i], 0, i === 0 ? "close" : "near", true);
      });
    },
    portrait(cat: Rover) {
      wool.visible = false;
      rigs.forEach((v) => (v.root.visible = v === current));
      current.pose(cat, 0, "close", true);
    },
    sendBall(x: number, y: number) {
      if (!home?.rally) return false;
      const cuts = home.cats
        .map((cat) => {
          const p = new T.Vector3(cat.x, 0.9, cat.z).project(camera);
          return { cat, d: Math.hypot((p.x - x) * camera.aspect, p.y - y) };
        })
        .sort((a, b) => a.d - b.d);
      return cuts[0].d < 0.44 && home.rally.request(cuts[0].cat);
    },
    dye(i: number) {
      const mat = scene.getObjectByName("quilt") as T.Mesh<
        T.CircleGeometry,
        T.MeshLambertMaterial
      >;
      if (i === dyeIndex) return;
      const map = mat.material.map!;
      original ??= map.image as HTMLCanvasElement;
      const canvas = document.createElement("canvas");
      canvas.width = original.width;
      canvas.height = original.height;
      const brush = canvas.getContext("2d")!;
      brush.filter = "hue-rotate(" + [0, 126, 184, 269][i] + "deg)";
      brush.drawImage(original, 0, 0);
      map.image = canvas;
      map.needsUpdate = true;
      dyeIndex = i;
    },
    select,
    together,
    get roster() {
      return roster;
    },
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
