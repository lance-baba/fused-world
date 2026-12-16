"""Wild animal interactions, photography, continuity and draw budgets."""
from reference import *
def tap_ui(page,name):
    control=page.locator('#'+name)
    if name=='chart' and page.locator('#panel').is_hidden():
        control=page.locator('#quest')
    if name=='settings' and page.locator('#panel').is_hidden():
        page.locator('#bag').tap()
    if not control.is_visible():
        group=control.evaluate("el=>el.closest('#atlas>div[id],#config>div[id]')?.id")
        if group:page.locator(f'[data-show={group}]').tap()
    control.tap()

def test(gl):
    d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    errors=[]
    d.on('pageerror',lambda e:errors.append(str(e)))
    d.set_default_timeout(9000)
    js=d.evaluate
    d.goto(f'http://127.0.0.1:{server.server_port}/?inspect'+('&backend=webgl2' if gl else ''))
    d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
    assert not errors and js('!!wv.renderer.isWebGPU')!=gl,(errors,d.locator('#problem').text_content()[:180])
    d.on('console',lambda m:errors.append(m.text[:240]) if m.type=='error' else None)
    # First sight of a lake companion initializes the player's island id.
    # Verify the one-time write, then measure the complete replay on that save.
    js('wv.place({x:1,z:5});wv.frame(.14)')
    seed=js('wv.purse.islandSeed')
    assert seed and seed==js("JSON.parse(localStorage.getItem('windvale-voyage')).islandSeed")
    d.reload()
    d.wait_for_function('window.wv',timeout=90000)
    assert js('wv.purse.islandSeed')==seed
    saved=js('JSON.stringify(localStorage)')
    def tap(sel):tap_ui(d,sel)
    page=d
    assert js('wv.renderer.info.render.calls')<=q['budget']['calls']
    assert js('wv.renderer.info.render.triangles')+(0 if gl else 5*js('wv.renderer.grassCount()'))<=q['budget']['triangles']
    start = js('wv.s.time')
    tap('settings')
    tap('compose')
    assert '棉尾兔' in page.locator('#subject').text_content()
    tap('subject')
    tap('snap')
    page.wait_for_function('document.querySelector("#still").naturalWidth>0')
    assert js('!wv.traveller.mesh.visible && wv.s.time') == start
    tap('retake')
    # The meadow now includes the free-roaming companion even before adoption.
    # Keep every former subject and verify the extended cycle closes exactly once.
    cycle = []
    for _ in range(5):
        cycle.append(page.locator('#subject').text_content())
        tap('subject')
    assert len(set(cycle))==5 and '对焦 · 小杏' in cycle and '对焦 · 旅人' in cycle, cycle
    assert not any('棉尾兔' in title for title in cycle),cycle
    assert '棉尾兔' in page.locator('#subject').text_content(),cycle
    tap('leave')
    assert js('wv.traveller.mesh.visible && wv.s.time') == start
    js("""()=>{
      const {s,world:w}=wv;
      window.sim=(seconds,who='field')=>{
        for(let i=0;i<Math.round(seconds*20);i++){
          s.time+=.05;
          if(who==='water')w.ducks.update(s,s.time,.05,0);
          else{
            for(const a of w.deer)a.update(s,.05,w.deer);
            w.warrens[0].update(s,s.time,.05,0)
          }
        }
      };
    }""")
    def shot(name,target,dx,dy,dz,h):
        data,status=js("""([key,x,y,z,h])=>{
          const {world:w,s,camera:c}=wv;
          const a=key<7?w.deer[key]:key===7?w.warrens[0].rabbits[0]:w.ducks.family[key-8];
          const base=key>=8?0:wv.bed(a.x,a.z);
          c.position.set(a.x+x,base+y,a.z+z);
          c.lookAt(a.x,base+h,a.z);c.updateMatrixWorld();
          wv.draw();
          return [wv.renderer.domElement.toDataURL(),[s.time,a.x,a.z,a.mode,a.activity,a.fold,a.dip,a.rest]]
        }""",[target,dx,dy,dz,h])
        print(name,status,errors,flush=True)
        im=Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB')
        assert not errors and min(ImageStat.Stat(im).stddev)>6,errors
        if not gl:im.save(root/'views'/('guild-'+name+'-'+q['version'].replace('.','')+'.webp'),quality=94)
        return status
    assert shot('sent',0,-3.02,1.4,3.42,1.04)[3]=='watch'
    js('sim(5.25);wv.frame(.04)')
    assert shot('tag',7,2.52,1.22,.39,.43)[4]=='lead'
    assert js("wv.world.warrens[0].rabbits[1].activity==='chase'")
    js("""()=>{
      const doe=wv.world.deer[1];
      for(let i=0;i<320&&doe.grazing<.87;i++)sim(.05);
      wv.frame(.04)
    }""")
    shot('graze',1,2.6,.97,-1.8,.59)
    assert js('wv.world.deer[1].grazing>.77')
    js("document.getElementById('dusk').click();wv.frame(1.35);sim(3.5);wv.frame(.04)")
    asleep=shot('sleep',5,2.05,.93,1.45,.43)
    assert asleep[4]=='rest' and asleep[5]>.92
    js("document.getElementById('dusk').click();wv.place({x:1,z:5});wv.frame(1.44);sim(5.7,'water');wv.frame(.04)")
    feeding=js("""()=>{
      for(let n=0;n<75;n++){
        const i=wv.world.ducks.family.findIndex((a,j)=>j<2&&a.activity==='feed'&&a.dip>.81);
        if(i>=0)return i;
        sim(.05,'water');
      }
      throw Error('missing adult dabbling')
    }""")
    assert shot('dip',8+feeding,2.12,1.21,2.72,.1)[6]>.8
    js("document.getElementById('dusk').click();wv.frame(1.54);sim(4.5,'water');wv.frame(.04)")
    assert shot('roost',11,.77,2.3,4.94,.065)[7]>.92
    assert js("wv.world.ducks.family.filter(a=>a.activity==='sentry').length===1")
    assert js('''()=>{
      const {ducks}=wv.world,p={...ducks.family[0],swimming:true};
      for(let i=0;i<12;i++)ducks.update(p,wv.s.time+=.05,.05,0);
      return ducks.family.every(a=>a.rest<.1&&a.mode==='flee')
    }''')
    js("document.getElementById('dusk').click();wv.frame(1.35)")
    assert not errors,errors
    assert js("JSON.stringify(localStorage)")==saved
    # Original fixed-step wildlife regression, including an
    # approach to the first rabbit that should startle the whole group.
    js("""()=>{
      const {warrens,ducks,gulls,deer}=wv.world,g=warrens[0],dt=.05;
      const p={time:wv.s.time+1,x:0,z:54,y:wv.bed(0,54)};
      const test=(ok,msg)=>{if(!ok)throw Error(msg)};
      const first=g.rabbits[0],dam=deer[1],fawn=deer[5];
      test(fawn.dam===dam&&wv.world.rabbits.length===7,'family');
      Object.assign(p,{x:first.x,z:first.z,y:wv.bed(first.x,first.z)});
      for(let n=0;n<420;n++){
        if(n===6)Object.assign(p,{x:1,z:61,y:wv.bed(1,61)});
        p.time+=dt;
        g.update(p,p.time,dt,n>=100?1:0);
        if(n===3)test(g.rabbits.some(a=>a.mode==='flee'&&a.lift>0),'hop');
        if(n>60)test(g.rabbits.every(a=>a.mode!=='flee'),'calm');
      }
      test(g.rabbits.every(a=>a.mode==='shelter'&&Math.hypot(a.x-a.cover.x,a.z-a.cover.z)<1.6),'cover');
      const far={x:1,z:8,y:0};
      for(let n=0;n<1100;n++){
        p.time+=dt;
        ducks.update(far,p.time,dt,n>800?1:0);
        for(const a of ducks.family){
          test(wv.bed(a.x,a.z)<-.1,'water');
          for(const b of ducks.family)if(a!==b)
            test(Math.hypot(a.x-b.x,a.z-b.z)>.39*(a.size+b.size),'spacing');
        }
      }
      const lead=ducks.family[0];
      test(lead.mode==='shelter','rain');
      ducks.update({...lead,swimming:true},p.time+=dt,dt,0);
      test(ducks.family.every(a=>a.mode==='flee'),'swimmer');
      gulls.update(far,p.time+=dt,dt,0);
      const bird=gulls.birds[0];
      gulls.update({...bird},p.time+=dt,dt,0);
      test(bird.mode==='veer'&&bird.avoid>.15,'avoid');
    }""")
    d.reload()
    d.wait_for_function('!!window.wv',timeout=90000)
    stats=js("""()=>{
      const {warrens,ducks,deer}=wv.world;
      const {evening}=wv.uniforms;
      const p={x:0,z:54,y:wv.bed(0,54),time:wv.s.time+.1};
      const [stag,dam,,, ,fawn,spring]=deer, g=warrens[0];
      const far={x:1,z:8,y:0};
      let depth=-100,gap=100,spread=0,rabbitGap=100,heads=new Set(),alarm=false,drink=0;
      for(let i=0;i<820;i++){
        p.time+=.05;
        evening.value=Number(i>=450&&i<670);
        if(i===545)Object.assign(p,{x:fawn.x,z:fawn.z,y:wv.bed(fawn.x,fawn.z),running:true});
        if(i===555)Object.assign(p,{x:0,z:54,y:wv.bed(0,54),running:false});
        for(const a of [stag,dam,fawn])a.update(p,.05,deer);
        if(i===550)alarm=fawn.mode==='flee'&&fawn.fold<.2;
        spread=Math.max(spread,Math.hypot(fawn.x-dam.x,fawn.z-dam.z));
        g.update(p,p.time,.05,0);
        if(i<450)for(const a of g.rabbits){
          if(a.activity==='lead')heads.add(g.rabbits.indexOf(a));
          for(const b of g.rabbits)if(a!==b)rabbitGap=Math.min(rabbitGap,Math.hypot(a.x-b.x,a.z-b.z))
        }
        ducks.update(far,p.time,.05,0);
        for(const a of ducks.family){
          depth=Math.max(depth,wv.bed(a.x,a.z));
          for(const b of ducks.family)if(a!==b)gap=Math.min(gap,Math.hypot(a.x-b.x,a.z-b.z)/(a.size+b.size));
        }
        if(i<220){
          spring.update({...p,x:-43,z:-61,y:wv.bed(-42.89,-67.8)},.05,deer);
          if(spring.mode==='drink')drink++
        }
      }
      return {depth,gap,spread,rabbitGap,leaders:[...heads],alarm,drink,end:Math.hypot(fawn.x-dam.x,fawn.z-dam.z)}
    }""")
    print('Fixed step',stats,flush=True)
    assert stats['depth']<-.1 and stats['gap']>.39 and stats['drink']>0,stats
    assert stats['spread']<4 and stats['end']<2.1 and stats['alarm'],stats
    assert len(stats['leaders'])>=2 and stats['rabbitGap']>.48,stats
    assert not errors,errors
    d.close()

with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:test(gl)
    browser.close()
