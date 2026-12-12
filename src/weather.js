// Share the original sky bake and shadow map. No additional screen-space passes.
function coastalWeather({scene,ocean,surfaces,ground,tod,refresh}) {
  const profiles={
    clear:{cover:0, haze:0, wind:1, wave:.64, drops:0},
    cloud:{cover:.58,haze:.0018,wind:1.6,wave:.69,drops:0},
    fog:{cover:.56,haze:.023,wind:.44,wave:.51,drops:0},
    rain:{cover:.91,haze:.0078,wind:2.22,wave:.79,drops:1350}
  };
  let name='clear', p=profiles.clear, rain, seconds=0;
  const weather={value:new THREE.Vector2()}, mist={value:new THREE.Color()};
  const airGLSL=`
    uniform vec2 fwWeather;
    uniform vec3 fwMist;
    void fwSeaAir(vec3 world){
      if(fwWeather.x>0.){
        float d=length(cameraPosition-world);
        float optical=max(d-5.,0.)*fwWeather.y;
        vec3 c=gl_FragColor.rgb;
        c=mix(c,vec3(dot(c,vec3(.21,.72,.07))),fwWeather.x*.33);
        c*=mix(vec3(1.),vec3(.26,.34,.41),fwWeather.x);
        gl_FragColor.rgb=mix(fwMist,c,exp(-optical));
      }
    }
  `;
  for(const mat of new Set([...surfaces,ground])){
    Object.assign(mat.uniforms,{fwWeather:weather,fwMist:mist});
    mat.fragmentShader=airGLSL+mat.fragmentShader.replaceAll('#include <tonemapping_fragment>',
      'fwSeaAir('+(mat===ground?'w':'vWorld')+');\n#include <tonemapping_fragment>');
  }
  function apply() {
    const u=ATMO.u,c=p.cover;
    if(!c)return;
    // Called after ATMO.apply so cycling time never compounds a previous preset.
    const daylight=.06+.94*(1-u.stars.value);
    mist.value.setRGB(.48,.54,.57).multiplyScalar(daylight*(1.05-.76*c));
    if(name==='fog')mist.value.multiplyScalar(1.4);
    for(const key of ['horizonSun','horizonAway','fogSun','fogAway'])u[key].value.lerp(mist.value,Math.min(1,c*1.15+.33));
    u.mid.value.lerp(mist.value,c);
    u.zenith.value.lerp(mist.value,c*.66).multiplyScalar(1-.51*c);
    u.sunColor.value.lerp(mist.value,c*.65);
    u.sunIntensity.value*=1-.95*c;
    u.sunVisible.value*=1-c;
    u.glowStrength.value*=1-c;
    u.glow.value.multiplyScalar(1-c);
    u.cloudAmount.value+=c*.84;
    u.cloudShade.value.lerp(mist.value,c*.7).multiplyScalar(1-.62*c);
    u.cloudLit.value.lerp(mist.value,c).multiplyScalar(1-.12*c);
    u.hemiSky.value.lerp(mist.value,c*.74);
    u.bounce.value.multiplyScalar(1-c);
    u.stars.value*=1-c;
    u.fogDensity.value+=p.haze;
    u.valleyDensity.value+=p.haze*2;
  }
  function precipitation() {
    // All streaks use one buffer. Wrap in world coordinates to avoid camera-locked rain.
    const rnd=mulberry32(642),pos=[],uv=[],indices=[];
    for(let i=0;i<1350;i++){
      const x=rnd(),y=rnd(),z=rnd(),j=4*i;
      for(let n=0;n<4;n++)pos.push(x,y,z);
      uv.push(-1,0,1,0,1,1,-1,1);
      indices.push(j,j+1,j+2,j,j+2,j+3);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(indices);
    const mat=new THREE.ShaderMaterial({
      uniforms:{timer:{value:0},fwMist:mist},side:THREE.DoubleSide,transparent:true,depthWrite:false,
      vertexShader:`
        uniform float timer;
        varying float alpha;
        void main(){
          vec3 velocity=vec3(3.67,-10.8,.45);
          vec3 size=vec3(18.,13.,18.);
          vec3 d=(fract(position+(velocity*timer-cameraPosition)/size)-.5)*size;
          vec3 q=mat3(viewMatrix)*(d+velocity*(uv.y*.024));
          q.x+=uv.x*max(.005,-q.z*.00093);
          alpha=(.087+.31*uv.y)*smoothstep(.55,2.,-q.z)*(1.-smoothstep(6.,9.,length(d)));
          gl_Position=projectionMatrix*vec4(q,1.);
        }`,
      fragmentShader:`
        uniform vec3 fwMist;
        varying float alpha;
        void main(){
          gl_FragColor=vec4(fwMist*3.4,alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const mesh=new THREE.Mesh(g,mat);
    mesh.frustumCulled=false;mesh.renderOrder=100;
    scene.add(mesh);return mesh;
  }
  function set(key){
    if(!Object.hasOwn(profiles,key)||key===name)return;
    name=key;p=profiles[key];weather.value.set(p.cover,p.haze);
    if(p.drops&&!rain)rain=precipitation();
    if(rain)rain.visible=!!p.drops;
    ocean.uniforms.amplitude.value=p.wave;
    ocean.uniforms.foamBoost.value=.94+(p.wave-.64)*.87;
    refresh(tod.t);
    for(const b of document.querySelectorAll('[data-weather]')){
      b.classList.toggle('on',b.dataset.weather===key);
      b.setAttribute('aria-pressed',String(b.dataset.weather===key));
    }
  }
  function update(dt,limited){
    if(!rain?.visible)return;
    seconds+=dt;rain.material.uniforms.timer.value=seconds;
    rain.geometry.setDrawRange(0,6*(limited?730:p.drops));
  }
  for(const b of document.querySelectorAll('[data-weather]'))b.onclick=()=>set(b.dataset.weather);
  return {get name(){return name},get wind(){return p.wind},set,update,apply};
}
