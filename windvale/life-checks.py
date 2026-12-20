"""Check all registered habitats and all live cottage and resident anchors."""
from studio import *
terrace_only='--terraces' in sys.argv
def play(gl):
    d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    errors=[]
    d.on('pageerror',lambda exc:errors.append(str(exc)))
    d.goto(f'http://127.0.0.1:{server.server_port}/?inspect'+('&backend=webgl2' if gl else ''))
    d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
    js=d.evaluate
    assert js('!!window.wv&&!!wv.renderer.isWebGPU')!=gl and js('!!window.wv'),errors
    def restart():
        d.reload();d.wait_for_function('window.wv',timeout=90000)
    def loadInn(**kw):
        js("p=>{localStorage.clear();localStorage.setItem('windvale-voyage',JSON.stringify({schema:1,...p}))}",kw)
        restart()
    def tapInn(name):
        target=d.locator('#action:visible,#extra:visible',has_text=name)
        assert target.count(),(name,d.locator('#action,#extra').all_text_contents())
        target.first.tap()
        js('wv.frame(.06)')
    def scene117(name,eye,look):
        if gl or terrace_only:return
        js("""([eye,look])=>{const c=wv.camera;c.position.set(...eye);c.lookAt(...look);c.updateMatrixWorld();wv.draw()}""",[eye,look])
        data=js('wv.renderer.domElement.toDataURL()')
        image=Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB')
        image.save(root/'views'/('guild-'+name+'-'+q['version'].replace('.','')+'.webp'),quality=94)
    def terraces():
        def estate120(x,z):
            js("([x,z])=>{wv.place({x,z:z-3.6});wv.s.y=4.64;wv.orbit(0,.34);wv.frame(.2);wv.frame(.2)}",[x,z])
        def choose120(name):
            d.locator('#streetLine button',has_text=name).first.tap(timeout=30000)
            js('wv.frame(.12)')
        loadInn(cabin=1,wood=5,seed=1,bud8=1)
        estate120(-83,96.9)
        js('wv.steer(0,-1);wv.advance(.8);wv.steer(0);wv.frame(.08)')
        assert js('wv.s.z>98&&wv.s.y===4.64&&!wv.s.swimming'),js('[wv.s.x,wv.s.y,wv.s.z]')
        estate120(-83,102.7)
        tapInn('选地')
        choose120('麦畦')
        tapInn('浇水')
        assert js('wv.purse.rowWet1===1&&wv.purse.wood===4')
        restart()
        estate120(-83,102.7)
        js('wv.advance(41);wv.frame(.1)')
        tapInn('采收')
        assert js('wv.purse.wheat===4&&wv.purse.wood===5')
        estate120(-66,96.7)
        tapInn('搭东台')
        estate120(-67,103.7)
        tapInn('海风工坊')
        choose120('金麦')
        js('wv.advance(31);wv.frame(.1)')
        scene117('third',[-65.6,6.18,104.7],[-67,5.83,102])
        tapInn('取出')
        assert js('wv.purse.loaf===2&&wv.purse.wheat===1')
        estate120(-63,108.7)
        tapInn('海客想吃')
        choose120('鲜花配餐')
        assert js('wv.purse.loaf===1&&wv.purse.bayTables===1&&!wv.purse.bud8')
        tapInn('今日已招待')
        assert js('wv.purse.bayTables===1')
        scene117('fourth',[-64.1,6.14,109.2],[-63,5.84,106.6])
        loadInn(cabin=1,eastPier=1,rowKind0=2,rowKind1=1,rowKind2=3,rowKind3=3,rowKind4=2,rowKind5=1)
        estate120(-85,99)
        scene117('first',[-90,12,115],[-82,5,104])
        scene117('second',[-81.35,6.2,109.3],[-83,5.69,106])
        print('PASS terraces, saved watering, harvest, baking and guest',gl,flush=True)
    if terrace_only:
        terraces()
        assert not errors,errors
        d.close()
        return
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
        assert js("document.getElementById('panel').hidden")
        d.locator('#streetDetails').tap()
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
    js("localStorage.clear();localStorage.setItem('windvale-bay','0');localStorage.setItem('windvale-voyage',JSON.stringify({schema:1,cabin:1,trust1:2,trust2:2}))")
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
    def kitchenView(name):
        js("wv.place({x:-7.56,z:24.1});wv.frame(.2)")
        if gl:return
        js("x=>{const c=wv.camera;c.position.set(x,wv.bed(-5.4,25.82)+2.02,31.5);c.lookAt(x,wv.bed(-5.4,25.82)+1.16,26);c.updateMatrixWorld();wv.draw()}",-4.55 if name=='fourth' else -5.4)
        data=js('wv.renderer.domElement.toDataURL()')
        image=Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB')
        image.save(root/'views'/('guild-'+name+'-'+q['version'].replace('.','')+'.webp'),quality=94)
    loadInn(dace=2,q_dace=1,wheat=1,special=5,feastDay=1)
    for i in [1,0]:
        js('i=>{const a=wv.locals[i];wv.place({x:a.x,z:a.z-2.4});wv.frame(.15)}',i)
        tapInn('供货 · '+['金麦','银线鲦'][i])
        if i:
            js('wv.advance(2)')
            view(1,'first',1.6,1.6,2.9)
            restart()
    assert js('wv.purse.cargoMask===3&&wv.purse.dace===1&&wv.purse.q_dace===1&&!wv.purse.wheat')
    js("wv.place({x:0,z:50});wv.advance(36)")
    assert js('wv.purse.counterMask===3&&!wv.purse.cargoMask')
    kitchenView('second')
    js("wv.place({x:0,z:50});wv.advance(177)")
    assert js('wv.purse.innRank===2&&wv.purse.heldgrill===2&&!wv.purse.counterMask')
    assert js('wv.purse.special===5&&wv.purse.feastDay===1')
    kitchenView('third')
    js('wv.place({x:-5.4,z:23.9});wv.frame(.2)')
    tapInn('盛一份')
    restart()
    assert js('wv.purse.grill===1&&wv.purse.heldgrill===1&&wv.purse.innRank===2')
    loadInn(townTick=1800,counterMask=1,innRank=4,heldsoup=1)
    js("wv.advance(36)")
    kitchenView('fourth')
    assert js('wv.purse.innRank===5&&wv.purse.heldloaf===1&&wv.purse.heldsoup===1')
    js('wv.place({x:-5.4,z:23.9});wv.frame(.2)')
    tapInn('盛一份')
    js("wv.place({x:-4.04,z:24.5});wv.frame(.2)")
    tapInn('行商收')
    assert js('wv.purse.traderDay===1&&!wv.purse.loaf&&wv.purse.heldsoup===1')
    assert not d.locator('#action:visible,#extra:visible',has_text='行商收').count()
    loadInn(townTick=1800,counterMask=2)
    js("document.getElementById('rain').click();wv.world.climate.update(7,1);wv.advance(40)")
    assert js('wv.purse.counterMask===2&&!wv.purse.innRank')
    js("document.getElementById('clear').click();wv.world.climate.update(10,1);wv.advance(10)")
    assert js('wv.purse.heldsoup===1&&wv.purse.innRank===1')
    loadInn(wood=48,heldsoup=1,innDish=2)
    js('wv.place({x:-5.4,z:23.9});wv.frame(.2)')
    tapInn('盛一份')
    assert js('wv.purse.heldsoup===1&&!wv.purse.soup')
    print('PASS village supply, dinner, expansion, merchant and rain',gl,flush=True)
    loadInn(townTick=1600,counterMask=3,innRank=5)
    js('wv.place({x:-7.5,z:24.1});wv.frame(.2)')
    y=js('wv.bed(-5.4,25.82)')
    scene117('first',[-5.2,y+1.87,29.56],[-5.4,y+1.17,26])
    js('wv.advance(63);wv.frame(.22)')
    assert js('wv.purse.covers>0&&wv.purse.heldgrill===2'),js('[wv.purse.covers,wv.purse.heldgrill]')
    scene117('second',[-6.4,y+1.7,28.9],[-4.04,y+1.15,27.7])
    loadInn(berry=1)
    js('wv.place({x:-5.97,z:16});wv.frame(.2)')
    tapInn('清梨')
    js('wv.advance(1)')
    assert js("wv.purse.townTick>=10&&!!document.getElementById('streetLine')")
    d.locator('#streetLine button',has_text='托付').tap()
    assert js("wv.purse.errand1===1&&!wv.purse.berry&&document.getElementById('panel').hidden")
    js("wv.place({x:-38,z:-72.4});wv.s.y=3.37;wv.frame(.2)")
    assert js("!document.getElementById('streetLine')")
    scene117('third',[-34,6.5,-65],[-38,5.6,-71])
    tapInn('乘风 · 云樱台')
    js('wv.advance(7.5);wv.frame(.2)')
    assert js('!wv.s.air&&wv.s.y===53&&!wv.save.echo'),js('[wv.s.x,wv.s.y,wv.s.z,wv.s.air,wv.save.echo]')
    scene117('fourth',[-42,56,-110],[-46,55,-119])
    print('PASS live village, diners and cloud ride',gl,flush=True)
    loadInn(cabin=1,wheat=2)
    js("wv.save.letter=0;wv.save.tastes=0")
    for i,name in enumerate(['first','second','third','fourth']):
        js("""i=>{const a=i<2?wv.world.people[i]:wv.world.inns[i-2];
            wv.place({x:a.x,z:a.z+(i<2?1.94:1.31)-3.6});if(i>=2)wv.s.y=a.H;
            wv.frame(.12);wv.action()}""",i)
        assert d.locator('body>#chat').is_visible(),(i,errors,d.locator('#action').text_content())
        assert d.locator('#panel').is_hidden()
        stamp=js('wv.purse.townTick')
        js("wv.advance(.3);wv.frame(.04)")
        assert js("wv.purse.townTick")>stamp
        d.locator('#reply').tap()
        assert d.locator('#chat').is_hidden()
        if i<2:
            assert js("wv.save.letter")==i+1
            js("wv.advance(.44);wv.frame(.05)")
            x,y,z=js('i=>{let a=wv.world.people[i];return [a.x,a.y,a.z]}',i)
            scene117(name,[x+1.28,y+1.58,z+3.46],[x,y+1.16,z+.81])
        else:
            js("wv.advance(4.5);wv.frame(.06)")
            assert js("i=>wv.world.inns[i].plate.visible",i-2)
            if not gl:
                data=js('wv.renderer.domElement.toDataURL()')
                image=Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB')
                image.save(root/'views'/('guild-'+name+'-'+q['version'].replace('.','')+'.webp'),quality=94)
    js("wv.place({x:-77,z:80.51});wv.frame(.15)")
    tapInn('打理小院')
    d.locator('#streetLine button',has_text='烤面包').tap()
    assert js("!wv.purse.wheat&&wv.purse.loaf===1&&wv.s.gesture?.kind==='pan'")
    loadInn(coins=10)
    js("const a=wv.world.inns[0];wv.save.tastes=0;wv.place({x:a.x,z:a.z+1.31-3.6});wv.s.y=a.H;wv.frame(.12);wv.action()")
    d.locator('#takeLoaf').tap()
    assert js("wv.purse.loaf===1&&!wv.purse.coins&&document.getElementById('panel').hidden")
    print('PASS live mail, shops and home',gl,flush=True)
    loadInn(trust1=2,trust2=2,bond=4,along=1)
    def proof119(name):
        if gl:return
        image=Image.open(io.BytesIO(d.screenshot())).convert('RGB')
        image.save(root/'views'/('guild-'+name+'-'+q['version'].replace('.','')+'.webp'),quality=94)
    for i in range(2):
        js("""i=>{const a=wv.locals[i];wv.place({x:a.x+(i?2.9:0),z:a.z+(i?-.8:.48)});wv.orbit(i?-.97:0,i?.66:.28);wv.advance(.5);wv.frame(.12);wv.frame(.12);wv.frame(.12)}""",i)
        key=d.locator('#salute')
        assert key.is_visible(),js('wv.locals.map(a=>[a.x,a.z,a.noticed,a.speed,a.hello])')
        proof119(['first','second'][i])
        key.tap()
        js("wv.advance(.7);wv.frame(.12)")
        assert js("i=>wv.locals[i].hello>0&&wv.locals[i].wave>0",i)
        assert not key.is_visible()
        js("wv.advance(3);wv.frame(.1)")
        assert js("i=>!wv.locals[i].hello",i)
    js("wv.place({x:-4,z:50.4});wv.orbit(-2.49,.36);wv.advance(.2);wv.frame(.15);wv.frame(.12)")
    x,y=js("""()=>{const v=wv.pal.mesh.position.clone();v.y+=.56;v.project(wv.camera);return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2]}""")
    d.touchscreen.tap(x,y)
    proof119('third')
    d.locator('#streetLine button',has_text='呼唤').tap()
    js("wv.advance(.6);wv.frame(.08)")
    assert js("wv.s.gesture?.kind==='pet'&&document.getElementById('panel').hidden")
    js('wv.place({x:-14.8,z:22.5});wv.advance(43);wv.frame(.15)')
    proof119('fourth')
    assert not d.locator("#salute").is_visible()
    assert not errors,errors
    loadInn(townTick=1800,innRank=5)
    js("wv.place({x:-5.4,z:24});wv.advance(47);wv.frame(.05)")
    angles=js("""()=>{
      let worst=0,n=0;
      for(let i=0;i<180;i++){
        wv.advance(1/120);
        for(const a of wv.locals){
          if(!a.rig||!a.pose?.carry)continue;
          a.rig.pose(a.pose,1/120);n++;
          worst=Math.max(worst,Math.abs(a.rig.body.rotation.x))
        }
      }
      return [n,worst]
    }""")
    print('Supper posture',angles,flush=True)
    assert angles[0]>100 and angles[1]<.4
    js('wv.orbit(0,.24);wv.frame(.08)')
    proof119('third')
    loadInn(cabin=1,wheat=4,seat=1,tree1=2,box_wood=12)
    assert js("wv.bed(-77,81)===wv.bed(-69,96)&&wv.purse.tree1===2&&wv.purse.box_wood===12&&wv.purse.seat===1")
    js("wv.place({x:-76,z:86});wv.orbit(0,.43);wv.frame(.2);wv.frame(.2)")
    proof119('fourth')
    print('PASS neighbour response, cooldown, companion call',gl,flush=True)
    terraces()
    assert not errors,errors
    d.close()
with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:play(gl)
    browser.close()
