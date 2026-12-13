"""Windvale only. Build into docs/windvale without rebuilding the parent release."""
import lzma,gzip,base64,json,subprocess,shutil,tempfile,sys,os,zipfile,io
from pathlib import Path
import guard, pages

here=Path(__file__).resolve().parent
base=here.parent
out=base/'docs/windvale'
engine=[base/'src'/f for f in ['three.js','gpu.js','sound.js']]
q=json.loads((here/'quality.json').read_text())
version=q['version']
local=guard.manifest(here,q)
# Keep the source ZIP compatible with ordinary unzip. The generated
# shader cache is repetitive, so store that single entry as an XZ stream.
bank=here/'bank.json'
compressed=(bank,engine[0])
for path in compressed:
    packed=path.with_suffix(path.suffix+'.xz')
    if not path.exists() and packed.exists():
        path.write_bytes(lzma.decompress(packed.read_bytes()))
checking='--check' in sys.argv or '--public' in sys.argv
def compile_gpu():
    tools=base/'tools/webgpu'
    modules=Path(os.environ.get('WIND_MODULES',here/'node_modules')).resolve()
    with tempfile.TemporaryDirectory() as temp:
        work=Path(temp)
        for f in ['convert.py','spv.cjs']:shutil.copy(tools/f,work/f)
        (work/'node_modules').symlink_to(modules,target_is_directory=True)
        code=local[0].read_text()+'\nconsole.log(JSON.stringify(Object.values(programs)))'
        (work/'shaders.json').write_bytes(subprocess.check_output(['node','-'],input=code.encode()))
        subprocess.run([sys.executable,'convert.py'],cwd=work,check=True)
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
code='const FW_WGSL='+ (here/'bank.json').read_text()+';\n'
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
code+='\n;(()=>{\n'+'\n'.join(p.read_text() for p in local)+'\n})();'
if checking:guard.materials(here,code)
payload=base64.b64encode(gzip.compress(code.encode(),compresslevel=9,mtime=0))
html=(here/'shell.html').read_bytes().replace(b'@@PAYLOAD@@',payload).replace(b'@@VERSION@@',version.encode())
readme=(here/'README.md').read_bytes()
guard.require(('v'+version).encode() in readme.splitlines()[0],'README version')
files=engine+local+[base/'AGENTS.md']+[here/p for p in ('build.py','guard.py','pages.py','quality.json','STANDARD.md','bank.json',
                                   'shell.html','README.md','check.py','capture.py','reference.py')]
files+=[base/'tools/webgpu'/p for p in ('convert.py','spv.cjs')]
offline=archive([(f'windvale-{version}.html',html),('README.md',readme)])
source=archive((str(p.relative_to(base))+'.xz',lzma.compress(p.read_bytes()))
               if p in compressed else (str(p.relative_to(base)),p.read_bytes()) for p in files)
for key,data in [('html',html),('offline',offline),('source',source)]:
    guard.require(len(data)<=q['budget'][key],f'{key} exceeds budget: {len(data)}')
products={'index.html':html,f'windvale-{version}.zip':offline,f'source-{version}.zip':source}
products.update(pages.publish(q,(here/'STANDARD.md').read_text()))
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
