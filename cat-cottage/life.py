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
 const spot=n<80?"sofa":n<176?"tree":n<240?"table":"sun"
 let result
 for(let i=previous+1;i<=n;i++){
 if([0,80,176,240].includes(i)){
   trip.enter(2)
   const c=trip.draw(0,16/9).c
   const end={sofa:[-.45,-5.7],tree:[-14.65,.2],table:[4.6,1.8],sun:[-13,3.5]}[spot]
   c.x=end[0]; c.z=end[1];c.heading=spot==="sun"?-Math.PI/2:Math.PI
   trip.command(spot)
   for(let j=0;j<({sofa:25,tree:23,table:25,sun:8})[spot];j++)trip.draw(1/24,16/9)
 }
 result=trip.draw(1/24,16/9)
 }
 previous=n
 const {c,player}=result
 renderer.render(trip.scene,trip.camera)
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
out=Path("/tmp/cat-life9")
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
    frames=[0,21,47,76,85,110,133,172,181,209,232,249,286]
    if "movie" in sys.argv: frames=range(312)
    if "sofa" in sys.argv: frames=range(80)
    for n in frames:
        data,*metrics=page.evaluate('n=>capture(n)',n)
        Path(out,f'trail{n:03}.png').write_bytes(base64.b64decode(data.split(',')[1]))
        print(n,*[round(x,2) if isinstance(x,float) else x for x in metrics],flush=True)
    browser.close()
    server.shutdown()
