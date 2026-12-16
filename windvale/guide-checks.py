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
    if version==89:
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
    # extensions
    assert not errors,errors
    d.close()
    print('PASS hands-on',version,gl,flush=True)

with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:check(gl)
    browser.close()
