"""Play through all four goals with real input and accelerated simulation."""
import os, json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'docs/windvale'
flags = ['--enable-unsafe-webgpu', '--enable-unsafe-swiftshader',
         '--use-angle=swiftshader', '--use-vulkan=swiftshader',
         '--enable-features=Vulkan', '--disable-gpu-watchdog']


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

def play(browser, base, gl):
    page = browser.new_page(viewport={'width': 393, 'height': 852}, has_touch=True)
    # The legacy culling and expedition fixtures use the original hillside seed.
    page.add_init_script("localStorage.setItem('windvale-bay','0')")
    errors = []
    page.on('pageerror', lambda ex: errors.append(str(ex)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.goto(base + '?inspect' + ('&backend=webgl2' if gl else ''))
    js = page.evaluate
    tap = lambda name: tap_ui(page,name)

    def ready():
        page.wait_for_function('window.wv || document.getElementById("problem").textContent', timeout=60000)
        assert not page.locator('#problem').text_content(), page.locator('#problem').text_content()
        assert js('!!wv.renderer.isWebGPU') == (not gl)

    ready()
    budget = json.loads(Path(__file__).with_name('quality.json').read_text())['budget']
    stats = js('wv.renderer.info.render')
    if not gl:
        n=js('wv.renderer.grassCount()')
        assert stats['grassIndirect'] and 0<n<3873,n
        assert js('(async()=>{const r=wv.renderer;wv.draw();const a=r.domElement.toDataURL();r.skipTerrain=true;wv.draw();const b=r.domElement.toDataURL(),m=await r.grassCount();r.skipTerrain=false;wv.draw();return a===b&&m===2143&&await r.grassCount()<m})()')
        stats['grassTufts']=n
        stats['triangles']+=5*n
    print('393 × 852 opening pass', stats, flush=True)
    for key in ('calls', 'triangles'):
        assert 0 < stats[key] <= budget[key], (key, stats[key], budget[key])
    if not gl:
        assert stats['grassGroups']==300 and not js('wv.renderer.fine')
    # Keep the exact seeds. The trimmed and full draws use the same
    # pose, light, reflections and render size, with no intervening tick.
    assert js("""async()=>{
      const {renderer:r,draw,world:{grass:g},s}=wv;
      const snapshot=()=>r.domElement.toDataURL();
      const before=s.time;
      draw();const trimmed=snapshot(),v=g.geometry.attributes.sprig.version;
      draw();if(g.geometry.attributes.sprig.version!==v)return false;
      draw(true);const untrimmed=snapshot(),all=r.info.render.triangles;
      draw();const restored=snapshot();
      return all>2*r.info.render.triangles&&s.time===before&&
        trimmed===untrimmed&&trimmed===restored;
    }""")
    # A small pan should update the edge without copying the interior.
    # A larger pan then invalidates the old selection completely.
    assert js("""()=>{
      const {camera:c,renderer:r,draw,scene}=wv,initial=c.quaternion.clone();
      const live=()=>scene.children.map(m=>m.geometry?.index).filter(a=>a?.liveBytes);
      const versions=new Map(live().map(a=>[a,a.version]));
      c.rotateY(.078);draw();
      if(!live().some(a=>a.version!==versions.get(a)&&a.liveStart>0))return false;
      const snapshot=()=>r.domElement.toDataURL();
      const trimmed=snapshot();draw(true);if(trimmed!==snapshot())return false;
      c.rotateY(1.91);draw();
      const distant=snapshot();draw(true);if(distant!==snapshot())return false;
      c.quaternion.copy(initial);draw();
      return true;
    }""")
    assert js("""async()=>{
      const c=wv.frameClock();
      c.wake(0);
      let active=0,idle=0;
      for(let i=0;i<120;i++)active+=Number(c.accept(i*1000/120,true,false));
      for(let i=0;i<120;i++)idle+=Number(c.accept(6000+i*1000/120,false,false));
      if(active!==60||idle!==30||!c.resting||!c.accept(7000,true,false))return false;
      let quiet=0;
      for(let i=0;i<120;i++)quiet+=Number(c.accept(28000+i*1000/120,false,false));
      if(quiet!==20||!c.resting||!c.accept(29000,true,false))return false;
      for(const t of [31000,33000,35000])c.observe(t,38);
      if(!c.accept(35100,true,false)||c.hz!==30||c.resting)return false;
      if(!c.accept(35200,true,true)||c.hz!==0)return false;
      if(!c.accept(55200,true,false)||c.hz!==60)return false;
      c.mode='30';
      let limited=0;
      for(let i=0;i<120;i++){
        const t=56000+i*1000/120;
        c.wake(t);limited+=Number(c.accept(t,true,false));
      }
      if(limited!==30||!c.accept(56999,true,true))return false;
      let done;
      const q={onSubmittedWorkDone:()=>new Promise(res=>done=res)};
      c.submitted(q);const first=done;c.submitted(q);
      if(c.accept(57100,false,true))return false;
      first();await Promise.resolve();
      done();return c.accept(57110,false,true);
    }""")
    tap('settings')
    tap('pacing')
    assert '不限' in page.locator('#pacing').text_content()
    tap('pacing')
    assert '上限 30' in page.locator('#pacing').text_content()
    tap('pacing')
    assert '智能' in page.locator('#pacing').text_content()
    if not gl:
        timing=js("""async()=>{
          const r=wv.renderer,a=[];
          r.timing=a;wv.draw();
          await r.device.queue.onSubmittedWorkDone();
          await new Promise(resolve=>setTimeout(resolve,50));
          return [r.device.features.has('timestamp-query'),a,r.timing===null];
        }""")
        assert timing[2] and (not timing[0] or len(timing[1])==1 and timing[1][0]>0),timing
        print('Optional timestamp readback',timing,flush=True)
    tap('measure')
    js('for(let i=0;i<4000;i++)wv.benchmarkTick(1/60)')
    tap('settings')
    report=page.locator('#testResult').text_content()
    assert '60.0 fps' in report and '60.0 → 60.0 fps' in report and ('WebGL2' if gl else 'WebGPU') in report,report
    tap('close')
    print('Full vs culled opening identical, idle/resume, GPU queue and local sampling OK',flush=True)
    # Check geometric limits used by the loading radius against every
    # generated cell. Verify a return trip actually rebuilds its buffers.
    residency=js("""()=>{
      const {world:{woods:w},s,traveller,renderer}=wv;
      const land=wv.scene.children.find(m=>m.geometry?.index?.count===(wv.bed(-77,81)===wv.bed(-69,96)?308160:308052));
      const mesh=traveller.mesh.geometry;
      if(!!mesh.frames!==!!renderer.isWebGPU||!land)return false;
      const cells=w.resident(),p=w.parts.find(m=>m.visible),first=p.geometry;
      let vertices=0,released=0;
      first.addEventListener('dispose',()=>released++);
      for(const m of w.parts){
        w.load(m);
        const g=m.geometry,{center:c,radius}=g.boundingSphere;
        if(radius>21||Math.hypot(Math.max(0,Math.abs(c.x-m.tile.x)-11),
            Math.max(0,Math.abs(c.z-m.tile.z)-11))>4)return false;
        vertices+=g.attributes.position.count;
      }
      w.update({x:6,y:25,z:-75});w.update(s);
      if(released!==1||first===p.geometry||!p.visible)return false;
      for(const key of ['position','paint']){
        const old=first.attributes[key].array,next=p.geometry.attributes[key].array;
        if(old.length!==next.length||!old.every((x,i)=>x===next[i]))return false;
      }
      return [cells,w.parts.length,vertices,land.geometry.attributes.position.count];
    }""")
    print('Resident, total cells, understory and terrain vertices',residency,flush=True)
    expected=[95,265072] if js('wv.bed(-77,81)===wv.bed(-69,96)') else [96,259426]
    assert residency and 0<residency[0]<=budget['resident'] and residency[1:3]==expected and residency[3]<65535
    tap('settings')
    assert page.locator('#fine').is_visible()==(not gl)
    if not gl:
        tap('fine')
        assert js('wv.renderer.fine')
        assert js('''()=>{
          const {renderer:r,draw}=wv,snap=()=>r.domElement.toDataURL();
          draw();const a=snap(),n=r.info.render.calls;
          r.fine=false;draw();const raw=snap(),m=r.info.render.calls;
          r.fine=true;draw();
          return a!==raw&&a===snap()&&m+1===n;
        }''')
        assert not page.locator('#problem').text_content()
        tap('fine')
        tap('taa')
        assert js("""()=>{
          const {camera:c,renderer:r,draw}=wv;
          if(!r.temporal||r.fine)return false;
          const q=c.quaternion.clone();
          const run=()=>{draw();return r.info.render.history};
          const size=(w,h)=>{r.setSize(w,h);return run()};
          if(run()!==1||run()!==2||r.info.render.motionDraws<4)return false;
          c.rotateY(.002);if(run()!==3)return false;
          c.rotateY(.8);if(run()!==1)return false;
          c.quaternion.copy(q);
          if(run()!==1||size(256,432)!==1||size(393,852)!==1)return false;
          const a=r.domElement.toDataURL();
          r.temporal=false;
          if(run()!==0||r.info.render.motionDraws||r.domElement.toDataURL()!==a)return false;
          r.temporal=true;return run()===1;
        }""")
        tap('fine')
        assert js('wv.renderer.fine&&!wv.renderer.temporal')
        tap('fine')
        print('TAA history, camera cuts, resizing, cold start and mode switching OK',flush=True)
    else:
        assert page.locator('#taa').is_hidden()
    tap('close')
    # The same touch control cycles through nearby subjects. The shutter
    # must not advance the world or leave the player hidden on return.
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
    # Existing tree sites and trails, ground cover, and the active set of
    # herb patches are independent of foliage animation and render quality.
    assert js("""()=>{
      const {grass,woods}=wv.world;
      const field=wv.uniforms.fieldMap.value.image;
      const cover=(x,z)=>field.data[4*((384+2*z)*768+384+2*x)+3];
      const {parts,roots}=woods;
      const active=()=>parts.filter(m=>m.visible);
      const start=active();
      if(roots.length!==375||cover(-9,52)<245||cover(0,54)>0)return false;
      if(start.length===0||start.length>=parts.length/3)return false;
      if(grass.geometry.instanceCount!==19200||grass.geometry.index.count!==15)return false;
      woods.update({x:6,y:25,z:-75});
      const north=active();
      woods.update(wv.s);
      return north.length>0&&!north.some(m=>start.includes(m))&&start.every(m=>m.visible);
    }""")
    print('Tree sites, canopy mask, grass budget and patch culling OK', flush=True)
    # Index compaction does not touch the vertex buffer or regenerate
    # the full canopy when the player stands still or switches weather.
    assert js("""()=>{
      const {air}=wv.world,g=air.mesh.geometry,index=g.index;
      const n=g.drawRange.count,v=index.version;
      if(!(n>0&&n<index.count*.55&&n%6===0))return false;
      air.update(wv.s,0);
      if(v!==index.version)return false;
      air.update(wv.s,1);
      if(air.mesh.visible)return false;
      air.update({x:-51,z:-29,y:12},0);
      if(index.version===v||g.drawRange.count<6)return false;
      air.update(wv.s,0);
      if(!air.mesh.visible||g.drawRange.count!==n)return false;
      return index.array.subarray(0,n).every(i=>i<g.attributes.position.count);
    }""")
    # Compare encoded lake-bed samples to walkable triangles on both
    # sides of the diagonal, especially near the edge of the water.
    assert js("""()=>{
      const {data,width}=wv.uniforms.landMap.value.image;
      const sample=(x,z)=>{
        const i=4*((z+192)*width+x+192);
        return (data[i]+data[i+1]/255)*128/255-32;
      };
      let tested=0;
      for(let z=-65;z<50;z++)for(let x=-65;x<65;x++){
        const a=sample(x,z),c=sample(x+1,z+1);
        if(Math.abs(a)>1.2)continue;
        for(const [u,v] of [[.83,.24],[.19,.71],[.51,.51]]){
          const b=u>v?sample(x+1,z):sample(x,z+1);
          const y=a+(b-a)*Math.max(u,v)+(c-b)*Math.min(u,v);
          if(Math.abs(y-wv.bed(x+u,z+v))>.0011)return false;
          tested++;
        }
      }
      return tested>500;
    }""")
    print('Forest light culling and shoreline triangle samples OK',flush=True)
    # A footprint survives takeoff and decays in world space. No new
    # pressure under the airborne courier, even while moving horizontally.
    assert js("""()=>{
      const {uniforms:u,s,frame}=wv;
      const at=(x,z)=>{
        const a=u.patchOrigin.value;
        const i=Math.floor((x-a.x)*6.4+64),j=Math.floor((z-a.y)*6.4+64);
        return u.pressureMap.value.image.data[4*(i+j*128)+2];
      };
      const {x,z}=s;
      if(at(x,z)<140)return false;
      Object.assign(s,{x:x+2,y:s.y+54,air:true});
      frame(.17);
      if(wv.renderer.info.render.grassGroups)return false;
      if(at(x,z)<140||at(x+2,z)>0)return false;
      frame(2.2);
      return s.air&&at(x,z)===0&&at(x+2,z)===0;
    }""")
    tap('chart')
    tap('home')
    tap('settings')
    tap('effects')
    tap('music')
    tap('dusk')
    tap('quality')
    tap('close')
    assert js("""()=>{
      const u=wv.uniforms;
      const day=u.sun.value.y;
      wv.frame(.31);
      const target=u.duskDepth.value;
      wv.frame(.02);
      return u.sun.value.y<day && u.duskDepth.value===target && target!==u.shadowTex.value;
    }""")
    print('Grass recovery and dusk shadows OK', flush=True)
    tap('jump')
    assert js('wv.s.air && !wv.s.glide')
    tap('jump')
    assert js('wv.s.glide')
    js('wv.advance(.45)')
    tap('jump')
    js('wv.advance(2)')
    assert js('!wv.s.air')
    tap('chart')
    assert page.locator('#pins button').count() == 4
    tap('home')
    # In the narrow lane, a wall used to cover the whole view behind the player.
    js("wv.place({x:-17,z:10.5});wv.orbit(.3,.07);wv.s.energy=.21;wv.frame(.02)")
    assert page.locator('#rest').text_content() == '歇到清晨'
    assert '走进' in page.locator('#action').text_content()
    tap('rest')
    assert js('wv.s.energy===1')
    assert page.locator('#dusk').text_content() == '切换黄昏'
    tap('chart')
    tap('home')
    tap('chart')
    tap('errand')
    js('wv.orbit(0,.091)')
    # Simulate holding the joystick during the first steps.
    pad = page.locator('#pad').bounding_box()
    page.mouse.move(pad['x'] + pad['width']/2, pad['y'] + 10)
    page.mouse.down()
    js('wv.advance(.5)')
    page.mouse.up()
    assert js('wv.s.z < 52')
    for goal in range(4):
        page.keyboard.down('w')
        report = js('''i=>{
          const {s,goals}=wv, g=goals[i];
          let swim=0,climb=0,n=0;
          for(;n<4500;n++){
            wv.orbit(Math.atan2(g.x-s.x,s.z-g.z),.1);
            wv.advance(1/90);
            if(s.swimming)swim++;
            if(s.climb)climb++;
            if(Math.hypot(g.x-s.x,g.z-s.z)<4.65&&!document.querySelector('#action').hidden)break;
          }
          wv.frame(1/90);
          return {goal:g.title,n,swim,climb,x:s.x,z:s.z};
        }''', goal)
        page.keyboard.up('w')
        print(report, flush=True)
        assert report['n'] < 4500
        if goal == 2:
            assert report['swim'] and report['climb']
        if goal % 2:
            tap('action')
        else:
            page.keyboard.press('e')
        if goal < 3:
            js('wv.frame(.08)')
            assert page.locator('#action').text_content() == '乘风起飞'
        if goal == 0:
            assert page.locator('#dest').text_content() == '穗禾'
            tap('chart')
            page.locator('#pins button').nth(1).tap()
            js("wv.frame(.02)")
            assert page.locator('#dest').text_content() == '雾松林'
        assert js('wv.save.mask') == min(7, 2**(goal+1)-1)
    assert js('wv.save.done && wv.s.y===53')
    js('wv.frame(.025)')
    assert not errors, errors
    page.reload()
    ready()
    assert js('wv.save.done')
    def meet(index):
        js("""i=>{
          const p=wv.world.people[i];
          wv.place({x:p.x,z:p.z-1.62});
          wv.frame(.06);
          wv.frame(.05);
        }""", index)
        assert page.locator('#action').text_content().startswith('交谈')
        tap('action')
        assert page.locator('#chat').is_visible()

    meet(0)
    tap('later')
    assert js('wv.save.letter===0')
    meet(0)
    tap('reply')
    assert js("wv.save.letter===1")
    page.reload()
    ready()
    assert js("wv.save.letter===1 && wv.save.done")
    tap('chart')
    tap('errand')
    meet(1)
    tap('reply')
    assert js("wv.save.letter===2")
    page.reload()
    ready()
    assert js("wv.save.letter===2 && wv.save.done")
    # Verify both counters from the customer side, including the visible
    # delivery reward on a freshly loaded save.
    for i in (0, 1):
        js("""i=>{
          const p=wv.world.people[i];
          wv.place({x:p.x,z:p.z-.86});wv.orbit(0,.06);
        }""", i)
        page.keyboard.down('w')
        js('wv.advance(.72);wv.frame(.02)')
        page.keyboard.up('w')
        assert js("""i=>{
          const p=wv.world.people[i],gap=wv.s.z-p.z;
          return p.task==='greet'&&gap>1.09&&gap<1.45&&(i||p.chime.visible);
        }""", i)
    print('Market counters, greetings and chime after delivery OK', flush=True)
    if not gl:
        assert js("""async()=>{
          wv.place({x:11,z:3.5});wv.orbit(1.45,.18);wv.frame(.04);
          const r=wv.renderer;
          return r.info.render.grassIndirect&&await r.grassCount()===0;
        }""")
        js("wv.place({x:4,z:-25.6});wv.orbit(.2,.55);wv.frame(.04)")
        assert js("wv.s.swimming&&!wv.uniforms.waveMap.value")
        page.keyboard.down('w')
        js("for(let i=0;i<6;i++)wv.frame(1/15)")
        page.keyboard.up('w')
        assert js("""async()=>{
          const {renderer:r,uniforms:u,frame,place,draw}=wv,d=r.device;
          async function sample(){
            const b=d.createBuffer({size:131072,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST});
            const e=d.createCommandEncoder();
            e.copyTextureToBuffer({texture:u.waveMap.value.texture},{buffer:b,bytesPerRow:1024},[128,128]);
            d.queue.submit([e.finish()]);await b.mapAsync(GPUMapMode.READ);
            // Positive half-floats are ordered by their integer bit patterns.
            const a=new Uint16Array(b.getMappedRange());
            let area=0;
            for(let i=0;i<a.length;i++){
              if((a[i]&32767)>=31744)throw Error("non-finite wave");
              if(i%4===0&&(a[i]&32767)>5145)area++; // |height| > 1 mm
            }
            b.destroy();return area;
          }
          const active=await sample();
          draw();const wet=r.domElement.toDataURL();
          u.waveBox.value.z=0;draw();
          if(wet===r.domElement.toDataURL())return false;
          for(let i=0;i<5;i++)frame(1/15);
          if(!active||await sample()<=active)return false;
          place({x:4,z:-4.6});
          return u.waveMap.value===null&&u.waveBox.value.z===0;
        }""")
        print('Empty indirect draw, lake wave, spreading residual and teleport reset OK',flush=True)
    # Both streams leave three rock shelves and meet the lake.
    # Walk into the shallows and climb the west bank without a teleport.
    assert js("""()=>{
      const [a,b,c,d]=wv.uniforms.pools.value.toArray();
      if(Math.abs(a-c)<3||wv.bed(a,b)>=0||wv.bed(c,d)>=0)return false;
      for(const z of [-73,-64,-56]){
        if(wv.bed(-12,z)-wv.bed(-12,z+1)<5)return false;
      }
      wv.place({x:-15.3,z:-50.6});wv.frame(.04);
      return wv.s.swimming;
    }""")
    page.keyboard.down('w')
    crossing = js("""()=>{
      let swim=0,climb=0,cycles=0;
      for(let i=0;i<2200&&wv.s.z>-76;i++){
        const {phase,y}=wv.s;
        wv.advance(1/90);
        if(wv.s.climb&&wv.s.grade>4&&wv.s.y>y+.02&&(wv.s.phase-phase)>3.6*(wv.s.y-y))cycles++;
        if(wv.s.swimming)swim++;
        if(wv.s.climb)climb++;
      }
      return {swim,climb,cycles,y:wv.s.y,z:wv.s.z};
    }""")
    page.keyboard.up('w')
    print('Cascades',crossing,flush=True)
    assert crossing['cycles']>90
    assert crossing['swim'] and crossing['climb'] and crossing['y']>23 and crossing['z']<=-76
    # Startle the stag and check that its legs move it away.
    assert js("""()=>{
      const d=wv.world.deer[0];
      wv.place({x:d.x,z:d.z-2.6});
      const x=d.x,z=d.z;wv.frame(.11);
      return d.mode==='flee'&&Math.hypot(x-d.x,z-d.z)>.015;
    }""")
    # The mill current must push a deployed glider upwards.
    assert js("""()=>{
      wv.place({x:-32,z:25.4});
      const y=wv.s.y;
      wv.jump();wv.jump();wv.advance(.35);
      return wv.s.glide && wv.s.vy>4 && wv.s.y>y+1;
    }""")
    print('Delivery, save, deer and updraft OK', flush=True)
    tap('chart')
    page.locator('#pins button').first.tap()
    js('wv.frame(.016)')
    tap('action')
    js('wv.advance(.75)')
    assert js('wv.s.air && wv.s.y>16')
    tap('settings')
    tap('reset')
    assert js('wv.save.done')
    tap('reset')
    assert not js('wv.save.mask || wv.save.done || wv.save.letter')
    assert not errors, errors
    assert js('wv.uniforms.cloudMap.value.image.width===512')
    tap('settings')
    tap('quality')
    tap('quality')
    tap('rain')
    assert page.locator('#rain').get_attribute('aria-pressed') == 'true'
    tap('close')
    js('wv.frame(6)')
    assert js('wv.world.grass.geometry.instanceCount===14400')
    if not gl:
        assert js('wv.renderer.info.render.grassGroups===225')
        assert 0<js('wv.renderer.grassCount()')<=14400
    assert js('wv.uniforms.skySteps.value===8&&wv.uniforms.weather.value.x>.92&&wv.uniforms.weather.value.z>.65')
    page.reload()
    ready()
    assert js("wv.world.climate.mode==='rain'")
    js('wv.frame(6)')
    tap('settings')
    tap('fog')
    tap('close')
    js('wv.frame(6)')
    assert js("""()=>{
      const {x,y,z}=wv.uniforms.weather.value;
      return x<.05&&y>.95&&z>.28;
    }""")
    tap('settings')
    tap('auto')
    tap('close')
    assert js("""()=>{
      const {target}=wv.world.climate;
      return target(60)[1]>.6&&target(135)[0]===1&&target(375)[0]===1&&target(242)[1]===0;
    }""")
    tap('settings')
    tap('clear')
    tap('close')
    js('wv.frame(7)')
    assert js("wv.uniforms.weather.value.y<.03&&wv.world.climate.mode==='clear'")
    assert js("""()=>{
      const {world,uniforms,save}=wv;
      const field=uniforms.laneMap.value.image;
      const lane=(x,z,c)=>field.data[4*(Math.floor(256+3*x)+512*Math.floor(256+3*z))+c];
      if(lane(-23.7,15.24,0)<180||lane(59.91,-19.08,1)<180)return false;
      const far={x:140,y:0,z:100,time:wv.s.time};
      for(const [i,p] of world.people.entries()){
        const tasks=new Set(),tools=new Set();
        uniforms.weather.value.x=0;
        for(let j=0;j<500;j++){
          far.time+=.05;p.update(far,.05,save);
          tasks.add(p.task);
          if(p.task==='work')tools.add(i?p.tool.rotation.y:p.tool.position.y);
        }
        if(!['work','walk','inspect'].every(k=>tasks.has(k))||tools.size<10)return false;
        uniforms.weather.value.x=1;
        for(let j=0;j<60;j++){far.time+=.05;p.update(far,.05,save)}
        if(p.task!=='work'||p.work<.94)return false;
      }
      return true;
    }""")
    print('Lanes, lamps, daily work and shelter in rain OK', flush=True)
    print('Weather, persistence, damp surfaces and automatic cycle OK', flush=True)
    assert not errors, errors
    # Freeze a real airborne pose, orbit, export and return without
    # advancing movement or changing the player's view controls.
    tap('jump')
    js('wv.frame(.29)')
    tap('jump')
    js('wv.frame(.17)')
    frozen = js('[wv.s.time,wv.s.x,wv.s.y,wv.s.z,wv.s.energy]')
    tap('settings')
    tap('compose')
    assert page.locator('#hud').is_hidden()
    assert page.locator('#lens').text_content() == '远景'
    tap('lens')
    tap('reverse')
    page.mouse.move(181, 300)
    page.mouse.down()
    page.mouse.move(226, 317)
    page.mouse.up()
    page.mouse.wheel(0, -178)
    tap('snap')
    page.wait_for_function('document.querySelector("#still").naturalWidth>0')
    assert js("""async()=>{
      const im=document.querySelector('#still'),c=document.createElement('canvas');
      const blob=await (await fetch(im.src)).blob();
      c.width=32;c.height=48;
      const g=c.getContext('2d');
      g.drawImage(im,0,0,32,48);
      return new Set(g.getImageData(0,0,32,48).data).size>80&&blob.type==='image/png'&&
        im.naturalWidth===wv.renderer.domElement.width;
    }""")
    tap('retake')
    js('wv.frame(.4)')
    assert js('[wv.s.time,wv.s.x,wv.s.y,wv.s.z,wv.s.energy]') == frozen
    tap('leave')
    js('wv.frame(.05)')
    assert js('wv.s.glide && wv.s.time>'+str(frozen[0]))
    page.keyboard.press('p')
    assert page.locator('#studio').is_visible()
    page.keyboard.press('Escape')
    assert page.locator('#hud').is_visible()
    print('Freeze, camera, PNG export and mid-flight resume OK', flush=True)
    errors_mm = js("""()=>{
      const {traveller:r,wing}=wv,st={...wv.s,x:0,z:54,y:wv.bed(0,54),land:0,ring:0,
        motion:1,running:true,climb:false,swimming:false,face:0,air:false,glide:false,bank:0};
      const point=r.mesh.position.clone(),anchor=point.clone();
      let slip=0,gap=0;
      // Sampling a cloned airborne state leaves gait at its previous value.
      // Match the three rates used by move() and measure every contact.
      for(const [gait,rate] of [[0,2.88],[.5,2.425],[1,1.97]]){
        st.gait=gait;st.running=gait>0;
        for(let n=0;n<=32;n++){
          st.phase=2*Math.PI*n/32;
          r.pose(st,1);
          for(const {side,foot} of r.limbs){
            const a=st.phase+(side<0?Math.PI:0),c=Math.atan2(Math.sin(a),Math.cos(a));
            if(Math.abs(c)<.65)slip=Math.max(slip,Math.abs(foot.matrixWorld.elements[14]-c/rate));
          }
        }
      }
      for(let i=-5;i<=5;i++){
        Object.assign(st,{air:true,glide:true,bank:i/5,face:i*.77,time:1+i*.1});
        r.pose(st,.032);wing(st);wing.mesh.updateMatrixWorld(true);
        for(const {side,elbow} of r.limbs){
          anchor.set(side*.393,-.333,-.16).applyMatrix4(wing.mesh.matrixWorld);
          point.set(0,-.282,0).applyMatrix4(elbow.matrixWorld).applyQuaternion(r.mesh.quaternion).add(r.mesh.position);
          gap=Math.max(gap,point.distanceTo(anchor));
        }
      }
      return [slip*1000,gap*1000];
    }""")
    print('Stride and grip errors (mm)', errors_mm, flush=True)
    assert errors_mm[0] < 25 and errors_mm[1] < 1
    # Visit the eastern reeds and upper cascades on both renderers.
    assert js("""()=>{
      const {world,place,frame}=wv;
      place({x:11,z:3.5});frame(.04);
      let pads=0;
      for(const part of world.woods.parts)if(part.visible){
        const a=part.geometry.attributes.paint;
        for(let i=0;i<a.count;i++)if(a.getW(i)===2)pads++;
      }
      place({x:-10,z:-62});frame(.04);
      return pads>180&&world.air.mesh.visible;
    }""")
    # End the run with a fixed-step wildlife simulation, including an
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
    print('Wildlife lens, rain cover, brood spacing and avoidance OK',flush=True)
    assert not errors, errors
    # Swim onto the pier without using the map, then try touch guidance.
    js('wv.place({x:-3.4,z:-49.6});wv.advance(.05)')
    assert js('wv.s.swimming')
    page.keyboard.down('w')
    js('wv.advance(.49)')
    page.keyboard.up('w')
    assert js('!wv.s.swimming && wv.s.y >= .24 && !wv.s.air')
    tap('chart')
    tap('path')
    tap('action')
    js('wv.advance(.35)')
    page.keyboard.down('w')
    js('wv.advance(.05)')
    page.keyboard.up('w')
    assert js('document.querySelector("#action").textContent==="循迹前行"')
    # Sample the real controller at 90 Hz including the corners and the
    # return descent. No teleports, climbing, missing floor or water dips.
    walk = """index=>{
      const {s,trail,advance,frame}=wv, a=trail[index];
      for(let i=0;i<2400;i++){
        advance(1/90);
        if(s.air||s.swimming||s.climb||Math.abs(s.y-wv.surface(s.x,s.z,s.y))>.03)
          throw Error('footing '+[s.x,s.y,s.z]);
        if(Math.hypot(a.x-s.x,a.y-s.y,a.z-s.z)<.23){
          frame(.034);
          return document.querySelector('#action').textContent;
        }
      }
      throw Error('blocked '+[s.x,s.y,s.z]);
    }"""
    for i, name in enumerate(('泉音','岩音','林音')):
        tap('action')
        assert name in js(walk, js('wv.relics[%d].index'%i))
        tap('action')
        assert js('wv.save.echo') == (2 << i)-1
        assert str(i+1)+' / 3' in page.locator('#goal').text_content()
    tap('action')
    assert '循迹' not in js(walk,0)
    page.reload()
    ready()
    assert js('wv.save.echo===7')
    # Every launch uses the real button and the saved three-note gate.
    def return_to_gate():
        tap('chart')
        tap('summitTrip')
        js('wv.frame(.03)')
        assert page.locator('#jumpLabel').text_content()=='乘风'
    return_to_gate()
    tap('jump')
    js("wv.advance(2)")
    assert js("!!wv.s.draft && wv.s.y>28")
    page.keyboard.down('d')
    js("wv.advance(.1)")
    page.keyboard.up('d')
    assert js("!wv.s.draft && wv.s.glide")
    return_to_gate()
    tap('jump')
    path = js("""()=>{
      const {s,advance,frame}=wv;
      let height=0,step=0;
      for(let i=0;i<610;i++){
        const x=s.x,y=s.y,z=s.z;
        advance(1/90);
        step=Math.max(step,Math.hypot(x-s.x,y-s.y,z-s.z));
        height=Math.max(height,s.y);
        if(i===300)frame(.028);
        if(!s.air)break;
      }
      frame(.02);
      return [height,step,s.x,s.y,s.z,s.air];
    }""")
    print('Thermal peak, max step and landing',path,flush=True)
    assert 55<path[0]<56 and path[1]<.3 and abs(path[2]+46)<.5 and path[3]==53 and not path[5]
    page.keyboard.down('w')
    js('wv.advance(.46);wv.frame(.022)')
    page.keyboard.up('w')
    assert '花铃' in page.locator('#action').text_content()
    tap('action')
    assert js('wv.save.bloom')
    page.reload()
    ready()
    assert js('wv.save.bloom&&wv.save.echo===7')
    tap('chart')
    tap('bloomTrip')
    js('wv.frame(.05)')
    assert js('wv.s.y===53 && wv.world.wind.tree.visible')
    assert js("""()=>{
      const {grove}=wv.world;
      const near={x:-36,y:3,z:-66},far={x:-38,y:5,z:-78};
      for(let i=0;i<32;i++)grove.update(near,3+i*.05,.05,0);
      const alarm=grove.alarm>.8&&grove.climb>.9;
      for(let i=0;i<215;i++)grove.update(far,5+i*.05,.05,0);
      const actors=grove.subjects();
      return alarm&&grove.alarm<.01&&grove.climb<.01&&grove.perches.length>40&&
        actors.length===2&&actors.every(a=>Number.isFinite(a.y)&&Number.isFinite(a.face));
    }""")
    tap('settings')
    tap('reset')
    tap('reset')
    assert js('wv.save.echo===0&&!wv.save.bloom')
    # Play straight through the course. Check actual joint transforms, not
    # just the traveller's origin, including intermediate poses at 90 Hz.
    tap('chart')
    tap('ridge')
    assert page.locator('#action').text_content()=='沿脊前行'
    tap('action')
    ridge=js("""()=>{
      const {s,traveller:r,bridge}=wv,p=r.mesh.position.clone(),target=p.clone();
      let count=0,previous=null,grips=0,error=0,clearance=1,load=0;
      for(let i=0;i<740;i++){
        wv.advance(1/90);
        const v=s.vault;
        if(v&&!previous)count++;
        previous=v;
        if(s.air||s.climb)throw Error('Lost course at '+s.z);
        load=Math.max(load,bridge.dip);
        if(!v)continue;
        r.pose(s,1/90);
        const low=v.a.low;
        for(const {side,elbow,knee,foot} of r.limbs){
          if(v.u>.24&&v.u<(low?.405:.54)){
            p.set(0,-.282,0).applyMatrix4(elbow.matrixWorld);
            target.set(side*(low?.226:.26),v.top+.036-s.y,(v.lip-s.z)*v.dir-(low?0:.046));
            error=Math.max(error,p.distanceTo(target));grips++;
          }
          for(const [joint,y,z,radius] of [[knee,0,0,.096],[foot,0,0,.094],
                                           [foot,-.094,-.159,0],[foot,-.094,.068,0]]){
            p.set(0,y,z).applyMatrix4(joint.matrixWorld);
            const dx=s.z+p.z-v.lip,h=s.y+p.y-v.top;
            const free=low?Math.hypot(dx,h+.21)-.21:Math.max(dx,h);
            clearance=Math.min(clearance,free-radius);
          }
        }
      }
      wv.frame(.016);
      return {count,grips,error,clearance,load,dip:bridge.dip,y:s.y,z:s.z};
    }""")
    print('Ridge contacts and spring response',ridge,flush=True)
    assert ridge['count']==3 and ridge['grips']>140 and ridge['error']<.001
    assert ridge['clearance']>-.002 and .09<ridge['load']<.24 and abs(ridge['dip'])<.002
    assert abs(ridge['y']-23.17)<.001 and 57<ridge['z']<57.15
    tap('action')
    assert js('wv.world.ridge.hit>0 && wv.s.ring>0')
    tap('jump')
    page.keyboard.down('w')
    js('wv.advance(.66)')
    tap('jump')
    js('wv.frame(.04)')
    page.keyboard.up('w')
    assert js('wv.s.glide && wv.s.z<54.5')
    # A manual reversal takes over the walk and plants both hands on
    # the other side of the log. The path underneath the bridge stays open.
    tap('chart')
    tap('ridge')
    tap('action')
    # Swing the lens into the wall, then back towards the open apron.
    assert js("""()=>{
      wv.advance(1.7);
      const radius=()=>Math.hypot(wv.camera.position.x-wv.s.x,wv.camera.position.z-wv.s.z);
      wv.orbit(Math.PI,0);wv.view();
      const close=radius();
      wv.orbit(0,0);wv.view();
      const first=radius();
      for(let i=0;i<54;i++)wv.view();
      return close<2.6&&first>close&&first-close<.8&&radius()>4;
    }""")
    page.keyboard.down('s')
    js('wv.advance(.42);wv.frame(.018)')
    assert js('wv.s.vault?.dir===-1 && wv.s.vault.a.low')
    js('wv.advance(.98)')
    page.keyboard.up('s')
    assert js('!wv.s.vault && wv.s.z>73.4 && Math.abs(wv.s.y-19.72)<.001')
    assert js("""()=>{
      const h=wv.bed(76,63);
      return wv.surface(76,63,h)===h&&wv.surface(76,63,22)>h+3;
    }""")
    # Same walk controller on both sides of the threshold. Inspect actual
    # meshes so a bad dimension cannot draw streaks through the room again.
    assert js("""()=>wv.world.inns.every(({room})=>{
      room.geometry.computeBoundingBox();
      const {min:m,max:M}=room.geometry.boundingBox;
      return m.x>=-3&&M.x<=3&&m.z>=-2.6&&M.z<=2.6&&m.y>=-.07&&M.y<3.6;
    })""")
    for i,shop in enumerate(('bread','tea')):
        tap('chart')
        tap(shop)
        tap('action')
        stats=js("""i=>{
          const {world,s}=wv,a=world.inns[i];
          let walking=true;
          for(let j=0;j<187;j++){
            wv.advance(1/90);
            walking=walking&&!s.air&&!s.climb&&!s.swimming;
          }
          wv.frame(.03);
          const {calls,triangles}=wv.renderer.info.render;
          return {walking,calls,triangles,door:a.doors[1].position.x-a.x,
            height:Math.abs(s.y-a.H),eye:wv.camera.position.y-s.y,z:s.z-a.z};
        }""",i)
        print(shop,'interior pass',stats,flush=True)
        assert stats['walking'] and stats['height']<.003 and 1.24<stats['z']<1.38
        assert stats['door']>1 and 1.47<stats['eye']<1.64
        assert 0<stats['calls']<=9 and 0<stats['triangles']<35000
        tap('action')
        assert ('岚青' if i else '麦芽') in page.locator('#speaker').text_content()
        tap('reply')
        assert js("""i=>{
          const a=wv.world.inns[i],host=a.host;
          let gap=0,held=0,farthest=0;
          for(let j=0;j<127;j++){
            wv.advance(1/30);a.update(wv.s,wv.s.time,1/30);
            farthest=Math.max(farthest,host.x-a.x);
            if(host.carry<.999)continue;
            for(const {elbow,side} of a.rig.limbs){
              const hand=a.rig.mesh.position.clone().set(0,-.282,0).applyMatrix4(elbow.matrixWorld)
                .applyQuaternion(a.rig.mesh.quaternion).add(a.rig.mesh.position);
              const handle=a.plate.position.clone();handle.x-=side*host.trayW;handle.y+=.065;
              gap=Math.max(gap,hand.distanceTo(handle));held++;
            }
          }
          wv.frame(.021);
          return gap<.001&&held>70&&farthest>.88&&a.task==='serve'&&a.plate.visible;
        }""",i)
        tap('action')
        assert js('wv.save.tastes')==(1 if not i else 3)
        # Walk up to the counter, turn all the way round and test the lintel.
        page.keyboard.down('w')
        js('wv.advance(.65)')
        page.keyboard.up('w')
        assert js("""i=>{
          const {s,camera}=wv,a=wv.world.inns[i];
          for(let j=0;j<16;j++){
            wv.orbit(j*Math.PI/8,.1);wv.view();
            if(Math.hypot(camera.position.x-s.x,camera.position.z-s.z)>.02)return false;
          }
          return s.z-a.z>.28&&s.z-a.z<.39;
        }""",i)
        tap('action')
        js('for(let j=0;j<45;j++){wv.advance(5/90);wv.view(5/90)}wv.frame(.02)')
        assert js('i=>wv.s.z-wv.world.inns[i].z>5&&!wv.s.air&&wv.traveller.mesh.visible',i)
        if not i:
            tap('settings')
            tap('rain')
            tap('dusk')
            tap('close')
            js('wv.frame(2.5)')
    page.reload()
    ready()
    assert js('wv.save.tastes===3 && wv.save.letter===0 && wv.save.echo===0')
    tap('chart')
    assert '✓' in page.locator('#tea').text_content()
    tap('close')
    tap('settings')
    tap('clear')
    tap('reset')
    tap('reset')
    assert js('!wv.save.tastes && wv.world.inns.every(a=>a.started===null)')
    # Real walking, menu actions and saves. Start with no transport and
    # interrupt a partial chord, then finish the sites in a different order.
    def journal():
        tap('chart')
        if not js('document.getElementById("journal").open'):tap('book')
        assert js('document.querySelector("article").scrollWidth<=document.querySelector("article").clientWidth')
    def seek(i):
        nonlocal region
        region=i
        journal()
        tap('seek'+str(i))
        js('wv.frame(.011)')
        assert js('i=>wv.world.hunts.every((a,k)=>a.frame.visible===(k===i))',i)
    def step(u,w):
        d=js("""([i,u,w])=>{
          const a=wv.world.hunts[i],x=a.x+u-wv.s.x,z=wv.s.z-a.z-w;
          wv.orbit(Math.atan2(x,z),.21);return Math.hypot(x,z);
        }""",[region,u,w])
        page.keyboard.down('w')
        js('d=>wv.advance(d/4.55)',d)
        page.keyboard.up('w')
        assert js('!wv.s.air&&!wv.s.climb&&!wv.s.swimming')
    region=0
    origin=js('[wv.s.x,wv.s.z]')
    journal()
    assert page.locator('#wear').is_hidden()
    tap('walk0')
    assert js('[wv.s.x,wv.s.z]')==origin
    assert page.locator('#dest').text_content()=='风铃坡'
    seek(0)
    tap('action')
    step(3,1.3)
    tap('action')
    tap('action')
    assert js('wv.save.seek')==[1,0,0]
    tap('action')
    step(-3,1.3)
    tap('action')
    page.reload()
    ready()
    assert js('wv.save.seek')==[3,0,0]
    seek(1)
    tap('action')
    step(2.68,-.14)
    assert js('wv.save.seek[1]')==1
    for j,(x,z) in enumerate(((-2.79,1.48),(2.68,-.14),(.15,-2.85))):
        step(x,z)
        assert js('wv.save.seek[1]')==j+2
    js('wv.advance(1);wv.frame(.01)')
    step(-2.88,-3.43)
    tap('action')
    assert js('wv.save.seek')==[3,5,0]
    seek(2)
    tap('action')
    step(0,2.57)
    assert page.locator('#action').text_content()=='等到黄昏'
    tap('action')
    js('wv.advance(11.1-wv.s.time%7.4);wv.orbit(0,.25);wv.frame(.011)')
    tap('action')
    assert js('wv.save.seek[2]')==1
    js('wv.advance(7.4-wv.s.time%7.4);wv.frame(.011)')
    assert page.locator('#action').text_content()=='合月 · 定格'
    tap('action')
    assert js('wv.save.seek')==[3,5,4]
    seek(2)
    step(-3.2,1.8)
    step(-2.64,-2.24)
    tap('action')
    assert js('!wv.save.stars && wv.save.seek[2]===5')
    seek(0)
    step(0,1.3)
    tap('action')
    js('wv.advance(1);wv.frame(.01)')
    step(0,-2.24)
    tap('action')
    page.keyboard.press('e')
    assert js('wv.save.seek.every(n=>n===5)&&wv.save.stars&&!wv.save.mask&&!wv.save.letter')
    assert page.locator('#action').is_hidden()
    journal()
    assert '3 / 3' in page.locator('#book').text_content()
    tap('wear')
    page.reload()
    ready()
    assert js('wv.save.seek.every(n=>n===5)&&!wv.save.stars')
    journal()
    tap('wear')
    tap('close')
    tap('jump')
    js('wv.advance(.23)')
    tap('jump')
    js('wv.frame(.02)')
    assert js('wv.s.glide&&wv.wing.mesh.children.some(m=>m.visible)')
    tap('settings')
    tap('clear')
    tap('reset')
    tap('reset')
    assert js('wv.save.seek.every(n=>!n)&&!wv.save.stars')
    # Walk from both hubs without the journal. Stop on the first collect
    # prompt so future terrain and building edits cannot seal an approach.
    for start in ((0,54),(-17,14.1)):
        page.keyboard.down('w')
        paths=js("""([x,z])=>wv.world.hunts.map(h=>{
          wv.place({x,z:z-3.6});
          for(let n=0;n<3200;n++){
            wv.orbit(Math.atan2(h.x+.78-wv.s.x,wv.s.z-h.z-4),.21);
            wv.advance(1/90);
            const action=document.querySelector('#action');
            if(!action.hidden&&action.textContent.includes(h.flower))return n;
          }
          return -1;
        })""",start)
        page.keyboard.up('w')
        assert min(paths)>0,(start,paths)
        print('On foot',start,paths,flush=True)
    tap('chart')
    tap('home')
    print('Tracking, three puzzles, interruption, stamps, wings and reset OK',flush=True)
    print('Shops, door, counter, camera, serving, weather, revisit and reset OK',flush=True)
    print('Pier, handover, three echoes, round trip, persistence and reset OK',flush=True)
    # Lantern lane, with accelerated simulation between real touch inputs.
    def arrive(key):
        tap('chart')
        if not js('document.getElementById("lane").open'):tap('laneTitle')
        tap(key)
        js('wv.frame(.015)')
    def wait_lane(t):
        js("""t=>{
          for(let i=0;i<Math.round(t*30);i++){
            wv.advance(1/30);wv.world.climate.update(1/30,1);
            wv.world.fair.update(wv.s,wv.s.time,1/30);
          }
          wv.frame(.016);
        }""",t)
    def prompt(text):
        node=page.locator('#action')
        assert node.is_visible() and node.text_content()==text,(text,node.text_content())
        tap('action')
    page.reload()
    ready()
    assert js('wv.save.gifts===0 && !wv.world.fair.trader.mesh.visible')
    x=js('wv.world.fair.trader.x')
    wait_lane(2)
    assert abs(js('wv.world.fair.trader.x')-x)>1
    def check_stops():
        # Sweep a full circuit including the tree at the east end of the road.
        positions=js("""()=>{
          const {s,camera:c,world:{fair:{trader:a}}}=wv;
          document.getElementById('chart').click();
          document.getElementById('lane').open=true;
          const result=[];
          for(let i=0;i<250;i++){
            a.update({x:0,y:0,z:54},i*.08,.08,false);
            document.getElementById('fair').click();
            wv.advance(1/90);wv.view();c.updateMatrixWorld();
            const v=c.position.clone().set(a.x,a.y+1.25,a.z).project(c);
            result.push([a.x,c.position.distanceTo(c.position.clone().set(s.x,s.y+1.18,s.z)),Math.abs(v.x),v.y].map(x=>+x.toFixed(2)));
          }
          return result;
        }""")
        assert all(d>3 and x<.7 and abs(y)<.55 for _,d,x,y in positions),positions
    check_stops()
    arrive('fair')
    x=js('wv.world.fair.trader.x')
    wait_lane(2)
    assert js('wv.world.fair.trader.x')==x
    prompt('交谈 · 阿绫')
    assert '竹筐' in page.locator('#words').text_content()
    tap('reply')
    assert js('!wv.save.gifts')
    arrive('dew')
    prompt('等一场雨')
    wait_lane(3)
    assert js('wv.uniforms.weather.value.x>.74 && !wv.world.fair.open && !wv.world.fair.moth.mesh.visible')
    tap('chart')
    tap('home')
    wait_lane(6)
    assert js('wv.world.fair.away&&wv.world.fair.open>.9&&!wv.world.fair.rabbits.mesh.visible')
    arrive('dew')
    prompt('收集花露')
    prompt('守花到黄昏')
    wait_lane(2.6)
    assert js('wv.save.gifts===2 && wv.world.fair.moth.mesh.visible && wv.world.fair.still>2')
    page.keyboard.down('d')
    wait_lane(.28)
    page.keyboard.up('d')
    assert js('wv.world.fair.still<2')
    page.keyboard.down('a')
    wait_lane(.28)
    page.keyboard.up('a')
    wait_lane(3)
    tap('settings')
    tap('compose')
    assert '月蛾' in page.locator('#subject').text_content()
    tap('subject')
    tap('leave')
    prompt('记下月蛾翅纹')
    assert js('wv.save.gifts===6')
    page.reload()
    ready()
    assert js('wv.save.gifts===6 && !wv.world.fair.moth.mesh.visible')
    arrive('hare')
    wait_lane(3)
    assert js('wv.world.fair.rabbit.penned && wv.world.fair.rabbit.x===-41 && wv.world.fair.basket.visible')
    prompt('抬起竹筐')
    wait_lane(1.5)
    assert js('wv.save.gifts===7 && !wv.world.fair.basket.visible && !wv.world.fair.rabbit.penned')
    arrive('fair')
    prompt('交谈 · 阿绫')
    tap('later')
    assert js('wv.save.gifts===7')
    prompt('交谈 · 阿绫')
    tap('reply')
    wait_lane(2)
    assert js('wv.save.gifts===15 && !wv.save.mask && !wv.save.letter && !wv.save.stars')
    page.reload()
    ready()
    arrive('fair')
    prompt('交谈 · 阿绫')
    assert '再放流萤' in page.locator('#reply').text_content()
    tap('reply')
    wait_lane(1)
    assert js('wv.save.gifts===15 && wv.s.time-wv.world.fair.festival<2')
    check_stops()
    tap('settings')
    tap('reset')
    tap('reset')
    arrive('hare')
    assert js('!wv.save.gifts && wv.world.fair.basket.visible && wv.world.fair.rabbit.penned')
    # The south slope is also reachable without using the dew shortcut.
    page.keyboard.down('w')
    steps=js("""()=>{
      for(let i=0;i<320;i++){
        wv.orbit(Math.atan2(-35-wv.s.x,wv.s.z-34),.3);
        wv.advance(1/90);
        if(document.getElementById('action').textContent==='等一场雨')return i;
      }
      return -1;
    }""")
    page.keyboard.up('w')
    assert steps>0
    print('Village walk, rain, moth, rescue, barter, revisit and clear OK',flush=True)
    # Two mouths, a roof you can still stand on, one persistent door.
    def book(button):
        tap('chart')
        if not js('document.getElementById("deep").open'):tap('rootsTitle')
        tap(button)
    def walk(*path):
        page.keyboard.down('w')
        try:
            js("""path=>{
              const {s}=wv;
              for(const [x,z] of path){
                wv.orbit(Math.atan2(x-s.x,s.z-z),.1);
                wv.advance(Math.hypot(s.x-x,s.z-z)/4.55);
                if(Math.hypot(x-s.x,z-s.z)>.075||s.climb||s.swimming||s.air)
                  throw Error([s.x,s.y,s.z,x,z,s.climb,s.swimming,s.air]);
              }
            }""",path)
        finally:
            page.keyboard.up('w')
    def seal(title):
        assert page.locator('#action').text_content()==title
        tap('action')
        assert page.locator('#action').is_hidden()
    def spin():
        result=js("""()=>{
          const {s,world:{delve:d},camera:c}=wv;
          for(const pitch of [-.31,.1,.72])for(let i=0;i<36;i++){
            wv.orbit(i*Math.PI/18,pitch);wv.view(.5);
            const {x,y,z}=c.position;
            if(d.blocked(x,y,z,0)||y<wv.surface(x,z,s.y))return [x,y,z,pitch,i];
          }
          return true;
        }""")
        assert result is True,result
    page.reload()
    ready()
    # The north roof once broke through the sloping hillside. Check
    # collision samples and actual vertices, excluding the portal lips.
    assert js("""()=>{
      const d=wv.world.delve,p=d.shell.geometry.attributes.position;
      for(let x=-108;x<=-83;x+=.125)for(let z=29;z<=53;z+=.125){
        const y=wv.bed(x,z);
        if(wv.surface(x,z,y)!==y)return false;
      }
      for(let i=0;i<p.count;i++){
        const x=p.getX(i);
        if(x>=-108&&x<=-83&&p.getY(i)>wv.bed(x,p.getZ(i))-.25)return false;
      }
      return true;
    }""")
    book('hillPin')
    assert js('document.getElementById("dest").textContent==="萤松洞口"')
    book('east')
    js('wv.frame(.015)')
    walk((-87,49))
    seal('触摸 · 叶纹')
    assert js('wv.save.roots===2 && wv.world.delve.shut')
    walk((-91,47.4),(-96,45.3))
    spin()
    tap('jump')
    js('wv.advance(.31)')
    assert js('wv.s.air&&wv.s.y>6.3&&wv.s.y+1.9<wv.world.delve.ceiling(wv.s.x,wv.s.z)')
    js('wv.advance(1)')
    assert js('!wv.s.air&&wv.s.y<7')
    fork=[(-98.4,40.18),(-96.75,39.45)]
    walk((-100,41),*fork)
    page.keyboard.down('w')
    js('wv.orbit(0,.12);wv.advance(1)')
    page.keyboard.up('w')
    assert js('wv.s.z>38.5&&wv.s.z<38.65&&wv.world.delve.shut')
    spin()
    walk(fork[0],(-100,41),(-104,39),(-113,39))
    page.reload()
    ready()
    book('west')
    walk((-104,39))
    assert js('wv.save.roots===2')
    seal('触摸 · 潮纹')
    js('wv.advance(.45);wv.frame(.015)')
    assert js('wv.save.roots===3&&wv.world.delve.shut&&wv.world.delve.gate.position.y>0')
    js('wv.advance(1.4);wv.frame(.015)')
    assert js('!wv.world.delve.shut&&wv.world.delve.wisp.visible')
    walk((-100,41),*fork,(-96.75,36.76))
    spin()
    seal('转动星盘')
    js('wv.orbit(0,.065);wv.frame(.02)')
    stats=js('wv.renderer.info.render')
    print('393 × 852 star vault pass',stats,flush=True)
    assert 0<stats['calls']<=budget['vaultCalls'] and 0<stats['triangles']<=budget['vaultTriangles'],stats
    assert js('wv.save.roots===7&&!wv.world.delve.wisp.visible&&wv.world.delve.spark.visible&&!wv.save.mask&&!wv.save.gifts')
    walk(*reversed(fork),(-100,41),(-96,45.3),(-91,47.4),(-87,49),(-78,49))
    book('spark')
    tap('close')
    js('wv.frame(.015)')
    assert js('!wv.world.delve.spark.visible')
    page.reload()
    ready()
    assert js('wv.save.roots===7&&!wv.save.spark')
    book('spark')
    tap('west')
    js('wv.frame(.015)')
    assert js('!wv.world.delve.shut&&wv.world.delve.spark.visible')
    walk((-104,39),(-100,41),*fork,(-96.75,36.76))
    assert page.locator('#action').is_hidden()
    js('wv.place({x:-100,z:37.4});wv.advance(.1)')
    assert js('wv.s.y>15&&Math.abs(wv.s.y-wv.bed(wv.s.x,wv.s.z))<.01')
    assert js('wv.surface(-100,41,6)<7&&wv.surface(-100,41,16)>15')
    tap('settings')
    tap('reset')
    tap('reset')
    book('west')
    js('wv.frame(.015)')
    assert js('!wv.save.roots&&!wv.save.spark&&!wv.world.delve.spark.visible&&wv.world.delve.shut')
    print('Cave crossing, roof, orbit, jump, door, star, persistence and clear OK',flush=True)
    # Drive the actual joystick via touch and interrupt it at OS level.
    js('wv.place({x:0,z:50.4})')
    pad=page.locator('#pad').bounding_box()
    x,y=pad['x']+pad['width']/2,pad['y']+pad['height']/2
    cdp=page.context.new_cdp_session(page)
    def touch(kind,points):
        cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':points})
    touch('touchStart',[{'x':x+1,'y':y-1}])
    z=js('wv.s.z')
    assert js('wv.advance(.15);wv.s.z')==z
    touch('touchMove',[{'x':x,'y':y-24}])
    assert js('wv.advance(.23);wv.s.z')<z-.4
    touch('touchCancel',[])
    z=js('wv.s.z')
    assert js('wv.advance(.075);wv.s.z')==z and js('wv.s.braking>.25')
    assert not errors, errors
    page.close()


def check_lake(browser,url):
    # Follow the physical lake from the surface. Never lower the camera
    # through land, relaunch the page or advance while the shutter is open.
    for mode in ('','&backend=webgl2','&gpu=safe','&taa=1'):
        d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
        errors=[]
        d.on('pageerror',lambda e:errors.append(str(e)))
        d.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        d.goto(url+'?inspect&lake=1'+mode)
        d.wait_for_function('window.wv || document.querySelector("#problem").textContent',timeout=90000)
        js=d.evaluate
        assert js('wv.s.swimming&&!wv.s.depth&&!wv.school&&!wv.scene.children.some(m=>m.layers.mask===16)')
        assert js('!!wv.renderer.safe')==('safe' in mode)
        assert js('!!wv.renderer.isWebGPU')==('webgl2' not in mode)
        assert js('!!wv.renderer.temporal')==('taa' in mode)
        before=js('JSON.stringify(wv.save)')
        d.locator('#jump').tap()
        assert js("""()=>{
          const {s,advance,frame,camera:c}=wv;
          advance(.12); frame(.01);
          if(!s.diving||c.position.y<=0)return false;
          advance(.25); frame(.03);
          if(c.position.y>=0||wv.uniforms.waveMap.value)return false;
          advance(2); frame(.06);
          return s.depth===5.2&&s.y===-5.2&&c.position.y<0&&c.layers.mask===1;
        }""")
        assert d.locator('#jumpLabel').text_content()=='上浮' and d.locator('#runLabel').text_content()=='深潜'
        d.keyboard.down('Shift')
        info=js("""()=>{
          wv.advance(6);wv.frame(.05);
          return wv.renderer.info.render;
        }""")
        d.keyboard.up('Shift')
        assert 0<info['calls']<=(6 if 'taa' in mode else 5) and 0<info['triangles']<64984+('taa' in mode),info
        full=js('wv.school.mesh.full=true;wv.draw();wv.renderer.info.render')
        assert full['calls']==(6 if 'taa' in mode else 5) and full['triangles']==64984+('taa' in mode)<65000,full
        js('wv.school.mesh.full=false;wv.draw()')
        assert not info.get('grassGroups')
        assert js("""()=>{
          const {s,camera:c,bed}=wv;
          if(s.depth<10||s.y<bed(s.x,s.z)+1.51)return false;
          const held=s.y;
          for(const pitch of [-1.1,-.2,.65]){
            wv.orbit(1,pitch);wv.advance(.3);wv.frame(.04);
            if(s.y!==held||c.position.y>=0||c.position.y<bed(c.position.x,c.position.z)+.29)return false;
          }
          const shot=()=>wv.renderer.domElement.toDataURL();
          const a=shot();wv.frame(.08);
          return a.length>50000&&a!==shot()&&wv.scene.children.filter(m=>m.layers.mask===16).length===4;
        }""")
        if not mode:
            d.keyboard.press('p')
            d.wait_for_function('!document.querySelector("#studio").hidden&&wv.camera.position.y<0&&wv.camera.fov!==61')
            assert js('(()=>{const t=wv.s.time;wv.frame(.4);return t===wv.s.time})()')
            d.locator('#reverse').tap()
            d.locator('#leave').tap()
            # A second activation of the focused button must be harmless.
            js("document.querySelector('#leave').click();wv.frame(.03)")
            assert not errors,errors
            assert js('wv.camera.position.y<0')
        d.keyboard.press('Space')
        assert js('(()=>{wv.advance(6);wv.frame(.04);return !wv.s.depth&&!wv.s.diving&&wv.s.swimming&&wv.camera.position.y>0})()')
        # If an async GPU error blocks this tap, surface its diagnostic.
        try:
            d.locator('#jump').tap()
        except Exception:
            print('Second dive', mode, errors, js('document.querySelector("#log").textContent'),flush=True)
            raise
        js('wv.advance(2.8);wv.orbit(0,.12);wv.frame(.04)')
        assert js('wv.s.depth===5.2')
        d.keyboard.down('w')
        assert js("""()=>{
          for(let i=0;i<160;i++){
            wv.advance(.1);
            if(!wv.s.swimming)break;
            if(wv.s.depth&&wv.s.y<wv.bed(wv.s.x,wv.s.z)+1.5)return false;
          }
          wv.frame(.03);
          return !wv.s.diving&&!wv.s.depth&&!wv.s.swimming&&wv.camera.position.y>0;
        }""")
        d.keyboard.up('w')
        assert js('JSON.stringify(wv.save)')==before
        assert js("""()=>{
          wv.place({x:4,z:-25.6});wv.frame(.04);wv.jump();wv.advance(2);wv.frame(.05);
          wv.place({x:0,z:50.4});wv.frame(.05);
          return wv.s.depth===0&&!wv.s.diving&&wv.camera.position.y>0&&wv.scene.children.filter(m=>m.layers.mask===16).length===4;
        }""")
        # Test the real chart and shutter, then drive the passage from both ends.
        tap_ui(d,'chart')
        d.locator('[data-show=placeView]').tap()
        d.locator('#waterBook summary').tap()
        d.locator('#pool').tap()
        js('wv.frame(.04)')
        assert js('wv.s.depth===4.3&&wv.school.pool.length===30')
        d.keyboard.press('p')
        assert '银线鲦' in d.locator('#subject').text_content()
        d.locator('#subject').tap()
        d.locator('#snap').tap()
        d.wait_for_function('document.querySelector("#still").naturalWidth>0')
        assert js("""()=>{
          const {school:f,traveller:t,camera:c}=wv,a=f.poses.slice();
          wv.frame(.25);
          return !t.mesh.visible&&c.position.y<0&&a.every((v,i)=>f.poses[i]===v);
        }""")
        d.locator('#retake').tap()
        d.locator('#leave').tap()
        d.keyboard.press('m')
        tap_ui(d,'rock')
        js('wv.frame(.04)')
        assert js('wv.s.depth===9.4&&wv.school.mesh.geometry.index.count===6372*3')
        def swim(key,seconds):
            d.keyboard.down(key)
            js('wv.advance('+str(seconds)+')')
            d.keyboard.up(key)
        swim('w',2.25)
        assert js("""()=>{
          const {s,view,orbit,camera:c,archStone}=wv;
          if(!wv.archRoute()||s.z< -30)return false;
          for(let i=0;i<48;i++){
            orbit(i*.39,Math.sin(i*.7));view(.15);
            const p=c.position;
            if(archStone(p.x,p.y,p.z,.05)||p.y<wv.bed(p.x,p.z)+.29)return false;
          }
          orbit(0,0);return true;
        }""")
        swim('d',1.4)
        assert js('wv.s.x>7.5&&wv.s.x<7.74')
        d.locator('#jump').tap()
        assert js('wv.s.leaveRock===1')
        swim('a',.55)
        assert js('!wv.s.leaveRock&&wv.archRoute()')
        d.locator('#jump').tap()
        assert js('()=>{wv.advance(6);return !wv.s.depth&&wv.s.z> -26&&!wv.s.leaveRock}')
        js('wv.lakeTrip(true)')
        swim('w',4.4)
        assert js('wv.s.z< -34.7&&wv.s.depth>=8.58')
        swim('s',1)
        assert js('wv.archRoute()&&wv.s.z< -30')
        d.keyboard.press('Space')
        assert js('()=>{wv.advance(6);return !wv.s.depth&&wv.s.z< -34&&!wv.s.leaveRock}')
        if not mode:
            assert js("""()=>{
              const {school:{pool,update,mesh},bed,archStone}=wv;
              if(pool.filter(a=>a.type===1).length!==9||pool.filter(a=>!a.type).length!==15)return false;
              for(let i=0;i<3600;i++){
                update(1/30,{x:5.6+3*Math.sin(i*.004),y:-7+3*Math.sin(i*.012),z:-23+6*Math.sin(i*.01),motion:1});
                for(const a of pool){
                  if(!(a.y< -1&&a.y>bed(a.x,a.z)+.9))return false;
                  if(a.type!==2&&archStone(a.x,a.y,a.z,.52))return false;
                  for(let j=0;j<a.id;j++){
                    const b=pool[j];
                    if(!(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>.38*(a.size+b.size)))return false;
                  }
                }
              }
              const a=pool[24];
              for(let i=0;i<150;i++)update(1/30,{x:4.25,y:-9.53,z:a.homeZ,motion:1});
              if(a.x>2.4||a.alarm<.98)return false;
              for(let i=0;i<300;i++)update(1/30,{x:2,y:-4,z:-18,motion:0});
              if(a.x<3.5||a.alarm)return false;
              const phase=a.phase;update(.1,{x:80,z:10});
              return !mesh.visible&&a.phase===phase;
            }""")
        assert js('JSON.stringify(wv.save)')==before
        print('Shoal, shutter, grotto and both exits OK',mode,flush=True)
        assert not errors and not d.locator('#problem').text_content(),errors
        print('Dive, bottom, surface, shore and teleport OK',mode,info,flush=True)
        d.close()
    # Deep link, touch-and-hold, reversing an ascent, rain, and the
    # shallow-water lockout. Use the normal game controls.
    lake=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    lake.goto(url+'?inspect&dive=1')
    lake.wait_for_function('window.wv',timeout=90000)
    assert lake.evaluate('wv.s.depth===10.8&&wv.camera.position.y<0&&wv.renderer.isWebGPU')
    run=lake.locator('#run').bounding_box()
    lake.mouse.move(run['x']+run['width']/2,run['y']+run['height']/2)
    lake.mouse.down()
    lake.evaluate('wv.advance(.51)')
    lake.mouse.up()
    assert lake.evaluate('wv.s.depth>11.8')
    lake.locator('#jump').tap()
    lake.evaluate('wv.advance(.4);wv.frame(.03)')
    lake.locator('#jump').tap()
    assert lake.evaluate("""()=>{
        wv.advance(2.8);wv.frame(.06);
        if(wv.s.depth!==5.2||!wv.s.diving)return false;
        document.querySelector('#dusk').click();
        document.querySelector('#rain').click();
        wv.world.climate.update(6,1);
        wv.frame(.55);
        return wv.uniforms.evening.value>.5&&wv.uniforms.weather.value.x>.1&&wv.camera.position.y<0;
    }""")
    assert lake.evaluate("""()=>{
        for(let z=-22;z<28;z+=.1){
          let h=wv.bed(4,z);
          if(h< -1.3&&h> -2.2){
            wv.place({x:4,z:z-3.6});wv.frame(.04);wv.jump();wv.advance(.5);
            return wv.s.swimming&&!wv.s.diving&&wv.s.depth===0;
          }
        }
        return false;
    }""")
    assert not lake.locator('#problem').text_content()
    lake.close()
    print('Dive entry, hold, reversal, dusk, rain and shallows OK',flush=True)

with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=root)) as server, sync_playwright() as p:
    Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/'
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM', '/usr/bin/chromium'), args=flags)
    import sys
    if "--lake" in sys.argv:
        check_lake(browser,url)
        browser.close()
        sys.exit(0)
    for gl in (False, True):
        play(browser, url, gl)
        print('WebGL2' if gl else 'WebGPU', 'OK', flush=True)
    page = browser.new_page(viewport={'width': 852, 'height': 393}, has_touch=True)
    page.goto(url)
    page.wait_for_selector('#load', state='hidden', timeout=60000)
    assert page.locator('#fail').is_hidden()
    tap_ui(page,'settings')
    assert 'WebGPU' in page.locator('#device').text_content()
    page.locator('#close').tap()
    # The previous schema has no echo field. A direct trail entry must
    # preserve the old quest while starting a separate collection.
    page.evaluate("""localStorage.setItem('windvale-0.1-bells',JSON.stringify({mask:5,letter:1}))""")
    page.goto(url+'?inspect&trail=1')
    page.wait_for_function('window.wv',timeout=60000)
    assert page.evaluate("wv.save.mask===5&&wv.save.letter===1&&!wv.save.echo&&wv.save.seek.every(n=>!n)&&!wv.save.stars")
    assert page.locator('#action').text_content()=='循迹前行'
    tap_ui(page,'chart')
    tap_ui(page,'path')
    assert '2 / 3' in page.locator('#goal').text_content()
    print('Legacy save and direct trail entry OK',flush=True)
    page.evaluate('''localStorage.setItem('windvale-0.1-bells',JSON.stringify({
      mask:3,letter:2,seek:[5,-1,2],stars:true,gifts:8,roots:4,spark:true}))''')
    page.goto(url+'?inspect&seek=3')
    page.wait_for_function('window.wv||document.getElementById("problem").textContent',timeout=60000)
    assert not page.locator('#problem').text_content(),page.locator('#problem').text_content()
    assert page.evaluate('wv.save.seek.join() === "5,0,0" && !wv.save.stars && !wv.save.gifts && !wv.save.roots && !wv.save.spark && wv.save.letter===2')
    assert page.locator('#action').text_content()=='采集 · 潮月莲'
    page.evaluate('''()=>{Storage.prototype.setItem=()=>{throw new Error('disabled')}}''')
    page.locator('#action').tap()
    assert page.evaluate('wv.save.seek.join()==="5,0,1"')
    print('Corrupt progress, direct moon entry and disabled storage OK',flush=True)
    check_lake(browser,url)
    # Inject the same class of driver rejection after successful WGSL parsing.
    # Only the first failure may navigate. Keep the selected route and save.
    for both in (False,True):
        phone=browser.new_page(viewport={'width':320,'height':556},has_touch=True)
        loads=[]
        phone.on('framenavigated',lambda f:loads.append(f.url))
        phone.add_init_script("""(()=>{
          const p=GPUDevice.prototype;
          const key="""+("'createRenderPipelineAsync'" if both else "'createComputePipelineAsync'")+""";
          const make=p[key];
          p[key]=function(d){
            if(d.label==='fw-4'||d.compute?.entryPoint==='packRoots')
              return Promise.reject(Error('Failed to compile the shader source, generated metal: #include <metal_stdlib> '+ 'template '.repeat(300)+'error: simulated failure'));
            return make.call(this,d)
          };
        })()""")
        phone.goto(url+'?inspect&lake=1&taa=1')
        phone.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
        error=phone.locator('#problem').text_content()
        assert len(loads)==2 and 'gpu=safe' in phone.url and 'lake=1' in phone.url,(loads,error)
        if both:
            assert 'WebGPU' in error and 'template' not in error and phone.locator('#compat').is_visible(),error
            assert 'simulated failure' in phone.locator('#log').text_content()
            phone.locator('#compat').tap()
            phone.wait_for_function('window.wv',timeout=70000)
            assert not phone.evaluate('!!wv.renderer.isWebGPU')
        else:
            assert not error,error
            assert phone.evaluate("""async()=>{
              const r=wv.renderer;
              if(!r.isWebGPU||!r.safe||r.temporal||!wv.s.swimming)return false;
              wv.place({x:0,z:50.4});wv.frame(.016);
              const snapshot=()=>r.domElement.toDataURL(),a=snapshot();
              wv.draw(true);
              await r.device.queue.onSubmittedWorkDone();
              return a.length>30000&&snapshot()===a&&!r.info.render.grassIndirect;
            }""")
            assert not phone.locator('#problem').text_content()
        phone.close()
    print('Metal rejection, bounded WebGPU recovery and explicit WebGL2 OK',flush=True)
    # No GPU timestamps. Inject a slow, idle 10 Hz display after the
    # cooldown. The settings must show the observed rate, not the 20 Hz cap.
    slow=browser.new_page(viewport={'width':220,'height':384},has_touch=True)
    slow.add_init_script("""(()=>{
      const request=GPUAdapter.prototype.requestDevice;
      GPUAdapter.prototype.requestDevice=function(){return request.call(this)};
    })()""")
    slow.goto(url+'?inspect')
    slow.wait_for_function('window.wv||document.getElementById("problem").textContent',timeout=90000)
    report=slow.evaluate("""async()=>{
      const r=wv.renderer,queue=r.device.queue;
      if(r.device.features.has('timestamp-query'))return 'unexpected query';
      const readings=[];
      r.timing=readings;wv.draw();
      await queue.onSubmittedWorkDone();
      if(readings.length||r.timing!==null)return 'readback without support';
      const before=r.domElement.width,raf=window.requestAnimationFrame;
      let tick;
      try{
        window.requestAnimationFrame=f=>{tick=f};
        wv.resume();
        // Test time accounting in isolation from the rasterizer.
        r.render=()=>{};
        const pace=document.querySelector('#pacing');
        pace.click();
        tick(4000);
        document.querySelector('#settings').click();
        if(!document.querySelector('#device').textContent.includes('采样中'))return 'invalid single-frame sample';
        pace.click();pace.click();
        document.querySelector('#close').click();
        for(let i=0;i<47;i++){
          tick(30000+i*100);
          await queue.onSubmittedWorkDone();
        }
      }finally{window.requestAnimationFrame=raf}
      if(before!==r.domElement.width)return 'idle scaling';
      document.querySelector('#settings').click();
      return document.querySelector('#device').textContent;
    }""")
    assert '10 fps' in report and not slow.locator('#problem').text_content(),report
    print('Idle fps accounting and missing timestamps OK',report,flush=True)
    slow.close()
    tag=json.loads(Path(__file__).with_name('quality.json').read_text())['version'].replace('.','')
    for width,height in [(393,852),(852,393)]:
        page.set_viewport_size({'width':width,'height':height})
        for name in ('standard.html',f'compare-{tag}.html'):
            page.goto(url+name)
            assert page.evaluate('document.body.scrollWidth<=innerWidth')
            assert page.evaluate('Array.from(document.links).filter(a=>a.hash).every(a=>document.getElementById(a.hash.slice(1)))')
            if name.startswith('compare') and (root/f'views/movement-{tag}.mp4').exists():
                assert page.evaluate('Array.from(document.images).every(i=>i.naturalWidth===480)')
                page.evaluate('document.querySelector("video").play()')
                page.wait_for_function('document.querySelector("video").currentTime>0',timeout=15000)
            if name.startswith('compare') and (root/f'views/trail-{tag}.mp4').exists():
                assert page.evaluate("Array.from(document.images).every(i=>i.classList.contains('handheld')?i.naturalWidth===393&&i.naturalHeight===852:i.naturalWidth===960)&&document.querySelectorAll('img.handheld:not(.supper):not(.trio):not(.bag)').length===3&&document.querySelectorAll('img.handheld.supper').length===4&&document.querySelectorAll('img.handheld.trio').length===4&&document.querySelectorAll('img.handheld.bag').length===2")
                if width==393:
                    page.locator('#pair').tap()
                    page.wait_for_function('document.getElementById("trial").hidden',timeout=90000)
                    assert page.locator('#modes').is_visible(),page.locator('#detail').text_content()
                    assert page.evaluate("new Set([...document.querySelectorAll('#shots img')].map(a=>a.src)).size===4")
                    for i in (1,2,3,0):
                        page.locator('#tabs button').nth(i).tap()
                        assert page.locator('#shots img:visible').count()==1
                        assert page.locator('#shots img').nth(i).is_visible()
                page.evaluate('document.querySelector("video").play()')
                page.wait_for_function('document.querySelector("video").currentTime>0',timeout=15000)
    print('Gallery, standard and responsive layouts OK',flush=True)
    browser.close()
    server.shutdown()
