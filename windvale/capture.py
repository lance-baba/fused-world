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
    page.locator('#action').tap()
    if movie:
        # Use the in-game follow lens. Orbit out to see the weight
        # transfer, then settle behind the traveller at the bell.
        with tempfile.TemporaryDirectory() as tmp:
            for i in range(137):
                if i==124:page.locator('#action').tap(timeout=3000)
                data=page.evaluate("""i=>{
                  const sweep=Math.sin(Math.PI*Math.min(1,i/113));
                  wv.orbit(-1.12*sweep,.157+.088*sweep);
                  wv.frame(1/15);
                  return wv.renderer.domElement.toDataURL();
                }""",i)
                Path(tmp,f'{i:03}.png').write_bytes(pixels(data))
                if i%12==0:print(i,page.evaluate('[wv.s.x,wv.s.y,wv.s.z]'),flush=True)
            assert page.evaluate('wv.world.ridge.hit>0') and not errors,errors
            subprocess.run(['ffmpeg','-v','error','-y','-framerate','15','-i',str(Path(tmp,'%03d.png')),
                '-c:v','libx264','-crf','19','-profile:v','main','-pix_fmt','yuv420p','-movflags','+faststart',
                str(dest/f'trail-{tag}.mp4')],check=True)
    else:
        tick=0
        for key,_,_,view in q['release']['views']:
            end=round(view[7]*90)
            assert end>=tick
            data=page.evaluate("""([v,steps])=>{
              const [x,y,z,u,h,w,fov,time,dusk]=v;
              const {camera:c,traveller,wing,castHero,s,world,renderer,scene,uniforms}=wv;
              wv.advance(steps/90);
              if(dusk)wv.action();
              uniforms.evening.value=dusk;world.sunlight(dusk);
              world.update(s.time,s,.017,1);traveller.pose(s,1);wing(s);castHero(s);
              traveller.mesh.visible=true;
              c.fov=fov;c.updateProjectionMatrix();
              c.position.set(s.x+x,s.y+y,s.z+z);c.lookAt(s.x+u,s.y+h,s.z+w);
              world.reflect(c,s.time,1);renderer.render(scene,c);
              return renderer.domElement.toDataURL();
            }""",[view,end-tick])
            tick=end
            assert not errors,errors
            subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','92',str(dest/f'{key}-{tag}.webp')],
                           input=pixels(data),check=True)
            print(key,flush=True)
    b.close()
    server.shutdown()
