"""Run lessons through the real book and fishing controls, no inventory edits."""
from reference import *

def test(gl):
    d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    errors=[]
    d.on('pageerror',lambda e:errors.append(str(e)))
    d.set_default_timeout(6500)
    js=d.evaluate
    d.goto(f'http://127.0.0.1:{server.server_port}/?inspect&learn=1'+('&backend=webgl2' if gl else ''))
    d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
    assert not errors and js('!!wv.renderer.isWebGPU')!=gl,(errors,d.locator('#problem').text_content()[:160])
    def tap(sel):
        d.locator(sel).first.tap()
    def shot(k):
        assert not errors,errors
        if not gl and k in q['release']['economy']:Image.open(io.BytesIO(d.screenshot())).convert('RGB').save(root/'views'/('guild-'+k+'-'+q['version'].replace('.','')+'.webp'),quality=94)
    def state():
        return js('[wv.purse.coins,wv.purse.casts,wv.purse.dace,wv.purse.bait,wv.purse.trophies,wv.purse.maxdace,wv.purse.released]')
    before=state()
    shot('learn')
    tap('.lessonGrid button')
    # Mobile: no OS voice, one failed download, then a real clip with music.
    js("""()=>{
      Object.defineProperty(window,'speechSynthesis',{value:undefined,configurable:true});
      window.windvaleLessons={};
      if(!wv.sound.enabled.music)document.querySelector('#music').click();
      const play=AudioBufferSourceNode.prototype.start;
      window.clips=[];
      AudioBufferSourceNode.prototype.start=function(...args){
        if(!this.loop&&this.buffer?.duration>2){
          const a=this.context.createAnalyser();this.connect(a);
          window.clips.push({node:this,meter:a});
          this.addEventListener('ended',()=>window.clips.find(c=>c.node===this).done=true)
        }
        return play.apply(this,args)
      };
    }""")
    tap('.chalk button')
    assert '金边' in d.locator('#bookNote').inner_text()
    js("delete window.windvaleLessons")
    tap('.chalk button')
    d.wait_for_function("""()=>{const a=clips.at(-1)?.meter;if(!a)return false;
      const v=new Float32Array(1024);a.getFloatTimeDomainData(v);return v.some(n=>Math.abs(n)>.01)}""",timeout=16000)
    js("wv.sound.song.pause()")
    d.wait_for_function("clips.at(-1).done&&!wv.sound.song.paused&&wv.sound.context.state==='running'",timeout=12000)
    tap('.chalk button')
    d.wait_for_function('clips.length>=2')
    tap('#muteLesson')
    d.wait_for_function("clips.at(-1).done&&!wv.sound.song.paused")
    js("""()=>{
      window.windvaleLessons={};
      Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
        getVoices:()=>[],speak(){wv.sound.song.pause()},cancel(){window.cancelled=true}
      }})
    }""")
    tap('.chalk button')
    d.wait_for_function("window.cancelled&&!wv.sound.song.paused",timeout=9000)
    js("delete window.windvaleLessons;delete window.speechSynthesis")
    print('PASS Mandarin, replay, stop, stalled speech and music recovery',gl,flush=True)
    tap('#entries .showMe')
    js('wv.frame(.04)')
    assert js('wv.trip.practice')
    tap('#action')
    js('wv.advance(4);wv.frame(.04)')
    shot('cast')
    tap('#action')
    js('wv.frame(.09)')
    assert js('wv.trip.phase===2&&document.querySelector("#action").hidden')
    shot('bite')
    js('wv.advance(14);wv.frame(.04)')
    assert js('wv.trip.phase===3')
    tap('#action')
    js('wv.advance(12)')
    for _ in range(2):tap('#action')
    js('wv.frame(.08)')
    assert js('wv.trip.lesson===6')
    shot('pull')
    tap('#extra')
    for _ in range(3):tap('#action')
    js('wv.frame(.04)')
    assert state()==before and js('wv.trip.lesson===8&&wv.purse.studyStars===1')
    shot('win')
    tap('#action')
    assert js('wv.trip.id===2&&wv.trip.phase===0')
    assert js('!wv.trip.practice&&!document.querySelector("#coach").hidden')
    tap('#action')
    js('wv.advance(.34)')
    tap('#action');tap('#action')
    assert '太早' in d.locator('#sayHint').inner_text()
    tap('#skipHint')
    before=state()
    tap('#teachFish')
    tap('#entries .showMe')
    tap('#skipHint')
    assert js('!wv.trip&&document.querySelector("#coach").hidden')
    tap('#bag');tap('#teach')
    print('PASS practice',gl,flush=True)
    assert js("""()=>{
      const root=document.querySelector('#entries');
      const buttons=sel=>[...root.querySelectorAll(sel)];
      for(let g=0;g<4;g++){
        buttons('.satTabs button')[g].click();
        const n=buttons('.lessonGrid button').length;
        for(let i=g?0:1;i<n;i++){
          buttons('.lessonGrid button')[i].click();
          const stars=()=>wv.purse.studyStars+wv.purse.studyMore;const before=stars();
          buttons('.lessonGrid button:not(.showMe)')[0].click();
          if(before!==stars()||!document.querySelector('#bookNote').textContent)return false;
          for(let j=0;j<6&&buttons('.lessonGrid .showMe').length;j++)buttons('.lessonGrid .showMe')[0].click();
          if(before===stars())return false;
          buttons('button').find(b=>b.textContent.includes('全部课程')).click();
        }
      }
      return wv.purse.studyStars===2**31-1&&wv.purse.studyMore===65535
    }""")
    assert state()==before and not errors,errors
    d.reload();d.wait_for_function('window.wv',timeout=90000)
    assert js('wv.purse.studyStars===2**31-1&&wv.purse.studyMore===65535')
    for label in ['面包房','水帘秘径','花朵寻宝','树海暗河']:
        tap('#entries .satTabs button:has-text("去探险")')
        tap('.lessonGrid button:has-text("'+label+'")')
        for _ in range(2):tap('.lessonGrid .showMe')
        tap('#entries .showMe')
        js('wv.frame(.04)')
        assert d.locator('#coach').is_visible(),label
        tap('#skipHint');tap('#bag');tap('#teach')
    tap('.lessonGrid button:has-text("石头藏宝图")')
    for _ in range(3):tap('.lessonGrid .showMe')
    tap('#entries .showMe')
    tap('#entries .showMe')
    js('wv.frame(.04)')
    assert js('wv.trip.points&&document.querySelector("#pad").classList.contains("showMe")')
    shot('stone')
    d.set_viewport_size({'width':852,'height':393})
    tap('#skipHint')
    assert js('!!wv.trip&&document.querySelector("#coach").hidden')
    assert not errors,errors
    tap('#bag');tap('#teach')
    tap('.lessonGrid button:has-text("采果子")')
    tap('.lessonGrid .showMe')
    assert '2 / 3' in d.locator('.chalk').text_content()
    assert js('wv.trip.points.length===4')
    print('PASS all lessons',gl,flush=True)
    d.close()

with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:test(gl)
    browser.close()
