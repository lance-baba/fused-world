"""Camera-induced motion at the west beach. Requires Playwright, Pillow and NumPy."""
import base64
import sys
import io
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

docs = Path(__file__).resolve().parents[1] / 'docs'
handler = partial(SimpleHTTPRequestHandler, directory=str(docs))
flags = ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader',
         '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader',
         '--enable-features=Vulkan', '--disable-vulkan-surface']
with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=flags)
    page = browser.new_page(viewport={'width':384,'height':320}, has_touch=True)
    page.set_default_timeout(150000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script("""Object.defineProperty(window,'__fw',{configurable:true,set(v){
      Object.defineProperty(this,'__fw',{value:v,configurable:true});v.pause()
    }});""")
    page.goto(f'http://127.0.0.1:{server.server_port}/test.html?view=panorama&debug')
    page.wait_for_function("window.__fusedReady || document.querySelector('dialog').open")
    assert page.evaluate("window.__fw?.renderer.isWebGPU && __fw.sea.name==='bottle'"), errors
    # Seed the FFT at the same simulation time as the five reference views.
    page.evaluate("""()=>{
      const f=__fw;
      f.setView('panorama');
      for(let i=0;i<5;i++)f.step();
      f.camera.fov=2*Math.atan(.5)*180/Math.PI;
      f.camera.updateProjectionMatrix();
      f.camera.up.set(0,0,-1);
      window.stepFFT=f.sea.fft.step;
      f.sea.fft.step=()=>{};
    }""")
    frames = []
    for i in range(5):
        data = page.evaluate("""x=>{
          const f=__fw;
          f.camera.position.set(x,128,63);
          f.camera.lookAt(x,0,63);
          f.step();
          return f.renderer.domElement.toDataURL().split(',')[1];
        }""", -185+.8*i)
        pixels = np.asarray(Image.open(io.BytesIO(base64.b64decode(data))).convert('RGB'),dtype=float)
        assert pixels.shape == (320,384,3) and pixels.std()>10
        # At 128 m altitude the water plane spans 128 m vertically.
        # Translating 0.8 m right moves the shore two pixels left.
        frames.append(pixels[:,100-2*i:160-2*i])
    # A full cycle, on the same camera. Restore the real FFT before probing
    # the shoreline so the sand and the water advance on the same clock.
    page.evaluate("""()=>{
      const f=__fw; f.camera.up.set(0,1,0); f.sea.fft.step=window.stepFFT;
      f.setView('tide');
    }""")
    water=[]
    for i in range(11):
        png = page.evaluate("""()=>{
          const f=__fw; f.step(.5);
          return f.renderer.domElement.toDataURL().split(',')[1];
        }""")
        raw=base64.b64decode(png)
        if '--shots' in sys.argv:
            Path(sys.argv[sys.argv.index('--shots')+1],f'tide-{i}.png').write_bytes(raw)
        image=np.asarray(Image.open(io.BytesIO(raw)).convert('RGB'),dtype=float)
        water.append(image[130:230,70:310])
    progress=np.abs(np.diff(water,axis=0)).mean(axis=(1,2,3))
    print('Swash over 5 s',progress,flush=True)
    assert progress.min()>.2 and progress.max()<85
    browser.close()
    server.shutdown()
    assert not errors, errors
    delta = np.abs(np.diff(frames, axis=0)).mean(axis=3)
    print('Mean absolute RGB difference',delta.mean(),'P99',np.percentile(delta,99))
    assert 0 < delta.mean() < .32 and np.percentile(delta,99) < 5
