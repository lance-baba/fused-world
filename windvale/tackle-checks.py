"""Tackle tension, gathering, delivery and treasure gestures."""
from reference import *
def test(gl):
    d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    errors=[]
    d.on('pageerror',lambda e:errors.append(str(e)))
    d.set_default_timeout(9000)
    js=d.evaluate
    d.add_init_script("localStorage.setItem('windvale-voyage',JSON.stringify({schema:1,coins:12,wheat:2,sand:1}))")
    d.goto(f'http://127.0.0.1:{server.server_port}/?inspect'+('&backend=webgl2' if gl else ''))
    d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
    assert not errors and js('!!wv.renderer.isWebGPU')!=gl,(errors,d.locator('#problem').text_content()[:180])
    def tap(sel):d.locator(sel).first.tap()
    def shot(k,a,p,dt):
        uri,stats=js("""([a,p,t])=>{

          wv.frame(t);
          const r=wv.renderer.info.render,s=wv.s,c=wv.camera,d=s.face+a;
          const x=s.x+p*Math.sin(s.face),z=s.z-p*Math.cos(s.face),h=s.fishing?2.04:1.06,L=s.fishing?5.8:2.84;
          c.position.set(x+L*Math.sin(d),s.y+h+.87,z-L*Math.cos(d));
          c.lookAt(x,s.y+h,z);c.updateMatrixWorld();wv.draw();
          return [wv.renderer.domElement.toDataURL(),[s.strain,r.calls,r.triangles]]
        }""",[a,p,dt])
        im=Image.open(io.BytesIO(base64.b64decode(uri.split(',')[1]))).convert('RGB')
        print('GL',gl,k,stats,errors,flush=True)
        assert not errors and min(ImageStat.Stat(im).stddev)>7
        if not gl:im.save(root/'views'/('guild-'+k+'-'+q['version'].replace('.','')+'.webp'),quality=94)
    js('wv.steer(0);wv.place({x:0,z:50.4});wv.frame(.04);wv.steer(0,1);wv.advance(.95);wv.steer(0);wv.frame(.04)')
    tap('#action:visible:has-text("红果"),#extra:visible:has-text("红果")')
    js('wv.advance(.23)')
    shot('pick',-1.25,.37,.09)
    assert js('wv.purse.berry===2&&wv.s.pickUntil>wv.s.time')
    js(run,"open(2);press('南岸芦湾')")
    js('wv.frame(.06);wv.action();wv.advance(.64)')
    shot('cast',-.9,.36,.16)
    assert js('wv.s.rodLift>.7&&!wv.s.strain')
    js('wv.action();wv.frame(.18)')
    assert js('wv.s.rodLift<.1&&wv.trip.phase===2')
    js('for(let i=0;i<110&&wv.trip.phase===2;i++)wv.advance(.05);wv.action()')
    shot('hook',-1,.36,.09)
    assert js('wv.trip.phase===4&&wv.s.rodLift>.65&&wv.s.strain>.32')
    js('wv.advance(.26);wv.action()')
    shot('reel',-.74,1.38,.11)
    assert js('''()=>{
      const rod=wv.scene.children.find(m=>m.blank),a=rod.geometry.attributes.position;
      const y=i=>(a.getY(i)+a.getY(i+6))*.5;
      return y(109)<2.02&&y(49)>(y(109)+y(0))/2+.04
    }''')
    assert js('wv.jump();!wv.s.fishing&&!wv.s.strain')
    def play(code):js(run,code)
    play("open(6);press('做麦香面包');ok(p.loaf===1,'cook');const t=s.time;frame(.3);ok(t===s.time,'paused');leave()")
    js("wv.advance(1.8);wv.frame(.04)")
    play("open(6);press('做麦香面包');ok(!s.gesture&&p.loaf===1,'missing');press('接单');act();ok(!p.orders&&!s.gesture,'reach');walk('KeyW',.64);frame(.04);act();act();ok(p.orders===1&&!p.loaf,'once');leave()")
    shot('give',-.66,.35,.59)
    assert js('wv.s.gesture.hits===1&&wv.world.people[0].carry>.95')
    js('wv.advance(1.8);wv.frame(.04)')
    play("open(3);press('前往石阵');const {points,order}=trip();for(const k of order){go(points[k]);act()}go(points[3],1.22);for(let j=0;j<24;j++){tick(.05);for(const a of wv.world.deer)a.update(s,.05,wv.world.deer)}act();act();ok(p.maps===1&&!trip(),'reward');leave()")
    shot('gem',-.81,.35,.71)
    assert js('wv.s.gesture.box.children[0].rotation.x < -1.7')
    assert js('wv.advance(1);wv.frame(.04);!wv.s.gesture&&wv.purse.maps===1')
    assert not errors,errors
    d.close()
run="""async (code)=>{
 const {s,purse:p,frame,advance:tick}=wv,trip=()=>wv.trip,$=id=>document.getElementById(id);
 const ok=(v,t)=>{if(!v)throw Error(t)};
 const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}));
 const press=t=>{
   const b=[...$('entries').querySelectorAll('button')].find(b=>b.textContent.includes(t));
   ok(b&&!b.disabled,'missing '+t);b.click();
 };
 const open=i=>{
   if(!$('panel').hidden)$('close').click();
   $('bag').click();
   $('folio').children[1].click();
   $('entries').querySelectorAll('.tile')[i].click();
 };
 const act=()=>wv.action(),leave=()=>$('close').click();
 const walk=(code,t)=>{key(code,true);tick(t);key(code,false)};
 const go=(a,range=1)=>{for(let i=0;i<200;i++){const x=a.x-s.x,z=s.z-a.z;if(Math.hypot(x,z)<range)return;wv.orbit(Math.atan2(x,z),.18);walk("KeyW",.08)}ok(false,"blocked "+JSON.stringify(a))};
 eval(code);
}"""


with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:test(gl)
    browser.close()
