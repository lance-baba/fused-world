from playwright.sync_api import sync_playwright
import sys,time,base64,os
def test(browser,url,prefix,views):
    t=time.monotonic()
    page=browser.new_page(viewport={'width':int(os.getenv('W','448')),'height':int(os.getenv('H','280'))},device_scale_factor=1)
    page.set_default_timeout(180000)
    page.on('console',lambda m: print('%ds'%int(time.monotonic()-t),m.type,m.text[:700],flush=True) if m.type in ['warning','error'] else None)
    page.on('pageerror',lambda e:print('error',str(e)[:750],e.stack[:350],flush=True))
    page.add_init_script('''Object.defineProperty(window,'__fw',{configurable:true,set(v){
      Object.defineProperty(this,'__fw',{value:v,configurable:true});
      v.pause()
    }});''')
    page.goto(url,wait_until='domcontentloaded')
    page.wait_for_function("window.__fusedReady || document.querySelector('#failmsg')?.textContent")
    print('ready',round(time.monotonic()-t,2),page.evaluate("document.querySelector('#failmsg').textContent || [__fw.shadow.casterInfo(),__fw.island]"),flush=True)
    assert page.evaluate('!!window.__fusedReady')
    for view in views:
        print('start',view,flush=True)
        result=page.evaluate('''view=>{const fw=window.__fw;if(view==="port")fw.expansion.town(true);if(view==="west")fw.expansion.wide(true);fw.setView(view);fw.step();let r=fw.renderer;
          return [r.info.render.triangles, r.info.render.calls, r.domElement.toDataURL()] }''',view)
        print('view',view,round(time.monotonic()-t,2),result[:2],flush=True)
        open('/tmp/'+prefix+'-'+view+'.png','wb').write(base64.b64decode(result[2].split(',')[1]))
    page.close()
if __name__=='__main__':
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
        test(b,sys.argv[1],sys.argv[2],sys.argv[3:])
        b.close()
