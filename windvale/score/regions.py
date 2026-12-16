"""Exercise the real audio clock, with the independent effects bus off."""
from studio import *
with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    errors=[]
    d.on('pageerror',lambda e:errors.append(str(e)))
    url=f'http://127.0.0.1:{server.server_port}/'
    d.goto(url+'?inspect&backend=webgl2')
    d.wait_for_function('window.wv',timeout=90000)
    d.touchscreen.tap(170,420)
    d.wait_for_function('wv.sound.song?.currentTime>.2')
    js=d.evaluate
    js("""()=>{
      document.getElementById('effects').click();
      window.a=wv.sound;
      window.move=([x,z,n])=>{
        Object.assign(wv.s,{x,y:4,z});
        wv.uniforms.evening.value=n;
      };
      move([-53,-28,0]);
      setInterval(()=>a.listen(wv.s,wv.camera),85);
    }""")
    d.wait_for_timeout(1300)
    js('move([0,54,0])')
    d.wait_for_timeout(2200)
    assert js("a.song.key==='windward'&&!a.enabled.effects")
    for key,x,z,n in [('village',0,15,0),('snow',-16,-145,0),('pines',-53,-28,0),('tide',122,0,0),('ember',122,0,1),('moon',122,0,1),
                      ('dawn',0,54,0),('windward',0,54,0),('soar',0,54,0),
                      ('crown',-16,-200,0),('stars',-38,-68.8,0),('shower',0,54,0),
                      ('windward',-15,-54,0),('reed',-15,-54,0)]:
        js('window.old=a.song')
        js('''([key,x,z,n])=>{
          move([x,z,n]);
          wv.s.air=wv.s.glide=key==='soar';
          wv.s.y=key==='crown'?45:4;
          wv.uniforms.weather.value.x=key==='shower'?1:0;
        }''',[key,x,z,n])
        d.wait_for_function('key=>a.song.key===key',arg=key,timeout=45000)
        d.wait_for_timeout(1600)
        mix=js('[old.mix.gain.value,a.song.mix.gain.value,a.song.duration]')
        assert .02<mix[0]<.95 and .02<mix[1]<.95 and .98<sum(v*v for v in mix[:2])<1.02,mix
        d.wait_for_function('old.paused&&a.song.currentTime>3&&a.song.mix.gain.value>.99',timeout=6000)
        print('Fade',key,mix,flush=True)
    d.wait_for_function("a.song.key==='windward'",timeout=47000)
    print('Solo resolved without retrigger',flush=True)
    d.goto(url+'album-'+q['version'].replace('.','')+'.html')
    assert d.locator('button[data-track]').count()==13
    d.locator('button[data-track]').last.tap()
    d.wait_for_function("document.querySelector('audio').currentTime>.15")
    js("document.querySelector('audio').playbackRate=8")
    d.wait_for_function("document.querySelector('audio').src.endsWith('windward.mp3')&&document.querySelector('audio').currentTime>.1")
    assert js('document.documentElement.scrollWidth<=innerWidth') and not errors,errors
    browser.close()
