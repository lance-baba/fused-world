"""Exercise both languages, playback, preference persistence and navigation."""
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
        p=b.new_page(viewport={'width':w,'height':h},has_touch=True)
        p.set_default_timeout(200000)
        errors=[]
        p.on('pageerror',lambda e:(print(e,flush=True),errors.append(str(e))))
        p.on('console',lambda m:print(m.text[:200],flush=True) if m.type=='error' else None)
        url=f'http://127.0.0.1:{server.server_port}/?backend={backend}&v=1.0.1'
        def shot(name):
            print(backend,name,flush=True)
            p.screenshot(path='/tmp/lang101-'+backend+'-'+name+'.png')
        def tap(key):
            p.locator(f'button[data-do="{key}"]:visible').last.tap()
        def see(view):
            p.locator(f'body[data-view="{view}"][data-backend="{backend}"]').wait_for(state="attached")
        p.add_init_script("""
          window.buses=[]
          const connect=AudioNode.prototype.connect
          AudioNode.prototype.connect=function(node,...args){
            if(this instanceof GainNode && node===this.context.destination){
              const analyser=this.context.createAnalyser()
              connect.call(this,analyser)
              // Chrome can stop updating a silent bus after the last effect
              // finishes. Keep the input active and check the output too.
              // This test-only signal is 10x below the music detection floor.
              const probe=this.context.createConstantSource()
              probe.offset.value=.0001
              probe.connect(this)
              probe.start()
              window.buses.push({gain:this.gain,analyser})
            }
            return connect.call(this,node,...args)
          }
        """)
        def levels(music,fx):
            print(backend,"mix",music,fx,p.evaluate("""()=>[...buses.map(b=>b.gain.value),...Array.from(document.querySelectorAll('[role=switch]'),el=>el.getAttribute('aria-checked'))]"""),flush=True)
            p.wait_for_function("""expected=>buses.length===2&&buses.every((b,i)=>{
              if(Math.abs(b.gain.value-expected[i])>=.01)return false
              const samples=new Float32Array(b.analyser.fftSize)
              b.analyser.getFloatTimeDomainData(samples)
              return expected[i] ? samples.some(x=>Math.abs(x)>.00005) : samples.every(x=>Math.abs(x)<.00001)
            })""",arg=[music,fx])
            print(backend,"verified outputs",music,fx,flush=True)
        def inspect(name):
            issues=p.evaluate("""()=>[...document.querySelectorAll('button')].filter(b=>{
               const r=b.getBoundingClientRect()
               if(!r.width||b.closest('dialog')||b.id==='titleSettings')return false
               return r.left<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
                 /[一-鿿]/.test(b.innerText)
            }).map(b=>b.id+':'+b.innerText)""")
            print(backend,name,issues,flush=True)
            assert not issues,issues
            shot(name)
        p.goto(url)
        see('cover')
        assert p.locator('html').get_attribute('lang')=='zh-CN'
        assert p.evaluate("buses.length")==0
        tap('settings')
        tap('lang-en')
        assert p.locator('html').get_attribute('lang')=='en'
        assert 'Music' in p.locator('#panel').inner_text()
        levels(1,1)
        p.wait_for_function("""()=>{const a=buses[0].analyser,f=new Float32Array(a.fftSize);a.getFloatTimeDomainData(f);return f.some(x=>Math.abs(x)>.001)}""")
        shot('settings')
        tap('sound')
        levels(1,0)
        tap('music')
        levels(0,0)
        tap('sound')
        levels(0,1)
        tap('lang-zh')
        assert '背景音乐' in p.locator('#panel').inner_text()
        tap('lang-en')
        tap('close')
        inspect('cover')
        tap('petals')
        assert 'First bloom' in p.locator('#panel').inner_text()
        shot('book')
        tap('lounge')
        see('roam')
        p.locator('body[data-company="3"]').wait_for(state='attached')
        inspect('room')
        p.locator('#journal').tap()
        assert p.locator('.ticket').count()==12
        assert 'Chase butterflies' in p.locator('#panel').inner_text()
        shot('journal')
        tap('settings')
        levels(0,1)
        tap('close')
        p.locator('#village').tap()
        see('map')
        p.locator('#pins button[style]').first.wait_for()
        inspect('map')
        p.goto(url+'&roam=0')
        see('room')
        assert p.locator('html').get_attribute('lang')=='en'
        tap('settings')
        levels(0,1)
        tap('music')
        levels(1,1)
        tap('close')
        inspect('cottage')
        p.goto(url+'&lang=zh')
        see('cover')
        assert p.locator('html').get_attribute('lang')=='zh-CN'
        p.goto(url+'&lang=en&bloom=1')
        see('bloom')
        p.wait_for_function("document.querySelector('#bloomHint').innerText.includes('gold')")
        inspect('play')
        assert not errors,errors
        print(backend,'OK',flush=True)
        p.close()
