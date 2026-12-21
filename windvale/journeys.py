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
latest=142 if release=='1.0.0' else int(release.split('.')[2])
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
go(trip().cargo[0]);loot();ok(trip().goods.length===1&&!p.pearl,'temp');
tick(18);ok(!trip()&&!p.pearl&&!p.landings,'timeout');
press('轻雾 46');ok(trip().cargo[0].x!==oldX,'reseed');
frame(.12);shot();
go(trip().cargo[0]);loot();act();ok(trip().goods.length===1,'once');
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
at(-13,22);interact('打理');if($('streetLine'))[...$('streetLine').querySelectorAll('button')].find(b=>b.textContent==='小院管理').click();press('买麦种');leave();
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

# One loaded, schema-1 midgame fixture. Supply materials and prior plot/gate/
# adoption only. Both routes take their rewards via player input, never direct calls.
advanced_setup=dict(schema=1,pack=4,coins=40,wood=9,berry=5,sand=6,seed=1,
                    jam=2,loaf=1,soup=1,pie=1,grill=1,bond=3,along=0,cabin=1,spire=2)
advanced_helpers=r"""
const at=(x,z)=>{if(!$('panel').hidden)leave();wv.place({x,z:z-3.6});tick(.05)};
const interact=t=>{
 const b=['action','extra'].map($).find(b=>!b.hidden&&b.textContent.includes(t));
 ok(b,'missing local '+t+' / '+['action','extra'].map(x=>$(x).textContent));b.click();
};
const alt=()=>{ok(!$('extra').hidden,'no alt');$('extra').click()};
const fly=i=>{
 open(0);press(i?'青岚折线':'晴岬顺风');
 for(const [j,a] of trip().risky.entries()){
  for(let n=0;n<160&&!trip().result&&s.z>a.z;n++){
   wv.steer(Math.max(-1,Math.min(1,(a.x-s.x)*1.5/Math.max(2.1,s.z-a.z))));
   tick(1/90);
  }
  ok(trip().chain===j+1,'outer '+i+' '+j+' '+trip().result+' vs '+a.x);
  if(j===1)act();
 }
 wv.steer(0);
};
const meter=()=>parseFloat($('meter').style.background.match(/(?:white|rgb\(255, 255, 255\)|#fff) ([.0-9]+)/)?.[1]);
"""
advanced={
27:"""
at(0,52);wv.jump();wv.jump();s.y+=1.65;tick(1.34);ok(s.windBank===1,"slope "+s.windBank);
at(0,52);wv.jump();wv.jump();s.x=0;s.z=160;s.y=3;tick(1.4);
ok(s.windBank===1,'bank '+s.windBank);act();tick(.2);ok(s.vy>6&&!s.windBank,'gust');
at(0,52);open(0);press('晴岬顺风');wv.steer(-.59);tick(.65);wv.steer(0);
---
fly(0);ok(p.chain0===7&&p.coins===79,'all seven');
fly(0);ok(p.coins===79,'one time');
fly(1);ok(p.chain1===8&&p.coins===118,'all eight');
""",
28:"""
at(1.24,49.6);open(1);press('制作藤编');press('制作缓冲');press('制作雾灯');press('换上藤编');
ok(p.rig===1&&p.crafted===7&&p.coins===106,'tools');
---
leave();tick(.03);interact('采集');ok(p.berry===8,'extra yield');
at(-16.6,22.2);$('bag').click();press('村口交货');ok(p.shipments===1&&p.berry===5,'contract');$('bag').click();press('村口交货');ok(p.shipments===1,'cannot pay');
""",
29:"""
open(1);press('换上缓冲');open(2);press('南岸芦湾');
act();tick(.67);act();while(trip().phase===2)tick(.08);act();tick(.26);
---
for(let j=0;j<160&&trip().phase===4;j++){
 wv.steer($('goal').textContent.startsWith('←')?-1:1);tick(.04);
 if(trip().tension<.55)act();
}
wv.steer(0);ok(p.trout&&p.maxtrout,'reel');alt();act();ok(!p.trout&&p.released===2&&trip().phase===1,'release');wv.jump();
""",
30:"""
for(let j=0;j<3;j++){
 open(3);press('前往石阵');
 const {points,order}=trip();for(const k of order){go(points[k]);act()}go(points[3]);act();
 ok(p.maps===j+1,'map unlocked');
}
at(9,52.4);interact('听砂');go({x:9,z:44.4},.45);interact('听砂');wv.orbit(-2.7,.43);
---
const dig=(a)=>{
 for(let j=0;j<12;j++){
   const labels=['action','extra'].map($).filter(b=>!b.hidden);
   const b=labels.find(b=>b.textContent.includes('掘出'));
   if(b){b.click();return}
   const clue=labels.find(b=>b.textContent.includes('听砂'));
   ok(clue,'clue');
   const t=clue.textContent;
   const x=+t.includes('东')-t.includes('西'),z=+t.includes('南')-t.includes('北');
   if(!x&&!z){clue.click();continue}
   wv.orbit(Math.atan2(x,z),.18);walk('KeyW',.22);
 }ok(false,'not found');
};
dig();
for(const [x,z] of [[-10,15],[-7,53]]){
 at(x,z+8);interact('听砂');at(x,z);interact('听砂');dig();
}
ok(p.dig===3&&p.star===1,'triptych');
""",
31:"""
at(-13,22.6);open(4);press('布置庭院');press('安放展台');press('旋转');ok(p.lamp0===13&&!p.star,'rotate');
press('拆除');ok(!p.lamp0&&p.star,'refund');press('安放花箱');press('南右');press('安放展台');
at(-7.2,18);interact('北畦');press('种下金麦');tick(71);interact('北畦');press('收获金麦');ok(p.wheat===3,'wheat');
interact('北畦');press('种下红果');interact('北畦');press('铺草');tick(46);ok(p.growth0===70,'mulch');
at(-10.5,24.6);wv.orbit(-.42,.45);
---
at(-7.2,18);const n=p.berry;interact('北畦');press('收获红果');ok(p.berry===n+5&&p.harvests===2,'rotate crop');
""",
32:"""
at(0,53);open(5);press('一起出发');leave();frame(.05);open(5);press('让小杏寻踪');
ok(trip()?.scent,'scent');go(trip().path[0],.7);tick(.8);
---
for(let j=0;j<3;j++){
 const a=trip().path[j];go(a,.77);tick(3.1);
 for(let k=0;k<4&&$("action").hidden;k++){tick(.8)}
 act();ok(j===2?!trip():trip().scent===trip().path[j+1],'track '+j);
}
ok(p.trails===1&&p.truffle&&p.bond===4,'scent reward');open(5);press('回小院');
""",
33:"""
at(-15.5,23.74);wv.orbit(-.87,.6);interact('连续营业');tick(.26);
---
for(let j=0;j<5;j++){
 const target=['果酱','麦香面包','湖鱼浓汤','松露派','炙海鱼'][j];
 for(let k=0;k<6&&!$('action').textContent.includes(target);k++)alt();
 ok($('action').textContent.includes(target),'menu');
 const center=[36,64,74,28,51][j];
 for(let k=0;k<80&&!(Math.abs(meter()-center)<7);k++)tick(.035);
 ok(Math.abs(meter()-center)<7,$('meter').style.background);
 act();
}
ok(p.stars===5&&p.runBest===5&&p.tables===5&&!trip(),'combo');
press('连续营业');tick(10.4);ok(p.tables===6&&p.jam===1,'timeout');
walk('KeyD',1);ok(!trip(),'left');
""",
34:"""
at(9,37.81);interact('重建');ok(!p.beams&&p.wood===1,'no debit');open(1);press('买入 香杉木');press('买入 香杉木');leave();tick(.03);interact('重建');ok(p.beams===1,'foundation');interact('校准');
for(let j=0;j<8;j++)alt();ok(!trip()&&!p.works,'jam');
interact('校准');act();act();act();wv.orbit(0,.24);
---
ok(!p.works,'unsolved');alt();ok(p.works===1,'align');
interact('乘风');tick(.5);ok(s.glide&&s.vy>5,'lift');
""",
35:"""
open(1);press('换上雾灯');open(8);press('轻雾 46');ok(trip().left===51,'fog lamp');
go(trip().cargo[0]);loot();go(trip().shelter,1.69);wv.orbit(-.23,.33);const before=trip().left;alt();ok(trip().left>=before+5.9,'hut');
---
for(const j of [2,4]){go(trip().cargo[j]);loot()}
ok(trip().goods.length===3&&!p.pearl,'contract hold');go({x:144,z:-62});act();ok(p.vaults===1&&p.pearl&&p.star&&p.amber,'trio');
press('浓雾 22');go(trip().cargo[0]);loot();alt();ok(!trip().goods.length,'drop');tick(30);ok(!trip()&&p.pearl===1,'loss');
""",
36:"""
open(9);press('潜入');
for(let j=0;j<2;j++){go(trip().seals[j],1.12);act()}
alt();go(trip().springs[0],1.12);
---
const take=()=>{
 for(let i=0;i<100&&!(Math.abs(meter()-50)<14);i++)tick(.035);act();
};
take();ok(trip().pearls===1,'west');
go(trip().springs[1],1.12);take();ok(trip().pearls===2,'east');
go(trip().seals[2],1.16);act();act();tick(5);
ok(!trip()&&p.disc===1&&p.twin===1&&p.pearl===3,'both');
press('潜入');for(let j=0;j<2;j++){go(trip().seals[j],1.12);act()}
alt();go(trip().springs[0],1.12);const before=trip().air;alt();ok(trip().air>before+15,'air');wv.jump();tick(6);
ok(!trip()&&p.disc===1&&p.pearl===3,'abort');
"""}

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

def dial_logic():
    # Compare the hint solver to an independent enumeration of the 27
    # possible move counts, including states reached by a wrong turn.
    subprocess.run(['node','-'],input=r"""const fs=require('node:fs'),assert=require('node:assert');
let v=fs.readFileSync('valley.js','utf8'),c=fs.readFileSync('cache.js','utf8');
let [chart,solve,id]=new Function('field','floor',v.substring(v.indexOf('function sequence'),v.indexOf('\n}',v.indexOf('function sequence'))+2)+c.substring(c.indexOf("field('folios'"),c.indexOf("let orrery"))+";return [chartPuzzle,solveDial,cipherValue]")(()=>{},Math.floor);
const digits=n=>[n/9|0,n/3%3|0,n%3];
const cells=new Set();
for(let j=0;j<16;j++){const x=j%4,z=j>>2;cells.add([x+z,3-x+z].join(','))}
assert.equal(cells.size,16);
for(let i=0;i<3;i++){
 let a=chart(i);
 for(let s=0;s<27;s++){
  const from=digits(s),dist=new Map();
  for(let j=0;j<27;j++){
   const t=digits(j);let state=from,steps=0;
   for(let k=0;k<3;k++)for(let n=0;n<t[k];n++){state=a.apply(state,k);steps++}
   dist.set(id(state),steps)
  }
  assert.equal(dist.size,27);
  for(let j=0;j<27;j++){
   const target=digits(j);
   const path=solve({...a,target},from);
   assert.deepEqual(path.reduce(a.apply,from),target);
   assert.equal(path.length,dist.get(id(target)));
  }
 }
}
for(let n=0;n<3000;n++){
 const a=chart(n);assert.equal(JSON.stringify(a),JSON.stringify(chart(n)));
 assert.ok(a.cell<16&&a.cell>=0);
 assert.ok(solve(a,a.start).length>=(a.kind===2?4:3));
}
console.log('PASS 2187 start/target combinations on three matrices, 3000 rolls, 16 distances');
""",text=True,cwd=here,check=True)

def satchel(d,ready,record,errors,n):
    original=d.viewport_size
    d.set_viewport_size({'width':393,'height':852})
    def play(code):d.evaluate(run,advanced_helpers+code)
    def load(save):
        d.evaluate("v=>localStorage.setItem('windvale-voyage',JSON.stringify(v))",save)
        d.reload();ready()
    def picture(key):
        if not record and '--proof' not in sys.argv:return
        dest=root/'views'/f'bag-{key}-{release.replace(".","")}.webp'
        subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','95',str(dest)],check=True,input=d.screenshot())
    load(dict(schema=1,bond=4,along=1,cabin=1,coins=236,wood=7,sand=3,berry=6,q_berry=2,
              gem0=1,gem1=1,gem2=1,wheat=4,seed=1,dace=2,trout=2,bream=1,jade=1,ray=1,king=1,
              pearl=2,jam=2,loaf=3,grill=1,bait=1,truffle=2,disc=1,soup=2,carp=1,q_trout=1,maxtrout=1398))
    play("""
      at(0,31);frame(.05);at(-4,54);wv.orbit(-2.49,.36);
      tick(.16);wv.traveller.pose(s,1);frame(.04);tick(.12);
      ok(wv.pal.mesh.visible&&Math.hypot(wv.pal.x-s.x,wv.pal.z-s.z)<2.6,'pet close');
      ok(['action','extra'].every(id=>$(id).hidden||!$(id).textContent.includes('小杏'))&&$('panel').hidden,'quiet');
    """)
    picture('walk')
    x,y=d.evaluate("""()=>{
      const v=wv.pal.mesh.position.clone();v.y+=.56;v.project(wv.camera);
      return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2];
    }""")
    assert 0<x<393 and 0<y<852,(x,y)
    d.mouse.move(x,y);d.mouse.down();d.mouse.move(x-22,y);d.mouse.move(x,y);d.mouse.up()
    assert d.locator('#panel').is_hidden()
    d.touchscreen.tap(x,y)
    if n>=118:
        assert d.locator('#panel').is_hidden() and d.evaluate("wv.s.gesture?.kind==='pet'")
        d.locator('#petDetails').tap()
    assert d.locator('#bookTitle').text_content()=='森林伙伴' and d.locator('#panel').is_visible(),(errors,x,y)
    play("""
      leave();at(1.24,49.6);frame(.05);tick(.1);
      ok(!$('action').hidden&&$('action').textContent.includes('采集'),'harvest priority');
      at(-7,18);frame(.04);$('bag').click();press('红果');
      ok(document.querySelector('.satHead').textContent.includes('47 / 48'),'base capacity');
    """)
    picture('full')
    for w,h in [(320,568),(393,852),(852,393),(680,340),(1280,760)]:
        d.set_viewport_size({'width':w,'height':h})
        d.locator('.slot').last.tap()
        assert d.evaluate("""()=>{
          const $=s=>document.querySelector(s),a=$('#panel article'),
          grid=$('.tray').getBoundingClientRect(),slot=$('.slot[aria-pressed=true]').getBoundingClientRect();
          return a.scrollWidth<=a.clientWidth&&
            slot.top>=grid.top-1&&slot.bottom<=grid.bottom+1&&$('.detail strong').textContent===$('.slot:last-child span').textContent;
        }"""),(w,h)
        # The travel journal can scroll its body on shorter screens.
        assert d.evaluate("""()=>{
          const ops=document.querySelector('.satOps'),body=ops.closest('#sheetBody')||ops.closest('article');
          return ops.getBoundingClientRect().bottom<=body.getBoundingClientRect().bottom+1||
            ['auto','scroll'].includes(getComputedStyle(body).overflowY);
        }"""),(w,h)
        d.locator('.satOps').scroll_into_view_if_needed()
        assert d.evaluate("""()=>{
          const ops=document.querySelector('.satOps'),body=ops.closest('#sheetBody')||ops.closest('article');
          const bar=ops.getBoundingClientRect(),clip=body.getBoundingClientRect();
          return bar.top>=clip.top-1&&bar.bottom<=clip.bottom+1;
        }"""),(w,h)
    d.set_viewport_size({'width':393,'height':852})
    play("""
      press('食材');press('红果');press('管理');press('全部寄售');press('取消');
      ok(p.berry===6&&p.coins===236&&p.q_berry===2,'cancel');
      press('管理');press('存整叠');ok(!p.berry&&p.box_berry===6&&p.q_box_berry===2&&!p.q_berry,'store');
      press('打开仓箱');press('红果');press('尽量取回');press('查看背包');
      ok(p.berry===6&&!p.box_berry&&p.q_berry===2&&!p.q_box_berry,'withdraw');
      press('行装');press('买卖与扩容');for(let i=0;i<4;i++)press('增加 16');
      ok(p.pack===4&&p.coins===116,'expand');
    """)
    d.reload();ready()
    play("""
      $('bag').click();ok(document.querySelector('.satHead').textContent.includes('47 / 112'),'upgrade saved');
      press('红果');press('寄售');press('全部寄售');press('确定卖');
      ok(!p.berry&&!p.q_berry&&p.coins===128,'sell confirmed');
    """)
    load(dict(schema=1,cabin=1,pack=2,wood=79,q_box_berry=2,box_berry=6))
    play("""
      at(-7,18);$('bag').click();press('打开仓箱');press('尽量取回');
      ok(p.berry===1&&p.q_berry===1&&p.box_berry===5&&p.q_box_berry===1,'partial');
      press('尽量取回');ok(p.box_berry===5&&p.berry===1,'full');
    """)
    assert not errors,errors
    d.evaluate("localStorage.removeItem('windvale-voyage')")
    d.set_viewport_size(original);d.reload();ready()
    print('PASS pet tap, camera drag, harvest, satchel, protected sale, storage and capacity',flush=True)

def trio(d,ready,record,errors,n):
    original=d.viewport_size
    d.set_viewport_size({'width':393,'height':852})
    def snap(key):
        if not record and '--proof' not in sys.argv:return
        assert d.evaluate('document.body.scrollWidth<=innerWidth')
        dest=root/'views'/f'trio-{key}-{release.replace(".","")}.webp'
        subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','92',str(dest)],check=True,input=d.screenshot())
    def load(save):
        d.evaluate("v=>localStorage.setItem('windvale-voyage',JSON.stringify(v))",save)
        d.reload();ready()
    def play(code):
        d.evaluate(run,advanced_helpers+r"""
        const wind=(i,blue=false,bank=false,leak=false)=>{
          const a=trip();
          for(const [j,v] of a.gates.entries()){
            const q=blue&&j<3?a.risky[j]:v;
            for(let n=0;n<220&&!a.result&&s.z>q.z;n++){
              wv.steer(leak&&j===2?1:Math.max(-1,Math.min(1,(q.x-s.x)*1.7/Math.max(2,s.z-q.z))));tick(1/90)
            }
            if(j===0&&bank){ok(a.pending,'pot');alt();ok(a.banked&&!a.pending,'bank');act()}
            if(j===2&&leak)ok(a.passed===2&&a.banked&&!a.pending&&!a.result,'lost only pot');
          }
          wv.steer(0);
          ok(a.result&&p['style'+i]&&p['shadow'+i].length>30&&!p['best'+i],'record '+a.result);
        };
        const nums=t=>t.match(/[012]/g).map(Number);
        const rotate=()=>{
          while(!$('goal').textContent.includes('测距')){
            const a=nums($('bite').textContent).slice(0,3),b=nums($('goal').textContent);
            alt();
            const moves=[...$('entries').querySelectorAll('button')].filter(v=>v.textContent.startsWith('指向'));
            const diff=moves.map(v=>nums(v.textContent).map((n,i)=>n-a[i]));
            let best=10,step;
            for(let n=1;n<27;n++){
              const t=[n%3,Math.floor(n/3)%3,Math.floor(n/9)],cost=t[0]+t[1]+t[2];
              if(cost<best&&a.every((v,k)=>(v+t.reduce((s,j,h)=>s+j*diff[h][k],12))%3===b[k])){
                step=t.findIndex(Boolean);best=cost;
              }
            }
            ok(best<10&&p.turns<10,'unsolvable');moves[step].click();go(trip().pillars[step],.85);act();
          }
        };
        const dig=(wrong=false)=>{
          const [,a,,b]=$('bite').textContent.match(/\d+/g).map(Number),x=(a-b+3)/2;
          const j=(x+(a-x)*4+ +wrong)%16;
          alt();const grid=document.querySelectorAll('.sandGrid button');
          ok(grid.length===16,'grid');grid[j].click();
          ok(trip().chart,'pin only');go(trip().cells[j],.72);act();
        };
        """+code)
        assert not errors,errors
    load(dict(schema=1,wood=48 if n>=42 else 12,coins=0))
    play("""
      at(-4.6,45.5);interact('星盘解谜');rotate();dig();
      ok(trip()?.chart&&!p.folios&&!p.coins&&!p.clean&&!p.gem0,'full pack');
      open(1);press('卖出 香杉木');leave();act();ok(!trip()&&p.folios===1&&p.gem0,'retry full');
    """)
    load(dict(schema=1,bond=3,along=1,coins=0))
    play("open(0);press('逐风 · 晴岬');tick(1.51);wv.traveller.pose(s,1);frame(.03)")
    snap('wing')
    play("""
      wv.jump();wind(0);ok(p.lines0===5&&p.coins===18,'core');
      wv.jump();wind(0,true);ok(p.lines0===7&&p.coins===27,'risk '+trip().result);
      wv.jump();wind(0,false,true,true);ok(p.coins===27,'no repeat');
      open(0);press('逐风 · 青岚');wind(1);ok(p.lines1===5,'slalom');
      open(0);press('短翼');ok(p.trimWing===2,'wing');
      at(0,52);wv.jump();wv.jump();s.y+=1.65;tick(1.34);alt();ok(s.jet>1&&!s.windBank,'dash');
      at(0,52);open(3);press('星盘 ·');wv.orbit(0,.41);wv.traveller.pose(s,1);frame(.05)
    """)
    snap('dial')
    play("rotate();alt()")
    snap('grid')
    d.reload();ready()
    play("""
      open(3);press('续解');dig();ok(p.clean===1,'resume');
      for(let j=0;j<2;j++){press('星盘 ·');rotate();dig()}
      ok(p.folios===3&&p.clean===7&&p.coins===141,'three seals');
      press('星盘 ·');alt();press('提示一步');leave();
      go(trip().pillars[1]);act();alt();press('撤回');leave();tick(.02);rotate();dig(true);
      ok(p.clue&&p.tries&&p.folios===3,'hint and miss');dig();
      ok(p.folios===4&&p.coins===153,'assisted');
      at(0,31);frame(.06);at(-4,54);frame(.06);tick(.12);
      if(document.title.includes('0.1.41'))interact('小杏 · 训练');
      else{
        ok(['action','extra'].every(id=>$(id).hidden||!$(id).textContent.includes('小杏')),'passive pet');
        $('bag').click();[...$('folio').children].find(b=>b.textContent==='小杏').click();press('默契训练');
      }
      tick(1.23);wv.traveller.pose(s,1);frame(.03);
    """)
    snap('pal')
    play("""
      const nod=$('bite').textContent.includes('点头');tick(.81);
      nod?alt():act();
      for(let i=0;i<3;i++){
        if(i){at(0,31);frame(.05);at(-4,54);frame(.06);open(5);press('默契训练')}
        for(let j=0;j<3;j++){
          const seq=[];
          for(let k=0;k<120&&$('extra').hidden;k++){
            tick(.07);
            const t=$('bite').textContent.match(/第 ([0-9]) 拍 · (.+)/);
            if(t)seq[+t[1]-1]=t[2];
          }
          ok(seq.length===Math.min(4,1+j+Math.floor(i/2)),'hear '+seq+' '+$('bite').textContent);
          for(const v of seq)v==='点头'?act():alt();
          const a=trip().path[j];ok(trip().scent===a,'lead');go(a,.72);tick(4.6);act();
        }
        ok(p.lessons===i+1,'lesson '+i+' '+$('bite').textContent);
      }
      ok(p.flawless===2&&p.bond===5&&p.talent===1&&p.truffle>=3,'growth');
      press('镶嵌日珀');ok(p.gem0===1,'gem');
      open(3);press('星盘 ·');go(trip().pillars[1]);act();alt();press('撤回');leave();
      ok(!p.turns&&p.rewound,'free undo');act();alt();press('撤回');leave();
      ok(p.turns===1,'once');rotate();alt();ok($('entries').textContent.includes('列线索'),'column');
      leave();dig();ok(!p.rewound,'reset');
      open(5);press('拾果');press('镶嵌叶玉');at(1.24,49.6);interact('采集');
      ok(p.berry===3&&p.q_berry===1&&!p.gem2,'berry');
      open(5);press('迎风');press('镶嵌海萤石');
      at(0,52);wv.jump();wv.jump();s.y+=1.65;tick(.56);alt();ok(s.jet>1.8,'long dash');
    """)
    d.reload();ready()
    play("ok(p.charms===7&&p.talent===3&&p.lessons===3&&p.clean===7&&p.lines0===7,'save')")
    d.evaluate("localStorage.removeItem('windvale-voyage')")
    d.set_viewport_size(original);d.reload();ready()
    print('PASS wind, dials, buried grid, calls and training',flush=True)

def supper(d,ready,record,errors):
    # Midgame plot, raw supplies only. No coins, recipes, trophies or upgrades.
    def load(save):
        d.evaluate("v=>localStorage.setItem('windvale-voyage',JSON.stringify(v))",save)
        d.reload();ready()
    def play(code):
        d.evaluate(run,advanced_helpers+r"""
        const bag=()=>{if(!$('panel').hidden)leave();$('bag').click()};
        const stall=()=>{at(-15.5,23.74);wv.orbit(-.87,.6)};
        const slot=t=>{
          const b=[...document.querySelectorAll('.slot')].find(e=>e.textContent.includes(t));
          ok(b,'missing item '+t);b.click();
        };
        const aim=()=>{
          act();
          for(let i=0;i<90&&meter()<parseInt($('bite').textContent.match(/[0-9]+/)[0])-2;i++)tick(1/90);
          act();
          for(let j=0;j<70&&trip().phase===2;j++)tick(.075);
          ok(trip().phase===3,'bite');act();
        };
        const land=()=>{
          for(let j=0;j<400&&trip().phase===4;j++){
            if(!$('extra').hidden&&$('extra').textContent.includes('放线'))alt();
            else if(trip().tension<.49)act();
            tick(.06);
          }
          ok(trip().phase===5&&$('goal').textContent.includes('精选'),'land '+$('notice').textContent);
        };
        const serve=()=>{
          const k=document.querySelector('#tickets [aria-pressed=true] strong').textContent;
          for(let j=0;j<6&&!$('action').textContent.includes(k);j++)alt();
          ok($('action').textContent.includes(k),'no '+k);
          const c={'果酱':36,'麦香面包':64,'湖鱼浓汤':74,'松露派':28,'炙海鱼':51}[k];
          for(let n=0;n<120&&Math.abs(meter()-c)>5;n++)tick(.025);
          ok(Math.abs(meter()-c)<=5,'heat');act();
        };
        """+code)
        assert not errors,errors
    def snap(key):
        if not record and '--proof' not in sys.argv:return
        assert d.evaluate('document.body.scrollWidth<=innerWidth')
        dest=root/'views'/f'table-{key}-{release.replace(".","")}.webp'
        subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','92',str(dest)],check=True,input=d.screenshot())
    original=d.viewport_size
    d.set_viewport_size({'width':393,'height':852})
    load(dict(schema=1,coins=0,cabin=1,pack=3,seed=2,berry=9,wood=3))
    play("""
      at(-7.2,18);interact('北畦');press('种下金麦');
      at(-7.2,20.6);interact('南畦');press('种下红果');interact('南畦');press('疏苗');
      tick(24);ok(p.trim1&&p.companions0===20&&p.companions1===20,'pollination');
      at(-10,9);interact('湖钓');aim();tick(.49);act();tick(.62);frame(.04);
      ok($('extra').textContent.includes('放线'),'sprint');
    """)
    snap('run')
    d.locator('#extra').tap()
    play("""
      ok($('bite').textContent.includes('回气'),'tired');land();
      ok(p.q_trout===1&&p.trophies===1&&p.expertFish===2,'quality trout');wv.jump();
      tick(55);at(-7.2,18);interact('北畦');press('留种');
      at(-7.2,20.6);interact('南畦');press('收获红果');
      ok(p.seed===3&&p.wheat===2&&p.q_wheat===1&&p.berry===10&&p.q_berry===2,'harvest');
      bag();slot('霞鳍鳟');press('存一件');ok(!p.q_trout&&p.q_box_trout===1,'store');
    """)
    d.reload();ready()
    play("""
      at(-7,18);bag();press('打开仓箱');slot('霞鳍鳟');press('取回一件');press('查看背包');
      slot('霞鳍鳟');press('炖鱼汤');ok(!p.q_trout&&!p.q_box_trout&&p.q_soup===1,'soup');
      slot('红果');press('做果酱');slot('红果');press('做果酱');
      ok(!p.q_berry&&p.jam===2&&p.q_jam===2,'two quality servings');
      slot('果酱');
    """)
    snap('pack')
    play("""
      stall();open(6);press('两味小馆');frame(.26);
      ok(trip().service&&$('tickets').children.length===2,'bistro');
      const clock=()=>Array.from($('tickets').querySelectorAll('small'),timer=>timer.textContent).join('|');
      const time=clock();bag();frame(12);ok(time&&time===clock(),'frozen');leave();
    """)
    snap('cook')
    d.locator('#tickets button').nth(1).tap()
    play("""
      ok(document.querySelector('#tickets [aria-pressed=true] strong').textContent==='湖鱼浓汤','switch');
      serve();serve();serve();
      ok(!trip()&&p.stars===3&&p.runBest===3&&p.craft_jam===7&&!p.q_jam&&!p.q_soup&&p.coins>=98,'signature');
      press('添置菌床');press('添置果香钩');press('挂招牌');
      ok(p.nursery&&p.scentBait&&p.special===1,'reinvest');
    """)
    d.locator('#entries button',has_text='摘牌').scroll_into_view_if_needed()
    snap('menu')
    d.reload();ready()
    play("""
      ok(p.nursery&&p.scentBait&&p.special===1,'tools saved');
      at(-7.2,18);interact('北畦');press('种下红果');
      at(-7.2,20.6);interact('南畦');press('种下金麦');
      tick(22);interact('南畦');press('埋菌木');ok(p.wood===2&&p.fungus1,'inoculate');
      tick(55);interact('南畦');press('收获金麦');
      ok(p.truffle===1&&!p.fungus1&&p.wheat===7,'rotation');
      at(-7.2,18);interact('北畦');press('收获红果');
      const berries=p.berry;
      at(0,125);interact('海钓');alt();alt();aim();land();
      ok(p.berry===berries-1&&p.q_ray===1,'bait sea');wv.jump();
      at(-10,9);interact('湖钓');alt();alt();aim();land();
      ok(p.berry===berries-2&&p.q_jade===1,'bait lake');wv.jump();
      bag();slot('暮光鳐');press('加金麦炙烤');slot('翡翠鳜');press('炖鱼汤');
      slot('金麦');press('做松露派');slot('金麦');press('做麦香面包');
      for(let i=0;i<3;i++){slot('红果');press('做果酱')}
      ok(p.q_grill&&p.q_soup&&p.q_pie,'advanced prep');
      stall();open(6);press('主厨席');
      ok(trip().remaining().filter(k=>k==='jam').length===2,'double order');
      for(let i=0;i<5;i++)serve();
      ok(!trip()&&p.feasts===1&&p.chefBest>150&&p.stars===8,'hard sweep');
      press('摘牌');press('连续营业');const money=p.coins;tick(10.3);
      ok(p.coins===money&&p.tables===9&&p.stars===8,'timeout no pay');
      walk('KeyD',1.2);ok(!trip()&&$('tickets').hidden,'clear stove');
    """)
    d.reload();ready()
    play("ok(!p.special&&p.feasts===1&&p.chefBest>150&&p.trophies===3,'ledger')")
    # Isolated rod balance check. Only two fruit and a bait in the kit.
    load(dict(schema=1,berry=2,bait=1,scentBait=1))
    play("""
      function specimen(key){
        aim();land();ok(p['q_'+key]===1&&p['max'+key]>0,'species '+key);wv.jump();
      }
      at(-10,9);interact('湖钓');alt();specimen('dace');
      at(-10,9);interact('湖钓');specimen('trout');
      open(2);press('东侧石滩 · 普通');specimen('bass');
      $('dusk').click();at(-10,9);interact('湖钓');specimen('carp');$('dusk').click();
      at(-10,9);interact('湖钓');alt();alt();specimen('jade');
      open(2);press('南岸芦湾 · 麦香饵');specimen('king');
      at(0,125);interact('海钓');alt();specimen('mullet');
      at(0,125);interact('海钓');specimen('bream');
      at(0,125);interact('海钓');alt();alt();specimen('ray');
      at(-15.5,-69);interact('溪钓');alt();specimen('loach');
      ok(p.trophies===10&&p.expertFish===1023&&!p.berry&&!p.bait,'all profiles');
    """)
    print('PASS all ten fishing profiles',flush=True)
    load(dict(schema=1,berry=1,q_berry=88,q_ray=5,q_box_jam=8))
    play("ok(p.q_berry===1&&!p.q_ray&&!p.q_box_jam,'clamp old stack')")
    d.evaluate("localStorage.removeItem('windvale-voyage')")
    d.set_viewport_size(original);d.reload();ready()
    print('PASS fishing, garden, storage, bistro, investment and chef service',flush=True)

def village(d,ready,record,errors,n):
    def load(save):
        d.evaluate("v=>localStorage.setItem('windvale-voyage',JSON.stringify(v))",save)
        d.reload();ready()
    def play(code):
        d.evaluate(run,advanced_helpers+"""
        const [gardener,sailor]=wv.locals;
        const clock=()=>p.townTick;
        const atHome=()=>at(-5.5,27.6);
        const town=()=>{$('bag').click();$('folio').children[1].click();press('村讯')};
        const placeAt=(a,z=1.7)=>{at(a.x,a.z+z);wv.orbit(0,.17)};
        """+code)
        assert not errors,errors
    def picture(key):
        if not record and '--proof' not in sys.argv:return
        dest=root/'views'/f'village-{key}-{release.replace(".","")}.webp'
        subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','92',str(dest)],check=True,input=d.screenshot())
    # Load an old-schema supply fixture. No clock, errands or meals completed.
    load(dict(schema=1,wood=1,berry=1,loaf=1,jam=1,coins=80,pearl=36 if n>=42 else 0))
    play("""
      ok(!p.townTick&&!p.dinners&&!gardener.rig&&!sailor.rig,'lazy village');
      placeAt(gardener);frame(.05);interact('清梨');ok($('panel').hidden&&$('streetDetails'),'live dialogue');$('streetDetails').click();
      const n=clock();frame(3);ok(clock()===n,'paused');
      press('交给清梨');ok(p.errand1===1&&!p.berry,'first job');
      at(0,52);tick(6);ok(p.errand1===2,'working off screen');
      atHome();tick(12);frame(.05);ok(p.errand1===3,'drop off');
      town();press('取清梨');ok(p.seed===2&&p.trust1===1&&!p.errand1,'first claim');
      leave();placeAt(gardener);interact('清梨');ok($('panel').hidden&&$('streetDetails'),'live dialogue');$('streetDetails').click();ok(!$('entries').textContent.includes('交给清梨'),'one job a day');leave();
      at(sailor.x+1,sailor.z+1.35);tick(4);wv.orbit(.17,.24);frame(.36);
      ok(sailor.rig.mesh.visible&&sailor.rig.contact.visible,'visible courier');
    """)
    picture('ferry')
    play("""
      interact('汐生');ok($('panel').hidden&&$('streetDetails'),'live dialogue');$('streetDetails').click();press('交给汐生');at(0,52);
      $('rain').click();wv.world.climate.update(7,1);
      tick(38);
      ok(p.errand2===1&&p.labour2<5&&sailor.position===sailor.shelter,'rain suspends');
      at(-6,29);wv.orbit(.1,.14);frame(.04);
    """)
    picture('rain')
    play("""
      $('clear').click();wv.world.climate.update(7,1);at(0,52);tick(61);
      ok(p.errand2===3,'resumed');open(1);
      for(let i=0;i<12;i++)press('买入 红果');
      atHome();town();press('取汐生');ok(p.errand2===3&&!p.bait,'full mailbox');
      open(1);press('卖出 红果');press('卖出 红果');atHome();town();press('取汐生');
      ok(!p.errand2&&p.bait===2&&p.trust2===1,'retry mailbox');
    """)
    d.reload();ready()
    play("ok(!p.errand2&&p.trust1===1&&p.trust2===1&&p.bait===2,'reload')")
    print('PASS village errands, clock, weather and inventory',flush=True)
    load(dict(schema=1,trust1=3,trust2=3,cabin=1,plant0=1,plant1=2,growth0=4,growth1=22))
    play("""
      tick(2.3);ok(p.growth0===21&&p.growth1===24&&p.help1===1&&p.oiled,'tend once');
      open(8);press('轻雾 46');go(trip().shelter,1.67);const before=trip().left;
      alt();ok(trip().left>=before+8.99&&!p.oiled,'refilled lamp');
      tick(3);ok(!p.oiled&&p.help2===1,'no instant refill');
    """)
    d.reload();ready()
    play("tick(1.1);ok(p.help2===1&&!p.oiled&&p.help1===1,'help saved')")
    # The final fixture owns two waterworks and restored the ancient chart.
    load(dict(schema=1,berry=1,wood=1,loaf=1,jam=1,orders=1,works=3,beams=3,spire=2,dig=3,maps=3,cabin=1))
    play("""
      placeAt(gardener);interact('清梨');ok($('panel').hidden&&$('streetDetails'),'live dialogue');$('streetDetails').click();press('交给清梨');
      placeAt(sailor,1.3);interact('汐生');ok($('panel').hidden&&$('streetDetails'),'live dialogue');$('streetDetails').click();press('交给汐生');
      at(0,52);tick(34);
      ok(p.errand1===4&&p.errand2===4,'waterworks '+[p.errand1,p.errand2,sailor.position,sailor.shelter]);
      atHome();town();press('取清梨');press('取汐生');ok(p.wheat===2&&p.pearl===1,'upgraded gifts');
      leave();at(0,52);tick(58);ok(gardener.position===gardener.market&&sailor.position===sailor.market,'market visit');
      const [miller]=wv.world.people;
      for(let j=0;j<90;j++)miller.update(s,.1,wv.save);
      ok(miller.visiting&&miller.z>15,'inspecting stall');
      at(-14.64,24.3);wv.orbit(-.18,.63);frame(.5);
    """)
    picture('market')
    play("""
      at(0,52);tick(65);
      const [miller,potter]=wv.world.people;
      for(let j=0;j<90;j++)for(const who of [miller,potter])who.update(s,.1,wv.save);
      ok(!miller.visiting&&potter.visiting&&potter.z>-18,'returned, potter outside');
      ok(gardener.position===gardener.distances[1]&&sailor.position===sailor.distances[1],'inspection');
      tick(62);atHome();town();press('日光');press('端上果酱');
      ok(p.courses&&!p.jam&&!p.dinners,'first dish');
    """)
    d.reload();ready()
    play("""
      atHome();frame(.1);town();ok(p.courses&&p.sunClock,'pending dish survived');
      press('端上麦香面包');ok(p.lastDinner===1&&p.dinners===1&&!p.loaf&&!p.courses,'dinner');
      at(-6.48,28.6);wv.orbit(.25,.31);tick(1.3);frame(1.1);
    """)
    picture('dinner')
    play("""
      atHome();town();ok(!$('entries').textContent.includes('端上'),'no double meal');
      press('研读潮汐图');ok(p.soundings&&!$('entries').textContent.includes('研读'),'read chart');leave();
      wv.orbit(0,.2);walk('KeyW',.62);ok(s.z>26.9,'table collision');
      at(0,52);tick(51);ok(clock()>=2400&&p.lastDinner===1&&p.dinners===1,'new day');
      town();press('追踪');tick(.1);ok(['清梨','汐生'].includes($('dest').textContent),'follow');
      open(8);press('轻雾 46');tick(10);ok(trip().left>35.5&&trip().left<35.8,'tide chart');
      trip().cancel();at(0,52);
      $('settings').click();$('reset').click();$('reset').click();
      ok(!p.soundings&&!p.townTick&&!p.dinners&&!p.trust1&&!p.sunClock,'reset');
    """)
    print('PASS repairs, visits, shared meal, tracking and day rollover',flush=True)
    d.evaluate("localStorage.removeItem('windvale-voyage');localStorage.setItem('windvale-0.1-bells',JSON.stringify({mask:3}))")
    d.reload();ready()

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
        if n>=39:
            d.locator('#bag').tap()
            d.locator('#folio button').nth(1).tap()
            d.locator('.townLink').tap()
            assert d.locator('.shifts .now').count()==1
            d.locator('#entries button',has_text='汐生').tap()
            # The low fence runs along the bank. Round its southern end.
            d.evaluate(run,"go({x:-10,z:12.85},.38);go({x:-12.65,z:12.88},.35);go(wv.locals[1],1.55);tick(.05);frame(.04)")
            d.locator('main button:visible',has_text='交谈 · 汐生').tap(timeout=8000)
            if n>=117:
                assert d.locator('#panel').is_hidden()
                d.locator('#streetDetails').tap()
            d.locator('#entries button',has_text='交给汐生').tap()
            assert d.evaluate('wv.purse.wood===1&&wv.purse.errand2===1')
            print('PASS shoreline to ferry on touch',flush=True)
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
        assert (release if n==latest else '0.1.'+str(n)) in d.title()
    ready()
    if n>=42:
        satchel(d,ready,record,errors,n)
        if '--bag' in sys.argv:return
    if n>=41:
        trio(d,ready,record,errors,n)
        if '--trio' in sys.argv:return
    if n>=40:
        supper(d,ready,record,errors)
        if '--supper' in sys.argv:return
    if n>=39:
        village(d,ready,record,errors,n)
        if '--village' in sys.argv:return
    if n>=38:
        d.evaluate("v=>localStorage.setItem('windvale-voyage',JSON.stringify(v))",advanced_setup)
        d.reload();ready()
        for i,code in advanced.items():
            before,after=code.split('---')
            if n>=42 and i==28:after=after.replace("press('村口交货')","press('行装');press('村口交货')")
            d.evaluate(run,advanced_helpers+before+";wv.traveller.pose(s,1);frame(.04)")
            if record:
                dest=root/'views'/f'master-{i}-{release.replace(".","")}.webp'
                subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','92',str(dest)],check=True,input=d.screenshot())
            d.evaluate(run,advanced_helpers+after)
            assert not errors,errors
            print('PASS advanced',i,flush=True)
        d.reload();ready()
        assert d.evaluate('wv.purse.twin===1&&wv.purse.vaults===1&&wv.purse.dig===3&&wv.purse.works===1&&wv.purse.lamp3===12&&wv.purse.stars===5&&wv.purse.trails===1&&wv.purse.released===2&&wv.purse.chain1===8&&wv.purse.shipments===1')
        if record or '--festival' in sys.argv and not gl:
            def showcase(name,scene):
                d.evaluate(run,advanced_helpers+scene)
                dest=root/'views'/f'{name}-{release.replace(".","")}.webp'
                subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','92',str(dest)],check=True,input=d.screenshot())
            showcase('lantern',"at(-8,35.3);wv.orbit(.04,.18);wv.traveller.pose(s,1);frame(.04)")
            showcase('ledger',"$('bag').click();$('folio').lastElementChild.click(); ok($('entries').querySelectorAll('.seals [aria-pressed=true]').length===10,'all stamps')")
            d.evaluate("document.querySelector('#close').click()")
        d.evaluate(run,advanced_helpers+'''
          at(-8,29);ok(p.stamps===1023,'all stamps');
          $('bag').click();$('folio').lastElementChild.click();
          ok($('entries').querySelectorAll('.seals [aria-pressed=true]').length===10,'stampbook');
          leave();tick(.04);interact('山海接力');alt();tick(90.1);ok(!trip()&&!p.relayBest,'relay timeout');
          interact('山海接力');const coins=p.coins;
          for(const a of trip().targets)go(a,1.5);
          go({x:-8,z:29},1.5);ok(p.relayBest&&p.coins>=coins+30,'relay clear');
        ''')
        print('PASS ten stamps and open relay',flush=True)
        d.evaluate(run,advanced_helpers+'const limit='+str(112 if n>=42 else 44)+';'+'''
          at(0,52);
          const pin=()=>{
            $('chart').click();const m=$('map'),r=m.getBoundingClientRect();
            // A newly registered landmark can cover the old fixed hit point.
            let u=.53,v=.45;
            if(wv.chartState){
              const c=wv.chartState;
              outer:for(let dx=-120;dx<=120;dx+=15)for(let dz=-120;dz<=120;dz+=15){
                const a=.5+(dx-c.x)*c.k/m.width,b=.5+(dz-c.z)*c.k/m.height;
                if(a<.14||a>.8||b<.14||b>.82||c.points.some(p=>Math.hypot(dx-p.x,dz-p.z)*c.k<44))continue;
                u=a;v=b;break outer;
              }
            }
            m.dispatchEvent(new MouseEvent('click',{clientX:r.x+r.width*u,clientY:r.y+r.height*v}));
            leave();tick(.04);
          };
          pin();ok($('dest').textContent==='我的路标'&&s.x===0&&s.z===52,'pin no warp');
          pin();ok($('dest').textContent!=='我的路标','cancel pin');
          at(-10,14.4);open(1);press('买入 香杉木');press('买入 香杉木');leave();tick(.05);
          interact('重建');interact('校准');act();act();alt();alt();alt();
          ok(p.works===3&&p.pearl===2,'fishway');
          at(-7,66.6);interact('重建');interact('校准');act();alt();
          ok(p.works===7&&!p.amber,'south');
          at(-7.2,20.6);interact('南畦');press('种下红果');tick(35.1);
          ok(p.growth1===70,'irrigation');
          open(1);for(let i=0;i<limit;i++)press('买入 红果');leave();tick(.04);
          const old=p.berry;interact('南畦');press('收获红果');
          ok(p.berry===old&&p.growth1===70&&p.harvests===2,'full pack leaves crop standing');
          open(1);for(let i=0;i<3;i++)press('卖出 红果');leave();tick(.05);
          interact('南畦');press('收获红果');ok(p.berry===old&&p.growth1===0&&p.harvests===3,'harvest retry');
        ''')
        print('PASS map pin, all three stations, full pack and irrigation',flush=True)
        if '--depth' in sys.argv:return
        d.evaluate("localStorage.removeItem('windvale-voyage')")
        d.reload();ready()
    if n>=37:
        d.evaluate(run,walkabout)
        print('PASS free roam, catch, satchel, cabin and wing',flush=True)
        d.evaluate("localStorage.removeItem('windvale-voyage')")
        d.reload();ready()
    for i,case in cases.items():
        if i>n:break
        if n>=42 and i==28:case=case.replace('增加 8','增加 16').replace('i<7','i<6')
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
            d.locator('.townLink').tap()
            assert d.locator('.shifts .now').count()==1
            assert d.evaluate("document.querySelector('#panel article').scrollWidth<=document.querySelector('#panel article').clientWidth")
            d.locator('#folio button').nth(1).tap()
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
    # The lightweight build streams its sibling audio directory, as on Pages.
    Path(tmp,'realms-100.js').symlink_to(root/'realms-100.js')
    Path(tmp,'audio').symlink_to(root/'audio',target_is_directory=True)
    Thread(target=server.serve_forever,daemon=True).start()
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    history='--archive' in sys.argv
    if not history:dial_logic()
    for n in (range(27,latest) if history else [latest]):
        name='windvale-'+(release if n==latest else '0.1.'+str(n))
        with zipfile.ZipFile(root/(name+'.zip')) as z:
            assert z.testzip() is None
            game=z.read(name+'.html')
            if n==latest:assert game==(root/'index.html').read_bytes()
            Path(tmp,name+'.html').write_bytes(game)
        for gl in ([True] if history or '--gl' in sys.argv else [False] if '--native' in sys.argv else [False,True]):
            record='--gallery' in sys.argv and not gl
            w,h=(960,660) if record or '--festival' in sys.argv or '--proof' in sys.argv else (320,470)
            d=b.new_page(viewport={'width':w,'height':h},has_touch=True)
            # Historical walks visit the original hillside foundation.
            d.add_init_script("localStorage.setItem('windvale-bay','0')")
            d.set_default_timeout(180000)
            try:verify(d,f'http://127.0.0.1:{server.server_port}/{name}.html',n,gl,record)
            finally:d.close()
    b.close();server.shutdown()
