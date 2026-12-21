"""Play the journal from a clean origin. Run after npm run build."""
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
        url=f'http://127.0.0.1:{server.server_port}/?backend={backend}&roam=1'
        def see(attr,val):
            p.locator(f'body[data-{attr}="{val}"]').wait_for(state='attached')
            print(backend,attr,val,flush=True)
        def shot(name):
            p.screenshot(path=f'/tmp/{backend}-journal-{name}.png')
        def tap(key):
            p.locator('#'+key).tap()
        def menu(key):
            p.locator(f'#panel [data-do="{key}"]').tap()
        def buttons():
            assert p.evaluate("""()=>[...document.querySelectorAll('#walk button,#orchard button')].every(b=>{
              const r=b.getBoundingClientRect()
              return !r.width||(r.left>=0&&r.right<=innerWidth+.1&&r.bottom<=innerHeight+.1)
            })""")
        if 'direct' in sys.argv:
            loaded=set()
            p.on('request',lambda r:loaded.add(r.url.rsplit('/',1)[1]))
            dog='animals-companions.glb'
            horse='horse.glb'
            p.goto(url+'&journal=1&solo=1')
            p.locator('.ticket').first.wait_for()
            assert p.locator('.ticket').count()==12
            assert {dog,horse,'persian-cat.glb','journey.mp4'}.isdisjoint(loaded)
            menu('stamp1')
            see('company',3)
            see('game','lick')
            see('stamps',1)
            assert {dog,horse,'journey.mp4'}.isdisjoint(loaded)
            for place,animal,pack in [('ranch','horse',horse),('dogs','border-collie',dog)]:
                loaded.clear()
                p.goto(url+'&village='+place)
                see('backend',backend)
                see('view',place)
                see('animal',animal)
                see('stamps',1)
                buttons()
                assert loaded.intersection({dog,horse,'journey.mp4'})=={pack}
            assert not errors,errors
            p.close()
            continue
        p.goto(url)
        see('backend',backend)
        see('company',3)
        shot('entry')
        buttons()
        tap('pack')
        p.locator('#friends [data-game="yarn"]').tap()
        see('game','yarn')
        shot('yarn')
        for sign in [-1,1,-1]:
            # The pair at the front of the quilt. A tap on the current
            # receiver is deliberately ignored.
            p.touchscreen.tap(w/2+sign*(.285*w if w<h else .305*h),h*.56)
            if p.locator('body').get_attribute("data-passes")!="0":break
        p.wait_for_function("Number(document.body.dataset.passes)>0")
        tap('pack')
        p.locator('#friends [data-game="apart"]').tap()
        see('game','free')
        if 'yarn' in sys.argv:
            assert not errors,errors
            p.close()
            continue
        tap('journal')
        assert p.locator('.ticket').count()==12
        shot('new')
        menu('close')
        tap('village')
        see('view','map')
        buttons()
        shot('map')
        tap('dogs')
        see('view','dogs')
        see('animal','border-collie')
        buttons()
        tap('relax')
        see('play','sit')
        for i,key in enumerate(['border-collie','shepherd-dog','dachshund']):
            if i:tap(key)
            see('animal',key)
            tap('excite')
            see('play','return')
            if i==0:shot('retrieve')
            see('play','done')
        tap('outsideShot')
        tap('panorama')
        shot('dogs')
        tap('toMap')
        tap('ranch')
        see('animal','horse')
        tap('excite')
        see('gait','canter')
        p.evaluate("async()=>{for(let k=0;k<5;k++)await new Promise(r=>requestAnimationFrame(r))}")
        shot('canter')
        tap('foal')
        see('animal','foal')
        tap('excite')
        see('gait','canter')
        p.evaluate("async()=>{for(let k=0;k<5;k++)await new Promise(r=>requestAnimationFrame(r))}")
        tap('relax')
        see('play','graze')
        see('gait','graze')
        p.evaluate('async()=>{for(let k=0;k<8;k++)await new Promise(r=>requestAnimationFrame(r))}')
        shot('picnic')
        tap('journeyBook')
        shot('part')
        assert p.locator('.leaf:nth-of-type(3) .inked,.leaf:nth-of-type(4) .inked').count()==6
        menu('cloth1')
        menu('close')
        tap('toMap')
        tap('meadow')
        see('view','yard')
        tap('bell')
        see('deer','alert')
        see('hare','alert')
        for key,attr,gaits in [('roe-fawn','deer',['walk','trot']),('brown-hare','hare',['run','bound'])]:
            tap(key)
            p.wait_for_function("([a,values])=>values.includes(document.body.dataset[a])",arg=[attr,gaits])
        tap('journeyBook')
        assert p.locator('.leaf:nth-of-type(2) .inked').count()==3
        menu('close')
        tap('home')
        for game in ('lick','nap','chase'):
            tap('pack')
            p.locator(f'#friends [data-game="{game}"]').tap()
            see('game',game)
            p.evaluate('async()=>{for(let k=0;k<5;k++)await new Promise(r=>requestAnimationFrame(r))}')
        see('stamps',12)
        tap('journal')
        shot('full')
        assert p.locator('.ticket img').count()==12
        with p.expect_download() as capture:menu('postcard')
        capture.value.save_as(f'/tmp/{backend}-journal-card.jpg')
        menu('lanterns')
        see('view','map')
        shot('lanterns')
        p.reload()
        see('company',3)
        see('stamps',12)
        tap('journal')
        assert p.locator('.ticket img').count()==12
        assert p.locator('[data-do="cloth1"]').get_attribute('aria-pressed')=='true'
        assert p.locator('[data-do="shots"]').text_content().endswith('1')
        assert p.locator('[data-do="lanterns"]').text_content()=='切回白天'
        menu('stamp6')
        menu('repeat6')
        see('animal','border-collie')
        assert not errors,errors
        p.close()
    b.close()
server.shutdown()
