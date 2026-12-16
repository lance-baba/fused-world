"""Free movement, touch cancellation, contact and transitions."""
from reference import *
import subprocess

def clip(d):
    # Drive game input at fixed simulation time. No interpolated frames.
    js=d.evaluate
    key=d.keyboard
    tag=q['version'].replace('.','')
    with tempfile.TemporaryDirectory() as tmp:
        n=0
        def record(count):
            nonlocal n
            for i in range(count):
                data=js('wv.frame(1/24);wv.renderer.domElement.toDataURL()')
                (Path(tmp)/f'{n:03}.png').write_bytes(base64.b64decode(data.split(',')[1]))
                n+=1
        js('wv.steer(0);wv.place({x:-16,z:-119.6});wv.orbit(1.57,.052);wv.frame(.05)')
        record(6)
        key.down('a');key.down('Shift');record(14)
        key.up('Shift');key.up('a');record(9)
        key.down('d');record(12)
        key.up('d');record(8)
        key.press('r');record(9)
        key.press('Space');record(22)
        js('wv.place({x:0,z:50.4});wv.orbit(1.43,.035);wv.frame(.045)')
        key.down('a');record(8)
        key.down('Space');record(34)
        key.up('Space');record(12)
        key.up('a');record(8)
        js('wv.place({x:-20,z:-170.6});wv.orbit(-Math.PI/2,.12);wv.frame(.04);wv.steer(0,1);wv.advance(2.46);wv.orbit(-.98,.15);wv.steer(-.557,.83)')
        record(48)
        js('wv.steer(0)')
        record(6)
        subprocess.run(['ffmpeg','-v','error','-y','-framerate','24','-i',tmp+'/%03d.png',
          '-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-threads','2','-pix_fmt','yuv420p','-c:v','libx264','-crf','18','-movflags','+faststart',
          str(root/'views'/f'stride-{tag}.mp4')],check=True)

def test(gl):
    d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    errors=[]
    d.on('pageerror',lambda e:errors.append(str(e)))
    d.set_default_timeout(9000)
    js=d.evaluate
    d.goto(f'http://127.0.0.1:{server.server_port}/?inspect&snow=1'+('&backend=webgl2' if gl else ''))
    d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
    assert not errors and js('!!wv.renderer.isWebGPU')!=gl,(errors,d.locator('#problem').text_content()[:180])
    def tap(sel):d.locator(sel).first.tap()
    def shot(k,a=None,p=.08,dt=.05):
        uri,stats=js("""([a,p,t])=>{
          if(a!==null)wv.orbit(a,p);
          wv.frame(t);
          const r=wv.renderer.info.render,s=wv.s;
          return [wv.renderer.domElement.toDataURL(),[s.x,s.y,s.z,s.air,s.climb,r.calls,r.triangles]]
        }""",[a,p,dt])
        im=Image.open(io.BytesIO(base64.b64decode(uri.split(',')[1]))).convert('RGB')
        print('GL',gl,k,stats,errors,flush=True)
        assert not errors and min(ImageStat.Stat(im).stddev)>7
        if not gl:im.save(root/'views'/('guild-'+k+'-'+q['version'].replace('.','')+'.webp'),quality=94)
    def spawn():
        js('wv.steer(0);wv.place({x:0,z:50.4});wv.orbit(0,.1);wv.frame(.04)')
    # A short tap and a long press have distinct outcomes.
    tap('#run')
    assert js('wv.s.tumble>0'), "tap did not roll"
    shot('tuck',1.46,.012,.246)
    assert js('wv.traveller.head.matrixWorld.elements[13]>.25')
    js('wv.advance(.34)')
    assert js('!wv.s.tumble&&wv.s.z< -119&&wv.s.z> -121')
    spawn()
    cdp=d.context.new_cdp_session(d)
    def touch(target,kind):
        box=d.locator(target).bounding_box()
        cdp.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[] if kind!='touchStart' else
          [dict(x=box['x']+box['width']/2,y=box['y']+box['height']/2)]))
    touch('#run','touchStart')
    touch('#run','touchCancel')
    assert js('!wv.s.tumble')
    touch('#run','touchStart')
    js('wv.steer(0,1);wv.advance(.33)')
    d.wait_for_timeout(205)
    assert js('wv.s.running&&wv.s.gait>.9')
    js('wv.steer(-1,0)')
    shot('dash',1.57,.037,.047)
    touch('#run','touchEnd')
    assert js('!wv.s.tumble')
    z=js('wv.steer(0);wv.s.z')
    shot('plant',1.42,.07,.068)
    assert js('wv.s.z')==z and js('wv.s.braking>.29')
    js('wv.orbit(0,.08);wv.steer(0,1);wv.advance(.28);wv.steer(1,0)')
    shot('pivot',1.57,.072,.065)
    assert js('Math.abs(wv.s.pivot)>.25')
    spawn()
    js('wv.steer(0,1);wv.advance(.17)')
    touch('#jump','touchStart')
    assert js('wv.s.air&&wv.s.spring')
    js('wv.advance(.79);wv.steer(-1,0)')
    shot('sink',1.57,.05,.056)
    assert js('!wv.s.air&&wv.s.land>.11')
    js('wv.advance(.25)')
    shot('bound',1.57,.03,.079)
    assert js('wv.s.air&&wv.s.chain===1&&wv.s.lead===-1')
    touch('#jump','touchEnd')
    js('wv.steer(0);wv.advance(1.2)')
    assert js('!wv.s.spring&&!wv.s.air')
    spawn()
    d.keyboard.press('r')
    assert js('wv.s.tumble>0')
    js('wv.advance(.38)')
    tap('#jump')
    assert js('wv.advance(.19);wv.s.air&&wv.s.vy>4&&!wv.s.tumble')
    tap('#jump')
    assert js('wv.s.glide')
    d.keyboard.press('r')
    assert js('!wv.s.tumble')
    spawn()
    touch('#jump','touchStart')
    touch('#jump','touchCancel')
    assert js('wv.advance(1.3);!wv.s.air&&!wv.s.spring')
    js("""()=>{
      wv.place({x:-20,z:-170.6});wv.orbit(-Math.PI/2,.12);wv.frame(.04);wv.steer(0,1);
      for(let i=0;i<90;i++)wv.advance(.04);
    }""")
    shot('grasp',-.94,.15)
    assert js('wv.s.climb&&wv.s.y>38&&wv.traveller.mesh.visible')
    d.keyboard.press('r')
    assert js('!wv.s.tumble')
    js('wv.steer(0);wv.advance(.05)')
    tap('#jump')
    assert js('wv.s.air&&!wv.s.spring')
    spawn()
    js('wv.s.energy=.05')
    d.keyboard.press('r')
    assert js('!wv.s.tumble')
    spawn()
    d.keyboard.press('r')
    js('wv.advance(.32)')
    d.keyboard.press('r')
    assert js('wv.s.tumble<.22&&wv.s.tumble>0')
    spawn()
    assert js('!wv.s.tumble&&!wv.s.queueLeap&&!wv.s.air')
    if not gl and '--clip' in sys.argv:clip(d)
    assert not errors,errors
    d.close()

with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:test(gl)
    browser.close()
