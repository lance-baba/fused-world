"""Windvale only. Build into docs/windvale without rebuilding the parent release."""
import gzip,base64,json,subprocess,shutil,tempfile,sys,os,zipfile,io
from pathlib import Path

here=Path(__file__).resolve().parent
base=here.parent
out=base/'docs/windvale'
engine=[base/'src'/f for f in ['three.js','gpu.js','sound.js']]
local=[here/f for f in ['shaders.js','valley.js','ranges.js','cascades.js','atmosphere.js','woodland.js','details.js','traveller.js','wildlife.js','birds.js','hamlet.js','village-life.js','adventure.js']]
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
        shutil.copy(work/'gpu.json',here/'bank.json')
def archive(files):
    stream=io.BytesIO()
    with zipfile.ZipFile(stream,'w') as z:
        for name,data in files:
            zi=zipfile.ZipInfo(name,(2026,12,12,0,0,0))
            z.writestr(zi,data,compress_type=zipfile.ZIP_DEFLATED,compresslevel=8)
    return stream.getvalue()
if '--gpu' in sys.argv:compile_gpu()
code='const FW_WGSL='+ (here/'bank.json').read_text()+';\n'
code+='\n'.join(p.read_text() for p in engine)
code+='\n;(()=>{\n'+'\n'.join(p.read_text() for p in local)+'\n})();'
payload=base64.b64encode(gzip.compress(code.encode(),compresslevel=9,mtime=0))
html=(here/'shell.html').read_bytes().replace(b'@@PAYLOAD@@',payload)
files=engine+local+[here/p for p in ('build.py','bank.json','shell.html','README.md','check.py')]+[base/'tools/webgpu'/p for p in ('convert.py','spv.cjs')]
out.mkdir(parents=True,exist_ok=True)
for name,data in [('index.html',html),('windvale-0.1.10.zip',archive([('windvale-0.1.10.html',html),('README.md',(here/'README.md').read_bytes())])),('source-0.1.10.zip',archive((str(p.relative_to(base)),p.read_bytes()) for p in files))]:
    if '--check' in sys.argv:assert (out/name).read_bytes()==data,name
    else:(out/name).write_bytes(data)
    print(name,len(data))
