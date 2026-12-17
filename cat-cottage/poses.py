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
import {duration} from './acting.ts'
import {stage,loadInterior} from './room.ts'
import {fresh} from './game.ts'
const canvas=document.querySelector('canvas')
import {loadCoat} from './coat.ts'
await Promise.all([loadCoat(),loadInterior()])
const state=fresh()
const room=stage(state,canvas)
const renderer=new WebGPURenderer({canvas, antialias:true,alpha:false,forceWebGL:location.search.includes('compat')})
renderer.shadowMap.enabled=true
await renderer.init()
renderer.setSize(384,384)
room.resize()
window.capture=([i,move,f,close,full])=>{
  state.selected=i
  room.draw(1.35+f*(move==='lick'||move==='scratch'?duration(i,move):1),move,f,{close,full,x:0,y:0})
  renderer.render(room.scene,room.camera)
  return canvas.toDataURL()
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
out=Path('/tmp/cat-review')
out.mkdir(exist_ok=True)
with TemporaryDirectory() as directory, sync_playwright() as pw:
    subprocess.run(['node','--input-type=module','-e',build,directory,entry],cwd=root,check=True)
    for atlas in ['coat.webp','masks.webp','oak.webp','window.webp']: shutil.copy(root/'public'/atlas,directory)
    Path(directory,'index.html').write_text('<canvas width="384" height="384"></canvas><script type="module" src="poses.js"></script>')
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=directory))
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=flags)
    page=browser.new_page()
    page.on('pageerror',lambda error:print(error,flush=True))
    page.goto('http://127.0.0.1:%s/'%server.server_port+('?compat' if 'compat' in sys.argv else ''))
    page.wait_for_function("!!window.capture",timeout=120000)
    def expose(index,actor,move,progress,close=1,full=0):
        data=page.evaluate('value=>capture(value)', [actor,move,progress,close,full])
        Path(out,f'{index:03}.png').write_bytes(base64.b64decode(data.split(',')[1]))
        print(index,actor,move,progress,flush=True)
    for i in range(3):
        expose(40+i,i,'',0,0)
        expose(43+i,i,'',0,1,1)
    if 'quick' in sys.argv:
        expose(0,0,'',.5)
        expose(1,2,'scratch',.5)
        browser.close()
        sys.exit()
    for i in range(3):
        for j,action in enumerate(['','pet','cheek','nose']):
            expose(i*4+j,i,action,.5)
    for k,(actor,move) in enumerate([(0,'lick'),(1,'hug'),(2,'hide'),(2,'knead'),(0,'snack'),(0,'sleep'),(0,'pair'),(0,'sun'),(2,'mail')]):
        expose(12+k,actor,move,.53,0)
    for n,f in enumerate([.26,.38,.47,.53,.605,.65,.70,.755,.825]):
        expose(21+n,0,'lick',f,0)
    for k,f in enumerate([0,.2,.5,.77]):
        expose(30+k,2,'scratch',f)
    if 'movie' in sys.argv:
        for n in range(108):
            expose(100+n,0,'lick',n/107,0)
    if 'movie' in sys.argv or 'scratch' in sys.argv:
        for n in range(99):
            expose(300+n,2,'scratch',n/98)
    browser.close()
    server.shutdown()
