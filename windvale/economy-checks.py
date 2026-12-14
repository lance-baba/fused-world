"""Commission routes, investments and effects in both renderer modes."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json,os,re,subprocess
from playwright.sync_api import sync_playwright

here=Path(__file__).resolve().parent
root=here.parent/'docs/windvale'
q=json.loads((here/'quality.json').read_text())
tag=q['version'].replace('.','')
flags=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
       '--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-gpu-watchdog']

def play(browser,url,gl):
    d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    errors=[]
    d.on('pageerror',lambda e:errors.append(str(e)))
    d.set_default_timeout(16000)
    js=d.evaluate
    def ready():
        d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
        assert js('window.wv&&!!wv.renderer.isWebGPU')==(not gl),errors
        assert q['version'] in d.title()
    def tap(sel):d.locator(sel).tap()
    def choose(text):
        d.locator('#entries button:visible',has_text=text).first.tap()
    def stand(x,z):
        js('([x,z])=>{wv.place({x,z:z-3.6});wv.frame(.07)}',[x,z])
    def open_page(text):
        if d.locator('#panel').is_visible():tap('#close')
        tap('#bag');tap('#folio button:nth-child(2)');choose(text)
    def show(name):
        if gl:return
        path=root/'views'/f'guild-{name}-{tag}.webp'
        path.parent.mkdir(exist_ok=True)
        subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','94',str(path)],
                       input=d.screenshot(),check=True)
    def board():
        open_page('松帆商会 · 商单与专精')
    def accept(i,special=False):
        card=d.locator('#entries .paper:visible',has_text=tracks[i])
        b=card.locator('xpath=following-sibling::button[2]' if special else 'xpath=following-sibling::button[1]')
        price=int(re.search(r'\d+',b.inner_text())[0])
        b.tap()
        return price
    def act(text):
        d.locator('#action:visible,#extra:visible',has_text=text).first.tap()
    def hand_in(i,price):
        stand(*sites[i])
        cash=js('wv.purse.coins')
        act('交付')
        assert js('wv.purse.coins')==cash+price and not js('wv.purse.guildOrder')
    def invest(i):
        board();choose('专精')
        d.locator('#entries button:visible',has_text='置办'+gear[i]).first.tap()
        tap('#close')
    def rotate():
        js('wv.advance(241);wv.frame(.06)')
    tracks=['园圃','渔业','料理']
    sites=[(-5.4,25.82),(-13.6,7.9),(-16.6,22.2)]
    gear=['改良种盘','软梢竿','温盘台']
    d.goto(url+'?inspect'+('&backend=webgl2' if gl else ''));ready()
    r=js("""async()=>{const {renderer:r}=wv;
      return [r.info.render.calls,r.info.render.triangles+5*(r.grassCount?await r.grassCount():0)]}""")
    assert r==([45,170365] if gl else [43,160950]),r
    # Fixture supplies ingredients and a cabin. All licenses and sales are earned below.
    fixture=dict(schema=1,cabin=1,coins=60,berry=14,q_berry=6,wheat=4,q_wheat=2,
                 loach=2,dace=4,trout=1,mullet=1,jam=3,soup=2,loaf=1,
                 plant0=1,growth0=70,soil0=2,companions0=20)
    js("(data)=>localStorage.setItem('windvale-voyage',JSON.stringify(data))",fixture)
    d.reload();ready();d.set_viewport_size({'width':480,'height':600})
    board();show('market');accept(1);choose('撤单');choose('确认撤单')
    assert js('!wv.purse.guildOrder&&wv.purse.mullet===1&&wv.purse.coins===60')
    price=accept(0)
    assert d.get_by_text('前往松帆驿 · 指路',exact=True).is_visible()
    tap('#close');rotate();d.reload();ready()
    board()
    assert d.locator('.paper:visible h3').inner_text().endswith(str(price)+' 风币')
    tap('#close');hand_in(0,price)
    assert js('wv.purse.berry===10&&wv.purse.q_berry===6')
    board()
    assert d.locator('.paper:visible',has_text='园圃').locator('xpath=following-sibling::p[1]').inner_text()=='今天已交付，次日再接。'
    tap('#close')
    for i in (1,2):
        board();pay=accept(i);tap('#close');hand_in(i,pay)
    stand(*sites[0])
    for i in range(3):invest(i)
    assert js('[wv.purse.guildRank0,wv.purse.guildRank1,wv.purse.guildRank2]')==[1,1,1]
    rotate();board();premium=accept(0,True);show('signed');tap('#close');hand_in(0,premium)
    assert js('wv.purse.berry===6&&wv.purse.q_berry===2')
    board();pay=accept(1);tap('#close');hand_in(1,pay)
    board();accept(2,True);tap('#close');stand(*sites[2])
    stock=js('[wv.purse.jam,wv.purse.loaf,wv.purse.coins]')
    board();choose('交付');assert js('[wv.purse.jam,wv.purse.loaf,wv.purse.coins]')==stock
    choose('撤单');choose('确认撤单');pay=accept(2);tap('#close');hand_in(2,pay)
    rotate()
    for i in range(3):
        board();pay=accept(i);tap('#close');hand_in(i,pay)
    stand(*sites[0]);gear[:]=['轮作选种','弹力线','保温柜']
    for i in range(3):invest(i)
    board();choose('专精');show('license');choose('账簿');show('ledger')
    tap('#close');d.reload();ready()
    assert js("""[0,1,2].every(i=>wv.purse['guildDone'+i]===3&&wv.purse['guildRank'+i]===2)
      &&wv.purse.guildSpend===155&&wv.purse.guildSales>155&&!wv.purse.guildOrder""")
    stand(-7.2,18.7)
    wheat=js('wv.purse.wheat');grade=js('wv.purse.q_wheat')
    act('北畦');choose('收获金麦')
    assert js('[wv.purse.wheat,wv.purse.q_wheat]')==[wheat+7,grade+2]
    open_page('湖畔垂钓');choose('南岸芦湾 · 普通钩')
    assert js("""()=>{wv.action();wv.advance(.25);wv.action();
      for(let i=0;i<500&&wv.trip.phase===2;i++)wv.advance(1/90);
      wv.advance(1.2);if(wv.trip.phase!==3)return false;
      wv.action();wv.action();return Math.abs(wv.trip.tension-.597)<1e-6;
    }""")
    js('wv.jump()');stand(*sites[2]);act('野炊')
    choose('做果酱');choose('两味小馆 ·')
    assert d.locator('#tickets small').all_text_contents()==['14s','15s']
    assert not errors,errors
    print('PASS', 'WebGL2' if gl else 'WebGPU', r,flush=True)
    d.close()

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as s,sync_playwright() as p:
        Thread(target=s.serve_forever,daemon=True).start()
        b=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
        for gl in (False,True):play(b,f'http://127.0.0.1:{s.server_port}/',gl)
        b.close()
