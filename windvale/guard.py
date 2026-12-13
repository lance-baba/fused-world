"""Release checks shared by the build and the downloadable source."""
from pathlib import Path
import lzma, hashlib, json, math, re, subprocess, zipfile

def require(ok,msg):
    if not ok:raise ValueError(msg)

def manifest(here,q):
    require(q['standard']==1 and re.fullmatch(r'\d+\.\d+\.\d+',q['version']),'standard / version')
    modules=[m[0] for m in q['modules']]
    require(sorted(modules)==sorted(p.name for p in here.glob('*.js')),'quality.json must cover each JS module exactly once')
    require(modules[0]=='shaders.js' and modules[-1]=='adventure.js','module order')
    for row in q['modules']:
        require(len(row)==4 and all(s.strip() for s in row),'incomplete module '+str(row))
    release=q['release']
    require(release['cards'] and release['views'],'missing release evidence')
    for group in ('cards','views'):
        ids=set()
        for item in release[group]:
            if group=='cards':
                key=item['id']
                for field in ('source','site','contact','response','cost','proof'):
                    require(item[field].strip(),key+' missing '+field)
            else:
                key,name,note,cam=item
                require(name and note and len(cam)==9 and all(math.isfinite(x) for x in cam)
                        and 0<cam[6]<180 and cam[8] in (0,1),'invalid camera '+key)
            require(key not in ids and re.fullmatch('[a-z0-9-]+',key),'invalid or duplicate ID '+key)
            ids.add(key)
    # Compare against the previous source, including additions in old
    # generators. Carrying an unchanged card forward cannot cover new work.
    allowed=set(modules)|{'shell.html'}
    for card in release['cards']:
        require(card['files'] and set(card['files'])<=allowed,'invalid card files: '+card['id'])
    prev=q['reference']['version']
    require(tuple(map(int,prev.split('.')))<tuple(map(int,q['version'].split('.'))),'invalid previous version')
    baseline=here.parent/f'docs/windvale/source-{prev}.zip'
    if baseline.exists() or (here.parent/'.git').exists():
        with zipfile.ZipFile(baseline) as archive:
            paths=set(archive.namelist())
            old=json.loads(archive.read('windvale/quality.json'))['release']['cards'] if 'windvale/quality.json' in paths else []
            packed='windvale/sources.xz'
            parts=json.loads(lzma.decompress(archive.read(packed))) if packed in paths else {}
            def original(path):
                if path in parts:return parts[path].encode()
                if path in paths:return archive.read(path)
                if path+'.xz' in paths:return lzma.decompress(archive.read(path+'.xz'))
            changed={f for f in allowed if original('windvale/'+f)!=(here/f).read_bytes()}
            covered={f for card in release['cards'] if card not in old for f in card['files']}
            require(not changed-covered,'missing production card: '+str(sorted(changed-covered)))
            print('Production cards cover',len(changed),'changed runtime files vs',prev)
    # Source archives deliberately omit the parent site.
    parent=here.parent/'docs'
    if (here.parent/'.git').exists() or (parent/'index.html').exists():
        for path,digest in q['frozen'].items():
            require(hashlib.sha256((parent/path).read_bytes()).hexdigest()==digest,'v5.4.2 changed: '+path)
    return [here/f for f in modules]

def materials(here,code):
    subprocess.run(['node','--check','-'],input=code.encode(),check=True)
    js=(here/'shaders.js').read_text()+"""
    console.log(JSON.stringify(Object.values(programs).filter(q=>!q.glOnly).map(q=>{
      const s=q.v+q.f+JSON.stringify(q.d)+Number(q.i);
      let k=0;
      for(let j=0;j<s.length;j++)k=(Math.imul(k,31)+s.charCodeAt(j))>>>0;
      return String(k);
    })))"""
    keys=json.loads(subprocess.check_output(['node','-'],input=js.encode()))
    bank=json.loads((here/'bank.json').read_text())
    require(set(keys)==set(bank),'WGSL bank out of sync, rebuild with --gpu')
    print('WGSL programs',len(bank))

def media(q,out):
    tag=q['version'].replace('.','')
    names=[f'views/{v[0]}-{tag}.webp' for v in q['release']['views']]+[f'views/trail-{tag}.mp4',f'views/duet-{tag}.webp']
    for name in names:
        data=(out/name).read_bytes()
        require(data[8:12]==b'WEBP' if name.endswith('webp') else data[4:8]==b'ftyp',name)
        subprocess.run(['ffmpeg','-v','error','-xerror','-i',str(out/name),'-f','null','-'],check=True)
    print('Decoded',len(names),'media files')
    return names

def public(q,out,names):
    tag=q['version'].replace('.','')
    for name in names:
        path='?v='+tag+'&'+q['release']['entry'] if name=='index.html' else name
        url='https://lance-baba.github.io/fused-world/windvale/'+path
        data=subprocess.check_output(['curl','-q','-fsSL','--max-time','50','--retry','2',url])
        require(data==(out/name).read_bytes(),'Pages mismatch: '+path)
        print('Public OK',path,flush=True)
