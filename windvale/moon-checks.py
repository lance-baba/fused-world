"""Walk the moon vault with steering and touch. Only replay fixtures can skip the approach."""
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

    d.goto(url+'?inspect&moon'+('&backend=webgl2' if gl else ''));ready()
    q=json.loads((here/'quality.json').read_text())
    caps=q['budget']
    maxima=[0,0]
    def record():
        v=js('wv.renderer.info.render')
        for j,k in enumerate(('calls','triangles')):
            maxima[j]=max(maxima[j],v[k])
            assert maxima[j]<=caps['vault'+k.title()],(k,maxima)
    def still(key,yaw=None,p=.16):
        if yaw is not None:js('([h,p])=>{wv.orbit(h,p);wv.frame(.03)}',[yaw,p])
        if js('!!wv.trip?.sanctum'):record()
        if not gl and key in q['release']['economy']:
            path=root/'views'/f'guild-{key}-{tag}.webp'
            subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','94',str(path)],
                           input=d.screenshot(),check=True)
    def wait(t):
        js('t=>{wv.advance(t);wv.frame(.04)}',t)
    def use(word,t=1.55):
        btn=d.locator('#action')
        assert btn.is_visible() and word in btn.inner_text(),(word,btn.text_content(),errors)
        btn.tap()
        if t:wait(t)
    def walk(x,z):
        # Each leg uses the normal collision and movement loop. Never write actor coordinates.
        u,v=js("""([x,z])=>{
          const a=wv.trip.a;wv.orbit(0,.21);
          for(let i=0;i<260;i++){
            const dx=x-a.x,dz=a.z-z,d=Math.hypot(dx,dz);
            if(d<.125)break;
            wv.steer(dx/d,dz/d);wv.advance(.05);
          }
          wv.steer(0);wv.frame(.14);return [a.x,a.z]
        }""",[x,z])
        assert abs(u-x)<.15 and abs(v-z)<.15,((u,v),(x,z))
        record()

    still('mouth')
    use('引潮石',0)
    js('for(let j=0;j<8;j++)wv.frame(.29);wv.steer(0,1);wv.advance(.97);wv.steer(0);wv.frame(.05)')
    still('stairs')
    js('wv.steer(0,1);wv.advance(1.38);wv.steer(0);wv.frame(.05)')
    use('穿过月门',.17)
    assert js("wv.trip.sanctum&&wv.purse.moonDoor===1")
    still('vestibule')
    d.locator('#bag').tap()
    assert d.locator('#notice').is_visible()
    walk(0,26.58);use('握住',.59)
    js("wv.steer(0,-1);wv.advance(.46);wv.steer(0);wv.frame(.03)")
    assert js("wv.trip.a.z>26.96")
    js("wv.steer(0,1);wv.advance(1.44);wv.frame(.04)")
    still('stone',-.62,.34)
    js("wv.orbit(0,.28);wv.advance(1.91);wv.steer(0);wv.frame(.06)")
    assert js('wv.purse.tideSeals===1')
    walk(-1.48,21.49);walk(-1.52,16.55);use('捧起')
    still('pearl',-1.32,.21)
    walk(1.68,16.45);use('嵌入',3.96)
    assert js('wv.purse.tideSeals===3')
    walk(0,16.5);walk(0,5.27)
    still('court',0,-.18)
    walk(0,0)
    def west():
        walk(-16,0);walk(-16,2.8);use('转风轮')
        assert js('!wv.purse.tideWind')
        walk(-16,-2.84);walk(-18.57,-2.9);use('转水闸')
        walk(-16,-2.9);use('转水闸')
        walk(-16,1.19);walk(-16,.41);wait(2.26)
        still('water',0,.32)
        walk(-16,2.81);use('转风轮');use('转风轮')
        assert js('(wv.purse.tideSeals&12)===12')
        walk(-16,0);walk(0,0)
    def east():
        walk(16,0);walk(13.8,-2.9)
        use('转铜镜');use('转铜镜')
        walk(18.34,-2.9);use('转铜镜');use('转铜镜')
        assert js('wv.purse.tideSeals&16')
        walk(15.8,1.3);wait(2.66)
        still('mirror',.023,.16)
        walk(0,0)
    for wing in ((east,west) if gl else (west,east)):wing()
    assert js('wv.purse.tideSeals===31')
    walk(0,-9.55)
    def playSong(tune,wrong=False):
        use('听',2.12)
        if wrong:still('bells')
        assert d.locator('#goal').is_visible()
        wait(6.8)
        walk(1.17,-9.62);walk(1.17,-13.66)
        for i in ([1] if wrong else [])+tune:
            walk((i-1)*3.45,-13.73);use('敲',1.26)
    def back():
        walk(1.18,-13.7);walk(1.18,-9.37);walk(0,-9.43)
    if gl:js('wv.sound.enabled.effects=false')
    playSong([0,2,1,2],True)
    assert js('wv.purse.tideSeals===63&&wv.purse.tideSongs===1')
    back()
    wait(3.11);still('gift',.28,-.04)
    use('取潮汐仪')
    assert js('wv.purse.moonArt===1')
    use('换定潮')
    assert js('wv.purse.moonArt===2')
    walk(0,0);walk(15.8,0);walk(13.8,2.9);use('拾取星光')
    walk(15.8,0);walk(-18.6,0);walk(-18.6,2.86);use('送回星光')
    assert js('wv.purse.tideSeals===255')
    walk(-18.6,0);walk(0,0);walk(0,3.84);wait(3.14)
    still('orrery',0,-.19)
    d.locator('#quest').tap()
    assert js('!wv.trip&&wv.s.z>153&&wv.traveller.mesh.parent===wv.scene')
    d.reload();ready()
    assert js('wv.purse.tideSongs===1&&wv.purse.moonArt===2&&wv.purse.tideSeals===255')
    coins=js('wv.purse.coins')
    for j,tune in enumerate([[1,0,2,1,2],[2,1,0,1,2]]):
        js('wv.purse.townTick+=2400;wv.moonVault.enter();wv.frame(.06)')
        walk(-1.43,27);walk(-1.43,17.96);walk(0,17.94);walk(0,-9.55)
        playSong(tune);back()
        assert js('wv.purse.tideSongs')==2+j
        if not j:use('换逐风')
        else:use('聆听')
        assert js('wv.purse.coins')==coins+5*(1+j)
        if j:
            walk(0,2.22);wait(3.2)
            still('returning',.28,-.25)
        d.locator('#quest').tap()
    # Return to the pier. Compare the same one-tick acceleration with
    # and without the relic, preserving the time and position of the boat.
    js('wv.marine.start();wv.frame(.06)')
    use('登船',1.5)
    use('升帆',.07)
    ratio=js('''()=>{
      const b=wv.marine.ship,origin={...b},t=wv.s.time;
      function step(){
        Object.assign(b,origin,{v:0});wv.s.time=t;
        wv.advance(1/90);return b.v;
      }
      const v=step();
      wv.purse.moonArt=wv.purse.tideSongs=0;
      return v/step();
    }''')
    assert abs(ratio-1.1)<1e-6,ratio
    assert not errors,errors
    print('PASS moon',version,gl,'max draws/triangles',maxima,flush=True)
    d.close()
if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as p:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
        for gl in (False,True):
            play(browser,f'http://127.0.0.1:{server.server_port}/',gl)
        browser.close()
