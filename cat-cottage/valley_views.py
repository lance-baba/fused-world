"""Reproduce seven fixed valley views without exposing test controls to players."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
import shutil
import subprocess
import base64
import sys

entry = """
import {WebGPURenderer} from 'three/webgpu'
import {village} from './village.ts'
const canvas=document.querySelector('canvas')
const renderer=new WebGPURenderer({canvas,antialias:true})
renderer.shadowMap.enabled=true
await renderer.init()
renderer.setSize(832,468)
const v=village()
const {scene,camera}=v
v.see('street')
const views=[
  [0,2.5,21,0,1,49],
  [12,11,22,-32,0,43],
  [-49,16,-21,-70,12,-55],
  [48,21,-24,74,15,-56],
  [-71,11,82,-59,5,53],
  [74,15,84,57,9,58],
  [-15,25,30,0,4,-5]
]
window.capture=async n=>{
  if(n>1&&n<6){
    v.jump(n-2)
    for(let k=0;k<150&&v.ready!==n-2;k++){
      v.draw(.04,16/9)
      await new Promise(resolve=>setTimeout(resolve,40))
    }
    if(v.ready!==n-2)throw Error("missing resident")
  }else v.see("street")
  v.evening(n===6)
  v.draw(.04,16/9,[0,1,2,3])
  const [x,y,z,a,b,c]=views[n]
  camera.position.set(x,y,z)
  camera.lookAt(a,b,c)
  camera.fov=48
  camera.updateProjectionMatrix()
  renderer.render(scene,camera)
  return [canvas.toDataURL(),renderer.info.render.drawCalls,renderer.info.render.triangles]
}
"""
build = """
import {build} from 'vite'
await build({publicDir:false,build:{outDir:process.argv[1],emptyOutDir:false,lib:{entry:'./src/main.ts',name:'Poses',formats:['es'],fileName:()=> 'poses.js'}},plugins:[
{name:'pose-review',enforce:'pre',load(id){if(id.endsWith('/src/main.ts'))return process.argv[2]}}
]})
"""
root = Path(__file__).resolve().parent
flags = ['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-gpu-watchdog']
out=Path("/tmp/valley12")
out.mkdir(exist_ok=True)
with TemporaryDirectory() as directory, sync_playwright() as pw:
    subprocess.run(['node','--input-type=module','-e',build,directory,entry],cwd=root,check=True)
    shutil.copytree(root/"public/sculpts",Path(directory,"sculpts"))
    Path(directory,'index.html').write_text('<canvas width="384" height="384"></canvas><script type="module" src="poses.js"></script>')
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=directory))
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=flags)
    page=browser.new_page()
    page.on('pageerror',lambda error:print(error,flush=True))
    page.goto('http://127.0.0.1:%s/'%server.server_port+('?compat' if 'compat' in sys.argv else ''))
    page.wait_for_function("!!window.capture",timeout=120000)
    for n in range(7):
        data,calls,triangles=page.evaluate('n=>capture(n)',n)
        Path(out,f'valley{n}.png').write_bytes(base64.b64decode(data.split(',')[1]))
        print(n,calls,triangles,flush=True)
    browser.close()
    server.shutdown()
