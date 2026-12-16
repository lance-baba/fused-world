"""High paths and landmarks in both renderers."""
from reference import *
def test(gl):
    d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    js=d.evaluate
    errors=[]
    d.on('pageerror',lambda e:errors.append(str(e)))
    d.goto(f'http://127.0.0.1:{server.server_port}/?inspect'+('&backend=webgl2' if gl else ''))
    d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
    assert js('!!wv.renderer.isWebGPU')!=gl,errors
    assert js('wv.renderer.info.render.calls')<=q['budget']['calls']
    assert js('wv.renderer.info.render.triangles')+(0 if gl else 5*js('wv.renderer.grassCount()'))<=q['budget']['triangles']
    def shot(k,x,y,z,u,v,w):
        data,stats=js("""([x,y,z,u,v,w])=>{
          const {camera:c,renderer:r}=wv;
          wv.place({x,z:z-3.6});wv.frame(.05);
          c.position.set(x,y,z);c.lookAt(u,v,w);c.updateMatrixWorld();wv.draw();
          return [r.domElement.toDataURL(),[r.info.render.calls,r.info.render.triangles]]
        }""",[x,y,z,u,v,w])
        print(gl,k,stats,errors,flush=True)
        im=Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB')
        assert min(ImageStat.Stat(im).stddev)>8 and not errors,errors
        if not gl:im.save(root/'views'/('guild-'+k+'-'+q['version'].replace('.','')+'.webp'),quality=94)
    shot('village',-17,22,40,-29,11,15)
    shot('falls',-13,13,-26,-11,12,-65)
    shot('cloud',-25,49,-68,-46,48,-118)
    assert js('''()=>{
      const a=wv.scene.children.find(m=>m.renderOrder===6&&m.geometry?.attributes.position.liveStart).geometry.attributes.position;
      const x=a.getX(a.count-1),v=a.version;
      wv.frame(.02);wv.frame(.14);
      return a.version>v&&a.getX(a.count-1)!==x&&a.liveBytes-a.liveStart<18000
    }''')
    js('wv.advance(20)')
    shot('flight',-20,36,34,-9,32,11)
    d.locator('#bag').tap()
    assert js('let t=wv.s.time;wv.frame(.3);t===wv.s.time')
    d.locator('#close').tap()
    js("document.getElementById('dusk').click();wv.frame(1.8)")
    shot('dusk',-19,17,35,-29,9,19)
    assert js("""()=>{
      const g=wv.world.gulls;
      let lo=99,hi=-99;
      for(let i=0;i<280;i++){
        g.update(wv.s,30+i*.2,.2,i>180?1:0);
        for(const a of g.birds.slice(7)){
          if(!(a.y>wv.bed(a.x,a.z)+4))return false;
          lo=Math.min(lo,a.z);hi=Math.max(hi,a.z)
        }
      }
      return hi>10&&lo< -65&&wv.uniforms.evening.value>.9
    }""")
    d.close()
with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:test(gl)
    browser.close()
