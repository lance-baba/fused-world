"""Near nature reactions and budget on both backends."""
from reference import *
def test(gl):
    d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    errors=[]
    d.on('pageerror',lambda e:errors.append(str(e)))
    d.set_default_timeout(9000)
    js=d.evaluate
    d.add_init_script("""localStorage.setItem('windvale-voyage',JSON.stringify({schema:1,coins:12,berry:1,trust1:2,islandSeed:414}))""")
    d.goto(f'http://127.0.0.1:{server.server_port}/?inspect'+('&backend=webgl2' if gl else ''))
    d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
    assert not errors and js('!!wv.renderer.isWebGPU')!=gl,(errors,d.locator('#problem').text_content()[:180])
    d.on('console',lambda m:errors.append(m.text[:240]) if m.type=='error' else None)
    assert js('wv.renderer.info.render.calls')<=q['budget']['calls']
    assert js('wv.renderer.info.render.triangles')+(0 if gl else 5*js('wv.renderer.grassCount()'))<=q['budget']['triangles']
    js("""()=>{
      const w=wv.world;
      Object.assign(window,{tr:w.traces,g:w.grove,pair:w.woods.blooms[0],s:wv.s,
        at:(x,z)=>{wv.place({x,z:z-3.6});wv.frame(.04)},
        ink:c=>{let n=0;if(tr.mesh.visible)for(let i=0;i<tr.mesh.geometry.drawRange.count/1.5;i+=4){
          const a=tr.mesh.geometry.attributes.paint.array,j=4*i;
          if(((Math.round(a[j]*255)<<16)+(Math.round(a[j+1]*255)<<8)+Math.round(a[j+2]*255))===c)n++
        }return n}
      });
      at(0,54)
    }""")
    assert js('!tr.mesh?.visible')
    d.locator('#bag').tap()
    assert d.locator('#panel').is_visible()
    d.locator('#close').tap()
    def shot(key,*pos):
        data,stats=js("""([x,y,z,u,v,w])=>{
          const c=wv.camera;
          c.position.set(x,y,z);c.lookAt(u,v,w);c.updateMatrixWorld();wv.draw();
          return [wv.renderer.domElement.toDataURL(),[tr.mesh.geometry.drawRange.count,s.y,wv.renderer.info.render.calls]]
        }""",list(pos))
        print(gl,key,stats,errors,flush=True)
        im=Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB')
        assert not errors and min(ImageStat.Stat(im).stddev)>6,errors
        if not gl:im.save(root/'views'/('guild-'+key+'-'+q['version'].replace('.','')+'.webp'),quality=94)
    assert js('at(-4,59.9);tr.update(s,1.17);ink(0xff9225)>=2&&ink(0xffae20)&&ink(0xfffbe1)>=15')
    shot('bloom',-4.48,25.16,58.56,-3.98,24.79,57.85)
    assert js('tr.update({...s,...{x:-4,z:57.86,motion:1}},2);tr.update(s,3);pair.hit===2')
    shot('seed',-4.7,25.44,59.25,-3.39,25.07,57.82)
    assert js('tr.update(s,7);let n=ink(0xfffbe1);tr.update(s,17);ink(0xfffbe1)>n')
    assert js("document.getElementById('rain').click();wv.world.climate.update(6,1);tr.update(s,18);!ink(0xff9225)")
    y=js('at(-9,54);tr.update(s,2);tr.near.find(b=>b.x===-9).y')
    assert js('ink(0xc1edfa)>0')
    shot('rain',-8.24,y+1.95,53.61,-9,y+1.43,53.1)
    assert js("""()=>{
      document.getElementById('clear').click();wv.world.climate.update(6,1);at(-34,-64);
      window.fly=(p,n)=>{for(let i=0;i<n;i++)g.update(p,s.time+i*.05,.05,0)};
      const {x,z}=g.fox.at,m=wv.uniforms.pressureMap.value.image.data,o=wv.uniforms.patchOrigin.value;
      const k=(Math.round((x-o.x)*6.4+63.5)+128*Math.round((z-o.y)*6.4+63.5))*4;
      if(m[k+2]<120)return false;
      fly(s,185);
      if(!g.flock.every(b=>{const {x,y,z}=b.bird.position;return y>7&&y>wv.bed(x,z)+3}))return false;
      wv.advance(3);wv.frame(.04);
      return m[k+2]<30
    }""")
    shot('birds',-33,15,-73,-35,12,-65)
    assert js('fly({...s,x:-46},168);g.flock.every(b=>b.bird.position.y<7)')
    assert not errors,errors
    d.close()
with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:test(gl)
    browser.close()
