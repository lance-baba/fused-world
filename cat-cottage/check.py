"""Local visual and interaction smoke tests. Run after npm run build."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import sys, shutil, json
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]/"docs/cat-cottage"
assert (root/'index.html').exists(), "missing game"
server = ThreadingHTTPServer(('127.0.0.1',0), partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-gpu-watchdog'])
    for backend,w,h in [('webgl2',960,600), ('webgpu',393,852)]:
        if set(sys.argv) & {'webgl2','webgpu'} and backend not in sys.argv: continue
        p=b.new_page(viewport={'width':w,'height':h},has_touch=True)
        errors=[]
        p.on('pageerror',lambda e: (print(e,flush=True),errors.append(str(e))))
        p.on('console',lambda m:print(m.text[:400],flush=True) )
        p.goto(f'http://127.0.0.1:{server.server_port}/?backend={backend}'+('&village=1' if 'street' in sys.argv else '&roam=1' if set(sys.argv) & {'loft','village','friends'} else '&roam=1' if 'direct' in sys.argv else '&roam=0'))
        p.wait_for_selector('[data-backend="'+backend+'"]',state="attached",timeout=60000)
        def capture(name):
            p.screenshot(timeout=60000,path=f'/tmp/{backend}-{name}.png')
        if 'friends' in sys.argv:
            p.set_default_timeout(160000)
            def expect(attr,value):
                p.locator(f'body[data-{attr}="{value}"]').wait_for(state='attached')
                print(backend,attr,value,flush=True)
            def tap(key):
                p.locator('#'+key).tap()
            expect('company','3')
            capture('arrival')
            for game in ['chase','lick','nap','apart']:
                tap('pack')
                assert p.evaluate("""()=>[...document.querySelectorAll('#places button,#friends button')].every(b=>{
                  const r=b.getBoundingClientRect()
                  return r.width>0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight
                })""")
                if game=='chase':capture('pack')
                p.locator(f'#friends [data-game="{game}"]').tap()
                expect('game',game if game!='apart' else 'free')
                if game!='apart':capture(game)
                if game=='lick':
                    tap('where')
                    p.locator('#species [data-breed="persian-cat"]').tap()
                    expect('breed','persian-cat')
                    expect('game','lick')
            for count in ('1','3'):
                tap('pack')
                tap('toggleCats')
                expect('company',count)
            tap('village')
            expect('view','map')
            tap('meadow')
            expect('view','yard')
            p.wait_for_function("['walk','trot'].includes(document.body.dataset.deer)")
            capture('yard')
            for key,attr in [('roe-fawn','deer'),('brown-hare','hare')]:
                tap(key)
                expect('view',key)
                p.wait_for_function("attr=>['walk','trot','bound','run'].includes(document.body.dataset[attr])",arg=attr)
                capture(key)
                tap('bell')
                expect(attr,'alert')
            p.keyboard.press("Escape")
            expect('view','map')
            p.keyboard.press("Escape")
            expect('view','roam')
            expect('company','3')
            assert not errors,errors
            p.close()
            continue
        if 'street' in sys.argv:
            p.set_default_timeout(90000)
            def visible(view):
                p.locator(f'body[data-view="{view}"]').wait_for(state="attached")
            visible("map")
            capture("village")
            p.locator("#street").tap()
            visible("street")
            p.wait_for_function('performance.getEntriesByType("resource").some(r=>r.name.endsWith("roe-fawn.glb"))')
            p.keyboard.down("w")
            p.evaluate("async()=>{for(let i=0;i<3;i++)await new Promise(r=>requestAnimationFrame(r))}")
            p.keyboard.up("w")
            capture("street")
            p.locator("#gate").tap()
            visible("yard")
            capture("yard")
            for key in ("roe-fawn","brown-hare"):
                p.locator("#"+key).tap()
                p.locator("#bell").tap()
                p.evaluate("async()=>{for(let i=0;i<3;i++)await new Promise(r=>requestAnimationFrame(r))}")
                capture(key)
            p.keyboard.press("Escape")
            visible("map")
            p.keyboard.press("Escape")
            visible("roam")
            assert not errors,errors
            continue
        if 'village' in sys.argv:
            p.set_default_timeout(100000)
            def tap(id):
                p.locator('#'+id).tap()
            def see(k,v):
                p.locator(f'body[data-{k}="{v}"]').wait_for(state='attached')
            see('breed','domestic-cat')
            tap('village')
            see('view','map')
            capture('village')
            with p.expect_response(lambda r:'brown-hare.glb' in r.url):
                tap('meadow')
            see('view','yard')
            p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))')
            capture('yard')
            def in_bounds():
                assert p.evaluate('''()=>[...document.querySelectorAll("#orchard button")].every(b=>{const r=b.getBoundingClientRect();return !r.width||r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})''')
            in_bounds()
            for key in ('roe-fawn','brown-hare'):
                tap(key)
                see('view',key)
                tap('bell')
                capture(key)
            tap('map')
            in_bounds()
            tap('street')
            see('view','street')
            p.keyboard.down('w')
            p.evaluate('async()=>{for(let i=0;i<3;i++)await new Promise(r=>requestAnimationFrame(r))}')
            p.keyboard.up('w')
            capture('street')
            tap('returnMap')
            tap('estate')
            see('view','roam')
            capture('life')
            for key,state in [('sofa','沙发洗脸'),('tree','猫树 2 层'),('table','钻桌底'),('sun','晒太阳')]:
                tap('outing')
                p.locator('[data-stop='+key+']').tap()
                see('state',state)
                if key=='table':
                    p.evaluate('async()=>{for(let i=0;i<5;i++)await new Promise(r=>requestAnimationFrame(r))}')
                capture(key)
                print(key,'OK',flush=True)
            assert not errors,errors
            continue
        if 'loft' in sys.argv:
            p.set_default_timeout(75000)
            def expect(attr, value):
                p.wait_for_selector(f'body[data-{attr}="{value}"]',state='attached')
            def tap(id):
                p.locator('#'+id).tap()
                print(id,p.locator('body').get_attribute('data-activity'),p.locator('body').get_attribute('data-motion'),flush=True)
            expect('breed','domestic-cat')
            expect('view','roam')
            capture('arrival')
            tap('wideRoom')
            expect('wide','true')
            capture('overview')
            tap('wideRoom')
            for key in ['kitten','persian-cat','siamese-cat','norwegian-forest-cat']:
                tap('where')
                p.locator(f'#species button[data-breed="{key}"]').tap()
                expect('breed',key)
            tap('groom')
            expect('activity','groom')
            capture('groom')
            tap('sleep')
            expect('activity','sleep')
            tap('capture')
            p.get_by_text('已收进猫册',exact=False).wait_for()
            tap('where')
            p.get_by_text('客厅猫册 · 已拍 1/5',exact=True).wait_for()
            capture('breeds')
            p.reload()
            expect('breed','norwegian-forest-cat')
            tap('where')
            p.get_by_text('客厅猫册 · 已拍 1/5',exact=True).wait_for()
            assert not errors,errors
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
            p.close()
            continue
        if 'direct' in sys.argv:
            p.set_default_timeout(75000)
            p.wait_for_selector('[data-view="roam"][data-follow="true"]',state="attached")
            p.locator('#dash').tap()
            p.wait_for_selector('[data-motion="run"]',state='attached')
            p.locator('#callCat').tap()
            p.wait_for_selector('[data-follow="false"]',state="attached")
            p.wait_for_selector('[data-motion="rest"]',state='attached')
            capture('call')
            p.keyboard.press('Escape')
            p.wait_for_selector('[data-view="room"]',state="attached")
            assert not errors, errors
            p.close()
            continue
        if 'closeup' not in sys.argv: capture('home')
        stats=p.locator('body').get_attribute('data-stats')
        print(stats,flush=True)
        draws,_,triangles,_=stats.split()
        assert int(draws)<=150 and int(triangles)<=180000,stats
        if 'walk' in sys.argv:
            p.set_default_timeout(75000)
            def control(name):
                p.get_by_role('button',name=name,exact=True).first.tap()
            control('跟猫散步')
            p.wait_for_selector('[data-view="roam"][data-follow="true"]',state="attached")
            assert p.locator('body').get_attribute('data-breed')=='domestic-cat'
            capture('gallery')
            if backend=='webgl2':
                p.keyboard.down('w')
                p.wait_for_selector('[data-follow="false"]',state="attached")
                p.keyboard.up('w')
            else:
                pad=p.locator('#joystick').bounding_box()
                px=pad['x']+pad['width']/2
                py=pad['y']+pad['height']/2
                p.mouse.move(px,py)
                p.mouse.down()
                p.mouse.move(px,py-32)
                p.wait_for_selector('[data-follow="false"]',state="attached")
                p.mouse.up()
            p.mouse.move(w/2,h/2)
            p.mouse.down()
            p.mouse.move(w*.35,h*.56,steps=2)
            p.mouse.up()
            capture('manual')
            control('跟上猫')
            control('跳上榻')
            p.wait_for_selector('[data-motion="perch"]',state="attached")
            capture('perch')
            control('散步拍照')
            p.get_by_text('已收进猫册',exact=False).wait_for()
            control('回小屋')
            p.wait_for_selector('[data-view="room"]',state="attached")
            control('设置')
            with p.expect_download() as download:
                control('导出存档')
            save=json.loads(download.value.path().read_text())
            assert len(save['shots'])==1 and save['shots'][0].startswith('data:image/')
            assert not errors,errors
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
            p.close()
            continue
        if 'closeup' in sys.argv:
            p.set_default_timeout(70000)
            def tap_action(name):
                p.get_by_role('button',name=name,exact=True).first.tap()
                p.wait_for_selector('[data-playing="no"]',state='attached')
            tap_action('猫咪伙伴')
            p.locator('[data-do=choose2]').tap()
            p.wait_for_selector('[data-playing="no"]',state='attached')
            tap_action('摸摸')
            tap_action('挠脸颊')
            tap_action('看全身')
            tap_action('挠下巴')
            capture('seated')
            tap_action('看近景')
            assert p.locator('#faceCount').inner_text()=='2 / 9'
            tap_action('表情手帐')
            pic=p.locator('[data-do="face-2-cheek"] img')
            assert pic.evaluate('im=>im.naturalHeight===320')
            pic.scroll_into_view_if_needed()
            capture('chestnut')
            tap_action('关闭')
            tap_action('设置')
            with p.expect_download() as download:
                tap_action('导出存档')
            save=json.loads(download.value.path().read_text())
            save['names'][2]='不应写入'
            with p.expect_file_chooser() as request:
                tap_action('导入存档')
            request.value.set_files({'name':'backup.json','mimeType':'application/json','buffer':json.dumps(save).encode()})
            # Abort a real transaction in the isolated test profile.
            p.evaluate("""()=>{
              const original=IDBObjectStore.prototype.put
              IDBObjectStore.prototype.put=function(...args){
                const result=original.apply(this,args)
                IDBObjectStore.prototype.put=original
                this.transaction.abort()
                return result
              }
            }""")
            tap_action('确认替换')
            p.get_by_text('未能导入',exact=False).first.wait_for()
            assert '栗子' in p.locator('#cat').inner_text()
            p.reload()
            p.wait_for_selector('[data-backend="'+backend+'"]',state='attached')
            assert '栗子' in p.locator('#cat').inner_text()
            assert '2 / 9' in p.locator('#faceCount').text_content()
        if 'faces' in sys.argv or 'full' in sys.argv:
            p.set_default_timeout(70000)
            def tap2(name):
                p.get_by_role('button',name=name,exact=True).first.tap()
            def wait_pose():
                p.wait_for_selector('[data-playing="no"]',state='attached')
            tap2('摸摸')
            wait_pose()
            capture('portrait')
            tap2('点鼻尖')
            wait_pose()
            tap2('挠脸颊')
            wait_pose()
            tap2('表情手帐')
            capture('faces')
            assert p.locator('.stickers img').count()==3
            tap2("伸舌头了")
            wait_pose()
            assert p.locator('#faceCount').inner_text()=='3 / 9'

            tap2("回小屋")
        if not set(sys.argv) & {'shots','faces','closeup'}:
            p.set_default_timeout(45000)
            def tap(name):
                p.get_by_role('button',name=name,exact=True).first.tap(timeout=70000)
            def idle():
                p.wait_for_selector('[data-playing="no"]',state="attached",timeout=70000)
            tap('陪玩')
            tap('高抛羽毛')
            idle()
            tap('猫册')
            tap('刚才要干嘛')
            assert '先洗个脸' in p.locator('body').inner_text()
            capture('book')
            assert p.locator('h2 button').bounding_box()['width'] <= 46
            p.reload()
            p.wait_for_selector('[data-backend="'+backend+'"]',state="attached",timeout=60000)
            assert '1 / 12' in p.locator('body').inner_text()
            tap('拍照')
            tap('按下快门')
            p.wait_for_selector('#panel img')
            assert p.locator('#panel img').evaluate('im=>im.naturalWidth>100')
            tap('关闭')
            if backend=='webgpu':
                tap('猫咪伙伴')
                p.locator('[data-do=choose1]').tap()
                idle()
                tap('布置')
                tap('双坐垫')
                idle()
                tap('猫册')
                tap('再给你一次')
                capture('pair')
            if 'full' in sys.argv and backend=='webgl2':
                tap('陪玩')
                tap('小鱼饼干')
                idle()
                assert '嘴里' in p.locator('#tip').inner_text()
                p.mouse.move(610,417)
                p.mouse.down()
                p.mouse.move(378,433,steps=4)
                p.mouse.up()
                idle()
                assert '一爪按住' in p.locator('#tip').inner_text()
                tap('设置')
                with p.expect_download() as download:
                    tap('导出存档')
                save=json.loads(download.value.path().read_text())
                assert len(save.pop('portraits'))==3 and len(save['shots'])==1
                save.pop('expressions')
                save['names'][0]='小红豆'
                def upload():
                    with p.expect_file_chooser() as request:
                        tap('导入存档')
                    request.value.set_files({'name':'old.json','mimeType':'application/json','buffer':json.dumps(save).encode()})
                upload()
                tap('取消')
                assert '年糕' in p.locator('#cat').inner_text()
                upload()
                tap('确认替换')
                p.wait_for_selector('#panel',state='hidden')
                assert '小红豆' in p.locator('#cat').inner_text()
                p.reload()
                p.wait_for_selector('[data-backend="'+backend+'"]',state="attached",timeout=60000)
                assert '小红豆' in p.locator('#cat').inner_text()
                assert '1 / 12' in p.locator('#album').inner_text()
                assert '0 / 9' in p.locator('#faceCount').text_content()
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert "0.8.0" in p.locator("body").get_attribute("data-version")
        assert not errors, errors
        p.close()
    b.close()
