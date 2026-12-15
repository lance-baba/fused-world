"""Follow a gold tail from a real shoreline to an expedition meal."""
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
    def action(title):d.locator('#action:visible,#extra:visible',has_text=title).first.tap()
    def play(code):
        js(r"""code=>{
          const {s,purse:p,frame,advance:tick}=wv,trip=()=>wv.trip,$=id=>document.getElementById(id);
          const ok=(v,t)=>{if(!v)throw Error(t+' '+$('goal').textContent)};
          const act=()=>wv.action(),alt=()=>$('extra').click();
        const meter=()=>parseFloat($('meter').style.background.match(/(?:white|rgb\(255, 255, 255\)|#fff) ([.0-9]+)/)?.[1]);
        const aim=()=>{
          act();
          for(let i=0;i<90&&meter()<parseInt($('bite').textContent.match(/[0-9]+/)[0])-1;i++)tick(1/90);
          act();
          for(let j=0;j<70&&trip().phase===2;j++)tick(.075);
          ok(trip().phase===3,'bite');act();
        };
        const land=()=>{
          for(let j=0;j<400&&trip().phase===4;j++){
            if(!$('extra').hidden&&$('extra').textContent.includes('放线'))alt();
            else if(trip().tension<.49)act();
            tick(.06);
          }
          ok(trip().phase===5&&$('goal').textContent.includes('精选'),'land '+$('notice').textContent);
        };
          eval(code);
        }""",code)
    def go(dest):
        js("""where=>{
          const {s,trip}=wv;
          const a=typeof where==='number'?trip.cargo[where]:where==='port'?{x:144,z:-62}:
            where==='bell'?{x:138,z:-79.6}:trip[where];
          for(let i=0;i<140;i++){
            const x=a.x-s.x,z=s.z-a.z;
            if(Math.hypot(x,z)<(where==='bell'?1.84:.83)){wv.advance(.06);wv.frame(.04);return}
            wv.orbit(Math.atan2(x,z),.31);
            window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));
            wv.advance(.08);
            window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));
            if(!wv.trip)break;
          }
          throw Error('path '+[where,s.x,s.z,trip.left]);
        }""",dest)
    def chapter(name):
        close();tap('#bag');tap('#folio button:nth-child(2)');pick(name)
    def save_button(t):button(t).evaluate('b=>{window.old=b}')
    def consume():
        action('换航路')
        save_button('开饭');pick('开饭')
        remaining=js('wv.trip.left')
        js('window.old.click()')
        assert remaining==js('wv.trip.left') and stock()['bento']==0 and not button('开饭').count()
        close()
        return remaining
    load(dict(islandSeed=2346,bond=4,along=1,trout=1,loaf=1,truffle=1))
    chapter('湖畔垂钓');pick('水情')
    assert '霞鳍鳟' in button('南岸').inner_text()
    snap('watch');pick('南岸')
    field(-10,9);action('湖钓')
    play("aim();tick(.49);act();tick(.62);frame(.04)")
    snap('cast')
    play("alt();land();alt();wv.jump()")
    assert js('wv.purse.goldFree===2&&wv.purse.goldFish===2&&wv.purse.bank0===6&&wv.purse.trout===1&&!wv.purse.q_trout'),stock()['goldFree']
    field(-10,9);action('湖钓')
    play("alt();aim();land();wv.jump()")
    assert stock()['bank0']==7 and stock()['goldFish']==2
    field(-10,9);action('湖钓')
    play("aim();tick(.49);act();tick(.62);alt();land();wv.jump()")
    assert stock()['q_trout']==1
    chapter('湖畔垂钓');pick('鱼谱');snap('ledger')
    chapter('群岛生活');pick('远行船饭')
    assert button('果釉海烧').is_disabled() and button('回游羹').is_enabled()
    snap('menu');pick('清波鱼汤');snap('basket')
    save_button('★ 霞鳍鳟');pick('★ 霞鳍鳟');js('window.old.click()')
    assert js('wv.purse.trout===1&&!wv.purse.q_trout&&wv.purse.bento===5')
    d.reload();ready()
    assert stock()['bento']==5
    field(-15.4,23.5);action('野炊');pick('远行船饭');pick('试做')
    for i in range(110):
        heat=js(r'''()=>{if(!wv.trip)return -1;return parseFloat(document.querySelector('#meter').style.background.match(/255, 255, 255\) ([.0-9]+)/)?.[1])}''')
        if heat==-1:break
        if heat<(56 if '入味' in d.locator('#goal').inner_text() else 25):action('添柴')
        js('wv.advance(.19)')
        if i==6:
            js('wv.frame(.09)');snap('fire')
    assert stock()['sear']==2 and stock()['fireMarks']==1
    field(-13.6,7.9);action('出航');action('换航路');snap('feast');close()
    assert stock()['bento']==5
    before=js('wv.trip.left')
    assert consume()==before+12
    d.reload();ready()
    assert not stock()['bento'] and not js('!!wv.trip')
    print('PASS shore, release, mastery, discovery, grades, reload, companion and stale taps',flush=True)
    load(dict(islandSeed=2346,bank0=7,trout=2,q_trout=1))
    chapter('群岛生活');pick('远行船饭');pick('麦香鱼包')
    assert button('霞鳍鳟').is_disabled()
    load(dict(islandSeed=2346,bank0=7,trout=2,q_trout=1,loaf=1))
    chapter('群岛生活');pick('远行船饭');pick('麦香鱼包');pick('霞鳍鳟')
    assert js('wv.purse.bento===2&&wv.purse.trout===1&&wv.purse.q_trout===1&&!wv.purse.loaf')
    pick('去迷雾远征');pick('轻雾 46');assert consume()==46
    go(0);action('取');d.locator('#entries button:has(small)').nth(1).tap()
    def cost(t):return js('t=>{const a=wv.trip.left;wv.advance(t);return a-wv.trip.left}',t)
    assert abs(cost(.5)-.5)<.01
    load(dict(islandSeed=2346,maxmullet=402,released=1,mullet=1,jam=1))
    chapter('迷雾远征');pick('远行船饭');pick('果釉海烧');pick('潮纹鲻')
    assert js('!wv.purse.mullet&&!wv.purse.jam&&wv.purse.bento===3')
    pick('去迷雾远征');pick('轻雾 46');consume();cost(8.1)
    assert abs(cost(1)-.6)<.01
    load(dict(islandSeed=2346,goldFish=2,goldFree=2,trout=1,dace=1,truffle=1))
    chapter('群岛生活');pick('远行船饭');pick('回游羹')
    assert not button('银线鲦').count()
    pick('霞鳍鳟')
    assert stock()['bento']==4 and not stock()['truffle']
    pick('去迷雾远征');pick('轻雾 46');consume()
    for i in range(2):
        go(i);action('取')
        t=js('wv.trip.left')
        d.locator('#entries button:has(small)').nth(0).tap()
        assert js('wv.trip.left')==t+4
    go('port');action('带回')
    assert js('wv.purse.landings===1&&wv.purse.pearl===2&&!wv.purse.bento')
    pick('轻雾 46')
    assert js('wv.trip.left===46')
    load(dict(islandSeed=2346,bento=4))
    field(-15.4,23.5);action('野炊');pick('远行船饭');pick('试做');js('wv.advance(13)')
    assert stock()['bento']==4 and stock()['sear']==1 and not button('试做').count()
    load(dict(islandSeed=2346,townTick=600,metPets=2,escorts=2,bento=3))
    chapter('湖畔垂钓');pick('水情')
    assert '浅滩' in button('南岸').inner_text()
    chapter('迷雾远征');pick('轻雾 46');consume()
    assert abs(cost(9)-9)<.02
    cost(1.1);assert abs(cost(1)-.4)<.01
    load(dict(islandSeed=2346,fireMarks=15,dace=1))
    js("wv.uniforms.weather.value.x=.7")
    chapter('湖畔垂钓');pick('水情')
    assert '翡翠鳜' in button('南岸').inner_text()
    pick('抛竿');pick('远行船饭');pick('清波鱼汤');pick('银线鲦')
    assert stock()['sear']==2 and not button('试做').count()
    pick('去迷雾远征');pick('轻雾 46')
    assert consume()==53
    assert not errors,errors
    print('PASS', 'WebGL2' if gl else 'WebGPU','4 recipes, timing, cargo and delivery',flush=True)
    d.close()

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as p:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
        for gl in (False,True):
            play(browser,f'http://127.0.0.1:{server.server_port}/',gl)
        browser.close()
