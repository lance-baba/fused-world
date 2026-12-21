"""Windvale only. Build into docs/windvale without rebuilding the parent release."""
import re,lzma,gzip,base64,json,subprocess,shutil,tempfile,sys,os,zipfile,io
from pathlib import Path
import guard, hashlib
from collections import Counter

here=Path(__file__).resolve().parent
base=here.parent
out=base/'docs/windvale'
engine=[here/'r170.min']
q=json.loads((here/'quality.json').read_text())
version=q['version']
panels=q['release'].get('panels')
motion=q['release'].get('motion')
coast=q['release'].get('encounters')
economy=q['release'].get('economy')
economyCheck=q['release'].get('economyCheck','economy-checks.py')
metrics=[] if panels or motion or coast or economy else ['performance.json','passes.json']
# Share the XZ dictionary across modules. Only restore known missing files.
bank=here/'bank.json'
moduleNames=[row[0] for row in q['modules']]
guard.require(all(re.fullmatch(r'[a-z-]+[.]js',f) for f in moduleNames),'module names')
compressed=engine+[here/f for f in moduleNames+['bank.json',
    'STANDARD.md','shell.html','README.md',
    'build.py','guard.py','quality.json']+metrics+(['capture.py','measure.py','timing.py','reports.py'] if not economy else [])+
    (['encounter-checks.py'] if coast else [economyCheck] if economy and economyCheck not in ('street-checks.py','score-checks.py','falls-checks.py','reef-checks.py','season-checks.py','school-checks.py') else [])]
packed=here/'sources.xz'
if packed.exists() and any(not p.exists() for p in compressed):
    sources=guard.sources(packed.read_bytes())
    for path in compressed:
        if not path.exists():
            path.parent.mkdir(parents=True,exist_ok=True)
            path.write_text(sources[str(path.relative_to(base))])
if not packed.exists():import pages
if not economy:import reports
local=guard.manifest(here,q)
# New regions stream on demand. Keep the launch and base ZIP ceilings.
realms=here/'realms.js'
local.remove(realms)
checking=any(f in sys.argv for f in ('--check','--public','--affected'))
def compute_roots(path,index):
    # Naga has already compiled the shared GLSL expressions. Replace only
    # its vertex entry, writing the five varyings to an instance stream.
    bank=json.loads(path.read_text())
    row=next(v for v in bank.values() if v[0]==index)
    module,entry=row[5].split('@vertex')
    names=re.findall(r'let _e[0-9]+ = (\w+);',entry)
    seed=re.search(r'(\w+) = sprig;',entry)[1]
    guard.require(len(names)==5 and 'fn prepareRoot()' in module,'unexpected root layout')
    # Skip wind, pressure and shadows for roots safely outside the lens.
    anchor='    var bladeSeed: f32;'
    guard.require(anchor in module and 'unnamed.cameraPosition' in module,'unexpected grass uniforms')
    marker=re.search(r'^    (\w+) = vec3<f32>\(.*?;$',module.split('fn prepareRoot()')[1],re.M)
    guard.require(marker and marker[1].startswith('p_'),'unexpected root position')
    module=module.replace(marker[0],marker[0]+"""
    if(eye.full==0u){
        for(var j=0u;j<6u;j++){
            let f=eye.planes[j];
            if(dot(f.xyz,"""+marker[1]+""")+f.w < -(.08+3.9*h)){
                tuft=vec4f(0);return;
            }
        }
    }""")
    row[5]=module+"""
// Flat float4 streams avoid implicit Metal conversions of nested arrays.
struct Batch { bits:vec2u, start:u32 }
struct Camera { planes:array<vec4f,6>, count:u32, full:u32, terrain:u32, epoch:u32, capacity:u32 }
@group(1) @binding(0) var<storage,read> seeds:array<vec4f>;
@group(1) @binding(1) var<storage,read_write> roots:array<vec4f>;
@group(1) @binding(2) var<storage,read_write> scratch:array<vec4f>;
@group(1) @binding(3) var<storage,read_write> batches:array<Batch>;
@group(1) @binding(4) var<storage,read_write> args:array<u32>;
@group(1) @binding(5) var<uniform> eye:Camera;
@group(1) @binding(6) var<storage,read> low:array<f32>;
var<workgroup> mask:array<atomic<u32>,2>;

// Bound every vertex, including wind, lean and the flanking blades.
// The vertical and horizontal displacements both have t in [0,1].
fn visible(root:vec4f,wind:vec3f,across:vec2f)->bool{
    let h=root.w;
    if(h==0.){return false;}
    for(var j=0u;j<6u;j++){
        let f=eye.planes[j];
        let extent=max(0.,f.y*(1.-wind.z)*h)+max(0.,dot(f.xz,wind.xy)*h)
           +abs(dot(f.xz,across))*(.05+.50*h);
        if(dot(f.xyz,root.xyz)+f.w+extent < -.01){return false;}
    }
    // Project the whole swept tuft, never just a point at its base.
    // A covered section must lie below the minimum of all 9 vertices.
    if(eye.terrain!=0u&&root.x> -79.){
        let cam=unnamed.cameraPosition;
        let drift=.5*wind.xy*h;
        let radius=abs(drift)+abs(across)*(.05+.50*h);
        let tip=vec3f(root.xz+drift,root.y+(1.-wind.z)*h);
        for(var k=0u;k<5u;k++){
            let t=.29+f32(k)*.147;
            let pt=mix(cam.xzy,tip,t);
            let cell=round(pt.xy);
            if(all(abs(cell)<vec2f(127.))&&all(abs(pt.xy-cell)+radius*t<vec2f(.99))){
                let i=vec2u(cell+128.);
                if(low[i.x+i.y*256u]>pt.z+.035){return false;}
            }
        }
    }
    return true;
}
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid:vec3u,@builtin(local_invocation_index) lane:u32){
    let i=gid.x;
    if(i<eye.count){
        """+seed+""" = seeds[i];
        prepareRoot();
        let j=i*5u;
        if(eye.full!=0u){
            """+'\n            '.join(f'roots[j+{k}u]={v};' for k,v in enumerate(names))+"""
        }else if(visible("""+names[0]+','+names[1]+'.xyz,'+names[2]+""".xy)){
            let at=3u*eye.capacity+j;
            """+'\n            '.join(f'scratch[at+{k}u]={v};' for k,v in enumerate(names))+"""
            atomicOr(&mask[lane>>5u],1u<<(lane&31u));
        }
    }
    workgroupBarrier();
    if(lane==0u){
        batches[i>>6u].bits=vec2u(atomicLoad(&mask[0]),atomicLoad(&mask[1]));
    }
}
// One short prefix scan. The indirect draw cannot depend on which
// workgroup reached an atomic counter first (coplanar grass edges).
@compute @workgroup_size(1)
fn scan(){
    var n=0u;
    for(var j=0u;j<(eye.count+63u)/64u;j++){
        let hits=countOneBits(batches[j].bits);
        batches[j].start=n;
        n+=hits.x+hits.y;
    }
    args[0]=15u;args[1]=n;args[2]=0u;args[3]=0u;args[4]=0u;
}
@compute @workgroup_size(64)
fn packRoots(@builtin(global_invocation_id) gid:vec3u,@builtin(local_invocation_index) lane:u32){
    let i=gid.x;
    let b=batches[i>>6u];
    let bits=b.bits[lane>>5u];
    let tag=1u<<(lane&31u);
    if((bits&tag)!=0u){
        let slot=b.start+select(0u,countOneBits(b.bits.x),lane>=32u)+countOneBits(bits&(tag-1u));
        let cap=eye.capacity;
        let src=cap*3u+i*5u;
        let dst=slot*5u;
        for(var j=0u;j<5u;j++){roots[dst+j]=scratch[src+j];}
        // With TAA: compact previous tips | current tufts | previous seeds.
        // Width and seed are immutable. Reuse their slot for the frame ID.
        if(cap!=0u){
            let old=cap*8u+i*3u;
            let point=scratch[old];
            let axis=scratch[old+2u];
            let valid=u32(axis.z)+1u==eye.epoch&&all(point.xz==scratch[src].xz);
            scratch[slot*3u]=select(vec4f(0.),point,valid);
            scratch[slot*3u+1u]=scratch[old+1u];
            scratch[slot*3u+2u]=vec4f(axis.xy,scratch[src+2u].zw);
            scratch[old]=scratch[src];
            scratch[old+1u]=scratch[src+1u];
            scratch[old+2u]=vec4f(scratch[src+2u].xy,f32(eye.epoch),0.);
        }
    }
}
"""
    row[6]=''
    # Canonicalize the generated bank before archiving as well as bundling.
    def canonical(m):
        ids={}
        return re.sub(r'\b_e\d+\b',lambda var:'_e'+str(ids.setdefault(var[0],len(ids))),m[0])
    for entry in bank.values():
        for i in (5,6):
            entry[i]=re.sub(r'^fn .*?(?=^fn |\Z)',canonical,entry[i],flags=re.M|re.S)
    path.write_text(json.dumps(bank,separators=(',',':')))

def compile_gpu():
    tools=base/'tools/webgpu'
    modules=Path(os.environ.get('WIND_MODULES',here/'node_modules')).resolve()
    with tempfile.TemporaryDirectory() as temp:
        work=Path(temp)
        for f in ['convert.py','spv.cjs']:shutil.copy(tools/f,work/f)
        (work/'node_modules').symlink_to(modules,target_is_directory=True)
        code=guard.shader_text(here)+'\nconsole.log(JSON.stringify(programs))'
        programs=json.loads(subprocess.check_output(['node','-'],input=code.encode()))
        programs={k:v for k,v in programs.items() if not v.get('glOnly')}
        (work/'shaders.json').write_text(json.dumps(list(programs.values())))
        subprocess.run([sys.executable,'convert.py'],cwd=work,check=True)
        compute_roots(work/'gpu.json',list(programs).index('roots'))
        if checking:guard.require((work/'gpu.json').read_bytes()==(here/'bank.json').read_bytes(),'stale bank')
        else:shutil.copy(work/'gpu.json',here/'bank.json')
def archive(files):
    stream=io.BytesIO()
    with zipfile.ZipFile(stream,'w') as z:
        for name,data in files:
            zi=zipfile.ZipInfo(name,(2026,12,12,0,0,0))
            if name.endswith('.html'):
                # Write the same standard ZIP DEFLATE entry with libdeflate.
                compressed=release_gzip(data)[10:-8]
                zi.compress_type=zipfile.ZIP_DEFLATED
                zi.file_size=len(data)
                zi.compress_size=len(compressed)
                zi.CRC=zipfile.crc32(data)
                zi.header_offset=stream.tell()
                stream.write(zi.FileHeader(False))
                stream.write(compressed)
                z.filelist.append(zi)
                z.NameToInfo[name]=zi
                z.start_dir=stream.tell()
            else:
                method=zipfile.ZIP_STORED if name.endswith('.xz') else zipfile.ZIP_DEFLATED
                z.writestr(zi,data,compress_type=method,compresslevel=8)
    return stream.getvalue()
if '--gpu' in sys.argv:compile_gpu()
def pack(bank):
    # Keep only one copy of each WGSL function. Naga temporary numbers
    # are local to each function and vary between otherwise equal bodies.
    pool={}
    def parts(text):
        text=re.sub(r'(?m)^ +','',text)
        text=re.sub(r' +',' ',text)
        return [pool.setdefault(guard.shader_numbers(body),len(pool)) for body in re.split(r'(?=^fn )',text,flags=re.M)]
    data=json.loads(bank.read_text())
    for row in data.values():row[-2:]=[parts(x) for x in row[-2:]]
    # The LZMA window covers every shader. Keep whole functions contiguous
    # so repeated instruction runs also match across line boundaries.
    decode="((p,d)=>{p=p.map(b=>{let n=0;return b.replace(/_e(-?[0-9]+)/g,(_,d)=>'_e'+(n+=+d))});for(const row of Object.values(d))for(const k of [5,6])row[k]=row[k].map(i=>p[i]).join('');return d})"
    return decode+'('+','.join(json.dumps(x,separators=(',',':')) for x in (list(pool),data))+')'
code='const FW_WGSL='+pack(bank)+';\n'
if '--metal' in sys.argv:
    import delivery
    delivery.metal(here,code,Path(os.environ.get('WIND_MODULES',here/'node_modules')).resolve())
# Remove leading tabs from the bundled, pinned Three distribution.
# Preserve its licence and multiline literals. Source ZIP stays untouched.
def bundle(p):
    text=p.read_text()
    if p.name!='three.js' or '\\\n' in text:return text
    chunks=text.split(chr(96))
    if len(chunks)%2==0 or '\\`' in text:return text
    for i in range(0,len(chunks),2):
        # Only omit standalone commentary in the pinned library, outside
        # template literals. Preserve newlines, directives and the MIT notice.
        lines=chunks[i].split('\n')
        # The two edge fragments may be prose surrounding inline backticks.
        for j in range(1,len(lines)-1):
            line=lines[j].lstrip('\t')
            lines[j]='' if line.startswith('// ') and '@' not in line else line
        chunks[i]='\n'.join(lines)
    return chr(96).join(chunks)
code+='\n'.join(bundle(p) for p in engine)
def runtime(p):
    text=p.read_text()
    if p.name=='shaders.js':return guard.shader_text(here)
    if chr(96) not in text:text=re.sub(r'(?m)^ +','',text)
    return re.sub(r'^[ \t]*//[^\n]*','',text,flags=re.M)
code+='\n;(()=>{\n'+'\n'.join(runtime(p) for p in local)+'\n})();'
if checking:guard.materials(here,code)
def release_gzip(raw):
    # The public format stays gzip. Spend extra CPU offline, not at launch.
    import ctypes as c, ctypes.util
    name=c.util.find_library('deflate')
    guard.require(name,'Install libdeflate (release 1.23) before building')
    lib=c.CDLL(name)
    ptr=c.c_void_p
    lib.libdeflate_alloc_compressor.argtypes=[c.c_int]
    lib.libdeflate_alloc_compressor.restype=ptr
    lib.libdeflate_free_compressor.argtypes=[ptr]
    lib.libdeflate_free_compressor.restype=None
    compress=lib.libdeflate_gzip_compress
    compress.argtypes=[ptr,ptr,c.c_size_t,ptr,c.c_size_t]
    compress.restype=c.c_size_t
    buf=c.create_string_buffer(len(raw))
    ctx=lib.libdeflate_alloc_compressor(12)
    guard.require(ctx,'compressor allocation')
    try:
        size=compress(ctx,raw,len(raw),buf,len(buf))
        packed=buf.raw[:size]
        guard.require(size and gzip.decompress(packed)==raw,'gzip round trip')
        return packed
    finally:
        lib.libdeflate_free_compressor(ctx)
def pack_words(text,wide=False,source_order=False,section=None):
    # Deflate's 32 KiB history cannot span the engine, shaders and game.
    web=source_order and '\0' not in text
    token=re.compile(r'[a-zA-Z_$]{3,}\(?|[一-鿿，。、·？！]' if web else r'[a-zA-Z_$][\w$]{2,}',re.ASCII)
    # Generated WGSL repeats numbered names. THREE repeats properties with
    # and without parentheses. Keep gameplay and source dictionaries intact.
    if section==0:token=re.compile(r'[a-zA-Z_$][a-zA-Z_0-9$]{2,}\(?|[一-鿿，。、·？！]',re.ASCII)
    if section==1:token=re.compile(r'[a-zA-Z_$]{3,}|[一-鿿，。、·？！]',re.ASCII)
    tags=[i for i in range(1,32) if i not in (9,10)] if wide else list(range(14,32))
    width=128 if source_order else 96 if wide else 64
    counts=Counter(token.findall(text))
    if web:
        for w in counts:counts[w]*=len(w.encode())-2
    words=[w for w,n in counts.most_common(len(tags)*width)]
    if source_order:words.sort(key=lambda w:(w.endswith('('),w))
    table={w:chr(tags[i//width])+chr((0 if source_order else 32)+i%width) for i,w in enumerate(words)}
    data=' '.join(words)+'\n'+token.sub(lambda m:table.get(m[0],m[0]),text)
    guard.require(guard.expand_words(data,wide,source_order)==text,'word dictionary round trip')
    return data
# Minify only the local closure. Keep vendor, WGSL and property names verbatim.
tool=here/'node_modules/.bin/esbuild'
if not tool.exists():tool=shutil.which('esbuild')
guard.require(tool and subprocess.check_output([tool,'--version']).strip()==b'0.25.12','Install esbuild 0.25.12')
prefix,game=code.split('\n;(()=>{\n',1)
game=subprocess.check_output([tool,'--minify-identifiers','--minify-syntax','--minify-whitespace','--charset=utf8'],input=('(()=>{\n'+game).encode()).decode()
# Separate dictionaries keep the renderer's vocabulary out of gameplay slots.
cut=prefix.index('var THREE=')
# Keep the splash and failure controls immediately usable. The remaining CSS
# travels in the same lossless stream as the game and installs before startup.
template=(here/'shell.html').read_text()
front,tail=template.split('</style>',1)
at=front.index('#fail{')
at=front.index(chr(10),at)
template=front[:at]+'</style>'+tail
game='document.querySelector("style").textContent+='+json.dumps(front[at:],ensure_ascii=False)+';'+game
chunks=[prefix[:cut],prefix[cut:]+'\n;',game]
short=[' = ','this','const ']
packedCode='\0\0'.join(pack_words(p.replace(w,chr(127)),True,True,i) for i,(p,w) in enumerate(zip(chunks,short,strict=True)))
guard.require([guard.expand_words(p,True,True).replace(chr(127),w) for p,w in zip(packedCode.split('\0\0'),short,strict=True)]==chunks,'dictionary separator')
# LZMA-JS returns byte arrays for binary payloads. Pin size to terminate at the last byte.
plain=b'\0'+packedCode.encode()
raw=lzma.compress(plain,format=lzma.FORMAT_ALONE,filters=[dict(id=lzma.FILTER_LZMA1,dict_size=1<<21,lc=4,pb=0,nice_len=128,depth=150)])
raw=raw[:5]+len(plain).to_bytes(8,'little')+raw[13:]
digits=bytes(i for i in range(33,127) if i not in (39,60,92))
def encode91(data):
    # Split 27 of the 64 prefixes into two. Symbol probabilities are
    # 1/64 and 1/128, matching DEFLATE's integral code lengths in the ZIP.
    buf=bits=0
    out=bytearray()
    for v in data:
        buf|=v<<bits
        bits+=8
        while bits>=7:
            val=buf&63
            width=6 if val<37 else 7
            if width==7 and buf&64:val+=27
            out.append(digits[val])
            buf>>=width
            bits-=width
    if bits:out.append(digits[buf])
    return bytes(out)
payload=encode91(raw)
html=template.encode().replace(b'@@VERSION@@',version.encode()).replace(b'@@BYTES@@',str(len(raw)).encode()).replace(b'@@PAYLOAD@@',payload)
readme=(here/'README.md').read_bytes()
if checking:
    # Execute the actual JS unpacker separately, without starting the game.
    body=html.split(b'  const data=new TextDecoder')[1].split(b'  const code=')[0]
    reader=b"const bytes=require('fs').readFileSync(0);const data=new TextDecoder"+body+b'process.stdout.write(data)'
    guard.require(subprocess.check_output(['node','-e',reader],input=raw)==packedCode.encode(),'LZMA byte recovery')
    decode=html.split(b'  const code=data.split(')[1].split(b'  const script=')[0]
    decoder=b"const data=require('fs').readFileSync(0,'utf8');const code=data.split("+decode+b'process.stdout.write(code)'
    guard.require(subprocess.check_output(['node','-e',decoder],input=packedCode.encode())==''.join(chunks).encode(),'browser decoder')
    start=html.index(b"const encoded=")
    stop=html.index(b"const data=new TextDecoder",start)
    guard.require(subprocess.check_output(['node','-'],input=html[start:stop]+b'process.stdout.write(bytes)')==raw,'payload round trip')
guard.require(('v'+version).encode() in readme.splitlines()[0],'README version')
files=engine+local+([] if economy else [base/'AGENTS.md'])+[here/p for p in ('build.py','guard.py','quality.json','STANDARD.md','bank.json',
                                   'shell.html','README.md','capture.py','measure.py')+tuple(metrics)]

guide=readme.splitlines(keepends=True)[0]+'''轻量启动包另需同目录的 realms-100.js 和 audio。全内容单文件请用 windvale-all-1.0.0.html。
摇杆或 WASD 行走，拖动环视。空格跳跃，再按滑翔。E 互动，M 地图，P 旅拍。设置里可单独关音乐和音效。进度保存在本机。
完整音乐包见 https://lance-baba.github.io/fused-world/windvale/compare-'''.encode()+version.replace('.','').encode()+b'.html\n'
offline=archive([(f'windvale-{version}.html',html),('README.md',guide)])
def source_part(p):
    text=p.read_text()
    if p==bank:
        delta=guard.shader_numbers(text)
        guard.require(guard.shader_numbers(delta,True)==text,'shader archive round trip')
        return 'windvale/bank.delta',delta
    return str(p.relative_to(base)),text
bundleData='\0'.join(part for p in compressed for part in source_part(p))
guard.require(bundleData.count('\0')==2*len(compressed)-1,'NUL in source bundle')
# The package entry extracts only the build metadata. The normal build
# expands the rest using its registered file list.
# Separate dictionaries leave all source bytes intact.
split=bundleData.index('\0',len('windvale/r170.min')+1)
def encode(part,w='  '):return pack_words(part.replace(w,chr(127)),True,True).encode('gb18030')
lib=encode(bundleData[:split],'this')
encoded=b'WV6'+len(lib).to_bytes(4,'big')+lib+encode(bundleData[split:])
guard.require(guard.unpack5(encoded)==bundleData,'source encoding round trip')
bootstrap=b"""import lzma, runpy
from pathlib import Path

here=Path(__file__).resolve().parent
import re
raw=lzma.decompress((here/'sources.xz').read_bytes())
head,body=raw[7+int.from_bytes(raw[3:7],'big'):].decode('gb18030').split('\\n',1)
words=head.split()
parts=re.sub(r'[\\x01-\\x08\\x0b-\\x1f][\\x00-\\x7f]',lambda m:words[(ord(m[0][0])-(3 if ord(m[0][0])>10 else 1))*128+ord(m[0][1])],body).replace(chr(127),'  ').split('\\0')
sources=dict(zip(parts[1::2],parts[2::2],strict=True))
for name in ('guard.py','quality.json','build.py'):
    (here/name).write_text(sources['windvale/'+name])
runpy.run_path(str(here/'build.py'),run_name='__main__')
"""
source=archive([(str(p.relative_to(base)),p.read_bytes()) for p in files if p not in compressed and (not economy or p.name not in ('measure.py','capture.py'))]+[
    ('windvale/build.py',bootstrap),
    ('README.md',('Windvale '+version+'\n\n运行 python3 windvale/build.py 展开 sources.xz 中的源文件并构建。需要 Python 3.12 、libdeflate 1.23 和 esbuild 0.25.12。完整指南、历史制作卡、发布及验收工具见 Git 仓库。\n').encode()),
    ('windvale/sources.xz',lzma.compress(encoded,filters=[{'id':lzma.FILTER_LZMA2,'lc':4,'pb':0,'nice_len':128,'depth':190}]))])
for key,data in [('html',html),('offline',offline),('source',source)]:
    guard.require(len(data)<=q['budget'][key],f'{key} exceeds budget: {len(data)}')
products={'index.html':html,f'windvale-{version}.zip':offline,f'source-{version}.zip':source}
extra=subprocess.check_output([tool,'--minify','--charset=utf8'],input=realms.read_bytes())
guard.require(b'</script' not in extra.lower(),'unsafe script end')
whole=html.replace(b'<script>',b'<script>'+extra+b'\n',1)
guard.require(len(whole)<1000000 and len(extra)<120000,'island pack budget')
products.update({'realms-100.js':extra,f'windvale-all-{version}.html':whole})
prev=q['reference']['version']
old=out/f'windvale-{prev}.zip'
digest=q['reference']['sha256']
if old.exists():
    with zipfile.ZipFile(old) as z:
        guard.require(hashlib.sha256(z.read(f'windvale-{prev}.html')).hexdigest()==digest,'reference hash')
versions=[[prev,digest],[version,hashlib.sha256(html).hexdigest()]]
phone='' if packed.exists() else (here/'phone.html').read_text().replace('@@VERSIONS@@',json.dumps(versions))
if checking:subprocess.run(['node','--check','-'],input=phone.split('<script>')[1].split('</script>')[0].encode(),check=True)
stats=stages=''
if motion and '--public' in sys.argv:
    for kind,format_report in [('measure',lambda report:reports.results(report,versions,q['budget'])),('passes',lambda report:reports.timings(report,versions))]:
        name=f"{kind}-{version.replace('.','')}.json"
        guard.require('待复测' not in format_report(json.loads((out/name).read_bytes())),'Stale measurements '+name)
if not panels and not motion and not coast and not economy:
    report=(here/'performance.json').read_bytes()
    stats=reports.results(json.loads(report),versions,q['budget'])
    timestamps=(here/'passes.json').read_bytes()
    stages=reports.timings(json.loads(timestamps),versions)
    if '待复测' not in stages:products['passes-'+version.replace('.','')+'.json']=timestamps
    if '--public' in sys.argv:guard.require('待复测' not in stats+stages,'Run timing.py --record and measure.py --record for the current pair')
    if '待复测' not in stats:products['measure-'+version.replace('.','')+'.json']=report
if not packed.exists():products.update(pages.publish(q,(here/'STANDARD.md').read_text(),phone,stats+stages))
if '--plan' in sys.argv:checking=True
if not checking:out.mkdir(parents=True,exist_ok=True)
for name,data in products.items():
    if '--plan' in sys.argv:continue
    if checking:guard.require((out/name).read_bytes()==data,'stale output: '+name)
    else:(out/name).write_bytes(data)
    print(name,len(data))
if '--plan' in sys.argv or '--affected' in sys.argv and '--public' not in sys.argv:
    import verify
    verify.main('--plan' in sys.argv)
    sys.exit()
if '--reference' in sys.argv:
    extra=[flag for flag in ('--edges','--motion') if flag in sys.argv]
    subprocess.run([sys.executable,str(here/'reference.py'),*extra],check=True)
if '--play' in sys.argv:
    subprocess.run([sys.executable,str(here/'check.py')],check=True)
if '--media' in sys.argv or '--public' in sys.argv:
    import delivery
    names=delivery.media(q,out)
    if '--public' in sys.argv:
        if panels or coast or economy:
            import verify
            verify.require_pass()
            if economyCheck=='score-checks.py' or economyCheck in ('street-checks.py','falls-checks.py','guide-checks.py','reef-checks.py','season-checks.py','school-checks.py'):names+=verify.soundtrack()
        if motion:names.extend(f"{kind}-{version.replace('.','')}.json" for kind in ('measure','passes'))
        delivery.public(q,out,list(products)+names)
