"""Contact, action timing, sightline foliage and both gate families."""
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
    def tap(sel):d.locator(sel).first.tap()
    def launch(title,entry):
        js("""([title,entry])=>{
          const el=id=>document.getElementById(id);
          if(!el('panel').hidden)el('close').click();
          el('bag').click();el('folio').children[1].click();
          [...el('entries').querySelectorAll('.tile')].find(b=>b.textContent.includes(title)).click();
          [...el('entries').querySelectorAll('button')].find(b=>b.textContent.includes(entry)).click();
        }""",[title,entry])
    def shot(k,a=None,p=.08,dt=.05):
        uri,stats=js("""([a,p,t])=>{
          if(a!==null)wv.orbit(a,p);
          wv.frame(t);
          const r=wv.renderer.info.render,s=wv.s;
          return [wv.renderer.domElement.toDataURL(),[s.x,s.y,s.z,s.air,s.climb,r.calls,r.triangles]]
        }""",[a,p,dt])
        im=Image.open(io.BytesIO(base64.b64decode(uri.split(',')[1]))).convert('RGB')
        print('GL',gl,k,stats,errors,flush=True)
        assert not errors and min(ImageStat.Stat(im).stddev)>7
        if not gl:im.save(root/'views'/('guild-'+k+'-'+q['version'].replace('.','')+'.webp'),quality=94)
    shot('fir',.15,.08)
    assert js("""()=>{
      const m=wv.world.snow.group[2],p=m.geometry.attributes.paint;
      let count=0;
      for(let i=0;i<p.count;i++)if(p.getW(i)===2)count++;
      return count>10000&&m.material.fragmentShader.includes('#define CUT_CROWN');
    }""")
    assert d.locator('#jumpLabel').is_visible()
    tap('#jump');js('wv.advance(.225)')
    shot('leap',1.28,.01)
    assert js('wv.s.air&&wv.s.vy>0')
    js('wv.advance(.8)')
    assert js('wv.surface(-29,-165,0)>42')
    js("""()=>{
      wv.place({x:-15,z:-156.6});wv.orbit(-Math.PI/2,.16);wv.frame(.05);wv.steer(0,1);
      for(let i=0;i<150&&!(wv.s.climb&&wv.s.y>29);i++)wv.advance(.067);
    }""")
    assert js('wv.s.climb')
    js('wv.steer(0);wv.advance(.04)')
    assert js('wv.s.braced')
    tap('#jump')
    assert js('wv.advance(.09);wv.s.air&&wv.s.vy>4')
    js("""()=>{
      wv.place({x:-20,z:-170.6});wv.orbit(-Math.PI/2,.12);wv.frame(.04);wv.steer(0,1);
      for(let i=0;i<90;i++)wv.advance(.04)
    }""")
    shot('cliff',-.88,.19)
    assert js('wv.s.climb&&wv.s.y>38&&wv.traveller.mesh.visible')
    tap('#jump')
    assert js('wv.advance(.17);wv.s.air&&wv.s.vy>3')
    assert js('wv.advance(1.35);wv.s.y>43')
    js('wv.steer(0);wv.place({x:0,z:50.4});wv.frame(.04);wv.steer(0,1);wv.advance(.95);wv.steer(0);wv.frame(.04)')
    assert js('wv.surface(-29,-165,0)<34&&!wv.world.snow.group.length')
    assert js('''()=>{
      const a=wv.world.snow;
      a.update({x:-16,z:-116},0);
      const ok=wv.surface(-29,-165,0)>42&&a.group.length===4;
      a.update(wv.s,0);
      return ok&&wv.surface(-29,-165,0)<34;
    }''')
    tap('#action:visible:has-text("红果"),#extra:visible:has-text("红果")')
    js('wv.advance(.23)')
    shot('pick',2,.19,.09)
    assert js('wv.purse.berry===2&&wv.s.pickUntil>wv.s.time')
    launch('湖畔垂钓','南岸芦湾')
    js('wv.frame(.06);wv.action();wv.advance(.64)')
    def grip():
        assert js("""()=>{
          const {s,traveller:h}=wv;
          return h.mesh.visible&&h.limbs.every(l=>s.gripPoint.clone().set(0,-.282,0)
            .applyMatrix4(l.elbow.matrixWorld).distanceTo(s.gripPoint.clone()
            .addScaledVector(s.reelPoint,l.side<0?1:0))<.038)
        }""")
    shot('cast',2.4,.26,.16)
    grip()
    assert js('wv.s.rodLift>.7')
    js('wv.action();wv.frame(.18)')
    assert js('wv.s.rodLift<.1&&wv.trip.phase===2')
    grip()
    js('for(let i=0;i<110&&wv.trip.phase===2;i++)wv.advance(.05);wv.action();wv.frame(.09)')
    assert js('wv.trip.phase===4&&wv.s.rodLift>.65')
    grip()
    js('wv.jump()')
    launch('追风者','晴岬顺风')
    shot('wind',-.079,.075)
    js('wv.place({x:0,z:50.4})')
    launch('沉没的文明','潜入')
    shot('tide',.18,.09)
    js('wv.frame(.09)')
    assert js('wv.trip.stage===0')
    assert not errors,errors
    d.close()

with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:test(gl)
    browser.close()
