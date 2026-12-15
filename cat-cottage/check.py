"""Local visual and interaction smoke tests. Run after npm run build."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import sys, shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]/"docs/cat-cottage"
assert (root/'index.html').exists(), "missing game"
server = ThreadingHTTPServer(('127.0.0.1',0), partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-gpu-watchdog'])
    for backend,w,h in [('webgl2',960,600), ('webgpu',393,852)]:
        p=b.new_page(viewport={'width':w,'height':h},has_touch=True)
        errors=[]
        p.on('pageerror',lambda e: (print(e,flush=True),errors.append(str(e))))
        p.on('console',lambda m:print(m.text[:400],flush=True) )
        p.goto(f'http://127.0.0.1:{server.server_port}/?backend={backend}')
        p.wait_for_selector('[data-backend="'+backend+'"]',state="attached",timeout=60000)
        def capture(name):
            p.screenshot(timeout=60000,path=f'/tmp/{backend}-{name}.png')
        capture('home')
        print(p.locator('body').get_attribute('data-stats'),flush=True)
        if 'shots' not in sys.argv:
            p.set_default_timeout(45000)
            def tap(name):
                p.get_by_role('button',name=name,exact=True).first.tap(timeout=20000)
            def idle():
                p.wait_for_selector('[data-playing="no"]',state="attached",timeout=30000)
            tap('陪玩')
            tap('高抛羽毛')
            idle()
            tap('猫册')
            tap('刚才要干嘛')
            assert '先洗个脸' in p.locator('body').inner_text()
            capture('book')
            assert p.locator('h2 button').bounding_box()['width'] <= 46
            p.reload()
            p.wait_for_selector('[data-backend="'+backend+'"]',state="attached",timeout=60000)
            assert '1 / 12' in p.locator('body').inner_text()
            tap('拍照')
            tap('按下快门')
            p.wait_for_selector('#panel img')
            assert p.locator('#panel img').evaluate('im=>im.naturalWidth>100')
            tap('关闭')
            if backend=='webgpu':
                tap('猫咪伙伴')
                p.locator('[data-do=choose1]').tap()
                idle()
                tap('布置')
                tap('双坐垫')
                idle()
                tap('猫册')
                tap('再给你一次')
                capture('pair')
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert not errors, errors
        p.close()
    b.close()
