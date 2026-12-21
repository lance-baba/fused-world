"""No external resources. Verify both impact points from the input event."""
from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
import json,os

out=Path(__file__).resolve().parents[2]/'docs/darts'
with ZipFile(out/'Golden-Darts.zip') as z:
    html=z.read('Golden-Darts.html')
assert html==(out/'Golden-Darts.html').read_bytes()

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),
        args=['--disable-webgl','--disable-gpu'])
    d=b.new_page(viewport={'width':360,'height':720},has_touch=True,offline=True)
    errors=[];requests=[]
    d.on('pageerror',lambda e:errors.append(str(e)))
    def route(r):
        requests.append(r.request.url)
        if len(requests)==1:r.fulfill(body=html,content_type='text/html')
        else:r.abort()
    d.route('**/*',route)
    d.on('dialog',lambda x:x.accept())
    # v0.2 saved matches have no fixed-target distance yet.
    d.add_init_script("""localStorage.setItem('golden-darts-1',JSON.stringify({
      config:{style:'random',title:'旧版题目',options:['冰茶','柠檬水'],names:['小夏','小鹿','小泉'],
              count:1,rounds:1,speed:1,matchSpeed:-1},records:[],shots:[]}))
    """)
    d.goto('https://localhost/Golden-Darts.html?backend=webgl2')
    d.wait_for_selector('[data-renderer=Canvas]')
    d.evaluate("""()=>{
      const capture=()=>{
        const s=document.querySelector('#reticle').style;
        window.point=[parseFloat(s.left)/50-1,1-parseFloat(s.top)/50];
      };
      window.addEventListener('pointerdown',capture,true);
      window.addEventListener('keyup',capture,true);
    }""")
    assert d.locator('#question').inner_text()=='旧版题目'
    def verify():
        d.wait_for_selector('[data-phase=landed][data-close] #points')
        assert '小夏' in d.locator('#picked').inner_text()
        d.wait_for_selector('[data-phase=result]')
        point=d.evaluate('window.point')
        data=json.loads(d.evaluate("localStorage.getItem('golden-darts-1')"))
        shot=data['shots'][-1]
        assert max(abs(shot[k]-v) for k,v in zip(('x','y'),point))<.00001,(shot,point)
        print('reticle matches impact',data['config']['style'],point)
    d.locator('#board').tap()
    verify()
    d.locator('#match').tap()
    assert '3.00 m' in d.locator('#calibrate').inner_text()
    d.keyboard.down('Space')
    d.wait_for_selector('[data-phase=aim]')
    d.keyboard.press('ArrowLeft')
    sight=d.locator('#reticle').get_attribute('style')
    d.evaluate("()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())))")
    assert sight!=d.locator('#reticle').get_attribute('style')
    d.keyboard.up('Space')
    verify()
    assert len(requests)==1 and not errors,(requests,errors)
    b.close()
    print('PASS offline ZIP, Canvas, touch, keyboard and impact coordinates')
