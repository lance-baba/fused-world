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
    if movie:
        js("wv.renderer.fine=true")
        with tempfile.TemporaryDirectory() as tmp:
            page.keyboard.down('w')
            for i in range(60):
                if i==21:page.keyboard.up('w')
                data=js("""i=>{
                  const a=.53-.53*Math.cos(i*Math.PI/59);
                  wv.orbit(a,.091+.075*Math.sin(i*Math.PI/59));
                  wv.frame(1/15);
                  return wv.renderer.domElement.toDataURL();
                }""",i)
                Path(tmp,f'{i:03}.png').write_bytes(pixels(data))
                if i%15==0:print(i,js('wv.renderer.info.render'),flush=True)
            assert not errors,errors
            subprocess.run(['ffmpeg','-v','error','-y','-framerate','15','-i',str(Path(tmp,'%03d.png')),
                '-c:v','libx264','-crf','20','-profile:v','main','-pix_fmt','yuv420p','-movflags','+faststart',
                str(dest/f'trail-{tag}.mp4')],check=True)
    else:
        for j,(key,_,_,view) in enumerate(q['release']['views']):
            if j==3:js('wv.place({x:-24.3,z:12.05})')
            if j==4:
                tap('chart')
                if not js('document.getElementById("deep").open'):tap('rootsTitle')
                tap('west')
            if j==5:
                page.keyboard.down('w')
                js('wv.advance(9/4.55)')
                page.keyboard.up('w')
                tap('action')
            data=js("""v=>{
              const [x,y,z,u,h,w,fov,time,dusk]=v;
              const {camera:c,traveller,wing,castHero,s,world,renderer,scene,uniforms}=wv;
              wv.advance(time);
              uniforms.evening.value=dusk;world.sunlight(dusk);
              world.update(s.time,s,.001,1);traveller.pose(s,1);wing(s);castHero(s);
              traveller.mesh.visible=x===0;traveller.contact.visible=x===0;
              c.fov=fov;c.updateProjectionMatrix();
              c.position.set(x,y,z);c.lookAt(u,h,w);
              world.reflect(c,s.time,1);wv.draw();
              return renderer.domElement.toDataURL();
            }""",view)
            print(key,js('[wv.save.roots,wv.s.x,wv.s.z,wv.renderer.info.render]'),flush=True)
            assert not errors,errors
            subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','92',str(dest/f'{key}-{tag}.webp')],
                           input=pixels(data),check=True)
        assert js('wv.save.roots===1')
    b.close()
    server.shutdown()
