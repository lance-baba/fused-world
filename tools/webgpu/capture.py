"""Collect the expanded material variants without relying on driver-specific GLSL."""
import base64
import gzip
import json
import re
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
html = (root / 'docs/scene.html').read_text()
payload = re.search(r'const PAYLOAD_B64 = "([^"]+)',html)[1]
source = gzip.decompress(base64.b64decode(payload))
marker = b'renderer.outputColorSpace = THREE.SRGBColorSpace;'
assert source.count(marker)==1
source = source.replace(marker,b'collect(renderer);'+marker)
html = html.replace(payload,base64.b64encode(gzip.compress(source)).decode())
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page = browser.new_page(viewport={'width':700,'height':410})
    page.add_init_script("""
        Object.defineProperty(window,'__fw',{configurable:true,set(v){
          Object.defineProperty(this,'__fw',{value:v,configurable:true});v.pause()
        }});
        window.bank={};
        window.collect=r=>{
          r.render=scene=>scene.traverse(m=>{
            const a=m.material;
            if(!a?.vertexShader)return;
            const key=JSON.stringify([a.vertexShader,a.fragmentShader,a.defines,!!m.isInstancedMesh]);
            bank[key]={v:a.vertexShader,f:a.fragmentShader,d:a.defines,i:!!m.isInstancedMesh,rt:!!r.getRenderTarget()};
          });
        };
    """)
    page.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html'))
    page.goto('http://127.0.0.1/scene.html?backend=webgl2&view=island')
    page.wait_for_function('window.__fusedReady',timeout=120000)
    materials = page.evaluate("""()=>{
        const f=__fw;
        for(const n of ['panorama','cows','deer','egret','koi','kittens','rabbits','ducks','flight','overland','port','west']){
          f.setView(n);f.weather.set('rain');f.step();
        }
        f.setView('swim');f.step();
        f.hero.state.depth=2;f.step();
        f.setView('reef');f.step();
        f.setView('lotus');f.step();
        f.setView('panorama');f.sea.set('nso');f.step();
        return Object.values(bank)
    }""")
    browser.close()
Path('shaders.json').write_text(json.dumps(materials))
print(len(materials),'material variants')
