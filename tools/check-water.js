// Compare GPU samples with a direct Fourier sum evaluated independently of
// the butterfly code. Use unequal time steps to cover high and low refresh.
() => {
  const {renderer,sea}=__fw;
  const {fields,uniforms,step}=sea.fft;
  const {width:n}=fields[0];
  const h0=uniforms.h0.value.image.data;
  const half=x=>(x&32768?-1:1)*((x&31744)?1+(x&1023)/1024:(x&1023)/1024)
                  *2**(Math.max(1,(x>>10)&31)-15);
  const times=[24,24+1/120,24+1/60,24+1/30,24+.05,24+.1,24+.116,24+.15];
  const checks=[];
  for(const t of times){
    step(t);
    fields.forEach((rt,band)=>{
      const px=new Uint16Array(4),x=32+band*15,z=85-band*23;
      renderer.readRenderTargetPixels(rt,x,z,1,1,px);
      const h=half(px[1]),length=[283,61,13.7][band];
      let sum=0;
      for(let j=0;j<n;j++)for(let i=0;i<n;i++){
        const k=4*(j*3*n+band*n+i);
        if(h0[k]===0&&h0[k+1]===0)continue;
        const u=i-n/2,v=j-n/2;
        const w=Math.sqrt(9.81*2*Math.PI*Math.hypot(u,v)/length);
        const a=2*Math.PI*(u*x+v*z)/n-w*t;
        sum+=2*(h0[k]*Math.cos(a)-h0[k+1]*Math.sin(a));
      }
      if(!Number.isFinite(h)||Math.abs(sum-h)>.0015)throw Error('Band '+band+' t='+t+' FFT '+h+' expected '+sum);
      checks.push([t,band,h,sum]);
    });
  }
  // Inspect the lower third of the stationary island camera. Detect frozen
  // frames, isolated jumps and alternating backwards/forwards wave motion.
  __fw.setView('island');
  const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=Math.floor(gl.drawingBufferHeight/3);
  const frames=[],one=[],two=[];
  const diff=(a,b)=>{
    let value=0;
    for(let i=0;i<a.length;i+=4)value+=Math.abs(a[i+1]-b[i+1]);
    return value/(w*h);
  };
  for(let i=0;i<10;i++){
    __fw.step();
    const px=new Uint8Array(w*h*4);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);
    if(i>0)one.push(diff(px,frames[i-1]));
    if(i>1)two.push(diff(px,frames[i-2]));
    frames.push(px);
  }
  const mean=values=>values.reduce((a,b)=>a+b,0)/values.length;
  if(Math.min(...one)<=0 || Math.max(...one)>mean(one)*1.5 || mean(two)<mean(one)*1.1){
    throw Error('Inconsistent motion '+JSON.stringify({one,two}));
  }
  return {checks:checks.length,maxError:Math.max(...checks.map(c=>Math.abs(c[2]-c[3]))),
    singleFrame:mean(one),twoFrames:mean(two),peak:Math.max(...one)};
}
