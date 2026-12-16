"""Season clock, farming and festival regression."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json,os,re,subprocess
from playwright.sync_api import sync_playwright

here=Path(__file__).resolve().parent
root=here.parent/'docs/windvale'
version=json.loads((here/'quality.json').read_text())['version']
tag=version.replace('.','')
flags=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
       '--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-gpu-watchdog']

def play(browser,url,gl):
    d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    d.set_default_timeout(35000)
    js=d.evaluate
    errors=[]
    d.on('pageerror',lambda exc:errors.append(str(exc)))
    def ready():
        d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
        assert version in d.title() and js('window.wv&&!!wv.renderer.isWebGPU')==(not gl),errors
    def load(save):
        js("data=>localStorage.setItem('windvale-voyage',JSON.stringify(data))",dict(schema=1,**save))
        d.reload();ready()
    def tap(sel):d.locator(sel).tap()
    def button(name):return d.locator('#entries button:visible',has_text=name).first
    def pick(name):button(name).tap()
    def close():
        if d.locator('#panel').is_visible():tap('#close')
    def snap(key):
        if gl or key not in ("first","second","third","fourth"):return
        path=root/'views'/f'guild-{key}-{tag}.webp'
        subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','94',str(path)],
                       input=d.screenshot(),check=True)
    def stock():return js('wv.purse')
    d.goto(url+'?inspect'+('&backend=webgl2' if gl else ''));ready()
    def field(x,z,yaw=0):
        close()
        js("""([x,z,yaw])=>{
          wv.place({x,z:z-3.6});wv.orbit(yaw,.21);wv.advance(.13);wv.frame(.05);wv.advance(1.2);wv.frame(.05)
        }""",[x,z,yaw])
    def perspective(x,z,a,pitch):
        field(x,z,a)
        js('p=>{wv.orbit(...p);wv.frame(.12);wv.frame(.12)}',[a,pitch])
    def action(title):d.locator('#action:visible,#extra:visible',has_text=title).first.tap()
    def chapter(name):
        close();tap('#bag');tap('#folio button:nth-child(2)');pick(name)
    def frame():
        js("wv.frame(.05)")
        assert not errors and not d.locator('#problem').text_content(),(errors,d.locator('#log').text_content())

    def calendar():
        chapter('群岛生活');pick('四时历')
    def sheet():return d.locator('#entries').inner_text()
    load(dict(islandSeed=2346,cabin=1,plant0=1,plant1=2))
    js('wv.advance(5.2)');frame()
    assert stock()['growth1']==stock()['growth0']+1,stock()['growth1']
    calendar();snap('first');assert '花种会' in sheet()
    tick=stock()['townTick']
    pick('全年');snap('second')
    assert all(n in sheet() for n in ['花种会','听潮夜','麦穗节','围炉祭'])
    pick('岁时册');assert stock()['townTick']==tick and stock()['bound']==0
    assert js("document.querySelector('#entries').scrollWidth<=document.querySelector('#entries').clientWidth+1")
    load(dict(islandSeed=2346,townTick=7200))
    calendar();pick('查看水情');assert '外海沙滩鱼汛' in sheet();snap('fish')
    load(dict(islandSeed=2346,townTick=14400))
    calendar();pick('异地售');assert '陶壶每件多 2' in sheet();snap('prices')
    load(dict(islandSeed=2346,townTick=26400+1180,wheat=2,q_wheat=1,loach=1,q_loach=1,fairBook=7))
    field(-5.5,27.6);calendar()
    assert button('挂礼 · 溪花鳅').is_disabled()
    pick('挂礼 · 金麦')
    assert stock()['fairGift']==12 and stock()['bait']==1 and stock()['wheat']==stock()['q_wheat']==1
    assert not button('合灯 ·').count()
    close();js('wv.advance(3)');frame();calendar();snap('fair')
    button('合灯 ·').evaluate('b=>window.oldLamp=b')
    pick('合灯 ·');js('oldLamp.click()');frame()
    assert stock()['fairBook']==15 and stock()['coins']==36
    js("document.querySelector('#dusk').click()")
    perspective(-3,33,-.44,.25);js('wv.frame(1.2)');snap('lit')
    d.reload();ready();field(-5.5,27.6);calendar();snap('album')
    assert '灯已亮' in sheet() and not button('合灯 ·').count()
    close();js('wv.advance(121)');frame();calendar()
    assert '春芽' in d.locator('#bookTitle').inner_text() and stock()['fairBook']==15
    load(dict(islandSeed=2346,townTick=4800,volumes=1,dace=2,q_dace=1))
    field(-5.5,27.6);calendar();pick('挂礼 · 银线鲦')
    assert stock()['seed']==1 and stock()['dace']==stock()['q_dace']==1
    pick('日光');close();js('wv.advance(180)');frame()
    assert stock()['sunClock'] and '白昼' in d.locator('#dusk').text_content()
    field(-5.5,27.6);calendar();assert button('合灯 · 领取灯印与 18 币').count()
    before=stock()['coins'];pick('合灯 ·');assert stock()['coins']==before+18
    load(dict(islandSeed=2346,townTick=28700,bound=7,wild3=2,pie=1,q_pie=1))
    field(-5.5,27.6);calendar();pick('岁时册');snap('third')
    assert button('留页 · 松露派').is_disabled()
    button('留页 ·').first.evaluate('b=>window.stale=b')
    pick('留页 ·');js('stale.click()');snap('fourth')
    assert stock()['volumes']==1 and stock()['wild3']==1 and stock()['coins']==72 and not button('留页 ·').count()
    d.reload();ready();field(-5.5,27.6);calendar();pick('岁时册')
    assert stock()['volumes']==1 and '本季已留页' in sheet()
    close();js('wv.advance(12)');frame();calendar()
    assert '第 2 年' in d.locator('#bookNote').text_content()
    pick('岁时册');assert stock()['bound']==0 and stock()['volumes']==1
    assert not errors,errors
    print('PASS',gl,'calendar, growth, fish, quotes, fair, replay and new year',flush=True)
    d.close()

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as p:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
        for gl in (False,True):
            play(browser,f'http://127.0.0.1:{server.server_port}/',gl)
        browser.close()
