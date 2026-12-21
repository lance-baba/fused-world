"""Meet residents, offer care and verify rare outings from a clean origin. Run after npm run build."""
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
    for backend,w,h in [('webgpu',393,852),('webgl2',960,600)]:
        if set(sys.argv)&{'webgl2','webgpu'} and backend not in sys.argv:continue
        p=b.new_page(viewport={'width':w,'height':h},has_touch=True)
        p.set_default_timeout(200000)
        errors=[]
        p.on('pageerror',lambda e:(print(e,flush=True),errors.append(str(e))))
        p.on('console',lambda m:print(m.text[:200],flush=True) if m.type=='error' else None)
        url=f'http://127.0.0.1:{server.server_port}/?backend={backend}&village='
        def shot(name):
            p.screenshot(path='/tmp/wild-'+backend+'-'+name+'.png')
            print(backend,name,flush=True)
        def tap(key):
            p.locator(key).tap(timeout=150000)
        def see(key,text):
            p.wait_for_selector(f'body[data-{key}="{text}"]',state="attached",timeout=90000)
        def settle():
            p.evaluate('async()=>{for(let n=0;n<4;n++)await new Promise(r=>requestAnimationFrame(r))}')
        if 'touch' in sys.argv:
            p.goto(url+'follow2')
            see('tracking','2')
            p.wait_for_function("!document.querySelector('#lotInfo').textContent.includes('正在找')")
            settle()
            p.touchscreen.tap(w//2,h//2)
            see('bond','1')
            see('care','pet')
            shot('touch')
            assert not errors,errors
            p.close()
            continue
        p.goto(url+'1')
        see('backend',backend)
        see('event','-1')
        tap('#roster')
        shot('menu')
        tap('[data-do=track2]')
        see('tracking','2')
        p.wait_for_function("!document.querySelector('#lotInfo').textContent.includes('正在找')")
        settle()
        shot('cat')
        tap('#nextStop')
        shot('choices')
        tap('[data-do=care-pet]')
        see('bond','1')
        see('care','pet')
        settle()
        shot('pet')
        tap('#roster')
        tap('[data-do=track4]')
        see('tracking','4')
        tap('#nextStop')
        tap('[data-do=care-feed]')
        see('care','feed')
        settle()
        shot('feed')
        tap('#gate')
        see('tracking','')
        tap('#returnMap')
        tap('#ward1')
        tap('#enterDoor')
        see('inside','山顶粮仓')
        tap('#gate')
        see('inside','')
        p.reload()
        see('view','map')
        tap('#roster')
        tap('[data-do=track2]')
        see('bond','1')
        tap('#roster')
        tap('[data-do=sunrise]')
        p.wait_for_function("Number(document.body.dataset.event)>=0")
        event=p.locator('body').get_attribute('data-event')
        tap('#roster')
        tap('[data-do=track'+event+']')
        see('tracking',event)
        print(backend,'outbound',event,p.locator('#roster').inner_text(),flush=True)
        try:
            see('cargo','yes')
        except Exception:
            print(p.locator('#roster').inner_text(),p.locator('#lotTitle').inner_text(),flush=True)
            raise
        shot('occasion')
        tap('#roster')
        tap('[data-do=sunrise]')
        see('event','-1')
        see('cargo','no')
        assert not errors,errors
        p.close()
    b.close()
server.shutdown()
