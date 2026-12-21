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
import {field} from './field.ts'
const canvas=document.querySelector('canvas')
const [dogs,ranch]=await Promise.all([field("dogs"),field("ranch")])
const renderer=new WebGPURenderer({canvas, antialias:true,alpha:false,forceWebGL:location.search.includes('compat')})
renderer.shadowMap.enabled=true
await renderer.init()
renderer.setSize(704,396)
let prev=-1
window.capture=async n=>{
 let f=n<180?dogs:ranch
 for(let i=prev+1;i<=n;i++){
   f=i<180?dogs:ranch
   if(i===0)f.life.order('fetch')
   if(i===124){f.life.select(1);f.life.order('sit')}
   if(i===152)f.life.select(2)
   if(i===180){f.life.order('canter');f.zoom(true)}
   if(i===214)f.zoom(false)
   if(i===267){f.life.select(1);f.life.order('picnic')}
   f.draw(1/24,16/9)
 }
 prev=n
 renderer.render(f.scene,f.camera)
 return [canvas.toDataURL(),f.life.current.key,f.life.stage,renderer.info.render.drawCalls,renderer.info.render.triangles]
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
out=Path("/tmp/journey11")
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
    frames=[0,15,28,37,45,53,62,72,89,100,119,142,167,183,213,219,242,260,276,302,331]
    if 'movie' in sys.argv: frames=range(336)
    for n in frames:
        data,*metrics=page.evaluate('n=>capture(n)',n)
        Path(out,f'trail{n:03}.png').write_bytes(base64.b64decode(data.split(',')[1]))
        print(n,*[round(x,2) if isinstance(x,float) else x for x in metrics],flush=True)
    browser.close()
    server.shutdown()
