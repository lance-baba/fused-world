"""Read the actual stereo mix after the volume control, including mobile taps."""
from studio import *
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
    js("""()=>{
      const a=wv.sound,c=a.context,tap=c.createScriptProcessor(2048,2,2);
      Object.assign(window,{a,tap,levels:[],p:wv.s,cam:wv.camera,vol:v=>{
        const b=document.getElementById('volume');b.value=v;b.oninput()
      },button:id=>document.getElementById(id).click()});
      tapNode.connect(tap);tap.connect(c.destination);
      tap.onaudioprocess=e=>{
        let l=e.inputBuffer.getChannelData(0),r=e.inputBuffer.getChannelData(1),x=0,y=0,h=0;
        for(let i=0;i<2048;i++){
          x+=l[i]**2;y+=r[i]**2;h=Math.max(h,Math.abs(l[i]),Math.abs(r[i]));
        }
        levels.push([Math.sqrt(x/2048),Math.sqrt(y/2048),h]);
      };
      vol(100);
    }""")
    d.wait_for_function("a.song?.currentTime>.2",timeout=10000)
    assert js('a.song.loop&&a.song.duration>159&&a.song.duration<161&&a.enabled.effects')
    print(gl,'music',js('a.song.duration'))
    js("button('music')")
    assert js('a.song.paused')
    # Identify each transient by its envelope in the actual browser graph.
    beats=js("""async ()=>{
      const proto=AudioParam.prototype,orig=proto.exponentialRampToValueAtTime;
      const heard=[],events=[];
      proto.exponentialRampToValueAtTime=function(f,t){
        if(f===580||f===130||f===988*.998||f===1175*.998)events.push(f>900?'bell':f);
        return orig.call(this,f,t)
      };
      const old=wv.world.people;
      try{
        for(const actor of old){
          const mill=!!actor.chime,pos=actor.tool.position;
          const worker={...actor,task:'work',work:1,time:0,serving:false,visiting:false,
            tool:{visible:true,position:pos,rotation:{y:0}},
            chime:mill?{visible:false,position:actor.chime.position,rotation:{z:0}}:null};
          wv.world.people=[worker];
          const ear={...p,x:pos.x,y:pos.y,z:pos.z+5};
          async function step(n){
            worker.time=n*.45;worker.tool.rotation.y=n*2*Math.PI;
            await new Promise(r=>setTimeout(r,110));
            events.length=0;a.listen(ear,cam);heard.push(events.slice())
          }
          await step(0);await step(1);await step(1);
          worker.task='greet';await step(2);
          worker.task='work';ear.z+=30;await step(3);
          ear.z-=30;await step(4);
          if(mill){
            worker.task='greet';
            for(let i=0;i<13;i++)await step(4);
            worker.chime.rotation.z=.5;await step(4);
            worker.chime.visible=true;worker.chime.rotation.z=0;await step(4);
            worker.chime.rotation.z=.5;await step(4);
            worker.chime.rotation.z=0;await step(4);
            worker.chime.rotation.z=.5;await step(4);
          }
        }
      }finally{wv.world.people=old;proto.exponentialRampToValueAtTime=orig}
      return heard
    }""")
    assert beats==[[],[580],[],[],[],[]]+[[]]*15+[['bell'],[],[]]+[[],[130],[],[],[],[]],beats
    def listen(key,cmd,ms=1300):
        values=js("""async ([code,ms])=>{
          eval(code);
          levels.length=0;
          const timer=setInterval(()=>a.listen(p,cam),75);
          await new Promise(r=>setTimeout(r,ms));clearInterval(timer);
          const end=levels.slice(-10);
          return [...[0,1].map(i=>end.reduce((n,q)=>n+q[i],0)/end.length),Math.max(...levels.map(q=>q[2]))]
        }""",[cmd,ms])
        print(gl,key,values,errors,flush=True)
        assert 0<values[2]<.99 or key=='silent'
        assert values[2]<.99 and not errors,errors
        return values
    def place(key,x,z,yaw):
        js("([x,z,t])=>{wv.place({x,z:z-3.6});wv.orbit(t,.21);wv.frame(.05)}",[x,z,yaw])
        if not gl and key in q['release']['economy']:
            url=js("wv.renderer.domElement.toDataURL()")
            im=Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGB')
            assert min(ImageStat.Stat(im).stddev)>6
            im.save(root/'views'/f'guild-{key}-{q["version"].replace(".","")}.webp',quality=94)
    place('stream',-15.5,-69,1.57)
    span=1550
    l,r,_=listen('right','wv.orbit(0,.21);wv.frame(.04)',span)
    assert r>l*1.25 and js("a.recording?.duration>18")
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
    js("a.song.currentTime=159.46")
    d.wait_for_function('a.song.currentTime<2&&!a.song.paused',timeout=9000)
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
    js("button('effects')")
    d.reload()
    d.wait_for_function('window.wv',timeout=90000)
    d.keyboard.press('w')
    assert js('!wv.sound.enabled.effects&&!wv.sound.enabled.music') and not errors,errors
    d.close()
with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:test(gl)
    browser.close()
