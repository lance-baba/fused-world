"""Play through a first keepsake on both render paths from a fresh save."""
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
        url=f'http://127.0.0.1:{server.server_port}/?backend={backend}&v=1.0.1'
        english='en' in sys.argv
        if english:url+='&lang=en'
        def shot(name):
            print(backend,name,flush=True)
            p.screenshot(path='/tmp/one-'+backend+'-'+name+'.png')
        def tap(key):
            p.locator(f'button[data-do="{key}"]:visible').last.tap()
        def see(view):
            p.locator(f'body[data-view="{view}"][data-backend="{backend}"]').wait_for(state="attached")
        p.goto(url)
        see("cover")
        p.wait_for_timeout(2500)
        shot("cover")
        tap("bloom0")
        see("bloom")
        for i in range(3):
            p.locator(f'body[data-progress="{i}"] #bloomTarget:enabled').wait_for()
            print(backend,"tap",i,flush=True)
            if i==0:shot("play")
            if i==1:p.keyboard.press("Space")
            else:
                q=p.locator("#bloomTarget").bounding_box()
                p.touchscreen.tap(q["x"]+q["width"]/2,q["y"]+q["height"]/2)
        see("souvenir")
        shot("win")
        tap('petals')
        shot('book')
        assert p.locator('.keepsakes img').count()==1
        tap("kit0")
        assert p.locator('.firstphoto').evaluate("im=>im.naturalWidth>50")
        tap("petals")
        tap("leaf2")
        see('roam')
        p.locator('#capture').tap()
        p.wait_for_function("label=>document.querySelector('#guide').textContent.includes(label)",arg='Saved to album' if english else '已收进')
        p.reload()
        see('cover')
        tap('petals')
        assert p.locator('.keepsakes img').count()==1
        assert p.locator('.leaf.got').count()==2
        tap('kit1')
        tap('invite1')
        see('bloom')
        assert p.locator('body').get_attribute('data-breed')=='kitten'
        tap('titlepage')
        tap('lounge')
        see('roam')
        p.locator('#journal').tap()
        tap('petals')
        tap('leaf3')
        see('street')
        # The ending is also reachable from a migrated completed save.
        # Use the real captured JPEG for all five slots in this fixture.
        p.goto(url.split('?')[0]+'masks.webp')
        p.evaluate("""()=>new Promise((ok,fail)=>{
          const req=indexedDB.open('cat-cottage',1)
          req.onerror=fail
          req.onsuccess=()=>{
            const tx=req.result.transaction('home','readwrite'),home=tx.objectStore('home'),q=home.get('v1')
            tx.oncomplete=()=>ok(true)
            tx.onabort=fail
            q.onsuccess=()=>{
              const s=q.result
              s.bonds[0]=3;s.stamps=[1];s.bloom.petals=31;s.bloom.games=5
              for(let i=1;i<5;i++)s.bloom.photos[i]=s.bloom.photos[0]
              home.put(s,'v1')
            }
          }
        })""")
        p.goto(url+'&journal=1')
        tap('petals')
        assert p.locator('.leaf.got').count()==5
        tap('rain')
        tap('letter')
        with p.expect_download() as pending:
            p.locator('.photolink').tap()
        assert pending.value.path().stat().st_size>10000
        if english:
            assert pending.value.suggested_filename=="Apricot Bay·Five flower cards.jpg"
            pending.value.save_as('/tmp/letter-en-'+backend+'.jpg')
        tap('lounge')
        see('roam')
        assert not errors,errors
        print(backend,'OK',flush=True)
        p.close()
