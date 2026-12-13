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
    if movie:
        # Use the regular doorway and order controls. Follow the baker
        # at the oven with a modest head turn, then look down at the tray.
        with tempfile.TemporaryDirectory() as tmp:
            for i in range(107):
                if i==6:tap('action')
                if i==38:
                    tap('action')
                    tap('reply')
                data=page.evaluate("""i=>{
                  if(i>=38){
                    const t=(i-38)/13;
                    const ease=x=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,x)));
                    wv.orbit(.39*(ease(t)-ease((t-2.58)/1.37)),.137+.14*ease(t-3.75));
                  }
                  wv.frame(1/13);
                  return wv.renderer.domElement.toDataURL();
                }""",i)
                Path(tmp,f'{i:03}.png').write_bytes(pixels(data))
                if i%13==0:print(i,page.evaluate('[wv.s.z,wv.world.inns[0].task]'),flush=True)
            assert page.evaluate('wv.world.inns[0].plate.visible') and not errors,errors
            tap('action')
            assert page.evaluate('wv.save.tastes===1')
            subprocess.run(['ffmpeg','-v','error','-y','-framerate','13','-i',str(Path(tmp,'%03d.png')),
                '-c:v','libx264','-crf','19','-profile:v','main','-pix_fmt','yuv420p','-movflags','+faststart',
                str(dest/f'trail-{tag}.mp4')],check=True)
    else:
        for j,(key,_,_,view) in enumerate(q['release']['views']):
            if j in (0,3):
                if j:
                    tap('chart')
                    tap('tea')
                tap('action')
                tick=0
            end=round(view[7]*90)
            assert end>=tick
            if tick==180:
                tap('action')
                tap('reply')
            data=page.evaluate("""([v,steps,index])=>{
              const [x,y,z,u,h,w,fov,time,dusk]=v;
              const {camera:c,traveller,wing,castHero,s,world,renderer,scene,uniforms}=wv;
              const a=world.inns[index];
              for(let i=0;i<steps;i+=6){
                const dt=Math.min(6,steps-i)/90;
                wv.advance(dt);a.update(s,s.time,dt);
              }
              uniforms.evening.value=dusk;world.sunlight(dusk);
              world.update(s.time,s,.017,1);traveller.pose(s,1);wing(s);castHero(s);
              traveller.mesh.visible=false;
              c.fov=fov;c.updateProjectionMatrix();
              c.position.set(a.x+x,a.H+y,a.z+z);c.lookAt(a.x+u,a.H+h,a.z+w);
              world.reflect(c,s.time,1);renderer.render(scene,c);
              return renderer.domElement.toDataURL();
            }""",[view,end-tick,int(j>=3)])
            tick=end
            assert not errors,errors
            subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','92',str(dest/f'{key}-{tag}.webp')],
                           input=pixels(data),check=True)
            print(key,flush=True)
    b.close()
    server.shutdown()
