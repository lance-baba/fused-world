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
        if gl:return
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
    calendar();snap('calendar');assert '花种会' in sheet()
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
    load(dict(islandSeed=2346,townTick=4800,dace=2,q_dace=1))
    field(-5.5,27.6);calendar();pick('挂礼 · 银线鲦')
    assert stock()['seed']==1 and stock()['dace']==stock()['q_dace']==1
    pick('日光');close();js('wv.advance(180)');frame()
    assert stock()['sunClock'] and '白昼' in d.locator('#dusk').text_content()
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
