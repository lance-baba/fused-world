"""Season clock, farming and festival regression."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import argparse,json,os,re,subprocess
from playwright.sync_api import sync_playwright

here=Path(__file__).resolve().parent
root=here.parent/'docs/windvale'
version=json.loads((here/'quality.json').read_text())['version']
tag=version.replace('.','')
flags=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
       '--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-gpu-watchdog']

def play(browser,url,gl,only):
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
        if gl or key not in json.loads((here/'quality.json').read_text())['release']['economy']:return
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
    def touch(text):
        print('touch',text,js("[wv.s.x,wv.s.z,document.querySelector('#action').textContent,document.querySelector('#extra').textContent]"),flush=True)
        action(text)
        js('wv.advance(.42);wv.frame(.03)')
        assert not d.locator('#panel').is_visible()
    if only in ('all','calendar'):
        load(dict(cabin=1,sown0=1,ripe0=360,regrow={'0':75,'1':75}))
        js("document.querySelector('#rain').click();wv.frame(2);wv.advance(3)")
        assert stock()['tend0']==1 and stock()['ripe0']==260 and stock()['regrow']['0']<stock()['regrow']['1']
        js("document.querySelector('#clear').click();wv.frame(3);wv.advance(2)")
        assert 850<stock()['rainEnd']-stock()['townTick']<900
        calendar();assert '翡翠鳜' in sheet();close()
        d.reload();ready()
        assert stock()['rainEnd']>stock()['townTick']
        js('wv.advance(92)');calendar();assert '远投找翡翠鳜' not in sheet();close()
        load(dict(townTick=21600,rainEnd=22300,regrow={'0':75,'1':75}))
        js('wv.advance(5)')
        assert stock()['regrow']['0']==stock()['regrow']['1']
        print('PASS rain',gl,flush=True)
    if only in ('all','farm'):
        js("localStorage.setItem('windvale-bay','0')")
        load(dict(cabin=1,wood=3,berry=3,seed=2,florist=2,fame=7,lamp0=4,tree1=2,rootDay1=1,townTick=3000))
        d.goto(url+'?inspect&farm=1'+('&backend=webgl2' if gl else ''));ready()
        with d.expect_navigation(timeout=65000):pick('搬到晴湾')
        ready()
        assert stock()['fame']==7 and stock()['tree1']==2
        print('arrival',js('[wv.s.x,wv.s.z,wv.bed(-77,81),wv.bed(-69,96)]'),flush=True)
        assert js('wv.bed(-77,81)===wv.bed(-69,96)')
        perspective(-76.3,87,-.18,.24)
        def soil(x,z,h):
            a,b=js("""([x,z,h])=>{let v=wv.camera.position.clone().set(x,wv.bed(x,z)+h,z).project(wv.camera);return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2]}""",[x,z,h])
            print('tap',x,z,round(a),round(b),js('p=>document.elementFromPoint(...p)?.tagName',[a,b]),flush=True)
            d.touchscreen.tap(a,b);js('wv.advance(.4)');frame()
            assert not d.locator('#panel').is_visible()
        load(dict(cabin=1,wood=10,annex=1,bond=4,along=1,metPets=3,escorts=2,birdCatch=7,birdFree=3))
        field(-80,86.1);touch('西园')
        assert stock()['bayWorks']==1
        field(-69,88.65);touch('荷塘')
        touch('伙伴开工')
        field(-73,97.02);touch('露台')
        assert stock()['bayWorks']==7 and stock()['shift'] and not stock()['wood']
        d.reload();ready()
        assert stock()['bayWorks']==7 and stock()['annex']==1
        perspective(-73,106.8,3.14159,.43)
        perspective(-73,98,3.14159,.36)
        print('walk',js("""()=>{wv.steer(0,1);wv.advance(2.6);wv.steer(0,0);return [wv.s.x,wv.s.y,wv.s.z,wv.s.swimming]}"""),flush=True)
        assert js("wv.s.z>106&&!wv.s.swimming")
        perspective(-80,86,0,.56)
        soil(-80,85,.3)
        def crew(t):
            js('n=>{for(let i=0;i<n;i++){wv.advance(.06);wv.journeyDraw(.06)}}',t)
            frame()
        crew(85)
        print('duty',js('[wv.purse.sown3,wv.purse.tend3,wv.purse.pollen3,wv.pal?.x,wv.pal?.z,wv.purse.escorts]'),flush=True)
        assert stock()['tend3']==stock()['pollen3']==1

        js('wv.advance(40)');frame()
        perspective(-78.4,89.6,-.35,.42)
        field(-69,88.65);touch('伙伴收工')
        assert not stock()['shift']
        load(dict(cabin=1,bayWorks=7,shift=1,sown3=1,tend3=1,pollen3=1,metPets=1,escorts=1))
        field(-80,86);crew(65)
        assert stock()['bud0']==stock()['q_bud0']==2 and not stock()['sown3']
        print('PASS crew',gl,flush=True)
        for i,k in enumerate(['first','second','third','fourth']):
            load(dict(cabin=1,harvests=[0,1,12,50][i],goldFish=[0,1,15,1023][i],fame=[0,1,10,30][i],fairBook=[0,1,3,15][i],volumes=i))
            perspective(-77,87.1,0,.13)
            chapter('风铃小屋');pick('群岛人生')
            assert str(i*5)+'/15' in d.locator('#bookTitle').text_content()
        load(dict(cabin=1,wood=3,berry=3,seed=2,florist=2,fame=7,lamp0=4,tree1=2,rootDay1=1,townTick=3000))
        perspective(-71.2,81.24,0,.57)
        d.mouse.move(195,430);d.mouse.down();d.mouse.move(235,430);d.mouse.up()
        assert not stock()['plant0']
        js('wv.orbit(0,.57);wv.frame(.05)')
        soil(-71.2,80,.14)
        assert stock()['plant0']==1 and not stock()['plant1']
        soil(-71.2,80,.21)
        assert stock()['watered0']
        js('wv.advance(10)');frame()
        js('wv.advance(65)');frame()
        soil(-71.2,80,.52)
        assert stock()['wheat']==3 and stock()['seed']==1
        soil(-69.74,80,.44)
        assert stock()['tree0']==1 and stock()['wood']==2
        perspective(-69.74,84,0,.35)
        soil(-69.74,82.6,1.48)
        assert stock()['berry']>=5
        for i in range(3):
            x=-76.7+2.55*i
            perspective(x,97.22,0,.52)
            soil(x,96,.32)
            assert stock()['sown'+str(i)]
            soil(x,96,.32)
            assert stock()['tend'+str(i)]
        js('wv.advance(39)');frame()
        perspective(-75.85,97.32,1.17,.44)
        perspective(-76.7,97.22,0,.52);soil(-76.7,96,.35)
        assert stock()['bud0']==2
        d.goto(url+'?inspect&farm=1'+('&backend=webgl2' if gl else ''));ready()
        with d.expect_navigation(timeout=65000):pick('搬回风车村')
        ready()
        assert stock()['bud0']==2 and stock()['fame']==7 and stock()['tree0']==1 and stock()['lamp0']==4
        assert js('wv.s.x===-13')
        d.goto(url+'?inspect'+('&backend=webgl2' if gl else ''));ready()
        print('PASS bay',gl,flush=True)
        load(dict(cabin=1,wood=4,coins=12))
        for i,name in enumerate(['春萝','草莓','雏菊']):
            field(-12.7+i*2.55,34.86)
            touch('种'+name)
            touch('浇水')
        js('wv.advance(38)');frame()

        for i,name in enumerate(['春萝','草莓','雏菊']):
            field(-12.7+i*2.55,34.86)
            touch('收★'+name)
            assert stock()['bud'+str(i*4)]==2 and stock()['q_bud'+str(i*4)]==1
        field(-5.62,34)
        def sell(label):
            touch(label)
            js('wv.advance(4)');frame()
        touch('13币')
        js('wv.advance(1.5)');frame()
        js('wv.advance(2.8)');frame()
        assert stock()['coins']==25 and stock()['bud4']==1 and stock()['q_bud4']==0
        sell('6币')
        assert stock()['fame']==3
        field(-4.7,35);touch("搭遮阳棚");field(-5.62,34)
        assert stock()['florist']==1
        sell('14币')
        assert stock()['bud0']==2 and stock()['coins']==31 and not stock()['offer']
        for label in ['10币','7币','10币','7币']:sell(label)
        assert stock()['fame']==7 and stock()['coins']==65
        field(-4.7,35);touch("建村口花廊")
        d.reload();ready()
        assert stock()['florist']==2 and stock()['fame']==7 and not stock()['wood']
        field(-5.4,25.8)
        load(dict(cabin=1,townTick=7100))
        field(-12.7,34.86);touch('种春萝');js('wv.advance(37)');frame()
        touch('收春萝');touch('种卷心菜')
        assert stock()['sown0']==2 and stock()['bud0']==2
        print('PASS market',gl,flush=True)
        load(dict(cabin=1,seed=2,wood=2,berry=2,townTick=1950))
        field(-7.2,18.95)
        touch('播金麦');touch('浇水')
        assert stock()['watered0'] and stock()['growth0']>=13
        touch('除草')
        assert stock()['trim0']
        js('wv.advance(72)');frame()
        touch('收金麦')
        js('wv.s.x+=.5;wv.frame(.05)')
        assert js("wv.s.gesture?.kind==='grain'")
        assert stock()['wheat']==2 and stock()['q_wheat']==2
        field(-5.2,18)
        touch('栽下夏蜜')
        js('wv.advance(241)');frame()
        touch('采红果')
        berries=stock()['berry']
        assert berries>=4
        field(-5.28,19.3)
        touch('熬果酱');touch('烤面包')
        assert stock()['jam']==stock()['loaf']==1 and stock()['berry']==berries-2 and not stock()['wheat']
        print('PASS field',gl,flush=True)
        load(dict(cabin=1,townTick=1950))
        for i,name in enumerate('鸡牛羊'):
            field(-13+3*i,30.42,0)

            touch('领养'+name)

            assert stock()['born'+str(i)]==1
        js('wv.advance(46)');frame()
        d.reload();ready()
        for i,name in enumerate('鸡牛羊'):
            field(-13+3*i,30.42,0)
            touch('轻抚'+name)
            js('wv.advance(1.4)');frame()

            touch(['捡蛋','挤奶','剪毛'][i])
            assert stock()[['egg','milk','wool'][i]]==1
        field(-4,30.4)
        touch('纺毛线')
        js('wv.advance(1.2)');frame()
        touch('烤蛋奶糕')
        assert stock()['yarn']==stock()['cake']==1 and not any(stock()[k] for k in ['wool','milk','egg'])
        d.reload();ready()
        assert stock()['yield1']==2 and stock()['fond1']==2 and stock()['cake']==1
        field(-10,30.42)
        assert not d.locator('#action:visible,#extra:visible',has_text='挤奶').count()
        js('wv.advance(241)');frame()
        touch('轻抚牛');js('wv.advance(1.5)');frame();touch('挤奶')
        assert stock()['milk']==2 and stock()['fond1']==3
        print('PASS pasture',gl,flush=True)
        load(dict(islandSeed=2346,cabin=1,wood=4,berry=2,townTick=2290))
        field(-7.2,18);action('北畦');pick('果园与加工');snap('calendar')
        pick('栽下夏蜜');pick('修枝')
        assert stock()['tree0']==1 and not button('采红果').count()
        field(-7.2,20.6);action('南畦');pick('果园与加工');pick('栽下秋霞')
        assert stock()['tree1']==2 and not stock()['berry']
        close();js('wv.advance(12)');frame()
        field(-7.2,18);action('北畦');pick('果园与加工');snap('calendar')
        button('采红果').evaluate('b=>window.oldFruit=b')
        pick('采红果');js('oldFruit.click()')
        assert stock()['berry']==stock()['q_berry']==2 and stock()['harvests']==1 and not button('采红果').count()
        pick('加工 · 红果');assert stock()['q_jam']==1 and stock()['berry']==0
        pick('嫁接秋霞');snap('calendar')
        d.reload();ready();field(-7.2,18);action('北畦');pick('果园与加工')
        assert stock()['tree0']==2 and stock()['rootDay0']==1 and not button('采红果').count()
        load(dict(cabin=1,tree0=1,tree1=2,rootDay0=1,rootDay1=1,townTick=36000,plant0=1,growth0=70,plant1=2,growth1=70))
        perspective(-6.6,19.4,1.35,.35);snap('calendar')
        field(-7.2,18);action('北畦');pick('果园与加工')
        assert button('采红果 ×6').count()
        field(-5.74,18);touch('采红果')
        assert stock()['berry']==6 and stock()['harvests']==1
    if only in ('all','calendar'):
        load(dict(islandSeed=2346,cabin=1,plant0=1,plant1=2))
        js('wv.advance(5.2)');frame()
        assert stock()['growth1']==stock()['growth0']+1,stock()['growth1']
        calendar();snap('calendar');assert '花种会' in sheet()
        tick=stock()['townTick']
        pick('全年');snap('calendar')
        assert all(n in sheet() for n in ['花种会','听潮夜','麦穗节','围炉祭'])
        pick('岁时册');assert stock()['townTick']==tick and stock()['bound']==0
        assert js("document.querySelector('#entries').scrollWidth<=document.querySelector('#entries').clientWidth+1")
        load(dict(islandSeed=2346,townTick=7200))
        calendar();pick('查看水情');assert '外海沙滩鱼汛' in sheet();snap('fish')
        load(dict(islandSeed=2346,townTick=14400))
        calendar();pick('异地售');assert '陶壶每件多 2' in sheet();snap('prices')
        for i,k in enumerate(['first','second','third','fourth']):
            load(dict(townTick=6200+i*7200))
            start=stock()['coins']
            for j,name in enumerate(['摘花 扎束 开市','拾贝 装筒 放烟花','割麦 捆麦 摆宴','团雪 堆雪人 点雪灯'][i].split()):
                perspective(-9+4*j,29.5,0,.06)
                touch(name)
                assert stock()['parade']==12*(i+1)+j+1
            assert stock()['coins']==start+8
            js('wv.advance(.56);wv.frame(.06)')
        d.reload();ready();assert stock()['parade']==51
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
        field(-5.5,27.6);calendar();pick('岁时册');snap('calendar')
        assert button('留页 · 松露派').is_disabled()
        button('留页 ·').first.evaluate('b=>window.stale=b')
        pick('留页 ·');js('stale.click()');snap('calendar')
        assert stock()['volumes']==1 and stock()['wild3']==1 and stock()['coins']==72 and not button('留页 ·').count()
        d.reload();ready();field(-5.5,27.6);calendar();pick('岁时册')
        assert stock()['volumes']==1 and '本季已留页' in sheet()
        close();js('wv.advance(12)');frame();calendar()
        assert '第 2 年' in d.locator('#bookNote').text_content()
        pick('岁时册');assert stock()['bound']==0 and stock()['volumes']==1
    if only in ('all','furniture'):
        def deckView(x=-85.5,z=105.5):
            js("""([x,z])=>{wv.place({x,z:z-3.6});wv.s.y=4.64;wv.orbit(0,.73);wv.frame(.2);wv.frame(.2)}""",[x,z])
        def deckPick(title):
            node=d.locator('#streetLine button',has_text=title)
            assert node.count()==1,(title,js("document.querySelector('#streetLine')?.innerText"))
            node.tap()
            frame()
        def board(x,z,h=0):
            a,b=js("""([x,z,h])=>{const p=wv.camera.position.clone().set(x,4.64+h,z).project(wv.camera);
              return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2]}""",[x,z,h])
            assert js('p=>document.elementFromPoint(...p)?.tagName',[a,b])=='CANVAS',(a,b)
            d.touchscreen.tap(a,b);frame()
        def code(x,z,k,r=0):
            return int(2*(x+92))+(int(2*(z-98))<<6)+(r<<11)+((k+1)<<13)
        js("localStorage.setItem('windvale-bay','1')")
        load(dict(cabin=1,wood=2,sand=1))
        deckView();touch('布置');deckPick('铃 ·')
        assert '三桌' in d.locator('#streetLine').inner_text()
        deckPick('花箱')
        d.mouse.move(168,432);d.mouse.down();d.mouse.move(205,424);d.mouse.up();frame()
        assert not d.locator('#streetLine button',has_text='搭建').count()
        js("wv.orbit(0,.73);wv.frame(.1)")
        board(-85.5,103.5)
        assert not stock()['deck0'] and stock()['wood']==2
        deckPick('取消');deckPick('船灯');board(-85.5,103.5);deckPick('搭建')
        assert stock()['deck0']==code(-85.5,103.5,3) and stock()['wood']==1
        assert not js("document.querySelector('#panel').getClientRects().length")
        deckPick('矮篱');board(-85.5,103.5)
        assert '已有摆设' in d.locator('#streetLine').inner_text()
        deckPick('取消');board(-85.5,103.5,.9);deckPick('旋转');board(-85,104);deckPick('放好')
        assert stock()['deck0']==code(-85,104,3,1) and stock()['wood']==1
        deckPick('完成');board(-85,104,.88)
        assert stock()['deck0']==code(-85,104,3,1)+65536
        d.reload();ready();deckView()
        assert stock()['deck0']==code(-85,104,3,1)+65536
        js("wv.purse.wood=47")
        touch('布置');board(-85,104,.9);deckPick('回收')
        assert stock()['deck0'] and stock()['wood']==47
        js("wv.purse.wood=1")
        deckPick('回收')
        assert not stock()['deck0'] and stock()['wood']==2
        deckPick('石径');board(-85.5,103.5);deckPick('搭建')
        assert not stock()['sand'] and stock()['deck0']==code(-85.5,103.5,0)
        deckPick('矮篱');board(-85,104.5)
        js('wv.place({x:0,z:50});wv.advance(.25);wv.frame(.2)')
        assert not d.locator('#streetLine').count() and not stock()['deck1']
        print('PASS deck, preview, move, lamp, full pack, refund, exit',gl,flush=True)
        # Seed a late save, then build its bell through the touch controls.
        layout=[(-85.5,z,0) for z in range(100,109)]+[(-86.5,z,1,1) for z in (101,102,103,105,106)]
        layout+=[(-84.5,z,2) for z in (103,104,108)]+[(-86.5,z,3) for z in (100,107,108)]
        layout+=[(-65,z,0) for z in range(101,107)]+[(-64,104,3),(-64,103,2),(-63,103,1),(-62,103,2)]
        save={f'deck{i}':code(*p) for i,p in enumerate(layout)}
        load(dict(cabin=1,bayTables=3,eastPier=1,wood=2,seat=1,bayWorks=7,
                  rowKind0=2,rowKind1=1,rowKind2=3,rowKind3=3,rowKind4=2,rowKind5=1,**save))
        deckView();touch('布置');deckPick('潮音铃');board(-86.5,104);deckPick('搭建')
        deckPick('完成');touch('敲潮音铃')
        assert js('wv.s.ring>0') and stock()['wood']==1
        print('PASS tide chime',gl,flush=True)
        def settle(t):
            js('t=>{wv.advance(t);wv.frame(.12);wv.frame(.12)}',t)
            assert not errors,errors
        def shoreShot(key,eye,look):
            if gl or key not in json.loads((here/'quality.json').read_text())['release']['economy']:return
            import base64
            data=js("""([eye,look])=>{const c=wv.camera;c.position.set(...eye);c.lookAt(...look);c.updateMatrixWorld();wv.draw();
                      return wv.renderer.domElement.toDataURL().split(',')[1]}""",[eye,look])
            path=root/'views'/f'guild-{key}-{tag}.webp'
            subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','94',str(path)],
                           input=base64.b64decode(data),check=True)
        js("localStorage.setItem('windvale-bay','1')")
        load(dict(cabin=1,berry=3,q_berry=1,wood=2,bond=4,along=1,
                  deck0=code(-86.5,107.5,3),deck1=code(-84.5,104,2),deck2=code(-87.5,107.5,1,1),deck5=code(-85.5,104.5,3)))
        deckView(-85.5,108)
        touch('布置');deckPick('海风椅');board(-85.5,106);deckPick('搭建')
        deckPick('茶桌');board(-84.5,107.5);deckPick('搭建');deckPick('完成')
        assert not stock()['wood'] and stock()['deck3']==code(-85.5,106,5)
        deckView(-85.5,107.5)
        touch('坐下');settle(.85)
        assert js('wv.s.seated&&Math.cos(wv.s.face)<-.99'),js('[wv.s.x,wv.s.z,wv.s.face,wv.s.seated]')
        # Check the normal follow camera before moving to any gallery angle.
        assert js('wv.traveller.mesh.visible&&wv.camera.position.z<104.4')
        shoreShot('first',[-87.4,6.4,103.9],[-85.5,5.59,106.25])
        touch('沏果茶');settle(.54)
        assert stock()['berry']==2 and stock()['q_berry']==1 and stock()['teaColors']==1 and js('wv.s.carry>.7')
        shoreShot('second',[-84.1,6.2,107.68],[-85.33,5.48,106.34])
        lean=js('''()=>{let peak=0;for(let i=0;i<100;i++){
            wv.traveller.pose(wv.s,1/120);peak=Math.max(peak,Math.abs(wv.traveller.body.rotation.x))
        }return peak}''')
        assert lean<.45,lean
        touch('今日茶香')
        assert stock()['berry']==2
        js('for(let i=0;i<40;i++){wv.advance(.08);wv.journeyDraw(.08)};wv.frame(.1)')
        print('pal',js('[wv.pal.x,wv.pal.z,wv.pal.mesh.position.y,wv.pal.fold,wv.pal.mode,wv.s.seated]'),flush=True)
        assert js('wv.pal.fold>.75&&Math.abs(wv.pal.mesh.position.y-4.64)<.2')
        shoreShot('third',[-85.58,5.66,110.33],[-85.20,5.28,107.26])
        js("document.querySelector('#dusk').click();wv.frame(1.2);wv.frame(1)")
        shoreShot('fourth',[-87.54,6.58,103.46],[-85.41,5.5,106.76])
        js("wv.steer(-1);wv.advance(.3);wv.steer(0);wv.frame(.1)")
        assert js('!wv.s.seated&&!wv.s.carry&&!wv.s.swimming')
        d.reload();ready();deckView(-85.5,105)
        touch('坐下');settle(1.42)
        assert js('wv.s.seated&&wv.purse.bayTea===1&&wv.purse.berry===2')
        touch('今日茶香')
        assert stock()['berry']==2
        js('wv.purse.townTick=7200')
        frame();touch('沏果茶');settle(.42)
        assert stock()['teaColors']==3 and stock()['berry']==1
        touch('起身')
        assert js('!wv.s.seated&&!wv.s.carry')
        js('wv.purse.townTick=14400')
        deckView(-85.5,107.5);touch('坐下');settle(.7);touch('沏果茶')
        assert stock()['berry']==stock()['q_berry']==1 and stock()['teaColors']==3
        js('wv.purse.berry=3');touch('沏果茶')
        assert stock()['teaColors']==7
        js('wv.purse.townTick=21600');frame();touch('沏果茶')
        assert stock()['teaColors']==15 and stock()['berry']==1
        # East edge, turned to look out to sea. A jump must release the seat.
        load(dict(cabin=1,eastPier=1,deck0=code(-61,110,5,1)))
        deckView(-61,108.7);touch('坐下');settle(1.55)
        assert js('wv.s.seated&&Math.sin(wv.s.face)>.99&&wv.s.x<-60')
        js('wv.jump();wv.advance(.15);wv.frame(.04)')
        assert js('!wv.s.seated&&wv.s.air&&!wv.s.swimming')
        print('PASS seats, tea, pet, retry, season, grade protection, edge and jump',gl,flush=True)
    def cottage():
        field(-77,84.11)
        action('进屋');frame()
        assert d.locator('#loft').count()
    def key(name):
        b=d.locator('#loft button:visible',has_text=name).first
        assert b.count() and b.is_enabled(),(name,d.locator('#loft').inner_text(),errors)
        b.tap();frame()
    def floor(x,z):
        p=js("""([x,z])=>{
          const v=wv.camera.position.clone().set(x,64,z).project(wv.trip.lens);
          return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2]
        }""",[x,z])
        assert js("p=>document.elementFromPoint(...p)?.id==='loft'",p),(x,z,p)
        d.touchscreen.tap(*p);frame()
    def design():
        def advance(n):
            js("n=>{for(let i=0;i<n;i++)wv.frame(.08)}",n)
        def pose(x,z,r=0):
            return 200000+4*((round(z*10)+91)*243+round(x*10)+121)+r
        def project(x,z):
            return js("""([x,z])=>{
              const v=wv.camera.position.clone().set(x,64,z).project(wv.trip.lens);
              return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2]
            }""",[x,z])
        def full():
            if not d.locator('#loft header button',has_text='近看').count():key('全屋')
        def lift(name,x,z):
            card=d.locator('#loft .plans button',has_text=name).first
            card.scroll_into_view_if_needed()
            box=card.bounding_box()
            a,b=box['x']+box['width']/2,box['y']+30
            cdp=d.context.new_cdp_session(d)
            def move(op,u,v):
                cdp.send('Input.dispatchTouchEvent',dict(type=op,touchPoints=[] if op=='touchEnd' else [dict(x=u,y=v)]))
            move('touchStart',a,b);move('touchMove',a,b-40)
            frame()
            u,v=project(x,z)
            move('touchMove',u,v+30);move('touchEnd',u,v+30);frame()
            cdp.detach()
            assert name in d.locator('#loft footer nav').first.inner_text(),d.locator('#loft').inner_text()
        def info():
            print('designer',d.locator('#loft footer').inner_text()[:105],flush=True)
        load(dict(cabin=1,wood=12,sand=4,berry=2))
        cottage();key('布置');key('隔间')
        lift('双开移门',1.5,-.5);info()
        assert stock()['wood']==12
        key('取消')
        assert not stock()['chair68'] and stock()['wood']==12
        lift('双开移门',1.5,-.5);key('制作并摆放')
        assert stock()['chair68']==pose(1.5,-.5),stock()['chair68']
        for x in [-1.1,4.1]:
            key('杉木隔断');floor(x,-.5);key('制作并摆放')
        assert stock()['chair56']==pose(-1.3,-.5) and stock()['chair57']==pose(4.3,-.5)
        key('墙地');key('鼠尾草');snap('second')
        key('地板');key('白蜡木');snap('third');key('取消')
        assert stock()['decor0']==0
        key('墙地');key('深海蓝');key('地板');key('烟熏橡木');key('铺好本层')
        assert stock()['decor0']==14 and not stock()['decor2']
        key('家什');lift('长书桌',-3,-4);key('制作并摆放')
        assert stock()['chair71']==pose(-3,-4)
        key('青瓷茶盘');floor(-3,-4);info()
        key('制作并摆放')
        assert stock()['chair84']==pose(-3,-4)
        # A second object cannot displace the tea. Select the table by its edge.
        key('旅行书卷');floor(-3,-4)
        assert d.locator('#loft div.turns button').last.is_disabled()
        key('取消');floor(-3.74,-4);info()
        key('旋转');floor(-3,-6);key('放好')
        assert stock()['chair71']==stock()['chair84']==pose(-3,-6,1)
        key('撤回上次摆放')
        assert stock()['chair71']==stock()['chair84']==pose(-3,-4)
        floor(-3.74,-4);key('一起收起')
        assert stock()['chair71']==stock()['chair84']==1
        key('撤回上次摆放')
        assert stock()['chair71']==stock()['chair84']==pose(-3,-4)
        assert stock()['wood']==7
        key('近看');key('漫步')
        advance(6);snap('first')
        full();floor(1.5,-2.8)
        walk=js("""()=>{
          const a=[];
          for(let i=0;i<38;i++){
            wv.frame(.09);
            const w=wv.trip.walker;
            a.push([w.x,w.z,wv.trip.doorSlide])
          }
          return a
        }""")
        assert any(abs(z+.5)<.26 and abs(x-1.5)<.64 and gap>.88 for x,z,gap in walk),walk[::4]
        assert walk[-1][1]<-2.55,walk[-1]
        floor(-3,-4)
        js("()=>{for(let i=0;i<100;i++)wv.trip.advanceRoom(.1)}")
        key('近看');advance(5);snap('fourth')
        assert js('wv.trip.doorSlide<.05')
        key('出屋');d.reload();ready();cottage()
        assert stock()['decor0']==14 and not stock()['decor2']
        assert stock()['chair71']==stock()['chair84']==pose(-3,-4)
        assert stock()['chair68']==pose(1.5,-.5)
        assert stock()['chair56']==pose(-1.3,-.5)
        key('出屋')
        print('PASS card drag, wall snapping, passage, surfaces, table set, undo, reload',gl,flush=True)
    if only in ('all','furniture'):design()
    def dailyLife():
        def advance(n):
            js("n=>{for(let i=0;i<n;i++)wv.trip.advanceRoom(.1);wv.frame(.04)}",n)
        def near(x,z):
            if not d.locator('#loft header button',has_text='近看').count():key('全屋')
            name={-6.6:'衣柜',-6:'灶台',-2:'读书',8:'沐浴'}[x]
            key(name)
            js("""()=>{for(let i=0;i<180&&document.querySelector('#loft p').innerText.includes('正在');i++)wv.trip.advanceRoom(.1);wv.frame(.04)}""")
            assert d.locator('#loft header button',has_text='全屋').count()
            print('near',x,z,js("document.querySelector('#loft footer').innerText"),flush=True)
        def position():return js("[wv.trip.walker.x,wv.trip.walker.z]")
        def info():print('Room render',js("wv.renderer.info.render"),flush=True)
        load(dict(cabin=1,wood=1,dace=1,q_dace=1,bond=4,metPets=3,chair0=40000+4*(109*39+55)))
        cottage()
        info()
        assert d.locator('#loft #knob').is_visible()
        box=d.locator('#pad').bounding_box()
        x=box['x']+box['width']/2;y=box['y']+box['height']/2
        start=position()
        cdp=d.context.new_cdp_session(d)
        for op,j in [('touchStart',0),('touchMove',-38)]:
            cdp.send('Input.dispatchTouchEvent',dict(type=op,touchPoints=[dict(x=x,y=y+j)]))
        advance(6)
        cdp.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
        end=position()
        advance(2)
        assert min(start[0]-end[0],start[1]-end[1])>.6 and position()==end,(start,end,position())
        d.keyboard.down('d');advance(4);d.keyboard.up('d')
        assert position()[0]>end[0]+.5
        near(-6.6,2.4);key('整理')
        if '银线鲦' not in d.locator('#loft p').inner_text():key('下一件')
        key('存整叠')
        assert stock()['q_box_dace']==stock()['box_dace']==1 and stock()['dace']==0
        key('取回');key('关柜')
        assert stock()['dace']==stock()['q_dace']==1 and not stock()['box_dace']
        near(-6,-4);key('鱼汤');advance(12);key('搅拌');advance(11)
        assert stock()['dace']==1
        key('盛出')
        assert stock()['soup']==stock()['q_soup']==1 and not stock()['dace']
        near(-2,-7.6);key('窗边读书');advance(5)
        for _ in range(4):key('翻页')
        assert stock()['pagesRead']==15
        key('合书')
        key('布置');key('做客');key('小杏');key('漫步')
        near(-2,-7.6);key('留给小杏')
        assert stock()['nest0']==35
        near(8,-6.7)
        js('wv.s.energy=.1')
        key('泡澡');advance(51)
        assert js('wv.s.energy>.8')
        d.keyboard.down('s');advance(3);d.keyboard.up('s')
        assert not d.locator('#loft button',has_text='出浴').count()
        key('1 楼');advance(105)
        for level in range(2,5):
            key('上楼');advance(23)
            assert js('wv.trip.level')==level
        key('全屋');info()
        key('布置');key('起居');key('松木茶几');floor(-10,6)
        assert '碰到彩帆床' in d.locator('#loft p').inner_text()
        floor(-10,7.4)
        key('制作并摆放' if not stock()['level4chair0'] else '放好')
        v=stock()['level4chair0']
        assert v>=1000000 and stock()['chair0']<80000
        key('漫步');key('4 楼');advance(35);key('下楼');advance(24)
        assert js('wv.trip.level')==3
        key('出屋')
        assert d.locator('#hud #pad').count()
        d.reload();ready();cottage()
        assert stock()['nest0']==35 and stock()['pagesRead']==15 and stock()['level4chair0']==v and stock()['chair0']==40000+4*(109*39+55)
        # Check the saved preference in the scene, including the walk and rest.
        assert js("""()=>{
          for(let i=0;i<450;i++){
            wv.trip.advanceRoom(.1);
            const p=wv.trip.visitor;
            if(p?.id===0&&p.distance>8&&p.pause>2&&Math.hypot(p.x+2,p.z+7.6)<1.5)return true;
          }
          return false;
        }"""),js("wv.trip.visitor && [wv.trip.visitor.x,wv.trip.visitor.z,wv.trip.visitor.id]")
        key('出屋')
        print('PASS indoor stick, keyboard, bath, recipes, cabinet, reading, stairs, pet and save',gl,flush=True)
    def warmHome():
        def advance(n):
            js("n=>{for(let i=0;i<n;i++)wv.trip.advanceRoom(.1);wv.frame(.06)}",n)
        def approach(name):
            key('全屋');key(name);advance(136)
            print('house',name,d.locator('#loft footer').inner_text(),flush=True)
        load(dict(cabin=1,townTick=123,bond=4,nest0=35))
        cottage()
        approach('读书');key('看窗外');key('回身')
        approach('壁炉');key('生火');key('烤火');advance(6)
        assert stock()['embers']==1
        key('起身');key('熄火')
        assert stock()['embers']==0
        key('生火')
        approach('卧床');key('歇到黄昏');advance(6);key('起身')
        assert stock()['townTick']<600
        key('歇到黄昏');advance(43)
        assert stock()['townTick']==1800
        for _ in range(10):js("wv.frame(.12)")
        key('睡一会儿');key('起身')
        approach('卧床');key('睡到明早');advance(43)
        assert stock()['townTick']==2400 and js("wv.s.energy===1")
        for _ in range(10):js("wv.frame(.12)")
        approach('读书');key('窗边读书');advance(8)
        key('出屋');d.reload();ready();cottage()
        assert stock()['embers']==1 and 2400<=stock()['townTick']<3000
        assert js('''()=>{
          for(let i=0;i<700;i++){
            wv.trip.advanceRoom(.1);
            const p=wv.trip.visitor;
            if(p?.id===0&&p.pause>.5&&Math.hypot(p.x-1,p.z+4)<2)return true;
          }
          return false;
        }'''),'Guest did not reach fire'
        key('出屋')
        # New fittings must yield to existing furniture, even on a first migration.
        old=200000+4*((50+91)*243-90+121)
        load(dict(cabin=1,chair0=old,sunClock=1,townTick=1710))
        cottage()
        assert stock()['chair0']==old and stock()['chair55']==1
        start=stock()['townTick']
        advance(120)
        assert stock()['townTick']>=start+120 and js('wv.uniforms.evening.value>0')
        key('出屋')
        print('PASS hearth, rest, cancellation, dawn and windows',gl,flush=True)
    if only in ('all','furniture'):warmHome();dailyLife()
    if only in ('all','furniture'):
        def old(x,z):return 2+4*((round(z*10)+27)*73+round(x*10)+36)
        load(dict(cabin=1,wood=8,berry=1,annex=1,bond=4,metPets=3,chair0=old(0,.3),chair1=old(-2,.1),
            chair2=old(1.4,-.6),chair3=old(2,-1.6),chair4=old(0,-2.1),chair8=old(-2.5,-1.4)+20000))
        cottage()
        assert d.locator('#loft #pad').is_visible(), 'Indoor movement requires the thumbstick'
        assert js("wv.trip.lens.position.distanceTo(wv.camera.position.clone().set(2.4,65,1.8))<10")
        frame()
        key('布置');frame()
        key('全屋');key('隔间');key('花格屏')
        floor(0,.3)
        assert d.locator('#loft div button').last.is_disabled()
        floor(-4,.5);key('旋转');key('制作并摆放')
        assert stock()['chair10']>=40000 and stock()['wood']==7
        wall=stock()['chair10']
        key('花格屏');key('→');key('放好')
        assert stock()['chair10']==wall+4 and stock()['wood']==7
        key('撤回')
        assert stock()['chair10']==wall
        key('木隔墙');floor(1.6,1.5);key('取消')
        assert stock()['chair12']==0
        key('木隔墙');floor(-2.7,1.6);key('制作并摆放')
        d.locator('#loft .plans button',has_text='木隔墙').nth(1).tap();frame()
        floor(1.9,.5);key('制作并摆放')
        key('起居');key('藤椅');floor(-2.3,2.6);key('制作并摆放')
        key('厨卫');key('备餐台');floor(3.8,-3);key('制作并摆放')
        key('隔间');key('矮书墙');floor(-2,-2.9);key('制作并摆放')
        key('小物');key('果篮');floor(-2,-2.9);key('制作并摆放')
        assert stock()['chair14']==stock()['chair24']>1
        key('隔间');key('矮书墙');assert '搬下来' in d.locator('#loft p').inner_text()
        key('小物');key('陶罐');key('取消')
        frame()
        key('做客');key('小杏')
        key('漫步')
        # A straight line to the lily intersects a partition. The fawn must go around.
        trace=js("""()=>{
          const out=[];
          for(let i=0;i<95;i++){
            if(i%15)wv.trip.advanceRoom(.11);else wv.frame(.11);
            const p=wv.trip.visitor;
            out.push([p.x,p.z,p.face,p.distance,p.pause]);
            if(p.pause>2)break;
          }
          return out
        }""")
        print('Indoor path',gl,trace[0],trace[-1],flush=True)
        assert trace[-1][3]>3 and trace[-1][4]>1.8
        assert all(abs(x-1.9)>1.47 or abs(z-.5)>.63 for x,z,*_ in trace)
        for (x,z,a,u,_),(y,w,b,v,_) in zip(trace,trace[1:]):
            assert abs(a-b)<.43 and 0<=v-u<.12 and abs(((y-x)**2+(w-z)**2)**.5-(v-u))<.001
        frame();frame()
        key('全屋');floor(-2,.1)
        js("for(let i=0;i<45&&document.querySelector('#loft p').innerText.includes('正在');i++)wv.trip.advanceRoom(.14);wv.frame(.03)")
        key('坐下');key('起身')
        key('布置');key('做客')
        for animal in ('栗团','蓝哨'):
            key(animal)
            assert js("wv.trip.visitor.speed>=0")
        key('家事');key('去花房');key('隔间');key('花格屏')
        assert '先去主屋' in d.locator('#loft p').inner_text()
        d.locator('#loft .plans button',has_text='花格屏').nth(1).tap();frame()
        floor(4,1.1);assert '给来客' in d.locator('#loft p').inner_text()
        floor(4,-1.1);key('制作并摆放')
        assert stock()['chair11']>=80000
        key('出屋')
        saved=stock()
        d.reload();ready();cottage()
        for i in [0,1,2,3,4,8,10,11,12,13,14,16,18,24]:
            k='chair'+str(i)
            assert stock()[k]==saved[k]>1,(k,stock()[k],saved[k])
        key('布置');key('小物');key('果篮');key('收起')
        key('隔间');key('矮书墙');key('收起')
        assert stock()['chair24']==stock()['chair14']==1
        key('花格屏');key('收起')
        assert stock()['chair10']==1
        key('家事');key('去花房');key('花格屏');key('放好')
        assert stock()['chair10']>=80000 and stock()['wood']==saved['wood']
        d.set_viewport_size({'width':852,'height':393});frame()
        assert js("Array.from(document.querySelectorAll('#loft header button')).every(b=>b.getBoundingClientRect().right<=innerWidth)")
        key('出屋')
        print('PASS room, walk, guest, both wings, migration, precision and undo',gl,flush=True)
    assert not errors,errors
    print('PASS seasons',gl,only,flush=True)
    d.close()

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--only',choices=('all','calendar','farm','furniture'),default='all')
    only=parser.parse_args().only
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as p:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
        for gl in (False,True):
            play(browser,f'http://127.0.0.1:{server.server_port}/',gl,only)
        browser.close()
