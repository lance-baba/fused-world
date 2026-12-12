"""Selective port of the supplied Bottle Sea (StarKnightt/bottle-sea, MIT)
standalone. This extracts its geometry construction routines without minifier
changes. Only the three.js aliases, data upload and renderer-specific bindings
are supplied by the v5 host. No separate engine is required.
"""
import re
import json


def between(s, start, end):
    pos = s.index(start)
    return s[pos:s.index(end,pos)]


def source(bottle):
    b = bottle
    math = between(b, 'var b8=(e,t=0,n=1)', 'function M8(')
    builder = 'var ' + between(b, 'Q={plaster:', 'build(){let e=new Br;')
    # Replace only the THREE packaging; v5 consumes flat typed arrays.
    builder += '''build(){
       return {position:new Float32Array(this.pos), normal:new Float32Array(this.nrm),
        color:new Float32Array(this.tint), index:new Uint32Array(this.index),
        uv:new Float32Array(this.uvs),kind:new Float32Array(this.kind),
        wear:new Float32Array(this.wear)};
    }};'''
    builder = preallocate(builder)
    places = between(b, 'var $={x:149,lipY:', 'function b5(')
    boats = between(b, 'var x5=[.84,.82,.76]', 'function E5(') + between(b, 'var k5=[[-152,-33', 'function A5(')
    return '''// Bottle Sea (StarKnightt/bottle-sea, MIT) · exact static town construction.
function originalTown(){
 const {Vector3:j, Matrix4:nn, Quaternion:Nt}=THREE;
''' + math + builder + places + boats + '''
 const data=new W8(800000), seed=C8(2024);
 s5(data,seed); h5(data,seed);
 const town=data.build();
 const mooredSeed=C8(88);
 town.boats=k5.map(([x,z,yaw,body,paint,l],i)=>({
   ...T5(mooredSeed,body,paint,l),x,z,yaw,i
 }));
 return town;
}
''' + 'const TOWN_SHADE='+json.dumps(shader(bottle))+';\n'


def shader(bottle):
    """Translate the supplied builtShade WGSL body, retaining the source
    material branches and constants. Substitute v5 sky and shadow calls.
    """
    s = between(bottle, '  let shift = vec2f(wp.x, wp.z) * 0.0071;', '  return vec4f(out, 2.0 + log')
    s = s.replace('  if (bottleOutside(wp, clip)) { discard; }', '')
    s = s.replace('textureSample(nz, sr, ', 'texture(u_bottleNoise2D, ')
    s = s.replace('smoothstep(2.4, 0.0, uvv.y)', '(1.0 - smoothstep(0.0, 2.4, uvv.y))')
    s = s.replace('smoothstep(2.2, 0.0, uvv.y + (n2.r - 0.5) * 2.2)', '(1.0 - smoothstep(0.0, 2.2, uvv.y + (n2.r - 0.5) * 2.2))')
    s = re.sub(r'let shadow = sunShadow\(.*?;', '''let shadow = pbrEvaluateSunShadow(u_shadowMap,u_shadowMatrix,u_shadowEnabled,
        vWorld + normalize(nrm) * (dot(nrm,V)>0.0?0.1125:-0.1125),vec3(0.0),gl_FragCoord.xy);''', s)
    s = re.sub(r'let sky = skyWithClouds\(.*?;', 'let sky = bottleAtmos(normalize(up),sun,zen,hor,glow);', s)
    s = s.replace('= aerial(', '= bottleAerial(')
    s = re.sub(r'\bvec([234])f\b',r'vec\1',s).replace('i32(', 'int(')
    types = {
        'vec2': 'shift grain id k',
        'vec3': 'toEye V n T B col rubble c green amb out R up sky inside',
        'vec4': 'n1 n2 n3 n4 bx by leafN cobN',
        'int': 'm',
    }
    names = {word:t for t,words in types.items() for word in words.split()}
    s = re.sub(r'\b(?:let|var) (\w+) = ',lambda m:names.get(m[1],'float')+' '+m[1]+' = ',s)
    s = re.sub(r'\bout\b','litColor',s)
    s = re.sub(r'\bnear\b','nearView',s)
    return '''
vec3 builtShade(vec3 wp, vec3 nrm, vec3 tint, float kind, vec2 uvv, vec2 wear, vec3 cam,
  vec3 sun, vec3 sunCol, vec3 zen, vec3 hor, vec3 glow, float golden,
  float fog, vec3 skyAmb, vec3 gndAmb) {
''' + s + '''  return litColor;
}
'''


def preallocate(builder):
    # The original emits 796591 vertices for this exact seed. Preallocating
    # avoids array doubling on mobile. Grow if a platform variation in math
    # ever crosses the expected count. Keep writes in the original order.
    init = between(builder, 'constructor(){this.pos=', 'this.matrix=new nn')
    builder = builder.replace(init, '''constructor(capacity=2880){
      this.capacity=capacity;
      this.allocate(capacity);this.count=0;this.i=0;''')
    builder = builder.replace('setWear(e,t){', '''allocate(n){
      const copy=(old,length,T=Float32Array)=>{const a=new T(length);if(old)a.set(old);return a};
      this.pos=copy(this.pos,n*3);this.nrm=copy(this.nrm,n*3);this.tint=copy(this.tint,n*3);
      this.uvs=copy(this.uvs,n*2);this.kind=copy(this.kind,n);this.wear=copy(this.wear,n*2);
      this.index=copy(this.index,n*2,Uint32Array);
    }
    setWear(e,t){''')
    vertex = between(builder,'return this.pos.push(', '}face(e,t,')
    builder = builder.replace(vertex, '''if(this.count===this.capacity)this.allocate(this.capacity+=16384);
      const v=this.count++,p=v*3,q=v*2;
      this.pos[p]=o.x;this.pos[p+1]=o.y;this.pos[p+2]=o.z;
      this.nrm[p]=s.x;this.nrm[p+1]=s.y;this.nrm[p+2]=s.z;
      this.tint[p]=n[0];this.tint[p+1]=n[1];this.tint[p+2]=n[2];
      this.uvs[q]=i;this.uvs[q+1]=a;this.kind[v]=r;
      this.wear[q]=this.age;this.wear[q+1]=this.top;return v;''')
    builder = builder.replace('this.uvs.length','this.count*2')
    def write(m):
        return '{'+''.join('this.index[this.i++]='+expr+';' for expr in m[1].split(','))+'}'
    builder = re.sub(r'this.index\.push\(([^()]+)\)',write,builder)
    for name, size in [('pos',3),('nrm',3),('tint',3),('uvs',2),('wear',2),('kind',1)]:
        builder=builder.replace('new Float32Array(this.'+name+')','this.'+name+'.subarray(0,this.count*'+str(size)+')')
    return builder.replace('new Uint32Array(this.index)','this.index.subarray(0,this.i)')
