"""Windvale only. Build into docs/windvale without rebuilding the parent release."""
import re,lzma,gzip,base64,json,subprocess,shutil,tempfile,sys,os,zipfile,io
from pathlib import Path
import guard, pages, hashlib

here=Path(__file__).resolve().parent
base=here.parent
out=base/'docs/windvale'
engine=[base/'src'/f for f in ['three.js','sound.js']]
q=json.loads((here/'quality.json').read_text())
version=q['version']
local=guard.manifest(here,q)
# Keep the source ZIP compatible with ordinary unzip. The generated
# shader cache and large support files are stored as XZ streams.
bank=here/'bank.json'
compressed=(bank,engine[0],here/'check.py',here/'STANDARD.md')
for path in compressed:
    packed=path.with_suffix(path.suffix+'.xz')
    if not path.exists() and packed.exists():
        path.write_bytes(lzma.decompress(packed.read_bytes()))
checking='--check' in sys.argv or '--public' in sys.argv
def compute_roots(path,index):
    # Naga has already compiled the shared GLSL expressions. Replace only
    # its vertex entry, writing the five varyings to an instance stream.
    bank=json.loads(path.read_text())
    row=next(v for v in bank.values() if v[0]==index)
    module,entry=row[5].split('@vertex')
    names=re.findall(r'let _e[0-9]+ = (\w+);',entry)
    seed=re.search(r'(\w+) = sprig;',entry)[1]
    guard.require(len(names)==5 and 'fn prepareRoot()' in module,'unexpected root layout')
    row[5]=module+"""
@group(1) @binding(0) var<storage,read> seeds:array<vec4f>;
@group(1) @binding(1) var<storage,read_write> roots:array<array<vec4f,5>>;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid:vec3u){
    let i=gid.x;
    if(i>=arrayLength(&seeds)){return;}
    """+seed+""" = seeds[i];
    prepareRoot();
    roots[i]=array<vec4f,5>("""+', '.join(names)+""");
}
"""
    row[6]=''
    path.write_text(json.dumps(bank,separators=(',',':')))

def compile_gpu():
    tools=base/'tools/webgpu'
    modules=Path(os.environ.get('WIND_MODULES',here/'node_modules')).resolve()
    with tempfile.TemporaryDirectory() as temp:
        work=Path(temp)
        for f in ['convert.py','spv.cjs']:shutil.copy(tools/f,work/f)
        (work/'node_modules').symlink_to(modules,target_is_directory=True)
        code=local[0].read_text()+'\nconsole.log(JSON.stringify(programs))'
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
            z.writestr(zi,data,compress_type=zipfile.ZIP_DEFLATED,compresslevel=8)
    return stream.getvalue()
if '--gpu' in sys.argv:compile_gpu()
def pack(bank):
    # Keep only one copy of each WGSL function. Naga temporary numbers
    # are local to each function and vary between otherwise equal bodies.
    pool={}
    def parts(text):
        out=[]
        for body in re.split(r'(?=^fn )',text,flags=re.M):
            names={}
            body=re.sub(r'\b_e\d+\b',lambda m:'_e'+str(names.setdefault(m[0],len(names))),body)
            out.append(pool.setdefault(body,len(pool)))
        return out
    data=json.loads(bank.read_text())
    for row in data.values():row[-2:]=[parts(x) for x in row[-2:]]
    return '((p,d)=>{for(const a of Object.values(d))for(const i of [5,6])a[i]=a[i].map(k=>p[k]).join("");return d})('+json.dumps(list(pool),separators=(',',':'))+','+json.dumps(data,separators=(',',':'))+')'
code='const FW_WGSL='+pack(bank)+';\n'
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
    if p.name=='shaders.js':return text
    return re.sub(r'^[ \t]*//[^\n]*','',text,flags=re.M)
code+='\n;(()=>{\n'+'\n'.join(runtime(p) for p in local)+'\n})();'
if checking:guard.materials(here,code)
payload=base64.b64encode(gzip.compress(code.encode(),compresslevel=9,mtime=0))
html=(here/'shell.html').read_bytes().replace(b'@@PAYLOAD@@',payload).replace(b'@@VERSION@@',version.encode())
readme=(here/'README.md').read_bytes()
guard.require(('v'+version).encode() in readme.splitlines()[0],'README version')
files=engine+local+[base/'AGENTS.md']+[here/p for p in ('build.py','guard.py','pages.py','quality.json','STANDARD.md','bank.json',
                                   'shell.html','README.md','check.py','capture.py','reference.py','measure.py','phone.html','performance.json')]
files+=[base/'tools/webgpu'/p for p in ('convert.py','spv.cjs')]
offline=archive([(f'windvale-{version}.html',html),('README.md',readme)])
source=archive((str(p.relative_to(base))+'.xz',lzma.compress(p.read_bytes(),filters=[{'id':lzma.FILTER_LZMA2,'lc':4,'pb':0}]))
               if p in compressed else (str(p.relative_to(base)),p.read_bytes()) for p in files)
for key,data in [('html',html),('offline',offline),('source',source)]:
    guard.require(len(data)<=q['budget'][key],f'{key} exceeds budget: {len(data)}')
products={'index.html':html,f'windvale-{version}.zip':offline,f'source-{version}.zip':source}
prev=q['reference']['version']
old=out/f'windvale-{prev}.zip'
digest=q['reference']['sha256']
if old.exists():
    with zipfile.ZipFile(old) as z:
        guard.require(hashlib.sha256(z.read(f'windvale-{prev}.html')).hexdigest()==digest,'reference hash')
versions=[[prev,digest],[version,hashlib.sha256(html).hexdigest()]]
phone=(here/'phone.html').read_text().replace('@@VERSIONS@@',json.dumps(versions))
if checking:subprocess.run(['node','--check','-'],input=phone.split('<script>')[1].split('</script>')[0].encode(),check=True)
report=(here/'performance.json').read_bytes()
stats=pages.results(json.loads(report),versions,q['budget'])
if '--public' in sys.argv:guard.require('待复测' not in stats,'Run measure.py --record for the current pair')
if '待复测' not in stats:products['measure-'+version.replace('.','')+'.json']=report
products.update(pages.publish(q,(here/'STANDARD.md').read_text(),phone,stats))
if not checking:out.mkdir(parents=True,exist_ok=True)
for name,data in products.items():
    if checking:guard.require((out/name).read_bytes()==data,'stale output: '+name)
    else:(out/name).write_bytes(data)
    print(name,len(data))
if '--reference' in sys.argv:
    subprocess.run([sys.executable,str(here/'reference.py')],check=True)
if '--play' in sys.argv:
    subprocess.run([sys.executable,str(here/'check.py')],check=True)
if '--media' in sys.argv or '--public' in sys.argv:
    names=guard.media(q,out)
    if '--public' in sys.argv:guard.public(q,out,list(products)+names)
