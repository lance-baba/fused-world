// A periodic 1.28 km weather map, generated once. R and G bound the upper
// and lower surfaces of a bank of overlapping thermals. B describes broad
// coverage and A holds small-scale erosion. The sky marches through the
// volume while shadows and reflections need only its column density.
function cumulusMap(grain){
  const n=512,r=sequence(640316),data=new Uint8Array(n*n*4);
  const caps=new Float32Array(n*n),skirt=new Float32Array(n*n);
  const noise=grain.image.data;
  function lobe(cx,cy,rx,ry,h){
    for(let j=floor(cy-ry);j<=cy+ry;j++){
      const y=(j-cy)/ry,dy=y*y;
      for(let i=floor(cx-rx);i<=cx+rx;i++){
        const x=(i-cx)/rx,q=1-x*x-dy;
        if(q<=0)continue;
        const k=(j&511)*n+(i&511),depth=Math.sqrt(q);
        caps[k]=max(caps[k],h*depth);
        skirt[k]=max(skirt[k],depth*(.29+.71*h));
      }
    }
  }
  for(let i=0;i<55;i++){
    const x=n*r(),y=n*r(),w=13+24*r(),h=.28+.68*r()**2;
    lobe(x,y,w,w*.65,h*.8);
    for(let j=0;j<22;j++){
      const a=r()*TAU,d=Math.sqrt(r()),f=.19+.47*r()*(1-.52*d);
      lobe(x+cos(a)*w*1.49*d,y+sin(a)*w*.86*d,w*f,w*f*(.68+.38*r()),h*(1-.56*d)*(.62+.55*r()));
    }
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=j*n+i,at=4*k,t=4*((j&255)*256+(i&255)),u=4*((j>>1)*256+(i>>1));
    data[at]=clamp(255*caps[k]+.18*(noise[t]-129),0,255);
    data[at+1]=clamp(255*skirt[k]+.14*(noise[t+1]-128),0,255);
    data[at+2]=.74*noise[u]+.26*noise[t];
    data[at+3]=noise[t+1];
  }
  return texture(data,n,true);
}

function weatherCycle(scene){
  const storage='windvale-weather',choices=['clear','fog','rain','auto'];
  let shower=0,mode='clear',age=0,rain=0,fog=0,wet=0;
  try{
    const saved=localStorage.getItem(storage);
    if(choices.includes(saved))mode=saved;
  }catch{}
  const elements=choices.map(el);
  function select(key){
    mode=key;age=shower=0;
    for(const b of elements)b.setAttribute('aria-pressed',String(b.id===key));
  }
  for(const b of elements)b.onclick=()=>{
    select(b.id);
    try{localStorage.setItem(storage,mode)}catch{}
  };
  select(mode);
  uniforms.cloudMap={value:cumulusMap(uniforms.grain.value)};
  uniforms.weather={value:new V()};
  const year=uniforms.yearTint={value:new THREE.Vector4(0,0,0,0)};
  let first=true;
  uniforms.skySteps={value:14};
  const g=batch(),rng=sequence(3566);
  for(let j=0;j<1540;j++){
    const x=rng(),y=rng(),z=rng(),c=[rng(),rng(),rng()];
    const id=g.point(x,y,z,c,-3);
    for(const k of [-1,3,1])g.point(x,y,z,c,k);
    g.quad(id,id+1,id+2,id+3);
  }
  const drops=object(scene,g.geometry(),material('rainfall',{transparent:true,depthWrite:false,forceSinglePass:true}));
  drops.frustumCulled=false;drops.renderOrder=9;drops.visible=false;
  function target(t){
    if(mode!=='auto')return [Number(mode==='rain'),Number(mode==='fog')];
    const phase=t%240;
    const pulse=(a,b,c,d)=>sstepGL(a,b,phase)*(1-sstepGL(c,d,phase));
    return [pulse(89,113,152,179),pulse(40,71,86,114)+.74*pulse(156,184,193,227)];
  }
  function update(dt,scale){
    age+=dt;
    if(!oldPalette){
      const season=gardenSeason(),v=year.value;
      for(let i=0;i<4;i++)v.setComponent(i,mix(v.getComponent(i),Number(i===season),first?1:1-exp(-dt*.55)));
      first=false;
      seasonCall(age,rain);
    }
    // A short shower borrows the same wetting/drying simulation.
    // Explicit weather choices interrupt it and remain persistent.
    let [r,f]=target(age);
    if(trip?.mist)f=max(f,trip.mist);
    if(shower>0){r=shower>6?1:0;shower=max(0,shower-dt)}
    rain+=(r-rain)*(1-exp(-dt*.72));fog+=(f-fog)*(1-exp(-dt*.62));
    wet+=(rain-wet)*(1-exp(-dt*(rain>wet?.64:.127)));
    uniforms.weather.value.set(rain,fog,wet);
    uniforms.skySteps.value=scale<.79?8:14;
    drops.visible=rain>.032;
    return rain>.19?'rain':'clear';
  }
  return {update,target,shower(){shower=10},cancelShower(){shower=0},get passing(){return shower>2},get mode(){return mode}};
}

const oldPalette=new URLSearchParams(location.search).get('palette')==='classic';
let nextCall=0;
function seasonCall(t,rain){
  if(t<nextCall||rain>.3||s.diving||!sound?.enabled.effects)return;
  const ctx=sound.context;
  if(!ctx||ctx.state!=='running')return;
  const i=gardenSeason();
  nextCall=t+9+4*sin(t);
  for(let j=0;j<(i===1?6:3);j++){
    const a=ctx.createOscillator(),g=ctx.createGain(),at=ctx.currentTime+j*[.18,.079,.32,.49][i];
    const pitch=[1950,4910,790,518][i]*(1+.12*sin(t+j*4)),span=[.154,.048,.28,.77][i];
    a.frequency.setValueAtTime(pitch,at);
    a.frequency.exponentialRampToValueAtTime(pitch*[1.38,.96,.73,1.01][i],at+span);
    g.gain.setValueAtTime(0,at);
    g.gain.linearRampToValueAtTime(.017*el('volume').value/100,at+span*.22);
    g.gain.linearRampToValueAtTime(0,at+span);
    a.connect(g);g.connect(ctx.destination);a.start(at);a.stop(at+span);
  }
}
