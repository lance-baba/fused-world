import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Scene, Vector3 } from "three/webgpu";
import { animalLibrary } from "animajs";
import {
  Rover,
  stops,
  tableClearance,
  tableLegs,
  furniture,
} from "./src/roam.ts";
const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({
  width: 1,
  height: 1,
  close() {},
});
const { bindCompanion, breeds } = await import("./src/companions.ts");
for (const [index, [key]] of breeds.entries()) {
  const bytes = readFileSync("public/sculpts/" + key + ".glb");
  const { scenes } = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    "",
  );
  const model = animalLibrary(
    { scenes: [scenes[0]] },
    { scenes: [scenes[1]] },
  ).get(key);
  const rig = bindCompanion(new Scene(), index, model);
  for (const spot of ["sofa", "table", "tree"]) {
    const c = Object.assign(new Rover(0, () => 0), stops[spot][0]);
    c.visit(spot);
    const v = new Vector3();
    let top = 0,
      legs = 10,
      intrusion = 0,
      worst = "",
      floor = 0;
    for (let i = 0; i < 300; i++) {
      c.step(1 / 24);
      rig.pose(c);
      if (!c.spot) break;
      if (i % 5 !== 0 && c.mode !== "jump") continue;
      rig.root.traverseVisible((m) => {
        if (!m.isSkinnedMesh) return;
        for (let k = 0; k < m.geometry.attributes.position.count; k += 7) {
          m.getVertexPosition(k, v).applyMatrix4(m.matrix);
          if (
            spot === "table" &&
            Math.abs(v.z - furniture.table.z) < furniture.table.d / 2
          ) {
            top = Math.max(top, v.y);
            legs = Math.min(
              legs,
              Math.abs(furniture.table.x - tableLegs[0].x) -
                tableLegs[0].w / 2 -
                Math.abs(v.x - furniture.table.x),
            );
          }
          if (
            spot === "sofa" &&
            Math.abs(v.x - 3.5) < 6.5 &&
            v.z < -12.9 &&
            v.y < 2.55 &&
            v.y > 0.4
          ) {
            const d = Math.min(-12.9 - v.z, 2.55 - v.y);
            if (d > intrusion) {
              intrusion = d;
              worst = [
                i,
                c.mode,
                m.geometry.attributes.skinIndex.getX(k),
                c.air,
                v.x,
                v.y,
                v.z,
              ].join(",");
            }
          }
          if (spot === "tree")
            for (const { x, y, z } of stops.tree.slice(1)) {
              const d = Math.min(2.12 - Math.hypot(v.x - x, v.z - z), y - v.y);
              if (d > intrusion && v.y > y - 2) {
                intrusion = d;
                worst = [
                  i,
                  c.mode,
                  m.geometry.attributes.skinIndex.getX(k),
                  c.air,
                  v.x,
                  v.y,
                  v.z,
                ].join(",");
              }
            }
          floor = Math.min(floor, v.y);
        }
      });
    }
    console.log(
      key,
      spot,
      top.toFixed(3),
      legs.toFixed(3),
      floor.toFixed(3),
      intrusion.toFixed(3),
      worst,
    );
    assert.ok(intrusion < 0.04, key + " " + spot + " " + worst);
    assert.ok(floor > -0.04);
    if (spot === "table") {
      assert.ok(top > 0 && top < tableClearance);
      assert.ok(legs > 0.5);
    }
  }
}
