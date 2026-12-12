// Run the actual patrol without creating a renderer or advancing wall time.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const { runInNewContext } = require('node:vm');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function sstepGL(a, b, v) {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
const {clownPatrol} = runInNewContext(
  readFileSync(join(__dirname, '../src/reef.js'), 'utf8') + '\n;({clownPatrol})',
  {clamp, sstepGL}
);
let pos, rot, beat;
const root = {
  position:{set(...xyz){pos=xyz}},
  rotation:{set(...angles){rot=angles}}
};
const swim = clownPatrol(root, {value:{set(...state){beat=state}}});
const camera = {x:12, y:-2.6, z:-62};
let speed=0, turn=0, pitch=0, minTravel=Infinity;
const hz=60;
for(let i=0; i<=3600*hz; i++){
  const last=pos, angles=rot, pulse=beat;
  swim(i/hz,camera,0);
  if(!i)continue;
  const [x,y,z]=pos;
  const travel=Math.hypot(x-last[0],z-last[2])*hz;
  speed=Math.max(speed,Math.hypot(travel,(y-last[1])*hz));
  minTravel=Math.min(minTravel,travel);
  const yaw=rot[1]-angles[1];
  turn=Math.max(turn,Math.abs(Math.atan2(Math.sin(yaw),Math.cos(yaw)))*hz);
  pitch=Math.max(pitch,Math.abs(rot[2]));
  assert(beat[0]>pulse[0] && beat[3]>pulse[3] && beat[1]<.21);
  assert(Math.abs(x-12)<.071 && Math.abs(z+62.5)<.092 && y>-2.7 && y<-2.57);
}
console.log({speed,turn,pitch,minTravel});
assert(speed<.15 && minTravel>.002 && turn<2.7 && pitch<.65);
swim(0,camera,0);
const initial=[...pos,...rot,...beat];
for(let i=1;i<=60;i++)swim(i/hz,{x:12,y:-2.604,z:-62.5},0);
assert(pos[2]<-62.59 && beat[1]>.16);
swim(0,camera,0);
assert.deepEqual([...pos,...rot,...beat],initial);
swim(1,camera,12);
assert.equal(root.visible, false);
