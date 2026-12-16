"""Interaction contacts, interruptions, transactions and draw budgets."""
from reference import *
def tap_ui(page,name):
    control=page.locator('#'+name)
    if name=='chart' and page.locator('#panel').is_hidden():
        control=page.locator('#quest')
    if name=='settings' and page.locator('#panel').is_hidden():
        page.locator('#bag').tap()
    if not control.is_visible():
        group=control.evaluate("el=>el.closest('#atlas>div[id],#config>div[id]')?.id")
        if group:page.locator(f'[data-show={group}]').tap()
    control.tap()

def test(gl):
    d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    errors=[]
    d.on('pageerror',lambda e:errors.append(str(e)))
    d.set_default_timeout(9000)
    js=d.evaluate
    d.add_init_script("""localStorage.setItem('windvale-voyage',JSON.stringify({schema:1,coins:12,wheat:2,sand:1}))""")
    d.goto(f'http://127.0.0.1:{server.server_port}/?inspect'+('&backend=webgl2' if gl else ''))
    d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
    assert not errors and js('!!wv.renderer.isWebGPU')!=gl,(errors,d.locator('#problem').text_content()[:180])
    d.on('console',lambda m:errors.append(m.text[:240]) if m.type=='error' else None)
    assert js('wv.renderer.info.render.calls')<=q['budget']['calls']
    assert js('wv.renderer.info.render.triangles')+(0 if gl else 5*js('wv.renderer.grassCount()'))<=q['budget']['triangles']
    def play(code):
        return js(run,code)
    def shot(name,kind,seconds,angle=1.98,r=2.5,h=1.47):
        print(name,gl,flush=True)
        data,stats=js("""([kind,seconds,angle,r,h])=>{
          const {s,traveller:v,camera:c}=wv;
          if(s.gesture?.kind!==kind)throw Error(kind+' missing '+s.gesture?.kind);
          for(let i=0;i<12;i++){
            wv.advance((Math.round((i+1)*seconds*7.5)-Math.round(i*seconds*7.5))/90);
            v.pose(s,seconds/12);wv.journeyDraw(seconds/12)
          }
          wv.frame(.01);
          const a=s.face+angle;
          const x=s.x+.35*Math.sin(s.face),z=s.z-.35*Math.cos(s.face);
          c.position.set(x+r*Math.sin(a),s.y+h,z-r*Math.cos(a));
          c.lookAt(x,s.y+1.04,z);c.updateMatrixWorld();
          wv.draw();
          const g=s.gesture;
          const hand=v.limbs.find(l=>l.side===1).elbow;
          const p=hand.position.clone().set(0,-.282,0).applyMatrix4(hand.matrixWorld);
          return [wv.renderer.domElement.toDataURL(),[g.hits,g.box?.children[0].rotation.x,g.tool?.visible,g.tool?p.distanceTo(g.tool.position):0,p.toArray()]]
        }""",[kind,seconds,angle,r,h])
        print(stats,errors,flush=True)
        im=Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB')
        assert not errors and min(ImageStat.Stat(im).stddev)>6,errors
        if not gl:im.save(root/'views'/('guild-'+name+'-'+q['version'].replace('.','')+'.webp'),quality=94)
        if name in ('pan','beam'):assert stats[3]<.02,stats
        if name in ('give','gem'):assert abs(stats[3]-.184)<.01,stats
        return stats
    def finish():
        assert js("""()=>{
          const {s,traveller:v}=wv,g=s.gesture,save=localStorage.getItem('windvale-voyage');
          wv.advance(1.8);v.pose(s,.04);
          return !s.gesture&&!g.trestle?.visible&&!g.motes.visible&&!g.tool?.visible&&!g.box?.visible&&save===localStorage.getItem('windvale-voyage')
        }""")
    d.locator('#bag').tap()
    d.locator('#close').tap()
    js("""()=>{
      const start=OscillatorNode.prototype.start;
      window.tones=[];
      OscillatorNode.prototype.start=function(...args){tones.push(this.frequency.value);return start.apply(this,args)};
      document.getElementById('effects').click()
    }""")
    assert js("document.getElementById('effects').getAttribute('aria-pressed')==='true'")
    play("open(6);press('做麦香面包');ok(p.loaf===1,'cook');const t=s.time;frame(.3);ok(t===s.time,'paused');leave()")
    shot('pan','pan',.53,1.12,2.96,1.87)
    finish()
    play("open(6);press('做麦香面包');ok(!s.gesture&&p.loaf===1,'missing');press('接单');act();ok(!p.orders&&!s.gesture,'reach');walk('KeyW',.64);frame(.04);act();act();ok(p.orders===1&&!p.loaf,'once');leave()")
    shot('give','give',.59,-.66,2.84,1.91)
    assert js('wv.world.people[0].carry>.95')
    finish()
    play("open(7);press('前往工地');walk('KeyW',.67);act();ok(!p.spire&&!s.gesture,'missing wood');open(1);press('买入 香杉木');press('买入 香杉木');leave();act();ok(p.spire===1&&!p.wood,'beams')")
    assert shot('beam','build',.44,2.03,3.27,2.13)[0]==1
    play("tick(.46);wv.traveller.pose(s,.04);ok(s.gesture.hits===2,'second knock')")
    assert js("[1280,2190,202,468,239,518].every(h=>tones.includes(h))"),js('tones')
    js("document.getElementById('effects').click();tones.length=0")
    finish()
    play("open(3);press('前往石阵');const {points,order}=trip();for(const k of order){go(points[k]);act()}go(points[3],1.22);for(let j=0;j<24;j++){tick(.05);for(const a of wv.world.deer)a.update(s,.05,wv.world.deer)}act();act();ok(p.maps===1&&!trip(),'reward');leave()")
    assert shot('lid','gem',.39,-1.2,3.46,2.45)[1]<-1
    shot('gem','gem',.35,-.81,2.74,1.94)
    finish()
    play("open(5);press('去草坡');walk('KeyW',.79);frame(.04);act();ok(p.bond===1,'pet')")
    shot('pet','pet',.91,1.72,3.05,1.25)
    play("wv.jump();frame(.04);ok(!s.gesture&&s.air,'cancel');tick(2);open(1);press('买入 红果');press('买入 红果');open(5);press('去草坡');walk('KeyW',.79);frame(.04);act();act();ok(p.bond===3&&p.along,'fed');frame(.04);open(5);press('轻抚小杏');ok(s.gesture.kind==='pet'&&p.bond===3,'free');wv.place({x:0,z:51});ok(!s.gesture,'teleport')")
    play("""
      open(1);press('买入 红果');press('买入 红果');leave();
      $('bag').click();press('红果');press('做果酱');
      ok(s.gesture.kind==='pan'&&p.jam===1,'bag');leave();
      wv.place({x:-16.6,z:19.9});open(6);press('连续营业');act();
      ok(s.gesture.kind==='pan'&&p.tables===1&&!p.jam,'service');
      open(1);press('买入 香杉木');press('买入 香杉木');open(4);press('回到');act();press('搭建');
      ok(p.cabin&&s.gesture.kind==='build','cabin');leave();
      walk('KeyW',.37);wv.traveller.pose(s,.04);ok(!s.gesture,'walk away')
    """)
    assert not errors,errors
    assert js("![1280,2190,202,468,239,518].some(h=>tones.includes(h))")
    d.close()

run="""async (code)=>{
 const {s,purse:p,frame,advance:tick}=wv,trip=()=>wv.trip,$=id=>document.getElementById(id);
 const ok=(v,t)=>{if(!v)throw Error(t+' '+JSON.stringify([s.x,s.y,s.z,$('goal').textContent,$('entries').textContent]))};
 const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}));
 const press=t=>{
   const b=[...$('entries').querySelectorAll('button')].find(b=>b.textContent.includes(t));
   ok(b&&!b.disabled,'missing '+t);b.click();
 };
 const open=i=>{
   if(!$('panel').hidden)$('close').click();
   $('bag').click();
   if($('folio'))$('folio').children[1].click();
   else if(!$('entries').querySelector('.tile'))press('全部玩法');
   $('entries').querySelectorAll('.tile')[i].click();
 };
 const act=()=>wv.action(),leave=()=>$('close').click();
 const loot=()=>{
   const count=trip().picked?.length;
   act();
   if(count<2){
     ok(!$('panel').hidden&&$('entries').textContent.includes('风印'),'choice');
     press('风　');ok(trip().picked.length===count+1,'imprint');
   }
 };
 const walk=(code,t)=>{key(code,true);tick(t);key(code,false)};
 const go=(a,range=1)=>{for(let i=0;i<200;i++){const x=a.x-s.x,z=s.z-a.z;if(Math.hypot(x,z)<range)return;wv.orbit(Math.atan2(x,z),.18);walk("KeyW",.08)}ok(false,"blocked "+JSON.stringify(a))};
 let image;
 const shot=()=>{
   image=wv.renderer.domElement.toDataURL();ok(image.length>10000,'canvas')};
 eval(code);
 return [p.coins,image];
}"""


with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:test(gl)
    browser.close()
