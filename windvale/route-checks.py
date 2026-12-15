"""Exercise the local posts through touch controls and a schema-1 supply save."""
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
    d.set_default_timeout(20000)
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
    def board():
        close();tap('#bag');tap('#folio button:nth-child(2)');pick('松帆商会');pick('群岛商路')
    def snap(key):
        if gl:return
        path=root/'views'/f'guild-{key}-{tag}.webp'
        subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','94',str(path)],
                       input=d.screenshot(),check=True)
    def stock():return js('wv.purse')
    names=['晴岬','赤陶岭','青岚湖','雾松林']
    keys=['salt','pot','catchBox','herbs']
    coords=[(4,18),(57,-27),(-29,9),(-49,-25)]
    def approach(i):
        close()
        js("""([x,z])=>{
          wv.place({x,z:z+.45});wv.orbit(0,.18);
          window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));
          wv.advance(.54);
          window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));
          wv.advance(.09);wv.frame(.05);
        }""",coords[i])
        action=d.locator('#action:visible,#extra:visible',has_text=names[i]+'货栈')
        assert action.count()==1,(i,js('[wv.s.x,wv.s.y,wv.s.z,wv.s.air,wv.s.swimming]'),errors)
        action.tap()
        assert d.locator('.cargoLine:visible').count()>0
    def deal(title):
        cash=stock()['coins']
        amount=int(re.search(r'· (\d+) 币',button(title).inner_text())[1])
        pick(title)
        assert stock()['coins']==cash+(amount if title.startswith('卖') else -amount)
        return amount
    def quote(i,j):
        cell=d.locator('.cargoBoard tr').nth(i+1).locator('td').nth(j+1).text_content()
        return list(map(int,re.findall(r'\d+',cell)))
    d.goto(url+'?inspect'+('&backend=webgl2' if gl else ''));ready()
    opening=js("""async()=>{const r=wv.renderer;return [
      r.info.render.calls,r.info.render.triangles+5*(r.grassCount?await r.grassCount():0)]}""")
    assert opening==([45,170365] if gl else [43,160950]),opening
    board()
    first=stock()
    assert first['islandSeed'] and first['marketDay']==1 and first['coins']==12
    assert not d.locator('.cargoLine:visible').count()
    pick('晴岬 ·')
    assert js('document.querySelector("#dest").textContent')=='晴岬货栈'
    d.reload();ready();board()
    assert first['islandSeed']==stock()['islandSeed']
    for w,h in [(320,568),(852,393),(393,852)]:
        d.set_viewport_size({'width':w,'height':h})
        assert js("""()=>{const a=document.querySelector('#sheetBody');
          return a.scrollWidth<=a.clientWidth+1}"""),(w,h)
    # Fixed seed chooses a clockwise ring of high bids. Earn the stamps through service.
    load(dict(islandSeed=2,coins=100,wood=2,sand=2,berry=2,q_berry=1,dace=1,cabin=1,guildOrder=1,guildDay=1))
    board()
    prices=[[quote(i,j) for j in range(4)] for i in range(4)]
    assert all(prices[i][i][0]<prices[i][(i+1)%4][0] for i in range(4))
    approach(0)
    price,quantity=prices[0][0]
    assert deal('买3件')==3*price+1
    assert stock()['salt']==3 and stock()['marketUse'][0]==3
    pick('用普通晶砂')
    assert stock()['salt']==4 and stock()['sand']==1
    pick('行情')
    assert quote(0,0)==([price+2,quantity-4] if quantity>4 else [])
    close();tap('#bag');pick('海盐');pick('查行情')
    assert d.locator('#bookTitle').inner_text()=='群岛商路' and d.locator('.cargoBoard').is_visible()
    d.reload();ready()
    assert stock()['salt']==4 and stock()['marketUse'][0]==4 and stock()['guildOrder']==1
    approach(1)
    price,left=prices[0][1]
    assert deal('卖3件')==3*price-3
    assert '新商路' in d.locator('#bookNote').inner_text() and '晋升青帆' in d.locator('#bookNote').inner_text()
    assert deal('卖1件')==price-3
    assert '新商路' not in d.locator('#bookNote').inner_text()
    assert stock()['routeMarks']==2 and stock()['salt']==0
    for origin in [1,2,3]:
        pick('用普通')
        assert stock()[keys[origin]]==1
        if origin==3:
            before=stock();pick('用普通')
            assert stock()==before and before['berry']==before['q_berry']==1
        approach((origin+1)%4);deal('卖1件')
    pick('商路志')
    assert d.get_by_text('明日急收',exact=True).is_visible()
    assert stock()['routeMarks'].bit_count()==4
    pick('行情');assert button('行商 · 赤帆').count()==1
    before=stock()
    assert before['coins']==100+before['routeSales']-before['routeSpend']
    close();js('wv.advance(241)');board();pick('行情')
    assert stock()['marketDay']==2 and not any(stock()['marketUse'])
    assert stock()['routeMarks']==before['routeMarks'] and stock()['guildOrder']==1
    assert prices[0][2]!=quote(0,2)
    # A storm at the first quote changes bids only. Later toggles cannot reset them.
    load(dict(islandSeed=2))
    js('wv.uniforms.weather.value.x=1')
    board()
    assert quote(0,1)==[prices[0][1][0]+2,prices[0][1][1]]
    assert quote(1,2)==prices[1][2] and quote(0,0)==prices[0][0]
    close();js('wv.uniforms.weather.value.x=0');board()
    assert stock()['marketSky']==1
    # Once the eighth distinct sale is complete, all four producers offer an extra unit.
    load(dict(islandSeed=2,routeMarks=0x1de & 0x7bde,herbs=1))
    # Seven non-diagonal bits: salt and pottery to every buyer, fish to the cape.
    assert stock()['routeMarks'].bit_count()==7
    approach(0);deal('卖1件');pick('行情')
    assert stock()['routeMarks'].bit_count()==8 and button('行商 · 银帆').count()==1
    assert all(quote(i,i)[1]==prices[i][i][1]+1 for i in range(4))
    # Full inventory, no money: barter still succeeds.
    load(dict(islandSeed=2,sand=48,coins=0))
    approach(0)
    assert button('买1件').is_disabled()
    pick('用普通晶砂')
    assert stock()['sand']==47 and stock()['salt']==1 and stock()['coins']==0
    while button('用普通晶砂').count():pick('用普通晶砂')
    assert stock()['salt']==quantity
    d.reload();ready();approach(0)
    assert not button('买1件').count() and not button('用普通晶砂').count()
    approach(1)
    for _ in range(min(quantity,left)):deal('卖1件')
    assert not button('卖1件').count()
    # The new goods can travel through the existing cabin inventory.
    load(dict(cabin=1,salt=2,coins=30))
    js('wv.place({x:-7,z:14.4});wv.frame(.05)')
    tap('#bag');pick('海盐');pick('管理');pick('存整叠')
    assert stock()['box_salt']==2 and stock()['salt']==0
    pick('打开仓箱');pick('尽量取回')
    assert stock()['box_salt']==0 and stock()['salt']==2
    # An older save with completed contracts gets an island even before opening the log.
    load(dict(guildDone1=20,coins=0))
    assert stock()['islandSeed'] and not stock()['marketDay']
    tap('#bag');tap('#folio button:nth-child(2)');pick('松帆商会');pick('行商 · 赤帆')
    assert '8 声望' in d.locator('#entries').inner_text() and not stock()['marketDay']
    # Old stamps and guild deliveries count without claiming them again.
    load(dict(islandSeed=2,guildDone0=1,guildDone2=1,guildOrder=1,guildDay=1,coins=80))
    board();pick('行商 · 青帆')
    assert '今日 晴岬' in d.locator('#entries').inner_text()
    assert button('买远行包').is_disabled()
    pick('图纸');assert button('购图').is_disabled() and button('购图').count()==1
    pick('指路 · 晴岬')
    assert '岑舟 · 晴岬' in d.locator('#dest').inner_text()
    js('wv.advance(241);wv.frame(.04)')
    assert '岑舟 · 赤陶岭' in d.locator('#dest').inner_text()
    approach(1);pick('拜访行商');pick('买远行包')
    assert stock()['coins']==70 and stock()['bait']==3 and stock()['loaf']==1
    assert button('明日再来').is_disabled()
    pick('图纸');pick('购图');pick('去工坊制作')
    before=stock();pick('制作折叠秤')
    assert before==stock() and before['drafts']==1 and before['fittings']==0
    d.reload();ready();approach(1);pick('拜访行商')
    assert button('明日再来').is_disabled() and stock()['guildOrder']==1
    # Full bag: buying the sample is all or nothing, and so is an incomplete contract.
    load(dict(islandSeed=2,coins=200,routeMarks=0x7bde,wood=48,drafts=4,fittings=4))
    approach(0);pick('拜访行商')
    before=stock();pick('买晴岬精选篮')
    assert before==stock()
    pick('联单');pick('交货 · 64')
    assert before==stock()
    # High standing, no blueprints and no previous claims.
    load(dict(islandSeed=2,coins=210,routeMarks=0x7bde,wood=5,sand=4,pot=5,salt=2,herbs=1,catchBox=4))
    js('wv.place({x:4.44,z:16.65});wv.orbit(-.42,.09);wv.advance(.18);wv.frame(.05)')
    snap('visitor')
    d.locator('#action:visible,#extra:visible',has_text='行商 · 岑舟').tap()
    assert '金帆' in d.locator('#entries').inner_text()
    snap('wares')
    for w,h in [(320,568),(852,393),(393,852)]:
        d.set_viewport_size({'width':w,'height':h})
        for name in ['货样','图纸','联单']:
            pick(name)
            assert js("""()=>{const a=document.querySelector('#sheetBody');
                return a.scrollWidth<=a.clientWidth+1}"""),(w,h,name)
    pick('货样')
    js("""void(window.stale=[...document.querySelectorAll('#entries button')].find(e=>e.textContent.includes('买晴岬精选篮')))""")
    pick('买晴岬精选篮')
    before=stock();js('window.stale.click()')
    assert stock()==before and before['mullet']==before['q_mullet']==1
    pick('买远行包');assert stock()['samples']==3 and stock()['coins']==188
    pick('图纸')
    for title in ['折叠秤','漆封匣','双港货印']:pick('购图 · '+title)
    assert stock()['drafts']==7 and stock()['fittings']==0 and stock()['coins']==86
    pick('去工坊制作折叠秤');snap('plans')
    for title in ['折叠秤','漆封匣','双港货印']:pick('制作'+title)
    assert stock()['fittings']==7 and all(stock()[k]==0 for k in ['wood','sand','herbs','salt'])
    assert stock()['rig']==0 and stock()['pot']==stock()['catchBox']==2
    pick('回到行商');pick('联单');snap('seal')
    js("""void(window.stale=[...document.querySelectorAll('#entries button')].find(e=>e.textContent.includes('交货 · 64')))""")
    pick('交货 · 34');before=stock();js('window.stale.click()')
    assert stock()==before and before['coins']==120 and before['gem0']==1 and before['sealCount']==1
    assert before['pot']==before['catchBox']==0
    d.reload();ready();approach(0);pick('拜访行商');pick('联单')
    assert not button('交货 ·').count() and stock()['fittings']==7
    approach(0)
    assert deal('买3件')==3*prices[0][0][0]
    approach(1)
    assert deal('卖3件')==3*prices[0][1][0]-1
    # All four real stops in one circuit. Both reward branches and the daily reset.
    load(dict(islandSeed=2,routeMarks=0x7bde,coins=0,drafts=4,fittings=4,pot=2,catchBox=2))
    for i in range(4):
        approach(i);pick('拜访行商')
        assert '今日 '+names[i] in d.locator('#entries').inner_text()
        assert '明日 '+names[(i+1)%4] in d.locator('#entries').inner_text()
        pick('联单')
        assert button('交货 · 64').is_enabled()
        if i==0:
            pick('交货 · 64')
            assert stock()['coins']==64 and stock()['sealCount']==1 and not stock()['gem0']
        if i!=3:close();js('wv.advance(241)')
    print('PASS rank, merchant circuit, order tracking, kits, samples, daily and duplicate guards',flush=True)
    assert not errors,errors
    print('PASS', 'WebGL2' if gl else 'WebGPU', 'trade, storage, island seed, 4 ports, supply, demand, day rollover',opening,flush=True)
    d.close()

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as p:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
        for gl in (False,True):
            play(browser,f'http://127.0.0.1:{server.server_port}/',gl)
        browser.close()
