import os,subprocess
def ui(out,tag,q):
    from functools import partial
    from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
    from threading import Thread
    from playwright.sync_api import sync_playwright
    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self,*args):pass
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(out))) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        url=f'http://127.0.0.1:{server.server_port}/'
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),
            args=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
                  '--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-gpu-watchdog'])
        for gl in (False,True):
            d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
            errors=[]
            d.on('pageerror',lambda e:errors.append(str(e)))
            d.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
            d.set_default_timeout(15000)
            js=d.evaluate
            def ready():
                d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
                assert js('!!window.wv&&!!wv.renderer.isWebGPU')==(not gl) and js('!!window.wv'),errors
            def layout():
                assert js("""()=>{const a=document.querySelector('#panel article');
                  return a.scrollWidth<=a.clientWidth+1&&a.getBoundingClientRect().bottom<=innerHeight+1}"""),d.viewport_size
            def snap(name):
                if name!='hud':layout()
                if not gl:
                    dest=out/'views'/f'ui-{name}-{tag}.webp'
                    dest.parent.mkdir(exist_ok=True)
                    subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','94',str(dest)],check=True,input=d.screenshot())
            def tap(selector):d.locator(selector).tap()
            def choose(name):d.locator('#panel :is(#folio button,#entries button):visible',has_text=name).first.tap()
            d.goto(url+'?inspect'+('&backend=webgl2' if gl else ''),timeout=90000);ready()
            stats=js('wv.renderer.info.render')
            if not gl:stats['triangles']+=5*js('wv.renderer.grassCount()')
            for k in ('triangles','calls'):assert 0<stats[k]<=q['budget'][k],stats
            start=js('wv.s.z');d.keyboard.down('w');js('wv.advance(.4)');d.keyboard.up('w')
            assert js('wv.s.z')<start-.5
            assert d.locator('#hud .trailKey:visible').count()==2 and not d.locator('#goal').is_visible()
            snap('hud')
            tap('#bag');assert d.locator('.kit').is_visible()
            d.keyboard.press('Shift+Tab')
            assert js("document.querySelector('#panel').contains(document.activeElement)")
            d.keyboard.press('Escape');assert js("document.activeElement.id==='bag'")
            js("""localStorage.setItem('windvale-voyage',JSON.stringify({schema:1,coins:142,cabin:1,bond:4,along:1,
              lessons:3,talent:2,berry:5,wood:7,sand:9,wheat:2,q_berry:2,gem0:1}))""")
            d.reload();ready()
            tap('#quest');snap('atlas')
            tap('#map');tap('[data-show=taskView]');snap('tasks')
            assert d.locator('#trailName').inner_text()=='我的路标'
            tap('#close');js('wv.advance(.05)')
            assert js("document.getElementById('dest').textContent==='我的路标'")
            tap('#quest');tap('[data-show=taskView]');tap('#untrack')
            assert not d.locator('#trailStatus').is_visible()
            tap('[data-show=placeView]');assert d.locator('#ridge').is_visible()
            tap('#close');js('wv.advance(.05)')
            assert js("document.getElementById('dest').textContent!=='我的路标'")
            tap('#bag');snap('pack');tap('#settings')
            tap('#rain');assert d.locator('#rain').get_attribute('aria-pressed')=='true'
            tap('#clear');tap('[data-show=viewConfig]');snap('settings');tap('#pacing');assert '不限' in d.locator('#pacing').inner_text()
            tap('#pacing');tap('#pacing');tap('#close')
            tap('#bag');choose('旅记');snap('journal')
            for name,count in [('探索',2),('生活',5),('远行',3),('全部',10)]:
                choose(name);assert d.locator('.tile:visible').count()==count,name
            for i in range(10):
                d.locator('.tile').nth(i).tap();layout()
                assert d.locator('#entries button:visible').count()>=2
                choose('全部玩法')
            choose('生活');choose('风车村集市');snap('market')
            choose('买入 红果');assert js('wv.purse.berry===6&&wv.purse.coins===138')
            choose('寄售');choose('卖出 红果')
            assert js('wv.purse.berry===5&&wv.purse.coins===140&&wv.purse.q_berry===2')
            assert d.locator('.goods:visible',has_text='卖出 红果').count()==1
            assert js("document.activeElement.getAttribute('aria-label').includes('卖出 红果')")
            choose('全部玩法');assert d.locator('.tile:visible').count()==5
            choose('小杏');snap('pal')
            choose('回小院');assert js('!wv.purse.along')
            choose('一起出发');choose('本领');choose('认土');choose('镶嵌日珀')
            assert js('wv.purse.charms===1&&!wv.purse.gem0&&wv.purse.talent===1')
            choose('背包');choose('行装');choose('工坊');choose('制作藤编')
            assert js('wv.purse.crafted===1&&wv.purse.coins===136')
            d.reload();ready()
            assert js('wv.purse.coins===136&&wv.purse.crafted===1&&wv.purse.along&&wv.purse.charms===1')
            tap('#bag');choose('旅记');choose('追风者');choose('逐风 · 晴岬顺风')
            assert js("""()=>{
              const bounds=id=>document.getElementById(id).getBoundingClientRect();
              return wv.s.glide&&bounds('heading').bottom<=bounds('goal').top&&bounds('goal').bottom<=bounds('bite').top;
            }""")
            tap('#bag');choose('当前活动');choose('结束本次活动')
            assert not d.locator('#panel').is_visible()
            for w,h in [(320,568),(852,393)]:
                d.set_viewport_size({'width':w,'height':h})
                tap('#quest');layout();tap('[data-show=taskView]');layout()
                tap('#settings');tap('[data-show=infoConfig]');layout()
                choose('背包');choose('旅记');layout();choose('风车村集市');layout();choose('小杏');layout()
                tap('#close')
            assert not errors,errors
            print('PASS touch and persistence','WebGL2' if gl else 'WebGPU',flush=True)
            d.close()
        d=browser.new_page()
        for w,h in [(393,852),(852,393)]:
            d.set_viewport_size({'width':w,'height':h})
            for file in ('standard.html',f'compare-{tag}.html'):
                d.goto(url+file)
                assert d.evaluate('document.body.scrollWidth<=innerWidth&&Array.from(document.images).every(i=>i.naturalWidth===393&&i.naturalHeight===852)')
        browser.close();server.shutdown()
