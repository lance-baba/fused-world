"""Reconstruct the supplied v5 terrain from Bottle Sea's own Surface Nets worker.
Input: original v5 host JS (with full blob), original Bottle Sea single-file HTML.
Call await restoreTerrain(stage) once before buildBottleIsland().
"""
from pathlib import Path
import array
import base64
import hashlib
import json
import re
import sys

# Nonempty jobs for the original low settings (voxel 2.1, chunk size 32).
ACTIVE = [2,3,4,5,19,20,21,22,23,36,37,38,39,40,54,55,56,57,72,73,74,75,90,91,92,93,94,108,109,110,111,112,113,114,126,127,128,129,130,131,132,136,137,144,145,146,147,148,149,150,153,154,155,156,157,162,163,165,166,167,168,171,172,173,174,175,180,181,184,185,186,187,189,190,191,192,193,198,199,200,201,202,204,205,208,209,210,211,217,218,219,220,221,222,223,235,236,237,238,239,240,254,255,256]


def signatures(raw, sectors):
    out = []
    for sector in sectors:
        start = sector["offset"]
        nv = sector['verts']
        stats = []
        for kind, count in [('H',nv*3), ('h',nv*3), ('B',nv), ('B',nv), ('I',sector['idx'])]:
            vals=array.array(kind)
            end=start+count*vals.itemsize
            vals.frombytes(raw[start:end])
            if sys.byteorder != 'little':
                vals.byteswap()
            stats.append([sum(vals),sum(v*v for v in vals),sum(i*v for i,v in enumerate(vals))])
            start=end
        out.append(stats)
    return out


def patch(host: str, bottle: str) -> str:
    start=host.index('const BOTTLE_ISLAND_PACK = {')
    end=host.index('\n};',start)+3
    pack=host[start:end]
    blob=re.search(r'blob: "([a-zA-Z0-9+/=]+)"',pack)[1]
    raw=base64.b64decode(blob)
    sectors=json.loads(re.search(r'sectors: (\[.+\])',pack)[1])
    assert len(raw)==5063930 and len(sectors)==8
    worker=json.loads(bottle.split('var M9=',1)[1].split(',N9=typeof self',1)[0])
    assert 'self.onmessage=' in worker and '</script' not in worker.lower()
    code=(BOOT.replace('__SOURCE__',worker).replace('__LEN__',str(len(raw)))
          .replace('__DIGEST__',hashlib.sha256(raw).hexdigest())
          .replace('__JOBS__',json.dumps(ACTIVE))
          .replace('__STATS__',json.dumps(signatures(raw,sectors))))
    return host[:start]+pack.replace(blob,'')+code+host[end:]


BOOT = r"""
// StarKnightt/bottle-sea (MIT), original embedded terrain worker.
function v5SurfaceNets(self) {
__SOURCE__
}
async function restoreTerrain(stage=()=>{}){
  const pack=BOTTLE_ISLAND_PACK;
  if(pack.blob)return;
  const length=__LEN__,hash='__DIGEST__';
  async function exact(bytes){
    if(bytes?.length!==length || !globalThis.crypto?.subtle)return false;
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')===hash;
  }
  // Storage is optional; a private or stalled IndexedDB must not block startup.
  function cache(value){
    return new Promise(resolve=>{
      const req=indexedDB.open('fw5-terrain',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('sdf');
      req.onblocked=req.onerror=()=>resolve(null);
      req.onsuccess=()=>{
        const db=req.result;
        try{
          const store=db.transaction('sdf',value?'readwrite':'readonly').objectStore('sdf');
          const result=value?store.put(value,hash):store.get(hash);
          result.onsuccess=()=>resolve(result.result);
          result.onerror=()=>resolve(null);
        }catch{resolve(null)}finally{db.close()}
      };
    });
  }
  function install(bytes){
    const blocks=[];
    for(let i=0;i<bytes.length;i+=16384)blocks.push(String.fromCharCode(...bytes.subarray(i,i+16384)));
    pack.blob=btoa(blocks.join(''));
  }
  stage('读取 Bottle Sea 海岛地形…');
  const saved=await Promise.race([cache().catch(()=>null),new Promise(r=>setTimeout(()=>r(null),220))]);
  if(await exact(saved)){install(saved);return}
  // Keep accumulated floating point coordinates, matching the author's traversal.
  const active=new Set(__JOBS__),jobs=[];
  let id=0;
  for(let x=-490,i=0;x<480;x+=67.2,i++)
    for(let y=-5;y<108;y+=67.2)
      for(let z=-285,k=0;z<285;z+=67.2,k++){
        if(active.has(id++)) jobs.push({id:jobs.length,x,y,z,n:32,h:2.1,key:Math.floor(i/5)+3*Math.floor(k/3)});
      }
  const meshes=new Array(jobs.length);
  let count=0;
  function receive({id,mesh}){
    meshes[id]=mesh;
    if(++count%4===0)stage('生成原版海岛地形 '+count+'/'+jobs.length+'…');
  }
  async function parallel(){
    const url=URL.createObjectURL(new Blob(['('+v5SurfaceNets.toString()+')(self);'],{type:'text/javascript'}));
    const workers=[];
    try{
      let next=0;
      const cores=Math.min(3,Math.max(1,(navigator.hardwareConcurrency||4)-1));
      await Promise.all(Array.from({length:cores},()=>new Promise((resolve,reject)=>{
        const worker=new Worker(url);
        workers.push(worker);
        function send(){if(next<jobs.length)worker.postMessage(jobs[next++]);else resolve()}
        worker.onmessage=e=>{receive(e.data);send()};
        worker.onerror=worker.onmessageerror=e=>{e.preventDefault?.();reject(Error('地形线程无法启动'))};
        send();
      })));
    }finally{for(const worker of workers)worker.terminate();URL.revokeObjectURL(url)}
  }
  try{await parallel()}catch{
    // No blob: workers, e.g. an embedded browser, run the same code in slices.
    const local={postMessage:receive};
    v5SurfaceNets(local);
    count=0;
    for(const job of jobs){local.onmessage({data:job});await new Promise(r=>setTimeout(r,0))}
  }
  const bytes=new Uint8Array(length),ref=__STATS__;
  const check=(ok)=>{if(!ok)throw Error('海岛重建与 v5 网格不一致')};
  for(let s=0;s<pack.sectors.length;s++){
    const {verts:v,idx,key,offset}=pack.sectors[s];
    const pos=new Uint16Array(bytes.buffer,offset,3*v);
    const norm=new Int16Array(bytes.buffer,offset+6*v,3*v);
    const ao=new Uint8Array(bytes.buffer,offset+12*v,v);
    const sky=new Uint8Array(bytes.buffer,offset+13*v,v);
    // The v5 format doesn't align every index block to four bytes.
    const inds=new Uint32Array(idx);
    let b=0,d=0;
    for(const j of jobs){
      if(j.key!==key)continue;
      const mesh=meshes[j.id];
      check(mesh && mesh.position.length===3*mesh.ao.length && mesh.normal.length===mesh.position.length && mesh.sky.length===mesh.ao.length);
      for(let i=0;i<mesh.position.length;i++){
        const k=i%3,lo=pack.bboxMin[k];
        const q=Math.round((mesh.position[i]-lo)/(pack.bboxMax[k]-lo)*65535);
        const n=Math.round(mesh.normal[i]*32767);
        check(q>=0&&q<=65535&&n>=-32767&&n<=32767);
        pos[3*b+i]=q;norm[3*b+i]=n;
      }
      for(let i=0;i<mesh.ao.length;i++){
        const a=Math.round(mesh.ao[i]*255),u=Math.round(mesh.sky[i]*255);
        check(a>=0&&a<=255&&u>=0&&u<=255);
        ao[b+i]=a;sky[b+i]=u;
      }
      for(const n of mesh.index){check(n>=0&&n<mesh.ao.length);inds[d++]=n+b}
      b+=mesh.ao.length;
      meshes[j.id]=null;
    }
    check(b===v&&d===idx);
    bytes.set(new Uint8Array(inds.buffer),offset+14*v);
    [pos,norm,ao,sky,inds].forEach((arr,k)=>{
      let sum=0,square=0,weighted=0;
      for(let i=0;i<arr.length;i++){const a=arr[i];sum+=a;square+=a*a;weighted+=i*a}
      const [a,b,c]=ref[s][k],eps=k===4?0:3;
      check(Math.abs(sum-a)<=eps && Math.abs(square-b)<=eps*131071 && Math.abs(weighted-c)<=eps*arr.length);
    });
  }
  if(await exact(bytes))cache(bytes).catch(()=>{});
  else if(globalThis.crypto?.subtle)console.warn('海岛属性存在平台舍入差异，未缓存。');
  install(bytes);
}
"""
