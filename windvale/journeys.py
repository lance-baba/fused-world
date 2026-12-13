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
cases[36]="""
open(9);press('升级气囊 · 1');ok(p.coins===1&&p.tank===1&&!p.pearl,'tank');
press('潜入');act();ok(!trip().stage,'remote');wv.jump();tick(4);ok(!p.disc&&!trip(),'abort');
press('潜入');tick(91);ok(!trip()&&!s.depth&&!p.disc,'rescue');
press('潜入');
for(let i=0;i<3;i++){
  go(trip().seals[i],1.3);
  if(i===1){frame(.04);shot()}
  act();ok(trip().stage===i+1,'seal '+i);
}
ok(!p.disc,'unbanked');act();tick(5);ok(p.relics===1&&p.disc===1&&!trip(),'surface');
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
   if($('folio'))$('folio').children[1].click();
   else if(!$('entries').querySelector('.tile'))press('全部玩法');
   $('entries').querySelectorAll('.tile')[i].click();
 };
 const act=()=>wv.action(),leave=()=>$('close').click();
 const walk=(code,t)=>{key(code,true);tick(t);key(code,false)};
 const go=(a,range=1)=>{for(let i=0;i<200;i++){const x=a.x-s.x,z=s.z-a.z;if(Math.hypot(x,z)<range)return;wv.orbit(Math.atan2(x,z),.18);walk("KeyW",.08)}ok(false,"blocked "+JSON.stringify(a))};
 let image;
 const shot=()=>{
   image=wv.renderer.domElement.toDataURL();ok(image.length>10000,'canvas')};
 eval(code);
 return [p.coins,image];
}"""
# Real free travel from the default spawn, before any chapter shortcuts.
# The coast and the high stream are separately placed fixtures; no fishing
# calls, inventory changes or reward writes are injected into the game.
walkabout="""
const main=()=>!$('action').hidden?$('action').textContent:'';
const interact=t=>{
 const btn=['action','extra'].map($).find(b=>!b.hidden&&b.textContent.includes(t));
 ok(btn,'local '+t+' / '+main()+' / '+$('extra').textContent);btn.click();
};
const at=(x,z)=>{wv.place({x,z:z-3.6});tick(.05)};
ok(!trip()&&$('panel').hidden,'world');
walk('KeyW',.95);interact('红果');
ok(!trip()&&p.berry===2&&!main().includes('红果'),'wild berry');
walk('KeyW',.55);interact('晶砂');interact('香杉木');
ok(p.wood===2&&p.sand===2&&!trip(),'along road');
go({x:-10,z:9},1.15);tick(.1);
const catchFish=(name,k)=>{
 const x=s.x,z=s.z,spot=wv.shoreCast();
 interact(name);
 ok(trip()?.id===2&&s.x===x&&s.z===z,'no warp');
 act();tick(.19);act();
 for(let j=0;j<50&&trip().phase===2;j++)tick(.1);
 ok(trip().phase===3,'hook');act();
 for(let j=0;j<220&&trip().phase===4;j++){if(trip().tension<.5)act();tick(.1)}
 ok(trip().phase===5&&p[k]===1&&p['max'+k],'fish '+k);
 wv.jump();ok(!trip()&&!s.fishing,'stow');
 return spot;
};
catchFish('湖钓','dace');
ok($('panel').hidden,'no menu');
at(-15.5,-69);const pool=catchFish('溪钓','loach');ok(pool.y>10&&pool.kind===2,'stream level');
at(0,125);const sea=catchFish('海钓','mullet');
ok(Math.cos(sea.a)<0&&sea.kind===1,'facing sea');
interact('海钓');walk('KeyW',.12);ok(!trip()&&!s.fishing,'walk away');
at(1.24,49.6);ok(!main().includes('红果'),'cooldown');
tick(80);interact('红果');ok(p.berry===4,'regrow');
$('bag').click();ok($('entries').querySelectorAll('.slot').length>=6,'slots');
press('红果');press('做果酱');press('银线鲦');press('炖鱼汤');
ok(p.jam&&p.soup&&!p.dace&&p.berry===2,'craft');
leave();
at(-13,22);interact('地基');press('搭建');leave();
ok(p.cabin&&!p.wood,'cabin');
$('bag').click();press('果酱');press('存一件');press('打开仓箱');
ok(!p.jam&&p.box_jam,'store');press('取回一件');ok(p.jam&&!p.box_jam,'take');
press('查看背包');leave();
at(-16.6,22.2);interact('开摊');press('上桌');ok(!p.suppers&&p.soup,'no partial');leave();
at(-13,22);interact('打理');press('买麦种');leave();
at(-9.3,20);interact('播种');ok(p.crop===1,'field sow');
interact('施肥');tick(41);interact('收割');ok(p.wheat===3&&!p.crop,'field harvest');
$('bag').click();press('金麦');press('做麦香面包');leave();
at(-16.6,22.2);interact('开摊');press('上桌');ok(p.suppers===1&&!p.soup&&!p.loaf&&p.coins===46,'sell meal');leave();
at(-8,8.3);interact('架梁');ok(!p.spire,'no wood');
at(0,52);wv.jump();wv.jump();walk('KeyW',.1);
ok(s.glide,'take off');wv.jump();tick(1);
at(0,52);wv.jump();wv.jump();s.y+=30;
key('ShiftLeft',true);tick(1.23);key('ShiftLeft',false);
ok(s.airspeed>16&&s.vy< -5,'dive');tick(.43);
ok(s.vy>0,'flare '+s.vy);
const start=s.course;wv.steer(.9);tick(.8);wv.steer(0,-1);tick(.85);wv.steer(0);
ok(s.course-start>.8&&s.airspeed<8,'steer and brake');
at(4.4,48.2);interact('试飞');ok(s.glide&&trip().id===0,'launch');tick(8.9);
ok(p.best0>0,'local race '+trip()?.result);
at(-4.6,45.5);interact('读残卷');ok(trip().id===3&&s.x===-4.6,'chart');
at(-13.6,7.9);interact('出航');ok(trip().id===8,'ferry');
wv.lakeTrip(true);tick(.03);interact('潜探');ok(trip()?.id===9,'seal start');
"""

def free_views(d,record):
    tag=release.replace('.','')
    d.set_viewport_size({'width':393,'height':852})
    d.wait_for_function('Math.abs(wv.camera.aspect-393/852)<.001')
    def picture(name):
        if not record:return
        assert d.evaluate('Math.abs(wv.camera.aspect-393/852)<.001&&wv.camera.fov===61')
        dest=root/'views'/f'field-{name}-{tag}.webp'
        subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','95',str(dest)],input=d.screenshot(),check=True)
    def step(t):
        d.keyboard.down('w')
        d.evaluate('n=>{wv.advance(n);wv.frame(.025)}',t)
        d.keyboard.up('w')
    step(.78)
    assert '红果' in d.locator('#action').inner_text()
    picture('path')
    d.locator('#action').tap()
    step(.69)
    d.locator('#action').tap()
    d.locator('#action').tap()
    assert d.evaluate('wv.purse.berry===2&&wv.purse.sand===2&&wv.purse.wood===2')
    d.evaluate(run,"go({x:-10,z:9},1.15);tick(.1);frame(.04)")
    button=d.locator('main button:visible',has_text='湖钓')
    button.tap()
    d.locator('#action').tap()
    d.evaluate('wv.advance(.62)')
    d.locator('#action').tap()
    d.evaluate("wv.advance(.74);wv.traveller.pose(wv.s,1);wv.frame(.04)")
    assert d.evaluate('wv.trip.phase===2')
    picture('lake')
    d.evaluate(run,"""for(let i=0;i<60&&trip().phase===2;i++)tick(.08);
      act();for(let j=0;j<230&&trip().phase===4;j++){if(trip().tension<.5)act();tick(.1)}
      ok(trip().phase===5&&p.trout,'trout');wv.jump();frame(.04)""")
    d.locator('#bag').tap()
    d.locator('.slot',has_text='霞鳍鳟').tap()
    assert d.locator('.detail').is_visible()
    picture('bag')
    d.locator('#close').tap()

def verify(d,base,n,gl,record):
    errors=[]
    d.on('pageerror',lambda e:errors.append(str(e)))
    d.on('console',lambda m:errors.append(m.text[:350]) if m.type=='error' else None)
    if record or '--touch' in sys.argv or '--field' in sys.argv:
        target=d.viewport_size
        d.set_viewport_size({'width':393,'height':852})
        d.goto(base+'?inspect'+('&backend=webgl2' if gl else ''))
        d.wait_for_function('window.wv',timeout=160000)
        assert d.evaluate('!wv.save.mask&&!!wv.renderer.isWebGPU')==(not gl)
        assert d.evaluate('!wv.save.mask')
        free_views(d,record or '--field' in sys.argv)
        assert not errors,errors
        print('PASS fresh touch route',flush=True)
        if '--field' in sys.argv:return
        d.evaluate("localStorage.removeItem('windvale-voyage')")
        d.set_viewport_size(target)
    d.add_init_script("if(!localStorage.getItem('windvale-0.1-bells'))localStorage.setItem('windvale-0.1-bells',JSON.stringify({mask:3}))")
    d.goto(base+'?inspect'+('&backend=webgl2' if gl else ''))
    def ready():
        d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=160000)
        assert not d.locator('#problem').text_content(),(errors,d.locator('#problem').text_content()[:350])
        assert d.evaluate('wv.save.mask===3&&!!wv.renderer.isWebGPU')== (not gl)
        assert d.evaluate('wv.save.mask===3')
        assert '0.1.'+str(n) in d.title()
    ready()
    if n>=37:
        d.evaluate(run,walkabout)
        print('PASS free roam, catch, satchel, cabin and wing',flush=True)
        d.evaluate("localStorage.removeItem('windvale-voyage')")
        d.reload();ready()
    for i,case in cases.items():
        if i>n:break
        if record:
            # Allow the traveller to settle after warping between routes.
            case=case.replace("shot();","wv.traveller.pose(s,1);frame(.01);shot();")
        coins,image=d.evaluate(run,case)
        assert not errors,errors
        assert image
        if record:
            dest=root/'views'/f'play-{i}-{release.replace(".","")}.webp'
            subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','92',str(dest)],check=True,
                           input=base64.b64decode(image.split(',')[1]))
        print('GL' if gl else 'GPU',n,'chapter',i,'OK',coins,flush=True)
    d.reload();ready()
    assert d.evaluate('wv.purse.coins')==coins
    assert d.evaluate('wv.purse.best0>0&&wv.purse.best1>0')
    if n==latest:
        assert d.evaluate('wv.purse.relics===1&&wv.purse.spire===2&&wv.purse.seat===2&&wv.purse.bond===3&&wv.purse.tank===1')
        for width,height in ((393,852),(852,393)):
            d.set_viewport_size({'width':width,'height':height})
            d.locator('#bag').tap()
            assert d.locator('#entries .slot').count()>0
            assert d.evaluate("document.querySelector('#panel article').scrollWidth<=document.querySelector('#panel article').clientWidth")
            d.locator('#folio button').nth(1).tap()
            assert d.locator('#entries .tile').count()==10
            assert d.evaluate("document.querySelector('#panel article').scrollWidth<=document.querySelector('#panel article').clientWidth")
            d.locator('#entries .tile').last.tap()
            assert d.locator('#bookTitle').text_content()=='沉没的文明'
            d.locator('#close').tap()
        d.keyboard.press('b')
        d.locator('#folio button').nth(1).tap()
        d.locator('#entries .tile').first.tap()
        d.locator('#entries .on').first.tap()
        assert d.evaluate('wv.s.glide&&wv.trip.id===0')
        d.locator('#bag').tap()
        d.locator('#folio button').nth(2).tap()
        d.get_by_text('结束本次活动',exact=True).tap()
        assert d.evaluate('!wv.trip')
    d.evaluate("document.querySelector('#settings').click();document.querySelector('#reset').click();document.querySelector('#reset').click()")
    assert d.evaluate('!wv.save.mask&&wv.purse.coins===12&&!wv.purse.best0')
    if n==latest:
        d.evaluate("""localStorage.setItem('windvale-0.1-bells',JSON.stringify({mask:3}));
          localStorage.setItem('windvale-voyage',JSON.stringify({schema:1,coins:-1,best0:1e6,along:1,trail0:[[0,2,'bad']],wood:999,pack:0}))""")
        d.reload();ready()
        assert d.evaluate('wv.purse.coins===12&&!wv.purse.along&&!wv.purse.trail0.length&&!wv.purse.wood')
        d.evaluate("localStorage.setItem('windvale-voyage',JSON.stringify({schema:42,coins:777}))")
        d.reload();ready()
        d.evaluate("document.querySelector('#settings').click();document.querySelector('#reset').click();document.querySelector('#reset').click()")
        assert d.evaluate("JSON.parse(localStorage.getItem('windvale-voyage')).coins===777")
    assert not errors,errors
    print('PASS',n,'WebGL2' if gl else 'WebGPU',flush=True)

with tempfile.TemporaryDirectory() as tmp, ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=tmp)) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    history='--archive' in sys.argv
    for n in (range(27,latest) if history else [latest]):
        name='windvale-0.1.'+str(n)
        with zipfile.ZipFile(root/(name+'.zip')) as z:
            assert z.testzip() is None
            game=z.read(name+'.html')
            if n==latest:assert game==(root/'index.html').read_bytes()
            Path(tmp,name+'.html').write_bytes(game)
        for gl in ([True] if history or '--gl' in sys.argv else [False] if '--native' in sys.argv else [False,True]):
            record='--gallery' in sys.argv and not gl
            w,h=(960,660) if record else (320,470)
            d=b.new_page(viewport={'width':w,'height':h},has_touch=True)
            d.set_default_timeout(180000)
            try:verify(d,f'http://127.0.0.1:{server.server_port}/{name}.html',n,gl,record)
            finally:d.close()
    b.close();server.shutdown()
