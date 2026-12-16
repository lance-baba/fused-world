"""Touch the real HUD. Inspection freezes time only, never grants rewards."""
from studio import *
version=int(q['version'].split('.')[-1])
def check(gl):
    d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    errors=[]
    d.on('pageerror',lambda e:errors.append(str(e)))
    d.set_default_timeout(8000)
    js=d.evaluate
    url=f'http://127.0.0.1:{server.server_port}/?inspect&first=1'+('&backend=webgl2' if gl else '')
    def start():
        d.goto(url)
        d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
        assert js('!!window.wv'),(errors,d.locator('#problem').text_content()[:160])
        assert js('!!wv.renderer.isWebGPU')!=gl
    def tap(sel):
        d.locator(sel).first.tap()
    def shot(n):
        assert not errors,errors
        assert js('document.documentElement.scrollWidth<=innerWidth')
        if not gl:
            im=Image.open(io.BytesIO(d.screenshot())).convert('RGB')
            assert min(ImageStat.Stat(im).stddev)>12
            im.save(root/'views'/f"guild-{n}-01{version}.webp",quality=94)
    start()
    assert js('wv.tour===1'),js('[wv.tour,localStorage.length]')
    if version==89:shot('first')
    js('wv.steer(0,1);wv.advance(.45);wv.steer(0)')
    assert js('wv.tour===2')
    js('wv.orbit(.3,.12);wv.frame(.04);wv.steer(0,1);wv.advance(.4);wv.steer(0);wv.frame(.05)')
    assert js('wv.tour===3')
    if version==89:shot('second')
    tap('#hud button.showMe')
    assert js('wv.tour===4&&wv.purse.berry>0')
    tap('#bag');tap('#teach')
    if version==89:shot('third')
    tap('#close');js('wv.frame(.05)');tap('#tourGo');js('wv.frame(.05)')
    assert js('wv.trip.practice&&wv.tour===5')
    if version==89:shot('fourth')
    if version in (89,93):
        js("""()=>{
          const act=()=>wv.action(),tick=t=>wv.advance(t),alt=()=>document.getElementById('extra').click()
          act();tick(4);act();tick(14);act();tick(12);act();act();alt();act();act();act()
          if(wv.trip.lesson!==8)throw Error('practice')
          act();act();tick(.39);act()
          for(let j=0;j<80&&wv.trip.phase===2;j++)tick(.075)
          if(wv.trip.phase!==3)throw Error('bite')
          act()
          for(let j=0;j<400&&wv.trip.phase===4;j++){
            if(wv.trip.lesson===6)alt()
            else if(wv.trip.tension<.49)act()
            tick(.06)
          }
          if(wv.tour!==6)throw Error('catch '+document.getElementById('goal').textContent)
        }""")
        tap('#tourGo');tap('#tourGo');tap('#entries .showMe')
        assert js('wv.tour===7&&wv.purse.soup===1')
        tap('#tourGo')
        js('wv.steer(0,1);wv.advance(.4);wv.jump();wv.advance(.22);wv.jump();wv.advance(.08);wv.steer(0)')
        assert js('wv.tour===8'),js('[wv.tour,wv.s.glide]')
        tap('#quest');tap('#close');js('wv.advance(.01)')
        assert js('wv.tour===9')
    tap('#skipHint');assert js('!wv.tour&&!wv.trip')
    d.reload();d.wait_for_function('window.wv',timeout=90000)
    assert js('!wv.tour&&wv.purse.berry>0')
    js("localStorage.removeItem('windvale-first')")
    d.reload();d.wait_for_function('window.wv',timeout=90000)
    assert js('!wv.tour')
    tap('#bag');tap('#teach')
    tap('#entries button:has-text("重走初来群岛")');assert js('wv.tour===1')
    tap('#skipHint')
    if version==90:
        tap('#bag');tap('#teach')
        shot('first')
        tap('#entries .satTabs button:has-text("村里生活")')
        shot('second')
        d.locator('#findGuide').fill('滑翔')
        tap('#findGuide+div button:has-text("展开翅膀")')
        tap('.fieldNote summary')
        assert '飞絮' in d.locator('.fieldNote').inner_text()
        shot('third')
        tap('#close')
        js('wv.place({x:-1.54,z:44.5});wv.advance(.6)')
        assert d.locator('#tourGo').is_visible(),js('document.getElementById("action").textContent')
        tap('#tourGo')
        assert '采果子' in d.locator('#bookTitle').inner_text()
        tap('#close');tap('#bag');tap('#teach');tap('.lessonGrid button')
        tap('#entries .showMe');tap('#action')
        js('wv.advance(4);wv.frame(.04)')
        shot('fourth')
    if version==91:
        tap('#quest');shot('first')
        tap('#locate');tap('#filters button:has-text("资源")')
        shot('second')
        tap('#layers button:has-text("地表")')
        d.locator('#map').tap(position={'x':65,'y':176})
        tap('#landInfo button:has-text("留标记")');tap('#landInfo button:has-text("风景")')
        assert js('wv.chartState.marks.length===1&&JSON.parse(localStorage.getItem("windvale-map"))[0].length===1')
        shot('third')
        tap('#landInfo button:has-text("删除")')
        assert js('wv.chartState.marks.length===0')
        tap('#layers button:has-text("洞穴")');assert js('wv.chartState.layer===1')
        tap('#layers button:has-text("水下")');shot('fourth')
        box=d.locator('#map').bounding_box()
        d.mouse.move(box['x']+90,box['y']+100);d.mouse.down();d.mouse.move(box['x']+160,box['y']+90,steps=5);d.mouse.up()
        assert js('wv.chartState.x<6')
        js('''()=>{
           const m=document.getElementById('map'),r=m.getBoundingClientRect();
           const emit=(type,pointerId,x)=>m.dispatchEvent(new PointerEvent('pointer'+type,{pointerId,clientX:r.x+x,clientY:r.y+90,pointerType:'touch'}));
           emit('down',41,90);emit('down',42,150);emit('move',42,180);emit('up',42,180);emit('up',41,90)
        }''')
        assert js('wv.chartState.k>18')
        tap('#inMap');assert js('wv.chartState.k>20')
        tap('#outMap');tap('#locate')
        assert js('wv.chartState.x===wv.s.x')
    if version==92:
        # World-space points mapped back through the visible chart transform.
        def route(x,z):
            tap('#quest');tap('#locate')
            a=js('''([x,z])=>{const c=wv.chartState,m=document.getElementById('map'),r=m.getBoundingClientRect();return {x:r.width*(.5+(x-c.x)*c.k/m.width),y:r.height*(.5+(z-c.z)*c.k/m.height)}}''',[x,z])
            d.locator('#map').tap(position=a)
            tap('#landInfo button:has-text("规划路线")')
            d.wait_for_function('!document.getElementById("landInfo").textContent.includes("正在找路")')
            assert '自动赶路' in d.locator('#landInfo').inner_text(),d.locator('#landInfo').inner_text()
        route(0,30)
        shot('first');tap('#landInfo button:has-text("风迹引路")')
        js('wv.frame(.05)');assert js('!wv.escort.auto&&wv.s.z===54')
        shot('third');tap('#halt')
        route(-7,38);shot('second');tap('#landInfo button:has-text("自动赶路")')
        js('wv.advance(.86);wv.frame(.04)')
        assert js('wv.escort.auto&&wv.s.z<53')
        shot('fourth')
        js('wv.steer(1,0);wv.advance(.04);wv.steer(0)')
        assert js('!wv.escort.auto')
        tap('#halt')
        js('wv.place({x:0,z:50.4})')
        route(0,30);tap('#landInfo button:has-text("自动赶路")')
        js('wv.advance(11)')
        assert js('!wv.escort&&wv.s.z<34&&!wv.s.swimming'),js('[wv.s.x,wv.s.z,wv.escort?.at,wv.escort?.target]')
        assert js('async()=>!(await wv.walkPlan({x:5,z:-30,layer:2})).length')
    if version==93:
        js('wv.frame(.02)')
        tap('#bag');tap('#folio button:has-text("旅记")');tap('.ideaLink')
        assert d.locator('.idea').count()==3
        shot('first')
        a=d.locator('.idea strong').all_text_contents()
        tap('#entries button:has-text("换一组")')
        assert d.locator('.idea strong').all_text_contents()!=a
        tap('.idea button:has-text("教我玩")')
        assert d.locator('.chalk').is_visible()
        shot('second')
        tap('#folio button:has-text("旅记")');tap('.ideaLink')
        tap('.idea button:has-text("看地图")')
        assert d.locator('#landInfo strong').text_content().startswith(a[0])
        shot('third')
        tap('#close')
        assert js('''()=>{
          const p=wv.purse,copy={...p},weather=wv.uniforms.weather.value;
          const rain=weather.x;
          try{
            Object.assign(p,{wood:2,sand:1,cabin:0});weather.x=1;
            const cards=wv.dayIdeas();
            return cards[0].i===7&&cards[1].i===0&&new Set(cards.map(a=>a.group)).size===3
          }finally{weather.x=rain;Object.assign(p,copy)}
        }''')
        js('wv.place({x:0,z:50.4})')
        tap('#quest');tap('#locate')
        js('''()=>{const m=document.getElementById('map'),b=m.getBoundingClientRect();m.dispatchEvent(new MouseEvent('click',{clientX:b.x+b.width*.5,clientY:b.y+b.height*(.5-24*9/700)}))}''')
        tap('#landInfo button:has-text("规划路线")')
        tap('#landInfo button:has-text("自动赶路")')
        js('wv.advance(.8);wv.frame(.04)')
        assert js('''()=>{const c=document.querySelector('#windLine');return !c.hidden&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(a=>a>0)}''')
        shot('fourth')
        js('wv.advance(12)')
        assert js('!wv.escort&&wv.s.z<34&&!wv.s.swimming')
        assert js('''async()=>{
          const v=wv;v.place({x:-3.4,z:-51.2});v.s.y=.25;
          const bridge=await v.walkPlan({x:-24,z:-60});
          return bridge.length>30&&Math.abs(bridge.at(-1).y-5.12)<.1
        }''')
    # extensions
    assert not errors,errors
    d.close()
    print('PASS hands-on',version,gl,flush=True)

with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:check(gl)
    browser.close()
