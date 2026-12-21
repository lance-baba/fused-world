"""Rebuild the Windvale-only Three.js subset from the parent's pinned r170."""
import re,subprocess,sys
from pathlib import Path
here=Path(__file__).resolve().parent
src=(here.parent/'src/three.js').read_text()
assert "const REVISION = '170';" in src
assert subprocess.check_output([sys.argv[1],'--version']).strip()==b'0.25.12'
used=set(re.findall(r'THREE\.(\w+)','\n'.join(f.read_text() for f in here.glob('*.js'))))
# Keep declarations at module scope. Wrapping the whole library inside an
# exported function hides unused classes from esbuild's tree shaking.
names=sorted(used|{'Matrix3','Frustum','DataUtils'})
code,n=re.subn(r'const THREE=\{[^}]+\};','export {'+','.join(names)+'};',src)
assert n==1
data=subprocess.check_output([sys.argv[1],'--minify','--tree-shaking=true','--legal-comments=inline','--format=iife','--global-name=THREE'],input=code.encode())
assert b'Copyright 2010' in data and b'SPDX-License-Identifier: MIT' in data
data=b"\n".join(line.rstrip() for line in data.split(b"\n"))
data+=b'\nconst {Matrix3,Frustum,DataUtils}=THREE;\n'
subprocess.run(['node','-'],input=data+('if ('+'||'.join('THREE.'+k+'===undefined' for k in names)+')process.exit(1)').encode(),check=True)
(here/'r170.min').write_bytes(data)
