// Native WebGPU backend for this scene's ShaderMaterial subset. Three.js
// continues to own the scene graph, camera, animation and CPU-side geometry.
async function makeGPU(canvas, onFailure){
  if(!navigator.gpu)throw Error('浏览器未提供 WebGPU，请确认使用新版浏览器和 HTTPS。');
  const adapter=await navigator.gpu.requestAdapter({powerPreference:'high-performance'});
  if(!adapter)throw Error('无法获取 WebGPU 适配器。');
  const device=await adapter.requestDevice(),queue=device.queue;
  device.lost.then(info=>onFailure(info.message||'WebGPU 设备已断开'));
  device.onuncapturederror=e=>onFailure(e.error.message);
  const context=canvas.getContext('webgpu'),screen=navigator.gpu.getPreferredCanvasFormat();
  context.configure({device,format:screen,alphaMode:'opaque'});
  const bank=FW_WGSL;
  const texCache=new WeakMap(),geometry=new WeakMap(),programs=new WeakMap(),pipes=new Map();
  const samplers=new Map(),targets=new WeakMap(),bindings=new WeakMap();
  const vp=new THREE.Matrix4(),planes=new Frustum(),normal=new Matrix3();
  let msaa;
  let current=null,ratio=1,clear=true,alpha=1,depth,color=new THREE.Color(0);
  const info={render:{}};
  const create=(size,usage)=>device.createBuffer({size:Math.max(4,Math.ceil(size/4)*4),usage:usage|GPUBufferUsage.COPY_DST});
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
  function output(rt){
    if(!rt){
      if(!depth||depth.texture.width!==canvas.width||depth.texture.height!==canvas.height){
        depth?.texture.destroy();msaa?.texture.destroy();
        function attachment(format){
          const texture=device.createTexture({size:[canvas.width,canvas.height],format,sampleCount:4,
            usage:GPUTextureUsage.RENDER_ATTACHMENT});
          return {texture,base:texture.createView(),format};
        }
        depth=attachment('depth24plus');msaa=attachment(screen);
      }
      return {colors:[{...msaa,resolve:context.getCurrentTexture().createView()}],z:depth};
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

  // Interleave attributes to stay below the eight-buffer mobile limit.
  function shape(mesh,p){
    const g=mesh.geometry;
    let entries=geometry.get(mesh);
    if(!entries)geometry.set(mesh,entries=new Map());
    let data=entries.get(p.id);
    if(!data||data.g!==g||data.id!==p.id){
      const groups=[[],[]];let loc=0;
      for(const [name,type] of Object.entries(p.attrs)){
        const attr=name==='instanceMatrix'?mesh.instanceMatrix:g.attributes[name];
        const width=type==='mat4'?16:type==='float'?1:Number(type.slice(-1));
        groups[attr?.isInstancedBufferAttribute?1:0].push({attr,width,loc,version:-1});
        loc+=Math.ceil(width/4);
      }
      const blocks=groups.map((members,i)=>{
        if(!members.length)return;
        const count=i?members.find(m=>m.attr).attr.count:g.attributes.position.count;
        const attributes=[];
        let stride=0;
        for(const m of members){
          m.offset=stride;stride+=m.width;
          for(let j=0;j<m.width;j+=4)attributes.push({shaderLocation:m.loc+j/4,offset:(m.offset+j)*4,
            format:m.width===1?'float32':'float32x'+Math.min(4,m.width)});
        }
        return {members,count,stride,array:new Float32Array(count*stride),buf:create(count*stride*4,GPUBufferUsage.VERTEX),
          layout:{arrayStride:stride*4,stepMode:i?'instance':'vertex',attributes}};
      }).filter(Boolean);
      data={g,id:p.id,blocks,layout:blocks.map(b=>b.layout),indexVersion:-1};
      entries.set(p.id,data);
    }
    for(const b of data.blocks){
      let dirty=false;
      for(const m of b.members){
        const a=m.attr;
        if(!a||a.version===m.version)continue;
        dirty=true;m.version=a.version;
        const n=Math.min(a.count,b.count);
        for(let i=0;i<n;i++)for(let j=0;j<Math.min(m.width,a.itemSize);j++){
          b.array[i*b.stride+m.offset+j]=a.normalized||a.isInterleavedBufferAttribute?a.getComponent(i,j):a.array[i*a.itemSize+j];
        }
      }
      if(dirty)queue.writeBuffer(b.buf,0,b.array);
    }
    if(g.index&&(data.indexVersion!==g.index.version||data.indexAttr!==g.index)){
      const a=g.index.array;
      if(!data.index||data.index.size<a.byteLength)data.index=create(a.byteLength,GPUBufferUsage.INDEX);
      data.indexVersion=g.index.version;data.indexAttr=g.index;
      data.format=a.BYTES_PER_ELEMENT===4?'uint32':'uint16';
      if(a.byteLength%4){const tmp=new Uint16Array(a.length+1);tmp.set(a);queue.writeBuffer(data.index,0,tmp)}
      else queue.writeBuffer(data.index,0,a);
    }
    return data;
  }
  function pipeline(p,m,layout,target){
    const {colors,z}=target;
    const key=[p.id,!!current,m.side,m.transparent,m.depthTest,m.depthWrite,m.colorWrite,z?.format,...colors.map(c=>c.format)];
    const hash=key.join('/');
    if(pipes.has(hash))return pipes.get(hash);
    const desc=[{binding:0,visibility:3,buffer:{type:'uniform'}}];
    for(let i=0;i<p.textures.length;i++){
      desc.push({binding:1+2*i,visibility:3,texture:{sampleType:['u_shadowMap','rockShadowMap','hillDepth'].includes(p.textures[i])?'depth':'float',
        viewDimension:p.textures[i]==='u_bottleNoise3D'?'3d':'2d'}},{binding:2+2*i,visibility:3,sampler:{type:['u_shadowMap','rockShadowMap','hillDepth'].includes(p.textures[i])?'non-filtering':'filtering'}});
    }
    const group=device.createBindGroupLayout({entries:desc});
    const blend=m.transparent?{color:{srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}}:undefined;
    const pipe=device.createRenderPipeline({label:'fw-'+p.id,layout:device.createPipelineLayout({bindGroupLayouts:[group]}),
      vertex:{module:device.createShaderModule({code:p.vert}),buffers:layout},
      fragment:{module:device.createShaderModule({code:p.frag}),targets:colors.map(c=>({format:c.format,writeMask:m.colorWrite?15:0,blend}))},
      multisample:{count:current?1:4},
      primitive:{frontFace:current?'cw':'ccw',cullMode:m.side===THREE.DoubleSide?'none':m.side===THREE.BackSide?'front':'back'},
      depthStencil:z?{format:z.format,depthWriteEnabled:m.depthWrite,depthCompare:m.depthTest?'less-equal':'always',
        depthBias:m.polygonOffset?Math.round(m.polygonOffsetUnits):0,depthBiasSlopeScale:m.polygonOffset?m.polygonOffsetFactor:0}:undefined});
    const result={pipe,group};pipes.set(hash,result);return result;
  }
  function bind(mesh,p,cam,pipe){
    let groups=bindings.get(mesh);
    if(!groups)bindings.set(mesh,groups=new Map());
    let b=groups.get(pipe);
    if(!b||b.pipe!==pipe){
      const cpu=new Float32Array(Math.ceil(p.size/4)*4);
      b={cpu,int:new Int32Array(cpu.buffer),buffer:create(cpu.byteLength,GPUBufferUsage.UNIFORM),pipe,views:[]};
      groups.set(pipe,b);
    }
    const u=mesh.material.uniforms;
    mesh.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse,mesh.matrixWorld);
    const fixed={projectionMatrix:cam.projectionMatrix,viewMatrix:cam.matrixWorldInverse,modelMatrix:mesh.matrixWorld,
      cameraPosition:cam.position,modelViewMatrix:mesh.modelViewMatrix,normalMatrix:normal.getNormalMatrix(mesh.modelViewMatrix),
      toneMappingExposure:api.toneMappingExposure};
    for(const [name,offset,type,count] of p.uniforms){
      const value=fixed[name]??u[name]?.value;
      if(value==null)continue;
      if(type==='int')b.int[offset]=Number(value);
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
    queue.writeBuffer(b.buffer,0,b.cpu);
    let dirty=!b.group;
    for(let i=0;i<p.textures.length;i++){
      const name=p.textures[i],t=u[name]?.value;
      const v=tex(t,['hillDepth','rockShadowMap','u_shadowMap'].includes(name)).view,s=['hillDepth','rockShadowMap','u_shadowMap'].includes(name)?point:sample(t);
      if(b.views[i*2]!==v||b.views[i*2+1]!==s){dirty=true;b.views[i*2]=v;b.views[i*2+1]=s}
    }
    if(dirty)b.group=device.createBindGroup({layout:pipe.group,entries:[{binding:0,resource:{buffer:b.buffer}},
      ...b.views.map((resource,i)=>({binding:i+1,resource}))]});
    return b.group;
  }
  const api={domElement:canvas,info,device,isWebGPU:true,autoClear:true,
    capabilities:{maxTextureSize:device.limits.maxTextureDimension2D,getMaxAnisotropy:()=>1},
    extensions:{has:()=>false},getContext:()=>context,getRenderTarget:()=>current,setRenderTarget:rt=>{current=rt},
    clear(){clear=true},getClearColor:c=>c.copy(color),getClearAlpha:()=>alpha,setClearColor(c,a){color.set(c);alpha=a},
    getViewport:v=>v.set(0,0,canvas.width,canvas.height),getScissor:v=>v.set(0,0,canvas.width,canvas.height),
    setViewport(){},setScissor(){},setScissorTest(){},getScissorTest:()=>false,
    setPixelRatio:r=>ratio=r,setSize(w,h){canvas.width=Math.floor(w*ratio);canvas.height=Math.floor(h*ratio);
      canvas.style.width=w+'px';canvas.style.height=h+'px'},
    render(scene,cam){
      scene.updateMatrixWorld();cam.updateMatrixWorld();
      planes.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
      const target=output(current),list=[];
      scene.traverseVisible(m=>{
        if(!m.isMesh||!m.material.visible||!m.layers.test(cam.layers))return;
        if(m.frustumCulled&&!planes.intersectsObject(m))return;
        list.push(m);
      });
      list.sort((a,b)=>Number(a.material.transparent)-Number(b.material.transparent)||a.renderOrder-b.renderOrder);
      const enc=device.createCommandEncoder(),load=clear||api.autoClear||!current?'clear':'load';
      const pass=enc.beginRenderPass({colorAttachments:target.colors.map(c=>({view:c.base,resolveTarget:c.resolve,loadOp:load,storeOp:c.resolve?'discard':'store',clearValue:[color.r,color.g,color.b,alpha]})),
        depthStencilAttachment:target.z?{view:target.z.base,depthLoadOp:load,depthClearValue:1,depthStoreOp:'store'}:undefined});
      // WebGPU clears the entire depth attachment, even with scissoring.
      // Redraw all casters here to retain the static island's shadow.
      clear=false;info.render.calls=info.render.triangles=0;
      for(const mesh of list){
        const m=mesh.material,g=mesh.geometry,n=mesh.isInstancedMesh?mesh.count:g.isInstancedBufferGeometry?g.instanceCount:1;
        const start=g.drawRange.start,count=Math.min(g.drawRange.count,(g.index||g.attributes.position).count-start);
        if(!n||count<=0)continue;
        const p=program(m,!!mesh.isInstancedMesh),data=shape(mesh,p);
        const pipe=pipeline(p,m,data.layout,target);
        pass.setPipeline(pipe.pipe);pass.setBindGroup(0,bind(mesh,p,cam,pipe));
        data.blocks.forEach((b,i)=>pass.setVertexBuffer(i,b.buf));
        if(g.index){pass.setIndexBuffer(data.index,data.format);pass.drawIndexed(count,n,start)}
        else pass.draw(count,n,start);
        info.render.calls++;info.render.triangles+=n*count/3;
      }
      pass.end();
      if(current)for(const c of target.colors)mipmaps(enc,c);
      queue.submit([enc.finish()]);
    }
  };
  return api;
}
