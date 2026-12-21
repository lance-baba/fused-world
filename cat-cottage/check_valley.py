"""Play village jobs from a clean origin. Run after npm run build."""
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
        url=f'http://127.0.0.1:{server.server_port}/?backend={backend}&village=1'
        def shot(label):
            p.screenshot(path='/tmp/checked-'+backend+'-'+label+'.png')
            print(backend,label,flush=True)
        def tap(key):
            p.locator('#'+key).tap(timeout=30000)
        def do(action):
            p.locator('[data-do="'+action+'"]').last.tap(timeout=30000)
        def result():
            p.evaluate("async()=>{for(let k=0;k<4;k++)await new Promise(r=>requestAnimationFrame(r))}")
            shot('bouquet')
        if 'shop' in sys.argv:
            p.goto(url.replace('village=1','village=ward2'))
            p.wait_for_selector('body[data-ward="2"] #duty', timeout=90000)
            tap('duty')
            do('job20')
            do('close')
            result()
            assert not errors,errors
            p.close()
            continue
        p.goto(url)
        p.wait_for_selector('body[data-view="map"][data-backend="'+backend+'"] #pins button[style]',timeout=70000)
        shot('valley')
        for i,answer in enumerate([1,0,0,1]):
            tap('ward'+str(i))
            p.wait_for_selector('body[data-ward="'+str(i)+'"] #duty',timeout=45000)
            shot('ward'+str(i))
            tap('duty')
            do('job'+str(i)+str(1-answer))
            do('job'+str(i)+str(answer))
            assert str(i+1)+' / 4' in p.locator('#panel').inner_text()
            do('close')
            if i==2:result()
            tap('returnMap')
        p.reload()
        p.wait_for_function('document.querySelectorAll("#pins .served").length===4')
        tap('street')
        shot('fair')
        assert p.locator('#compass').bounding_box()['height']>=70
        before=p.locator('#heading').get_attribute('transform')
        p.keyboard.down('s')
        p.wait_for_function("x=>document.querySelector('#heading').getAttribute('transform')!==x",arg=before)
        p.keyboard.up('s')
        assert not errors,errors
        p.close()
    b.close()
server.shutdown()
