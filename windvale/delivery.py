"""Release-only media, Pages and Apple shader checks. Run from Git."""
from guard import require, shader_text, Path, subprocess, json, re, hashlib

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
    js=bank_code+shader_text(here)+'\n'+(here/'temporal.js').read_text()+"""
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
