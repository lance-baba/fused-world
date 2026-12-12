"""Verify GitHub Pages assets. Pass --render for the local Chromium reference run."""
import argparse
import base64
import hashlib
import subprocess
import sys
from functools import partial
from html.parser import HTMLParser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / 'docs'
VIEWS = ('panorama', 'island', 'grass')


class Links(HTMLParser):
    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key not in ('href', 'src') or not value:
                continue
            url = urlsplit(value)
            if not url.scheme and url.path:
                assert not url.path.startswith('/'), value
                assert (DOCS / url.path).is_file(), value


def artifacts():
    subprocess.run([sys.executable, 'build.py', '--check'], cwd=ROOT, check=True)
    Links().feed((DOCS / 'index.html').read_text(encoding='utf-8'))
    for path in DOCS.glob('*.zip'):
        with ZipFile(path) as archive:
            assert archive.testzip() is None, path
    with ZipFile(DOCS / 'fused-world-v5.4.1.zip') as archive:
        for name, suffix in [('scene', ''), ('test', '-test')]:
            assert archive.read(f'fused-world-v5.4.1{suffix}.html') == (DOCS / f'{name}.html').read_bytes()
    # Keep the approved reef shots pinned even if someone runs --record locally.
    reef = {
        'fish-reef.png': 'f6531fe8d8994b725d1d36a33e677a45300ea8822dfe1b99aed51de35d9f42e7',
        'reef-541-turn.png': '199e59c5657d9a2bb27225aa7a78f8aae3a6e7c930f246b3776aa539be526efb',
        'reef-541-face.png': '3ae9b974b3d27dd4fd377c1d139b98dfb3f0c66eb45725ac4e3ee4fc18258354',
    }
    for name, digest in reef.items():
        assert hashlib.sha256((DOCS / name).read_bytes()).hexdigest() == digest, name
    # The originals stay immutable across intentional changes to the sea and terrain.
    originals = {
        'panorama': '8a906c4f17dd178d9b4025d519dbc1ec688eaafb59f05cad1b49f884e479822e',
        'island': '5ecf1d65ca9ddf81b325deb8b0b242f4168aadc12e23b14fd29f4d29b32618b5',
        'grass': 'ba22cec32316eac98c3af288162de30ca4f06a49b9e8c8d4a7a414e81c15b710',
    }
    for view in VIEWS:
        assert hashlib.sha256((DOCS / f'ref-{view}.png').read_bytes()).hexdigest() == originals[view]
        png = (DOCS / f'release-{view}.png').read_bytes()
        assert png[:8] == bytes.fromhex('89504e470d0a1a0a') and png[16:24] == bytes.fromhex('000001c000000118')
    print('OK: downloads, relative paths and reference images')


def reference_run():
    from playwright.sync_api import sync_playwright
    handler = partial(SimpleHTTPRequestHandler, directory=str(DOCS))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        base = f'http://127.0.0.1:{server.server_port}/'
        chromium = Path('/usr/bin/chromium')
        browser = pw.chromium.launch(executable_path=str(chromium) if chromium.exists() else None,
                                     args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
        page = browser.new_page(viewport={'width': 402, 'height': 874}, device_scale_factor=1, has_touch=True)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.set_default_timeout(150000)
        page.goto(base)
        for view in VIEWS:
            page.locator(f'[data-mode="{view}"]').click()
            page.wait_for_function("document.getElementById('count').textContent.includes('个像素不同')")
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.set_viewport_size({'width': 448, 'height': 280})
        page.add_init_script("""Object.defineProperty(window,'__fw',{configurable:true,set(v){
          Object.defineProperty(this,'__fw',{value:v,configurable:true}); v.pause();
        }});""")
        # The disabled-land path must reproduce the accepted 5.2.6 cameras.
        coast = {
            'panorama': 'ef91c468c35888a5745729f449fa101b2c528c1bd4539226fa5ce4ab3f39b69d',
            'island': 'ae9e04b4110875462a00ac84d611d71e0692212199c779ce3cb90528de5e28d6',
            'grass': '448888503b2232988de08e374e649d5012d877f19939c3ff03f47044c1dc5087',
        }
        page.goto(base + 'test.html?backend=webgl2&view=panorama&land=0', wait_until='domcontentloaded')
        page.wait_for_function("window.__fusedReady || document.querySelector('#failmsg').textContent")
        assert page.evaluate('!!window.__fusedReady && !__fw.land.active'), errors
        for view, expected in coast.items():
            data = page.evaluate("""view=>{
                __fw.setView(view); __fw.step();
                return __fw.renderer.domElement.toDataURL();
            }""",view)
            assert hashlib.sha256(base64.b64decode(data.split(',')[1])).hexdigest() == expected, view
        print('OK: coast with land disabled matches v5.2.6',flush=True)
        page.goto(base + 'test.html?backend=webgl2&view=panorama', wait_until='domcontentloaded')
        page.wait_for_function("window.__fusedReady || document.querySelector('#failmsg').textContent")
        assert page.evaluate('!!window.__fusedReady'), errors
        for view in VIEWS:
            data = page.evaluate("""name=>{
                __fw.setView(name); __fw.step();
                return __fw.renderer.domElement.toDataURL();
            }""", view)
            assert base64.b64decode(data.split(',')[1]) == (DOCS / f'release-{view}.png').read_bytes(), view
        assert page.evaluate("__fw.sea.name==='bottle'")
        print(page.evaluate((ROOT / 'tools' / 'check-inland.js').read_text()), flush=True)
        print(page.evaluate((ROOT / 'tools' / 'check-water.js').read_text()), flush=True)
        page.set_viewport_size({'width': 402, 'height': 874})
        page.wait_for_function("document.getElementById('gl').width===402")
        for view, weather in [('valley','clear'),('manor','clear'),('bridge','clear'),('quay','rain'),('fort','cloud'),('mill','clear'),('mill','rain'),('chapel','fog'),('pasture','cloud'),('gulls','clear')]:
            result = page.evaluate("""([view,weather])=>{
                document.querySelector('[data-view="'+view+'"]').click();
                document.querySelector('[data-weather="'+weather+'"]').click();
                __fw.step();
                const {triangles,calls}=__fw.renderer.info.render;
                return [FW.view,__fw.weather.name,triangles,calls];
            }""", [view,weather])
            print(result, flush=True)
            assert result[:2] == [view,weather] and result[2] > 0
        # None of the old scenic cameras should have built the new geometry.
        assert page.evaluate("__fw.life.wildlife.groups.every(g=>!g.active&&!g.near&&!g.far)")
        # New scenic cameras activate the district and frame on portrait phones.
        for view in ('jiangnan', 'pagoda', 'polder', 'tulips', 'egret', 'deer', 'cows', 'koi', 'shoal'):
            result = page.evaluate("""view=>{
                document.querySelector('[data-view="'+view+'"]').click();
                __fw.step();
                const {land,camera}=__fw;
                const site=land.regions.sites.find(s=>s.name===view && s.active);
                const p=site?.family.animals[0].center.clone().project(camera);
                return [FW.view,land.active,land.regions.fish.active,
                    site?.family.animals.length,p&&[(1+p.x)*201,(1-p.y)*437]];
            }""", view)
            print(result, flush=True)
            assert result[:2] == [view, True]
            fish = view in ('koi', 'shoal')
            # The egret perches beside the koi pond. Its orbit can include the school.
            if view == 'egret':
                assert result[2] in (None, 'koi')
            else:
                assert result[2] == (view if fish else None)
            if fish:
                # Dragging and orbiting must not disturb the school.
                page.mouse.move(201,437)
                page.mouse.down()
                page.mouse.move(225,437)
                page.mouse.move(201,437)
                page.mouse.up()
                assert page.evaluate("__fw.land.regions.fish.tapped<0")
                page.touchscreen.tap(201,437)
                assert page.evaluate("__fw.land.regions.fish.tapped>=0")
                assert page.evaluate("""()=>{
                    __fw.step();
                    return __fw.renderer.getRenderTarget()===null &&
                        !__fw.land.regions.sites.some(s=>s.active);
                }""")
            if view in ('egret', 'deer', 'cows'):
                assert result[3] == (2 if view == 'egret' else 3)
                x,y = result[4]
                assert 0 < x < 402 and 0 < y < 874
                page.touchscreen.tap(x,y)
                assert page.evaluate("""name=>__fw.land.regions.sites
                    .find(s=>s.name===name).family.animals[0].tapped>=0""",view)
        assert page.evaluate("""()=>{
            const f=__fw;
            f.setView('island');f.step();
            return !f.land.regions.fish.active &&
                f.land.regions.sites.every(s=>!s.active && !s.family.mesh.visible);
        }""")
        for view, count in [('kittens', 2), ('rabbits', 3), ('ducks', 5)]:
            points, tris, calls, detail = page.evaluate("""name=>{
                document.querySelector('[data-view="'+name+'"]').click();
                __fw.step();
                const {triangles,calls}=__fw.renderer.info.render;
                const zone=__fw.life.wildlife.groups.find(g=>g.name===name);
                const points=zone.active.animals.map(a=>{
                    const p=a.center.clone().project(__fw.camera);
                    return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2];
                });
                return [points,triangles,calls,zone.near.mesh.geometry.index.count/3];
            }""", view)
            print([view,tris,calls,detail], flush=True)
            assert len(points) == count and 0 < detail < 30000
            assert page.locator('#panel').evaluate("el=>el.classList.contains('collapsed')")
            # A drag may orbit the camera, but must never count as a tap.
            x, y = points[0]
            page.mouse.move(x, y)
            page.mouse.down()
            page.mouse.move(x + 12, y)
            page.mouse.move(x, y)
            page.mouse.up()
            assert page.evaluate("""name=>__fw.life.wildlife.groups.find(g=>g.name===name)
                .active.animals.every(a=>a.tapped<0)""", view)
            for i, (x, y) in enumerate(points):
                assert 0 < x < 402 and 0 < y < 874
                page.touchscreen.tap(x, y)
                touched = page.evaluate("""name=>__fw.life.wildlife.groups.find(g=>g.name===name)
                    .active.animals.map(a=>a.tapped>=0)""", view)
                assert touched == [j <= i for j in range(count)], (view, i, touched)
            assert page.evaluate("""name=>{
                const {wildlife}=__fw.life, zone=wildlife.groups.find(g=>g.name===name);
                const pose=zone.near.mesh.material.uniforms.pose.value;
                const before=pose.map(m=>m.clone());
                wildlife.update(__fw.camera,.22);
                if(!pose.some((m,i)=>!m.equals(before[i])))return false;
                const near=zone.near;
                __fw.camera.position.sub(zone.point).setLength(10).add(zone.point);
                __fw.camera.lookAt(zone.point);
                wildlife.update(__fw.camera,0);
                if(!zone.far || zone.active!==zone.far || near.mesh.visible)return false;
                if(zone.far.mesh.geometry.index.count>=near.mesh.geometry.index.count)return false;
                __fw.setView('panorama'); wildlife.update(__fw.camera,0);
                if(wildlife.groups.some(g=>g.active)||near.mesh.visible)return false;
                __fw.setView(name); wildlife.update(__fw.camera,0);
                return zone.active===near && near.mesh.visible;
            }""",view)
        portrait = page.evaluate("__fw.camera.position.toArray()")
        page.set_viewport_size({'width': 874, 'height': 402})
        page.wait_for_function("__fw.camera.aspect>2")
        assert page.evaluate("__fw.camera.position.toArray()") != portrait
        page.set_viewport_size({'width': 402, 'height': 874})
        page.wait_for_function("__fw.camera.aspect<0.5")
        assert page.evaluate("p=>__fw.camera.position.distanceTo(new THREE.Vector3(...p))<1e-6",portrait)
        page.evaluate("()=>{document.getElementById('flyStart').click();__fw.step()}")
        assert page.evaluate("__fw.flight.active && __fw.expansion.state.wide && __fw.expansion.state.town")
        pause_button = page.locator('#flyPause')
        pause_button.tap()
        assert page.evaluate("""()=>{const f=__fw.flight, x=f.state.x;
            f.update(.05); return f.state.paused && f.state.x===x}""")
        pause_button.tap()
        page.locator('[data-pilot="up"]').tap()
        assert page.evaluate("!__fw.flight.state.auto")
        page.keyboard.down('ArrowLeft')
        assert page.evaluate("()=>{__fw.flight.update(.05);return __fw.flight.state.bank<0}")
        page.keyboard.up('ArrowLeft')
        page.locator('#flyCam').tap()
        assert page.evaluate("__fw.flight.state.high")
        page.locator('#flyAuto').tap()
        assert page.evaluate("""()=>{
            const flight=__fw.flight, f=flight.state, legs=new Set();
            for(let i=0;i<200*30;i++){
                flight.update(1/30);
                if(!(f.y>=52 && f.y<=190))return false;
                legs.add(f.leg);
            }
            return f.auto && legs.size===21 && f.route.length===21;
        }""")
        page.locator('#flyExit').tap()
        assert page.evaluate("""!__fw.flight.active && FW.view==='panorama' &&
            !__fw.expansion.state.town && !__fw.expansion.state.wide""")
        assert page.evaluate("""()=>{
            const f=__fw;
            document.querySelector('[data-view="overland"]').click(); f.step();
            if(!f.flight.active || !f.land.active || f.flight.state.z<250)return false;
            document.getElementById('withLand').click();
            f.flight.update(.05);
            if(f.land.active || f.flight.state.route.length!==15)return false;
            f.setView('bridge');f.step();
            return !f.flight.active && f.land.active && f.sea.name==='bottle';
        }""")
        page.evaluate("document.getElementById('restoreV5').click()")
        assert page.evaluate("!__fw.land.active && !__fw.land.root.visible")
        assert page.evaluate("""()=>{
            const scene=__fw;
            if(scene.sea.name!=='nso')return false;
            let waves;
            scene.scene.traverse(o=>{
                const u=o.material?.uniforms;
                if(u?.longPrevious && u?.chopWave)waves=u;
            });
            scene.step();scene.step();
            const sample=waves.longWave.value;
            scene.step();
            return sample && waves.longPrevious.value===sample && waves.longWave.value!==sample;
        }""")
        assert page.evaluate("__fw.life.wildlife.groups.every(g=>!g.active&&!g.near.mesh.visible)")
        assert page.evaluate("!__fw.life.enabled.value && __fw.weather.name==='clear' && FW.view==='panorama'")
        browser.close()
        server.shutdown()
        assert not errors, errors
        print('OK: inland, release renders, Bottle Sea FFT, flight, NSO rotation, mobile layout, weather, wildlife and reset')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--render', action='store_true')
    args = parser.parse_args()
    artifacts()
    if args.render:
        reference_run()
