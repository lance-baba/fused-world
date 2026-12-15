"""Compare unaffected routes in the same browser against a versioned game ZIP."""
import base64, io, sys, json, os, tempfile, zipfile
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

here=Path(__file__).resolve().parent
root=here.parent/'docs/windvale'
q=json.loads((here/'quality.json').read_text())
ref=q['reference']
name='windvale-'+ref['version']
flags=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
       '--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-gpu-watchdog']
shots={
    'opening':'',
    'slope':'wv.orbit(1.7,.12)',
    'market':'{const p=wv.world.people[0];wv.place({x:p.x,z:p.z-.86});wv.orbit(0,.06)}',
    'reeds':'wv.place({x:11,z:3.5});wv.orbit(1.45,.18)',
    'water':'wv.place({x:4,z:-31.6});wv.orbit(0,.16)',
    'west':'wv.place({x:-113,z:35.4});wv.orbit(Math.PI/2,.084)',
    'canopy':'wv.place({x:-9,z:48.4});wv.orbit(2.42,.1)',
    'return':'wv.place({x:0,z:50.4});wv.orbit(0,.091)',
    'rain':'wv.place({x:0,z:50.4});wv.orbit(.25,.16);document.getElementById("rain").click();wv.world.climate.update(6,1)'
}
def capture(browser,url,mode="default"):
    page=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    page.goto(url+'?inspect'+('&backend=webgl2' if mode=='gl' else '&palette=classic' if mode=='classic' else ''))
    page.wait_for_function('window.wv',timeout=90000)
    assert page.evaluate('!!wv.renderer.isWebGPU')==(mode!='gl')
    if mode=='fine':page.evaluate('wv.renderer.fine=true')
    if mode=='double':page.evaluate('wv.renderer.setPixelRatio(2);wv.renderer.setSize(393,852)')
    images={}
    for key,prepare in shots.items():
        uri=page.evaluate('()=>{'+prepare+';wv.frame(.04);return wv.renderer.domElement.toDataURL()}')
        im=Image.open(io.BytesIO(base64.b64decode(uri.split(',')[1]))).convert('RGB')
        assert min(ImageStat.Stat(im).stddev)>8,key+' empty'
        images[key]=im
        if key=='slope' and mode not in ('default','classic'):break
    page.close()
    return images

def motion(browser,url):
    """Compare camera motion against the same animated scene at twice the dimensions."""
    import numpy as np
    frames={}
    for mode in ('raw','fine','camera','taa','double'):
        page=browser.new_page(viewport={'width':320,'height':518},has_touch=True)
        page.goto(url+'?inspect'+('&taa=1' if mode in ('taa','camera') else ''))
        page.wait_for_function('window.wv',timeout=90000)
        if mode=='double':page.evaluate('wv.renderer.setPixelRatio(2);wv.renderer.setSize(320,518)')
        if mode=='fine':page.evaluate('wv.renderer.fine=true')
        if mode=='camera':page.evaluate('wv.renderer.skipMotion=true')
        page.evaluate('wv.renderer.resetHistory()')
        page.keyboard.down('w')
        seq=[]
        for i in range(13):
            if i==8:page.keyboard.up('w')
            uri,age=page.evaluate("""i=>{
              wv.orbit(i*.0017,.091);wv.frame(1/30);
              return [wv.renderer.domElement.toDataURL(),wv.renderer.info.render.history]
            }""",i)
            assert age==(i+1 if mode in ('taa','camera') else 0)
            im=Image.open(io.BytesIO(base64.b64decode(uri.split(',')[1]))).convert('RGB')
            if mode=='double':im=im.resize((320,518),Image.Resampling.BOX)
            assert im.size==(320,518) and min(ImageStat.Stat(im).stddev)>8
            seq.append(np.asarray(im,dtype=np.float32))
        assert not page.locator('#problem').text_content()
        frames[mode]=np.stack(seq[2:])
        page.close()
    result={}
    for mode in ('raw','fine','camera','taa'):
        error=frames[mode]-frames['double']
        for key,area in [('frame',error),('hills',error[:,:204]),('grass',error[:,285:]),('hero',error[:,185:375,112:206])]:
            # Subtract reference motion before differencing frames. A moving
            # silhouette by itself is not a temporal defect.
            metrics=[round(float(np.mean(x*x)**.5),3) for x in [area,np.diff(area,axis=0)]]
            result.setdefault(key,{})[mode]=metrics
            print('motion',mode,key,metrics,flush=True)
    for region in result.values():
        assert all(a<b for a,b in zip(region['taa'],region['raw'])),region
    for key in ('frame','hero','grass'):
        region=result[key]
        assert region['taa'][1]<region['camera'][1],(key,region)
    return result

if __name__=='__main__':
  with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
    with zipfile.ZipFile(root/(name+'.zip')) as z:
        Path(tmp,'old.html').write_bytes(z.read(name+'.html'))
    Path(tmp,'new.html').write_bytes((root/'index.html').read_bytes())
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=tmp)) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        url=f'http://127.0.0.1:{server.server_port}/'
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
        old,new=[capture(browser,url+k+'.html') for k in ('old','new')]
        baseline=new
        if q['version']=='0.1.59':
            baseline=capture(browser,url+'new.html','classic')
            for k in shots:
                change=ImageStat.Stat(ImageChops.difference(old[k],new[k]))
                print(k,'seasonal MAE / RMS',round(max(change.mean),3),round(max(change.rms),3))
                assert max(change.mean)<50 and max(change.rms)<70
        if '--edges' in sys.argv:
            other=[capture(browser,url+'new.html',mode) for mode in ('gl','fine','double')]
            for k in ('opening','slope'):
                target=other[-1][k].resize((393,852),Image.Resampling.BOX)
                def score(frame):
                    delta=ImageChops.difference(target,frame[k]).crop((0,448,393,852))
                    return round(max(ImageStat.Stat(delta).rms),4)
                scores=list(map(score,[new,*other[:2]]))
                print(k,'grass RMS (WebGPU, GL, fine)',scores,flush=True)
                assert scores[2]<scores[0]
        if '--motion' in sys.argv:
            motion(browser,url+'new.html')
        browser.close()
        server.shutdown()
    failures=[]
    for key in shots:
        assert old[key].size==new[key].size
        delta=ImageChops.difference(old[key],baseline[key])
        err=ImageStat.Stat(delta)
        mae,rms=max(err.mean),max(err.rms)
        print(key,'max channel MAE / RMS', round(mae,4),round(rms,4))
        if mae>ref['mae'] or rms>ref['rms']:
            failures.append(key)
            for suffix,im in (('old',old[key]),('new',baseline[key]),('diff',delta)):
                im.save(Path(tempfile.gettempdir(),f'windvale-{key}-{suffix}.png'))
    assert not failures,('Review visual changes in temporary directory',failures)
