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
await trip.select(0)
trip.enter(2)
const renderer=new WebGPURenderer({canvas, antialias:true,alpha:false,forceWebGL:location.search.includes('compat')})
renderer.shadowMap.enabled=true
await renderer.init()
renderer.setSize(704,396)
let previous=-1
window.capture=async n=>{
 let result
 for(let i=previous+1;i<=n;i++){

 if(i===200||i===225||i===250||i===275){
 await trip.select([1,4,3,2][(i-200)/25])
 trip.enter(2)
 trip.command(i===275?"groom":i===250?"sleep":"sit")
 }
 if(i===50)trip.draw(0,16/9).c.go({x:-8.5,z:-9},true)
 if(i===100){trip.command("hop");trip.command("wide")}
 result=trip.draw(i>=50&&i<100||i>=154&&i<184?1/48:1/24,16/9)
 }
 previous=n
 const {c,player}=result
 const camera=trip.camera.clone()
 if(n>=20&&n<100){
 camera.position.set(-12.48,1.68,c.z-1.17)
 camera.lookAt(c.x,1.26,c.z+.05)
 camera.fov=53
 camera.updateProjectionMatrix()
 }else if(n>=144&&n<200){
 camera.position.set(.74,2.68,12.55)
 camera.fov=52
 camera.updateProjectionMatrix()
 camera.lookAt(.53+.28*c.x,1.93,6)
 }else if(n>=200){
 const zoom=n<225?.73:1
 camera.position.set(c.x-1.2,1.84*zoom,c.z-4.87*zoom)
 camera.lookAt(c.x,(n>=250&&n<275?.85:1.32)*zoom,c.z)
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
out=Path("/tmp/cat-forest" if "forest" in sys.argv else "/tmp/cat-review")
out.mkdir(exist_ok=True)
with TemporaryDirectory() as directory, sync_playwright() as pw:
    subprocess.run(['node','--input-type=module','-e',build,directory,entry],cwd=root,check=True)
    shutil.copytree(root/"public/sculpts",Path(directory,"sculpts"))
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
    if "movie" in sys.argv: frames=range(300)
    if "forest" in sys.argv: frames=range(275,300)
    if 'sample' in sys.argv: frames=[0,15,31,65,100,127,149,164,170,177,192,219,242,270,295]
    for n in frames:
        data,*metrics=page.evaluate('n=>capture(n)',n)
        Path(out,f'trail{n:03}.png').write_bytes(base64.b64decode(data.split(',')[1]))
        print(n,*[round(x,2) if isinstance(x,float) else x for x in metrics],flush=True)
    browser.close()
    server.shutdown()
