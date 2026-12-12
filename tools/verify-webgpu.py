"""Exercise both renderer choices and the two oceans in Chromium on localhost."""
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
    url = f'http://127.0.0.1:{server.server_port}/scene.html?view=island'
    page = browser.new_page(viewport={'width':402,'height':874},has_touch=True)
    page.set_default_timeout(150000)
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    page.add_init_script(pause)
    page.goto(url)
    page.wait_for_function("window.__fusedReady || document.querySelector('dialog').open")
    assert page.evaluate("""window.__fw?.renderer.isWebGPU && __fw.sea.name==='bottle'
        && document.querySelector('#gl').getContext('webgpu') instanceof GPUCanvasContext"""),errors
    for view in ['island','grass','panorama','flight','deer','koi','shoal','nso','bottle']:
        data = page.evaluate("""async view=>{
            const f=__fw;
            if(['nso','bottle'].includes(view)){
                f.setView('island');
                document.querySelector('[data-sea="'+view+'"]').click();
                if(f.sea.name!==view)throw Error('Ocean switch failed');
            }else f.setView(view);
            f.weather.set(view==='flight'?'rain':'clear');
            f.step();
            const image=f.renderer.domElement.toDataURL('image/webp',.94);
            await f.renderer.device.queue.onSubmittedWorkDone();
            return image.split(',')[1];
        }""",view)
        shot = base64.b64decode(data)
        assert not errors and not page.locator('dialog').is_visible(),errors
        assert len(shot)>5000,(view,len(shot))
        if len(sys.argv)>1:
            Path(sys.argv[1],view+'.webp').write_bytes(shot)
        print(view,len(shot),flush=True)
    page.close()
    page=browser.new_page(viewport={'width':402,'height':874})
    page.add_init_script(pause+"Object.defineProperty(navigator,'gpu',{value:undefined});")
    page.goto(url)
    page.wait_for_selector('#gpuChoice[open]')
    assert not page.evaluate("!!window.__fw")
    page.locator('#gpuCompat').click()
    page.wait_for_url('**/*backend=webgl2*')
    page.wait_for_function("window.__fusedReady")
    assert page.evaluate("__fw.renderer.isWebGLRenderer && __fw.sea.name==='bottle'")
    browser.close()
    server.shutdown()
    print('OK WebGPU, weather, animals, flight, both oceans and explicit compatibility choice')
