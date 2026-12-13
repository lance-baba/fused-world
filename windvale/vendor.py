"""Rebuild the pinned Windvale-only Three.js subset from the parent's r170."""
import re,subprocess,sys
from pathlib import Path
here=Path(__file__).resolve().parent
src=(here.parent/'src/three.js').read_text()
assert subprocess.check_output([sys.argv[1],'--version']).strip()==b'0.25.12'
used=set(re.findall(r'THREE\.(\w+)','\n'.join(f.read_text() for f in here.glob('*.js'))))
code,n=re.subn(r'const THREE=\{([^}]+)\};',lambda m:'return {Matrix3,Frustum,DataUtils,'+','.join(k for k in m[1].split(',') if k in used)+'};',src)
assert n==1
code='const THREE=(()=>{'+code+'})();'
data=subprocess.check_output([sys.argv[1],'--minify','--tree-shaking=true','--legal-comments=inline','--format=iife','--global-name=THREE'],input=code.replace('const THREE=','module.exports=',1).encode())
assert b'Copyright 2010' in data
data=b"\n".join(line.rstrip() for line in data.split(b"\n"))
(here/'r170.min').write_bytes(data+b'\nconst {Matrix3,Frustum,DataUtils}=THREE;\n')
