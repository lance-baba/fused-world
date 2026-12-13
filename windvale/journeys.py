"""Cumulative chapter checks against the actual single-file build."""
import base64,json,os,sys,subprocess,tempfile,zipfile
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

here=Path(__file__).resolve().parent
root=here.parent/'docs/windvale'
release=json.loads((here/'quality.json').read_text())['version']
latest=int(release.split('.')[-1])
flags=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
       '--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-gpu-watchdog']
cases={}
cases[27]="""
open(0);press('晴岬顺风');frame(.03);shot();
key('KeyA',true);tick(2);key('KeyA',false);
ok(trip().result.includes('错过')&&p.coins===12,'miss');
wv.jump();tick(8);ok(p.best0>0&&p.coins===27,'record');
wv.action();tick(8);ok(p.coins===27&&p.trail0.length>50,'ghost');
open(0);press('青岚折线');
const inputs=[-.24,-.41,-.18,.49,.63,.38,-.36,-.58];
for(let j=0;j<inputs.length;j++){
  wv.steer(inputs[j]);
  for(let k=0;k<115&&!trip().result&&s.z>trip().gates[j].z;k++)tick(1/90);
}
wv.steer(0);
ok(p.best1&&p.coins===42,'slalom '+JSON.stringify([s.x,s.y,s.z,trip().result]));
"""
cases[28]="""
open(1);press('去林间');frame(.03);shot();act();act();
ok(p.wood===2&&!p.berry,'distance');
walk('KeyW',1.12);act();walk('KeyW',.9);act();
ok(p.sand===2&&p.berry===2&&!trip(),'trail');
press('卖出 香杉木');press('买入 红果');ok(p.wood===1&&p.berry===3&&p.coins===41,'trade');
for(let i=0;i<7;i++)press('买入 红果');
ok(p.coins===17&&p.berry===9,'capacity');
press('增加 8');ok(!p.pack&&p.coins===17,'funds');
for(let i=0;i<9;i++)press('卖出 红果');
press('增加 8');ok(p.pack===1&&p.coins===5,'upgrade');
"""
cases[29]="""
open(2);press('南岸芦湾');act();tick(.6);act();frame(.04);shot();act();
ok(trip().phase===5&&!p.trout,'early');
function hook(){
  act();tick(.67);act();
  for(let i=0;i<44&&trip().phase===2;i++)tick(.1);
  ok(trip().phase===3,'bite');
}
hook();tick(1.5);ok(trip().phase===5,'escape');
hook();act();for(let i=0;i<5&&trip().phase===4;i++){act();tick(.16)}
ok(trip().phase===5&&!p.trout,'snap');
hook();act();for(let i=0;i<150&&trip().phase===4;i++){
  if(trip().tension<.48)act();tick(.1);
}
ok(p.trout===1&&p.maxtrout>=460&&p.casts===4,'catch');
open(1);press('卖出 霞鳍鳟');ok(p.coins===13&&!p.trout&&p.maxtrout,'sell');
"""
cases[30]="""
open(3);press('前往石阵');frame(.04);shot();
const {points,order}=trip();
go(points[order[1]]);act();ok(!trip().count,'wrong');
for(const k of order){go(points[k]);act()}
ok(trip().count===3,'melody');go(points[3]);act();act();
ok(p.coins===31&&p.pattern&&p.maps===1&&!trip(),'reward');
press('前往石阵');ok(trip().points[0].x!==points[0].x,'next');
"""
cases[31]="""
open(4);press('回到');act();press('搭建');ok(!p.cabin,'no wood');
open(1);press('买入 香杉木');press('买入 香杉木');
open(4);press('搭建');press('制作长椅');press('挪动');
press('买麦种');press('播种');leave();frame(.08);shot();
ok(p.cabin&&p.seat===2&&p.crop===1,'build');
walk('KeyW',1.6);ok(s.z>21.3,'wall');tick(61);
open(4);press('收割');ok(p.wheat===3&&p.harvests===1&&!p.crop,'harvest');
"""
cases[32]="""
open(1);press('买入 红果');press('买入 红果');
open(5);press('去草坡');key('ShiftLeft',true);key('KeyW',true);frame(.14);
key('KeyW',false);key('ShiftLeft',false);
ok($('dest').textContent==='受惊了','fright');
open(5);press('去草坡');walk('KeyW',.56);frame(.08);shot();
act();act();act();ok(p.along&&p.bond===3&&!trip(),'friend');
walk('KeyS',.42);ok(p.sniff>=1,'track');
open(5);press('回小院');ok(!p.along,'stay');
"""
cases[33]="""
open(6);press('做麦香面包');press('做麦香面包');
ok(p.wheat===1&&p.loaf===1,'recipe');
press('接单');act();ok(!p.orders,'reach');
walk('KeyW',.39);frame(.04);shot();act();act();
ok(p.farmer===1&&p.orders===1&&!p.loaf&&wv.save.letter===0,'order');
open(1);press('买入 红果');press('买入 红果');open(6);press('做果酱');
press('吃掉果酱');ok(!p.jam&&s.energy===1,'meal');
"""
cases[34]="""
open(7);press('前往工地');walk('KeyW',.67);act();ok(!p.spire,'missing');
open(1);press('买入 香杉木');press('买入 香杉木');leave();
act();ok(p.spire===1&&!p.wood,'beams');
act();ok(p.spire===2&&p.coins===1,'gate');frame(.04);shot();
act();tick(1.2);ok(!trip()&&s.air&&s.glide&&s.y>17,'launch');
"""
cases[35]="""
open(8);press('浓雾 22');const oldX=trip().cargo[0].x;
go(trip().cargo[0]);act();ok(trip().goods.length===1&&!p.pearl,'temp');
tick(18);ok(!trip()&&!p.pearl&&!p.landings,'timeout');
press('轻雾 46');ok(trip().cargo[0].x!==oldX,'reseed');
frame(.12);shot();
go(trip().cargo[0]);act();act();ok(trip().goods.length===1,'once');
go({x:144,z:-62});act();act();
ok(p.landings===1&&p.haul===14&&p.pearl===1&&p.coins===6,'settle');
"""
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
   if(!$('entries').querySelector('.tile'))press('全部玩法');
   $('entries').querySelectorAll('.tile')[i].click();
 };
 const act=()=>wv.action(),leave=()=>$('close').click();
 const walk=(code,t)=>{key(code,true);tick(t);key(code,false)};
 const go=(a,range=1)=>{for(let i=0;i<200;i++){const x=a.x-s.x,z=s.z-a.z;if(Math.hypot(x,z)<range)return;wv.orbit(Math.atan2(x,z),.18);walk("KeyW",.08)}ok(false,"blocked "+JSON.stringify(a))};
 let image;
 const shot=()=>{image=wv.renderer.domElement.toDataURL();ok(image.length>10000,'canvas')};
 eval(code);
 return [p.coins,image];
}"""
with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in ([False] if '--native' in sys.argv else [True] if '--one' in sys.argv else [False,True]):
        d=b.new_page(viewport={'width':320,'height':470},has_touch=True)
        errors=[]
        d.on('pageerror',lambda e:errors.append(str(e)))
        d.on('console',lambda m:errors.append(m.text[:350]) if m.type=='error' else None)
        d.add_init_script("if(!localStorage.getItem('windvale-0.1-bells'))localStorage.setItem('windvale-0.1-bells',JSON.stringify({mask:3}))")
        d.goto(f'http://127.0.0.1:{server.server_port}/?inspect'+('&backend=webgl2' if gl else ''))
        def ready():
            d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=120000)
            assert not d.locator('#problem').text_content(),(errors,d.locator('#problem').text_content()[:350])
            assert d.evaluate('wv.save.mask===3')
        ready()
        if '--survey' in sys.argv:
            print(d.evaluate('''()=>{let a=[];for(let z=-50;z<=65;z+=5)a.push([z,...Array.from({length:20},(_,j)=>Math.round(wv.bed(j*5-55,z)))]);return a.map(l=>l.join(' ')).join("\\n")}'''))
        for n,case in cases.items():
            if "--one" in sys.argv and n<latest:case=case.replace("frame(.03);shot();","tick(.03);").replace("frame(.04);shot();","tick(.04);")
            coins,image=d.evaluate(run,case)
            assert not errors,errors
            if image:
                Path(f'/tmp/chapter{n}{"gl" if gl else "gpu"}.png').write_bytes(base64.b64decode(image.split(',')[1]))
            print('GL' if gl else 'GPU',n,'OK',coins,flush=True)
        d.reload();ready()
        assert d.evaluate('wv.purse.coins')==coins
        assert d.evaluate('wv.purse.best0>0&&wv.purse.best1>0')
        d.evaluate("document.querySelector('#settings').click();document.querySelector('#reset').click();document.querySelector('#reset').click()")
        assert d.evaluate('!wv.save.mask&&wv.purse.coins===12&&!wv.purse.best0')
        assert not errors,errors
        d.close()
    b.close();server.shutdown()
