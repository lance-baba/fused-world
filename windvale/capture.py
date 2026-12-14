"""Produce the fixed WebGPU views or the matched WebGPU run, without editing the game."""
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
motion='--movement' in sys.argv
flags=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
       '--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-gpu-watchdog']

def pixels(data):
    return base64.b64decode(data.split(',')[1])

with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server, sync_playwright() as p:
    Thread(target=server.serve_forever,daemon=True).start()
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    width,height=(480,600) if motion else (640,400) if movie else (960,660)
    page=b.new_page(viewport={'width':width,'height':height},has_touch=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(f'http://127.0.0.1:{server.server_port}/?inspect&'+q['release']['entry'])
    page.wait_for_function('window.wv || document.querySelector("#problem").textContent',timeout=75000)
    assert not page.locator('#problem').text_content()
    assert page.evaluate('wv.renderer.isWebGPU')
    assert q['version'] in page.title()
    tap=lambda key:page.locator('#'+key).tap(timeout=90000)
    js=page.evaluate
    if motion:
        with tempfile.TemporaryDirectory() as tmp:
            press,release=page.keyboard.down,page.keyboard.up
            js("wv.place({x:2,z:49});wv.orbit(-.37,.26)")
            for i in range(105):
                if i==6:press('w')
                if i==13:press('Shift')
                if i==21:release('Shift');release('w')
                if i==33:
                    js("""()=>{
                      wv.place(wv.sites[0]);wv.advance(.02);
                      wv.action();wv.action();
                      if(!wv.s.air)throw Error('tower launch');
                      wv.advance(1.22);wv.jump();
                      if(!wv.s.glide)throw Error('wing');
                    }""")
                if i==44:press('Shift')
                if i==59:release('Shift')
                if i==69:press('a')
                if i==83:release('a');press('s')
                if i==97:release('s');js('wv.jump()')
                image=pixels(js("""()=>{
                  wv.frame(1/15);
                  return wv.renderer.domElement.toDataURL();
                }"""))
                Path(tmp,f'{i:03}.png').write_bytes(image)
                still={16:'walk',56:'dive',79:'bank'}.get(i)
                if still:
                    print(still,js('[wv.s.y,wv.s.gait,wv.s.glide,wv.s.dip,wv.s.roll]'),flush=True)
                    subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','94',
                                    str(dest/f'motion-{still}-{tag}.webp')],input=image,check=True)
            assert not errors,errors
            subprocess.run(['ffmpeg','-v','error','-y','-framerate','15','-i',str(Path(tmp,'%03d.png')),
                            '-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',
                            str(dest/f'movement-{tag}.mp4')],check=True)
    elif movie:
        with tempfile.TemporaryDirectory() as tmp:
            positions=[]
            for mode in ('Native','Temporal'):
                if mode=='Temporal':
                    page.goto(page.url+'&taa=1')
                    page.wait_for_function('window.wv',timeout=75000)
                    assert js('wv.renderer.isWebGPU&&wv.renderer.temporal')
                js("wv.renderer.resetHistory()")
                def start_chapter(index):
                    js('''index=>{
                      document.querySelector('#bag').click();
                      const list=()=>document.querySelectorAll('#entries .tile');
                      if(!list().length)document.querySelectorAll('#folio button')[1].click();
                      list()[index].click();
                      document.querySelector('#entries .on').click();
                      wv.renderer.resetHistory();
                    }''',index)
                start_chapter(0)
                for i in range(120):
                    if i==25:page.keyboard.down('Shift')
                    if i==32:page.keyboard.up('Shift')
                    if i==60:
                        start_chapter(9)
                        page.keyboard.down('w')
                    if i in (74,118):js("wv.action()")
                    if i==119:page.keyboard.up('w')
                    data,pos=js("""i=>{
                      if(i>=60)wv.orbit(0,.08-.08*Math.sin((i-60)*.05));
                      if(i<60&&wv.trip.result)throw Error('race interrupted');
                      if(i===119&&wv.trip.stage!==2)throw Error('missing seal');
                      wv.frame(1/15);
                      if(i>=60&&wv.camera.position.y>=0)throw Error('expected submerged lens');
                      return [wv.renderer.domElement.toDataURL(),
                        [wv.s.x,wv.s.y,wv.s.z,wv.s.phase,...(i>=60?wv.school.poses:[]),...wv.camera.matrixWorld.elements]];
                    }""",i)
                    if mode=='Native':positions.append(pos)
                    else:assert positions[i]==pos,(mode,i,'camera or swimmer drift')
                    Path(tmp,f'{mode}{i:03}.png').write_bytes(pixels(data))
                    if i%15==0:print(mode,i,pos[:3],flush=True)
                assert not errors and not page.locator('#problem').text_content(),errors
            moviefile=str(dest/f'trail-{tag}.mp4')
            stamp='drawtext=fontsize=22:fontcolor=white:box=1:boxcolor=0x0e262c@0.78:boxborderw=8:x=20:y=20:text='
            subprocess.run(['ffmpeg','-v','error','-y','-framerate','15','-i',str(Path(tmp,'Native%03d.png')),
                '-framerate','15','-i',str(Path(tmp,'Temporal%03d.png')),
                '-filter_complex',f'[0:v]{stamp}MSAA 4x[a];[1:v]{stamp}MSAA 4x + TAA[b];[a][b]vstack',
                '-c:v','libx264','-crf','18','-profile:v','main','-pix_fmt','yuv420p','-movflags','+faststart',
                moviefile],check=True)
            subprocess.run(['ffmpeg','-v','error','-y','-ss','1.4','-i',moviefile,'-frames:v','1',
                '-quality','92',str(dest/f'duet-{tag}.webp')],check=True)
    else:
        for j,(key,_,_,view) in enumerate(q['release']['views']):
            if key=='wake':
                js("wv.place({x:4,z:-25.6});wv.orbit(.2,.55);wv.frame(.04)")
                page.keyboard.down('w')
                js("for(let k=0;k<17;k++)wv.frame(1/15)")
                page.keyboard.up('w')
                assert js("wv.s.swimming&&!!wv.uniforms.waveMap.value")
            if key in ('lakebed','sunpath'):
                js('wv.place({x:4,z:-25.6});wv.orbit(.2,.24);wv.frame(.04);wv.jump()')
                page.keyboard.down('Shift')
                js('wv.advance('+('4.84' if key=='lakebed' else '3.7')+');wv.frame(.04)')
                page.keyboard.up('Shift')
                assert js('wv.s.diving&&wv.s.depth>9')
            if key=='grotto':
                js('wv.lakeTrip(true);wv.frame(.04)')
            subject={'silver':0,'trout':17,'perch':25}.get(key)
            if subject is not None:
                # Coordinates are relative to the current body centre in body lengths.
                x,y,z,size=js(f'Array.from(wv.school.poses.slice({16*subject},{16*subject+4}))')
                view=[c*size+[x,y,z][i%3] for i,c in enumerate(view[:6])]+view[6:]
            if j==4:
                tap('quest')
                page.locator('[data-show=placeView]').tap()
                if not js('document.getElementById("deep").open'):tap('rootsTitle')
                tap('west')
            if j==5:
                page.keyboard.down('w')
                js('wv.advance(9/4.55)')
                page.keyboard.up('w')
                tap('action')
            data=js("""([v,swim])=>{
              const [x,y,z,u,h,w,fov,time,dusk]=v;
              const {camera:c,traveller,wing,castHero,s,world,renderer,scene,uniforms}=wv;
              wv.advance(time);
              uniforms.evening.value=dusk;world.sunlight(dusk);
              world.update(s.time,s,.001,1);traveller.pose(s,1);wing(s);castHero(s);
              traveller.mesh.visible=x===0||swim;traveller.contact.visible=x===0;
              c.fov=fov;c.updateProjectionMatrix();
              c.position.set(x,y,z);c.lookAt(u,h,w);
              if(!s.depth)world.reflect(c,s.time,1);wv.draw();
              return renderer.domElement.toDataURL();
            }""",[view,key in ('wake','lakebed','sunpath')])
            print(key,js('[wv.save.roots,wv.s.x,wv.s.z,wv.renderer.info.render]'),flush=True)
            assert not errors,errors
            subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','92',str(dest/f'{key}-{tag}.webp')],
                           input=pixels(data),check=True)
        assert js('wv.save.roots===1')
    b.close()
    server.shutdown()
