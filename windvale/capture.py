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
    if movie:
        page.add_init_script("localStorage.setItem('windvale-0.1-bells',JSON.stringify({mask:0,echo:7}))")
    page.goto(f'http://127.0.0.1:{server.server_port}/?inspect&'+(q['release']['entry'] if movie else ''))
    page.wait_for_function('window.wv || document.querySelector("#problem").textContent',timeout=75000)
    assert not page.locator('#problem').text_content()
    assert page.evaluate('wv.renderer.isWebGPU')
    assert q['version'] in page.title()
    if movie:
        # The camera follows the game controller throughout the ascent.
        # The final approach and chime use the ordinary keyboard handlers.
        with tempfile.TemporaryDirectory() as tmp:
            for i in range(137):
                if i==19:page.locator('#jump').tap()
                if i==98:page.keyboard.down('w')
                if i==104:
                    page.keyboard.up('w')
                    page.locator('#action').tap(timeout=3000)
                data=page.evaluate("""i=>{
                  wv.frame(1/12);
                  return wv.renderer.domElement.toDataURL();
                }""",i)
                Path(tmp,f'{i:03}.png').write_bytes(pixels(data))
                if i%12==0:print(i,page.evaluate('[wv.s.x,wv.s.y,wv.s.z]'),flush=True)
            assert page.evaluate('wv.save.bloom') and not errors,errors
            subprocess.run(['ffmpeg','-v','error','-y','-framerate','16','-i',str(Path(tmp,'%03d.png')),
                '-c:v','libx264','-crf','19','-profile:v','main','-pix_fmt','yuv420p','-movflags','+faststart',
                str(dest/f'trail-{tag}.mp4')],check=True)
    else:
        page.evaluate('wv.save.echo=7;wv.frame(1.5)')
        for key,_,_,view in q['release']['views']:
            data=page.evaluate("""v=>{
              const [x,y,z,u,h,w,fov,time,dusk]=v;
              const {camera:c,traveller,wing,castHero,s,world,renderer,scene,uniforms}=wv;
              wv.place({x:-34,z:-79.6});Object.assign(s,{time,phase:0,glance:0,climb:false,running:false});
              uniforms.evening.value=dusk;world.sunlight(dusk);
              world.update(s.time,s,.017,1);traveller.pose(s,1);wing(s);castHero(s);
              traveller.mesh.visible=false;
              c.fov=fov;c.updateProjectionMatrix();
              c.position.set(x,y,z);c.lookAt(u,h,w);
              world.reflect(c,s.time,1);renderer.render(scene,c);
              return renderer.domElement.toDataURL();
            }""",view)
            assert not errors,errors
            subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','92',str(dest/f'{key}-{tag}.webp')],
                           input=pixels(data),check=True)
            print(key,flush=True)
    b.close()
    server.shutdown()
