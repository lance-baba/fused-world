"""Select checks by comparing actual inputs to the pinned release, never HEAD."""
import hashlib,json,lzma,re,sys,os,zipfile,subprocess,time
from pathlib import Path
import guard
here=Path(__file__).resolve().parent
root=here.parent
out=root/'docs/windvale'
q=json.loads((here/'quality.json').read_text())
ref=q['reference']
prev=ref['version']
ver=q['version']
tag=ver.replace('.','')
views=q['release'].get('panels',{})
coast=q['release'].get('encounters',{})
economy=q['release'].get('economy',{})
economyCheck=q['release'].get('economyCheck','economy-checks.py')
stamp=here/'__pycache__/verified.json'
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()

# Compare the untouched portions too: moving code across a boundary or adding
# another top-level declaration must not qualify for the dialog-only path.
windows={
 "adventure.js":("function label(id,value)", "let wetLens="),
 'voyage.js':('function again(text)', 'function marker('),
 'pack.js':('function equipment(line)',None),
 'companion.js':("const friendship=chapter(", 'function recallPet('),
 'parcel.js':("const stallsBook=chapter(", 'const guidedSupplies='),
 'shell.html':('<style>', '<div id="load">')}
def outside(name,text):
    if name=='adventure.js':
        for a,b in [('function drawMap(', 'function controls('),('  canvas.onwheel=', '  chat=p=>'),
                    ("    if(e.code==='Escape'&&paused)","    if(e.code==='KeyB'")]:
            before,body=text.split(a,1)
            text=before+b+body.split(b,1)[1]
    a,b=windows[name]
    before,body=text.split(a)
    if b:body,after=body.split(b)
    else:body,after=body.split('\n}',1)
    if name=='shell.html' and re.search(r'<script|\son\w+=',body,re.I):raise ValueError('non-markup panel')
    return before,after

def select(changed,old,new):
    if not changed:return 'smoke'
    if changed<=windows.keys() and all(outside(k,old[k])==outside(k,new[k]) for k in changed):
        # Dialog code can still change prices, inventory or world state.
        # Require a review of executable changes, not just region matching.
        reviewed=q['release'].get('reviewed',{})
        if all(hashlib.sha256(new[k].encode()).hexdigest()==reviewed.get(k) for k in changed):return 'panels'
    # These chapters share inventory and rewards. Run all journeys even
    # when only one chapter changed. Renderer or shared state goes wider.
    if changed<={'angling.js','garden.js','hearth.js','race.js','cache.js','companion.js','parcel.js','outpost.js','sunken.js'}:return 'journeys'
    return 'full'

# Cross-module contact points must be byte-identical to the prior version
# plus these exact insertions. No movement, quest or save code is in scope.
trace_hooks={
 'adventure.js':[
 ('bootMark.time=-1;', 'bootMark.time=-1;world?.traces.clear();'),
 ('      if(!s.depth&&!(was!==s.swimming&&s.swimming)){','      world.traces.step(s,stepKind,step,impact);\n      if(!s.depth&&!(was!==s.swimming&&s.swimming)){')],
 'snow.js':[
 ('const group=[],blocks=[];', 'const group=[],blocks=[],roots=[];'),
 ('      const bark=birch?', '      roots.push([x,z,h,!birch,y]);\n      const bark=birch?'),
 ('return {group,update(p,t){','return {group,roots,update(p,t){'),
 ('job=null;\n      for(const m of group)', 'job=null;roots.length=0;\n      for(const m of group)')],
 'valley.js':[
 ('const snow=snowPass(scene);\n  return {snow,', 'const snow=snowPass(scene),traces=groundTraces(scene,woods.roots,snow);\n  return {snow,traces,'),
 ('snow.update(p,t);delve.update', 'snow.update(p,t);traces.update(p,t);delve.update')],
 'details.js':[
 ('step(s,t,mix(.79,.62,sstepGL(.17,.66,s.motion)))','step(s,t,s.tumble?1.43:s.running?1.08:mix(.79,.62,sstepGL(.17,.66,s.motion)))'),
 ('const radius=scale*(.39+.34*weight),strength=weight*','const radius=scale*(.39+.34*weight),strength=min(1,weight)*')]
}

def isolated_traces(changed,old,new,reviewed):
    if not changed or changed-set(trace_hooks)-{'traces.js'}:return False
    if hashlib.sha256(new['traces.js'].encode()).hexdigest()!=reviewed.get('traces.js'):return False
    for path in changed-{'traces.js'}:
        text=old[path]
        for a,b in trace_hooks[path]:
            if text.count(a)!=1:return False
            text=text.replace(a,b)
        if new[path]!=text:return False
    return True

def plan():
    archive=out/f'source-{prev}.zip'
    oldPacks=['unverified history']
    try:
        if sha(archive)!=ref['source']:raise ValueError('reference source digest')
        with zipfile.ZipFile(archive) as z:
            old=guard.sources(z.read('windvale/sources.xz'))
            old.update({n:z.read(n).decode() for n in z.namelist() if n not in old and n!='windvale/sources.xz'})
        base=json.loads(old['windvale/quality.json'])
        if base['version']!=prev or any(base[k]!=q[k] for k in ('budget','frozen','standard')):raise ValueError('manifest')
        modules=q['modules']
        addition='encounters.js' if coast else None
        if economy:
            addition={'ecology-checks.py':'wildlife.js','trace-checks.py':'traces.js','stride-checks.py':'traveller.js','motion-checks.py':'snow.js','school-checks.py':'school.js','snow-checks.py':'snow.js','supper-checks.py':'supper.js','route-checks.py':'caravan.js','partner-checks.py':'partners.js','mist-checks.py':'outpost.js','catch-checks.py':'angling.js','home-checks.py':'cottage.js'}.get(economyCheck,'guild.js')
        if addition and all(m[0]!=addition for m in base['modules']):
            modules=[m for m in modules if m[0]!=addition]
        if modules!=base['modules']:raise ValueError('module order')
        if not (root/'.git').exists():raise ValueError('no repository')
        commit=ref['commit']
        def git(*args):
            return subprocess.check_output(['git',*args],cwd=root,text=True).splitlines()
        tracked=git('ls-tree','-r','--name-only',commit,'docs/windvale')
        history=[p for p in tracked if p.endswith('.zip')]
        if hashlib.sha256(subprocess.check_output(['git','show',commit+':'+str(archive.relative_to(root))],cwd=root)).hexdigest()!=ref['source']:
            raise ValueError('reference commit')
        dirty=set(git('diff','--name-only',commit,'--','windvale','tools/webgpu','src/sound.js',*history))
        dirty.update(git('ls-files','--others','--exclude-standard','--','windvale'))
        oldPacks=sorted(dirty.intersection(history))
        files={row[0] for row in q['modules']}|{'shell.html'}
        a={k:old.get('windvale/'+k,'') for k in files}
        b={k:(here/k).read_text() for k in files}
        changed={k for k in files if a[k]!=b[k]}
        # Only the packaging, presentation and runner changed in the migration.
        tools={'guard.py','pages.py','verify.py','README.md','HISTORY.md','STANDARD.md','quality.json','build.py','check.py','capture.py','journeys.py','encounter-checks.py','economy-checks.py','supper-checks.py'}
        tools.update({'route-checks.py','partner-checks.py','mist-checks.py','catch-checks.py','home-checks.py','season-checks.py','sky-checks.py','wild-checks.py','region-checks.py','land-checks.py','snow-checks.py','school-checks.py','motion-checks.py','stride-checks.py','trace-checks.py','ecology-checks.py','hands-checks.py','street-checks.py','nature-checks.py','tackle-checks.py','vista-checks.py','reports.py'})
        unknown=dirty-set(history)-{'windvale/'+k for k in files|tools}
        if unknown:raise ValueError('shared or unknown '+str(sorted(unknown)))
        for path in ('windvale/r170.min','src/sound.js','windvale/bank.json'):
            if old[path]!=(root/path).read_text():raise ValueError(path)
        def emitter(code):
            part=code.split('def compute_roots(')[1].split('readme=(here/')[0]
            part=re.sub(r'^def archive\(files\):\n(?:[ \t][^\n]*\n)+','',part,flags=re.M)
            # The reviewed compression-only change is decoded byte for byte
            # in pack_words. Everything outside the dictionary stays pinned.
            if economyCheck in ('street-checks.py','tackle-checks.py') and sha(here/'build.py')==q['release']['reviewed'].get('build.py'):
                part=re.sub(r'^def pack_words\(text,[^\n]+\n(?:[ \t][^\n]*\n)+','',part,flags=re.M)
            if economyCheck=='vista-checks.py' and sha(here/'build.py')==q['release']['reviewed'].get('build.py'):
                part=re.sub(r'^digits=bytes.*?(?=^html=)', '',part,flags=re.M|re.S)
            # guard.materials checks the decoded WGSL byte for byte.
            return re.sub(r'^def pack\(bank\):\n(?:[ \t][^\n]*\n)+','',part,flags=re.M)
        if emitter(old['windvale/build.py'])!=emitter((here/'build.py').read_text()):raise ValueError('emitter')
        scope=select(changed,a,b)
        reviewed=q['release'].get('reviewed',{})
        if coast:
            allowed={'encounters.js','adventure.js','roam.js','voyage.js'}
            intact=changed<=allowed and all(sha(here/k)==reviewed.get(k) for k in changed)
            scope='coast' if intact else 'full'
        if economy:
            allowed={'guild.js','village.js','roam.js','voyage.js','hearth.js','garden.js','angling.js'}
            if economyCheck=='supper-checks.py':allowed={'supper.js','hearth.js','voyage.js'}
            if economyCheck=='route-checks.py':allowed={'routes.js','caravan.js','roam.js','guild.js','parcel.js','voyage.js'}
            if economyCheck=='catch-checks.py':allowed={'angling.js','hearth.js','outpost.js'}
            if economyCheck=='mist-checks.py':allowed={'outpost.js','adventure.js'}
            if economyCheck=='partner-checks.py':allowed={'partners.js','companion.js','voyage.js','roam.js','angling.js','routes.js','adventure.js'}
            scope='economy' if changed<=allowed and all(sha(here/k)==reviewed.get(k) for k in changed) else 'full'
        if economyCheck=='trace-checks.py':
            scope='full'
            # Only the camera gallery, release metadata, selector and new
            # contact checks may accompany this isolated presentation layer.
            extras=dirty-{'windvale/'+k for k in changed|{'verify.py','pages.py','quality.json','README.md','STANDARD.md',economyCheck}}
            if not extras and isolated_traces(changed,a,b,reviewed):scope='traces'
        if economyCheck=='ecology-checks.py':
            scope='full'
            extras=dirty-{'windvale/'+k for k in changed|{'verify.py','pages.py','quality.json','README.md','STANDARD.md',economyCheck}}
            if not extras and changed and changed<={'wildlife.js','birds.js'} and all(hashlib.sha256(b[k].encode()).hexdigest()==reviewed.get(k) for k in changed):
                scope='ecology'
        if economyCheck=='hands-checks.py':
            scope='full'
            allowed={'village-life.js','traveller.js','adventure.js','hearth.js','parcel.js','pack.js','homestead.js','restoration.js','cache.js','companion.js','wildlife.js'}
            extras=dirty-{'windvale/'+k for k in changed|{'verify.py','pages.py','quality.json','README.md','STANDARD.md',economyCheck}}
            if not extras and changed==allowed and all(sha(here/k)==reviewed.get(k) for k in changed):
                scope='hands'
        if economyCheck=='street-checks.py':
            scope='full'
            allowed={'village.js','village-life.js','hospitality.js','traveller.js'}
            extras=dirty-{'windvale/'+k for k in changed|{'verify.py','pages.py','quality.json','README.md','STANDARD.md','build.py',economyCheck}}
            if not extras and changed==allowed and all(sha(here/k)==reviewed.get(k) for k in changed|{'build.py'}):
                scope='street'
        if economyCheck=='nature-checks.py':
            scope='full'
            allowed={'traces.js','grove.js','valley.js','details.js'}
            extras=dirty-{'windvale/'+k for k in changed|{'verify.py','pages.py','quality.json','README.md','HISTORY.md','STANDARD.md','build.py',economyCheck}}
            if not extras and changed==allowed and all(sha(here/k)==reviewed.get(k) for k in changed|{'build.py'}):
                scope='nature'
        if economyCheck=='stride-checks.py':
            scope='full'
            allowed={'traveller.js'}
            extras=dirty-{'windvale/'+k for k in changed|{'verify.py','pages.py','quality.json','README.md','STANDARD.md',economyCheck}}
            if not extras and changed==allowed and all(sha(here/k)==reviewed.get(k) for k in changed|{'build.py'}):
                scope='stride'
        if economyCheck=='tackle-checks.py':
            scope='full'
            allowed={'traveller.js','angling.js'}
            extras=dirty-{'windvale/'+k for k in changed|{'verify.py','pages.py','quality.json','README.md','HISTORY.md','build.py','STANDARD.md',economyCheck}}
            if not extras and changed==allowed and all(sha(here/k)==reviewed.get(k) for k in changed|{'build.py'}):
                scope='tackle'
        if economyCheck=='vista-checks.py':
            scope='full'
            allowed={'hamlet.js','birds.js','valley.js','cascades.js','shell.html'}
            extras=dirty-{'windvale/'+k for k in changed|{'verify.py','pages.py','quality.json','README.md','HISTORY.md','build.py','STANDARD.md',economyCheck}}
            if not extras and changed==allowed and all(sha(here/k)==reviewed.get(k) for k in changed|{'build.py'}):
                scope='vista'
        if oldPacks or not (views or coast or economy) or '--full' in sys.argv:scope='full'
        return scope,sorted(changed),oldPacks
    except (OSError,KeyError,IndexError,ValueError,subprocess.CalledProcessError,lzma.LZMAError,zipfile.BadZipFile) as e:
        return 'full',[str(e)],oldPacks

def signature():
    files=['index.html',f'compare-{tag}.html','standard.html',f'source-{ver}.zip',f'windvale-{ver}.zip']
    files+=[f'views/ui-{key}-{tag}.webp' for key in views]
    files+=[f'views/coast-{key}-{tag}.webp' for key in coast]
    files+=[f'views/guild-{key}-{tag}.webp' for key in economy]
    if q['release'].get('strideClip'):files.append(f'views/stride-{tag}.mp4')
    sig={f:sha(out/f) for f in files}
    for path in ('verify.py','reference.py','guard.py','build.py','quality.json',economyCheck,'journeys.py','check.py'):
        if (here/path).is_file():sig['test/'+path]=sha(here/path)
    return sig
def require_pass():
    result=json.loads(stamp.read_text())
    expected=list(plan())
    if result['plan'][0]=='full':expected[0]='full'
    guard.require(result['files']==signature() and result['plan']==expected,'Stale acceptance, run --check --affected')

def main(dry=False):
    start=time.monotonic()
    scope,changed,history=plan()
    print('Scope',scope,changed,'| history',history or 'unchanged',flush=True)
    tasks=['encounter-checks.py'] if coast else [economyCheck] if economy else []
    if scope=='economy':
        if economyCheck in ('route-checks.py','partner-checks.py','mist-checks.py','catch-checks.py'):tasks+=['check.py','journeys.py --touch']
        else:tasks.insert(0,'journeys.py --supper')
    if history or '--full' in sys.argv:tasks.append('journeys.py --archive')
    if scope=='full':tasks+=['check.py','reference.py --edges --motion']
    else:tasks+=['reference.py']
    if scope in ('full','journeys'):tasks+=['journeys.py --touch']
    print('Dual backend smoke + panel interactions + media +' if views else 'Media +',tasks,flush=True)
    if scope=='traces':
        print('Included: contacts, grass, trees, snow, shallow water, GPU/GL startup, touch, budgets, save integrity, nine views, media')
        print('Unchanged outside contact hooks: skipping check.py and journeys.py --touch. Use --full for all suites.')
    if scope=='ecology':
        print('Wildlife: herd, spring, play, brood, rain, dusk, scare and recovery, photo, budgets and nine views. Unchanged: skip general and economy suites.')
    if dry:return
    stamp.unlink(missing_ok=True)
    times={}
    def run(name,fn):
        t=time.monotonic();fn();times[name]=round(time.monotonic()-t,2)
        print('PASS',name,times[name],flush=True)
    if views:run('ui',ui)
    for cmd in tasks:
        run(cmd,lambda:subprocess.run([sys.executable,*cmd.split()],cwd=here,check=True))
    run('media',lambda:guard.media(q,out))
    result={'plan':[scope,changed,history],'files':signature(),'seconds':times,'elapsed':round(time.monotonic()-start,2)}
    stamp.parent.mkdir(exist_ok=True)
    stamp.write_text(json.dumps(result,ensure_ascii=False,indent=2))
    print('Acceptance seconds',result['elapsed'])

def ui():
    from functools import partial
    from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
    from threading import Thread
    from playwright.sync_api import sync_playwright
    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self,*args):pass
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(out))) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        url=f'http://127.0.0.1:{server.server_port}/'
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),
            args=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
                  '--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-gpu-watchdog'])
        for gl in (False,True):
            d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
            errors=[]
            d.on('pageerror',lambda e:errors.append(str(e)))
            d.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
            d.set_default_timeout(15000)
            js=d.evaluate
            def ready():
                d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
                assert js('!!window.wv&&!!wv.renderer.isWebGPU')==(not gl) and js('!!window.wv'),errors
            def layout():
                assert js("""()=>{const a=document.querySelector('#panel article');
                  return a.scrollWidth<=a.clientWidth+1&&a.getBoundingClientRect().bottom<=innerHeight+1}"""),d.viewport_size
            def snap(name):
                if name!='hud':layout()
                if not gl:
                    dest=out/'views'/f'ui-{name}-{tag}.webp'
                    dest.parent.mkdir(exist_ok=True)
                    subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-quality','94',str(dest)],check=True,input=d.screenshot())
            def tap(selector):d.locator(selector).tap()
            def choose(name):d.locator('#panel :is(#folio button,#entries button):visible',has_text=name).first.tap()
            d.goto(url+'?inspect'+('&backend=webgl2' if gl else ''),timeout=90000);ready()
            stats=js('wv.renderer.info.render')
            if not gl:stats['triangles']+=5*js('wv.renderer.grassCount()')
            for k in ('triangles','calls'):assert 0<stats[k]<=q['budget'][k],stats
            start=js('wv.s.z');d.keyboard.down('w');js('wv.advance(.4)');d.keyboard.up('w')
            assert js('wv.s.z')<start-.5
            assert d.locator('#hud .trailKey:visible').count()==2 and not d.locator('#goal').is_visible()
            snap('hud')
            tap('#bag');assert d.locator('.kit').is_visible()
            d.keyboard.press('Shift+Tab')
            assert js("document.querySelector('#panel').contains(document.activeElement)")
            d.keyboard.press('Escape');assert js("document.activeElement.id==='bag'")
            js("""localStorage.setItem('windvale-voyage',JSON.stringify({schema:1,coins:142,cabin:1,bond:4,along:1,
              lessons:3,talent:2,berry:5,wood:7,sand:9,wheat:2,q_berry:2,gem0:1}))""")
            d.reload();ready()
            tap('#quest');snap('atlas')
            tap('#map');tap('[data-show=taskView]');snap('tasks')
            assert d.locator('#trailName').inner_text()=='我的路标'
            tap('#close');js('wv.advance(.05)')
            assert js("document.getElementById('dest').textContent==='我的路标'")
            tap('#quest');tap('[data-show=taskView]');tap('#untrack')
            assert not d.locator('#trailStatus').is_visible()
            tap('[data-show=placeView]');assert d.locator('#ridge').is_visible()
            tap('#close');js('wv.advance(.05)')
            assert js("document.getElementById('dest').textContent!=='我的路标'")
            tap('#bag');snap('pack');tap('#settings')
            tap('#rain');assert d.locator('#rain').get_attribute('aria-pressed')=='true'
            tap('#clear');tap('[data-show=viewConfig]');snap('settings');tap('#pacing');assert '不限' in d.locator('#pacing').inner_text()
            tap('#pacing');tap('#pacing');tap('#close')
            tap('#bag');choose('旅记');snap('journal')
            for name,count in [('探索',2),('生活',5),('远行',3),('全部',10)]:
                choose(name);assert d.locator('.tile:visible').count()==count,name
            for i in range(10):
                d.locator('.tile').nth(i).tap();layout()
                assert d.locator('#entries button:visible').count()>=2
                choose('全部玩法')
            choose('生活');choose('风车村集市');snap('market')
            choose('买入 红果');assert js('wv.purse.berry===6&&wv.purse.coins===138')
            choose('寄售');choose('卖出 红果')
            assert js('wv.purse.berry===5&&wv.purse.coins===140&&wv.purse.q_berry===2')
            assert d.locator('.goods:visible',has_text='卖出 红果').count()==1
            assert js("document.activeElement.getAttribute('aria-label').includes('卖出 红果')")
            choose('全部玩法');assert d.locator('.tile:visible').count()==5
            choose('小杏');snap('pal')
            choose('回小院');assert js('!wv.purse.along')
            choose('一起出发');choose('本领');choose('认土');choose('镶嵌日珀')
            assert js('wv.purse.charms===1&&!wv.purse.gem0&&wv.purse.talent===1')
            choose('背包');choose('行装');choose('工坊');choose('制作藤编')
            assert js('wv.purse.crafted===1&&wv.purse.coins===136')
            d.reload();ready()
            assert js('wv.purse.coins===136&&wv.purse.crafted===1&&wv.purse.along&&wv.purse.charms===1')
            tap('#bag');choose('旅记');choose('追风者');choose('逐风 · 晴岬顺风')
            assert js("""()=>{
              const bounds=id=>document.getElementById(id).getBoundingClientRect();
              return wv.s.glide&&bounds('heading').bottom<=bounds('goal').top&&bounds('goal').bottom<=bounds('bite').top;
            }""")
            tap('#bag');choose('当前活动');choose('结束本次活动')
            assert not d.locator('#panel').is_visible()
            for w,h in [(320,568),(852,393)]:
                d.set_viewport_size({'width':w,'height':h})
                tap('#quest');layout();tap('[data-show=taskView]');layout()
                tap('#settings');tap('[data-show=infoConfig]');layout()
                choose('背包');choose('旅记');layout();choose('风车村集市');layout();choose('小杏');layout()
                tap('#close')
            assert not errors,errors
            print('PASS touch and persistence','WebGL2' if gl else 'WebGPU',flush=True)
            d.close()
        d=browser.new_page()
        for w,h in [(393,852),(852,393)]:
            d.set_viewport_size({'width':w,'height':h})
            for file in ('standard.html',f'compare-{tag}.html'):
                d.goto(url+file)
                assert d.evaluate('document.body.scrollWidth<=innerWidth&&Array.from(document.images).every(i=>i.naturalWidth===393&&i.naturalHeight===852)')
        browser.close();server.shutdown()
