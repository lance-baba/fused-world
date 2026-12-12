"""Verify GitHub Pages assets. Pass --render for the local Chromium reference run."""
import argparse
import base64
import subprocess
import sys
from functools import partial
from html.parser import HTMLParser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / 'docs'
VIEWS = ('panorama', 'island', 'grass')


class Links(HTMLParser):
    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key not in ('href', 'src') or not value:
                continue
            url = urlsplit(value)
            if not url.scheme and url.path:
                assert not url.path.startswith('/'), value
                assert (DOCS / url.path).is_file(), value


def artifacts():
    subprocess.run([sys.executable, 'build.py', '--check'], cwd=ROOT, check=True)
    Links().feed((DOCS / 'index.html').read_text(encoding='utf-8'))
    for path in DOCS.glob('*.zip'):
        with ZipFile(path) as archive:
            assert archive.testzip() is None, path
    with ZipFile(DOCS / 'fused-world-v5.2.zip') as archive:
        for name, suffix in [('scene', ''), ('test', '-test')]:
            assert archive.read(f'fused-world-v5.2{suffix}.html') == (DOCS / f'{name}.html').read_bytes()
    for view in VIEWS:
        assert (DOCS / f'ref-{view}.png').read_bytes() == (DOCS / f'release-{view}.png').read_bytes()
    print('OK: downloads, relative paths and reference images')


def reference_run():
    from playwright.sync_api import sync_playwright
    handler = partial(SimpleHTTPRequestHandler, directory=str(DOCS))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        base = f'http://127.0.0.1:{server.server_port}/'
        chromium = Path('/usr/bin/chromium')
        browser = pw.chromium.launch(executable_path=str(chromium) if chromium.exists() else None,
                                     args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
        page = browser.new_page(viewport={'width': 402, 'height': 874}, device_scale_factor=1)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.set_default_timeout(150000)
        page.goto(base)
        for view in VIEWS:
            page.locator(f'[data-mode="{view}"]').click()
            page.wait_for_function("document.getElementById('count').textContent.includes('0 个像素不同')")
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.set_viewport_size({'width': 448, 'height': 280})
        page.add_init_script("""Object.defineProperty(window,'__fw',{configurable:true,set(v){
          Object.defineProperty(this,'__fw',{value:v,configurable:true}); v.pause();
        }});""")
        page.goto(base + 'test.html?life=0', wait_until='domcontentloaded')
        page.wait_for_function("window.__fusedReady || document.querySelector('#failmsg').textContent")
        assert page.evaluate('!!window.__fusedReady'), errors
        for view in VIEWS:
            data = page.evaluate("""name=>{
                __fw.setView(name); __fw.step();
                return __fw.renderer.domElement.toDataURL();
            }""", view)
            assert base64.b64decode(data.split(',')[1]) == (DOCS / f'ref-{view}.png').read_bytes(), view
        page.set_viewport_size({'width': 402, 'height': 874})
        page.wait_for_function("document.getElementById('gl').width===402")
        for view, weather in [('mill','clear'),('mill','rain'),('chapel','fog'),('pasture','cloud'),('gulls','clear')]:
            result = page.evaluate("""([view,weather])=>{
                document.querySelector('[data-view="'+view+'"]').click();
                document.querySelector('[data-weather="'+weather+'"]').click();
                __fw.step();
                const {triangles,calls}=__fw.renderer.info.render;
                return [FW.view,__fw.weather.name,triangles,calls];
            }""", [view,weather])
            print(result, flush=True)
            assert result[:2] == [view,weather] and result[2] > 0
        page.evaluate("document.getElementById('restoreV5').click()")
        assert page.evaluate("!__fw.life.enabled.value && __fw.weather.name==='clear' && FW.view==='panorama'")
        browser.close()
        server.shutdown()
        assert not errors, errors
        print('OK: classic renders, mobile layout, weather, wildlife and reset')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--render', action='store_true')
    args = parser.parse_args()
    artifacts()
    if args.render:
        reference_run()
