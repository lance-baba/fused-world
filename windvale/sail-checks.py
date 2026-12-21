"""Touch checks for the southern passage. Only the regatta uses an uninterrupted voyage."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json,os,subprocess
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

    shores={1:'pier',4:'canvas',12:'palm',13:'moon',18:'whale',19:'pod',24:'rescue',25:'rain',
            30:'bells',32:'deck',34:'galley',36:'port',37:'post',39:'return'}
    def still(i,c=''):
        js(c+';wv.frame(.03)')
        key=shores.get(i)
        if not gl and key in gallery:
            path=root/'views'/f'guild-{key}-{tag}.webp'
            subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','94',str(path)],
                           input=d.screenshot(),check=True)
    gallery=json.loads((here/'quality.json').read_text())['release']['economy']
    d.goto(url+'?inspect&marine'+('&backend=webgl2' if gl else ''));ready()
    def fresh():
        js('localStorage.clear()')
        d.reload();ready()

    # 0.1.127
    still(1)
    d.locator('#action').tap()
    still(2,"wv.advance(1)")
    assert js('wv.trip.id===-13')
    still(3,"wv.action();wv.advance(3.5)")
    assert js('wv.marine.ship.z>128')
    # 0.1.128
    assert js('Math.abs(wv.marine.ship.roll)>0 && wv.marine.ship.cloth>.9')
    still(4,"wv.orbit(1.9,.13)")
    js('wv.steer(-.7);wv.advance(.38);wv.steer(0)')
    assert js('wv.marine.ship.rudder<-.4&&wv.marine.ship.a<Math.PI-.08')
    print('PASS sailing 128',gl,flush=True)
    still(5,"wv.jump();wv.advance(2);wv.orbit(2.65,.11)")
    still(6,"wv.jump();wv.advance(1.17)")
    assert js("wv.s.swimming && !wv.trip")
    js('wv.action();wv.advance(1)')
    assert js("!wv.s.swimming && wv.trip.id===-13")
    assert not errors,errors
    print('PASS sailing','127',gl,flush=True)

    # 0.1.129
    fresh()
    still(9)
    js('wv.action();wv.advance(1);wv.action();wv.steer(-.6);wv.advance(.98);wv.steer(0);wv.advance(3.9)')
    still(10)
    js('wv.advance(4)')
    still(11)
    assert js('wv.purse.isles&1')
    for i in range(3):
     if i==1:
         still(13,"Object.assign(wv.marine.ship,{x:33,z:133,a:3.42,trim:0,v:0});wv.advance(.1);wv.orbit(3.42,.17)")
         continue
     still(12+i,"{let q=wv.marine.isles["+str(i)+"];Object.assign(wv.marine.ship,{x:q.x-14,z:q.z-14,a:2.32,trim:0,v:0});wv.orbit(2.32,.21)}")
    assert not errors,errors
    print('PASS sailing','129',gl,flush=True)

    # 0.1.130
    fresh()
    js("wv.action();wv.advance(1);wv.action();wv.advance(3.3)")
    js("wv.marine.outlook()");still(19,"wv.s.time=3.72;wv.orbit(2.22,.42)");js("wv.marine.outlook()")
    still(15,"wv.orbit(2.57,.35)")
    still(16,"wv.advance(.52);wv.orbit(2.94,.46)")
    js("let b=wv.marine.ship;wv.s.time=2.75;Object.assign(b,{x:-8,z:141,a:Math.PI,v:0,trim:0});wv.orbit(Math.PI,.09)")
    still(17)
    js('wv.marine.outlook()')
    still(18)
    still(20,"wv.orbit(3.34,.06)")
    print(js('wv.purse.wildSea'))
    assert js('wv.purse.wildSea&3')==3
    assert not errors,errors
    print('PASS sailing','130',gl,flush=True)

    # 0.1.131
    fresh()
    js("wv.action();wv.advance(1)")
    for i in range(3):
     still(21+i,"{let f=wv.marine.fleet["+str(i)+"];Object.assign(wv.marine.ship,{x:f.x-(f===wv.marine.fleet[2]?7:3),z:f.z+(f===wv.marine.fleet[2]?.5:6),a:.2,v:0,trim:0});wv.orbit(.27,.23);wv.advance(.1)}")
     print(js('document.querySelector("#extra").innerText'))
     d.locator('#extra').tap()
     if i==2:still(24,'wv.advance(1);wv.orbit(1.23,.44)');js('wv.advance(2.4)')
    print(js('[wv.purse.seaAid,wv.purse.seaTrades,wv.purse.coins]'))
    assert js('wv.purse.seaAid===1&&wv.purse.seaTrades===1&&wv.purse.coins>25')
    assert not errors,errors
    print('PASS sailing','131',gl,flush=True)

    # 0.1.132
    fresh()
    js('wv.action();wv.advance(1);wv.action();Object.assign(wv.marine.ship,{x:63,z:156,a:1.64});wv.orbit(1.64,.28);for(let i=0;i<9;i++)wv.frame(.35)')
    still(25)
    print(js('wv.marine.storm'))
    assert js('wv.marine.storm>.62')
    js('wv.action();wv.advance(.27)')
    assert js('wv.marine.ship.trim===.5')
    still(26,'wv.marine.outlook()')
    still(27,'wv.action();wv.marine.outlook();Object.assign(wv.marine.ship,{x:45,z:151,v:0});for(let i=0;i<9;i++)wv.frame(.35)')
    assert js('wv.purse.survivedSea===1')
    assert not errors,errors
    print('PASS sailing','132',gl,flush=True)

    # 0.1.133
    fresh()
    def act(m='action'):
     print(js('document.getElementById("'+m+'").innerText'),flush=True)
     d.locator('#'+m).tap()
    def shore(x,z):
     js('wv.place({x:'+str(x)+',z:'+str(z-3.6)+'});wv.advance(.2);wv.orbit(3.14,.2)')
    js("wv.action();wv.advance(1);Object.assign(wv.marine.ship,{x:-68,z:125});wv.frame(.05)")
    act('extra');assert js('wv.purse.bottle===1')
    shore(-51,147.5);still(28);act()
    js('wv.marine.start();wv.advance(.2);wv.action();wv.advance(1);Object.assign(wv.marine.ship,{x:-26,z:136});wv.frame(.05)')
    still(29);act('extra')
    for _ in range(3):
     js('wv.advance(.82);wv.frame(.05)');act('extra')
    assert js('wv.purse.bottle===3')
    shore(22,151);still(30)
    for x in [22,23.3,20.7]:
     shore(x,152);act()
    shore(22,155);act();still(31)
    assert js('wv.purse.bottle===5')
    assert not errors,errors
    print('PASS sailing','133',gl,flush=True)

    # 0.1.134
    fresh()
    js('Object.assign(wv.purse,{along:1,bond:3,coins:52,mullet:1});wv.frame(.05)')
    for j in range(4):
     print(js("document.querySelector('#extra').innerText"))
     d.locator('#extra').tap();js('wv.frame(.05)')
    assert js('wv.purse.rigging===7&&wv.purse.livery===1')
    still(32,'wv.action();wv.advance(1);wv.action();wv.advance(2.7);wv.orbit(2.62,.16)')
    still(33,'wv.jump();wv.orbit(Math.PI,.32);wv.steer(0,1);wv.advance(.87);wv.steer(0)')
    js('wv.action()')
    still(34,'wv.frame(.12);wv.frame(.12)')
    js('wv.advance(3)')
    assert js('wv.purse.galley===1&&wv.purse.mullet===0')
    still(35,"wv.orbit(Math.PI,.21);wv.steer(0,1);wv.advance(.91);wv.steer(0);wv.action();for(let i=0;i<6;i++)wv.frame(.24)")
    js('wv.advance(4.2)')
    assert js('wv.purse.boatNights===1')
    assert not errors,errors
    print('PASS sailing','134',gl,flush=True)

    # 0.1.135
    fresh()
    js("wv.action();wv.advance(1);Object.assign(wv.marine.ship,{x:104.8,z:105,a:Math.PI/2,v:0});wv.orbit(1.57,.2);wv.advance(.11)")
    still(36)
    d.locator('#extra').tap()
    still(37,'wv.advance(1);wv.orbit(1.57,.18);wv.steer(0,1);wv.advance(1.84);wv.steer(0);wv.orbit(3.57,.24);wv.advance(.43)')
    print(js('wv.s.y'))
    assert js("document.querySelector('#action').innerText.includes('装船')")
    d.locator('#action').tap();assert js('wv.purse.hold')
    js("wv.orbit(1.57,.18);wv.steer(0,-1);wv.advance(1.74);wv.steer(0);wv.action();wv.advance(4.2)")
    print(js("wv.marine.savedShip()"))
    d.reload();d.wait_for_function('window.wv',timeout=70000)
    print(js('wv.purse.hold'))
    js("wv.marine.chart();document.querySelector('#entries button.on').click();wv.advance(1)")
    assert js('wv.trip?.id===-13&&wv.marine.ship.x>103&&wv.purse.hold')
    js("for(const i of [1,0]){const p=wv.marine.isles[i];Object.assign(wv.marine.ship,{x:p.x,z:p.z-19});wv.advance(.2)};wv.purse.townTick=2401;wv.marine.start();wv.advance(.1)")
    print(js('[wv.purse.via,document.querySelector("#extra").innerText]'))
    d.locator('#extra').tap()
    assert js('wv.purse.delivered===1&&wv.purse.hold===0')
    assert not errors,errors
    print('PASS sailing','135',gl,flush=True)

    # 0.1.136
    fresh()
    d.locator('#action').tap();js('wv.advance(1);wv.frame(.052)')
    d.locator('#quest').tap()
    assert d.locator('#entries canvas').is_visible()
    d.locator('#teach').tap()
    assert '系缆上岸' in d.locator('#entries').inner_text()
    d.locator('#entries .partitions button',has_text='环岛').tap()
    d.locator('#entries button',has_text='升旗计时').tap()
    trial=js("""()=>{
     const {ship:b}=wv.marine, log=[];
     for(const [x,z] of [[-71,150],[-66,164],[-48,165],[29,170],[72,161],[123,141],[144,111],[150,134],[117,150],[74,162],[32,170],[-48,165],[-68,163],[-72,142],[-73,119]]){
       for(let i=0;i<240;i++){
         const d=Math.hypot(x-b.x,z-b.z);
         if(d<(z===119?2.7:4))break;
         const want=Math.atan2(x-b.x,b.z-z),a=want-b.a;
         const steer=Math.atan2(Math.sin(a),Math.cos(a));
         if(!b.trim&&Math.abs(steer)<.53)wv.action();
         if(Math.abs(steer)>1.23&&b.trim)wv.action();
         wv.steer(Math.max(-1,Math.min(1,steer*1.87-.21*b.rudder)),0);
         wv.advance(.14);
         if(i===239)return {blocked:[x,z],b,log};
       }
       wv.frame(.03);
       log.push([x,z,Math.round(b.x),Math.round(b.z),document.getElementById('goal').innerText]);
     }
     wv.steer(0,0);if(b.trim)wv.action();wv.advance(3);wv.frame(.06);
     return {log,run:wv.purse.regattas,best:wv.purse.voyageBest,b}
    }
    """)
    assert trial.get('run')==1 and 0<trial['best']<1800,trial
    js('wv.advance(2)')
    assert js('wv.purse.isles===7 && wv.purse.ensign>0 && wv.purse.regattas===1 && wv.purse.coins===35')
    print('Voyage',trial['best']/10,flush=True)
    still(39)
    assert not errors,errors
    print('PASS sailing','136',gl,flush=True)
    d.close()

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as p:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
        for gl in (False,True):
            play(browser,f'http://127.0.0.1:{server.server_port}/',gl)
        browser.close()
