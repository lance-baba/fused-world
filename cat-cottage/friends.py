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
import {village} from './village.ts'
import {trail} from './trail.ts'
const canvas=document.querySelector('canvas')
const [,assets]=await Promise.all([loadCoat(),loadHouse()])
let seed=130;Math.random=()=> (seed=seed*16807%2147483647)/2147483647
const trip=trail(assets)
await trip.select(0)
trip.enter(2)
const renderer=new WebGPURenderer({canvas, antialias:true,alpha:false,forceWebGL:location.search.includes('compat')})
renderer.shadowMap.enabled=true
await renderer.init()
renderer.setSize(704,396)
await trip.together(true,[0,3,2])
const town=village()
await town.load()
let prev=-1
window.capture=async n=>{
 let result
 const shot=n<88?'chase':n<184?'lick':n<248?'nap':n<296?'yard':n<344?'roe-fawn':'brown-hare'
 if(n>=248){
   const start=n<296?248:n<344?296:344
   if(prev<start){
     town.see(shot)
     const time=n<296?2.5:n<344?6.14:10.43
     while(town.herdYard.deer.time<time)town.draw(1/24,16/9)
   }
   for(let i=Math.max(start,prev+1);i<=n;i++)town.draw(1/24,16/9)
   prev=n
   renderer.render(town.scene,town.camera)
   return [canvas.toDataURL(),shot,town.herdYard.deer.time,renderer.info.render.drawCalls,renderer.info.render.triangles]
 }
 for(let i=prev+1;i<=n;i++){
 if([0,88,184].includes(i)){
   trip.enter(0)
   await trip.together(true,[0,3,2])
   trip.command(i===0?"chase":i===88?"lick":"nap")
   for(let j=0;j<480;j++){
     result=trip.draw(1/24,16/9)
     if(result.home.active)break
   }
   if(!result.home.active)throw Error("gather")
   for(let k=0;k<(i===0?26:i===88?68:50);k++)trip.draw(1/24,16/9)
 }
 result=trip.draw(1/24,16/9)
 }
 prev=n
 renderer.render(trip.scene,trip.camera)
 return [canvas.toDataURL(),shot,result.home.elapsed,renderer.info.render.drawCalls,renderer.info.render.triangles]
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
out=Path("/tmp/friends10")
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
    frames=[0,21,47,69,88,99,112,130,159,172,184,205,225,240,248,263,273,295,296,321,343,344,365,383]
    if "movie" in sys.argv: frames=range(384)

    for n in frames:
        data,*metrics=page.evaluate('n=>capture(n)',n)
        Path(out,f'trail{n:03}.png').write_bytes(base64.b64decode(data.split(',')[1]))
        print(n,*[round(x,2) if isinstance(x,float) else x for x in metrics],flush=True)
    browser.close()
    server.shutdown()
