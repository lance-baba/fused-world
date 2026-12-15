from reference import *
def play(gl):
    d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    js=d.evaluate
    d.goto(f'http://127.0.0.1:{server.server_port}/?inspect'+('&backend=webgl2' if gl else ''))
    d.wait_for_function('window.wv',timeout=90000)
    assert js('!!wv.renderer.isWebGPU')!=gl
    def snap(k):
        if not gl:Image.open(io.BytesIO(d.screenshot())).save(root/'views'/('guild-'+k+'-'+q['version'].replace('.','')+'.webp'),quality=94)
    def pick(t):
        d.locator('button:visible',has_text=t).first.tap(timeout=30000)
    for x,z,h in [[50.259,59.857,2.455],[50.305,71.821,2.24],[-33.002,39.196,2.626]]:
        assert js("""([x,z,h])=>{
          wv.place({x,z:z+h-2.6});wv.steer(0,1);let c=false;
          for(let i=0;i<45&&wv.s.z>z;i++){wv.advance(.04);c||=wv.s.climb}
          wv.steer(0);wv.orbit(1.2,.43);wv.advance(.2);wv.frame(.1);wv.frame(.1);
          return c&&!wv.s.air&&Math.abs(wv.s.z-z)<.3&&wv.s.y-wv.bed(x,z)>h*.7
        }""",[x,z,h])
    snap('rock')
    for i,k in enumerate(['spring','summer','fall','winter']):
        js("""i=>{wv.purse.townTick=i*7200;wv.world.climate.update(20,1);wv.frame(.05)}""",i)
        d.locator('#bag').tap()
        d.locator('#folio button:nth-child(2)').tap()
        pick('群岛生活');pick('四时历')
        if not i:snap('cal')
        pick('追踪鹿迹')
        print(k,js("""i=>{
          const a=wv.world.deer[[2,6,3,4][i]];
          const r=[6,3.5,5,2][i]*Math.PI/4,l=i===1?4.35:5;wv.place({x:a.x-l*Math.sin(r),z:a.z+l*Math.cos(r)-3.6});wv.orbit(r,i===1?.49:.28);wv.s.face=r;wv.advance(.5);wv.frame(.1);wv.frame(.1);wv.advance(3);wv.frame(.05);
          return [a.mode,wv.s.y,a.x,a.z,document.querySelector('#action').textContent]
        }""",i),flush=True)
        snap(k);pick('循鹿采')
        assert js('wv.purse.wild'+str(i))==1 and not d.locator('button:visible',has_text='循鹿采').count()
        js("""i=>{const a=wv.locals[i%2];wv.place({x:a.x,z:a.z-2.3});wv.advance(.2);wv.frame(.1);wv.frame(.1)}""",i)
        if i==3:snap('meal')
        pick('换'+['麦香面包','果酱','湖鱼浓汤','松露派'][i])
        assert js('wv.purse.flavours')==2**(i+1)-1 and not js('wv.purse.wild'+str(i))
    d.reload();d.wait_for_function('window.wv',timeout=90000)
    assert js('wv.purse.flavours')==15
    d.close()
with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as p:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in (False,True):play(gl)
    browser.close()
