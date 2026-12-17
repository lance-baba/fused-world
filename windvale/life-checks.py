"""Check all registered habitats and all live cottage and resident anchors."""
from studio import *
def play(gl):
    d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    errors=[]
    d.on('pageerror',lambda exc:errors.append(str(exc)))
    d.goto(f'http://127.0.0.1:{server.server_port}/?inspect'+('&backend=webgl2' if gl else ''))
    d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
    js=d.evaluate
    assert js('!!window.wv&&!!wv.renderer.isWebGPU')!=gl and js('!!window.wv'),errors
    js("""()=>{
      Object.assign(window,{w:wv.world,b:wv.traveller,s:wv.s,u:wv.uniforms,
        advance:n=>{for(let i=0;i<n;i++){s.time+=.1;b.pose(s,.1)}}});
      advance(84);
    }""")
    def shot(name):
        js('wv.frame(.04)')
        if not gl and name in q['release'].get('economy',{}):
            data=js('wv.renderer.domElement.toDataURL()')
            im=Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB')
            assert min(ImageStat.Stat(im).stddev)>6
            im.save(root/'views'/('guild-'+name+'-'+q['version'].replace('.','')+'.webp'),quality=94)
    assert js('b.limbs.every(l=>l.arm.rotation.x>2)')
    shot('stretch')
    js('advance(84)')
    assert js('b.limbs.some(l=>l.arm.rotation.x>1)')
    js('Object.assign(wv.purse,{bond:4,along:1});wv.frame(.04);advance(143)')
    assert js('s.sit>.99 && !!wv.pal')
    print('Companion',js("""()=>{
      const a=wv.pal;
      for(let i=0;i<120;i++){s.time+=.04;a.update(s,.04)}
      return [a.mode,Math.hypot(s.x-a.x,s.z-a.z)]
    }"""),flush=True)
    assert js("wv.pal.mode==='watch'&&wv.pal.mesh.visible")
    js('wv.orbit(1.9,.11)')
    shot('sit')
    assert js('s.motion=1;b.pose(s,.033);!s.sit&&!s.idle')
    js('window.initialRoofs=w.traces.roofEdges.size;wv.place({x:-19,z:13.1});wv.orbit(.48,.19);document.getElementById("rain").click();w.climate.update(7,1);document.getElementById("clear").click();w.climate.update(3,1)')
    shot('roof')
    assert js('w.traces.drips>0 && w.traces.mesh.geometry.drawRange.count<=3072')
    assert js('w.climate.update(35,1);w.traces.update(s,s.time);!w.traces.drips')
    js('wv.place({x:-14,z:-133});s.y=22.7;wv.orbit(.42,.17);document.getElementById("rain").click();w.climate.update(7,1)')
    shot('post')
    assert js('w.snow.pikas.mesh.visible&&w.traces.drips>0')
    print('Coverage',gl,js("""zones=>{
      const roofs=[...w.traces.roofEdges.values()],workers=w.people.slice(),within=(a,x,z,r)=>Math.hypot(a.x-x,a.z-z)<r;
      const towns=[];
      for(const [kind,group] of Object.entries(zones))for(const [name,[x,z,r,species,n]] of Object.entries(group)){
        const near=a=>within(a,x,z,r);
        const animals=species==='deer'?w.deer:(species==='pikas'?w.snow.pikas.rabbits:w.warrens.flatMap(g=>g.rabbits));
        if(!animals.some(a=>near(a.home)))throw Error(name+' habitat');
        if(kind!=='wild'){
          if(!roofs.some(near))throw Error(name+' shelter');
          towns.push([x,z,r,n])
        }
        if(workers.filter(near).length<n)throw Error(name+' residents');
      }
      if(roofs.some(a=>!towns.some(([x,z,r])=>within(a,x,z,r))))throw Error('Unregistered roof');
      if(workers.some(a=>!towns.some(([x,z,r,n])=>n&&within(a,x,z,r))))throw Error('Unregistered resident');
      return [roofs.length,workers.length]
    }""",q['life']),flush=True)
    assert js('wv.place({x:0,z:50.4});wv.frame(.04);!w.snow.pikas&&w.traces.roofEdges.size===initialRoofs')
    js("localStorage.setItem('windvale-voyage',JSON.stringify({schema:1,trust1:1,trust2:1,wood:4,wheat:4}))")
    def restart():
        d.reload();d.wait_for_function('window.wv',timeout=90000)
    def approach(i,name=None,take=False):
        js("""i=>{let a=wv.locals[i];wv.place({x:a.x,z:a.z-2.65});wv.orbit(0,.24);wv.frame(.14)}""",i)
        if name and not gl:
            js('''i=>{let a=wv.locals[i],c=wv.camera;c.position.set(a.x+2.5,a.y+1.48,a.z+1.85);c.lookAt(a.x,a.y+1,a.z);c.updateMatrixWorld();wv.draw()}''',i)
            data=js('wv.renderer.domElement.toDataURL()')
            image=Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB')
            image.save(root/'views'/('guild-'+name+'-'+q['version'].replace('.','')+'.webp'),quality=94)
        if take:
            d.locator('#action:visible,#extra:visible',has_text='收下 ·').first.tap()
            return
        action=d.locator('#action:visible,#extra:visible',has_text=['清梨','汐生'][i])
        assert action.count(),d.locator('#action,#extra').all_text_contents()
        action.first.tap()
    def pick(name):d.locator('#entries button',has_text=name).first.tap()
    restart()
    for j in range(4):
        js("j=>{wv.purse.townTick=j*7200;wv.place({x:0,z:50});wv.advance(.2)}",j)
        for i in range(2):
            approach(i,['first','second'][i] if not j else None)
            pick([['留种 ·','编饵笼 ·'],['烤面包 ·','捞雾珠 ·']][j%2][i])
            assert js('wv.purse.promise'+str(i+1))==1+j%2
        if not j:restart()
        js("wv.place({x:0,z:50});wv.advance(269);wv.frame(.06)")
        assert js("wv.locals.every(a=>a.position===a.shelter)")
        for i in range(2):
            if not i and not j:js('wv.purse.berry=42')
            approach(i,['third','fourth'][i] if not j else None,True)
            if not i and not j:
                assert js('wv.purse.promise1===1&&!wv.purse.seed')
                js('wv.purse.berry=0')
                pick('收下')
            assert not js('wv.purse.promise'+str(i+1))
    restart()
    assert js('wv.purse.gem0===2&&wv.purse.kept1===15&&wv.purse.kept2===15&&wv.purse.seed===8&&wv.purse.bait===8&&wv.purse.loaf===2&&wv.purse.pearl===2')
    print('PASS promise',gl,flush=True)
    def view(i,name,x,y,z):
        if gl:return
        js("""([i,x,y,z])=>{const a=wv.locals[i],c=wv.camera;
            wv.place({x:a.x,z:a.z+3.4});wv.frame(.3);
            c.position.set(a.x+x,a.y+y,a.z+z);c.lookAt(a.x+(i?0:-.43),a.y+.84,a.z-(i?.54:0));c.updateMatrixWorld();wv.draw()}""",[i,x,y,z])
        data=js('wv.renderer.domElement.toDataURL()')
        image=Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB')
        image.save(root/'views'/('guild-'+name+'-'+q['version'].replace('.','')+'.webp'),quality=94)
    js("localStorage.clear();localStorage.setItem('windvale-voyage',JSON.stringify({schema:1,cabin:1,trust1:2,trust2:2}))")
    restart()
    for stage,n in enumerate([2,5,5]):
        js('n=>{wv.advance(n);wv.frame(.04)}',n)
        assert js('wv.locals.map(a=>a.task)')==[stage]*2
        if stage==1:
            view(0,'first',-1.4,1.45,-2.3)
            view(1,'second',1.4,3.2,-4.4)
    js('wv.place({x:0,z:50});wv.advance(41.3)')
    assert js('wv.locals.every(a=>a.position===a.market)')
    view(0,'third',-1,1.8,3.4)
    js("wv.place({x:0,z:50});document.getElementById('clear').click();wv.world.climate.update(10,1);wv.advance(100)")
    view(0,'fourth',-2,2,2.7)
    for i in range(2):
        if i:
            js("localStorage.setItem('windvale-bay','1');localStorage.setItem('windvale-voyage',JSON.stringify({schema:1,cabin:1,trust2:2,townTick:3600}))")
            restart()
            js("wv.advance(40)")
        assert js("i=>wv.locals[i].guest",i)==[22,80][i],js("[wv.purse.townTick,wv.purse.cabin,wv.purse.trust1,wv.locals.map(a=>[a.guest,a.phaseName,a.position,a.goal,a.speed])]")
        js("i=>{let a=wv.locals[i];wv.place({x:a.x-1,z:a.z-3.6});wv.frame(.2)}",i)
        gift=d.locator('#action:visible,#extra:visible',has_text='接礼')
        assert gift.count(),js('wv.locals.map(a=>[a.x,a.z,a.phaseName])')+d.locator('#action,#extra').all_text_contents()
        gift.first.tap()
        js("wv.frame(.2)")
        assert not gift.count() and js("wv.purse.guestDay")==i+1
        restart()
        assert js('wv.purse.guestDay')==i+1 and js('wv.purse.'+['seed','bait'][i])==1
        js("document.getElementById('rain').click();wv.world.climate.update(7,1);wv.advance(25)")
        assert js("wv.locals.every(a=>!a.guest&&a.phaseName==='避雨')")
    print('PASS village work, market and both gardens',gl,flush=True)
    assert not errors,errors
    d.close()
with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:play(gl)
    browser.close()
