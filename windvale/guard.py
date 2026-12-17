"""Release checks shared by the build and the downloadable source."""
from pathlib import Path
import lzma, hashlib, json, math, re, subprocess, zipfile

def require(ok,msg):
    if not ok:raise ValueError(msg)

def shader_numbers(text,decode=False):
    """Store generated register numbers as local differences in the source ZIP."""
    previous=0
    def replace(match):
        nonlocal previous
        number=int(match[1])
        value=previous+number if decode else number-previous
        previous=value if decode else number
        return '_e'+str(value)
    return re.sub(r'_e(-?\d+)' if decode else r'_e(\d+)',replace,text)

def expand_words(text,wide=False,source=False):
    words,body=text.split('\n',1)
    names=words.split()
    if source:
        return re.sub(r'[\x01-\x08\x0b-\x1f][\x00-\x7f]',lambda m:names[(ord(m[0][0])-(3 if ord(m[0][0])>10 else 1))*128+ord(m[0][1])],body)
    if wide:
        return re.sub(r'[\x01-\x08\x0b-\x1f][ -\x7f]',lambda m:names[(ord(m[0][0])-(3 if ord(m[0][0])>10 else 1))*96+ord(m[0][1])-32],body)
    return re.sub(r'[\x0e-\x1f][ -_]',lambda m:names[(ord(m[0][0])-14)*64+ord(m[0][1])-32],body)

def unpack5(raw):
    cut=7+int.from_bytes(raw[3:7],'big')
    return ''.join(expand_words(b.decode('gb18030'),True,True).replace(chr(127),w) for b,w in zip((raw[7:cut],raw[cut:]),('this' if raw[:3]==b'WV6' else '  ','  ')))

def sources(data):
    raw=lzma.decompress(data)
    plain=unpack5(raw) if raw.startswith((b'WV5',b'WV6')) else raw[1:].decode('gb18030') if raw.startswith(b'\xff') else raw.decode()
    if plain.startswith('WV4\n'):plain=expand_words(plain[4:],True,True).replace(chr(127),'  ')
    if plain.startswith('WV3\n'):plain=expand_words(plain[4:],True,True)
    if plain.startswith('WV2\n'):plain=expand_words(plain[4:],True)
    if plain.startswith('WV1\n'):plain=expand_words(plain[4:])
    if plain.startswith('{'):return json.loads(plain)
    pairs=plain.split('\0')
    result=dict(zip(pairs[::2],pairs[1::2],strict=True))
    if 'windvale/bank.delta' in result:
        result['windvale/bank.json']=shader_numbers(result.pop('windvale/bank.delta'),True)
    return result

def manifest(here,q):
    require(q['standard']==1 and re.fullmatch(r'\d+\.\d+\.\d+(?:\.[1-9]\d*)?',q['version']),'standard / version')
    for card in q['release']['cards']:
        m=card['maturity']
        require(m['target'] in (4,5) and len(m['levels'])>=m['target'] and all(x.strip() for x in m['levels']),'L4 evidence')
        require(m['status']=='trial' or m['status']=='accepted' and all(m.get('playtest',{}).get(k,'').strip() for k in ('device','rounds','returnReason','friction','reviewer')) and m['playtest'].get('version')==q['version'],'playtest')
    modules=[m[0] for m in q['modules']]
    require(sorted(modules)==sorted(p.name for p in here.glob('*.js')),'quality.json must cover each JS module exactly once')
    require(modules[0]=='shaders.js' and modules[-1]=='adventure.js','module order')
    # All runtime modules are linked in one scope. JS allows duplicate
    # function declarations, silently binding callers to the last one.
    declarations={}
    for name in modules:
        for f in re.findall(r'^(?:async )?function (\w+)\s*\(', (here/name).read_text(),re.M):
            require(f not in declarations,f'duplicate function {f}: {declarations.get(f)} and {name}')
            declarations[f]=name
    for row in q['modules']:
        require(len(row)==4 and all(s.strip() for s in row),'incomplete module '+str(row))
    zones=q['life']
    for kind,items in zones.items():
        require(kind in ('city','town','village','camp','wild') and items,kind)
        for name,(x,z,r,fauna,people) in items.items():
            require(name and 0<r<=60 and math.isfinite(x+z) and fauna in ('deer','rabbits','pikas'),'habitat '+name)
            require((people>0 if kind in ('city','town','village') else people==0),'residents '+name)
    require('village' in zones and 'wild' in zones and 'camp' in zones,'missing region')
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
            packed='windvale/sources.xz'
            parts=sources(archive.read(packed)) if packed in paths else {}
            manifest=parts.get('windvale/quality.json')
            if manifest is None and 'windvale/quality.json' in paths:manifest=archive.read('windvale/quality.json')
            old=json.loads(manifest)['release']['cards'] if manifest else []
            def original(path):
                if path in parts:return parts[path].encode()
                if path in paths:return archive.read(path)
                if path+'.xz' in paths:return lzma.decompress(archive.read(path+'.xz'))
            changed={f for f in allowed if original('windvale/'+f)!=(here/f).read_bytes()}
            if original("windvale/shaders.js")==shader_text(here).encode():changed.discard("shaders.js")
            covered={f for card in release['cards'] if card not in old for f in card['files']}
            require(not changed-covered,'missing production card: '+str(sorted(changed-covered)))
            print('Production cards cover',len(changed),'changed runtime files vs',prev)
    # Source archives deliberately omit the parent site.
    parent=here.parent/'docs'
    if (here.parent/'.git').exists() or (parent/'index.html').exists():
        for path,digest in q['frozen'].items():
            require(hashlib.sha256((parent/path).read_bytes()).hexdigest()==digest,'v5.4.2 changed: '+path)
    return [here/f for f in modules]

def shader_text(here):
    # Keep shader IDs identical in the converter, browser and verification.
    return re.sub(r'(?m)^[ \t]+|//[^\n]*','',(here/'shaders.js').read_text())
def materials(here,code):
    subprocess.run(['node','--check','-'],input=code.encode(),check=True)
    js=shader_text(here)+"""
    console.log(JSON.stringify(Object.values(programs).filter(q=>!q.glOnly).map(q=>{
      const s=q.v+q.f+JSON.stringify(q.d)+Number(q.i);
      let k=0;
      for(let j=0;j<s.length;j++)k=(Math.imul(k,31)+s.charCodeAt(j))>>>0;
      return String(k);
    })))"""
    keys=json.loads(subprocess.check_output(['node','-'],input=js.encode()))
    bank=json.loads((here/'bank.json').read_text())
    require(set(keys)==set(bank),'WGSL bank out of sync, rebuild with --gpu')
    decoded=json.loads(subprocess.check_output(['node','-'],input=(
        code.partition('\n')[0]+'\nprocess.stdout.write(JSON.stringify(FW_WGSL))').encode()))
    for row in bank.values():
        row[-2:]=[re.sub(r' +',' ',re.sub(r'(?m)^ +','',s)) for s in row[-2:]]
    require(decoded==bank,'Packed WGSL must decode to the original programs')
    print('WGSL programs',len(bank))
