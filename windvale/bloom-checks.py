from reference import *
def test(gl):
    d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    js=d.evaluate
    errors=[]
    d.on('pageerror',lambda e:errors.append(str(e)))
    d.add_init_script("""if(!localStorage.getItem('windvale-0.1-bells'))localStorage.setItem('windvale-0.1-bells',JSON.stringify({mask:0,echo:7}))""")
    d.goto(f'http://127.0.0.1:{server.server_port}/?inspect&wind=1'+('&backend=webgl2' if gl else ''))
    d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
    assert js('!!wv.renderer.isWebGPU')!=gl,errors
    assert js('wv.renderer.info.render.calls')<=q['budget']['calls']
    assert js('wv.renderer.info.render.triangles')+(0 if gl else 5*js('wv.renderer.grassCount()'))<=q['budget']['triangles']
    def shot(k):
        data=js('wv.frame(.035);wv.renderer.domElement.toDataURL()')
        im=Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB')
        assert min(ImageStat.Stat(im).stddev)>8 and not errors,errors
        if not gl:im.save(root/'views'/('guild-'+k+'-0176.webp'),quality=94)
    def tap(k):d.locator('#'+k).tap(timeout=5000)
    tap('jump')
    js('wv.advance(7);wv.steer(0,1);wv.advance(.4);wv.steer(0);wv.frame(.05)')
    assert js('wv.s.y===53&&!wv.save.bloom')
    shot('bell')
    coins=js('wv.purse.coins')
    tap('action')
    js('wv.advance(12.3);wv.orbit(.45,.46)')
    assert js('wv.save.bloom&&!wv.purse.blossom')
    shot('gust')
    js('wv.orbit(.39,.3);wv.steer(1);wv.advance(.6);wv.steer(0)')
    assert not js('wv.purse.blossom')
    js('wv.orbit(.02,.65);wv.steer(0,1);wv.advance(.21);wv.steer(0);wv.advance(1)')
    for i in range(6):js('wv.frame(.05)')
    shot('flower')
    def paid():assert js('wv.purse.blossom===1&&wv.purse.coins')==coins+8,js('[wv.purse,wv.s.x,wv.s.y,wv.s.z]')
    paid()
    d.reload()
    d.wait_for_function('window.wv')
    paid()
    tap('jump')
    js('wv.advance(7);wv.steer(0,1);wv.advance(.4);wv.steer(1);wv.advance(.6);wv.steer(0);wv.frame(.04)')
    assert js('wv.s.x> -43.6&&wv.save.bloom') and not errors,errors
    paid()
    d.close()
with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:test(gl)
    browser.close()
