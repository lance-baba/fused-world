"""Compare sky and vegetation in the two production renderers."""
from reference import *

tag=q['version'].replace('.','')
def shot(key,js=''):
    uri=d.evaluate('()=>{'+js+';wv.frame(.04);return wv.renderer.domElement.toDataURL()}')
    im=Image.open(io.BytesIO(base64.b64decode(uri.split(',')[1]))).convert('RGB')
    assert min(ImageStat.Stat(im).stddev)>8
    if gpu:im.save(root/'views'/f'guild-{key}-{tag}.webp',quality=94)
    return im

def blue(im):
    r,g,b=ImageStat.Stat(im.crop((0,0,393,230))).mean
    return b-r

with tempfile.TemporaryDirectory() as tmp,sync_playwright() as p:
    with zipfile.ZipFile(root/(name+'.zip')) as z:
        Path(tmp,'before.html').write_bytes(z.read(name+'.html'))
    Path(tmp,'after.html').write_bytes((root/'index.html').read_bytes())
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=tmp)) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
        for gpu in [True,False]:
            for k in ['before','after']:
                d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
                d.on('pageerror',lambda e:print(str(e)[:200]))
                d.goto(f'http://127.0.0.1:{server.server_port}/{k}.html?inspect'+('' if gpu else '&backend=webgl2'))
                d.wait_for_function('window.wv',timeout=90000)
                assert d.evaluate('!!wv.renderer.isWebGPU')==gpu
                im=shot(k)
                print(k,gpu,blue(im),flush=True)
                if k=='before':
                    old=blue(im)
                    d.close()
            assert blue(im)>old+3
            d.evaluate(shots['slope'])
            for i,k in enumerate(['spring','summer','fall','winter']):
                im=shot(k,f'wv.purse.townTick={7200*i};wv.world.climate.update(20,1)')
                assert d.evaluate('wv.uniforms.yearTint.value.toArray()')[i]>.99
                if i:
                    diff=max(ImageStat.Stat(ImageChops.difference(last,im)).mean)
                    print(k,diff,flush=True)
                    assert diff>2
                last=im
            fog=shot('fog','wv.purse.townTick=0;document.querySelector("#fog").click();wv.world.climate.update(20,1)')
            dusk=shot('dusk','document.querySelector("#clear").click();document.querySelector("#dusk").click();wv.world.climate.update(20,1);wv.frame(2)')
            print('fog dusk',blue(fog),blue(dusk))
            assert blue(fog)<blue(im) and blue(dusk)<0
            assert not d.locator('#problem').text_content()
            d.close()
        browser.close()
        server.shutdown()
