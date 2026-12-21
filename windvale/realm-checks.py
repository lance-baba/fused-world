"""All five gates, on foot. Switch branch order, collect regional gifts, play the coda."""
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
    q=json.loads((here/'quality.json').read_text())
    cover=q['release']['economy']
    tag=version.replace('.','')
    caps=q['budget']
    maxima=[0,0]
    def wait(t=.1):
        js('t=>{wv.advance(t);wv.frame(.04)}',t)
    def record():
        if not js('wv.trip?.id===-15'):return
        v=js('wv.renderer.info.render')
        for j,k in enumerate(('calls','triangles')):
            maxima[j]=max(maxima[j],v[k])
            assert maxima[j]<=caps['vault'+k.title()],(key,k,maxima)
    def still(i,yaw=0,pitch=.15):
        js("([x,y])=>{wv.orbit(x,y);wv.frame(.045)}",[yaw,pitch])
        record()
        name=key+str(i)
        if not gl and name in cover:
            path=root/'views'/f'guild-{name}-{tag}.webp'
            subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','94',str(path)],
                           input=d.screenshot(),check=True)
    def walk(x,z):
        # Re-centre the look direction, then walk. Reduce stick pressure
        # as the target approaches to allow the ice shelf to coast to a stop.
        u,v=js("""([x,z])=>{
          const a=wv.trip.a;wv.orbit(0,.25);
          for(let j=0;j<360;j++){
            const dx=x-a.x,dz=a.z-z,d=Math.hypot(dx,dz);
            if(d<.092&&a.motion<.105)break;
            const m=Math.max(d,x>8&&wv.s.z< -140?3:.47);
            wv.steer(dx/m,dz/m);wv.advance(.055);
          }
          wv.steer(0);wv.frame(.06);return [a.x,a.z]
        }""",[x,z])
        record()
        assert abs(u-x)<.16 and abs(v-z)<.16,(key,(x,z),(u,v))
    def tap(word,t=1.45):
        btn=d.locator('#action:visible,#extra:visible').filter(has_text=word).first
        assert btn.is_visible(),(key,word,d.locator('#action').text_content(),errors)
        btn.tap()
        wait(t)
        record()
    def flag(n):
        return js("k=>wv.purse[k+'Seal']",key)&n==n
    def visit(key,offline=False):
        d.goto(url+('windvale-all-'+version+'.html' if offline else '')+'?inspect&ruin='+key+('&backend=webgl2' if gl else ''))
        ready()
        d.wait_for_function('!!window.windvaleRealms')
        js('wv.frame(.06)')
        assert not js('wv.trip')
    def west():
        if key=='grove':
            walk(-16,-.7+1.25);tap('接一捧')
            walk(-16,3.55);tap('浇灌');wait(2)
            still(2,2.64,.19)
        if key=='kiln':
            walk(-17,-4.72);tap('拍打')
            if not flag(1):tap('拍打')
            still(2,-.71,.26)
        if key=='ice':
            walk(-16.84,0);tap('推移')
            walk(-17,1.16);walk(-19.72,1.16);tap('推移')
            still(2,-.37,.23)
            walk(-17,1);walk(-16.4,0)
        if key=='lake':
            walk(-15,1.64);tap('招呼')
            walk(-15,6.61);wait(.94)
            still(2,2.45,.17)
        if key=='stars':
            walk(-21.96,.52);tap('内环')
            walk(-18.04,.52)
            for _ in range(3):tap('外环')
            still(2,-.3,-.22)
        assert flag(1),key
    def east():
        if key=='grove':
            walk(14,-2.18);tap('左花轮')
            walk(18,-2.18);tap('右花轮')
        if key=='kiln':
            walk(14.39,4.41);tap('鼓风')
            walk(19.61,4.41);wait(1.78)
            tap('合上')
        if key=='ice':
            for x,z in [(18,-3.14),(21.43,0),(18,3.14),(15.21,0)]:walk(x,z)
        if key=='lake':
            walk(15,-2.48);tap('听海螺');wait(3.78)
            for j in [0,2,0,1]:
                walk(15+2.98*(j-1),-4.82);tap('回应')
        if key=='stars':
            for x,z in [(20,-.96),(22.92,3.32),(17.08,3.32)]:
                walk(x,z)
                d.locator('#jump').tap()
                wait(1.52)
        assert flag(2),key
    # Restore a completed 141 moon-vault save. Its actual entrance and
    # melody are exercised in moon-checks.py, separately on each backend.
    d.goto(url+'?inspect'+('&backend=webgl2' if gl else ''));ready()
    js("localStorage.setItem('windvale-voyage',JSON.stringify({schema:1,tideSeals:63,tideSongs:1,tideDay:1,moonArt:1}))")
    for key,x,z in [('grove',16,2),('kiln',17,-4),('ice',18,0),('lake',15,4),('stars',20,-2)]:
        print('gate',gl,key,flush=True)
        visit(key,gl)
        assert js('wv.purse.tideSeals===63&&wv.purse.moonArt===1')
        still(0,0,.27 if key=='ice' else .14)
        tap('进入')
        assert js('wv.trip.id===-15')
        d.locator('#bag').tap()
        assert d.locator('#notice').is_visible()
        wait(3.27);still(1,0,.024)
        walk(0,0)
        for wing in ((east,west) if gl else (west,east)):
            sign=1 if wing==east else -1
            center=sign*(x-1.55 if key=='ice' and sign<0 else x)
            walk(center,-sign*z)
            wing()
            walk(center,-sign*z)
            if (key in ('grove','lake'))==(sign<0):
                walk(center+sign*2.98,-sign*z)
                tap('轻唤')
                assert flag(8)
                walk(center-sign*1.17,-sign*z)
                walk(center-sign*1.17,12.56-sign*z)
                tap('回家')
                assert flag(16)
                walk(center-sign*1.17,-sign*z)
                walk(center,-sign*z)
            walk(0,0)
        assert flag(3)
        walk(0,-16.79)
        tap('唤醒')
        assert flag(7)
        if key=='stars':
            assert js('!wv.purse.lastChord')
            tap('奏响归风',3.67)
            assert js('wv.purse.lastChord===1')
            walk(0,-10.12)
            still(3,0,-.37)
            wait(6.5)
        else:
            walk(0,-9.94);wait(2.26)
            still(3,.14,-.34)
        d.locator('#quest').tap()
        assert js('!wv.trip&&wv.traveller.mesh.parent===wv.scene')
        assert not errors,errors
        if key=='lake':
            # Exit, back away, and revisit the old fish grotto. Only the
            # four standard lake batches may remain in the diving layer.
            assert js("""()=>{
              const count=()=>wv.scene.children.filter(m=>m.layers.mask===16).length;
              wv.frame(.05);const near=count();
              wv.place({x:4,z:-25.6});wv.frame(.04);
              if(!wv.s.diving)wv.jump();
              wv.advance(2);wv.frame(.05);
              return wv.s.depth>0&&count()===4&&near===5;
            }""")
        print('PASS',key,gl,maxima,flush=True)
    assert js('wv.purse.lastChord===1')
    # Interruption, changed flower-wheel targets and one redemption per day.
    key='grove'
    for n in [1,2]:
        js("wv.purse.townTick+=2400;wv.moonVault.travelTo('grove');wv.frame(.1)")
        tap('进入')
        walk(0,0);walk(-16,2)
        for j in range(2):
            walk(-16,.55)
            if n==1 and not j:
                tap('接一捧',.18)
                d.locator('#quest').tap()
                assert js('wv.purse.groveCount===1')
                wait(.1);tap('进入')
                walk(0,0);walk(-16,2);walk(-16,.55)
            tap('接一捧');walk(-16,3.55);tap('浇灌')
        walk(-16,2);walk(0,0);walk(16,-2);walk(14,-2.18)
        for _ in range(1+n):tap('左花轮')
        walk(18,-2.18)
        for _ in range((1+n)%4):tap('右花轮')
        walk(16,-2);walk(0,0);wait(1.5);walk(0,-16.79)
        before=js('wv.purse.coins')
        tap('收下回响');tap('聆听余音')
        assert js('wv.purse.coins')==before+5
        d.locator('#quest').tap()
        assert js('wv.purse.groveCount')==n+1
    d.reload();ready()
    assert js('wv.purse.lastChord===1&&wv.purse.groveCount===3&&wv.purse.lakeSeal===31')
    assert not errors,errors
    print('PASS 1.0 encore, companions, three days and save',gl,maxima,flush=True)
    d.close()
if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as p:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
        for gl in (False,True):
            play(browser,f'http://127.0.0.1:{server.server_port}/',gl)
        browser.close()
