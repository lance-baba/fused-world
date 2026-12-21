"""Run from darts/. Chromium with a software GPU, no public network needed."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import os,math,json,tempfile
out=Path(__file__).resolve().parents[2]/'docs/darts'
key="golden-darts-1"
def match(b,url,backend):
 d=b.new_page(viewport={'width':393,'height':852},has_touch=True)
 d.set_default_timeout(60000)
 errors=[]
 d.on('pageerror',lambda e:errors.append(str(e)))
 d.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
 d.on('dialog',lambda x:x.accept())
 def ready():
  d.wait_for_selector(f'#game[data-renderer="{backend}"]')
  assert d.locator('canvas').count()==1
 def state(s):
  d.wait_for_selector(f'#game[data-phase="{s}"]')
 def tap(q):d.locator(q).tap()
 def stored():return d.evaluate("JSON.parse(localStorage.getItem('golden-darts-1'))")
 def target(x,y):
  a=d.locator('#board').bounding_box()
  return (a['x']+a['width']*(1+x)/2,a['y']+a['height']*(1-y)/2)
 def check():
  d.wait_for_selector('#game[data-close][data-phase=landed]')
  data=stored();shot=data['shots'][-1]
  assert d.locator('#points').inner_text()=='+'+str(shot['score'])
  assert data['config']['options'][shot['slot']] in d.locator('#picked').inner_text()
  state('result')
  assert d.locator('#hand').get_attribute('data-frame')==None
  assert not d.locator('#detail').is_visible()
  data=stored();s=data['shots'][-1];options=data['config']['options']
  a=(math.atan2(s['x'],s['y'])-s['phase'])%(math.pi*2)
  j=int(a/(math.pi*2)*len(options)+.5)%len(options)
  assert data['records'][0]['option']==options[j] and s['slot']==j
  print(backend,len(data['shots']),options[j],s['score'],flush=True)
  assert not errors,errors
 d.goto(url);ready();state('ready')
 d.screenshot(path='/tmp/'+backend+'-mobile.jpg',quality=95)
 assert d.locator('#left').bounding_box()['height']>150
 assert d.locator('#right').bounding_box()['height']>150
 assert d.locator('#random').get_attribute('aria-pressed')=='true'
 large=d.locator('#board').bounding_box()['width']
 d.mouse.move(*target(0,0));d.mouse.down();d.mouse.move(*target(.98,0));d.keyboard.press('ArrowRight');d.mouse.up()
 check();assert stored()['shots'][0]['dist']>.23
 d.mouse.move(*target(0,0));d.mouse.down()
 d.wait_for_selector('#game[data-close] #detail')
 d.wait_for_timeout(280)
 d.screenshot(path='/tmp/'+backend+'-zoomRandom.jpg',quality=95)
 assert d.locator('#result').evaluate("el=>getComputedStyle(el).opacity")=='0'
 d.mouse.up()
 tap('#match');state('ready')
 normal=d.locator('#board').bounding_box()['width']
 assert 135<normal<143 and large>normal*2,(normal,large)
 d.screenshot(path='/tmp/'+backend+'-match.jpg',quality=95)
 tap('#calibrate')
 d.get_by_label('校准线长度').fill('100')
 d.get_by_label('眼睛到屏幕的距离').fill('35')
 tap('#foot .gold')
 assert abs(d.locator('#board').bounding_box()['width']-175.39)<1
 tap('#players');d.get_by_text('标准 2.37 米',exact=True).tap();tap('#foot .gold')
 assert abs(d.locator('#board').bounding_box()['width']-222)<1
 tap('#players');d.get_by_text('远距 3 米',exact=True).tap();tap('#foot .gold')
 tap('#calibrate');tap('#foot .secondary')
 tap('#editor')
 tap('#foot .secondary')
 d.get_by_placeholder('输入题目').fill('下班去哪玩？')
 d.get_by_placeholder('选项 1').fill('夜市')
 d.get_by_placeholder('选项 2').fill('台球')
 tap('.add')
 d.get_by_placeholder('选项 3').fill('夜市')
 tap('#foot .gold');assert d.locator('#toast').is_visible()
 d.get_by_placeholder('选项 3').fill('看电影')
 tap('#foot .gold');assert d.locator('h1').inner_text()=='下班去哪玩？'
 tap('#players');d.locator('.names input').first.fill('小海')
 tap('#foot .gold')
 tap('#throw');check()
 d.mouse.move(*target(0,0));d.mouse.down()
 d.wait_for_selector('#game[data-close] #detail')
 d.wait_for_timeout(275)
 d.screenshot(path='/tmp/'+backend+'-zoomMatch.jpg',quality=95)
 d.mouse.up();tap('#throw')
 d.touchscreen.tap(*target(.95,0));state('ready');assert len(stored()['shots'])==1
 d.touchscreen.tap(*target(0,.58));check()
 d.reload();ready();state('result')
 assert len(stored()['shots'])==2
 tap('#throw');state('ready')
 d.mouse.move(*target(.35,0));d.mouse.down();state('aim')
 d.wait_for_function("document.querySelector('#left').dataset.pose==='1'&&document.querySelector('#right').dataset.pose==='1'")
 assert d.locator('#hand').get_attribute('data-frame')=='-1'
 d.screenshot(path='/tmp/'+backend+'-raised.jpg',quality=95)
 sight=d.locator('#reticle').get_attribute('style')
 # Compare actual animation frames even on software renderers busy compiling shaders.
 d.evaluate("()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())))")
 assert sight!=d.locator('#reticle').get_attribute('style')
 d.mouse.move(*target(-.32,.28));d.mouse.up()
 check();assert len(stored()['shots'])==3 and all(v['phase']==0 for v in stored()['shots'])
 assert '获胜' in d.locator('#turn').inner_text()
 save=stored()
 winner=max(save['shots'],key=lambda v:(v['score'],-v['dist']))
 assert d.locator('#outcome').inner_text()==save['config']['options'][winner['slot']]
 d.screenshot(path='/tmp/'+backend+'-final.jpg',quality=90)
 tap('#throw');state('ready')
 tap('#players');d.get_by_text('1 人',exact=True).tap();tap('#foot .gold')
 tap('#editor');d.get_by_text('午餐',exact=True).tap();tap('#foot .gold')
 d.set_viewport_size({'width':1280,'height':800})
 d.wait_for_timeout(510);d.screenshot(path='/tmp/'+backend+'-wide.jpg',quality=93)
 box=d.locator('#throw').bounding_box()
 x=box['x']+box['width']/2;y=box['y']+box['height']/2
 d.mouse.move(x,y);d.mouse.down();state('aim')
 d.mouse.move(x,y+(800-y)*.76)
 assert d.locator('#reticle').evaluate("el=>parseFloat(el.style.top)")>80
 d.keyboard.press('Escape');d.mouse.up();state('ready')
 d.mouse.click(*target(0,.59));check();assert stored()['shots'][0]['score']==20
 d.mouse.move(*target(0,0));d.mouse.down()
 d.wait_for_selector('#game[data-close] #detail')
 assert d.locator('#ring').inner_text()=='20 区 · 单倍'
 d.wait_for_timeout(300)
 d.screenshot(path='/tmp/'+backend+'-zoomWide.jpg',quality=92)
 d.mouse.up()
 tap('#records');assert d.locator('.record').count()==5;tap('#close')
 tap('#players');d.get_by_text('2 人',exact=True).tap();d.get_by_text('3 轮',exact=True).tap()
 d.get_by_text('快速',exact=True).tap();tap('#foot .gold')
 state('ready');assert stored()['config']['count']==2 and stored()['config']['rounds']==3
 tap('#music');assert not stored()['music'] and stored()['sound']
 tap('#sound');assert not stored()['sound']
 tap('#music');assert stored()['music'] and not stored()['sound']
 tap('#guide');assert backend in d.locator('#content').inner_text()
 tap('#close')
 assert stored()['config']['matchSpeed']==2
 tap('#random');state('ready')
 d.screenshot(path='/tmp/'+backend+'-random.jpg',quality=93)
 tap('#throw');check()
 assert stored()['config']['speed']==1 and stored()['shots'][0]['dist']>.23
 assert not errors,errors
 d.close()
if __name__=='__main__':
 with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=out)) as srv,sync_playwright() as pw:
  Thread(target=srv.serve_forever,daemon=True).start()
  browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-gpu-watchdog'])
  for backend in ['WebGPU','WebGL2']:
   match(browser,'http://127.0.0.1:'+str(srv.server_port)+'/'+('?backend=webgl2' if backend=='WebGL2' else ''),backend)
  browser.close()
 print('PASS spectator anticipation, arm raise, audio mixing controls, dual renderer, touch, mouse, settings, results, save and match')
