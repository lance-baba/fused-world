"""Exercise CatOS in the production build."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import sys,shutil
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]/"docs/cat-cottage"
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-gpu-watchdog'])
    for backend,w,h in [('webgl2',960,600),('webgpu',393,852)]:
        if set(sys.argv)&{'webgl2','webgpu'} and backend not in sys.argv:continue
        p=b.new_page(viewport={'width':w,'height':h},has_touch=True,device_scale_factor=0.8)
        p.set_default_timeout(200000)
        errors=[]
        p.on('pageerror',lambda e:(print(e,flush=True),errors.append(str(e))))
        p.on('console',lambda m:print(m.text[:200],flush=True) if m.type=='error' else None)
        url=f'http://127.0.0.1:{server.server_port}/?backend={backend}&v=1.1.0'
        def shot(name):
            print(backend,name,flush=True)
            p.screenshot(path='/tmp/catos-'+backend+'-'+name+'.png')
        def tap(a):
            p.locator(f'[data-os="{a}"]:visible').tap()
        def done():
            p.locator('#catos[data-phase="done"] .oswin:visible').wait_for()
        def stored():
            return p.evaluate("""async()=>new Promise(resolve=>{
                const req=indexedDB.open('cat-cottage')
                req.onsuccess=()=>{
                    const value=req.result.transaction('home').objectStore('home').get('v1')
                    value.onsuccess=()=>resolve(value.result.quirks)
                }
            })""")
        if "layout" in sys.argv:
            p.goto(url+"&catos=1&lang=en")
            done()
            shot("desktop")
            with p.expect_download() as event:tap("card")
            event.value.save_as("/tmp/catos-layout-card.png")
            from PIL import Image
            card=Image.open("/tmp/catos-layout-card.png").convert("RGBA")
            assert card.size==(960,964) and card.getchannel("A").getextrema()==(255,255)
            tap("book")
            for w,h in [(960,600),(320,640),(393,852),(844,390),(1280,720)]:
                p.set_viewport_size(dict(width=w,height=h))
                assert p.locator(".osgrid button").evaluate_all("xs=>xs.length===80&&xs.every(x=>x.scrollHeight<=x.clientHeight+1&&x.scrollWidth<=x.clientWidth+1)")
                assert p.locator(".osgrid").bounding_box()['height']>75
                if w==960:shot("desktop-book")
            p.set_viewport_size(dict(width=960,height=600))
            tap("tab5")
            p.locator(".osgrid button").first.tap()
            p.locator('body[data-view=roam]').wait_for(state="attached")
            p.locator('#groom').tap()
            p.wait_for_function("""async()=>new Promise(resolve=>{
                const req=indexedDB.open('cat-cottage')
                req.onsuccess=()=>{
                    const value=req.result.transaction('home').objectStore('home').get('v1')
                    value.onsuccess=()=>resolve(!!(value.result.daydreams&2))
                }
            })""",polling=900)
            shot("dream")
            assert not errors
            p.close()
            continue
        p.goto(url)
        p.locator('[data-do=catos]').first.wait_for()
        shot("title")
        p.locator('[data-do=catos]').first.tap()
        p.locator(f'body[data-view="catos"][data-backend="{backend}"] .ostoys').wait_for()
        shot("intro")
        done()
        shot("award")
        assert stored()['30']['count']==1
        with p.expect_download() as event:tap("card")
        event.value.save_as(f"/tmp/card-{backend}.png")
        tap("speed")
        assert "½" in p.locator('[data-os="speed"]').inner_text()
        tap("speed")
        p.evaluate("""()=>{for(const i of [4,8])document.querySelector('[data-os=toy'+i+']').click()}""")
        done()
        assert len(stored())==2,stored()
        tap("book")
        tap("tab3")
        tap("try77")
        done()
        shot("trio")
        assert '77' in stored()
        p.goto(url+"&lang=en&catos=1")
        tap("book")
        assert p.locator(".osgrid .known").count()>=3
        assert not __import__('re').search('[一-鿿]',p.locator('#catos').inner_text())
        assert p.locator(".osgrid button").evaluate_all("xs=>xs.every(x=>x.scrollHeight<=x.clientHeight+1)")
        shot("book")
        tap("watch30")
        done()
        assert stored()['30']['count']==1
        shot("replay")
        tap("exit")
        p.locator('body[data-view=roam]').wait_for(state='attached')
        assert not errors,errors
        p.close()
