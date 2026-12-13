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
        # Walk the sequence with normal input. No edits to the quest or player.
        with tempfile.TemporaryDirectory() as tmp:
            keys={11:'w',22:'d',30:'',37:'a',53:'',60:'d',68:'',80:'w',90:''}
            down=''
            for i in range(117):
                if i in keys:
                    if down:page.keyboard.up(down)
                    down=keys[i]
                    if down:page.keyboard.down(down)
                if i in (6,32,55,70,97):tap('action')
                data=js("""i=>{
                  const f=.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,(i-90)/13)));
                  wv.orbit(.32*f,.185+.095*f);
                  wv.frame(1/12);
                  return wv.renderer.domElement.toDataURL();
                }""",i)
                Path(tmp,f'{i:03}.png').write_bytes(pixels(data))
                if i%12==0:print(i,js('[wv.s.x,wv.s.z,wv.save.seek]'),flush=True)
            assert js('wv.save.seek[0]===5') and not errors,errors
            subprocess.run(['ffmpeg','-v','error','-y','-framerate','12','-i',str(Path(tmp,'%03d.png')),
                '-c:v','libx264','-crf','19','-profile:v','main','-pix_fmt','yuv420p','-movflags','+faststart',
                str(dest/f'trail-{tag}.mp4')],check=True)
    else:
        def visit(i):
            tap('chart')
            if not js('document.getElementById("journal").open'):tap('book')
            tap('seek'+str(i))
        def walk(u,w):
            d=js("""([i,u,w])=>{
              const a=wv.world.hunts[i],x=a.x+u-wv.s.x,z=wv.s.z-a.z-w;
              wv.orbit(Math.atan2(x,z),.21);return Math.hypot(x,z);
            }""",[site,u,w])
            page.keyboard.down('w')
            js('d=>wv.advance(d/4.55)',d)
            page.keyboard.up('w')
        for j,(key,_,_,view) in enumerate(q['release']['views']):
            site=[0,0,1,2,0,0][j]
            if j in (2,3,4):
                visit(site)
                tap('action')
            if j==3:
                walk(0,2.57)
                tap('action')
            if j==4:
                for x in (3,-3,0):
                    walk(x,1.3)
                    tap('action')
                js("wv.advance(.5)")
                walk(0,-2.24)
                tap('action')
            if j==5:
                assert js('wv.save.stars')
                tap('chart')
                tap('home')
                js('t=>{wv.jump();wv.advance(.24);wv.jump();wv.advance(t-.24)}',view[7])
            data=js("""([v,index,flight])=>{
              const [x,y,z,u,h,w,fov,time,dusk]=v;
              const {camera:c,traveller,wing,castHero,s,world,renderer,scene,uniforms}=wv;
              if(!flight)wv.advance(time);
              const a=flight?s:world.hunts[index],H=flight?s.y:wv.bed(a.x,a.z);
              uniforms.evening.value=dusk;world.sunlight(dusk);
              world.update(s.time,s,.017,1);traveller.pose(s,1);wing(s);castHero(s);
              traveller.mesh.visible=flight;
              c.fov=fov;c.updateProjectionMatrix();
              c.position.set(a.x+x,H+y,a.z+z);c.lookAt(a.x+u,H+h,a.z+w);
              world.reflect(c,s.time,1);renderer.render(scene,c);
              return renderer.domElement.toDataURL();
            }""",[view,site,j==5])
            assert not errors,errors
            subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','92',str(dest/f'{key}-{tag}.webp')],
                           input=pixels(data),check=True)
            print(key,flush=True)
            if j==2:
                for u,w in ((-2.79,1.48),(2.68,-.14),(.15,-2.85),(-2.88,-3.43)):walk(u,w)
                tap('action')
            if j==3:
                js('wv.advance(7.4-wv.s.time%7.4)')
                tap('action')
                walk(-3.2,1.8)
                walk(-2.64,-2.24)
                tap('action')
    b.close()
    server.shutdown()
