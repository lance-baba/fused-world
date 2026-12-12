"""Compare deterministic direct canvas captures against the approved reef shots."""
import argparse
import base64
import io
import shutil
import subprocess
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

docs = Path(__file__).resolve().parents[1] / 'docs'
shots = {0: 'fish-reef.png', 40: 'reef-541-turn.png', 134: 'reef-541-face.png'}
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--compat', action='store_true', help='Check WebGL2 against the same reference')
parser.add_argument('--record', action='store_true', help='Replace the reference PNGs after review')
parser.add_argument('--video', type=Path, help='Export eight seconds of canvas frames to MP4')
args = parser.parse_args()
if args.compat and args.record:
    parser.error('Only WebGPU may set references')


def compare(name, raw):
    path = docs / name
    photo = Image.open(io.BytesIO(raw)).convert('RGB')
    assert photo.size == (540, 960), photo.size
    assert min(ImageStat.Stat(photo).stddev) > 20, 'Empty frame'
    if args.record:
        path.write_bytes(raw)
        return
    ref = Image.open(path).convert('RGB')
    assert ref.size == photo.size
    diff = ImageChops.difference(ref, photo)
    # Check the subject separately, so a missing fin cannot hide in open water.
    box = {'fish-reef.png': (70, 320, 420, 520), 'reef-541-turn.png': (300, 345, 480, 545),
           'reef-541-face.png': (90, 450, 280, 640)}[name]
    errors = [max(ImageStat.Stat(im).mean) for im in (diff, diff.crop(box))]
    print(name, 'max channel MAE (frame, fish)', errors, flush=True)
    assert errors[0] < 3 and errors[1] < 5, 'Review changed reef rendering'


def capture(page, video):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.set_default_timeout(150000)
    page.add_init_script("""Object.defineProperty(window,'__fw',{configurable:true,set(v){
      Object.defineProperty(this,'__fw',{value:v,configurable:true});v.pause()
    }});""")
    page.goto(f'http://127.0.0.1:{server.server_port}/scene.html?view=reef' +
              ('&backend=webgl2' if args.compat else ''), wait_until='domcontentloaded')
    page.wait_for_function("window.__fusedReady || document.querySelector('#failmsg')?.textContent")
    assert page.evaluate('window.__fusedReady && !!__fw.renderer.isWebGPU') == (not args.compat), errors
    previous = -1
    for i in (range(192) if video else shots):
        # step() advances the hero by 1/60 s. Advance the same simulation
        # between keyframes even when skipping the expensive GPU submissions.
        data, stats, clock, failed = page.evaluate("""async ([index,prev])=>{
          const f=__fw,h=f.hero;
          if(index===0)f.setView('reef');
          for(let j=prev+1;j<index;j++){h.update(1/24);h.view()}
          if(index)h.update(1/40);
          f.step();
          const src=f.renderer.domElement.toDataURL();
          if(f.renderer.isWebGPU)await f.renderer.device.queue.onSubmittedWorkDone();
          return [src,f.renderer.info.render,h.state.time,document.querySelector('dialog').open];
        }""", [i, previous])
        previous = i
        assert not errors and not failed, errors
        assert abs(clock - (i/24 + 1/60)) < .0001, clock
        assert 0 < stats['calls'] <= 20 and 0 < stats['triangles'] < 175000, stats
        frame = base64.b64decode(data.split(',')[1])
        if i in shots:
            print(i, stats, flush=True)
            compare(shots[i], frame)
        if video:
            video.stdin.write(frame)
            if i % 24 == 23:
                print(i+1, 'frames', flush=True)


flags = ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-unsafe-swiftshader',
         '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan',
         '--disable-vulkan-surface']
handler = partial(SimpleHTTPRequestHandler, directory=str(docs))
with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=flags)
    page = browser.new_page(viewport={'width': 540, 'height': 960}, has_touch=True)
    if args.video:
        command = ['ffmpeg', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '24',
                   '-vcodec', 'png', '-i', '-', '-an', '-vcodec', 'libx264', '-threads', '2',
                   '-preset', 'fast', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
                   '-y', str(args.video)]
        with subprocess.Popen(command, stdin=subprocess.PIPE) as proc:
            capture(page, proc)
        assert proc.returncode == 0
    else:
        capture(page, None)
    browser.close()
    server.shutdown()
