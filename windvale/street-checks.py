"""Village street, weather, shifts and errands on both renderers."""
from reference import *
def test(gl):
    d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    errors=[]
    d.on('pageerror',lambda e:errors.append(str(e)))
    d.set_default_timeout(9000)
    js=d.evaluate
    d.add_init_script("""localStorage.setItem('windvale-voyage',JSON.stringify({schema:1,coins:12,berry:1,trust1:2,islandSeed:414}))""")
    d.goto(f'http://127.0.0.1:{server.server_port}/?inspect'+('&backend=webgl2' if gl else ''))
    d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
    assert not errors and js('!!wv.renderer.isWebGPU')!=gl,(errors,d.locator('#problem').text_content()[:180])
    d.on('console',lambda m:errors.append(m.text[:240]) if m.type=='error' else None)
    assert js('wv.renderer.info.render.calls')<=q['budget']['calls']
    assert js('wv.renderer.info.render.triangles')+(0 if gl else 5*js('wv.renderer.grassCount()'))<=q['budget']['triangles']
    js("""()=>{
      const {s,world:w,purse:p}=wv;
      window.inn=w.inns[0];
      window.at=(x,z)=>{wv.place({x,z:z-3.6});wv.advance(.15);wv.frame(.04)};
      window.wait=n=>{
        for(let j=0;j<n;j++){
          wv.advance(.1);wv.journeyDraw(.1);
          const [a,b]=lane.kids;
          if(a.rig?.mesh.visible&&(!Number.isFinite(a.face+b.face+a.phase+b.phase)||Math.hypot(a.x-b.x,a.z-b.z)<.56))throw Error('invalid stride '+p.townTick)
        }
      };
      window.weather=id=>{document.getElementById(id).click();w.climate.update(6,1)};
      at(-20.2,16.32);
      window.lane=inn.street;
      wait(10)
    }""")
    def shot(key,x,y,z,u,v,w):
        data,stats=js("""([x,y,z,u,v,w])=>{
          wv.frame(.04);
          const c=wv.camera;
          c.position.set(x,y,z);c.lookAt(u,v,w);c.updateMatrixWorld();wv.draw();
          return [wv.renderer.domElement.toDataURL(),[lane.mode,lane.ready,lane.pass,wv.purse.townTick,lane.kids.map(a=>[a.x,a.y,a.z,a.face,a.carry]),wv.renderer.info.render.calls]]
        }""",[x,y,z,u,v,w])
        print(gl,key,stats,errors,flush=True)
        im=Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB')
        assert not errors and min(ImageStat.Stat(im).stddev)>6,errors
        if not gl:im.save(root/'views'/('guild-'+key+'-'+q['version'].replace('.','')+'.webp'),quality=94)
        return stats[0]
    assert shot('play',-24.35,3.39,16.42,-21.13,3.35,14.97)=='play'
    d.locator('#bag').tap()
    assert js("()=>{let n=lane.pass;wv.frame(.5);return lane.pass===n}")
    d.locator('#close').tap()
    assert js("lane.ball.visible&&lane.ball.position.y>4")
    js("wv.jump();wait(3)")
    assert js("lane.bounce>0")
    js("wait(124-wv.purse.townTick)")
    assert shot('visit',-20.95,3.77,16.84,-17.93,3.1,13.65)=='visit'
    assert js('lane.ready&&wv.locals[1].visit===1&&wv.locals[1].wave>0&&lane.kids[1].wave>0&&!lane.bun.visible')
    js("wait(45)")
    assert js('!wv.locals[1].visit&&lane.mode==="play"')
    js("wait(319-wv.purse.townTick)")
    assert shot('shop',-25.46,3.92,16.73,-24.26,3.32,13.96)=='shop'
    assert js("lane.ready&&wv.world.people[0].carry>.9")
    js("wait(60)")
    assert js("lane.bun.visible&&lane.bun.position.x> -23.7&&lane.kids[1].carry>.9")
    js("at(-12,20);wait(3)")
    x,y,z=js('[wv.locals[0].x,wv.locals[0].y,wv.locals[0].z]')
    shot('basket',x-3,y+1.7,z-1,x,y+1,z)
    assert js('wv.locals.every(a=>a.basket.visible)')
    js('wait(49)')
    y=js('wv.locals[0].y')
    shot('exchange',-15.2,y+1.77,18.9,-15.3,y+.86,22.7)
    assert js('wv.locals.some(a=>a.dish?.visible)')
    js('wait(32)')
    assert js('wv.locals[1].dish.visible&&wv.locals[0].pose.carry>0')
    js('wait(22)')
    y=js('wv.locals[0].y')
    shot('market',-15.2,y+2,18.4,-15.3,y+.84,22.7)
    assert js('wv.locals.every(a=>a.position===a.market&&!a.pose.carry)')
    js("weather('rain');wait(4)")
    assert js('wv.locals.every(a=>a.speed===2)')
    js("at(-20.2,16.32);wait(51)")
    assert shot('porch',-19.48,3.18,16.24,-17.86,3.03,12.92)=='rain'
    assert js("lane.ready&&lane.kids.every(a=>a.z<13&&a.rig.mesh.visible)")
    js("weather('clear');wait(62);document.getElementById('dusk').click();wv.uniforms.evening.value=1;wait(25)")
    assert shot('home',-19.43,3.47,16.78,-17.88,3.19,12.84)=='home'
    assert js('inn.family&&inn.doors[1].position.x-inn.x>inn.k')
    js("wait(40);wv.frame(.04)")
    assert js("lane.ready&&lane.kids.every(a=>a.z<12.2&&Math.abs(a.x-inn.x)>1)&&!inn.family&&inn.doors[1].position.x-inn.x<inn.k*.5")
    js("at(-2.13,27.5);wv.advance((2103-wv.purse.townTick)/10);wait(35)")
    assert js('wv.locals.some(a=>a.wave>.35)&&wv.locals.some(a=>a.ring>0)')
    base=js('wv.bed(-5.4,25.82)')
    shot('talk',-5.26,base+2.36,19.79,-5.45,base+1.23,25.31)
    assert js("wv.locals.every(a=>a.position===a.shelter)&&lane.kids.every(a=>!a.rig.mesh.visible&&!a.rig.contact.visible)")
    js('wait(96)')
    shot('meal',-5.36,base+1.86,30.12,-5.45,base+1.12,25.31)
    assert js('wv.locals.every(a=>a.dish.visible&&a.pose.carry&&a.position===a.shelter)')
    assert js("wv.purse.coins===12&&wv.purse.berry===1&&!wv.purse.tables&&!wv.purse.orders")
    js("""()=>{
      document.getElementById('dusk').click();
      wv.advance((2520-wv.purse.townTick)/10);
      const a=wv.locals[0];at(a.x,a.z+1.6)
    }""")
    d.locator('main button:visible',has_text='交谈 · 清梨').tap()
    assert '最饱满' in d.locator('#entries').inner_text()
    d.locator('#entries button',has_text='交给清梨').tap()
    assert js('!wv.purse.berry&&wv.purse.errand1===1')
    js("weather('rain');wv.advance(14)")
    assert js('wv.purse.errand1===1&&wv.locals[0].position===wv.locals[0].shelter')
    js("weather('clear');wv.advance(25);at(-5.5,27.6)")
    assert js("wv.purse.errand1===3&&JSON.parse(localStorage.getItem('windvale-voyage')).errand1===3")
    assert js('wv.locals.every(a=>!a.dish.visible)')
    js("at(-20,16);wv.advance((4920-wv.purse.townTick)/10);wait(6)")
    assert js('wv.locals[1].visit===1')
    js("weather('rain');wait(10)")
    assert js('!wv.locals[1].visit&&wv.locals[1].phaseName==="避雨"&&lane.mode==="rain"')
    js("wv.advance(18);wv.journeyDraw(.1)")
    assert js('wv.locals.every(a=>a.position===a.shelter&&!a.dish.visible)')
    assert not errors,errors
    d.close()

with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:test(gl)
    browser.close()
