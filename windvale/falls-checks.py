"""Follow both walks from the jetty, with real movement, collision and camera."""
from studio import *

def check(gl):
    page=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    js=page.evaluate
    page.goto(f'http://127.0.0.1:{server.server_port}/?inspect&trail=1'+('&backend=webgl2' if gl else ''))
    page.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
    assert not errors and js('!!wv.renderer.isWebGPU')!=gl,errors
    js('window.s=wv.s;window.p=wv.purse')
    def walk(*points):
        page.keyboard.down('w')
        try:
            js("""path=>{
              for(const [x,z] of path){
                wv.orbit(Math.atan2(x-s.x,s.z-z),.1);
                wv.advance(Math.hypot(s.x-x,s.z-z)/4.55);
                if(Math.hypot(x-s.x,z-s.z)>.09||s.climb||s.swimming||s.air)
                  throw Error([s.x,s.y,s.z,x,z,s.climb,s.swimming,s.air]);
              }
            }""",points)
        finally:page.keyboard.up('w')
    def shot(name,yaw,pitch):
        snap,stats=js("""([a,b])=>{
          wv.orbit(a,b);wv.frame(.05);
          const {renderer:r,camera:c}=wv;
          return [r.domElement.toDataURL(),[s.x,s.y,s.z,r.info.render.calls,r.info.render.triangles,c.position.distanceTo(s)]]
        }""",[yaw,pitch])
        print(gl,name,stats,errors,flush=True)
        assert stats[3]<=q['budget']['calls'] and stats[4]<=q['budget']['triangles'],stats
        im=Image.open(io.BytesIO(base64.b64decode(snap.split(',')[1]))).convert('RGB')
        assert min(ImageStat.Stat(im).stddev)>6 and not errors,errors
        if not gl:im.save(root/'views'/f"guild-{name}-{q['version'].replace('.','')}.webp",quality=94)
    door=(-24,-60)
    A=(-17.15,-60)
    B=(-17.15,-62.7)
    C=(-8.5,-62.7)
    walk((-3.4,-53.97),(-24,-53.97),door)
    shot('door',1.57,.15)
    walk((-19.65,-60))
    shot('arch',1.57,-.05)
    walk(A,B,(-12,-62.7))
    shot('veil',2.6,.12)
    js('''()=>{
      const proto=AudioParam.prototype,ramp=proto.exponentialRampToValueAtTime;
      window.notes=[];
      proto.exponentialRampToValueAtTime=function(f,t){
        if([739,986,1173].includes(f))notes.push(f);
        return ramp.call(this,f,t)
      }
    }''')
    walk(C,(-8.5,-65.45))
    shot('crest',-2.86,.48)
    assert js('s.y>14.9')
    for _ in range(3):
        page.wait_for_timeout(120)
        js("wv.sound.listen(s,wv.camera)")
    assert js('notes.join()==="739,986,1173"'),js('notes')
    walk(C,B,A,door,(-24,-66.55),(-32,-66.85),(-36.9,-66.92),(-38,-68.8))
    assert js('Math.abs(s.y-3.37)<.05&&!wv.save.echo') and not errors,errors
    assert js('''()=>{
      for(let x=-11;x< -8.5;x+=.25){
        const z=-62.7,h=wv.bed(x,z);
        if(wv.surface(x,z,h)>h+.5||wv.surface(x,z,16)<h+2.5)return false
      }
      return true
    }''')
    page.close()

with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:check(gl)
    browser.close()
