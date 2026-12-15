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
        p.goto(f'http://127.0.0.1:{server.server_port}/?backend={backend}')
        p.wait_for_selector('[data-backend="'+backend+'"]',state="attached",timeout=60000)
        def capture(name):
            p.screenshot(timeout=60000,path=f'/tmp/{backend}-{name}.png')
        capture('home')
        print(p.locator('body').get_attribute('data-stats'),flush=True)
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
        if 'shots' not in sys.argv and 'faces' not in sys.argv:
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
                p.reload()
                p.wait_for_selector('[data-backend="'+backend+'"]',state="attached",timeout=60000)
                assert '小红豆' in p.locator('#cat').inner_text()
                assert '1 / 12' in p.locator('#album').inner_text()
                assert '0 / 9' in p.locator('#faceCount').text_content()
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert "0.2.0" in p.locator("body").get_attribute("data-version")
        assert not errors, errors
        p.close()
    b.close()
