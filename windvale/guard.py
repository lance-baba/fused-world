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

def sources(data):
    raw=lzma.decompress(data)
    plain=raw[1:].decode('gb18030') if raw.startswith(b'\xff') else raw.decode()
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
    require(q['standard']==1 and re.fullmatch(r'\d+\.\d+\.\d+',q['version']),'standard / version')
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
    decoded=json.loads(subprocess.check_output(['node','-'],input=(
        code.partition('\n')[0]+'\nprocess.stdout.write(JSON.stringify(FW_WGSL))').encode()))
    for row in bank.values():
        row[-2:]=[re.sub(r' +',' ',re.sub(r'(?m)^ +','',s)) for s in row[-2:]]
    require(decoded==bank,'Packed WGSL must decode to the original programs')
    print('WGSL programs',len(bank))

def media(q,out):
    tag=q['version'].replace('.','')
    names=[f'views/{v[0]}-{tag}.webp' for v in q['release']['views']]+[f'views/trail-{tag}.mp4',f'views/duet-{tag}.webp']
    require(len(q['release']['chapters'])==10,'ten chapter views')
    names+=[f'views/play-{n}-{tag}.webp' for n in range(27,37)]
    names+=[f'views/master-{n}-{tag}.webp' for n in range(27,37)]
    names+=[f'views/bag-{key}-{tag}.webp' for key in ('walk','full')]
    names+=[f'views/trio-{key}-{tag}.webp' for key in ('wing','dial','grid','pal')]
    names+=[f'views/table-{key}-{tag}.webp' for key in ('run','pack','cook','menu')]
    names+=[f'views/village-{key}-{tag}.webp' for key in ('ferry','rain','market','dinner')]
    names+=[f'views/field-{key}-{tag}.webp' for key in ('path','lake','bag')]
    names+=[f'views/{key}-{tag}.webp' for key in ('lantern','ledger')]
    if q['release'].get('panels'):
        names=[f'views/ui-{key}-{tag}.webp' for key in q['release']['panels']]
    if q['release'].get('motion'):
        names=[f'views/motion-{key}-{tag}.webp' for key in q['release']['motion']]+[f'views/movement-{tag}.mp4']
    if q['release'].get('encounters'):
        names=[f'views/coast-{key}-{tag}.webp' for key in q['release']['encounters']]
    if q['release'].get('economy'):
        names=[f'views/guild-{key}-{tag}.webp' for key in q['release']['economy']]
    if q['release'].get('strideClip'):names.append(f'views/stride-{tag}.mp4')
    if q['release'].get('audioClip'):names.append(f'views/listen-{tag}.m4a')
    for name in names:
        data=(out/name).read_bytes()
        if name.endswith('.m4a'):
            probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(out/name)]))['streams'][0]
            require(probe['channels']==2 and float(probe['duration'])>20,'stereo recording')
        require(data[8:12]==b'WEBP' if name.endswith('webp') else data[4:8]==b'ftyp',name)
        subprocess.run(['ffmpeg','-v','error','-xerror','-i',str(out/name),'-f','null','-'],check=True)
    print('Decoded',len(names),'media files')
    return names

def public(q,out,names):
    tag=q['version'].replace('.','')
    prev=q['reference']['version']
    versions=[prev] if q['release'].get('panels') or q['release'].get('motion') or q['release'].get('encounters') or q['release'].get('economy') else ['0.1.'+str(n) for n in range(27,int(prev.split('.')[-1])+1)]
    names=names+[f'{kind}-{v}.zip' for v in versions for kind in ('source','windvale')]
    for name in names:
        path='?v='+tag+'&'+q['release']['entry'] if name=='index.html' else name
        url='https://lance-baba.github.io/fused-world/windvale/'+path
        data=subprocess.check_output(['curl','-q','-fsSL','--max-time','50','--retry','2',url])
        require(data==(out/name).read_bytes(),'Pages mismatch: '+path)
        print('Public OK',path,flush=True)

def metal(here,bank_code,modules):
    """Exercise WGSL -> MSL lowering. An Apple compiler is still required on device."""
    import tempfile,os
    js=bank_code+(here/'shaders.js').read_text()+'\n'+(here/'temporal.js').read_text()+"""
    const variants={},names=Object.keys(programs).filter(k=>!programs[k].glOnly);
    for(const [id,,,,attrs,vert,frag] of Object.values(FW_WGSL)){
      const name=names[id];
      variants[name+'-vs']=vert;
      if(frag)variants[name+'-fs']=frag;
      const kind=attrs.tuft?'grass':['figure','diver'].includes(name)?'joints':['wood','crown','leaves','understory'].includes(name)?'plant':null;
      if(kind){
        const v=motionCode({id,vert,frag},kind,true);
        variants[name+'-motion-vs']=v.vert;variants[name+'-motion-fs']=v.frag;
      }
    }
    console.log(JSON.stringify(variants))"""
    variants=json.loads(subprocess.check_output(['node','-'],input=js.encode()))
    variants['resolve']=(here/'temporal.js').read_text().split('createShaderModule({code:'+chr(96))[1].split(chr(96))[0]
    variants['ripples']=(here/'ripples.js').read_text().split(chr(96))[1]
    require('arrayLength' not in variants['roots-vs'] and 'array<array' not in variants['blades-motion-vs'],'nested grass history')
    unique={code:name for name,code in variants.items()}
    with tempfile.TemporaryDirectory() as tmp:
        for code,name in unique.items():
            Path(tmp,name+'.wgsl').write_text(code)
            subprocess.run([modules/'.bin/naga','--metal-version','2.4',name+'.wgsl',name+'.metal'],
                           cwd=tmp,env=dict(os.environ,NODE_NO_WARNINGS='1'),check=True)
            source=Path(tmp,name+'.metal').read_text()
            require(re.search(r'\b(kernel|vertex|fragment) ',source),'MSL entry missing '+name)
    print('MSL translation only, unique modules',len(unique),flush=True)
