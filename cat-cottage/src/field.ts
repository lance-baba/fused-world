import { addCloseDetail } from "animajs/detail";
import * as T from "three/webgpu";
import { loadAnimalPack, loadAnimalSculpt } from "animajs/loader";
import {
  makeAnimalGroup,
  makeAnimalMotion,
  type AnimalModel,
  type AnimalMotionOptions,
} from "animajs";
import {
  FieldLife,
  type Place,
  type Runner,
  type FieldKey,
} from "./pasture.ts";
import { grounds } from "./grounds.ts";
import { clamp } from "./roam.ts";
import { ball, shadow, group } from "./art.ts";
import { transitions } from "./transitions.ts";

export async function field(place: Place) {
  const life = new FieldLife(place);
  const kennel =
    place === "dogs"
      ? await loadAnimalPack("./sculpts", "companions")
      : undefined;
  const models = await Promise.all(
    life.animals.map(async (a) => {
      const key = a.key;
      const lib =
        kennel ??
        (await loadAnimalSculpt(
          "./sculpts",
          key === "horse" ? "horse" : "foal",
        ));
      return lib.get(key)! as AnimalModel<FieldKey>;
    }),
  );
  const { scene, sails } = grounds(place);
  const camera = new T.PerspectiveCamera(44, 1, 0.04, 155);
  const toy = group(scene);
  ball(toy, "#e44824", 0, 0, 0, 0.16);
  ball(toy, "#ffdd65", 0, 0, 0, 0.17, 0.052, 0.17);
  const mark = shadow(scene, 0, 0, 0.46, 0.44);
  const treats = life.animals.map(() => {
    const snack = group(scene);
    for (const sign of [-1, 1]) {
      ball(snack, "#c84321", sign * 0.15, 0.14, 0, 0.155);
      ball(snack, "#4f8c32", sign * 0.19, 0.29, 0, 0.084, 0.032, 0.05);
    }
    return snack;
  });
  function bind(a: Runner, i: number) {
    const model = addCloseDetail(models[i], {
      density: place === "dogs" ? 1.05 : 0.68,
    });
    const parent = group(scene);
    const rig = makeAnimalGroup(parent, model, 1);
    const motion = makeAnimalMotion({
      model,
      path: a.path,
    } as AnimalMotionOptions<FieldKey>);
    const mix = transitions(model.parts[0].geo);
    const span = model.span * a.scale;
    const shade = shadow(parent, 0, 0, span * 0.5, span * 0.93);
    const nose = new T.Vector3().fromArray(model.anchors!.nose as number[]);
    const local = new T.Vector3();
    return () => {
      const dx = a.x - life.current.x,
        dz = a.z - life.current.z;
      const lateral = dx * Math.cos(pan - 0.13) - dz * Math.sin(pan - 0.13);
      const depth = dx * Math.sin(pan - 0.13) + dz * Math.cos(pan - 0.13);
      parent.visible = wide || depth < 1 || Math.abs(lateral) > span * 0.75;
      const frame = a.frame();
      const pose = motion(frame)!;
      const y =
        mix(
          a,
          a.gait,
          a.time,
          a.gait === "graze" ? 0.5 : 0.157,
          pose.skin!,
          pose.position.y * a.scale,
        ) + 0.014;
      pose.position.set(a.x, y, a.z);
      pose.scale = a.scale;
      shade.position.set(a.x, 0.018, a.z);
      shade.rotation.z = Math.PI / 2 - a.heading;
      rig.reset();
      rig.place(pose);
      rig.finish();
      const snack = treats[i];
      snack.visible =
        parent.visible &&
        life.stage === "graze" &&
        a.speed < 0.15 &&
        life.elapsed < 4.6;
      if (snack.visible) {
        const d = (a.key === "horse" ? 1.56 : 0.91) * a.scale;
        snack.position.set(
          a.x + d * Math.cos(a.heading),
          0.012,
          a.z + d * Math.sin(a.heading),
        );
      }
      if (a.carrying || a.rolling) {
        local.copy(nose).applyMatrix4(pose.skin![4]).multiplyScalar(a.scale);
        const mouth = new T.Vector3(a.x, y, a.z)
          .addScaledVector(pose.forward, local.x + 0.04)
          .addScaledVector(pose.up, local.y - 0.112)
          .addScaledVector(pose.across!, local.z);
        mouth.y = Math.max(0.16, mouth.y);
        const w = a.carrying
          ? 1
          : life.stage === "pick"
            ? clamp((life.elapsed - pickStart) / 0.45, 0, 1)
            : clamp(1 - (life.elapsed - dropStart) / 0.31, 0, 1);
        toy.position.lerp(mouth, w * w * (3 - 2 * w));
      }
    };
  }
  const drawActors = life.animals.map(bind);
  let pan = 0,
    tilt = 0,
    wide = false,
    pickStart = 0,
    dropStart = 0,
    last = "";
  function draw(dt: number, aspect: number) {
    life.step(dt);
    if (last !== life.stage) {
      if (life.stage === "pick") pickStart = life.elapsed;
      if (life.stage === "done") dropStart = life.elapsed;
      last = life.stage;
    }
    if (sails) sails.rotation.z = life.time * 0.41;
    toy.visible = mark.visible = life.running === "fetch";
    toy.position.copy(life.ball);
    toy.rotation.z = life.time * 6;
    drawActors.forEach((draw) => draw());
    mark.position.set(toy.position.x, 0.021, toy.position.z);
    const a = life.current;
    const span = models[life.selected].span * a.scale;
    const play = life.running === "fetch",
      ridden = place === "ranch";
    const reach = wide
      ? Math.max(17, 17 / aspect)
      : Math.max(1.45, 1.49 / aspect) *
        span *
        (play ? 1.22 : ridden ? 1.18 : 1);
    const target = new T.Vector3(
      wide ? 0 : a.x,
      wide ? 1 : ridden ? span * 0.38 : span * 0.23,
      wide ? 0 : a.z,
    );
    const pitch = (wide ? 0.52 : ridden ? 0.18 : 0.222) + tilt;
    camera.position
      .setFromSphericalCoords(
        reach,
        Math.PI / 2 - pitch,
        pan + (wide ? 0.08 : -0.13),
      )
      .add(target);
    camera.aspect = aspect;
    camera.fov = aspect < 1 ? 57 : 44;
    camera.updateProjectionMatrix();
    camera.lookAt(target);
  }
  return {
    life,
    draw,
    camera,
    scene,
    get wide() {
      return wide;
    },
    zoom(v: boolean) {
      wide = v;
      pan = tilt = 0;
    },
    turn(dx: number, dy: number) {
      pan = clamp(pan - dx, -0.9, 0.9);
      tilt = clamp(tilt + dy, -0.116, 0.57);
    },
  };
}
