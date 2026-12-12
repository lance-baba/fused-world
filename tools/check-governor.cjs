// Replay frame intervals through the shipped governor. No synthetic FPS
// results are reported by the scene or the 15-second measurement tool.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/../src/world.js','utf8');
const setup=source.slice(source.indexOf('  const options=new URLSearchParams(location.search);',source.indexOf('window.__fusedBoot')),source.indexOf('  let renderer;',source.indexOf('window.__fusedBoot')));
const gov=source.slice(source.indexOf('  const GOV = {'),source.indexOf('  const gl = renderer.getContext();'));
for(const compat of [false,true]){
  let shown=0,navigated=0,hide;
  const dialog={style:{},showModal(){shown++;this.open=true},close(){this.open=false}};
  const env={location:{search:compat?'?backend=webgl2':'',replace(){navigated++}},
    document:{getElementById:()=>dialog,addEventListener:(name,fn)=>hide=fn},
    URLSearchParams,window:{devicePixelRatio:2},renderer:{setSize(){},setPixelRatio(){}}};
  vm.runInNewContext(setup+gov,env);
  function replay(frames,fps){for(let i=0;i<frames;i++)env.govFeed(1/fps)}
  replay(300,60);
  replay(16*18,16);
  assert.equal(shown,0);
  env.document.hidden=true;hide();replay(400,16);
  env.document.hidden=false;hide();
  replay(16*7,16);assert.equal(shown,0);
  replay(16*2,16);
  assert.equal(shown,compat?0:1);
  if(!compat)dialog.onclick();
  replay(16*30,16);
  assert.equal(shown,compat?0:1);
  assert.equal(navigated,0);
}
console.log('OK: short dip, background reset, persistent low FPS, no automatic switch or repeated prompt');
