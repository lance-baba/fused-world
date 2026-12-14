"""Play the actual reservation flow with supplies from an old-schema save."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json
import os
import subprocess
from playwright.sync_api import sync_playwright

here=Path(__file__).resolve().parent
root=here.parent/'docs/windvale'
version=json.loads((here/'quality.json').read_text())['version']
tag=version.replace('.','')
flags=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
       '--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-gpu-watchdog']

def play(browser,url,gl):
    d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    d.set_default_timeout(15000)
    errors=[]
    d.on('pageerror',lambda error:errors.append(str(error)))
    js=d.evaluate
    def ready():
        d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
        assert version in d.title() and js('window.wv&&!!wv.renderer.isWebGPU')==(not gl),errors
    def tap(selector):d.locator(selector).tap()
    def choice(text):return d.locator('#entries button:visible',has_text=text).first
    def pick(text):choice(text).tap()
    def close():
        if d.locator('#panel').is_visible():tap('#close')
    def book():
        close();tap('#bag');tap('#folio button:nth-child(2)');pick('预约晚席 · 菜单与熟客')
    def stand(x=-16.6,z=22.2):
        close()
        js('([x,z])=>{wv.place({x,z:z-3.6});wv.orbit(-.87,.44);wv.frame(.05)}',[x,z])
    def day():
        close();js('wv.advance(241);wv.frame(.05)');book()
    def snap(kind):
        if gl:return
        f=root/'views'/f'guild-{kind}-{tag}.webp'
        subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','93',str(f)],
                       input=d.screenshot(),check=True)
    def serve(perfect=True):
        result=js("""perfect=>{
          const ticket=document.querySelector('#tickets [aria-pressed=true] strong');
          const key=ticket?.textContent;
          if(!key)return 'no ticket';
          const action=document.querySelector('#action'),change=document.querySelector('#extra');
          for(let i=0;i<6&&!action.textContent.includes(key)&&!change.hidden;i++)change.click();
          if(!action.textContent.includes(key))return 'no dish '+key;
          const zone={'果酱':36,'麦香面包':64,'湖鱼浓汤':74,'松露派':28,'炙海鱼':51}[key];
          const marker=()=>parseFloat(ticket.closest('button').querySelector('u b').style.left);
          const aim=()=>perfect?Math.abs(marker()-zone)<=4:Math.abs(marker()-zone)>23;
          for(let i=0;i<130&&!aim();i++)wv.advance(.018);
          if(!aim())return 'heat '+key+' '+marker();
          wv.action(); return true;
        }""",perfect)
        assert result is True,result
    def finish(n):
        for _ in range(n):serve()
    def marks():return js('wv.purse.supperMarks')
    def result(text):assert d.locator('.bill').inner_text().find(text)>=0

    d.goto(url+'?inspect'+('&backend=webgl2' if gl else ''))
    ready()
    opening=js("""async()=>{const r=wv.renderer;return [
      r.info.render.calls,r.info.render.triangles+5*(r.grassCount?await r.grassCount():0)]}""")
    assert opening==([45,170365] if gl else [43,160950]),opening
    # Inventory is the only setup. Menu stamps and payouts all come from actual service.
    fixture=dict(schema=1,coins=12,jam=9,loaf=4,soup=5,pie=4,grill=3,q_soup=2,q_grill=1)
    js("(p)=>localStorage.setItem('windvale-voyage',JSON.stringify(p))",fixture)
    d.reload();ready();d.set_viewport_size({'width':480,'height':600})
    book();snap('booking')
    assert d.get_by_text('为穗禾和汐生各做成一次目标',exact=False).is_visible()
    # Inspect a different menu, then switch while at the same inventory.
    pick('预约 · 松露派、湖鱼浓汤、果酱');pick('改订菜单')
    assert js('!wv.purse.supperBooking&&wv.purse.jam===9&&wv.purse.coins===12')
    pick('预约 · 果酱、麦香面包、果酱')
    assert not choice('开席').is_visible()
    close();js('wv.advance(241)');d.reload();ready()
    book()
    assert js('wv.purse.supperBooking===1&&!wv.purse.supperLast')
    stand()
    d.locator('#action:visible,#extra:visible',has_text='野炊').first.tap()
    pick('预约晚席');pick('开席 · 3 桌')
    serve(False);finish(2)
    assert marks()==0 and not js('wv.purse.supperBooking')
    assert d.get_by_text('挑战待完成',exact=False).is_visible()
    assert not choice('预约 ·').is_visible()
    day();pick('预约 · 果酱、麦香面包、果酱')
    pick('开席 · 3 桌');finish(3);result('晚席加赏　+16');assert marks()==1
    day();pick('预约 · 湖鱼浓汤、果酱、炙海鱼')
    snap('prep');pick('开席 · 3 桌');finish(3);result('晚席加赏　+20')
    assert marks()==5 and js('wv.purse.q_soup===1&&wv.purse.q_grill===0')
    day();pick('预约 · 麦香面包、松露派、湖鱼浓汤、果酱')
    stock=js('[wv.purse.loaf,wv.purse.pie,wv.purse.soup,wv.purse.jam,wv.purse.coins]')
    pick('开席 · 4 桌')
    assert d.locator('#tickets small').all_text_contents()==['9s','10s']
    stand(-11,22.2)
    assert js('!wv.trip&&document.getElementById("tickets").hidden')
    assert marks()==5 and js('[wv.purse.loaf,wv.purse.pie,wv.purse.soup,wv.purse.jam,wv.purse.coins]')==stock
    stand(-15.5,23.74);day();pick('预约 · 麦香面包、松露派、湖鱼浓汤、果酱')
    pick('开席 · 4 桌')
    js('wv.orbit(-.87,.6);wv.frame(.05)')
    snap('service');finish(4);result('晚席加赏　+26')
    assert marks()==21
    day();pick('重做 · 果酱、麦香面包、果酱')
    pick('开席 · 3 桌')
    assert int(d.locator('#tickets small').first.text_content().rstrip('s'))==12
    finish(3);result('晚席加赏　+10')
    assert marks()==21
    # One jam is left. A two-jam menu can be booked but remains in preparation.
    day();pick('重做 · 果酱、麦香面包、果酱')
    assert not choice('开席').is_visible() and d.get_by_text('备菜后即可开席',exact=False).is_visible()
    pick('熟客札记');snap('notebook')
    d.reload();ready();book();pick('熟客札记')
    assert marks()==21 and js('wv.purse.supperBooking===1') and not errors,errors
    print('PASS', 'WebGL2' if gl else 'WebGPU', 'reservation, procurement, failure, repeat and menu stamps',opening,flush=True)
    d.close()

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as p:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
        for gl in (False,True):
            play(browser,f'http://127.0.0.1:{server.server_port}/',gl)
        browser.close()
