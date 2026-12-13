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
    def walk(*path):
        page.keyboard.down('w')
        js("""path=>{
            const {s}=wv;
            for(const [x,z] of path){
              wv.orbit(Math.atan2(x-s.x,s.z-z),.1);
              wv.advance(Math.hypot(s.x-x,s.z-z)/4.55);
              if(Math.hypot(s.x-x,s.z-z)>.12)throw Error([s.x,s.z,x,z]);
            }
        }""",path)
        page.keyboard.up('w')
    if movie:
        with tempfile.TemporaryDirectory() as tmp:
            page.keyboard.down('w')
            for i in range(84):
                if i==30:tap('action')
                data=js("""()=>{
                  const {s,renderer}=wv;
                  const z=x=>{
                    const t=Math.min(1,Math.max(0,(x+106)/21));
                    return 39+10*t*t*(3-2*t)+1.31*Math.exp(-.075*(x+96)**2);
                  };
                  wv.orbit(Math.atan2(1.3,s.z-z(s.x+1.3)),.089);
                  wv.frame(1/15);
                  return renderer.domElement.toDataURL();
                }""")
                Path(tmp,f'{i:03}.png').write_bytes(pixels(data))
                if i%15==0:print(i,js('[wv.s.x,wv.s.z,wv.save.roots]'),flush=True)
            page.keyboard.up('w')
            assert js('wv.save.roots===1&&wv.s.x> -94') and not errors,errors
            subprocess.run(['ffmpeg','-v','error','-y','-framerate','15','-i',str(Path(tmp,'%03d.png')),
                '-c:v','libx264','-crf','20','-profile:v','main','-pix_fmt','yuv420p','-movflags','+faststart',
                str(dest/f'trail-{tag}.mp4')],check=True)
    else:
        for j,(key,_,_,view) in enumerate(q['release']['views']):
            if j==1:
                walk((-104,39))
                tap('action')
            if j==2:walk((-100,41))
            if j==3:walk((-98.4,40.18),(-96.75,39.45))
            if j==4:
                walk((-98.4,40.18),(-100,41),(-96,45.3),(-91,47.4),(-87,49))
                tap('action')
                js('wv.advance(2);wv.frame(.016)')
                walk((-91,47.4),(-96,45.3),(-100,41),(-98.4,40.18),(-96.75,39.45),(-96.75,36.76))
                tap('action')
            if j==5:
                tap('chart')
                if not js('document.getElementById("deep").open'):tap('rootsTitle')
                tap('east')
            data=js("""v=>{
              const [x,y,z,u,h,w,fov,time,dusk]=v;
              const {camera:c,traveller,wing,castHero,s,world,renderer,scene,uniforms}=wv;
              wv.advance(time);
              uniforms.evening.value=dusk;world.sunlight(dusk);
              world.update(s.time,s,.001,1);traveller.pose(s,1);wing(s);castHero(s);
              traveller.mesh.visible=false;
              c.fov=fov;c.updateProjectionMatrix();
              c.position.set(x,y,z);c.lookAt(u,h,w);
              world.reflect(c,s.time,1);renderer.render(scene,c);
              return renderer.domElement.toDataURL();
            }""",view)
            print(key,js('[wv.save.roots,wv.s.x,wv.s.z,wv.renderer.info.render]'),flush=True)
            assert not errors,errors
            subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','92',str(dest/f'{key}-{tag}.webp')],
                           input=pixels(data),check=True)
        assert js('wv.save.roots===7')
    b.close()
    server.shutdown()
