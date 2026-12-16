"""Contact, water level, snow, foliage and draw budgets."""
from reference import *
def test(gl):
    d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    errors=[]
    d.on('pageerror',lambda e:errors.append(str(e)))
    d.set_default_timeout(9000)
    js=d.evaluate
    d.goto(f'http://127.0.0.1:{server.server_port}/?inspect&snow=1'+('&backend=webgl2' if gl else ''))
    d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
    assert not errors and js('!!wv.renderer.isWebGPU')!=gl,(errors,d.locator('#problem').text_content()[:180])
    d.on('console',lambda m:errors.append(m.text[:240]) if m.type=='error' else None)
    saved=js('JSON.stringify(localStorage)')
    def tap(sel):d.locator(sel).first.tap()
    js('wv.place({x:0,z:50.4});wv.frame(.04)')
    assert js('!wv.world.traces.mesh?.visible')
    assert js('wv.renderer.info.render.calls')<=q['budget']['calls']
    assert js('wv.renderer.info.render.triangles')<=q['budget']['triangles']
    tap('#jump')
    assert js('wv.advance(.11);wv.s.air&&!wv.world.traces.marks.length')
    tap('#jump')
    assert js('wv.s.glide')
    tap('#bag')
    assert d.locator('#panel').is_visible()
    tap('#close')
    def snap(k,a=0,p=.68):
        data,state=js("""([a,p])=>{
          wv.steer(0);wv.orbit(a,p);wv.frame(.042);
          const e=wv.world.traces,r=wv.renderer.info.render,s=wv.s;
          return [wv.renderer.domElement.toDataURL(),[s.x,s.y,s.z,e.marks.length,e.sprays.length,e.leaves.length,e.near.length,e.mesh?.visible,r.calls,r.triangles]]
        }""",[a,p])
        print(k,state,errors,flush=True)
        im=Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB')
        assert not errors and min(ImageStat.Stat(im).stddev)>7,errors
        if not gl:im.save(root/'views'/('guild-'+k+'-'+q['version'].replace('.','')+'.webp'),quality=94)
        return state
    def walk(x,z,a,t):
        js("""([x,z,a,t])=>{
          wv.place({x,z:z-3.6});wv.orbit(a,.4);wv.frame(.05);
          wv.steer(0,1);wv.advance(t)
        }""",[x,z,a,t])
    walk(-17,-185,.45,1.57)
    snow=snap('soles',.45,.91)
    assert 4<=snow[3]<=16 and not snow[4] and snow[7]
    assert js("wv.world.traces.marks.every((m,i,a)=>!i||Math.abs(m.a-a[i-1].a)>.1)")
    assert js('''()=>{
      const e=wv.world.traces,s=wv.s;
      for(let i=0;i<24;i++)e.step(s,'grass',i,0);
      e.update(s,s.time);
      return e.marks.length===16&&e.mesh.geometry.drawRange.count<=3072;
    }''')
    js('wv.advance(10.4);wv.frame(.04)')
    assert js('!wv.world.traces.marks.length')
    walk(-15.9,-167,1.57,.24)
    brook=snap('ford',.85,.64)
    assert brook[4]>0 and not brook[3] and js("wv.world.traces.sprays[0].y>30")
    js("""()=>{
      let z=9;
      for(;z>-15&&wv.bed(4,z)>-.47;z-=.05){}
      wv.place({x:4,z:z-3.6});wv.orbit(1.57,.15);wv.frame(.04);wv.steer(0,1);wv.advance(.47)
    }""")
    lake=snap('shore',1.05,.41)
    assert js('wv.advance(1.1);wv.frame(.04);!wv.world.traces.sprays.length')
    walk(-16.7,-129.7,-1.57,0)
    assert lake[4]>0 and not lake[3] and not js("wv.world.traces.sprays.length")
    snap('sprig',-1.05,.22)
    walk(-16.7,-129.7,-1.57,.24)
    js('wv.frame(.04);wv.steer(0);wv.frame(.26)')
    drift=snap('drift',-.46,.22)
    assert 0<drift[5]<=28 and drift[7]
    assert js('wv.world.traces.mesh.geometry.drawRange.count<=3072')
    js('wv.advance(2);wv.frame(.04)')
    assert js('!wv.world.traces.leaves.length')
    assert js('wv.world.traces.near.every(b=>wv.s.time-b.hit>1.45)')
    walk(0,54,0,.22)
    tap('#run')
    assert js('wv.s.tumble>0')
    js('wv.advance(.32)')
    snap('rush',.09,.56)
    assert js('wv.uniforms.pressureMap.value.image.data.some((v,i)=>i%4===2&&v>215)')
    assert js('JSON.stringify(localStorage)')==saved
    assert not errors,errors
    d.close()

with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:test(gl)
    browser.close()
