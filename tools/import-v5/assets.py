"""Losslessly repack the original v5 embedded geometry for outer gzip.
No mesh simplification, normal approximation, reordering, or material changes.
Call pack(host_js). Run this file with the extracted host as argument to
compare the original buffers with the reconstructed ones under Node.js.
"""
import base64
import gzip
import hashlib
import json
import math
import re
import struct
import subprocess
import sys
import zlib
from pathlib import Path


def _b64(data):
    return base64.b64encode(data).decode('ascii')


def _planes(channel, width, delta):
    # The GPU buffers are interleaved little-endian words. Separate each
    # byte plane so that slowly changing high bytes compress independently.
    if delta:
        channel = [n - prev for n, prev in zip(channel, [0] + channel)]
    return b''.join(bytes((n >> shift) & 255 for n in channel)
                    for shift in range(0, 8 * width, 8))


class _Encoder:
    def __init__(self, blob):
        self.raw = base64.b64decode(blob)
        self.data = bytearray()
        self.layout = []

    def channels(self, offset, width, count, *channels, mode=0):
        flags = 0
        for j, channel in enumerate(channels):
            values = list(channel)
            size = min(width, 2)
            assert len(values) == count
            assert min(values) >= -(1 << (size * 8 - 1)) and max(values) < 1 << (size * 8)
            raw, dif = (_planes(values, size, d) for d in (False, True))
            # Choose per channel because uniform/repeated values can favour
            # absolute encoding, even in spatially coherent meshes.
            def cost(src):
                return len(zlib.compress(base64.b64encode(src), 3))
            if cost(dif) < cost(raw):
                flags |= 1 << j
                raw = dif
            self.data.extend(raw)
        self.layout.append([offset, width, count, len(channels), flags, mode])

    def array(self, offset, width, count, components):
        form = {1:'B', 2:'H', 4:'I'}[width]
        values = struct.unpack_from('<' + str(count * components) + form, self.raw, offset)
        self.channels(offset, width, count, *(values[i::components] for i in range(components)))

    def trees(self, meta):
        assert meta['blobBytes'] == len(self.raw)
        for t in meta['trees']:
            n = t['vertexCount']
            A = t['arrays']
            off = lambda key: A[key]['off']
            # Several tree meshes duplicate triangle vertices. Encode a
            # stream of backreference distances and each distinct record
            # once. Keep separate streams for normals (split at creases).
            positions, wind, phase = (struct.unpack_from('<' + str(3*n) + fmt, self.raw, off(key))
                                      for key, fmt in [('position','H'), ('wind','H'), ('windPhase','h')])
            # Integer fixed-point predictor for phase. No reliance on
            # choosing identical floating-point rounding in Python and JS.
            m = [round(x*32767/t['phaseScale']/65535*65536) for x in t['bboxSize']]
            c = [round(x*32767/t['phaseScale']*65536) for x in t['bboxMin']]
            residual = [(phase[k] - ((p*m[k%3]+c[k%3]+32768)//65536)) & 65535
                        for k,p in enumerate(positions)]
            rows = [positions[k:k+3]+wind[k:k+3]+tuple(residual[k:k+3]) for k in range(0,3*n,3)]
            self.deduplicate(n, rows, [off('position'),off('wind'),off('windPhase')])
            self.layout.append([off('windPhase'),0,n,0,0,5,off('position'),m,c])
            nor = off('normal')
            self.deduplicate(n, struct.iter_unpack('<3H', self.raw[nor:nor+6*n]), [nor], normals=True)
            for name in ['windOrigin','tint','kind','windRandom','index']:
                a = A[name]
                width = {'u8':1, 'i16':2, 'u16':2, 'u32':4}[a['type']]
                count = n if name != 'index' else t['triangleCount'] * 3
                self.array(a['off'], width, count, 1 if name in ('kind', 'windRandom', 'index') else 3)

    def deduplicate(self, n, rows, offsets, normals=False):
        stream = []
        distinct = []
        last = {}
        for i,row in enumerate(rows):
            stream.append(i - last.get(row,i))
            if row not in last:
                distinct.append(row)
            last[row] = i
        for j,off in enumerate(offsets):
            if normals:
                raw = b''.join(struct.pack('<3H', *row) for row in distinct)
                self.normals(raw, off, len(distinct))
            else:
                self.channels(off, 2, len(distinct), *([r[k] for r in distinct] for k in range(j*3,j*3+3)))
        self.channels(0,2,n,stream,mode=4)
        self.layout[-1].append(offsets)

    def normals(self, raw, off, n):
        # Recover the largest component from its exact signed residual.
        u, v, meta = [], [], []
        for normal in struct.iter_unpack('<hhh', raw):
            k = max(range(3), key=lambda i: abs(normal[i]))
            x, y, z = normal[(k+1)%3], normal[(k+2)%3], normal[k]
            approx = round(math.sqrt(32767**2 - x*x - y*y))
            residual = abs(z) - approx
            assert -1 <= residual <= 1
            u.append(x)
            v.append(y)
            meta.append(((residual + 1) * 2 + (z < 0)) * 3 + k)
        self.channels(off, 2, n, u, v, mode=1)
        self.channels(off, 1, n, meta, mode=2)

    def island(self, sectors):
        for s in sectors:
            n, o = s['verts'], s['offset']
            self.array(o, 2, n, 3)
            self.normals(self.raw[o+6*n:o+12*n], o+6*n, n)
            self.array(o+12*n, 1, n, 1)
            self.array(o+13*n, 1, n, 1)

            # Surface nets emitted two triangles per quad. Store their
            # common diagonal, exact winding, and parallelogram residual.
            start = o + 14*n
            quads = struct.iter_unpack('<6I', self.raw[start:start+4*s['idx']])
            last, advance, edge1, edge2, residuals = 0, [], [], [], []
            for a,b,c,d,e,f in quads:
                flip = b == f
                assert a == d and (flip or c == e)
                B, C, D = (c,b,e) if flip else (b,c,f)
                assert C >= last
                advance.append((C - last) * 2 + flip)
                edge1.append(C - B)
                edge2.append(C - D)
                residuals.append(a - B - D + C)
                last = C
            self.channels(start, 4, s['idx']//6, advance, edge1, edge2, residuals, mode=3)

    def expression(self):
        return 'fwRestoreBytes(%d,%s,"%s")' % (len(self.raw), json.dumps(self.layout,separators=(',',':')), _b64(self.data))


_DECODER = r"""
// Reconstruct both original asset strings before the unchanged v5 loaders run.
function fwRestoreBytes(size, layout, encoded) {
  const src = atob(encoded), bytes = new Uint8Array(size), out = new DataView(bytes.buffer);
  let read = 0, columns = [];
  for (const [base, stride, n, channels, flags, mode, extra, m, c] of layout) {
    if (mode !== 2) columns = [];
    for (let j=0; j<channels; ++j) {
      const col = new Uint16Array(n);
      let last = 0;
      for (let i=0; i<n; ++i) {
        let x = src.charCodeAt(read+i);
        if (stride > 1) x += src.charCodeAt(read+n+i) << 8;
        last = col[i] = (x + ((flags & (1<<j)) ? last : 0)) & (stride===1 ? 255 : 65535);
      }
      if (!mode) {
        for (let i=0, p=base+j*stride; i<n; ++i, p+=channels*stride) {
          if (stride===1) bytes[p] = col[i];
          else if (stride===2) out.setUint16(p,col[i],true);
          else out.setUint32(p,col[i],true);
        }
      } else columns.push(col);
      read += n*Math.min(stride,2);
    }
    if (mode === 2) {
      const [u,v,meta] = columns;
      for (let i=0,p=base; i<n; ++i,p+=6) {
        const x=u[i]<<16>>16, y=v[i]<<16>>16, k=meta[i]%3;
        const z=Math.round(Math.sqrt(1073676289-x*x-y*y))+Math.floor(meta[i]/6)-1;
        out.setInt16(p+2*k,Math.floor(meta[i]/3)&1?-z:z,true);
        out.setInt16(p+2*((k+1)%3),x,true);
        out.setInt16(p+2*((k+2)%3),y,true);
      }
    }
    if (mode === 4) {
      for (const start of extra) {
        // Read the compact prefix before its duplicate expansion rewrites it.
        const compact = bytes.slice(start,start+6*n);
        let cursor=0;
        for(let i=0,p=start;i<n;++i,p+=6) {
          const back=columns[0][i];
          if (back) bytes.copyWithin(p,p-6*back,p-6*back+6);
          else {bytes.set(compact.subarray(cursor,cursor+6),p);cursor+=6;}
        }
      }
    }
    if (mode === 5) {
      for(let i=0;i<3*n;++i) {
        const p=base+i*2, q=out.getUint16(extra+i*2,true);
        const pred=Math.floor((q*m[i%3]+c[i%3]+32768)/65536);
        out.setUint16(p,out.getUint16(p,true)+pred,true);
      }
    }
    if (mode === 3) {
      const [step,dx,dy,residual] = columns;
      let c=0;
      for (let i=0,p=base; i<n; ++i,p+=24) {
        c += step[i]>>1;
        const flip=step[i]&1, b=c-dx[i], d=c-dy[i], a=b+d-c+(residual[i]<<16>>16);
        out.setUint32(p,a,true);
        out.setUint32(p+4,flip?c:b,true);
        out.setUint32(p+8,flip?b:c,true);
        out.setUint32(p+12,a,true);
        out.setUint32(p+16,flip?d:c,true);
        out.setUint32(p+20,flip?c:d,true);
      }
    }
  }
  if (read !== src.length) throw Error('资源长度错误');
  const chunks = [];
  for(let i=0;i<size;i+=16384) chunks.push(String.fromCharCode.apply(null,bytes.subarray(i,i+16384)));
  return btoa(chunks.join(''));
}
"""


def _inputs(host):
    trees = re.search(r'const BAKED_TREES_B64 = ("[^"]+")',host)
    island = re.search(r'const BOTTLE_ISLAND_PACK = \{[^}]*?bboxMin: .*?\n  blob: ("[^"]*")',host,re.S)
    return trees,island


def pack(host: str) -> str:
    t, i = _inputs(host)
    tree = _Encoder(t[1][1:-1])
    tree.trees(json.loads(re.search(r'BAKED_TREES_META = (.*);',host)[1]))
    if not i or i[1] == '""':
        return host[:t.start()] + _DECODER + host[t.start():t.start(1)] + tree.expression() + host[t.end(1):]
    island = _Encoder(i[1][1:-1])
    island.island(json.loads(re.search(r'sectors: (\[.*\])',host)[1]))
    return (host[:t.start()] + _DECODER + host[t.start():t.start(1)] + tree.expression()
            + host[t.end(1):i.start(1)] + island.expression() + host[i.end(1):])


def verify(host):
    out = pack(host)
    exprs = re.findall(r'fwRestoreBytes\(\d+,.*?\)', out)
    assert len(exprs) in (1,2)
    checks = _DECODER + '\n' + '\n'.join(
        "console.log(require('node:crypto').createHash('sha256').update(" + code + ").digest('hex'))"
        for code in exprs)
    got = subprocess.check_output(['node','-'], input=checks, text=True).splitlines()
    for name,source,code,digest in zip(['trees','island'],_inputs(host),exprs,got):
        original = source[1][1:-1].encode()
        assert hashlib.sha256(original).hexdigest() == digest
        print(name, 'identical Base64 SHA256',digest,'gzip',len(gzip.compress(original)),len(gzip.compress(code.encode())))
    for body in [host,out]:
        print('host',len(body.encode()),'gzip',len(gzip.compress(body.encode())))


if __name__ == '__main__':
    verify(Path(sys.argv[1]).read_text())
