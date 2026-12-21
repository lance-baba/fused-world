"""Follow workers and walk through interiors from a clean origin. Run after npm run build."""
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
            p.screenshot(path='/tmp/daily-'+backend+'-'+name+'.png')
            print(backend,name,flush=True)
        def tap(key):
            p.locator(key).tap(timeout=150000)
        def see(key,text):
            p.wait_for_selector(f'body[data-{key}="{text}"]',state="attached",timeout=90000)
        def settle():
            p.evaluate('async()=>{for(let n=0;n<4;n++)await new Promise(r=>requestAnimationFrame(r))}')
        p.goto(url+'1')
        see('backend',backend)
        tap('#roster')
        shot('menu')
        tap('[data-do=track0]')
        see('tracking','0')
        p.wait_for_function("!document.querySelector('#lotInfo').textContent.includes('正在找')")
        settle()
        shot('work')
        for _ in range(5):
            if p.locator('body').get_attribute('data-cargo')=='yes':break
            tap('#nextStop')
            settle()
        see('cargo','yes')
        shot('mail')
        for _ in range(4):
            if p.locator('body').get_attribute('data-received').startswith('1'):break
            tap('#nextStop')
            settle()
        assert p.locator('body').get_attribute('data-received').startswith('1')
        shot('handed')
        tap('#enterDoor')
        see('inside','河畔花铺')
        settle()
        shot('inside')
        p.keyboard.down('w')
        settle()
        p.keyboard.up('w')
        tap('#gate')
        see('inside','')
        see('tracking','')
        tap('#roster')
        tap('[data-do=track2]')
        see('tracking','2')
        p.wait_for_function("!document.querySelector('#lotInfo').textContent.includes('正在找')")
        shot('flowers')
        tap('#gate')
        see('tracking','')
        tap('#returnMap')
        see('view','map')
        tap('#ward1')
        tap('#enterDoor')
        see('inside','山顶粮仓')
        shot('silo')
        p.keyboard.press("Escape")
        see('inside','')
        p.reload()
        see('view','map')
        p.wait_for_function("document.body.dataset.received?.startsWith('1')")
        tap('#roster')
        tap('[data-do=track0]')
        see('tracking','0')
        for _ in range(8):
            if p.locator('body').get_attribute('data-task')=='居家休息':break
            tap('#nextStop')
            settle()
        see('task','居家休息')
        tap('#enterDoor')
        see('inside','邮差的家')
        settle()
        shot('home')
        tap('#gate')
        see('inside','')
        assert not errors,errors
        p.close()
    b.close()
server.shutdown()
