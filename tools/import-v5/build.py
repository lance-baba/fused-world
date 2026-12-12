"""python3 build.py 'v5.html' 'Bottle Sea.html' output.html [--embedded]"""
import base64, gzip, re, sys
from pathlib import Path
import assets, culling, terrain, village, static
folder=Path(__file__).resolve().parent
def load(name):
    return (folder/name).read_text('utf-8')
def sub(src,x,y):
    assert src.count(x)==1, x[:95]
    return src.replace(x,y)
def zip64(s):
    return base64.b64encode(gzip.compress(s.encode(),compresslevel=8,mtime=0)).decode()
def patch(v5,bs,full,extra):
    raw=re.search(r'const PAYLOAD_B64 = "([^"]+)"',v5)[1]
    parts=gzip.decompress(base64.b64decode(raw)).decode().split('/*@@PART@@*/')
    host=culling.patch(parts[4])
    if not full:
        host=terrain.patch(host,bs)
        host=sub(host,'  const island = buildBottleIsland(renderer,','  await restoreTerrain(stage);\n  const island = buildBottleIsland(renderer,')
    host=assets.pack(host)
    # Render the same shadow data, scissoring areas with no moving trees.
    host=sub(host,'  { // [GLUE G39]', '''  trees.casterMesh.userData.dynamicBounds=new Box3().setFromBufferAttribute(trees.casterMesh.geometry.attributes.position).expandByScalar(8);
  { // [GLUE G39]''')
    parts[2]=sub(parts[2],'  function bake() {\n    if (!shadowsActive)',load('shadow.js')+'\n  function bake() {\n    if (!shadowsActive)')
    parts[2]=sub(parts[2],'''      renderer.setRenderTarget(target);
      renderer.clear(true, true, false);
      renderer.render(depthScene, shadowCam);''','''      shadowRegion();
      renderer.setRenderTarget(target);
      renderer.clear(true, true, false);
      renderer.render(depthScene, shadowCam);''')
    host=load('visibility.js')+'\n'+host
    host=sub(host,'  const updateVegetationVisibility =', '  const filterSurfaces=makeSurfaceVisibility(ocean.mesh,oceanRing.mesh,foamLayer.mesh,coastPanel);\n  const updateVegetationVisibility =')
    host=sub(host,'    updateVegetationVisibility(camera);','    updateVegetationVisibility(camera);\n    filterSurfaces(camera);')
    host,parts[2]=static.optimize(host,parts[2],full)
    if extra:
        host,parts[2],v5=expand(host,parts[2],v5,bs)
    host=sub(host,'FW.stats.fps = frames / statTimer;', 'FW.stats.fps = GOV.fps || frames / statTimer;')
    host=host.replace('（本机软件渲染相对值）', ' · WebGL2').replace('`fps ${GOV.fps.', '`WebGL2 · fps ${GOV.fps.')
    v5=sub(v5,'<title>融合世界 — CX99 图形技术实验室</title>','<title>融合世界 v5.1 · SDF 海岛</title><link rel="icon" href="data:,">')
    v5=re.sub(r'  <img id="loadposter"[^>]+>', '',v5)
    v5=re.sub(r'上图为本演示的实测截图。若反复失败，[^<]+','请在支持 WebGL2 的浏览器中打开。',v5)
    v5=re.sub(r'本机软件渲染帧率不作结论；[^<]+', '融合世界运行于 WebGL2。Bottle Sea 为独立的原版 WebGPU 场景。',v5)
    v5=v5.replace('</style>','''  #panel {box-sizing:border-box;}
  @media(pointer:coarse){
    #panel button{min-height:36px;}
    #panel {width:min(300px, calc(100% - 20px));}
    #fpsbadge{font-size:10px;}
  }
</style>''')
    parts[4]=host
    payload=zip64('/*@@PART@@*/'.join(parts))
    v5=v5.replace(raw,payload)
    return v5

def expand(host,nso,v5,bs):
    v5=sub(v5,'  <h2>时间（',load('ui.html')+'  <h2>时间（')
    host=village.source(bs)+'\n'+load('expand.js')+'\n'+host
    host=sub(host,'const VIEWS = {','''const VIEWS = {
  port: {pos: [-63,8,-120],tgt:[-50,4,-163]},
  beacon: {pos: [-26,11,-97],tgt:[-4.5,10,-123]},
  west: {pos:[-278,17,-245],tgt:[-375,9,-318]},
  east: {pos:[752,17,-358],tgt:[875,6,-381]},
  far: {pos:[-179,24,-2013],tgt:[-118,6,-2129]},
  over: {pos:[-39,143,-180],tgt:[120,12,-525]},''')
    host=host.replace('2, 420);','2, state.extended ? 2550 : 420);')
    host=sub(host,'  function apply() {\n    const s = state.sph', '''  function apply() {
    if(state.extended){
      const half=175*Math.sqrt(50);
      state.target.x=clamp(state.target.x,-half,half);
      state.target.z=clamp(state.target.z,-half*2+185,185);
      state.target.y=clamp(state.target.y,0,160);
    }
    const s = state.sph''')
    host=sub(host,'      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);','''      if(state.extended){
        const k=state.sph.radius*.0008;
        state.target.x-=k*(dx*Math.cos(state.sph.theta)+dy*Math.sin(state.sph.theta));
        state.target.z+=k*(dx*Math.sin(state.sph.theta)-dy*Math.cos(state.sph.theta));
      }
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);''')
    host=sub(host,'      state.target.add(right).add(up);','''      if(state.extended){
        state.target.add(right);
        state.target.x-=dy*s*Math.sin(state.sph.theta);state.target.z-=dy*s*Math.cos(state.sph.theta)
      }else state.target.add(right).add(up);''')
    host=sub(host,'  window.__fw = { setTod,','''  const expansion=setupExpansion({scene,island,trees,rockShadow,syncShadowEnabled,orbit});
  window.__fw = { expansion,setTod,''')
    host=sub(host,'    island.update(camera, tNow);','    island.update(camera, tNow);\n    expansion.update(camera,tNow);')
    return host,nso,v5


def combo(v5,bs):
    # Independent page lifetimes. Load one renderer only and release all resources on a switch.
    bs=bs.replace('<body>', '''<body><button id="backToFW" onclick="location.hash='';location.reload()" style="position:fixed;top:max(12px,env(safe-area-inset-top));left:12px;z-index:2147483646;background:#05101db0;color:#fff;font:13px system-ui;border:1px solid #ffffff50;border-radius:8px;padding:10px 14px;pointer-events:auto">‹ 融合世界</button>''')
    bs=bs.replace('this browser has no WebGPU, so here is the recording. For the live version use a recent Chrome or Edge.', '此场景需 WebGPU。若浏览器不支持或初始化失败，请点左上角返回融合世界。')
    bs=bs.replace('media/bottle-sea-film.mp4','data:,')
    v5=v5.replace('<h2>在场模块（原版移植）</h2>','''<div class="row"><button id="bsSwitch" type="button" onclick="location.hash='bottle-sea';location.reload()" style="min-height:38px">Bottle Sea 原版 · WebGPU ↗</button></div><h2>在场模块（原版移植）</h2>''')
    # Prevent allocating both renderers. The original film and its controls are unchanged.
    v5=v5.replace('<script>\n\nconst PAYLOAD_B64', '''<script>
if(location.hash==='#bottle-sea'){
 const raw=fflate.gunzipSync(Uint8Array.from(atob("'''+zip64(bs)+'''"),c=>c.charCodeAt(0)));
 setTimeout(()=>{document.open();document.write(new TextDecoder().decode(raw));document.close();},0);
} else {
const PAYLOAD_B64''')
    assert 'document.open();' in v5
    v5=sub(v5,'})();\n\n</script>\n</body>', '})();\n}\n</script>\n</body>')
    # Move the original v5 fflate UMD ahead of the branch.
    script=next(l for l in v5.splitlines() if l.startswith('!function(f)'))
    return sub(v5.replace(script,'',1),"if(location.hash==='#bottle-sea'){",script+"\nif(location.hash==='#bottle-sea'){")

if __name__=='__main__':
    src,ref,out=map(Path,sys.argv[1:4])
    bs=ref.read_text()
    content=combo(patch(src.read_text(),bs,'--embedded' in sys.argv,'--base' not in sys.argv),bs)
    out.write_text(content,encoding='utf-8')
    print(out,len(content.encode()))
