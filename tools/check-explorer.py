"""Check the explorer, audio output and touch input in Chromium. Use --compat for WebGL2."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import base64
import sys

docs = Path(__file__).resolve().parents[1] / 'docs'
handler = partial(SimpleHTTPRequestHandler, directory=str(docs))
flags = ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader',
         '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader',
         '--enable-features=Vulkan', '--disable-vulkan-surface']
pause = """Object.defineProperty(window,'__fw',{configurable:true,set(v){
    Object.defineProperty(this,'__fw',{value:v,configurable:true});v.pause()
}});"""
with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',args=flags)
    url = f'http://127.0.0.1:{server.server_port}/scene.html?view=walk'
    page = browser.new_page(viewport={'width':360,'height':680},has_touch=True)
    page.set_default_timeout(150000)
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    page.add_init_script(pause)
    page.add_init_script("""const connect=AudioNode.prototype.connect;
        AudioNode.prototype.connect=function(dest,...args){
          if(dest===this.context.destination){
            const probe=this.context.createAnalyser();
            connect.call(this,probe);
            window.audible=()=>{
              const a=new Float32Array(probe.fftSize);
              probe.getFloatTimeDomainData(a);
              return a.some(x=>Math.abs(x)>.001);
            };
          }
          return connect.call(this,dest,...args);
        };""")
    page.goto(url+('&backend=webgl2' if '--compat' in sys.argv else ''))
    page.wait_for_function("window.__fusedReady || document.querySelector('dialog').open")
    assert page.evaluate("window.__fusedReady && __fw.hero.active"),errors
    assert not page.is_visible('#panel') and not page.is_visible('#fpsbadge')
    assert not page.is_visible('#hint') and not page.is_visible('#loadmsg')
    def advance(n):
        return page.evaluate("""n=>{
          for(let i=0;i<n;i++)__fw.hero.update(1/30);
          return __fw.hero.state;
        }""",n)
    page.locator('#paneltab').tap()
    page.locator('#music').tap()
    page.wait_for_function("__fw.sound.context?.state==='running'")
    page.wait_for_function("window.audible()",timeout=20000)
    page.locator('#music').tap()
    page.wait_for_function("__fw.sound.context.state==='suspended'")
    page.locator('#effects').tap()
    page.wait_for_function("__fw.sound.context.state==='running'")
    page.evaluate('__fw.step()')
    page.wait_for_timeout(550)
    page.wait_for_function("window.audible()",timeout=20000)
    assert page.evaluate("__fw.sound.enabled.effects && !__fw.sound.enabled.music")
    page.locator('#panelhide').tap()
    page.locator('#act').tap()
    page.locator('#poses button').first.tap()
    assert advance(4)['pose']=='挥手'
    page.locator('#rise').tap()
    assert advance(6)['air'] and not advance(35)['air']
    pad=page.locator('#pad').bounding_box()
    x,y=pad['x']+pad['width']/2,pad['y']+pad['height']/2
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x,y-38)
    assert advance(20)['z']<22
    page.mouse.up()
    page.locator('#pace').tap()
    page.keyboard.down('w')
    s=advance(360)
    print('Wade',s,flush=True)
    assert s['swimming'] and not s['air']
    page.keyboard.up('w')
    page.locator('#paneltab').tap()
    page.locator('[data-view="swim"]').tap()
    page.locator('#pace').hover()
    page.mouse.down()
    assert advance(45)['depth']>2
    page.mouse.up()
    assert page.evaluate("""()=>{
       __fw.step();return __fw.camera.position.y<0 && __fw.renderer.domElement.toDataURL().length>14000
    }""")
    page.keyboard.down('e')
    assert advance(58)['depth']==0
    page.keyboard.up('e')
    page.keyboard.down('s')
    s=advance(1100)
    page.keyboard.up('s')
    print('Return',s,flush=True)
    assert not s['swimming'] and s['z']>15
    page.locator('#leave').tap()
    assert not page.is_visible('#travel')
    page.evaluate("__fw.setView('flight')")
    assert page.is_visible('#cockpit')
    page.evaluate("__fw.setView('trail')")
    assert not page.is_visible('#cockpit') and advance(1)['y']>9
    page.evaluate("__fw.setView('lakeside');__fw.step()")
    assert advance(1)['y']>0
    for name in ['shrine','meadow','vineyard','rampart','waterfront']:
        page.evaluate('view=>__fw.setView(view)',name)
        a=advance(1)
        page.keyboard.down('w')
        b=advance(12)
        page.keyboard.up('w')
        assert (a['x']-b['x'])**2+(a['z']-b['z'])**2>.25,(name,a,b)
    page.locator('#perspective').tap()
    assert advance(1)['cameraDistance']==0
    page.keyboard.press('v')
    assert advance(5)['cameraDistance']>.86
    page.evaluate("__fw.setView('trail')")
    page.keyboard.down('d')
    s=advance(80)
    assert 78<s['x']<78.5,s
    assert abs(advance(20)['phase']-s['phase'])<.001
    page.keyboard.up('d')
    page.evaluate('__fw.hero.state.yaw=-Math.PI/2')
    assert advance(1)['cameraDistance']<1
    page.evaluate('__fw.hero.state.yaw=0')
    assert advance(30)['cameraDistance']>3
    for name,kind in [('catwalk','kittens'),('burrow','rabbits'),('duckling','ducks'),('shrine','deer')]:
        page.evaluate('name=>{__fw.setView(name);__fw.step();__fw.step()}',name)
        def reaction():
            return page.evaluate("""kind=>{
              const f=__fw;
              const group=f.life.wildlife.groups.find(g=>g.name===kind)?.active ||
                f.land.regions.sites.find(g=>g.name===kind)?.family;
              return group.animals.map(a=>[a.close,a.greeting,a.tapped])
            }""",kind)
        assert any(a[0] for a in reaction()),(kind,reaction())
        page.locator('#nearby').tap()
        s=advance(4)
        assert s['pose']=='挥手' and s['greeting']
        page.evaluate('__fw.step()')
        assert any(a[1]==s['greeting'] for a in reaction()),(kind,reaction())
        assert not advance(70)['pose']
    page.evaluate("__fw.setView('pier')")
    page.locator('#nearby').tap()
    s=advance(36)
    assert s['pose']=='垂足' and 375.6<s['z']<375.72 and s['y']>1.3,s
    page.keyboard.press('f')
    assert not advance(1)['pose']
    page.keyboard.press('f')
    page.keyboard.down('s')
    assert not advance(16)['pose']
    page.keyboard.up('s')
    page.evaluate("__fw.setView('trail')")
    assert not page.is_visible('#nearby')
    for name in ['egret','cows']:
        assert page.evaluate("""name=>{
            const f=__fw;
            f.setView(name);
            const site=f.land.regions.sites.find(s=>s.name===name);
            const walker={active:true,x:site.x,y:name==='egret'?0:14,z:site.z+2};
            f.land.update(f.camera,.03,walker);
            f.land.update(f.camera,.03,walker);
            if(!site.family.animals.some(a=>a.close))return false;
            walker.greeting=71;
            f.land.update(f.camera,.03,walker);
            return site.family.animals.some(a=>a.greeting===71);
        }""",name),name
    for name in ['koi','shoal']:
        assert page.evaluate("""name=>{
            const f=__fw,fish=f.land.regions.fish;
            f.setView(name);
            const swimmer={active:true,x:name==='koi'?-266:-20,z:name==='koi'?429:299,
                           y:0,swimming:true,motion:0};
            f.land.update(f.camera,.03,swimmer);
            if(fish.active!==name||fish.tapped>=0)return false;
            swimmer.motion=1;
            f.land.update(f.camera,.03,swimmer);
            const first=fish.tapped;
            f.land.update(f.camera,.03,swimmer);
            return first>=0&&first===fish.tapped;
        }""",name),name
    # Track the resident clownfish, its two fin drives and macro pass. Also
    # exercise the direct path when looking away, surfacing and visiting a lake.
    reef=page.evaluate("""()=>{
      const f=__fw,h=f.hero;f.setView('reef');f.step();
      const scene=h.view(),fish=scene.getObjectByName('Amphiprion');
      const clock=fish.children[0].material.uniforms.pulse.value;
      const start=fish.position.clone(),pos=start.clone();
      const report={...f.renderer.info.render,step:0,turn:0};
      let heading=fish.rotation.y,wave=clock.x,fin=clock.w;
      for(let i=0;i<600;i++){
        h.update(1/30);h.view();
        const a=fish.rotation.y-heading;
        report.turn=Math.max(report.turn,Math.abs(Math.atan2(Math.sin(a),Math.cos(a))));
        report.step=Math.max(report.step,fish.position.distanceTo(pos));
        pos.copy(fish.position);heading=fish.rotation.y;
        if(!(clock.x>wave&&clock.w>fin&&fish.visible&&pos.distanceTo(start)<.32))
          throw Error('Lost host or stalled fin at '+i);
        wave=clock.x;fin=clock.w;
      }
      h.state.yaw=Math.PI;f.step();
      if(!scene.lens||!scene.getObjectByName('Anemone').visible)throw Error('Missing host');
      h.state.z=-62.49;h.state.yaw=0;
      for(let i=0;i<12;i++){h.update(1/30);h.view()}
      f.step();
      if(!(h.state.y>-2.6))throw Error('Diver passed into rock');
      h.state.z=-83;f.step();
      if(fish.visible||scene.lens||scene.children.some(m=>m.name==='Coral'&&m.visible))
        throw Error('Reef followed swimmer');
      f.setView('lotus');f.step();
      if(fish.visible||h.view().lens)throw Error('Saltwater habitat visible in lake');
      f.setView('reef');f.step();
      if(h.view().getObjectByName('Amphiprion')!==fish)throw Error('Recreated reef');
      return report;
    }""")
    print('Macro reef',reef,flush=True)
    assert 0<reef['turn']<.1 and 0<reef['step']<.009,reef
    assert 0<reef['calls']<=20 and 0<reef['triangles']<175000,reef
    # Track real fish transforms over eight seconds without GPU readbacks.
    for view,count,species in [('reef',24,7),('lotus',14,4)]:
        report=page.evaluate("""([view,count])=>{
          const f=__fw; f.setView(view); f.step();
          const school=f.hero.view().children.find(m=>m.visible&&m.material?.uniforms?.swim);
          const {pose,swim}=school.material.uniforms;
          const types=new Set();
          school.geometry.attributes.coat.array.forEach((x,i)=>{
            if(i%4===3&&x>=10)types.add(x)
          });
          let stride=0,yaw=0,prev;
          for(let i=0;i<240;i++){
            f.hero.update(1/30);f.hero.view();
            const now=pose.value.slice(0,count).map((m,j)=>{
              const e=m.elements;
              return [e[12],e[14],Math.atan2(e[8],e[10]),swim.value[j].x];
            });
            if(prev)now.forEach(([x,z,a,phase],j)=>{
              const [px,pz,b,t]=prev[j];
              if(!(phase>t))throw Error('Tail phase stalled');
              yaw=Math.max(yaw,Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b))));
              stride=Math.max(stride,Math.hypot(x-px,z-pz));
            });
            prev=now;
          }
          return [types.size,stride,yaw,f.hero.state.diving];
        }""",[view,count])
        print(view,report,flush=True)
        assert report[0]==species and 0<report[1]<.11 and 0<report[2]<.17 and report[3], report
    page.evaluate("__fw.setView('trail')")
    page.locator('#paneltab').tap()
    page.locator('#effects').tap()
    page.wait_for_function("__fw.sound.context.state==='suspended'")
    # Two alternating shallow steps. A planted wake must stay in world space
    # after the ankle moves on, then clear on leaving the trail.
    page.evaluate("""()=>{
      const f=__fw;f.setView('walk');f.step();
      if(!f.scene.getObjectByName('Boot contact').visible)throw Error('No boot shadow');
      Object.assign(f.hero.state,{z:13,y:-.1,phase:0,air:false});
    }""")
    page.keyboard.down('w')
    def ripples():
        return page.evaluate("""()=>{
          const f=__fw;f.step();
          const u=f.scene.getObjectByName('Bottle Sea').material.uniforms;
          return [u.stepA.value.toArray(),u.stepB.value.toArray(),
                  f.scene.getObjectByName('Boot contact').visible];
        }""")
    advance(10)
    a=ripples()
    advance(14)
    b=ripples()
    page.keyboard.up('w')
    print('Footfalls',a,b,flush=True)
    assert not a[2] and a[0][2]>0 and a[1][2]<0 and a[0]==b[0] and b[1][2]>a[0][2],(a,b)
    page.evaluate("__fw.setView('tide')")
    c=ripples()
    assert not c[2] and c[0][2]<0 and c[1][2]<0
    assert not errors and not page.is_visible('dialog'),errors
    browser.close()
    server.shutdown()
    print('OK explorer, input, diving, audio and camera transitions')
