"""Reproduce commute, delivery and shop cameras without exposing test controls to players."""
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
const views=[[0,34],[1,33],[2,38],[3,39],[4,53],[0,47],[1,56],[2,72],[3,51],[4,67],[0,88],[1,100],[2,146]]
window.capture=async n=>{
 v.see('street')
 const [id,t]=views[n]??[0,80]
 if(n<views.length){
 v.follow(id)
 v.draw(.04,16/9,[],t-.4)
 for(let k=0;k<280&&!v.staff.loaded.has(id);k++){
  v.draw(.04,16/9,[],t-.4)
  await new Promise(resolve=>setTimeout(resolve,40))
 }
 if(!v.staff.loaded.has(id))throw Error('loading')
 }else{
 v.jump(n-views.length)
 v.doorway(v.door)
 }
 for(let k=9;k>=0;k--)v.draw(.04,16/9,[],t-k*.04)
 renderer.render(v.currentScene,camera)
 return [canvas.toDataURL(),renderer.info.render.drawCalls,renderer.info.render.triangles]
}
// Cut only between real-time takes. Use the same renderer, daylight, rig,
// camera and route as a player following the animal.
const film=location.search.includes('film')
if(film)renderer.setSize(640,360)
const cuts=[[0,0,32.75],[48,0,45.25],[96,1,32],[144,1,54.4],[192,2,36.8],[240,2,69.7],[288,4,52],[324,3,48.75]]
window.filmFrame=async n=>{
 const [first,id,start]=cuts.filter(c=>n>=c[0]).at(-1)
 if(first===n){
   v.see("street")
   v.follow(id)
   v.draw(0,16/9,[],start-.5)
   for(let k=0;k<250&&!v.staff.loaded.has(id);k++){
    v.draw(0,16/9,[],start-.5)
    await new Promise(resolve=>setTimeout(resolve,40))
   }
   if(!v.staff.loaded.has(id))throw Error('missing resident')
   for(let k=12;k>0;k--)v.draw(1/24,16/9,[],start-k/24)
 }
 v.draw(1/24,16/9,[],start+(n-first)/24)
 renderer.render(v.currentScene,camera)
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
out=Path("/tmp/shift13")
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
    page.goto('http://127.0.0.1:%s/'%server.server_port+('?film' if 'movie' in sys.argv else ''))
    page.wait_for_function("!!window.capture",timeout=120000)
    movie="movie" in sys.argv
    for n in range(*(map(int,sys.argv[2:4]) if movie and len(sys.argv)==4 else [384 if movie else 17])):
        data,calls,triangles=page.evaluate('n=>filmFrame(n)' if movie else 'n=>capture(n)',n)
        Path(out,f'film{n:03}.png' if movie else f'run{n:02}.png').write_bytes(base64.b64decode(data.split(',')[1]))
        print(n,calls,triangles,flush=True)
    browser.close()
    server.shutdown()
