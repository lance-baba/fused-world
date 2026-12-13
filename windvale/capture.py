"""Produce the fixed WebGPU views or the guided walk, without editing the game."""
import base64, json, os, subprocess, sys, tempfile
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

here=Path(__file__).resolve().parent
root=here.parent/'docs/windvale'
q=json.loads((here/'quality.json').read_text())
tag=q['version'].replace('.','')
dest=root/'views'
dest.mkdir(exist_ok=True)
movie='--movie' in sys.argv
flags=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
       '--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-gpu-watchdog']

def pixels(data):
    return base64.b64decode(data.split(',')[1])

with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server, sync_playwright() as p:
    Thread(target=server.serve_forever,daemon=True).start()
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    page=b.new_page(viewport={'width':640 if movie else 960,'height':400 if movie else 660},has_touch=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(f'http://127.0.0.1:{server.server_port}/?inspect&'+q['release']['entry'])
    page.wait_for_function('window.wv || document.querySelector("#problem").textContent',timeout=75000)
    assert not page.locator('#problem').text_content()
    assert page.evaluate('wv.renderer.isWebGPU')
    assert q['version'] in page.title()
    tap=lambda key:page.locator('#'+key).tap(timeout=5000)
    js=page.evaluate
    def meet(key):
        tap('chart')
        if not js('document.getElementById("lane").open'):tap('laneTitle')
        tap(key)
    if movie:
        with tempfile.TemporaryDirectory() as tmp:
            for i in range(78):
                if i==23:tap('action')
                data=js("""i=>{
                  const {world,s,camera:c,traveller,renderer,scene}=wv;
                  const f=world.fair,r=f.rabbit;
                  const ease=t=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,t)));
                  const pull=ease((i-22)/41),angle=-.59+.73*ease(i/66);
                  wv.frame(1/15);
                  const target=window.focusHare??=c.position.clone().set(r.x,r.y+.11,r.z);
                  target.lerp(c.position.clone().set(r.x,wv.bed(r.x,r.z)+.43,r.z),.24);
                  const {x,y:h,z}=target;
                  traveller.mesh.visible=false;
                  c.position.set(x+(1.9+pull)*Math.sin(angle),h+.41+.66*pull,z+(1.9+pull)*Math.cos(angle));
                  c.fov=39+6*pull;c.updateProjectionMatrix();c.lookAt(x,h,z);
                  renderer.render(scene,c);
                  return renderer.domElement.toDataURL();
                }""",i)
                Path(tmp,f'{i:03}.png').write_bytes(pixels(data))
                if i%15==0:print(i,js('[wv.world.fair.rabbit.x,wv.save.gifts]'),flush=True)
            assert js('wv.save.gifts===1&&!wv.world.fair.basket.visible') and not errors,errors
            subprocess.run(['ffmpeg','-v','error','-y','-framerate','15','-i',str(Path(tmp,'%03d.png')),
                '-c:v','libx264','-crf','20','-profile:v','main','-pix_fmt','yuv420p','-movflags','+faststart',
                str(dest/f'trail-{tag}.mp4')],check=True)
    else:
        for j,(key,_,_,view) in enumerate(q['release']['views']):
            if j==1:tap('action')
            if j==2:
                meet('dew')
                tap('action')
            if j==3:
                tap('action')
                tap('action')
            if j==4:
                tap('action')
                meet('fair')
            if j==5:
                tap('action')
                tap('reply')
            data=js("""([v,index])=>{
              const [x,y,z,u,h,w,fov,time,dusk]=v;
              const {camera:c,traveller,wing,castHero,s,world,renderer,scene,uniforms}=wv;
              const f=world.fair;
              for(let n=0;n<Math.round(time*30);n++){
                wv.advance(1/30);world.climate.update(1/30,1);
                f.update(s,s.time,1/30);
              }
              uniforms.evening.value=dusk;world.sunlight(dusk);
              world.update(s.time,s,.001,1);traveller.pose(s,1);wing(s);castHero(s);
              traveller.mesh.visible=false;
              const a=[{x:-41,z:29},f.rabbit,{x:-35,z:34},f.moth,f.trader,{x:-34,z:29}][index];
              const H=index===3?a.y:wv.bed(a.x,a.z);
              c.fov=fov;c.updateProjectionMatrix();
              c.position.set(a.x+x,H+y,a.z+z);c.lookAt(a.x+u,H+h,a.z+w);
              world.reflect(c,s.time,1);renderer.render(scene,c);
              wv.advance(0);
              return renderer.domElement.toDataURL();
            }""",[view,j])
            print(key,js('[wv.save.gifts,document.querySelector("#action").textContent,wv.world.fair.open]'),flush=True)
            assert not errors,errors
            subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','92',str(dest/f'{key}-{tag}.webp')],
                           input=pixels(data),check=True)
        assert js('wv.save.gifts===15')
    b.close()
    server.shutdown()
