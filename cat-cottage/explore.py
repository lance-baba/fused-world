"""Reproduce actual rig poses without exposing test controls to players."""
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
import {loadCoat} from './coat.ts'
import {loadHouse} from './house.ts'
import {trail} from './trail.ts'
const canvas=document.querySelector('canvas')
const [,assets]=await Promise.all([loadCoat(),loadHouse()])
const trip=trail(assets)
trip.enter(2)
const renderer=new WebGPURenderer({canvas, antialias:true,alpha:false,forceWebGL:location.search.includes('compat')})
renderer.shadowMap.enabled=true
await renderer.init()
renderer.setSize(704,396)
let previous=-1
window.capture=n=>{
 let result
 for(let i=previous+1;i<=n;i++){
 if(i===50)trip.draw(0,16/9).c.go({x:-8.5,z:-9},true)
 if(i===100)trip.command("hop")
 result=trip.draw(i>=50&&i<100||i>=173&&i<201?1/48:1/24,16/9)
 }
 previous=n
 const {c,player}=result
 const camera=trip.camera.clone()
 if(n<100){
 camera.position.set(-10.88,1.55,c.z-.72)
 camera.lookAt(c.x,1.37,c.z-.09)
 camera.fov=74
 camera.updateProjectionMatrix()
 }else if(n>=162&&n<215||n>=265){
 camera.position.set(1.36,2.54,10.12)
 camera.fov=72
 camera.updateProjectionMatrix()
 // Keep the nose and tail in frame while the pelvis crosses the bench.
 const u=Math.min(1,Math.max(0,(c.x+.2)/3.2))
 camera.lookAt(.53+.91*u*u*(3-2*u),2.23,6)
 }
 renderer.render(trip.scene,camera)
 return [canvas.toDataURL(),c.mode,c.x,c.z,c.y,player.x,player.z,renderer.info.render.drawCalls,renderer.info.render.triangles]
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
out=Path('/tmp/cat-bench' if 'bench' in sys.argv else '/tmp/cat-review')
out.mkdir(exist_ok=True)
with TemporaryDirectory() as directory, sync_playwright() as pw:
    subprocess.run(['node','--input-type=module','-e',build,directory,entry],cwd=root,check=True)
    for atlas in ['coat.webp','masks.webp','oak.webp','window.webp','garden.webp']: shutil.copy(root/'public'/atlas,directory)
    Path(directory,'index.html').write_text('<canvas width="384" height="384"></canvas><script type="module" src="poses.js"></script>')
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=directory))
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=flags)
    page=browser.new_page()
    page.on('pageerror',lambda error:print(error,flush=True))
    page.goto('http://127.0.0.1:%s/'%server.server_port+('?compat' if 'compat' in sys.argv else ''))
    page.wait_for_function("!!window.capture",timeout=120000)
    frames=range(0,300,10)
    if 'movie' in sys.argv: frames=range(300)
    if 'sample' in sys.argv: frames=[0,31,62,65,69,173,180,184,191,280]
    if 'bench' in sys.argv: frames=[*range(180,215),*range(265,281)]
    for n in frames:
        data,*metrics=page.evaluate('n=>capture(n)',n)
        Path(out,f'trail{n:03}.png').write_bytes(base64.b64decode(data.split(',')[1]))
        print(n,*[round(x,2) if isinstance(x,float) else x for x in metrics],flush=True)
    browser.close()
    server.shutdown()
