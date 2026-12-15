"""Play three voyages and the northern bell with the actual touch controls."""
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
    load(dict(islandSeed=2346,coins=20,metPets=3,bond=4,along=1,escorts=1,hareKinds=7,hareSprint=1,jobs=1))
    def action(label=''):
        assert d.locator('#action').is_visible() and label in d.locator('#action').text_content(),(label,d.locator('#action').text_content(),errors)
        tap('#action')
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
    def take(j,k):
        go(j);action('取')
        n,t=js('[wv.trip.picked.length,wv.trip.left]')
        assert d.locator('#entries button small').count()==3
        js('wv.frame(.12)')
        assert t==js('wv.trip.left')
        if not n and not j and k==0:
            snap('draw')
            js("window.stale=document.querySelector('#entries button small').parentElement")
        d.locator('#entries button:has(small)').nth(k).tap()
        if not n and not j and k==0:js('window.stale.click()')
        assert js('wv.trip.picked.length')==n+1
    def land(n):
        go('port')
        picked=js('wv.trip.picked')
        js('window.departed=wv.trip;void 0')
        action()
        assert js('!wv.trip&&wv.purse.landings')==n
        before=stock()
        js('window.departed.act()')
        assert stock()==before
        print('landed',n,picked,d.locator('#bookNote').text_content(),flush=True)
    js('wv.place({x:-13.6,z:4.3});wv.advance(.1);wv.frame(.04)')
    action('出航')
    names=['白沙东湾','暮松西岭','落星北岬']
    for i in range(3):
        if i:pick('轻雾 46')
        assert js('wv.trip.course')==i
        action('换航路')
        if not i:snap('fork')
        pick(names[i])
        js('wv.orbit(.53,.26);wv.frame(.08)')
        if not i:snap('wind')
        if i==0:
            take(0,0);take(1,0)
        if i==1:
            take(2,1);go('shelter');tap('#extra');take(3,1)
            js('wv.advance(.36);wv.frame(.08)');action('航图')
            assert d.locator('#entries canvas').count()==1
            snap('chart');pick('返航旗')
        if i==2:
            take(0,2);take(2,2);go('side');action()
            snap('wreck')
            pick('返航加' if button('返航加').count() else '代送')
            go(4);action('取')
        land(i+1)
        assert stock()['seaSeals']==(2<<i)-1
        assert stock()['coins']==[48,86,233][i]
    snap('home')
    assert stock()['vaults']==1 and stock()['seaPrints'].bit_count()==6
    pick('浓雾 22');action('换航路');pick('落星北岬')
    take(4,1);go('bell')
    js('wv.orbit(1.4,.27);wv.frame(.05)')
    assert js('wv.traveller.mesh.visible')
    js('wv.advance(3.05);wv.orbit(-1.83,.245);wv.frame(.14);wv.frame(.14)')
    snap('bell')
    js("""()=>{
      for(let i=0;i<120;i++){
        const m=document.querySelector('#meter').style.background;
        const p=parseFloat(m.match(/(?:white|rgb\\(255, 255, 255\\)|#fff) ([.0-9]+)/)?.[1]);
        if(p>38&&p<62)return;
        wv.advance(.02)
      }
      throw Error('bell timing');
    }""")
    action('鸣钟')
    land(4)
    assert stock()['northBells']==1 and stock()['gem2']==1
    d.reload();ready()
    assert stock()['seaSeals']==7 and stock()['northBells']==1
    def embark():
        close()
        js('wv.place({x:-13.6,z:4.3});wv.advance(.1);wv.frame(.03)')
        action('出航')
    load(dict(islandSeed=21,landings=2,haul=35,coins=120,wood=47))
    embark()
    assert js('wv.trip.course===2&&wv.purse.haul===35&&!wv.purse.seaSeals')
    go(0);action('取');close()
    action('选风印');d.locator('#entries button:has(small)').nth(1).tap()
    go(2);action('换入')
    d.locator('#entries button:has(small)').nth(2).tap()
    assert js("wv.trip.goods.join()==='amber'&&wv.trip.picked.length===2")
    js('wv.advance(78)')
    assert js('!wv.trip&&!wv.purse.amber&&!wv.purse.pearl&&wv.purse.sand===1&&wv.purse.landings===2&&!wv.purse.seaPrints')
    assert '打捞晶砂' in d.locator('#bookNote').text_content()
    pick('轻雾 46')
    assert js('!wv.trip&&wv.purse.voyages===1&&wv.purse.coins===120')
    load(dict(islandSeed=17))
    embark();go(0);action('取')
    pick('结束本次活动')
    assert js('!wv.trip&&!wv.purse.sand&&!wv.purse.pearl&&!wv.purse.seaPrints')
    embark();go(2);action('取')
    d.reload();ready()
    assert js('!wv.trip&&!wv.purse.amber&&!wv.purse.landings&&!wv.purse.seaPrints')
    print('PASS legacy, swap, timeout, full bag, leave, reload',flush=True)
    assert not errors,errors
    print('PASS', 'WebGL2' if gl else 'WebGPU','three runs, builds, bells and persistent rewards',flush=True)
    d.close()

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as p:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
        for gl in (False,True):
            play(browser,f'http://127.0.0.1:{server.server_port}/',gl)
        browser.close()
