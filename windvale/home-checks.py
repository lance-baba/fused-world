"""Place furniture, welcome guests and rebuild the creek on both backends."""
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
    def key(name):
        assert d.locator('#loft').count(),errors
        b=d.locator('#loft button:visible',has_text=name).first
        assert b.count() and b.is_enabled(),(name,d.locator('#loft').inner_text(),errors)
        b.tap();frame()
    def enter():
        field(-13,23);chapter('风铃小屋');pick('进屋');frame()
    def pt(x,z):
        return js("""([x,z])=>{
          const v=wv.camera.position.clone().set(x,64,z).project(wv.trip.lens);
          return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2]
        }""",[x,z])
    def floor(x,z):d.touchscreen.tap(*pt(x,z));frame()
    cdp=d.context.new_cdp_session(d)
    def drag(x,z,u,v):
        for i in range(6):
            a,b=pt(x+(u-x)*i/5,z+(v-z)*i/5)
            cdp.send('Input.dispatchTouchEvent',dict(type='touchMove' if i else 'touchStart',touchPoints=[dict(x=a,y=b)]))
        cdp.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]));frame()
    load(dict(islandSeed=2346,cabin=1,wood=8,coins=30,orders=2,loaf=2,q_loaf=1,jam=2,q_jam=1,townTick=14400,facade=40))
    enter();key('外观');snap('fall');key('家具')
    for name,x,z in [('松木茶几',0,.2),('云绒榻',-2.2,-1.8),('彩帆床',2.3,-1.3)]:
        key(name);floor(x,z);key('制作并摆放')
    key('家事');key('屋内漫步')
    def go(x,z):
        floor(x,z)
        js("()=>{for(let j=0;j<50&&document.querySelector('#loft p').innerText.includes('正在');j++)wv.frame(.19);wv.frame(.2)}")
    floor(-3.7,0);assert '走不到' in d.locator('#loft p').inner_text()
    go(0,.2);key('邀请聚餐');key('聊聊');snap('meal')
    assert stock()['trust1']==stock()['trust2']==stock()['jam']==stock()['q_loaf']==stock()['loaf']==stock()['q_jam']==1
    key('送客');go(-2.2,-1.8);key('坐下');js('wv.s.energy=.2;wv.frame(.25)');assert js('wv.s.energy')>.2;snap('seat');key('起身')
    go(2.3,-1.3);key('睡一会儿');js('wv.frame(.25)');assert js('wv.s.energy')>.34;snap('sleep');key('起身')
    key('返回布置');key('出屋')
    d.reload();ready();enter();key('家事');key('屋内漫步');go(0,.2)
    assert '已经聚过' in d.locator('#loft p').inner_text()
    key('出屋')
    print('PASS walking, seated pose, sleep, meal, grade and reload',flush=True)
    load(dict(islandSeed=2346,cabin=1,wood=8,sand=2,harvests=1))
    enter();key('外观')
    for k in ['屋顶','小径','围栏','花境']:key(k)
    snap('rose');key('撤销');assert stock()['facade']==0
    for k in ['屋顶','小径','围栏','花境']:key(k);key(k)
    key('应用外观');assert stock()['facade']==80
    key('出屋');js("document.querySelector('#dusk').click()")
    field(-13,24);js('wv.frame(1.8)')
    enter();key('外观');snap('night');key('家具')
    for name in ['云绒榻','松木茶几','蜜灯','海风书柜']:
        key(name);key('制作并摆放')
    key('换装');key('家具 · 松木');snap('suite')
    assert stock()['suite']==1
    key('出屋');d.reload();ready()
    assert stock()['facade']==80 and stock()['suite']==1
    print('PASS scale model, apply, dusk, furniture finish and reload',flush=True)
    load(dict(islandSeed=2346,cabin=1,wood=11,sand=6,berry=3,wheat=1,tables=1,harvests=1,lamp0=4))
    field(-13,23);chapter('风铃小屋');pick('布置庭院');pick('自由规划')
    board=d.locator('#yardPlan')
    board.scroll_into_view_if_needed()
    box=board.bounding_box()
    def path(x,z):return dict(x=box['x']+x*box['width'],y=box['y']+z*box['height'])
    d.touchscreen.tap(*path(.5,.4).values());assert button('靠近小屋').is_disabled()
    for i in range(6):
        cdp.send('Input.dispatchTouchEvent',dict(type='touchMove' if i else 'touchStart',touchPoints=[path(.1,.2+i*.06)]))
    cdp.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
    snap('garden');pick('确认位置');button('自由规划').wait_for(timeout=5000)
    assert stock()['yardPin0']==825
    enter()
    for k in ['松木茶几','铃兰盆栽','麦穗烤炉','海风书柜']:
        key(k);key('制作并摆放')
    key('家事');key('清梨');snap('visit');key('收下');key('烤面包')
    assert stock()['loaf']==2 and stock()['seed']==3
    key('家具');key('铃兰盆栽');key('收起');key('家事');key('扩建花房')
    assert stock()['annex']==1
    key('松木茶几');assert '先去主屋' in d.locator('#loft p').inner_text()
    key('铃兰盆栽');floor(0,.35);key('放好')
    key('云绒榻');key('制作并摆放')
    key('蜜灯');key('制作并摆放');snap('annex')
    key('家事');key('育种')
    assert stock()['seed']==6 and stock()['chair2']>20001
    key('出屋');d.reload();ready();enter()
    assert stock()['chair2']>20001 and stock()['yardPin0']==825,stock()['yardPin0']
    key('家事');assert not d.locator('#loft button',has_text='烤面包').count()
    key('去花房');key('铃兰盆栽');key('收起');key('家事');key('回主屋')
    key('铃兰盆栽');key('放好');assert 1<stock()['chair2']<16062
    key('出屋')
    print('PASS garden planning, second room, caller, baking, nursery and moving',flush=True)
    load(dict(islandSeed=2346,cabin=1,seat=2,lamp3=12,crop=61))
    enter();key('风铃琴');assert '来客印' in d.locator('#loft p').inner_text()
    key('松木茶几');key('制作并摆放')
    assert not stock()['chair0'] and '还缺' in d.locator('#loft p').inner_text()
    key('取消');key('出屋')
    assert js('!wv.trip&&wv.purse.seat===2&&wv.purse.lamp3===12&&wv.purse.crop===61')
    load(dict(islandSeed=2346,bond=4,along=1,metPets=3,cabin=1,wood=10,berry=3,sand=6,coins=20,harvests=1,tables=2,orders=2,star=1,landings=1,pearl=1,expertFish=1,amber=1,jam=2,q_jam=1))
    enter();snap('empty')
    runtime=js('wv.s.time')
    for i,name in enumerate(['松木茶几','云绒榻','铃兰盆栽','蜜灯','海风书柜','麦穗烤炉','潮汐鱼缸']):
        key(name)
        if i==1:key('旋转')
        if i==2:
            drag(-2.8,-1.9,0,.3)
            assert '碰到' in d.locator('#loft p').inner_text()
            assert d.locator('#loft div button').last.is_disabled()
            snap('move')
            floor(2.5,1.9);assert '来客' in d.locator('#loft p').inner_text()
            floor(.2,-1.13)
        if i==4:floor(-2.42,-1.93)
        if i==5:floor(1.55,-1.96)
        if i==6:key('旋转')
        key('制作并摆放')
        assert stock()['chair'+str(i)]>1
    assert js('wv.s.time')==runtime
    snap('plans')
    key('做客')
    for i,name in enumerate(['小杏','栗团','蓝哨']):
        key(name);assert stock()['welcomes']==(2<<i)-1
        assert js("wv.renderer.info.render.calls<32")
        if not i:
            snap('tea');key('请吃')
            assert js('wv.purse.jam===1&&wv.purse.q_jam===1&&wv.purse.truffle===1')
        assert not d.locator('#loft button',has_text='请吃').count()
    key('换装');key('星夜');key('家具');key('潮汐鱼缸');key('收起')
    assert stock()['chair6']==1
    key('星环仪');floor(2.57,-.5);key('制作并摆放')
    key('风铃琴');floor(.12,2);key('制作并摆放')
    key('赏景');snap('blue');key('拉近');key('还原')
    before=stock();key('出屋')
    assert js('!wv.trip&&wv.purse.along===1&&wv.purse.escorts===0')
    perspective(-14.2,23.7,.37,.04);snap('porch')
    d.reload();ready();field(-13,22.2);action('进屋');frame()
    assert all(stock()[k]==v for k,v in before.items() if k.startswith('chair') or k in ['welcomes','lining','teaDay','jam','q_jam','truffle'])
    key('松木茶几');floor(-1,2);key('取消')
    assert stock()['chair0']==before['chair0']
    key('星环仪');key('收起');key('潮汐鱼缸');key('放好')
    assert stock()['pearl']==before['pearl'] and stock()['wood']==before['wood']
    d.set_viewport_size(dict(width=852,height=393));frame()
    assert js("Array.from(document.querySelectorAll('#loft button:not([hidden])')).every(b=>b.getBoundingClientRect().bottom<=innerHeight&&b.getBoundingClientRect().right<=innerWidth)")
    key('出屋')
    d.set_viewport_size(dict(width=393,height=852))
    print('PASS room, collision, drag, theme, visitors, storage and reload',flush=True)
    load(dict(islandSeed=2346,spire=2,beams=2,works=2,wood=1,sand=3,pearl=1))
    field(-10,14.4);action('溪口改建');pick('建造溪口渔市')
    assert stock()['quay']==0 and stock()['wood']==1 and stock()['sand']==3
    load(dict(islandSeed=2346,spire=2,beams=2,works=2,wood=2,sand=3,pearl=1,dace=2,q_dace=1))
    field(-10,14.4);action('溪口改建');pick('建造溪口渔市')
    assert stock()['quay']==1 and stock()['wood']==0
    button('售普通银线鲦').evaluate("b=>{window.once=b}")
    pick('售普通银线鲦');js('window.once.click()')
    assert js('wv.purse.dace===1&&wv.purse.q_dace===1&&wv.purse.coins===20')
    perspective(-11.9,16.5,.74,.035);snap('market')
    field(-10,14.4);action('溪口改建');pick('建造引航灯塔')
    assert stock()['quay']==3 and stock()['quayMode']==2 and not button('添灯油').count()
    perspective(-5.7,16.5,-.97,-.09);snap('tower')
    d.reload();ready()
    assert stock()['quayMode']==2
    field(-10,14.4);action('溪口改建');pick('换成溪口渔市');pick('换成引航灯塔')
    assert stock()['quayMode']==2 and not stock()['sand'] and not stock()['pearl']
    close();js('wv.advance(241)');frame();action('溪口改建');pick('添灯油')
    assert stock()['oiled']==1
    assert not errors,errors
    print('PASS', 'WebGL2' if gl else 'WebGPU','two branches, switch, daily limit and ledger',flush=True)
    d.close()

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as p:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
        for gl in (False,True):
            play(browser,f'http://127.0.0.1:{server.server_port}/',gl)
        browser.close()
