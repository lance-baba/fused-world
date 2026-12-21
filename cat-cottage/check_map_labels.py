"""Regression for an in-bounds landmark hidden under Follow on the map."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
import shutil
root=Path(__file__).resolve().parents[1]/"docs/cat-cottage"
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-gpu-watchdog'])
    p=b.new_page(viewport={'width':960,'height':600},has_touch=True)
    p.set_default_timeout(180000)
    p.goto(f'http://127.0.0.1:{server.server_port}/?backend=webgl2&lang=en&village=1')
    p.locator('#pins button[style]').first.wait_for()
    for w,h in [(960,600),(393,852),(852,393)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))")
        p.screenshot(path=f'/tmp/map101-{w}.png')
        collisions=p.evaluate("""()=>{
          const labels=[...document.querySelectorAll('#pins button')]
          const controls=[...document.querySelectorAll('#orchard header > *,#districts button,.tools button')]
          const bad=[]
          for(const label of labels){
            const r=label.getBoundingClientRect()
            if(!r.width||r.left<0||r.right>innerWidth||r.bottom>innerHeight||r.top<0)bad.push(label.id)
            for(const el of [...labels,...controls]){
              const q=el.getBoundingClientRect()
              if(label!==el&&Math.min(r.right,q.right)>Math.max(r.left,q.left)&&Math.min(r.bottom,q.bottom)>Math.max(r.top,q.top))bad.push([label.id,el.id])
            }
          }
          return bad
        }""")
        print(w,h,collisions,flush=True)
        assert not collisions
    b.close()
