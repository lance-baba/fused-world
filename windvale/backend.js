// Windvale fork of src/gpu.js at 9ee9c56. Keep the parent release frozen.
// Native WebGPU backend for this scene's ShaderMaterial subset. Three.js
// continues to own the scene graph, camera, animation and CPU-side geometry.
async function makeGPU(canvas, onFailure,safe){
  if(!navigator.gpu)throw Error('浏览器未提供 WebGPU，请确认使用新版浏览器和 HTTPS。');
  const adapter=await navigator.gpu.requestAdapter({powerPreference:'high-performance'});
  if(!adapter)throw Error('无法获取 WebGPU 适配器。');
  // Timestamp queries are optional. Never require them to enter the game.
  let device;
  if(!safe&&adapter.features.has('timestamp-query')){
    try{device=await adapter.requestDevice({requiredFeatures:['timestamp-query']})}
    catch{device=await (await navigator.gpu.requestAdapter()).requestDevice()}
  }else device=await adapter.requestDevice();
  const queue=device.queue;
  device.lost.then(info=>onFailure(info.message||'WebGPU 设备已断开'));
  device.onuncapturederror=e=>onFailure(e.error.message);
  const context=canvas.getContext('webgpu'),screen=navigator.gpu.getPreferredCanvasFormat();
  context.configure({device,format:screen,alphaMode:'opaque'});
  const bank=FW_WGSL;
  const texCache=new WeakMap(),geometry=new WeakMap(),programs=new WeakMap(),pipes=new Map();
  const samplers=new Map(),targets=new WeakMap(),bindings=new WeakMap();
  const vp=new THREE.Matrix4(),planes=new Frustum(),normal=new Matrix3();
  let msaa,motion,epoch=0;
  let current=null,ratio=1,clear=true,alpha=1,depth,color=new THREE.Color(0);
  const info={render:{}};
  const create=(size,usage)=>device.createBuffer({size:Math.max(4,Math.ceil(size/4)*4),usage:usage|GPUBufferUsage.COPY_DST});
  // Once per second during an explicit local benchmark. Read a completed
  // pass asynchronously, without fencing normal play or storing device IDs.
  let timer;
  function stamp(){
    if(!api.timing||timer?.busy||!device.features.has('timestamp-query'))return;
    timer??={querySet:device.createQuerySet({type:'timestamp',count:2}),
      result:device.createBuffer({size:16,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC}),
      read:device.createBuffer({size:16,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})};
    timer.busy=true;
    return {querySet:timer.querySet,beginningOfPassWriteIndex:0,endOfPassWriteIndex:1};
  }
  async function collect(samples){
    try{
      await timer.read.mapAsync(GPUMapMode.READ);
      const [a,b]=new BigUint64Array(timer.read.getMappedRange());
      if(b>a)samples.push(Number(b-a)/1e6);
    }catch{}finally{timer.read.unmap();timer.busy=false}
  }
  function program(mat,instanced){
    let p=programs.get(mat);
    if(!p||p.instanced!==instanced||p.version!==mat.version){
      const s=mat.vertexShader+mat.fragmentShader+JSON.stringify(mat.defines||{})+Number(instanced);
      let key=0;
      for(let j=0;j<s.length;j++)key=(Math.imul(key,31)+s.charCodeAt(j))>>>0;
      if(!bank[key])throw Error('未编译的材质 '+key+' ('+mat.vertexShader.length+','+mat.fragmentShader.length+')');
      const [id,uniforms,size,textures,attrs,vert,frag]=bank[key];
      p={id,uniforms,size,textures,attrs,vert,frag,instanced,version:mat.version};
      programs.set(mat,p);
    }
    return p;
  }
  function image(w,h,format,layers=1,mips=1,volume=false){
    const texture=device.createTexture({size:[w,h,layers],dimension:volume?'3d':'2d',format,mipLevelCount:mips,
      usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|(volume?0:GPUTextureUsage.RENDER_ATTACHMENT)});
    return {texture,format,view:texture.createView(),base:texture.createView({mipLevelCount:1})};
  }
  const empty=image(1,1,'rgba8unorm'),emptyDepth=image(1,1,'depth32float');
  const mipPipes=new Map();
  function mipmaps(enc,item){
    const t=item.texture;
    if(t.mipLevelCount<2)return;
    let pipe=mipPipes.get(item.format);
    if(!pipe){
      const module=device.createShaderModule({code:`
        @group(0) @binding(0) var src:texture_2d<f32>;
        @vertex fn vs(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
          return vec4f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.,0.,1.);
        }
        @fragment fn fs(@builtin(position) p:vec4f)->@location(0) vec4f{
          let a=vec2i(p.xy)*2;
          return .25*(textureLoad(src,a,0)+textureLoad(src,a+vec2i(1,0),0)
           +textureLoad(src,a+vec2i(0,1),0)+textureLoad(src,a+vec2i(1),0));
        }`});
      pipe=device.createRenderPipeline({layout:'auto',vertex:{module},fragment:{module,targets:[{format:item.format}]}});
      mipPipes.set(item.format,pipe);
    }
    if(!item.levels){
      item.levels=[];let prev=item.base;
      for(let i=1;i<t.mipLevelCount;i++){
        const view=t.createView({baseMipLevel:i,mipLevelCount:1});
        const bind=device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[{binding:0,resource:prev}]});
        item.levels.push({view,bind});prev=view;
      }
    }
    for(const {view,bind} of item.levels){
      const pass=enc.beginRenderPass({colorAttachments:[{view,loadOp:'clear',storeOp:'store'}]});
      pass.setPipeline(pipe);pass.setBindGroup(0,bind);pass.draw(3);pass.end();
    }
  }
  function tex(t,isDepth=false){
    if(!t)return isDepth?emptyDepth:empty;
    if(t.localSurface)return t;
    let entry=texCache.get(t);
    if(entry?.target)return entry;
    if(entry&&entry.version===t.version)return entry;
    const im=t.image;
    if(t.isRenderTargetTexture||t.isDepthTexture)return isDepth?emptyDepth:empty;
    if(!im?.width)return isDepth?emptyDepth:empty;
    const w=im.width,h=im.height,l=im.depth||1,volume=!!t.isData3DTexture;
    const float=t.type===THREE.FloatType||t.type===THREE.HalfFloatType;
    const fmt=float?'rgba16float':t.colorSpace===THREE.SRGBColorSpace?'rgba8unorm-srgb':'rgba8unorm';
    const mips=t.mipmaps.length||(!volume&&t.generateMipmaps?1+Math.floor(Math.log2(Math.max(w,h))):1);
    if(!entry||entry.texture.width!==w||entry.texture.height!==h){
      entry?.texture.destroy();
      entry=image(w,h,fmt,l,mips,volume);texCache.set(t,entry);
    }
    entry.version=t.version;
    const chain=t.mipmaps.length?t.mipmaps:[im];
    chain.forEach(({data,width,height},level)=>{
      if(!data){
        queue.copyExternalImageToTexture({source:im,flipY:t.flipY},{texture:entry.texture},[width,height]);return;
      }
      const n=width*height*l,c=data.length/n;
      if(c!==4||data instanceof Float32Array){
        const out=float?new Uint16Array(n*4):new Uint8Array(n*4);
        for(let i=0;i<n;i++)for(let j=0;j<c;j++){
          const v=data[i*c+j];
          out[4*i+j]=data instanceof Float32Array?DataUtils.toHalfFloat(Math.min(65504,Math.max(-65504,v))):v;
        }
        data=out;
      }
      queue.writeTexture({texture:entry.texture,mipLevel:level},data,{bytesPerRow:width*(float?8:4),rowsPerImage:height},[width,height,l]);
    });
    if(mips>1&&chain.length===1){
      const enc=device.createCommandEncoder();mipmaps(enc,entry);queue.submit([enc.finish()]);
    }
    return entry;
  }
  const point=device.createSampler();
  function sample(t){
    const addr=v=>v===THREE.RepeatWrapping?'repeat':'clamp-to-edge';
    const key=[t?.wrapS,t?.wrapT,t?.wrapR,t?.magFilter,t?.minFilter].join('/');
    if(!samplers.has(key))samplers.set(key,device.createSampler({
      addressModeU:addr(t?.wrapS),addressModeV:addr(t?.wrapT),addressModeW:addr(t?.wrapR),
      magFilter:t?.magFilter===THREE.NearestFilter?'nearest':'linear',
      minFilter:t?.minFilter===THREE.NearestFilter?'nearest':'linear',
      mipmapFilter:t?.minFilter===THREE.LinearMipmapLinearFilter?'linear':'nearest'}));
    return samplers.get(key);
  }
  // Optional post-resolve cleanup. Look for thin features in both axes.
  // Leave flat colours, continuous edges and strong silhouettes alone.
  let smooth,source;
  function edgeTarget(){
    if(!smooth){
      const module=device.createShaderModule({code:`
        @group(0) @binding(0) var frame:texture_2d<f32>;
        @vertex fn vs(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
          return vec4f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.,0.,1.);
        }
        @fragment fn fs(@builtin(position) pos:vec4f)->@location(0) vec4f{
          let p=vec2i(pos.xy);
          let last=vec2i(textureDimensions(frame))-1;
          let c=textureLoad(frame,p,0).rgb;
          if(any(p==vec2i(0))||any(p==last)){return vec4f(c,1);}
          let x=.5*(textureLoad(frame,p-vec2i(1,0),0).rgb+textureLoad(frame,p+vec2i(1,0),0).rgb);
          let y=.5*(textureLoad(frame,p-vec2i(0,1),0).rgb+textureLoad(frame,p+vec2i(0,1),0).rgb);
          let l=vec3f(.25,.5,.25);
          let a=abs(dot(x-c,l));
          let b=abs(dot(y-c,l));
          let isolated=smoothstep(.004,.042,min(a,b));
          let hard=smoothstep(.13,.33,max(a,b));
          return vec4f(mix(c,(x+y)*.5,.18*isolated*(1.-hard)),1.);
        }`});
      smooth=device.createRenderPipeline({layout:'auto',vertex:{module},fragment:{module,targets:[{format:screen}]}});
    }
    if(!source){
      source=image(canvas.width,canvas.height,screen);
      source.group=device.createBindGroup({layout:smooth.getBindGroupLayout(0),entries:[{binding:0,resource:source.view}]});
    }
    return source.view;
  }
  let temporal,accumulate=false;
  function output(rt,cam){
    if(!rt){
      accumulate=api.temporal&&!photo;
      if(!depth||depth.readable!==accumulate||depth.texture.width!==canvas.width||depth.texture.height!==canvas.height){
        temporal?.clear();motion?.texture.destroy();depth?.texture.destroy();msaa?.texture.destroy();source?.texture.destroy();source=null;
        function attachment(format,readable=false){
          const texture=device.createTexture({size:[canvas.width,canvas.height],format,sampleCount:4,
            usage:GPUTextureUsage.RENDER_ATTACHMENT|(readable?GPUTextureUsage.TEXTURE_BINDING:0)});
          return {texture,readable,base:texture.createView(),format};
        }
        depth=attachment('depth24plus',accumulate);msaa=attachment(screen);
        motion=accumulate?attachment('rg16float',true):null;
      }
      if((accumulate||!api.fine)&&source){source.texture.destroy();source=null}
      const view=context.getCurrentTexture().createView();
      if(accumulate){
        temporal??=temporalResolve(device,screen,image,sample(null));
        const resolve=temporal.begin(cam,vp,depth.base,canvas.width,canvas.height,motion.base,!api.skipMotion);
        return {colors:[{...msaa,resolve}],z:depth,resolveTo:view,motion};
      }
      return {colors:[{...msaa,resolve:api.fine?edgeTarget():view}],z:depth,present:api.fine&&view};
    }
    let target=targets.get(rt);
    if(!target||target.w!==rt.width||target.h!==rt.height){
      if(target){target.colors.forEach(c=>c.texture.destroy());target.z?.texture.destroy()}
      const w=rt.width,h=rt.height;
      const colors=rt.textures.map(t=>{
        const format=t.type===THREE.UnsignedByteType?(t.format===THREE.RedFormat?'r8unorm':'rgba8unorm'):'rgba16float';
        const a=image(w,h,format,1,t.generateMipmaps?1+Math.floor(Math.log2(Math.max(w,h))):1);
        a.target=true;texCache.set(t,a);return a;
      });
      const z=rt.depthBuffer?image(w,h,rt.depthTexture?'depth32float':'depth24plus'):null;
      if(rt.depthTexture){z.target=true;texCache.set(rt.depthTexture,z)}
      target={w,h,colors,z};targets.set(rt,target);
    }
    return target;
  }

  // Windvale uses up to four float attributes per shader. Bind them
  // directly: shadow, reflection and primary draws share the same arrays.
  const streams=new WeakMap(),absent=new Map();
  function stream(a,usage){
    let item=streams.get(a);
    if(!item){
      item={buf:create(a.array.byteLength,usage),version:-1};
      streams.set(a,item);
    }
    if(item.version!==a.version){
      const data=a.array;
      const next=item.version>=0&&item.version+1===a.version;
      const bytes=a.patchBytes&&next?a.patchBytes:a.liveBytes??data.byteLength;
      // A previously invisible draw can miss updates. In that case
      // refresh the entire live span before using its cached buffer.
      const start=next?(a.liveStart||0)&~3:0;
      if(Math.ceil(bytes/4)*4>data.byteLength){
        const copy=new Uint8Array(Math.ceil(bytes/4)*4);
        copy.set(new Uint8Array(data.buffer,data.byteOffset,bytes));
        queue.writeBuffer(item.buf,0,copy);
      }else if(bytes)queue.writeBuffer(item.buf,start,data.buffer,data.byteOffset+start,Math.ceil(bytes/4)*4-start);
      item.version=a.version;
    }
    return item.buf;
  }
  // One interleaved instance carries the root data of all nine vertices.
  const tufts={arrayStride:80,stepMode:'instance',attributes:Array.from({length:5},(_,i)=>({
    shaderLocation:i,offset:16*i,format:'float32x4'
  }))};
  function shape(mesh,p){
    const g=mesh.geometry;
    let entries=geometry.get(g);
    if(!entries)geometry.set(g,entries=new Map());
    let data=entries.get(p.id);
    if(!data){
      const blocks=[],layout=[];
      let slot=0;
      for(const [name,type] of Object.entries(p.attrs)){
        const shaderLocation=slot++;
        if(p.attrs.tuft&&shaderLocation<5){
          if(!shaderLocation){layout.push(tufts);blocks.push({name:'rootStream',buf:meadow.output})}
          continue;
        }
        const a=g.attributes[name],n=type==='float'?1:Number(type.slice(-1));
        if(a&&(a.itemSize!==n||a.isInterleavedBufferAttribute||!(a.array instanceof Float32Array)))
          throw Error('不支持的顶点格式 '+name);
        // The shader converter also declares an unused uv input for a
        // few programs with a local uv variable. Reuse one zero vector.
        if(!a&&!absent.has(n))absent.set(n,create(4*n,GPUBufferUsage.VERTEX));
        layout.push({arrayStride:a?4*n:0,stepMode:a?.isInstancedBufferAttribute?'instance':'vertex',
          attributes:[{shaderLocation,offset:0,format:n===1?'float32':'float32x'+n}]});
        blocks.push({name,buf:a?null:absent.get(n)});
      }
      data={blocks,layout,signature:layout.map(a=>a.arrayStride).join('.')};
      entries.set(p.id,data);
    }
    for(const b of data.blocks){
      const a=g.attributes[b.name];
      if(a)b.buf=stream(a,GPUBufferUsage.VERTEX);
    }
    if(g.index){
      data.index=stream(g.index,GPUBufferUsage.INDEX);
      data.format=g.index.array.BYTES_PER_ELEMENT===4?'uint32':'uint16';
    }
    return data;
  }
  function resources(p,visibility){
    const desc=[{binding:0,visibility,buffer:{type:'uniform'}}];
    for(let i=0;i<p.textures.length;i++){
      desc.push({binding:1+2*i,visibility,texture:{sampleType:['u_shadowMap','rockShadowMap','hillDepth'].includes(p.textures[i])?'depth':'float',
        viewDimension:p.textures[i]==='u_bottleNoise3D'?'3d':'2d'}},{binding:2+2*i,visibility,sampler:{type:['u_shadowMap','rockShadowMap','hillDepth'].includes(p.textures[i])?'non-filtering':'filtering'}});
    }
    return device.createBindGroupLayout({entries:desc});
  }
  // This scene has one grass mesh. The storage output is consumed directly
  // as a vertex buffer within the same command buffer, without readback.
  const roots=program(material('roots'),false);
  const fields=resources(roots,GPUShaderStage.COMPUTE);
  const storage=device.createBindGroupLayout({entries:[
    'read-only-storage','storage','storage','storage','storage','uniform','read-only-storage'
  ].map((type,binding)=>({binding,visibility:4,buffer:{type}}))});
  const layout=device.createPipelineLayout({bindGroupLayouts:[fields,storage]});
  const module=safe?null:device.createShaderModule({label:'grass.compute',code:roots.vert});
  const specs=safe?[]:['main','scan','packRoots'].map(entryPoint=>({label:'grass.'+entryPoint,layout,compute:{module,entryPoint}}));
  const view=new Float32Array(32),limits=new Uint32Array(view.buffer);
  const meadow={group:fields};
  function grow(enc,mesh,cam){
    const a=mesh.geometry.attributes.sprig,n=mesh.geometry.instanceCount;
    if(!n)return;
    const groups=Math.ceil(n/64),full=mesh.geometry.full;
    meadow.pipes??=specs.map(s=>device.createComputePipeline(s));
    const input=stream(a,GPUBufferUsage.STORAGE);
    if(meadow.input!==input){
      for(const buf of meadow.local||[])buf.destroy();
      const use=GPUBufferUsage.STORAGE;
      meadow.local=[
        meadow.output=create(a.count*80,use|GPUBufferUsage.VERTEX),
        null,create(Math.ceil(a.count/64)*16,use),
        meadow.args=create(20,use|GPUBufferUsage.INDIRECT|GPUBufferUsage.COPY_SRC),
        meadow.camera=create(view.byteLength,GPUBufferUsage.UNIFORM),
        meadow.floor=create(256*256*4,use)
      ];
      queue.writeBuffer(meadow.floor,0,terrainFloor());
      meadow.input=input;
    }
    if(!meadow.local[1]||meadow.track!==accumulate){
      meadow.track=accumulate;
      meadow.local[1]?.destroy();
      meadow.local[1]=create(a.count*16*(accumulate?11:5),GPUBufferUsage.STORAGE);
      meadow.buffers=device.createBindGroup({layout:storage,entries:[input,...meadow.local].map(
        (buffer,binding)=>({binding,resource:{buffer}}))});
    }
    for(let i=0;i<6;i++){
      const f=planes.planes[i];
      f.normal.toArray(view,i*4);view[i*4+3]=f.constant;
    }
    limits[24]=n;limits[25]=Number(full);limits[26]=Number(!api.skipTerrain&&aboveLand(cam.position));
    limits[27]=epoch;limits[28]=accumulate&&!full?a.count:0;
    queue.writeBuffer(meadow.camera,0,view);
    const pass=enc.beginComputePass();
    pass.setBindGroup(0,bind(mesh,roots,cam,meadow).group);
    pass.setBindGroup(1,meadow.buffers);
    for(let i=0;i<(full?1:3);i++){
      pass.setPipeline(meadow.pipes[i]);
      pass.dispatchWorkgroups(i===1?1:groups);
    }
    pass.end();
    info.render.grassGroups=groups;
    info.render.grassIndirect=!full;
  }
  // Inspection only. The game never waits on an instance count.
  async function grassCount(){
    if(!info.render.grassIndirect)return 0;
    const read=device.createBuffer({size:4,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST});
    try{
      const enc=device.createCommandEncoder();
      enc.copyBufferToBuffer(meadow.args,4,read,0,4);
      queue.submit([enc.finish()]);
      await read.mapAsync(GPUMapMode.READ);
      return new Uint32Array(read.getMappedRange())[0];
    }finally{read.destroy()}
  }
  function compile(spec){
    const result=spec.compute?device.createComputePipelineAsync(spec):device.createRenderPipelineAsync(spec);
    return result.catch(e=>{throw Error('WebGPU 管线 '+spec.label+' · '+e.message)});
  }
  function pipeline(p,m,{layout,signature},target,warm=false){
    const {colors,z,motion}=target;
    const key=[p.id,signature,!!current,!!motion,m.side,m.transparent,m.depthTest,m.depthWrite,m.colorWrite,z?.format,...colors.map(c=>c.format)];
    const hash=key.join('/');
    if(pipes.has(hash))return pipes.get(hash);
    const group=resources(p,3);
    const blend=m.transparent?{color:{srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}}:undefined;
    const opaque=!m.transparent&&m.depthWrite;
    const kind=motion&&opaque&&(p.attrs.jointSlot?'joints':p.attrs.tuft?'grass':p.attrs.frond||movesInWind(m)?'plant':null);
    const layouts=[group];
    if(kind){
      const entries=[{binding:0,visibility:1,buffer:{type:'uniform'}}];
      if(kind==='grass')entries.push({binding:1,visibility:1,buffer:{type:'read-only-storage'}});
      layouts.push(device.createBindGroupLayout({entries}));
    }
    const {vert,frag}=motion?motionCode(p,kind,opaque):p;
    const outputs=colors.map(c=>({format:c.format,writeMask:m.colorWrite?15:0,blend}));
    if(motion)outputs.push({format:'rg16float',writeMask:opaque?3:0});
    const spec={label:'fw-'+p.id,layout:device.createPipelineLayout({bindGroupLayouts:layouts}),
      vertex:{module:device.createShaderModule({label:'fw-'+p.id+'.vert',code:vert}),buffers:layout},
      fragment:{module:device.createShaderModule({label:'fw-'+p.id+'.frag',code:frag}),targets:outputs},
      multisample:{count:current?1:4},
      primitive:{frontFace:current?'cw':'ccw',cullMode:m.side===THREE.DoubleSide?'none':m.side===THREE.BackSide?'front':'back'},
      depthStencil:z?{format:z.format,depthWriteEnabled:m.depthWrite,depthCompare:m.depthTest?'less-equal':'always',
        depthBias:m.polygonOffset?Math.round(m.polygonOffsetUnits):0,depthBiasSlopeScale:m.polygonOffset?m.polygonOffsetFactor:0}:undefined};
    if(warm)return compile(spec).then(pipe=>pipes.set(hash,{pipe,group,kind,history:layouts[1]}));
    const result={pipe:device.createRenderPipeline(spec),group,kind,history:layouts[1]};pipes.set(hash,result);return result;
  }
  // Compile the common screen pipelines while JavaScript builds terrain.
  // Offscreen passes have a different target key and remain demand-driven.
  function prepare(names){
    if(!device.createRenderPipelineAsync)return;
    const prep=device.createComputePipelineAsync&&Promise.all(specs.map(compile)).then(p=>meadow.pipes=p);
    return Promise.all([prep,...names.map(name=>{
      const m=material(name),p=program(m,false);
      const layout=Object.entries(p.attrs).map(([key,type],slot)=>{
        const n=type==='float'?1:Number(type.slice(-1));
        return {arrayStride:key==='uv'?0:n*4,stepMode:key==='sprig'?'instance':'vertex',
          attributes:[{shaderLocation:slot,offset:0,format:n===1?'float32':'float32x'+n}]};
      });
      if(p.attrs.tuft)layout.splice(0,5,tufts);
      const signature=layout.map(a=>a.arrayStride).join('.');
      return pipeline(p,m,{layout,signature},{colors:[{format:screen}],z:{format:'depth24plus'},motion:api.temporal},true);
    })]);
  }
  const identity=new THREE.Matrix4();
  let serial=0;
  function bind(mesh,p,cam,pipe){
    const key=!mesh.geometry.frames&&mesh.matrixWorld.equals(identity)?mesh.material:mesh;
    let groups=bindings.get(key);
    if(!groups)bindings.set(key,groups=new Map());
    let b=groups.get(pipe);
    if(!b||b.pipe!==pipe){
      const cpu=new Float32Array(Math.ceil(p.size/4)*4);
      b={cpu,int:new Int32Array(cpu.buffer),buffer:create(cpu.byteLength,GPUBufferUsage.UNIFORM),pipe,views:[]};
      groups.set(pipe,b);
    }
    if(b.serial===serial)return b;
    if(pipe.kind){
      const past=pipe.kind==='grass'?meadow.local[1]:null;
      b.prior??=create(b.cpu.byteLength,GPUBufferUsage.UNIFORM);
      if(!b.previous||b.past!==past){
        b.past=past;
        b.previous=device.createBindGroup({layout:pipe.history,entries:(past?[b.prior,past]:[b.prior]).map(
          (buffer,binding)=>({binding,resource:{buffer}}))});
      }
      if(b.epoch===epoch-1)queue.writeBuffer(b.prior,0,b.cpu);
      else queue.writeBuffer(b.prior,0,new Float32Array(b.cpu.length));
      b.epoch=epoch;
    }
    b.serial=serial;
    const u=mesh.material.uniforms;
    mesh.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse,mesh.matrixWorld);
    const fixed={frames:mesh.geometry.frames,projectionMatrix:cam.projectionMatrix,viewMatrix:cam.matrixWorldInverse,modelMatrix:mesh.matrixWorld,
      cameraPosition:cam.position,modelViewMatrix:mesh.modelViewMatrix,normalMatrix:normal.getNormalMatrix(mesh.modelViewMatrix),
      toneMappingExposure:api.toneMappingExposure};
    let start=0;
    for(const [name,offset,type,count] of p.uniforms){
      const value=fixed[name]??u[name]?.value;
      if(value==null)continue;
      if(name==='frames'){
        // Joint slots occupy the tail of the palette. Omit the unreferenced
        // prefix only if the shader bank puts this array first.
        const head=count*16-value.length;
        b.cpu.set(value,offset+head);
        if(!offset)start=head;
      }else if(type==='int')b.int[offset]=Number(value);
      else if(type==='float')b.cpu[offset]=value;
      else if(type==='mat3'){
        for(let i=0;i<9;i++)b.cpu[offset+i+Math.floor(i/3)]=value.elements[i];
      }else if(count>1){
        const step=type==='mat4'?16:4;
        if(ArrayBuffer.isView(value)&&name!=='uBakedHeight')b.cpu.set(value,offset);
        else for(let i=0;i<count;i++){
          const v=value[i];
          if(v?.toArray)v.toArray(b.cpu,offset+step*i);else b.cpu[offset+step*i]=v;
        }
      }else if(value.toArray)value.toArray(b.cpu,offset);
      else b.cpu.set(value,offset);
    }
    queue.writeBuffer(b.buffer,start*4,b.cpu,start);
    let dirty=!b.group;
    for(let i=0;i<p.textures.length;i++){
      const name=p.textures[i],t=u[name]?.value;
      const v=tex(t,['hillDepth','rockShadowMap','u_shadowMap'].includes(name)).view,s=['hillDepth','rockShadowMap','u_shadowMap'].includes(name)?point:sample(t);
      if(b.views[i*2]!==v||b.views[i*2+1]!==s){dirty=true;b.views[i*2]=v;b.views[i*2+1]=s}
    }
    if(dirty)b.group=device.createBindGroup({layout:pipe.group,entries:[{binding:0,resource:{buffer:b.buffer}},
      ...b.views.map((resource,i)=>({binding:i+1,resource}))]});
    return b;
  }
  let waves,swimmer,delta,fresh=true;
  const api={safe,domElement:canvas,info,device,prepare,grassCount,fine:false,temporal:false,resetHistory(){temporal?.reset()},isWebGPU:true,autoClear:true,
    capabilities:{maxTextureSize:device.limits.maxTextureDimension2D,getMaxAnisotropy:()=>1},
    extensions:{has:()=>false},getContext:()=>context,getRenderTarget:()=>current,setRenderTarget:rt=>{current=rt},
    clear(){clear=true},getClearColor:c=>c.copy(color),getClearAlpha:()=>alpha,setClearColor(c,a){color.set(c);alpha=a},
    getViewport:v=>v.set(0,0,canvas.width,canvas.height),getScissor:v=>v.set(0,0,canvas.width,canvas.height),
    clearWake(){fresh=true;uniforms.waveBox.value.z=0;uniforms.waveMap.value=null;swimmer=null},
    waterStep(s,dt){
      if(safe)return;
      if(!waves&&s.swimming&&s.motion>.08)waves=lakeWaves(device,tex(uniforms.landMap.value).view);
      if(waves){swimmer=s;delta=dt}
    },
    setViewport(){},setScissor(){},setScissorTest(){},getScissorTest:()=>false,
    setPixelRatio:r=>ratio=r,setSize(w,h){canvas.width=Math.floor(w*ratio);canvas.height=Math.floor(h*ratio);
      canvas.style.width=w+'px';canvas.style.height=h+'px'},
    // Only for local meshes whose attributes have no other owner.
    releaseLocal(g){
      for(const a of [...Object.values(g.attributes),g.index]){
        if(!a)continue;
        streams.get(a)?.buf.destroy();streams.delete(a);
      }
      geometry.delete(g);
    },
    render(scene,cam){
      scene.updateMatrixWorld();cam.updateMatrixWorld();
      planes.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
      const target=output(current,cam),list=[];
      scene.traverseVisible(m=>{
        if(!m.isMesh||!m.material.visible||!m.layers.test(cam.layers))return;
        if(m.frustumCulled&&!planes.intersectsObject(m))return;
        list.push(m);
      });
      list.sort((a,b)=>Number(a.material.transparent)-Number(b.material.transparent)||a.renderOrder-b.renderOrder);
      const enc=device.createCommandEncoder(),load=clear||api.autoClear||!current?'clear':'load';
      if(!current&&swimmer){waves(enc,swimmer,delta,fresh);fresh=false;swimmer=null}
      if(!current){epoch=epoch%16000000+1;info.render.motionDraws=0}
      serial++;info.render.grassGroups=0;info.render.grassIndirect=false;
      for(const mesh of list)if(!safe&&mesh.geometry.attributes.sprig)grow(enc,mesh,cam);
      const colorAttachments=target.colors.map(c=>({view:c.base,resolveTarget:c.resolve,loadOp:load,storeOp:c.resolve?'discard':'store',clearValue:[color.r,color.g,color.b,alpha]}));
      if(target.motion)colorAttachments.push({view:motion.base,loadOp:'clear',storeOp:'store'});
      const timestampWrites=current?undefined:stamp();
      const pass=enc.beginRenderPass({colorAttachments,timestampWrites,
        depthStencilAttachment:target.z?{view:target.z.base,depthLoadOp:load,depthClearValue:1,depthStoreOp:current?.depthTexture||target.resolveTo?'store':'discard'}:undefined});

      clear=false;info.render.calls=info.render.triangles=0;
      let lastPipe;
      for(const mesh of list){
        const m=mesh.material,g=mesh.geometry,n=mesh.isInstancedMesh?mesh.count:g.isInstancedBufferGeometry?g.instanceCount:1;
        const start=g.drawRange.start,count=Math.min(g.drawRange.count,(g.index||g.attributes.position).count-start);
        if(!n||count<=0)continue;
        const bypass=!safe&&!current&&m===crown&&g.cuts&&mesh.matrixWorld.equals(identity)&&!clipsHero(g.cuts,cam.position);
        const p=program(bypass?g.opaque:m,!!mesh.isInstancedMesh),data=shape(mesh,p);
        const pipe=pipeline(p,m,data,target);
        if(lastPipe!==pipe){pass.setPipeline(pipe.pipe);lastPipe=pipe}
        const entry=bind(mesh,p,cam,pipe);
        pass.setBindGroup(0,entry.group);
        if(pipe.kind){pass.setBindGroup(1,entry.previous);info.render.motionDraws++}
        data.blocks.forEach((b,i)=>pass.setVertexBuffer(i,b.buf));
        info.render.calls++;
        if(g.index){
          pass.setIndexBuffer(data.index,data.format);
          if(p.attrs.tuft&&info.render.grassIndirect){pass.drawIndexedIndirect(meadow.args,0);continue}
          pass.drawIndexed(count,n,start);
        }else pass.draw(count,n,start);
        // Direct triangles only. Diagnostics add five per indirect tuft.
        info.render.triangles+=n*count/3;
      }
      pass.end();
      if(!current)info.render.history=accumulate?temporal.age:0;
      if(target.resolveTo){
        temporal.finish(enc,target.resolveTo);
        info.render.calls++;info.render.triangles++;
      }
      if(target.present){
        const finish=enc.beginRenderPass({colorAttachments:[{view:target.present,loadOp:'clear',storeOp:'store'}]});
        finish.setPipeline(smooth);finish.setBindGroup(0,source.group);finish.draw(3);finish.end();
        info.render.calls++;info.render.triangles++;
      }
      if(current)for(const c of target.colors)mipmaps(enc,c);
      if(timestampWrites){
        enc.resolveQuerySet(timer.querySet,0,2,timer.result,0);
        enc.copyBufferToBuffer(timer.result,0,timer.read,0,16);
      }
      queue.submit([enc.finish()]);
      if(timestampWrites)collect(api.timing);
      if(!current)api.timing=null;
    }
  };
  return api;
}
