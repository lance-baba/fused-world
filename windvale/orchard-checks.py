"""Near nature reactions and budget on both backends."""
from reference import *
def test(gl):
    d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    errors=[]
    d.on('pageerror',lambda e:errors.append(str(e)))
    d.set_default_timeout(9000)
    js=d.evaluate
    d.add_init_script("""localStorage.setItem('windvale-voyage',JSON.stringify({schema:1,maxdace:203,released:1,coins:12,berry:1,trust1:2,islandSeed:414}))""")
    d.goto(f'http://127.0.0.1:{server.server_port}/?inspect'+('&backend=webgl2' if gl else ''))
    d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
    assert not errors and js('!!window.wv') and js('!!wv.renderer.isWebGPU')!=gl,(errors,d.locator('#problem').text_content()[:180])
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
    shot('flower',-4.48,25.16,58.56,-3.98,24.79,57.85)
    assert js('tr.update({...s,...{x:-4,z:57.86,motion:0,air:true}},2);tr.update(s,3);pair.hit===2')
    shot('seed',-4.7,25.44,59.25,-3.39,25.07,57.82)
    def action(title):d.locator('#action:visible,#extra:visible',has_text=title).first.tap()
    def play(code):
        js(r"""code=>{
          const {s,purse:p,frame,advance:tick}=wv,trip=()=>wv.trip,$=id=>document.getElementById(id);
          const ok=(v,t)=>{if(!v)throw Error(t+' '+$('goal').textContent)};
          const act=()=>wv.action(),alt=()=>$('extra').click();
        const meter=()=>parseFloat($('meter').style.background.match(/(?:white|rgb\(255, 255, 255\)|#fff) ([.0-9]+)/)?.[1]);
        const aim=()=>{
          act();
          for(let i=0;i<90&&meter()<parseInt($('bite').textContent.match(/[0-9]+/)[0])-1;i++)tick(1/90);
          act();
          for(let j=0;j<70&&trip().phase===2;j++)tick(.075);
          ok(trip().phase===3,'bite');act();
        };
        const land=()=>{
          for(let j=0;j<400&&trip().phase===4;j++){
            if(!$('extra').hidden&&$('extra').textContent.includes('放线'))alt();
            else if(trip().tension<.49)act();
            tick(.06);
          }
          ok(trip().phase===5&&$('goal').textContent.includes('精选'),'land '+$('notice').textContent);
        };
          eval(code);
        }""",code)
    y=js('at(-9,53.48);wv.advance(.12);s.y')
    action('摇树')
    js('wv.advance(.23);wv.frame(.04)')
    shot('branch',-7.55,y+1.88,55.6,-9,y+1.48,53)
    js('wv.advance(.66);wv.frame(.04)')
    action('捡红果')
    assert js('wv.purse.berry>=2')
    def screen(key):
        if not gl:Image.open(io.BytesIO(d.screenshot())).save(root/'views'/f"guild-{key}-0179.webp",quality=94)
    for key,x,z,k,name in [('brook',-15.5,-69,'rainbow','虹鳟'),('sea',122,0,'flying','飞鱼')]:
        js('([x,z])=>{at(x,z);wv.orbit(1.57,.28);wv.advance(.28);wv.frame(.04)}',[x,z])
        action('拿竿')
        js('wv.frame(.05)')
        print(key,d.locator('#bite').text_content())
        assert name in d.locator('#bite').text_content()
        play('aim();frame(.04)')
        screen(key)
        play('land()')
        assert js('wv.purse.max'+k)>0
        if k=='flying':action('放流')
        js('wv.jump();wv.advance(.4);wv.frame(.04)')
    assert js('wv.purse.released===2049&&wv.purse.rainbow===1&&!wv.purse.flying')
    d.locator('#bag').tap()
    d.locator('.satHead button',has_text='行装').tap()
    d.locator('button:visible',has_text='鱼谱').first.tap()
    box=d.locator('#entries')
    assert all(n in box.inner_text() for n in ['飞鱼','虹鳟'])
    for k in ['#chart','[data-show=placeView]','#book','#pages button.wide']:
        d.locator(k).first.tap()
    rows=box.locator('.goods')
    assert '203 克' in box.inner_text() and '放流' in rows.last.inner_text()
    rows.last.evaluate("a=>a.scrollIntoView({block:'end'})")
    screen('book')
    assert not errors,errors
    d.close()
with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:test(gl)
    browser.close()
