"""Wildlife, flight and surface waters."""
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
    js("""()=>{
      const {world:w,s,bed,uniforms:u}=wv,g=w.warrens[3],[a,b]=g.rabbits;
      Object.assign(window,{w,s,g,a,b,u,bed,at:(x,z)=>{wv.place({x,z:z-3.6});wv.frame(.04);wv.advance(.12)}});
      at(50.45,-19.2);
    }""")
    d.locator('#action:visible,#extra:visible',has_text='摇树').first.tap(timeout=5000)
    def shot(k,code):
        data,info=js("""code=>{
          const [x,y,z,h,j,l,...info]=eval(code),c=wv.camera;
          c.position.set(x,y,z);c.lookAt(h,j,l);c.updateMatrixWorld();wv.draw();
          return [wv.renderer.domElement.toDataURL(),info]
        }""",code)
        print(gl,k,info,errors,flush=True)
        if k=='feast':assert info[:2]==['nibble','guard'] and js('!!w.traces.near.find(b=>b.root.fruit)')
        if k=='rain':assert info[0]=='shelter' and js('Math.hypot(a.x-a.cover.x,a.z-a.cover.z)<.8')
        if k=='spring':assert info[:3]==['graze','drink','sentry'] and js("waitAt(15);pair[0].mode==='drink'&&pair[1].activity==='sentry'")
        if k=='rest':assert min(info)>.9
        if k=='dive':assert info[0]=='dive' and 1<=info[1]<2.5 and not info[2]
        im=Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB')
        assert min(ImageStat.Stat(im).stddev)>8 and not errors,errors
        if not gl:im.save(root/'views'/('guild-'+k+'-0180.webp'),quality=94)
    shot('feast',"""at(51.8,-21.05);
      const f=w.traces.near.find(b=>b.root.fruit).root.fruit;
      w.traces.update(s,s.time+6);
      let seen=false;
      for(let i=0;i<700;i++){
        const t=s.time+.05*i;
        w.gulls.update(s,t,.05,0);g.update(s,t,.05,0);
        if(a.activity==='hide')seen=true;
        if(a.activity==='nibble'&&seen)break;
      }
      [a.x+1.26,a.y+.84,a.z-1.32,f.x-.18,a.y,f.z-.25,a.activity,b.activity,a.x,a.z,f.x,f.z]""")
    shot('rain',"""document.getElementById('rain').click();w.climate.update(6,1);
      for(let i=0;i<140;i++)g.update(s,s.time+36+.05*i,.05,1);
      [a.x-1.9,a.y+.92,a.z-.6,a.x,a.y,a.z,a.mode,a.x,a.z]""")
    js("""()=>{
      document.getElementById('clear').click();w.climate.update(6,1);at(-48,-67);
      window.pair=w.deer.slice(6);
      window.waitAt=t=>{for(let i=0;i<100;i++)for(const m of pair)m.update({...s,time:t+i*.05},.05,w.deer)};
    }""")
    shot('spring',"""waitAt(10);const [m,n]=pair,y=bed(m.x,m.z);
      [-40.27,y+1.57,-66.36,-42.8,y+.59,-68.51,m.mode,n.mode,m.activity,n.activity]""")
    shot('rest',"""u.evening.value=1;w.sunlight(1);waitAt(20);
      [-40.27,bed(-43,-68)+1.61,-66.36,-42.8,bed(-43,-68)+.43,-68.54,...pair.map(m=>m.fold)]""")
    shot('dive',"""u.evening.value=0;w.sunlight(0);at(122,0);
      for(let i=0;i<29;i++){const t=60+i*.05;for(const f of w.leaps)f.step(s,t,0);w.gulls.update(s,t,.05,0)}
      const h=w.gulls.birds[10],f=w.leaps[4];
      [141,2.8,5.3,137.97,1,0,h.mode,h.y,f.hidden,f.x,f.y]""")
    assert js("""()=>{
      for(const x of [-121,122]){
        const p={x,y:0,z:x<0?7:0},h=w.gulls.birds[x<0?11:10];
        let dive=false;
        for(let i=0;i<230;i++){
          let t=(x<0?66:78)+i*.05,r=+(i>90);
          for(const f of w.leaps)f.step(p,t,r);
          w.gulls.update(p,t,.05,r);
          if(h.y<1||i>130&&h.mode==='dive')return false;
          if(!r&&h.mode==='dive')dive=true;
        }
        if(!dive)return false;
      }
      return true
    }""")
    assert not errors,errors
    d.close()
with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:test(gl)
    browser.close()
