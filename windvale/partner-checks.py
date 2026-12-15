"""Check bonds and field skills on both backends through the shipped controls."""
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
    names=['晴岬','赤陶岭','青岚湖','雾松林']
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
    d.goto(url+'?inspect'+('&backend=webgl2' if gl else ''));ready()
    def visit(name):
        close();tap('#bag');tap('#folio button:nth-child(3)');pick(name)
    def field(x,z,yaw=0):
        close()
        js("""([x,z,yaw])=>{
          wv.place({x,z:z-3.6});wv.orbit(yaw,.21);wv.advance(.13);wv.frame(.05);wv.advance(1.2);wv.frame(.05)
        }""",[x,z,yaw])
    def action(title):d.locator('#action:visible,#extra:visible',has_text=title).first.tap()
    def photo(name,key):
        d.keyboard.press('p')
        for _ in range(16):
            tap('#subject')
            target=d.locator('#subject').text_content()
            if name in target and '换焦' in target:break
        else:raise AssertionError(name)
        snap(key);tap('#leave')
    load(dict(islandSeed=2345,berry=2,q_berry=1,bait=5,bond=4,lessons=3,coins=100,pie=1,grill=1,salt=3))
    visit('蓝哨')
    assert button('给蓝哨').count()==0
    field(-19,35.9,-.45)
    photo('栗团','hare')
    action('给栗团')
    assert js('wv.purse.escorts===1&&wv.purse.berry===1&&wv.purse.q_berry===1')
    assert button('驮货').is_disabled()
    for x,z in [(1.24,49.6),(-1.54,48.1),(1.54,47.2)]:
        field(x,z);action('采集')
    assert js('wv.purse.hareKinds===7&&wv.purse.hareSprint&&wv.purse.wood>=2')
    visit('栗团');pick('驮货')
    for j in [1,2]:
        approach(j);deal('卖1件')
        assert '含栗团运费 3' in d.locator('#bookNote').text_content()
        if j==1:
            deal('卖1件')
            assert '含栗团运费' not in d.locator('#bookNote').text_content()
    field(0,54)
    visit('栗团');pick('培养');pick('分享')
    assert stock()['pie']==0 and '♥♥♥♥♥' in d.locator('.deerCard').text_content()
    pick('换颜色');d.reload();ready()
    assert js('wv.purse.petCoats===1&&wv.purse.lessons===3&&wv.purse.bond===4')
    print('PASS hare, cargo, coat, legacy save',flush=True)
    field(-6,11)
    visit('蓝哨');pick('去找蓝哨')
    js('wv.s.z=9.25;wv.s.y=wv.bed(-6,9.25);wv.orbit(-.45,.21);wv.frame(.05);wv.advance(1.2);wv.frame(.05)')
    assert '给蓝哨' in d.locator('#action').text_content()
    photo('蓝哨','bird')
    js('wv.orbit(-.58,.51);wv.frame(.05)')
    xy=js("(()=>{const p=wv.camera.position.clone().set(-6,wv.bed(-6,8)+1.83,8).project(wv.camera);return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2]})()")
    d.touchscreen.tap(*xy)
    assert button('给蓝哨').count(),xy
    pick('给蓝哨')
    assert js('wv.purse.escorts===1&&wv.purse.metPets===3&&wv.purse.bait===4')
    pick('只带蓝哨')
    field(0,54);visit('蓝哨');pick('培养');pick('分享')
    assert stock()['sharedDish']==3
    def play(code):
        js(r"""code=>{
          const {s,purse:p,frame,advance:tick}=wv,trip=()=>wv.trip,$=id=>document.getElementById(id);
          const ok=(v,t)=>{if(!v)throw Error(t+' '+$('goal').textContent)};
          const act=()=>wv.action(),alt=()=>$('extra').click();
        const meter=()=>parseFloat($('meter').style.background.match(/(?:white|rgb\(255, 255, 255\)|#fff) ([.0-9]+)/)?.[1]);
        const aim=()=>{
          act();
          for(let i=0;i<90&&meter()<parseInt($('bite').textContent.match(/[0-9]+/)[0])-2;i++)tick(1/90);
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
    field(-10,9);action('湖钓')
    play("aim();tick(.49);act();tick(.62);alt();land();alt();wv.jump()")
    assert js('wv.purse.birdStar&&wv.purse.birdFree&&wv.purse.birdCatch')
    visit('蓝哨');pick('护线');pick('栗团');pick('和蓝哨结伴');pick('搭档');snap('team')
    assert stock()['escorts']==3
    field(0,54,2.91)
    js('for(let i=0;i<7;i++)wv.frame(.135)')
    snap('duo')
    field(-10,9);action('湖钓')
    play("act();tick(.46);act();tick(.56);for(let i=0;i<6;i++)frame(.13)")
    snap('cast')
    play("""
      while(trip().phase===2)tick(.05);
      act();let saved=false;
      for(let j=0;j<25&&trip().phase===4;j++){
        act();tick(.152);if($('notice').textContent.includes('蓝哨'))saved=true;
      }
      ok(saved&&trip().phase===5,'guard once');wv.jump();
    """)
    print('PASS bird, duo, guard',flush=True)
    load(dict(islandSeed=2345,metPets=3,escorts=3,hareKinds=7,hareSprint=1,birdCatch=13,birdFree=9))
    field(-10,9);action('湖钓')
    play("aim();tick(.49);act();tick(.62);alt();land();ok(p.catchBox===1,'pair');wv.jump()")
    visit('栗团');pick('回小院')
    assert stock()['escorts']==2
    load(dict(islandSeed=1,bond=4,along=1,metPets=2,birdCatch=13,birdFree=9,berry=1,q_berry=1))
    field(-19,35.9);action('给栗团')
    assert js('wv.purse.berry===1&&wv.purse.metPets===2')
    visit('蓝哨');pick('和小杏结伴')
    field(-10,9);action('湖钓')
    play('aim();tick(.49);act();tick(.62);alt();land();alt();ok(p.bait===1,"release");wv.jump()')
    load(dict(islandSeed=2345,bond=5,along=1,metPets=1,escorts=1,hareKinds=7,hareSprint=1,jobs=1))
    js("""()=>{
      const {s,purse:p,advance,journeyDraw}=wv;
      for(const run of [false,true]){
        const keys=run?['KeyW','ShiftLeft']:['KeyW'];
        const key=t=>keys.forEach(code=>dispatchEvent(new KeyboardEvent(t,{code})));
        wv.place({x:0,z:50.4});journeyDraw(1/30);key('keydown');
        const count=p.truffle;
        for(let j=0;j<180&&s.z>32;j++){
          advance(1/30);journeyDraw(1/30);
          for(const a of [wv.pal,wv.friends[1]])
            if(Math.hypot(a.x-s.x,a.z-s.z)>6)throw Error(a.title+' left behind');
        }
        key('keyup');
        if(s.z>32||p.truffle<=count)throw Error('trail');
      }
    }""")
    assert not errors,errors
    print('PASS', 'WebGL2' if gl else 'WebGPU', 'partners',flush=True)
    d.close()

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as p:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
        for gl in (False,True):
            play(browser,f'http://127.0.0.1:{server.server_port}/',gl)
        browser.close()
