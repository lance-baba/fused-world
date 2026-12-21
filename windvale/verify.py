"""Select checks by comparing actual inputs to the pinned release, never HEAD."""
import hashlib,json,lzma,re,sys,os,zipfile,subprocess,time
from pathlib import Path
import guard,delivery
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

def only_decor(before,after):
    """Permit a focused run only inside the outdoor furniture section.
    Terrain, the shared buttons, farming and animal contacts live outside it.
    """
    boundary='// Half-metre anchors on the existing deck.'
    if any(src.count(boundary)!=1 for src in (before,after)):return False
    return before!=after and before.partition(boundary)[0]==after.partition(boundary)[0]

def plan():
    archive=out/f'source-{prev}.zip'
    oldPacks=['unverified history']
    try:
        if sha(archive)!=ref['source']:raise ValueError('reference source digest')
        with zipfile.ZipFile(archive) as z:
            old=guard.sources(z.read('windvale/sources.xz'))
            old.update({n:z.read(n).decode() for n in z.namelist() if n not in old and n!='windvale/sources.xz'})
        base=json.loads(old['windvale/quality.json'])
        if (prev,ver,base['budget']['source'],q['budget']['source'])==('0.1.114','0.1.115',510000,1000000):
            base['budget']['source']=1000000
        if base['version']!=prev or any(base[k]!=q[k] for k in ('budget','frozen','standard')):raise ValueError('manifest')
        modules=q['modules']
        addition='encounters.js' if coast else None
        if economy:
            addition={'guide-checks.py':'wayfinder.js','audio-checks.py':'soundscape.js','ecology-checks.py':'wildlife.js','trace-checks.py':'traces.js','stride-checks.py':'traveller.js','motion-checks.py':'snow.js','school-checks.py':'school.js','snow-checks.py':'snow.js','supper-checks.py':'supper.js','route-checks.py':'caravan.js','partner-checks.py':'partners.js','mist-checks.py':'outpost.js','catch-checks.py':'angling.js','home-checks.py':'cottage.js'}.get(economyCheck,'guild.js')
        if (prev,ver)==("0.1.126","0.1.136"):addition="sail.js"
        if (prev,ver)==('0.1.136','0.1.141'):addition='sanctum.js'
        if (prev,ver)==('0.1.141','1.0.0'):addition='realms.js'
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
        if a['shaders.js']==guard.shader_text(here):
            prior=subprocess.check_output(['git','show',commit+':windvale/shaders.js'],cwd=root,text=True)
            if prior==b['shaders.js']:a['shaders.js']=prior
        changed={k for k in files if a[k]!=b[k]}
        # Only the packaging, presentation and runner changed in the migration.
        tools={'reef-checks.py','guide-checks.py','score-checks.py','falls-checks.py','delivery.py','life-checks.py','ENGINE.md','bank.json','guard.py','pages.py','verify.py','README.md','HISTORY.md','STANDARD.md','quality.json','build.py','check.py','capture.py','journeys.py','encounter-checks.py','economy-checks.py','supper-checks.py'}
        tools.update({'score/pack.py','realm-checks.py','moon-checks.py','sail-checks.py','route-checks.py','partner-checks.py','mist-checks.py','catch-checks.py','home-checks.py','season-checks.py','sky-checks.py','wild-checks.py','region-checks.py','land-checks.py','snow-checks.py','school-checks.py','motion-checks.py','stride-checks.py','trace-checks.py','ecology-checks.py','hands-checks.py','street-checks.py','nature-checks.py','tackle-checks.py','vista-checks.py','chord-checks.py','bloom-checks.py','habitat-checks.py','orchard-checks.py','forage-checks.py','audio-checks.py','studio.py','reference.py','ui_checks.py','reports.py'})
        if economyCheck=='score-checks.py':
            tools.update({'score-checks.py','score/regions.py','score/moments.py','score/album.py','score/render.py','score/pack.py','score/fetch.py','score/Credits.md'})
        if economyCheck=='school-checks.py':tools.add('score/pack.py')
        unknown=dirty-set(history)-{'windvale/'+k for k in files|tools}
        if unknown:raise ValueError('shared or unknown '+str(sorted(unknown)))
        for path in ('windvale/r170.min','src/sound.js','windvale/bank.json'):
            if path=='src/sound.js' and path not in old and 'windvale/soundscape.js' in old:continue
            # Regional palettes use a branch in lucent only. All 38
            # earlier entries, including the outdoor materials, stay pinned.
            if path=='windvale/bank.json' and (prev,ver)==('0.1.141','1.0.0') and 'shaders.js' in changed:
                prior=list(json.loads(old[path]).items())
                current=list(json.loads((root/path).read_text()).items())
                if (len(prior)==len(current)==39 and prior[:-1]==current[:-1] and prior[-1]!=current[-1]
                    and sha(root/path)==q['release']['reviewed'].get('bank.json')):continue
            # One private program appended. Old shader bodies and indices must match.
            if path=='windvale/bank.json' and (prev,ver)==('0.1.136','0.1.141') and 'shaders.js' in changed:
                prior=list(json.loads(old[path]).items())
                current=list(json.loads((root/path).read_text()).items())
                if (len(prior)==38 and len(current)==39 and current[:-1]==prior
                    and sha(root/path)==q['release']['reviewed'].get('bank.json')):continue
            # The water and terrain shaders changed together. Require the reviewed
            # bank and the exact two-program diff. Both force a full gameplay run.
            if path=='windvale/bank.json' and (prev,ver)==('0.1.126','0.1.136') and 'shaders.js' in changed:
                prior=list(json.loads(old[path]).items())
                current=list(json.loads((root/path).read_text()).items())
                if (len(current)==len(prior)==38 and [i for i in range(38) if current[i]!=prior[i]]==[10,19]
                    and sha(root/path)==q['release']['reviewed'].get('bank.json')):continue
            if path=='windvale/bank.json' and economyCheck=='reef-checks.py':
                prior=list(json.loads(old[path]).items())
                current=list(json.loads((root/path).read_text()).items())
                if len(current)==len(prior)==36 and [i for i in range(36) if current[i]!=prior[i]]==[31]:continue
            if old[path]!=(root/path).read_text():raise ValueError(path)
        def emitter(code):
            part=code.split('def compute_roots(')[1].split('readme=(here/')[0]
            part=re.sub(r'^def archive\(files\):\n(?:[ \t][^\n]*\n)+','',part,flags=re.M)
            # The reviewed compression-only change is decoded byte for byte
            # in pack_words. Everything outside the dictionary stays pinned.
            if economyCheck in ('score-checks.py','street-checks.py','tackle-checks.py','forage-checks.py') and sha(here/'build.py')==q['release']['reviewed'].get('build.py'):
                part=re.sub(r'^def pack_words\(text,[^\n]+\n(?:[ \t][^\n]*\n)+','',part,flags=re.M)
            if economyCheck=='orchard-checks.py' and sha(here/'build.py')==q['release']['reviewed'].get('build.py'):
                part=part.replace("'--minify-syntax',","")
            if economyCheck=='falls-checks.py' and sha(here/'build.py')==q['release']['reviewed'].get('build.py'):
                # Only the dictionary input changes. Both decoders must recover every byte.
                part=re.sub(r'^chunks=\[prefix.*?(?=^raw=release_gzip)', '',part,flags=re.M|re.S)
            if economyCheck=='habitat-checks.py' and sha(here/'build.py')==q['release']['reviewed'].get('build.py'):
                part=re.sub(r'^(?:raw=release_gzip|# Separate dictionaries).*?(?=^digits=)', '',part,flags=re.M|re.S)
            if economyCheck=='vista-checks.py' and sha(here/'build.py')==q['release']['reviewed'].get('build.py'):
                part=re.sub(r'^digits=bytes.*?(?=^html=)', '',part,flags=re.M|re.S)
            # guard.materials checks the decoded WGSL byte for byte.
            return re.sub(r'^def pack\(bank\):\n(?:[ \t][^\n]*\n)+','',part,flags=re.M)
        if economyCheck=='school-checks.py' and '--full' not in sys.argv and not oldPacks:
            pins=q['release']['reviewed']
            pinned=changed|{'build.py','guard.py','pages.py','bank.json','check.py',economyCheck,'score/pack.py','score-checks.py'}
            extra=dirty-{'windvale/'+k for k in pinned|{'verify.py','README.md','STANDARD.md','quality.json'}}
            if not extra and changed=={'school.js','soundscape.js'} and all(sha(here/k)==pins.get(k) for k in pinned):
                return 'narration',sorted(changed),oldPacks
        if economyCheck=='season-checks.py' and '--full' not in sys.argv and not oldPacks:
            pins=q['release']['reviewed']
            pinned=changed|{'build.py','guard.py','pages.py','bank.json','check.py','journeys.py','life-checks.py',economyCheck}
            extra=dirty-{'windvale/'+k for k in pinned|{'verify.py','README.md','STANDARD.md','quality.json'}}
            if not extra and changed=={'village.js'} and all(sha(here/k)==pins.get(k) for k in pinned):
                return 'shore',sorted(changed),oldPacks
        if economyCheck=='reef-checks.py':
            pins=q['release']['reviewed']
            pinned=changed|{'guard.py','build.py','pages.py','bank.json','check.py',economyCheck}
            extra=dirty-{'windvale/'+k for k in pinned|{'verify.py','README.md','STANDARD.md','quality.json'}}
            if not extra and not oldPacks and '--full' not in sys.argv and changed=={'diving.js','shaders.js'} and all(sha(here/k)==pins.get(k) for k in pinned):
                return 'reef',sorted(changed),oldPacks
            return 'full',sorted(changed),oldPacks
        if economyCheck=='guide-checks.py':
            # Common runtime and vendor are compared above. Only reviewed journey hooks may enter this path.
            pins=q['release']['reviewed']
            allowed={'wayfinder.js','adventure.js','school.js','shell.html','companion.js','voyage.js','roam.js','angling.js','hearth.js'}
            pinned=changed|{'guard.py','build.py','guide-checks.py','school-checks.py'}
            if changed<=allowed and not oldPacks and '--full' not in sys.argv and not dirty-{'windvale/'+k for k in pinned|{'verify.py','README.md','STANDARD.md','quality.json','pages.py'}} and all(sha(here/k)==pins.get(k) for k in pinned):
                return 'onboard',sorted(changed),oldPacks
            return 'full',sorted(changed),oldPacks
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
            allowed={'village.js'} if changed=={'village.js'} else {'village.js','village-life.js','hospitality.js','traveller.js'}
            extras=dirty-{'windvale/'+k for k in changed|{'verify.py','pages.py','quality.json','README.md','STANDARD.md','build.py',economyCheck}}
            if not extras and changed==allowed and all(sha(here/k)==reviewed.get(k) for k in changed|{'build.py','ui_checks.py'}):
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
        if economyCheck=='chord-checks.py':
            scope='full'
            allowed={'hollow.js','passage.js','wind.js'}
            extras=dirty-{'windvale/'+k for k in changed|{'verify.py','pages.py','quality.json','README.md','HISTORY.md','build.py','ui_checks.py','STANDARD.md',economyCheck}}
            if not extras and changed==allowed and all(sha(here/k)==reviewed.get(k) for k in changed|{'build.py','ui_checks.py'}):
                scope='chord'
        if economyCheck=='bloom-checks.py':
            scope='full'
            allowed={'adventure.js','passage.js','wind.js'}
            extras=dirty-{'windvale/'+k for k in changed|{'verify.py','pages.py','quality.json','README.md','HISTORY.md','build.py','ui_checks.py','STANDARD.md',economyCheck}}
            if not extras and changed==allowed and all(sha(here/k)==reviewed.get(k) for k in changed|{'build.py','ui_checks.py'}):
                scope='bloom'
        if economyCheck=='habitat-checks.py':
            scope='full'
            allowed={'adventure.js','valley.js','wildlife.js','birds.js','shell.html'}
            extras=dirty-{'windvale/'+k for k in changed|{'verify.py','pages.py','quality.json','README.md','HISTORY.md','build.py','ui_checks.py','STANDARD.md',economyCheck}}
            if not extras and changed==allowed and all(sha(here/k)==reviewed.get(k) for k in changed|{'build.py','ui_checks.py'}):
                scope='habitat'
        if economyCheck=='orchard-checks.py':
            scope='full'
            allowed={'birds.js','angling.js','hearth.js','pack.js','partners.js','traces.js','roam.js','search.js'}
            extras=dirty-{'windvale/'+k for k in changed|{'verify.py','pages.py','quality.json','README.md','HISTORY.md','build.py','ui_checks.py','STANDARD.md',economyCheck}}
            if not extras and changed==allowed and all(sha(here/k)==reviewed.get(k) for k in changed|{'build.py','ui_checks.py'}):
                scope='orchard'
        if economyCheck=='forage-checks.py':
            scope='full'
            allowed={'birds.js','wildlife.js','traces.js'}
            extras=dirty-{'windvale/'+k for k in changed|{'verify.py','pages.py','quality.json','README.md','HISTORY.md','build.py','ui_checks.py','STANDARD.md',economyCheck}}
            if not extras and changed==allowed and all(sha(here/k)==reviewed.get(k) for k in changed|{'build.py','ui_checks.py'}):
                scope='forage'
        if economyCheck=='audio-checks.py':
            scope='full'
            allowed={'soundscape.js','adventure.js','angling.js','traveller.js','atmosphere.js','wind.js'}
            pinned=allowed|{'build.py','studio.py','guard.py','reference.py','ui_checks.py'}
            extras=dirty-{'windvale/'+k for k in pinned|{'verify.py','pages.py','quality.json','README.md','STANDARD.md',economyCheck}}
            if not extras and changed==allowed and all(sha(here/k)==reviewed.get(k) for k in pinned):
                scope='audio'
        if economyCheck=='score-checks.py':
            pinned={'soundscape.js','build.py','studio.py','guard.py','reference.py','ui_checks.py'}
            extra=dirty-{'windvale/'+k for k in pinned|{'verify.py','pages.py','quality.json','README.md','STANDARD.md',economyCheck,'score/regions.py','score/moments.py','score/album.py','score/render.py','score/pack.py','score/fetch.py','score/Credits.md'}}
            scope='score' if changed=={'soundscape.js'} and not extra and all(sha(here/k)==reviewed.get(k) for k in pinned) else 'full'
        if economyCheck=='falls-checks.py':
            pinned={'valley.js','cascades.js','hollow.js','shell.html','soundscape.js','build.py','guard.py'}
            extra=dirty-{'windvale/'+k for k in pinned|{'verify.py','pages.py','quality.json','README.md','STANDARD.md','score-checks.py',economyCheck}}
            scope='falls' if changed=={'valley.js','cascades.js','hollow.js','shell.html','soundscape.js'} and not extra and all(sha(here/k)==reviewed.get(k) for k in pinned) else 'full'
        if scope=='economy' and economyCheck=='season-checks.py' and changed=={'garden.js'}:
            pins={'garden.js','season-checks.py','life-checks.py','build.py','guard.py','bank.json','pages.py','check.py','journeys.py'}
            permitted={'windvale/'+k for k in ('garden.js','season-checks.py','README.md','STANDARD.md','quality.json')}
            if (not dirty-permitted and all(sha(here/k)==reviewed.get(k) for k in pins)
                and only_decor(a['garden.js'],b['garden.js'])):
                scope='furniture'
        if oldPacks or not (views or coast or economy) or '--full' in sys.argv:scope='full'
        return scope,sorted(changed),oldPacks
    except (OSError,KeyError,IndexError,ValueError,subprocess.CalledProcessError,lzma.LZMAError,zipfile.BadZipFile) as e:
        return 'full',[str(e)],oldPacks

def soundtrack():
    files=['audio/'+key+'.mp3' for key in 'windward dawn ember soar stars shower crown reed patina snow village pines tide moon birds summer-night stream wind coffee-shop fireplace'.split()]
    if economyCheck in ('season-checks.py','school-checks.py'):files.extend(f'audio/lesson-1071-{i}.json' for i in range(12))
    return files+[f'album-{tag}.html',f'windvale-music-{ver}.zip']

def signature():
    files=['realms-100.js',f'windvale-all-{ver}.html','index.html',f'compare-{tag}.html','standard.html',f'source-{ver}.zip',f'windvale-{ver}.zip']
    files+=[f'views/ui-{key}-{tag}.webp' for key in views]
    files+=[f'views/coast-{key}-{tag}.webp' for key in coast]
    files+=[f'views/guild-{key}-{tag}.webp' for key in economy]
    if q['release'].get('strideClip'):files.append(f'views/stride-{tag}.mp4')
    if q['release'].get('audioClip'):files.append(f'views/listen-{tag}.m4a')
    if economyCheck=='score-checks.py' or economyCheck in ('street-checks.py','falls-checks.py','guide-checks.py','reef-checks.py','season-checks.py','school-checks.py'):files+=soundtrack()
    sig={f:sha(out/f) for f in files}
    if economyCheck=='falls-checks.py':sig['test/score-checks.py']=sha(here/'score-checks.py')
    for path in ('realm-checks.py','score/pack.py','moon-checks.py','sail-checks.py','school-checks.py','verify.py','delivery.py','life-checks.py','score/regions.py','studio.py','ui_checks.py','reference.py','guard.py','build.py','quality.json',economyCheck,'journeys.py','check.py'):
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
    if scope in ('full','calendar') or set(changed)&{'shaders.js','traveller.js','traces.js','wildlife.js','companion.js','village-life.js','village.js','snow.js','valley.js','details.js','adventure.js'} or 'stretch' in economy:tasks.insert(0,'life-checks.py')
    if economyCheck=='guide-checks.py':tasks.append('school-checks.py')
    if scope=='furniture':tasks=['life-checks.py --terraces','season-checks.py --only furniture']
    if scope=='shore':tasks=['life-checks.py','journeys.py --village','school-checks.py']
    if scope=='calendar':tasks+=['school-checks.py','journeys.py --supper','reef-checks.py','check.py --lake']
    if scope=='reef':tasks+=['check.py --lake','school-checks.py']
    if scope in ('falls','narration'):tasks.append('score-checks.py')
    if scope=='economy':
        if economyCheck in ('route-checks.py','partner-checks.py','mist-checks.py','catch-checks.py'):tasks+=['check.py','journeys.py --touch']
        else:tasks.insert(0,'journeys.py --supper')
    if economyCheck=='score-checks.py':tasks+=['-m score.regions']
    if history or '--full' in sys.argv:tasks.append('journeys.py --archive')
    if scope=='full':tasks=['check.py','reference.py --edges --motion']+tasks
    else:tasks+=['reference.py']
    if scope=='full' and (here/'sail.js').exists():tasks.append('sail-checks.py')
    if scope=='full' and (here/'sanctum.js').exists():tasks.append('moon-checks.py')
    if scope=='full' and (here/'realms.js').exists():tasks.append('realm-checks.py')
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
    if views:
        from ui_checks import ui
        run('ui',lambda:ui(out,tag,q))
    if scope in ('narration','calendar','shore','furniture'):
        run('offline archive',lambda:subprocess.run([sys.executable,'score/pack.py','--check'],cwd=here,check=True))
    if economyCheck in ('score-checks.py','falls-checks.py'):
        run('offline archive',lambda:subprocess.run([sys.executable,'score/pack.py','--check'],cwd=here,check=True))
        for path in soundtrack()[:-2]:
            subprocess.run(['ffmpeg','-v','error','-xerror','-i',str(out/path),'-f','null','-'],check=True)
    # A failed touch journey should not discard successful engine checks.
    # Only a retry of this release can reuse them. Recheck every byte they
    # consumed, including the previous game, release pages and browser.
    partial=stamp.with_name('before-touch.json')
    def inputs():
        sig=signature()
        sig.pop('test/journeys.py',None)
        sig['previous']=sha(out/f'windvale-{prev}.zip')
        sig['browser']=sha(Path(os.environ.get('CHROMIUM','/usr/bin/chromium')))
        if Path('/usr/lib/chromium/chromium').exists():sig['engine']=sha(Path('/usr/lib/chromium/chromium'))
        return sig
    allow=scope=='full' and tasks[-1:] == ['journeys.py --touch'] and not history and '--full' not in sys.argv
    retry=allow and '--resume' in sys.argv and partial.exists()
    if retry:
        previous=json.loads(partial.read_text())
        retry=(previous['commands']==tasks[:-1] and previous['inputs']==inputs() and
               0<=time.time()-previous['finished']<3600)
    if not retry:partial.unlink(missing_ok=True)
    for cmd in tasks:
        if allow and cmd=='journeys.py --touch':
            if not retry:
                partial.parent.mkdir(exist_ok=True)
                partial.write_text(json.dumps(dict(commands=tasks[:-1],inputs=inputs(),seconds=times,finished=time.time())))
        elif retry:
            print('Reusing unchanged check',cmd,previous['seconds'][cmd],flush=True)
            times[cmd]=previous['seconds'][cmd]
            continue
        run(cmd,lambda:subprocess.run([sys.executable,*cmd.split()],cwd=here,check=True))
    partial.unlink(missing_ok=True)
    run('media',lambda:delivery.media(q,out))
    result={'plan':[scope,changed,history],'files':signature(),'seconds':times,'elapsed':round(time.monotonic()-start,2)}
    stamp.parent.mkdir(exist_ok=True)
    stamp.write_text(json.dumps(result,ensure_ascii=False,indent=2))
    print('Acceptance seconds',result['elapsed'])

def require_l4():
    require_pass()
    for card in q['release']['cards']:
        m=card['maturity']
        guard.require(m['status']=='accepted' and m.get('playtest',{}).get('version')==ver,card['id']+' L4 仍需真人试玩复核')
