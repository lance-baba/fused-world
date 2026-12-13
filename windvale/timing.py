"""Deep profiling on Chromium with in-pass timestamps, never enabled in play."""
import hashlib, subprocess, os, json, statistics, tempfile, zipfile, sys
from pathlib import Path
from threading import Thread
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
here=Path(__file__).resolve().parent
root=here.parent/'docs/windvale'
q=json.loads((here/'quality.json').read_text())
flags=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
       '--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-gpu-watchdog']
probe="""()=>{
 const extra='chromium-experimental-timestamp-query-inside-passes';
 const request=GPUAdapter.prototype.requestDevice;
 GPUAdapter.prototype.requestDevice=function(desc={}){
   if(!this.features.has(extra))throw Error('Missing in-pass timestamps');
   return request.call(this,{...desc,requiredFeatures:['timestamp-query',extra]});
 };
 let active=false,names=[],set,resolve,read;
 const begin=GPUCommandEncoder.prototype.beginRenderPass;
 const start=GPUCommandEncoder.prototype.beginComputePass;
 const stamp=(pass,s)=>{pass.writeTimestamp(set,names.length);names.push(s)};
 GPUCommandEncoder.prototype.beginComputePass=function(desc){
   const p=start.call(this,desc);
   if(active){
     stamp(p,'start');
     const end=p.end.bind(p);
     p.end=()=>{stamp(p,'compute');end()};
   }
   return p;
 };
 GPUCommandEncoder.prototype.beginRenderPass=function(desc){
   const p=begin.call(this,desc);
   if(!active)return p;
   const bind=p.setPipeline.bind(p),end=p.end.bind(p);
   let last='start';
   p.setPipeline=pipeline=>{
     const label=pipeline.label;
     const group=label.startsWith('fw-')?window.materials[Number(label.slice(3))]:'resolve';
     if(group!==last){stamp(p,last);last=group}
     bind(pipeline);
   };
   p.end=()=>{stamp(p,last);end()};
   return p;
 };
 window.sampleGPU=async()=>{
   const d=wv.renderer.device;
   if(!set){
     set=d.createQuerySet({type:'timestamp',count:256});
     resolve=d.createBuffer({size:2048,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC});
     read=d.createBuffer({size:2048,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
   }
   names=[];active=true;wv.frame(1/30);active=false;
   const e=d.createCommandEncoder();
   e.resolveQuerySet(set,0,names.length,resolve,0);e.copyBufferToBuffer(resolve,0,read,0,names.length*8);
   d.queue.submit([e.finish()]);await read.mapAsync(GPUMapMode.READ);
   const a=new BigUint64Array(read.getMappedRange()),out={};
   for(let i=1;i<names.length;i++){
     const key=names[i];
     if(key!=='start')out[key]=(out[key]||0)+Number(a[i]-a[i-1])/1e6;
   }
   read.unmap();return out;
 };
}"""
with tempfile.TemporaryDirectory() as tmp, ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=tmp)) as server, sync_playwright() as p:
    Thread(target=server.serve_forever,daemon=True).start()
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    keys=subprocess.check_output(['node','-'],input=(here/'shaders.js').read_text()+"""
console.log(JSON.stringify(Object.keys(programs).filter(k=>!programs[k].glOnly)))""",text=True)
    record={'units':'ms','device':'Chromium '+b.version+' / SwiftShader','viewport':[393,852],
            'html':{},'runs':{},'sequence':'one warmup, five timed frames per site, dt=1/30'}
    versions=[v for v in sys.argv[1:] if v!='--record'] or [q['reference']['version'],q['version']]
    for ver in versions:
        name='windvale-'+ver
        with zipfile.ZipFile(root/(name+'.zip')) as z:Path(tmp,name+'.html').write_bytes(z.read(name+'.html'))
        record['html'][ver]=hashlib.sha256(Path(tmp,name+'.html').read_bytes()).hexdigest()
        sites=record['runs'][ver]={}
        page=b.new_page(viewport={'width':393,'height':852},has_touch=True)
        page.on('pageerror',lambda e:print(e,flush=True))
        page.add_init_script('window.materials='+keys+';('+probe+')()')
        page.goto(f'http://127.0.0.1:{server.server_port}/{name}.html?inspect')
        page.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
        assert not page.locator('#problem').text_content(),page.locator('#problem').text_content()
        route=[('hill','wv.frame(.04)'),('lake','wv.place({x:4,z:-25.6});wv.orbit(.2,.55);wv.frame(.04)'),('turn','wv.frame(.04)')]
        if tuple(map(int,ver.split('.')))>=(0,1,25):
            route.append(('dive','wv.jump();wv.advance(2.3);wv.orbit(.2,.16);wv.frame(.05)'))
        for site,setup in route:
            page.evaluate(setup)
            rows=[]
            for i in range(6):
                if site=='turn':page.evaluate('wv.orbit('+str(.2+.28*(i%2))+',.55)')
                data=page.evaluate('sampleGPU()')
                if i:rows.append(data)
            if site=='dive':
                expected={'window','motes','diver','benthos'}
                if tuple(map(int,ver.split('.')))>=(0,1,26):expected.add('shoal')
                assert all(set(r)==expected for r in rows),rows
            else:
                assert all('undefined' not in r and 'compute' in r and 'soil' in r for r in rows)
            if site=='turn':assert all('reflect' in r for r in rows)
            sites[site]=rows
            assert not page.locator('#problem').text_content()
            print(ver,site,{k:round(statistics.median(x.get(k,0) for x in rows),3) for k in sorted(set().union(*rows))},flush=True)
        page.close()
    b.close()
    if '--record' in sys.argv:
        assert versions==[q['reference']['version'],q['version']]
        (here/'passes.json').write_text(json.dumps(record,separators=(',',':'))+'\n')
