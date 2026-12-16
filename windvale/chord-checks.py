"""Three echoes, one hidden flight."""
from reference import *
def test(gl):
    d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    js=d.evaluate
    errors=[]
    d.on('pageerror',lambda e:errors.append(str(e)))
    d.goto(f'http://127.0.0.1:{server.server_port}/?inspect&trail=1'+('&backend=webgl2' if gl else ''))
    d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
    assert js('!!wv.renderer.isWebGPU')!=gl,errors
    assert js('wv.renderer.info.render.calls')<=q['budget']['calls']
    assert js('wv.renderer.info.render.triangles')+(0 if gl else 5*js('wv.renderer.grassCount()'))<=q['budget']['triangles']
    def shot(k):
        if k=='court':js('wv.orbit(.04,1.12)')
        if k=='spring':js('wv.orbit(-1.51,.28)')
        data=js('wv.frame(.035);wv.renderer.domElement.toDataURL()')
        im=Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB')
        assert min(ImageStat.Stat(im).stddev)>8 and not errors,errors
        if not gl:im.save(root/'views'/('guild-'+k+'-0175.webp'),quality=94)
    def stage(n):
        state=js('[wv.purse.chord,wv.s.x,wv.s.y,wv.s.z,wv.s.glide]')
        print(gl,n,state,flush=True)
        assert state[0]==n
    def tap(k='action'):d.locator('#'+k).tap(timeout=3000)
    for i in range(3):
        tap()
        js("""i=>{
          const {s,advance,relics,frame}=wv,a=relics[i];
          for(let j=0;j<2400;j++){
            advance(1/90);
            if(Math.hypot(s.x-a.x,s.y-a.y,s.z-a.z)<.23)return frame(.04);
          }
          throw Error([s.x,s.y,s.z])
        }""",i)
        tap()
        js('wv.advance(.1)')
        stage(min(i+1,2))
        if not i:shot('spring')
    def walk(x,z,n):
        js("""([x,z])=>{
          const {s,advance,orbit,steer,frame}=wv;
          for(let i=0;i<160;i++){
            const a=x-s.x,b=s.z-z,r=Math.hypot(a,b);
            if(r<.07)break;
            orbit(0,.6);steer(a/r,b/r);advance(1/90);
          }
          steer(0);frame(.04);
          if(Math.hypot(x-s.x,z-s.z)>.2)throw Error([s.x,s.y,s.z])
        }""",[x,z])
        stage(n)
    walk(-38,-67.6,2)
    shot('court')
    walk(-39.4,-68.35,3)
    walk(-38,-69.85,2)
    walk(-39.4,-68.35,3)
    d.reload()
    d.wait_for_function('window.wv')
    stage(3)
    tap()
    js('wv.advance(30);wv.frame(.04)')
    stage(3)
    walk(-36.6,-68.35,4)
    walk(-38,-69.85,5)
    tap('jump')
    js('wv.advance(4.65)')
    stage(5)
    shot('ring')
    js('wv.advance(2.5)')
    stage(6)
    shot('gift')
    assert js('wv.wing.mesh.children.some(m=>m.visible)')
    d.reload()
    d.wait_for_function('window.wv')
    stage(6)
    tap()
    js('wv.advance(32);wv.frame(.04)')
    tap('jump')
    js('wv.advance(7)')
    assert js('wv.s.y>52&&!wv.s.air') and not errors,errors
    js("localStorage.removeItem('windvale-voyage')")
    d.reload()
    d.wait_for_function('window.wv')
    stage(0)
    tap()
    js('wv.advance(30)')
    stage(2)
    d.close()
with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:test(gl)
    browser.close()
