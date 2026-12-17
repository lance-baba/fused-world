"""Touch routes and on-device-size views of the actual shipped encounters."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json,os,subprocess
from playwright.sync_api import sync_playwright

here=Path(__file__).resolve().parent
root=here.parent/'docs/windvale'
release=json.loads((here/'quality.json').read_text())['version']
tag=release.replace('.','')
flags=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
       '--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-gpu-watchdog']

def play(browser,url,gl):
    page=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    js=page.evaluate
    def ready():
        page.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=75000)
        assert not page.locator('#problem').text_content(), (page.locator('#problem').text_content(), errors)
        assert js('!!wv.renderer.isWebGPU')!=gl
    page.goto(url+'?inspect'+('&backend=webgl2' if gl else ''));ready()
    assert release in page.title()
    budget=json.loads((here/'quality.json').read_text())['budget']
    stats=js("""async()=>{const r=wv.renderer,{calls,triangles}=r.info.render;
      return [calls,triangles+5*(r.grassCount?await r.grassCount():0)]}""")
    assert all(0<a<=budget[k] for a,k in zip(stats,['calls','triangles'])),stats
    page.set_viewport_size({'width':480,'height':600})
    def tap(sel):page.locator(sel).tap(timeout=8000)
    def act(text):
        b=page.locator('#action:visible,#extra:visible',has_text=text)
        assert b.count()==1,(text,js('[wv.s.x,wv.s.y,wv.s.z,wv.s.air,wv.s.climb,wv.bed(8,35)]'),page.locator('#action,#extra').all_text_contents())
        b.tap(timeout=18000)
    def stand(x,z,a=0):
        js('([x,z,a])=>{wv.place({x,z:z-3.6});wv.orbit(a,.22);wv.frame(.095)}',[x,z,a])
        assert not js('wv.s.swimming'),(x,z,'no dry approach')
    def scene(name):
        if gl or name not in ('first','second','third','fourth'):return
        js('''()=>{const {camera:c,bed,draw}=wv;
          const y=bed(7.4,39.6);
          c.position.set(9.8,y+2.4,40.2);c.lookAt(7.4,y+.5,39.6);c.updateMatrixWorld();wv.draw()}''')
        path=root/'views'/f'guild-{name}-{tag}.webp'
        path.parent.mkdir(exist_ok=True)
        subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','94',str(path)],
                       input=page.screenshot(),check=True)
    def go(x,z,limit=15):
        page.keyboard.down('w')
        pos=js("""([x,z,limit])=>{
          const {s}=wv;
          for(let i=0;i<limit*12&&Math.hypot(s.x-x,s.z-z)>1.08;i++){
            wv.orbit(Math.atan2(x-s.x,s.z-z),.22);wv.advance(.083);
          }
          return [s.x,s.y,s.z];
        }""",[x,z,limit])
        page.keyboard.up('w');js('wv.frame(.16)')
        assert abs(pos[0]-x)<2 and abs(pos[2]-z)<2,(pos,x,z)
    # Approach from the opening footpath with the real WASD controller.
    go(5.5,46.7);go(7.4,39.6);go(8.15,35.4);js('wv.frame(.58)')
    act('解开藤绳')
    assert js('!wv.purse.encFawn')
    stand(7.1,36.3,.61)
    js('wv.orbit(.61,.52);for(let i=0;i<8;i++)wv.frame(.21)')
    act('解开藤绳');assert js('wv.purse.encFawn===1')
    js('wv.advance(26)')
    stand(7.7,33.7,.1)
    act('幼鹿留下的脚印');assert js('wv.purse.encFawn===2')
    # The same object makes landfall again in a later shift if left alone.
    stand(29.6,10.2,-1.85);scene('drift');act('捞起漂流匣')
    assert js('wv.purse.encDrift===1')
    stand(5.2,30.5,-.36)
    act('旅商栖蒲');scene('trader');tap('#later');assert js('wv.purse.encDrift===1')
    act('旅商栖蒲');tap('#reply');assert js('wv.purse.encDrift===2')
    act('旅商栖蒲');tap('#reply');assert js('!wv.purse.encTrade&&!wv.purse.bait')
    # Weather starts elsewhere, then the real clearing exposes the light.
    stand(8,50)
    tap('#bag');tap('#settings');tap('#rain');tap('#close');js('wv.frame(5)')
    stand(33.1,13.9,.11)
    assert not page.get_by_text('静看潮纹',exact=True).is_visible()
    tap('#bag');tap('#settings');tap('#clear');tap('#close');js('wv.frame(5)')
    scene('light');act('静看潮纹');assert js('wv.purse.encLight===1')
    stand(36.1,33.55)
    act('拂去渡台');tap('#reply')
    stand(36.26,29.08);act('按下 · 归舟');assert js('wv.purse.encRuin===1')
    stand(34.2,33.22);act('按下 · 芦叶')
    page.reload();ready()
    assert js('wv.purse.encRuin===2&&wv.purse.encFawn===2&&wv.purse.encDrift===2&&wv.purse.encLight===1')
    stand(36.26,29.08);act('按下 · 归舟')
    stand(37.98,33.13,-.42);act('按下 · 灯火');assert js('wv.purse.encRuin===4')
    stand(38.2,33.8,-.72);scene('ruin')
    stand(5.2,30.5,-.36);act('旅商栖蒲');tap('#reply')
    assert js('wv.purse.encKeeper===1&&wv.purse.coins===42')
    tap('#bag');page.locator('#folio button',has_text='旅记').tap()
    page.locator('#entries button',has_text='沿岸见闻').tap()
    assert page.locator('.paper:visible').count()==5
    tap('#close');page.reload();ready()
    assert js('wv.purse.encKeeper===1&&wv.purse.encSeen===31&&wv.purse.coins===42')
    for day,(x,z,u,v) in enumerate([(7.4,39.6,8,35),(33.1,13.9,37.7,13.4),(5.2,30.5,7.8,32.7)],3):
        js('d=>{wv.purse.islandSeed=2346;wv.purse.townTick=(d-1)*2400}',day)
        stand(x,z)
        if day==3:stand(x,z)
        act('跟上幼鹿')
        if day==3:page.reload();ready()
        assert js('wv.purse.leadDeer')==day-2
        stand(u,v+.8)
        if day==4:stand(u-1,v+1.55,.6)
        act('拾起渡灯')
        assert js('wv.purse.wick')==(1<<(day-2))-1
    stand(36.1,33.55);act('挂上三盏渡灯')
    page.reload();ready()
    js('wv.purse.townTick=11400')
    stand(36.1,33.55);act('回应鹿铃')
    js('wv.frame(.71)')
    assert js('wv.purse.answered===1')
    stand(36.1,35.1)
    assert js('wv.purse.beacon===1&&wv.purse.coins===60')
    assert not page.get_by_text('挂上三盏渡灯',exact=True).is_visible()
    js('Object.assign(wv.purse,{seed:1,berry:1,trust1:3,townTick:28800})')
    stand(7.4,40.9);act('播花')
    stand(37.7,18.75);act('育果')
    page.reload();ready()
    assert js('wv.purse.root0===1&&wv.purse.root1===2&&!wv.purse.seed&&!wv.purse.berry')
    stand(7.4,41.25);scene('first')
    for j in range(4):
        js('j=>wv.purse.townTick=31200+7200*j',j)
        stand(7.4,41.25)
        if j==0:
            scene('second')
            js('wv.purse.wood=48')
            act('采花制饵')
            assert js('!wv.purse.petals0&&!wv.purse.bait')
            js('wv.purse.wood=0;wv.frame(.4)')
        if j==2:scene('third')
        act('采花制饵')
        assert js('wv.purse.bait')==4*(j+1)
        assert js('wv.purse.petals0')==(2<<j)-1
        stand(7.4,41.25)
        assert not page.get_by_text('采花制饵').is_visible()
    stand(37.7,18.75);act('摘红果')
    page.reload();ready()
    assert js('wv.purse.berry===3&&wv.purse.pearl===1&&wv.purse.petals0===15')
    js('wv.purse.townTick+=2400')
    stand(7.4,41.25);scene('fourth');act('采花制饵')
    assert js('wv.purse.pearl===1')
    js("localStorage.setItem('windvale-voyage',JSON.stringify({schema:1,townTick:1300,wood:48}))")
    page.reload();ready()
    stand(29.6,10.2,-1.85)
    assert not page.get_by_text('捞起漂流匣',exact=True).is_visible()
    stand(35.05,-34.6,-1.57)
    act('捞起漂流匣');assert js('wv.purse.encDrift===1')
    stand(5.2,30.5,-.36);act('旅商栖蒲');tap('#reply')
    act('旅商栖蒲');tap('#reply')
    assert js('wv.purse.encDrift===2&&wv.purse.wood===48&&!wv.purse.bait&&!wv.purse.encTrade')
    assert not errors,errors
    print('PASS', 'WebGL2' if gl else 'WebGPU',stats,flush=True)
    page.close()

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as s,sync_playwright() as p:
        Thread(target=s.serve_forever,daemon=True).start()
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
        for gl in (False,True):play(browser,f'http://127.0.0.1:{s.server_port}/',gl)
        browser.close()
