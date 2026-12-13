// Only the temporal screen pipeline carries motion. The same depth test,
// alpha cut and MSAA sample select both colour and displacement. Static
// occluders clear velocity; translucent overlays leave the surface intact.
function movesInWind(m){
  return ['wood','crown','understory'].some(k=>programs[k].f===m.fragmentShader);
}
function motionCode(p,kind,opaque){
  let {vert,frag}=p;
  if(!opaque)return {vert,frag};
  function patch(s,key,value){
    if(!s.includes(key))throw Error('运动着色器接口不匹配 '+p.id);
    return s.replace(key,value);
  }
  const coords='@location(6) priorPoint:vec4f,@location(7) nowPoint:vec4f,';
  let vector='vec2f(0.)';
  if(kind){
    let body;
    let resources='@group(1) @binding(0) var<uniform> lastPose:Block;\n';
    if(kind==='joints'){
      body='let before=lastPose.projectionMatrix*lastPose.viewMatrix*lastPose.modelMatrix*lastPose.frames[u32(jointSlot)]*vec4f(position,1.);';
    }else if(kind==='grass'){
      resources+='@group(1) @binding(1) var<storage,read> past:array<array<vec4f,5>>;\n';
      vert=patch(vert,'fn main(@location','fn main(@builtin(instance_index) slot:u32,@location');
      // Reconstruct the previous tip with the same equation as grassBlade.
      body=`
        let old=past[2u*(arrayLength(&past)/3u)+slot];
        let root=old[0];let wind=old[1];let seed=old[2];let t=position.y;
        let offset=wind.xy*t*t*root.w+seed.xy*(position.x*(.007+.013*seed.z)+position.z*t*root.w*(.27+.17*seed.w+.057*wind.w));
        let tip=root.xyz+vec3f(offset.x,t*root.w*(1.-wind.z),offset.y);
        let before=select(vec4f(0.),lastPose.projectionMatrix*lastPose.viewMatrix*vec4f(tip,1.),root.w>0.);`;
    }else{
      // Replay leaf/flower deformation with the last wind and camera.
      // The pressure texture is shared. Rapid changes fail the colour test.
      vert=patch(vert,'var<uniform> unnamed: Block;','var<uniform> livePose:Block;var<private> unnamed:Block;');
      body='unnamed=lastPose;main_1();let before=unnamed_1.gl_Position;unnamed=livePose;';
    }
    vert=patch(vert,'struct VertexOutput {',resources+'struct VertexOutput {'+coords);
    vert=patch(vert,'main_1();',body+'main_1();');
    vert=patch(vert,'return VertexOutput(','return VertexOutput(before,unnamed_1.gl_Position,');
    frag=patch(frag,'fn main(@location','fn main('+coords+'@location');
    vector='select(vec2f(2.),(priorPoint.xy/max(.001,priorPoint.w)-nowPoint.xy/nowPoint.w)*vec2f(.5,-.5),priorPoint.w>.001)';
  }
  frag=patch(frag,'@fragment','struct PairOut{@location(0) rgba:vec4f,@location(1) delta:vec2f}\n@fragment');
  frag=patch(frag,'-> @location(0) vec4<f32> {','-> PairOut {');
  frag=patch(frag,'let _e0 = fwColor;\nreturn _e0;','return PairOut(fwColor,'+vector+');');
  return {vert,frag};
}
// Resolve to the canvas and the next history in one pass. History alpha
// holds log2 distance, leaving the canvas opaque. Main camera only.
function temporalResolve(device,screen,image,sampler){
  const module=device.createShaderModule({code:`
    struct Reprojection { clip:mat4x4f, lens:vec4f }
    @group(0) @binding(0) var frame:texture_2d<f32>;
    @group(0) @binding(1) var zbuf:texture_depth_multisampled_2d;
    @group(0) @binding(2) var prior:texture_2d<f32>;
    @group(0) @binding(3) var linearSampler:sampler;
    @group(0) @binding(4) var<uniform> prev:Reprojection;
    @group(0) @binding(5) var velocity:texture_multisampled_2d<f32>;
    @vertex fn vs(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
        return vec4f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.,0.,1.);
    }
    struct Output { @location(0) canvas:vec4f, @location(1) history:vec4f }
    @fragment fn fs(@builtin(position) pos:vec4f)->Output{
        let p=vec2i(pos.xy);
        let size=textureDimensions(frame);
        let uv=pos.xy/vec2f(size);
        let c=textureLoad(frame,p,0).rgb;
        let z=2.*textureLoad(zbuf,p,0)-1.;
        let dist=prev.lens.y/(z+prev.lens.x);
        let code=(log2(dist)+5.)/16.;
        let clip=prev.clip*vec4f(uv*vec2f(2.,-2.)+vec2f(-1.,1.),z,1.);
        let motionUV=textureLoad(velocity,p,0).xy;
        let old=select(clip.xy/clip.w*vec2f(.5,-.5)+.5,uv+motionUV,any(motionUV!=vec2f(0.))&&prev.lens.w>0.);
        var result=c;
        if(prev.lens.z>0.&&clip.w>.01&&all(old>vec2f(0.))&&all(old<vec2f(1.))
           &&all(p>vec2i(0))&&all(p<vec2i(size)-1)){
            let hist=textureSampleLevel(prior,linearSampler,old,0.);
            let error=abs(hist.a*16.-5.-log2(dist*clip.w));
            let a=textureLoad(frame,p+vec2i(1,0),0).rgb;
            let b=textureLoad(frame,p-vec2i(1,0),0).rgb;
            let d=textureLoad(frame,p+vec2i(0,1),0).rgb;
            let e=textureLoad(frame,p-vec2i(0,1),0).rgb;
            let lo=min(min(a,b),min(d,e));
            let hi=max(max(a,b),max(d,e));
            let l=vec3f(.25,.5,.25);
            let dx=abs(dot(.5*(a+b)-c,l));
            let dy=abs(dot(.5*(d+e)-c,l));
            let thin=smoothstep(.004,.042,min(dx,dy))*(1.-smoothstep(.13,.33,max(dx,dy)));
            // A large screen displacement is common at the feet. Favour
            // fresh MSAA samples there, and keep thin silhouettes bounded.
            let shift=length((old-uv)*vec2f(size));
            let far=1.-smoothstep(1.5,5.,shift);
            let spatial=mix(c,(a+b+d+e)*.25,.28*thin);
            let delta=abs(hist.rgb-c);
            let motion=max(delta.r,max(delta.g,delta.b));
            let trust=(1.-smoothstep(.04,.135,error))*(1.-smoothstep(.065,.2,motion));
            let stable=clamp(hist.rgb,min(lo,c),max(hi,c));
            result=mix(spatial,stable,(.12+.34*far)*trust);
        }
        return Output(vec4f(result,1.),vec4f(result,code));
    }`});
  const pipeline=device.createRenderPipeline({layout:'auto',vertex:{module},fragment:{module,
    targets:[{format:screen},{format:'rgba8unorm'}]}});
  const buffer=device.createBuffer({size:80,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
  const data=new Float32Array(20),previous=new THREE.Matrix4(),map=new THREE.Matrix4();
  const eye=new V(),orientation=new THREE.Quaternion();
  let source,history,groups,read=0,age=0,layer,fov;
  function clear(){
    if(source){
      for(const a of [source,...history])a.texture.destroy();
      source=history=groups=null;
    }
    age=0;
  }
  function begin(cam,vp,z,w,h,motion,enabled){
    if(!source){
      source=image(w,h,screen);
      history=[0,1].map(()=>image(w,h,'rgba8unorm'));
      groups=history.map(a=>device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
        entries:[source.view,z,a.view,sampler,{buffer},motion].map((resource,binding)=>({binding,resource}))}));
    }
    const m=cam.projectionMatrix.elements;
    if(eye.distanceToSquared(cam.position)>2.25||abs(orientation.dot(cam.quaternion))<.996||
        layer!==cam.layers.mask||fov!==cam.fov)age=0;
    data[16]=m[10];data[17]=m[14];data[18]=Number(age>0);data[19]=Number(enabled);
    if(age){
      map.copy(vp).invert().premultiply(previous).toArray(data);
    }
    device.queue.writeBuffer(buffer,0,data);
    previous.copy(vp);eye.copy(cam.position);orientation.copy(cam.quaternion);
    layer=cam.layers.mask;fov=cam.fov;age++;
    return source.view;
  }
  function finish(enc,canvas){
    const pass=enc.beginRenderPass({colorAttachments:[canvas,history[1-read].view].map(view=>({
      view,loadOp:'clear',storeOp:'store'}))});
    pass.setPipeline(pipeline);pass.setBindGroup(0,groups[read]);pass.draw(3);pass.end();
    read=1-read;
  }
  return {begin,finish,clear,reset(){age=0},get age(){return age}};
}
