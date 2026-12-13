"""Compare real published builds, no frame caps or adaptive scaling.
Run on an otherwise idle host. SwiftShader timing is not device FPS.
"""
import hashlib, json, os, statistics, sys, tempfile, zipfile
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

here=Path(__file__).resolve().parent
root=here.parent/'docs/windvale'
q=json.loads((here/'quality.json').read_text())
versions=[q['reference']['version'],q['version']]
flags=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
       '--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-gpu-watchdog']

# Count the bytes passed to GPUQueue.writeBuffer, not resident memory or
# texture transfers. Include offscreen draws when counting submitted work.
probe="""()=>{
  let bytes=0,tris=0;
  const wrap=(o,k,f)=>{const call=o[k];o[k]=function(...a){f(...a);return call.apply(this,a)}};
  wrap(GPUQueue.prototype,'writeBuffer',(b,i,a,off=0,size)=>{
    bytes+=(size??(a.length??a.byteLength)-off)*(a.BYTES_PER_ELEMENT||1);
  });
  window.directGrass=0;
  for(const key of ['draw','drawIndexed'])
    wrap(GPURenderPassEncoder.prototype,key,(n,m=1)=>{if(n===15&&m>1)window.directGrass=m;tris+=n*m/3});
  window.readWork=()=>{const result=[bytes,tris];bytes=tris=0;return result};
}"""
measure="""async()=>{
  const {renderer:r}=wv,queue=r.device.queue;
  await queue.onSubmittedWorkDone();
  const ms=performance.now(),init=readWork(),{calls}=r.info.render;
  // Sample the indirect count only after timestamps, never inside frame().
  const count=async()=>r.grassCount?await r.grassCount():0;
  const grass=await count(),triangles=r.info.render.triangles+5*grass;
  init[1]+=5*grass;
  const firstGrass=r.grassCount?grass:window.directGrass;
  const samples=[];
  for(let i=0;i<14;i++){
    if(i>=8)wv.orbit(.04*(i-7),.091);
    const t=performance.now();
    wv.frame(1/60);
    const submit=performance.now()-t;
    await queue.onSubmittedWorkDone();
    const frame=[performance.now()-t,submit,...readWork()];
    frame[3]+=5*await count();
    samples.push(frame);
  }
  return {ms,init,calls,triangles,grass:firstGrass,samples,width:r.domElement.width,height:r.domElement.height};
}"""

with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p, ThreadingHTTPServer(
    ('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=tmp)) as server:
    Thread(target=server.serve_forever,daemon=True).start()
    modes=versions+['taa']
    runs={v:[] for v in modes}
    order=[modes[i:]+modes[:i] for i in range(3)]
    for version in versions:
        name='windvale-'+version
        with zipfile.ZipFile(root/(name+'.zip')) as z:
            Path(tmp,version+'.html').write_bytes(z.read(name+'.html'))
    for cycle in order:
        for mode in cycle:
            version=versions[1] if mode=='taa' else mode
            b=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
            page=b.new_page(viewport={'width':393,'height':852},device_scale_factor=1,has_touch=True)
            page.add_init_script('('+probe+')()')
            page.goto(f'http://127.0.0.1:{server.server_port}/{version}.html?inspect'+('&taa=1' if mode=='taa' else ''))
            page.wait_for_function('window.wv || document.querySelector("#problem").textContent',timeout=90000)
            assert not page.locator('#problem').text_content()
            data=page.evaluate(measure)
            assert (data['width'],data['height'])==(393,852)
            assert not page.locator("#problem").text_content()
            assert bool(page.evaluate('wv.renderer.info.render.history'))==(mode=='taa')
            print(mode,b.version,json.dumps(data),flush=True)
            runs[mode].append(data)
            b.close()
    server.shutdown()
    for version,rows in runs.items():
        print(version,'navigation to first GPU completion (ms)',statistics.median(r['ms'] for r in rows))
        for label,start in [('stationary',2),('orbit',8)]:
            batch=[v for r in rows for v in r['samples'][start:start+6]]
            print(label,'total ms, submission ms, buffer bytes, triangles',
                  [round(statistics.median(a),2) for a in zip(*batch)])
    if '--record' in sys.argv:
        # Retain unsummarised per-frame evidence. Pin the HTML, not the
        # enclosing archive, so documentation can change independently.
        hashes={v:hashlib.sha256(Path(tmp,v+'.html').read_bytes()).hexdigest() for v in versions}
        record={'html':hashes,'chromium':b.version,'backend':'WebGPU / SwiftShader','dpr':1,
                'order':sum(order,[]),'taa':versions[1],
                'units':{'ms':'navigation through first GPU queue completion',
                         'init':['writeBuffer bytes','triangles including offscreen passes'],
                         'samples':['GPU queue completion ms','CPU submission ms','writeBuffer bytes','triangles including offscreen passes']},
                'sequence':['warmup x2','stationary x6','orbit x6'],'runs':runs}
        (here/'performance.json').write_text(json.dumps(record,separators=(',',':'))+'\n')
