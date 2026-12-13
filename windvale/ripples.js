// 16 metres of water in world coordinates. Each step advances the damped
// wave equation at 60 Hz. The fastest wave moves sqrt(.12) cells per tick,
// below the two-dimensional stability limit of 1/sqrt(2).
function lakeWaves(device,land){
  const source=`
    struct Stroke {
      center:vec2f, shift:vec2f, swimmer:vec2f, heading:vec2f,
      phase:f32, drive:f32, reset:f32, pad:f32
    }
    @group(0) @binding(0) var terrain:texture_2d<f32>;
    @group(0) @binding(1) var prior:texture_2d<f32>;
    @group(0) @binding(2) var next:texture_storage_2d<rgba16float,write>;
    @group(0) @binding(3) var<uniform> s:Stroke;
    fn old(at:vec2i)->vec2f{
      if(s.reset>0.||any(at<vec2i(0))||any(at>=vec2i(128))){return vec2f(0);}
      return textureLoad(prior,at,0).rg;
    }
    fn bottom(at:vec2i)->f32{
      let h=textureLoad(terrain,clamp(at+192,vec2i(0),vec2i(384)),0).rg;
      return dot(h,vec2f(128.,128./255.))-32.;
    }
    @compute @workgroup_size(8,8)
    fn main(@builtin(global_invocation_id) gid:vec3u){
      let i=vec2i(gid.xy);
      let delta=(vec2f(i)-63.5)*.125;
      let p=s.center+delta;
      let cell=vec2i(floor(p));
      let f=fract(p);
      let a=bottom(cell);
      let b=bottom(cell+select(vec2i(0,1),vec2i(1,0),f.x>f.y));
      let c=bottom(cell+1);
      let depth=-(a+(b-a)*max(f.x,f.y)+(c-b)*min(f.x,f.y));
      if(depth<=0.){textureStore(next,i,vec4f(0));return;}
      let j=i+vec2i(s.shift);
      let prev=old(j);
      let x0=old(j-vec2i(1,0)).x;
      let x1=old(j+vec2i(1,0)).x;
      let z0=old(j-vec2i(0,1)).x;
      let z1=old(j+vec2i(0,1)).x;
      let lap=x0+x1+z0+z1-4.*prev.x;
      let water=smoothstep(.0,.68,depth);
      let fade=(1.-smoothstep(6.,8.,max(abs(delta.x),abs(delta.y))))*smoothstep(.0,.12,depth);
      var v=(prev.y+lap*mix(.031,.12,water))*mix(.83,.983,water);
      let offset=p-s.swimmer;
      if(dot(offset,offset)<1.44&&s.drive>0.){
        let forward=dot(offset,s.heading);
        let side=dot(offset,vec2f(-s.heading.y,s.heading.x));
        // A bow and trough, plus alternating hand entries on the two sides.
        let hand=vec2f(side-.42*sin(s.phase),forward-.26*cos(s.phase*2.));
        let bow=forward*exp(-9.*forward*forward-11.*side*side);
        let r=dot(hand,hand)*33.;
        v+=s.drive*(.009*bow+.0027*(1.-r)*exp(-r));
      }
      let slope=vec2f(x1-x0,z1-z0)*4.;
      textureStore(next,i,vec4f(clamp(prev.x+v,-.14,.14),v,slope)*fade);
    }`;
  const pipeline=device.createComputePipeline({layout:'auto',compute:{module:device.createShaderModule({code:source})}});
  const fields=[0,1].map(()=>{
    const texture=device.createTexture({size:[128,128],format:'rgba16float',
      usage:GPUTextureUsage.STORAGE_BINDING|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_SRC});
    return {texture,view:texture.createView(),localSurface:true};
  });
  const buf=device.createBuffer({size:1024,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
  const groups=fields.map((field,k)=>[0,1,2,3].map(i=>device.createBindGroup({
    layout:pipeline.getBindGroupLayout(0),entries:[land,field.view,fields[1-k].view,
      {buffer:buf,offset:i*256,size:48}].map((resource,binding)=>({binding,resource}))
  })));
  const data=new Float32Array(256),origin=uniforms.waveBox.value;
  let lastX=0,lastZ=0,priorX=0,priorZ=0,ticks=0,life=0,k=0;
  return (enc,s,dt,clear)=>{
    const drive=s.swimming&&!s.air?s.motion:0;
    const reset=clear||!life||dt>.25||hypot(s.x-priorX,s.z-priorZ)>2;
    if(reset){life=0;ticks=0}
    life=drive>.08?3.5:max(0,life-dt);
    origin.z=uniforms.waveMap.value?sstepGL(0,.65,life):0;
    if(!life){uniforms.waveMap.value=null;return}
    if(reset){priorX=s.x;priorZ=s.z}
    ticks=min(ticks+dt*60,4);
    const n=floor(ticks);
    if(!n)return;
    ticks-=n;
    const pass=enc.beginComputePass();
    pass.setPipeline(pipeline);
    for(let i=0;i<n;i++){
      const x=mix(priorX,s.x,(i+1)/n),z=mix(priorZ,s.z,(i+1)/n);
      const u=Math.round(x*8),v=Math.round(z*8);
      data.set([u/8,v/8,u-lastX,v-lastZ,x,z,sin(s.face),-cos(s.face),
        s.phase,drive,Number(i===0&&(reset||uniforms.waveMap.value===null)),0],i*64);
      pass.setBindGroup(0,groups[k][i]);pass.dispatchWorkgroups(16,16);
      lastX=u;lastZ=v;k=1-k;
    }
    pass.end();
    device.queue.writeBuffer(buf,0,data,0,(n-1)*64+12);
    priorX=s.x;priorZ=s.z;
    origin.set(lastX/8,lastZ/8,sstepGL(0,.65,life));
    uniforms.waveMap.value=fields[k];
  };
}
