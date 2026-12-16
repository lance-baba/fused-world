"""Read the actual stereo mix after the volume control, including mobile taps."""
from studio import *
import subprocess
def test(gl):
    d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    js=d.evaluate
    errors=[]
    d.on('pageerror',lambda e:errors.append(str(e)))
    d.add_init_script("""const wire=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(to,...args){
      if(to===this.context.destination&&!window.tapNode)window.tapNode=this;
      return wire.call(this,to,...args)
    }""")
    d.goto(f'http://127.0.0.1:{server.server_port}/?inspect'+('&backend=webgl2' if gl else ''))
    d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
    assert js('!!window.wv') and js('!!wv.renderer.isWebGPU')!=gl and not errors,errors
    assert not js('!!wv.sound.context')
    if gl:d.touchscreen.tap(180,425)
    else:d.keyboard.press('w')
    d.wait_for_function("wv.sound.context?.state==='running'",timeout=5000)
    rate=js("""()=>{
      const a=wv.sound,c=a.context,tap=c.createScriptProcessor(2048,2,2);
      Object.assign(window,{a,tap,pcm:[],levels:[],p:wv.s,cam:wv.camera,vol:v=>{
        const b=document.getElementById('volume');b.value=v;b.oninput()
      },button:id=>document.getElementById(id).click()});
      tapNode.connect(tap);tap.connect(c.destination);
      tap.onaudioprocess=e=>{
        let l=e.inputBuffer.getChannelData(0),r=e.inputBuffer.getChannelData(1),x=0,y=0,h=0;
        const buf=new Int16Array(4096);
        for(let i=0;i<2048;i++){
          x+=l[i]**2;y+=r[i]**2;h=Math.max(h,Math.abs(l[i]),Math.abs(r[i]));
          buf[i*2]=l[i]*32767;buf[i*2+1]=r[i]*32767
        }
        levels.push([Math.sqrt(x/2048),Math.sqrt(y/2048),h]);
        pcm.push(btoa(String.fromCharCode(...new Uint8Array(buf.buffer))))
      };
      vol(100);
      return c.sampleRate
    }""")
    tracks=[]
    def listen(key,cmd,ms=1300):
        values=js("""async ([code,ms])=>{
          eval(code);
          levels.length=pcm.length=0;
          const timer=setInterval(()=>a.listen(p,cam),75);
          await new Promise(r=>setTimeout(r,ms));clearInterval(timer);
          const end=levels.slice(-10);
          return [...[0,1].map(i=>end.reduce((n,q)=>n+q[i],0)/end.length),Math.max(...levels.map(q=>q[2]))]
        }""",[cmd,ms])
        print(gl,key,values,errors,flush=True)
        assert 0<values[2]<.99 or key=='silent'
        assert values[2]<.99 and not errors,errors
        if key in ['right','left','forest','night','sea','rain','fish','deep'] and not gl:
            tracks.extend(js('pcm'))
        return values
    def place(key,x,z,yaw):
        js("([x,z,t])=>{wv.place({x,z:z-3.6});wv.orbit(t,.21);wv.frame(.05)}",[x,z,yaw])
        if not gl:
            url=js("wv.renderer.domElement.toDataURL()")
            im=Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGB')
            assert min(ImageStat.Stat(im).stddev)>6
            im.save(root/'views'/f'guild-{key}-0181.webp',quality=94)
    place('stream',-15.5,-69,1.57)
    span=1500 if gl else 3400
    l,r,_=listen('right','wv.orbit(0,.21);wv.frame(.04)',span)
    assert r>l*1.25
    x,y,_=listen('left','wv.orbit(Math.PI,.21);wv.frame(.04)',span)
    assert x>1.25*y and x>.004
    place('woods',-9,53.6,0)
    listen('forest',"[0,420,850,1270].forEach(t=>setTimeout(()=>a.cue('grass'),t))",span)
    listen('night','wv.uniforms.evening.value=1',span)
    place('coast',122,0,1.57)
    listen('sea','wv.uniforms.evening.value=0',span)
    listen('rain','wv.uniforms.weather.value.x=1',span)
    listen('fish',"""a.cue('splash');setTimeout(()=>a.cue('bite'),700);
        for(let t=1150;t<2700;t+=350)setTimeout(()=>a.cue('reel'),t)""",3000)
    listen('deep','p.diving=true',span)
    assert max(listen('silent','vol(0)')[:2])<.00005
    assert min(listen('music',"vol(100);button('music');button('effects');p.diving=false")[:2])>.0001
    js("button('music')")
    d.wait_for_function("a.context.state==='suspended'")
    js("button('effects')")
    d.wait_for_function("a.context.state==='running'")
    js("""()=>{
      Object.defineProperty(document,'hidden',{value:true,configurable:true});
      document.dispatchEvent(new Event('visibilitychange'))
    }""")
    d.wait_for_function("a.context.state==='suspended'")
    js("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))")
    d.wait_for_function("a.context.state==='running'")
    js("a.listen(p,cam);button('bag')")
    d.wait_for_timeout(550)
    assert js('levels.slice(-4).every(v=>v[2]<.0001)')
    if not gl:
        subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(rate),'-ac','2','-i','pipe:0','-af','afade=t=in:d=0.12,areverse,afade=t=in:d=0.3,areverse','-b:a','160k',str(root/'views/listen-0181.m4a')],input=b''.join(map(base64.b64decode,tracks)),check=True)
    js("button('effects')")
    d.reload()
    d.wait_for_function('window.wv',timeout=90000)
    d.keyboard.press('w')
    assert js('!wv.sound.enabled.effects') and not errors,errors
    d.close()
with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:test(gl)
    browser.close()
