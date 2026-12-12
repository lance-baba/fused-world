import json,re,subprocess as sp,pathlib as pl,os,concurrent.futures
P=pl.Path
shaders=json.load(open('shaders.json'))
def hashcode(s):
 h=0
 for c in s:h=(31*h+ord(c))&0xffffffff
 return str(h)
def convert(i,q):
 defines=''.join('#define %s %s\n'%(k,v) for k,v in q['d'].items())+('#define USE_INSTANCING\n' if q['i'] else '')
 def clean(s):
  s=s.replace('#include <tonemapping_fragment>','fwTone();').replace('#include <colorspace_fragment>','fwSRGB();')
  s=sp.check_output(['cpp','-P','-undef','-'],input=(defines+s).encode()).decode()
  return re.sub(r'\b(highp|mediump|lowp)\b|precision\s+\w+\s+\w+;', '',s)
 v,f=map(clean,[q['v'],q['f']])
 attrs={};vary={};un={};sam={}
 def decl(s):
  def take(m):
   kind,t,names=m.groups()
   for name in names.split(','):
    name=name.strip()
    a=attrs if kind=='attribute' else vary if kind=='varying' else sam if 'sampler' in t else un
    a[name]=t
   return ''
  return re.sub(r'\b(uniform|attribute|varying)\s+(\w+)\s+([^;]+);',take,s)
 v,f=map(decl,[v,f])
 for name,t in dict(position='vec3',uv='vec2',normal='vec3',instanceMatrix='mat4').items():
  if re.search(r'\b'+name+r'\b',v):attrs[name]=t
 for name in ['modelMatrix','modelViewMatrix','projectionMatrix','viewMatrix','cameraPosition','normalMatrix','toneMappingExposure']:
  if re.search(r'\b'+name+r'\b',v+f) or name=='toneMappingExposure' and 'fwTone' in f:
   un[name]={'normalMatrix':'mat3','cameraPosition':'vec3','toneMappingExposure':'float'}.get(name,'mat4')
 if 'uBakedHeight[5]' in un:
  un['uBakedHeight[5]']='vec4'
  v=re.sub(r'uBakedHeight\[([^\]]+)\]',r'uBakedHeight[\1].x',v)
 if not un:un['dummy']='float'
 for name,t in un.items():
  if t=='bool':
   un[name]='int';f=re.sub(r'\b'+name+r'\b','('+name+'!=0)',f)
 pre='#version 450\nlayout(std140,binding=0) uniform Block{\n'
 names=[];offset=0
 for name,t in sorted(un.items(),key=lambda a:-dict(mat4=16,mat3=12,vec4=4,vec3=3,vec2=2).get(a[1],1)):
  size=dict(mat4=16,mat3=12,vec4=4,vec3=3,vec2=2).get(t,1)
  count=int(name.split('[')[1][:-1]) if '[' in name else 1
  pre+=t+' '+name+';\n'
  names.append([name.split('[')[0],offset,t,count])
  offset+=size*count
  if t=='vec3':pre+='float pad%d;\n'%offset;offset+=1
 pre+='};\n'
 for j,(name,t) in enumerate(sam.items()):
  pre+=f'layout(binding={1+j*2}) uniform texture{t[-2:]} T{name};layout(binding={2+j*2}) uniform sampler S{name};\n'
 def patch(s):
  s=re.sub(r'pbrEvaluateSunShadow\(\s*','pbrEvaluateSunShadow(',s)
  s=s.replace('q-128/2','q-ivec2(64)').replace('px%128','(px&ivec2(127))')
  for fn in ['pbrEvaluateSunShadow','pbrSampleSkyEnv','waveSample','field','foamOffsetSample','verge']:
   s=re.sub(r'\b'+fn+r'\(sampler2D (\w+),',fn+r'(texture2D T\1,sampler S\1,',s)
   s=re.sub(r'\b'+fn+r'\((\w+),',fn+r'(T\1,S\1,',s)
  s=re.sub(r'\btexture2D\(', 'texture(',s)
  def sample(m):
   fn,a=m.groups()
   return fn+'('+sam.get(a,'sampler2D')+'(T'+a+',S'+a+'),'
  return re.sub(r'\b(texture\w*|texelFetch)\(\s*(\w+)\s*,',sample,s)
 a='';j=0
 for name,t in attrs.items():
  if t=='mat4':
   a+=''.join(f'layout(location={j+k}) in vec4 im{k};\n' for k in range(4))
   v=v.replace('instanceMatrix','mat4(im0,im1,im2,im3)');j+=4;continue
  a+=f'layout(location={j}) in {t} {name};\n';j+=4 if t=='mat4' else 1
 varyio=''.join(f'layout(location={j}) DIR {t} {name};\n' for j,(name,t) in enumerate(vary.items()))
 vert=pre+a+varyio.replace('DIR','out')+patch(v).replace('void main(', 'void vertexBody(')+'\nvoid main(){vertexBody();gl_Position.z=(gl_Position.z+gl_Position.w)*.5;'+('gl_Position.y=-gl_Position.y;' if q['rt'] else '')+'}'
 tone='' if 'fwTone' not in f else '''
void fwTone(){
 mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777);
 mat3 b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
 vec3 x=a*(fwColor.rgb*(toneMappingExposure/.6));
 fwColor.rgb=clamp(b*((x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081)),0.,1.);
}
'''
 frag=pre+varyio.replace('DIR','in')+'layout(location=0) out vec4 fwColor;\n'+tone+'''
void fwSRGB(){vec3 c=fwColor.rgb;fwColor.rgb=mix(1.055*pow(max(c,vec3(0.)),vec3(.41666))-.055,c*12.92,lessThanEqual(c,vec3(.0031308)));}
'''+patch(f).replace('gl_FragColor','fwColor')
 P(str(i)+'.vert').write_text(vert)
 P(str(i)+'.frag').write_text(frag)
 key=hashcode(q['v']+q['f']+json.dumps(q['d'],separators=(',',':'))+str(int(q['i'])))
 return [key,names,offset,list(sam),attrs]
meta=[convert(i,q) for i,q in enumerate(shaders)]
json.dump(meta,open('meta.json','w'))
sp.run(['node','spv.cjs',*[str(i)+ext for i in range(len(meta)) for ext in ['.vert','.frag']]],check=True)
def run(f):
 r=sp.run(['node_modules/.bin/naga','--keep-coordinate-space',str(f),str(f)[:-4]+'.wgsl'],capture_output=True,env=dict(os.environ,NODE_NO_WARNINGS='1'))
 if r.returncode:raise RuntimeError(str(f)+r.stderr.decode())
with concurrent.futures.ThreadPoolExecutor(5) as pool:list(pool.map(run,P('.').glob('*.spv')))
out={}
for i,(key,*info) in enumerate(meta):
 def read(stage):
  s=P(f'{i}.{stage}.wgsl').read_text()
  s=re.sub(r'(T(?:shadowDepthTex|hillDepth|rockShadowMap|u_shadowMap)): texture_2d<f32>',r'\1: texture_depth_2d',s)
  s=re.sub(r'(textureLoad\(ThillDepth,.*?\));',r'vec4<f32>(\1);',s)
  s=re.sub(r'(textureSampleLevel\(TshadowDepthTex,.*), 0f\);',r'vec4<f32>(\1, 0i));',s)
  return 'diagnostic(off, derivative_uniformity);\n'+s
 out[key]=[i,*info,read('vert'),read('frag')]
assert len(out)==len(shaders)
json.dump(out,open('gpu.json','w'),separators=(',',':'))
