"""Walk both directions with normal steering, then check a cold reload."""
from reference import *

walk="""end=>{
  const s=wv.s,dir=Math.sign(end+119+s.z);
  wv.steer(0,1);
  for(let i=0;i<550;i++){
    const t=-119-s.z;
    if(dir*(end-t)<.14)break;
    const v=t+dir*1.2;
    const x=-16+4.6*Math.sin(.097*v)*Math.min(1,Math.max(0,v/14));
    wv.orbit(Math.atan2(x-s.x,dir*1.2),.12);
    wv.advance(.05);
    if(s.swimming||!isFinite(s.y))throw Error('trail '+t);
  }
  wv.steer(0);wv.advance(.21);wv.frame(.04);
  if(Math.abs(-119-s.z-end)>.65||s.air||Math.abs(s.y-wv.surface(s.x,s.z,s.y))>.06)
    throw Error(JSON.stringify([end,s.x,s.y,s.z,s.air,s.climb]));
}"""
def play(gl):
    d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    errors=[]
    d.on('pageerror',lambda e:errors.append(str(e)))
    js=d.evaluate
    d.goto(f'http://127.0.0.1:{server.server_port}/?inspect'+('&backend=webgl2' if gl else ''))
    d.wait_for_function('window.wv',timeout=90000)
    assert js('!!wv.renderer.isWebGPU')!=gl
    def snap(k,a,p):
        uri,calls,tris=js("""([a,p])=>{
            wv.orbit(a,p);wv.frame(.05);
            const r=wv.renderer.info.render;
            return [wv.renderer.domElement.toDataURL(),r.calls,r.triangles]
        }""",[a,p])
        im=Image.open(io.BytesIO(base64.b64decode(uri.split(',')[1]))).convert('RGB')
        assert min(ImageStat.Stat(im).stddev)>8 and not errors,errors
        print('gl',gl,k,calls,tris,flush=True)
        if not gl:im.save(root/'views'/('guild-'+k+'-'+q['version'].replace('.','')+'.webp'),quality=94)
    def travel(target):
        for item in ['#quest','[data-show=placeView]',target]:d.locator(item).tap(timeout=12000)
        js('wv.frame(.04)')
        assert js('wv.world.snow.group.length===4')
    def action(title):
        actions=d.locator('#action:visible,#extra:visible')
        print(actions.all_text_contents(),flush=True)
        actions.filter(has_text=title).first.tap(timeout=5000)
        js('wv.frame(.04)')
    assert js('!wv.world.snow.group.length')
    assert js("""()=>{
      const snow=wv.world.snow,p={x:-16,z:-68};
      for(let i=0;i<18;i++)snow.update(p,0);
      if(snow.group.length)return false;
      snow.update(wv.s,0);
      let n=0;
      while(!snow.group.length&&n++<48)snow.update(p,0);
      const ready=n>18&&snow.group.length===4;
      snow.update(wv.s,0);
      return ready&&!snow.group.length;
    }""")
    travel('#snow')
    snap('passroad',.05,.04)
    js(walk,10)
    snap('inn',-.34,.06)
    js(walk,17)
    action('领取火种')
    assert js('wv.purse.snowFire===1')
    js(walk,32)
    snap('brook',.38,.12)
    js(walk,75)
    snap('camp',.39,.07)
    js(walk,79)
    action('点燃营火')
    assert js('wv.purse.snowFire===2&&wv.world.snow.group[0].visible')
    js(walk,74)
    snap('view',3.22,.15)
    js('document.getElementById("dusk").click();wv.frame(1.6)')
    snap('night',-.21,.2)
    js(walk,-3)
    assert js("""()=>{
      let n=0;
      for(const m of wv.world.snow.group)m.geometry.addEventListener('dispose',()=>n++);
      wv.place({x:0,z:50.4});wv.frame(.04);
      return n===4&&!wv.world.snow.group.length;
    }""")
    travel('#campTrip')
    assert js('wv.world.snow.group[0].visible')
    d.reload()
    d.wait_for_function('window.wv',timeout=90000)
    assert js('wv.purse.snowFire===2&&!wv.world.snow.group.length')
    travel('#campTrip')
    assert js('wv.s.y>43&&wv.world.snow.group[0].visible') and not errors,errors
    d.close()

with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as p:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:play(gl)
    browser.close()
