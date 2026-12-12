// Beyond the original pasture. Distances, heights and placements use metres.
// The new patch overlaps the old beach only under the original tree line.
const LAND_VIEWS={
  jiangnan:{pos:[-279,5.8,446],tgt:[-257.8,4.12,421.6],fit:.64},
  pagoda:{pos:[282.3,31.5,557],tgt:[280,35,522],fit:.49},
  polder:{pos:[282,20.4,263],tgt:[298.95,25.8,224],fit:.66},
  tulips:{pos:[282.5,14.58,246],tgt:[285,14.65,233],fit:.52},
  deer:{pos:[281.7,26.56,539.2],tgt:[281,25.78,536],fit:.66,fauna:true},
  cows:{pos:[312.3,16,242.4],tgt:[311.07,15.06,237],fit:.68,fauna:true},
  egret:{pos:[-268.48,1.62,426.9],tgt:[-269.34,.85,424.5],fauna:true},
  koi:{pos:[-265.6,4.2,430.6],tgt:[-266,0,429],fish:true},
  shoal:{pos:[-19,4.4,301],tgt:[-20,0,299],fish:true},
  valley:{pos:[296,153,172],tgt:[-54,15,397]},
  bridge:{pos:[137,13,332],tgt:[76,7,351]},
  manor:{pos:[-98,31,275],tgt:[-114,23,229]},
  fort:{pos:[-78,71,455],tgt:[-108,56,527]},
  quay:{pos:[202,9,355],tgt:[152,6,397]},
};
const INLAND_MAP={
  upland:{value:null},withLand:{value:0},hillDepth:{value:null},
  hillMatrix:{value:new THREE.Matrix4()},
};
// Both soil materials converge on the same colour through the pasture seam.
const VERGE_GLSL=`
  vec3 verge(sampler2D detail,vec3 pos,float shade){
    vec2 p=pos.xz;
    float a=texture2D(detail,p*.012).r,b=texture2D(detail,p*.081).g;
    float t=smoothstep(.24,.73,.59*a+.41*b);
    vec3 cover=mix(vec3(.076,.103,.022),vec3(.29,.224,.066),t)*(.67+.75*b);
    vec3 light=u_hemiSky*u_hemiIntensity+u_sunColor*u_sunIntensity*shade*max(0.,u_lightDir.y);
    return applyAerial(cover*(light*.32+u_mid*.23+u_bounce*.22),pos);
  }`;
const HILL_SHADOW=`
  uniform sampler2D hillDepth;
  uniform mat4 hillMatrix;
  float hillLight(vec3 p){
    vec3 q=(hillMatrix*vec4(p,1.)).xyz*.5+.5;
    if(max(abs(q.x-.5),abs(q.y-.5))>.498)return 1.;
    vec2 st=q.xy*vec2(textureSize(hillDepth,0))-.5;
    vec2 f=fract(st);
    ivec2 i=ivec2(floor(st));
    float a=q.z-.00029;
    vec4 m=step(vec4(a),vec4(texelFetch(hillDepth,i,0).x,texelFetch(hillDepth,i+ivec2(1,0),0).x,
      texelFetch(hillDepth,i+ivec2(0,1),0).x,texelFetch(hillDepth,i+ivec2(1),0).x));
    return mix(mix(m.x,m.y,f.x),mix(m.z,m.w,f.x),f.y);
  }
`;

// A curved tidal inlet connected to the eastern sea. The narrow crossing is
// fixed at (76,350), so both abutments meet the winding road at grade.
function inletZ(x){
  return 350+Math.sin((x-76)/55)*10+Math.sin((x-76)/107)*13;
}
function inlandDistance(x,z){
  const a=x+10*Math.sin(.039*z)+6*Math.sin(.092*z+.035*x);
  const b=z+9*Math.sin(x*.045+.01*z)+5*Math.sin(.11*x-.02*z);
  function oval(cx,cz,w,d){return (Math.sqrt(((a-cx)/w)**2+((b-cz)/d)**2)-1)*Math.min(w,d)}
  const mass=Math.min(oval(0,331,333,199),oval(-230,346,238,174),
    oval(-85,460,350,247),oval(204,479,274,212),oval(307,253,197,119),
    oval(-298,600,226,128),oval(67,623,211,139),oval(-446,428,119,91),
    oval(420,581,133,85));
  const width=27+22*sstepGL(0,118,Math.abs(x-76))+51*sstepGL(160,458,x);
  const mid=inletZ(x);
  const harbour=sstepGL(96,124,x)*(1-sstepGL(198,222,x));
  const upper=mid+width+3*Math.sin((x-76)*.068);
  const channel=Math.max(mid-width-z,z-(upper+(391-upper)*harbour),-32-x);
  const bay=(Math.hypot((x+22)*.85,z-335)-51);
  const cove=Math.hypot((x+265)*.6,z-467)-47;
  return Math.max(mass,-Math.min(channel,bay),-cove,
    58-Math.hypot((x-273)*.83,z-678));
}
function inlandHeight(x,z,d){
  const fade=sstepGL(0,90,-d);
  let h=Math.min(0,-d*.19)+Math.min(3,Math.max(0,-d*.14));
  const spur=Math.sin(.024*x+.012*z)*Math.sin(.033*z-.011*x);
  const folds=Math.sin(.052*x+.014*z)*Math.cos(.048*z)+.32*Math.sin(.092*x-.113*z);
  h+=fade*(14+6*spur+4*folds+7*Math.sin(z*.018-x*.004));
  h+=sstepGL(0,44,-d)*Math.max(0,Math.sin(.016*z+.005*x))*(9+11*sstepGL(240,389,Math.abs(x)));
  const summit=Math.hypot(x+108,(z-530)*1.1);
  h+=30*(1-sstepGL(23,124,summit));
  const shelf=(r,r0,r1,level)=>{h+=(level-h)*(1-sstepGL(r0,r1,r))};
  shelf(summit,38,70,49);
  shelf(Math.hypot(x+114,(z-227)*1.38),25,62,20);
  // Vineyard descends gently towards the cove.
  const farm=Math.max(Math.abs(x+114)-62,Math.abs(z-255)-32);
  shelf(farm,0,24,20-.105*Math.max(0,z-241)+.48*Math.sin((x+114)*.09));
  const bank=Math.abs(z-350);
  shelf(Math.max(Math.abs(x-76),bank-52),5,24,Math.min(9.3,(bank-27)*.63));
  const quay=Math.max(Math.abs(x-160)-40,Math.abs(z-415)-13,405-z);
  shelf(quay,0,14,3.9*sstepGL(0,11,-d));
  if(z<306&&z>206&&x< -46&&x> -181)h+=(20-h)*(1-sstepGL(0,10,Math.max(217-z,z-239,-155-x,x+91)));
  shelf(Math.max(Math.abs(x-280)-27,Math.abs(z-526)-24),0,16,25);
  shelf(Math.max(Math.abs(x-298)-34,Math.abs(z-230)-23),0,18,14);
  if(z<420)shelf(Math.max(Math.abs(x+265)-34,Math.abs(z-408)-6),0,6,2.15*sstepGL(0,6,-d));
  // Blend across the dry overlap only. Preserve every original tree root.
  if(z<195&&Math.abs(x)<216){
    const w=sstepGL(160,195,z),v=sstepGL(164,208,Math.abs(x));
    const edge=sstepGL(0,24,-d);
    const bed=shoreBed(x,z);
    h+=(bed-.15+.39*w-h)*(1-w)*(1-v)*edge;
  }
  return h;
}

// Eight directional fetch sweeps, in metres. Reuse the terrain alpha channel
// so both shader stages see the same shelter without extra texture reads.
function bakeFetch(pixels,w,h){
  const run=new Float32Array(w*h),open=new Float32Array(w*h);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
    const step=2*Math.hypot(dx,dz);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=dx<0?w-1-i:i,z=dz<0?h-1-j:j,k=z*w+x;
      if(pixels[4*k]<100){run[k]=0;continue}
      const edge=(dx!==0&&i===0)||(dz!==0&&j===0);
      run[k]=edge?260:run[k-dx-w*dz]+step;
      open[k]+=sstepGL(100,250,run[k]);
    }
  }
  // Average wet neighbours only, including just behind the run-up line.
  for(let z=0;z<h;z++)for(let x=0;x<w;x++){
    const k=z*w+x;
    let sum=0,n=0;
    if(pixels[4*k]>=80){
      for(let j=Math.max(0,z-2);j<=Math.min(z+2,h-1);j++)
        for(let i=Math.max(0,x-2);i<=Math.min(x+2,w-1);i++){
          const q=j*w+i;
          if(pixels[4*q]>=100){sum+=open[q];n++}
        }
    }
    pixels[4*k+3]=Math.round(20+235*sstepGL(.5,4.2,sum/Math.max(n,1)));
  }
}

// A 2 m field feeds the ocean, paths and tree placement. The mesh uses alternate
// samples outside the centre. Sample its actual triangles for object foundations.
function mapInland(){
  const w=640,h=384,values=new Float32Array(w*h),pixels=new Uint8Array(w*h*4);
  const road=(x,z)=>Math.min(
    Math.abs(x-(76-39*sstepGL(0,145,291-z)+7*Math.sin(z*.058)*sstepGL(0,50,306-z)))+Math.max(0,z-388,130-z),
    Math.abs(z-(247+9*Math.sin((x+95)*.041)+7*Math.sin(x*.016)))+Math.max(0,-206-x,x-65),
    Math.abs(z-(403+.055*(x-120)+3*Math.cos(x*.077)))+Math.max(0,74-x,x-228),
    Math.abs(x-(76-184*sstepGL(392,516,z)+9*Math.sin((z-388)*.077)*(1-sstepGL(468,502,z))))+Math.max(0,383-z,z-533),
    Math.abs(x+114)+Math.max(0,222-z,z-303),
    Math.abs(z-(540+11*Math.sin(x*.037)))+Math.max(0,-375-x,x+115),
    Math.abs(z-(228+68*Math.sin(x*.008)+13*Math.sin(x*.038)))+Math.max(0,56-x,x-380));
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=-640+2*i,z=64+2*j,k=j*w+i,d=inlandDistance(x,z);
    const y=values[k]=inlandHeight(x,z,d);
    pixels[4*k]=clamp(Math.round(d*1.65+100),0,255);
    pixels[4*k+1]=clamp(Math.round(y*3+64),0,255);
    pixels[4*k+2]=Math.min(255,Math.round(road(x,z)*20));
  }
  bakeFetch(pixels,w,h);
  const field=new THREE.DataTexture(pixels,w,h,THREE.RGBAFormat,THREE.UnsignedByteType);
  field.minFilter=field.magFilter=THREE.LinearFilter;field.needsUpdate=true;
  const xyz=[],idx=[];
  // Use one continuous grid with smaller cells in the built valley.
  const xs=[],zs=[];
  for(let i=0;i<w;i+=i>=218&&i<434?1:3)xs.push(i);
  for(let j=0;j<h;j+=j>=58&&j<258?1:3)zs.push(j);
  const cols=xs.length;
  function interval(axis,a){
    let lo=0,hi=axis.length-1;
    while(lo+1<hi){const m=(lo+hi)>>1;if(axis[m]<=a)lo=m;else hi=m}
    return lo;
  }
  function bed(x,z){
    if(z<64||z>820||Math.abs(x)>630)return -20;
    const a=(x+640)*.5,b=(z-64)*.5,i=interval(xs,a),j=interval(zs,b);
    const k=zs[j]*w+xs[i],dx=xs[i+1]-xs[i],dz=zs[j+1]-zs[j];
    const u=(a-xs[i])/dx,v=(b-zs[j])/dz;
    const A=values[k],B=values[k+dx],C=values[k+w*dz],D=values[k+w*dz+dx];
    return u+v<1?A+u*(B-A)+v*(C-A):D+(1-u)*(C-D)+(1-v)*(B-D);
  }
  for(let j=0;j<zs.length;j++)for(let i=0;i<cols;i++){
    const k=zs[j]*w+xs[i],n=xyz.length/3;
    xyz.push(2*xs[i]-640,values[k],64+2*zs[j]);
    if(i&&j&&pixels[4*k]<128)idx.push(n-cols-1,n-1,n-cols,n-cols,n-1,n);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));g.setIndex(idx);
  g.computeVertexNormals();g.computeBoundingSphere();
  const far=new THREE.BufferGeometry(),low=[];
  far.setAttribute('position',g.attributes.position);
  far.setAttribute('normal',g.attributes.normal);
  // Keep the near mesh's exact triangles across the waterline in both LODs.
  // Stitch adjacent coarse blocks with a centre fan, splitting shared edges.
  const rim=new Uint8Array(cols*zs.length);
  for(let j=2;j<zs.length;j+=2)for(let i=2;i<cols;i+=2){
    let lo=Infinity,hi=-Infinity;
    for(let v=j-2;v<=j;v++)for(let u=i-2;u<=i;u++){
      const y=values[zs[v]*w+xs[u]];
      lo=Math.min(lo,y);hi=Math.max(hi,y);
    }
    if(lo<.6&&hi>-.6)rim[j*cols+i]=1;
  }
  for(let j=2;j<zs.length;j+=2)for(let i=2;i<cols;i+=2){
    const k=j*cols+i,a=k-2*cols-2,b=k-2,c=k-2*cols;
    if(rim[k]){
      for(let v=j-1;v<=j;v++)for(let u=i-1;u<=i;u++){
        const n=v*cols+u;
        if(pixels[4*(zs[v]*w+xs[u])]<128)
          low.push(n-cols-1,n-1,n-cols,n-cols,n-1,n);
      }
    }else if(pixels[4*(zs[j]*w+xs[i])]<142){
      const left=rim[k-2],bottom=rim[k+2*cols],right=i+2<cols&&rim[k+2],top=rim[k-2*cols];
      if(left||bottom||right||top){
        const centre=k-cols-1;
        const edge=(u,v,split)=>{
          if(split)low.push(u,(u+v)/2,centre,(u+v)/2,v,centre);
          else low.push(u,v,centre);
        };
        edge(a,b,left);edge(b,k,bottom);edge(k,c,right);edge(c,a,top);
      }else low.push(a,b,c,c,b,k);
    }
  }
  far.setIndex(low);far.computeBoundingSphere();
  return {g,far,bed,road,field};
}

function inlandGround(uniforms){
  return new THREE.ShaderMaterial({uniforms,
    vertexShader:`varying vec3 wp,norm;
    void main(){
      wp=position;norm=normal;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
    fragmentShader:ATMO_GLSL_COMMON+HILL_SHADOW+VERGE_GLSL+VEG_LIGHT_GLSL+`
    varying vec3 wp,norm;
    uniform sampler2D upland,rough;
    void main(){
      vec2 p=wp.xz;
      vec3 n=normalize(norm),sun=normalize(u_lightDir);
      vec4 map=texture2D(upland,(p+vec2(641.,-63.))/vec2(1280.,768.));
      float wide=texture2D(u_noiseTex,p*.0018).g;
      vec3 grass=texture2D(u_noiseTex,p*.018).rgb;
      vec3 grit=texture2D(u_noiseTex,p*.105).rgb;
      vec3 dust=texture2D(u_noiseTex,p*.93).rgb;
      vec3 gravel=texture2D(rough,p*.072).rgb;
      vec3 grassTips=texture2D(rough,p*.44).rgb;
      float slope=1.-n.y;
      float tint=smoothstep(.28,.69,.51*wide+.37*grass.r+.26*grit.g);
      vec3 albedo=mix(vec3(.052,.078,.017),vec3(.29,.232,.067),tint);
      float tilth=1.-smoothstep(.07,.186,slope);
      // Winding hedgerows separate fields of stubble, grain and late lavender.
      vec2 q=mat2(.92,.39,-.39,.92)*p;
      q+=vec2(5.*sin(q.y*.047),10.*sin(q.x*.034)+3.*sin(q.x*.09));
      vec2 plot=q/vec2(62.,40.);
      vec2 border=abs(fract(plot)-.5)*vec2(62.,40.);
      float edge=min(31.-border.x,20.-border.y);
      float cropId=texture2D(u_noiseTex,(floor(plot)+.5)/64.).r;
      float field=tilth*smoothstep(2.,5.,wp.y)*(1.-smoothstep(21.,32.,wp.y))*smoothstep(.27,.32,cropId);
      float row=mix(q.y,q.x,step(.51,cropId));
      float furrow=(.5+.5*sin(row*3.24))*(1.-smoothstep(.75,2.,fwidth(row)));
      vec3 crop=cropId<.43?vec3(.23,.123,.053):cropId<.59?vec3(.14,.166,.032):
        cropId<.8?vec3(.43,.306,.087):vec3(.19,.117,.174);
      crop*=.82+.36*furrow+.3*grass.b;
      crop=mix(vec3(.052,.064,.012),crop,smoothstep(.6,2.4,edge+.65*grit.b));
      albedo=mix(albedo,crop,field*.88);
      float vines=max(abs(p.x+114.)-59.,abs(p.y-266.)-21.);
      if(vines<2.)albedo=mix(albedo,vec3(.19,.134,.046)*(.74+.44*grit.g),1.-smoothstep(-1.,1.,vines));
      vec3 silt=mix(vec3(.26,.185,.119),vec3(.59,.47,.312),grass.r);
      albedo=mix(albedo,silt,smoothstep(.8,1.9,2.65-abs(wp.y)+grit.b*.36));
      float ledge=smoothstep(.1,.30,slope+grit.b*.08+gravel.g*.11-.05);
      float strata=sin(wp.y*2.6+grass.g*7.+p.x*.11)*.06;
      albedo=mix(albedo,mix(vec3(.105,.081,.048),vec3(.36,.302,.223),gravel.r+strata),ledge);
      albedo*=.32+gravel.r*.77+grassTips.g*.65;
      if(vines<0. && abs(p.x+114.)>6.)albedo*=.75+.21*cos((p.x+114.)*2.31);
      float port=max(abs(p.x-160.)-40.,abs(p.y-405.)-7.);
      albedo=mix(albedo,vec3(.38,.32,.22)*(.43+gravel.g),1.-smoothstep(-.8,.3,port+grit.r));
      float court=max(abs(p.x+114.)-22.,abs(p.y-230.)-11.);
      albedo=mix(albedo,vec3(.38,.31,.19)*(.43+gravel.g),1.-smoothstep(-.8,.3,court+grit.r));
      vec2 temple=p-vec2(280.,522.);
      float paving=min(max(abs(temple.x)-1.85,abs(temple.y-10.)-19.),length(temple)-8.);
      albedo=mix(albedo,vec3(.37,.307,.205)*(.47+gravel.g),1.-smoothstep(-.7,.4,paving+grit.g*.5));
      vec2 farm=p-vec2(298.,230.);
      float pasture=max(abs(farm.x)-30.,abs(farm.y)-20.);
      albedo=mix(albedo,vec3(.117,.165,.034)*(.43+grass.g),1.-smoothstep(-2.,1.,pasture));
      float path=min(abs(farm.x)-1.,abs(farm.y+3.)-1.);
      albedo=mix(albedo,vec3(.38,.26,.15)*(.41+gravel.g),(1.-smoothstep(-.2,.28,path+grit.g*.4))*(1.-smoothstep(-3.,0.,pasture)));
      float track=map.b*12.75+.7*(grit.r-.5);
      float ruts=abs(track-.94);
      vec3 chalk=mix(vec3(.32,.223,.12),vec3(.61,.467,.286),smoothstep(.54,1.13,grit.r+.45-ruts*.58));
      albedo=mix(albedo,chalk,(1.-smoothstep(1.96,3.15,track))*smoothstep(1.,2.6,wp.y));
      albedo*=(.38+.56*grass.g+.43*grit.r+.38*dust.g+.21*dust.b)*(.79+.32*wide);
      float shade=hillLight(wp+n*.32+sun*.23);
      vec3 light=hemiIrr(n)+u_sunColor*u_sunIntensity*shade*max(dot(n,sun),0.);
      vec3 col=albedo*(light*.32+u_mid*.23+u_bounce*.22);
      col=applyAerial(col,wp);
      float seam=(1.-smoothstep(166.,211.,p.y))*(1.-smoothstep(170.,210.,abs(p.x)))*smoothstep(1.,3.,wp.y);
      if(seam>0.)col=mix(col,verge(rough,wp,shade),seam);
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
}

function inlandBuildings({house,batch,mergeStone},bed,put){
  const ochre=0xd6a573,cream=0xe4cfaa,stone=0xb09774,trim=0xe2c79b,roof=0xa75131;
  const dark=0x362f26,green=0x37534a,brown=0x734531;
  const cottage=(x,z,yaw,w,d,n,c,s)=>house(x,z,yaw,w,d,n,c,s,false,bed(x,z)-.11);
  const join=pieces=>put(mergeStone(pieces,true));
  const turn=Math.PI;
  // Wine estate around a gravel court and a square dovecote.
  const estate=[cottage(-114,224,.015,14,10,2,ochre,green),
    cottage(-132,229,.21,9,13,1,cream,brown),cottage(-97,231,-.22,8,10,1,cream,green),
    cottage(-103,218,-.1,7,8,2,0xdebb8d,green),cottage(-150,217,.68,8,12,1,ochre,green)];
  const farm=batch(0,0,0,0,{x:0,y:0,z:0});
  function tower(b,x,y,z,r,h){
    b.box(x,y+h/2,z,r,h,r,cream);
    b.box(x,y+h-.22,z,r+.6,.37,r+.6,trim);
    for(const k of [-1,1]){
      for(const i of [-.85,.85]){
        b.box(x+i,y+h-1.84,z+k*r/2,.54,1.38,.17,dark);
        b.box(x+k*r/2,y+h-1.84,z+i,.17,1.38,.54,dark);
      }
      const a=r*.5+.52,peak=[x,y+h+2.47,z];
      b.face([[x-a,y+h,z+a*k],[x+a,y+h,z+a*k],peak],roof,2);
      b.face([[x+a*k,y+h,z-a],[x+a*k,y+h,z+a],peak],roof,2);
    }
    b.pole([x,y+h+2.31,z],[x,y+h+3.83,z],.08,.035,dark);
  }
  tower(farm,-123.5,19,223,5.6,13.4);
  // Pergola along the facade.
  for(let i=-7;i<=7;i+=2)farm.box(-114+i,21.43,232,.26,3.1,.26,trim);
  for(let i=0;i<=18;i++)farm.box(-121+i*.78,23,230.5,.14,.19,3.8,brown);
  farm.box(-114,22.86,232,14.7,.2,.24,dark);
  for(const side of [-1,1]){
    farm.box(-114+side*13.7,20.56,242,21,1.7,.68,stone,1);
    farm.box(-114+side*13.7,21.47,242,21,.16,.86,trim);
    farm.box(-114+side*3.1,21.12,242,.94,2.69,.94,cream,1);
    farm.oval(-114+side*3.1,22.64,242,.32,.32,.32,trim);
  }
  join([...estate,farm.finish('PATCH')]);

  // Seven real openings, including the stone vaults, wedge stones and piers.
  const b=batch(0,0,0,0,{x:0,y:0,z:0});
  for(let i=-3;i<=3;i++){
    const z=350+i*12,r=4.82,y=2.22;
    for(let j=0;j<19;j++){
      const u=j*turn/19,v=(j+1)*turn/19;
      const arc=(a,s,R)=>[76+s,y+Math.sin(a)*R,z+Math.cos(a)*R];
      b.face([arc(u,-3,r),arc(u,3,r),arc(v,3,r),arc(v,-3,r)],stone,1,.63);
      for(const sign of [-1,1]){
        const p=arc(u,3*sign,r),q=arc(v,3*sign,r);
        b.face([p,q,[q[0],9,q[2]],[p[0],9,p[2]]],stone,1);
        const s=3.061*sign,R=r+(j===9?1.13:.73);
        b.face([arc(u,s,r),arc(v,s,r),arc(v,s,R),arc(u,s,R)],j===9?cream:trim,0,.85+.14*(j%2));
      }
    }
  }
  for(let i=-4;i<4;i++){
    const z=356+i*12;
    b.box(76,-.45,z,6,5.35,2.38,stone,1);
    b.box(76,5.58,z,6,6.81,2.38,stone,1);
    for(const s of [-1,1]){
      b.pole([76+s*2.82,-2,z],[76+s*2.82,3.36,z],1.64,1.41,stone,1,10);
      b.pole([76+s*2.82,3.37,z],[76+s*2.82,4.15,z],1.43,.012,trim,1,10);
      b.box(76+s*2.92,9.91,z,1.02,1.88,1.05,trim,1);
      b.box(76+s*2.92,10.94,z,1.18,.24,1.2,cream);
    }
  }
  b.box(76,9.12,350,6.54,.45,86,trim,1);
  for(const s of [-1,1]){
    b.box(76+2.9*s,9.86,350,.53,1.1,86,stone,1);
    b.box(76+2.9*s,10.46,350,.71,.14,86,trim);
  }
  put(b.finish('PATCH'));

  // Fishing village, two timber piers and moored lateen boats.
  const village=[],quay=batch(0,0,0,0,{x:0,y:0,z:0});
  for(let i=0;i<7;i++){
    const x=126+10*i;
    village.push(cottage(x,407+1.2*Math.cos(i),turn+.07*Math.sin(i),7.4,7.2,i===2||i===6?1:2,
      [cream,ochre,0xce926e,0xe3cdb0][i%4],i%2?green:0x4e6362));
    if(i!==3)village.push(cottage(x+3,419+.9*Math.sin(i),turn+.18,8.4,8.5,i%3===0?2:1,i%2?cream:ochre,green));
  }
  tower(quay,158,3.25,418,5.6,13);
  quay.box(159,.67,395,79,2.91,5,stone,1);
  quay.box(159,2.16,395,79,.22,5.32,trim);
  // Stone stairs connect the upper street with the landing. Canvas shades,
  // barrel hoops and bollards provide a human scale along the promenade.
  for(const x of [128,148,168,188]){
    for(let i=0;i<10;i++)quay.box(x,2.18+i*.183,397.48+i*.5,3.1,.34,.66,trim,1);
  }
  for(let i=0;i<17;i++){
    const x=121+i*4.7;
    quay.pole([x,2.17,392.82],[x,2.8,392.82],.12,.14,dark);
    if(i%4===0){
      quay.pole([x,2.19,393.2],[x,5.04,393.2],.067,.052,dark);
      quay.box(x,5.2,393.2,.34,.48,.34,0xf0d6a3,3);
      quay.pole([x,5.42,393.2],[x,5.72,393.2],.36,.054,dark,0,6);
    }
  }
  for(let i=0;i<6;i++){
    const x=128+11*i;
    const c=[0x963927,0x38544f,0x926631][i%3];
    for(let k=0;k<9;k++){
      const a=x-2.25+k*.5;
      quay.face([[a,6.53,402.96],[a+.5,6.53,402.96],[a+.5,5.79,400.22],[a,5.79,400.22]],k%2?cream:c,4);
      quay.box(a+.25,5.66,400.2,.5,.26,.06,k%2?cream:c,4);
    }
    for(const side of [-1,1]){
      quay.pole([x+side*2.12,2.25,400.34],[x+side*2.12,5.86,400.34],.06,.05,brown);
      const u=x+side*.5;
      quay.box(u,2.56,394.68,.72,.74,.74,brown);
      for(const v of [-1,1])quay.box(u,2.55+v*.24,394.68,.76,.081,.76,trim);
    }
    quay.pole([x+1.4,2.23,394.65],[x+1.4,3.18,394.65],.34,.32,brown,0,11);
    for(const y of [2.32,2.95])quay.pole([x+1.4,y,394.65],[x+1.4,y+.07,394.65],.36,.36,dark,0,11);
  }
  for(const x of [138,176]){
    for(let j=0;j<37;j++)quay.box(x,1.28,393-.48*j,3.36,.23,.468,brown,0,.86+.07*(j%3));
    for(let j=0;j<=5;j++)for(const s of [-1,1])
      quay.pole([x+s*1.5,-1,393-j*3.43],[x+s*1.5,1.88,393-j*3.43],.176,.157,dark);
  }
  for(const [x,z] of [[134.8,382],[179.4,380],[172.5,386],[111,361]]){
    const colour=x<150?0x365560:0x8e472c;
    quay.oval(x,.21,z,1.26,.85,3.87,colour,13,7);
    quay.oval(x,.72,z,1.18,.32,3.51,cream,12,5);
    quay.pole([x,.83,z],[x,8.36,z],.105,.045,dark);
    quay.pole([x,8.15,z],[x,.95,z+3.15],.019,.02,brown,0,4);
    quay.pole([x,8.15,z],[x,.95,z-3.15],.019,.02,brown,0,4);
    quay.pole([x,1.69,z],[x+.4,2.21,z+3.33],.056,.044,brown,0,5);
    quay.face([[x,8.26,z],[x,7.75,z],[x+.29,7.82,z+1.32]],roof,4);
    quay.face([[x,7.95,z],[x,1.61,z],[x+.37,2.18,z+3.08]],cream,4);
    quay.face([[x,7.3,z-.23],[x-.68,1.51,z-3.55],[x,1.59,z-.3]],0xd8b389,4);
  }
  join([...village,quay.finish('PATCH')]);

  // Irregular dry-stone retaining walls following the steep banks.
  const paths=batch(0,0,0);
  function parapet(track){
    for(let j=1;j<track.length;j++){
      const [x,z]=track[j-1],[u,v]=track[j],y=bed(x,z),t=bed(u,v);
      if(Math.min(y,t)<.55||(z>475&&Math.abs(x+108)<12))continue;
      for(const a of [-.28,.28])paths.face([[x,y-1,z+a],[u,t-1,v+a],[u,t+.77,v+a],[x,y+.77,z+a]],stone,1);
      paths.face([[x,y+.77,z-.28],[u,t+.77,v-.28],[u,t+.77,v+.28],[x,y+.77,z+.28]],trim);
      if(j%5===0)paths.box(u,t+.35,v,.78,1.27,.76,stone,1);
    }
  }
  parapet(Array.from({length:57},(_,i)=>[108+i*1.8,430+Math.sin(.11*i)*1.95]));
  parapet(Array.from({length:49},(_,i)=>[-174+i*2.62,290+Math.cos(i*.16)*.91]));
  parapet(Array.from({length:66},(_,i)=>[-169+i*2,484+Math.sin(.076*i)*6]));
  const rng=mulberry32(983);
  for(let i=0;i<860;i++){
    const x=rng()*423-202,z=rng()*280+242;
    const y=bed(x,z);
    if(y<-.5||y>42||(Math.abs(x-76)<6&&z>301&&z<399)||(x>95&&z>364&&z<430)||
       (x< -43&&z<296)||Math.abs(bed(x+2,z)-bed(x-2,z))+Math.abs(bed(x,z+2)-bed(x,z-2))<1.5)continue;
    const r=.5+rng()*2.4;
    paths.oval(x,y-.16,z,r,r*(.4+.48*rng()),r*.9,i%2?0x877562:0x9d8f76,6,4,0,.55);
  }
  put(paths.finish('PATCH'));

  // A weathered hill fort. The south gate opens through the curtain wall.
  const fort=batch(0,0,0,0,{x:0,y:0,z:0}),rock=0xab9275;
  const X=-108,Z=530;
  function wall(x,z,w,d,h){
    fort.box(x,46+h*.5,z,w,h,d,rock,1);
    fort.box(x,46+h,z,w+.46,.56,d+.46,trim,1);
    const n=Math.floor(Math.max(w,d)/2.46);
    for(let j=0;j<n;j++){
      const t=(j+.5)/n-.5;
      fort.box(x+(w>d?t*w:0),46.76+h,z+(d>w?t*d:0),1.24,1.42,1.24,rock,1);
    }
  }
  for(const side of [-1,1]){
    wall(X+side*24,Z,2.1,36,10);
    wall(X+side*13.6,Z-18,20.8,2.23,10.3);
  }
  wall(X,Z+18,48,2.1,10);
  fort.box(X,55.42,Z-18,7,2.45,2.23,rock,1);
  for(const a of [-1,1])for(const b of [-1,1]){
    const x=X+a*24,z=Z+b*18,h=60+(a===b?3:1);
    fort.pole([x,43,z],[x,h,z],5.3,4.18,rock,1,24);
    fort.pole([x,h-.92,z],[x,h+.24,z],4.17,4.94,stone,1,24);
    fort.pole([x,h+.21,z],[x,h+.62,z],4.99,4.99,trim,1,24);
    for(let i=0;i<12;i++){
      const dx=Math.sin(i*turn/6),dz=Math.cos(i*turn/6);
      fort.box(x+4.18*dx,h+1.31,z+4.18*dz,1.23,1.74,1.22,rock,1);
      if(!(i%2))fort.box(x+4.38*dx,h-3.22,z+4.38*dz,.36,1.73,.36,dark);
    }
  }
  for(const s of [-1,1]){
    wall(X+s*5.4,Z-18,4.65,5.5,15);
    fort.box(X+s*5.4,58.1,Z-20.8,.63,1.78,.16,dark);
  }
  wall(X-5,Z+3,13,11,24);
  for(let j=0;j<3;j++)for(let i=-1;i<2;i++){
    fort.box(X-5+i*3,60+j*3.3,Z-2.55,.88,1.75,.32,dark);
    fort.box(X+1.55,60+j*3.3,Z+3+i*3,.21,1.75,.89,dark);
  }
  fort.pole([X-5,70,Z+3],[X-5,78,Z+3],.13,.066,brown);
  for(let i=0;i<10;i++){
    const pt=(j,y)=>[X-5+j*.45,y-.61*Math.sin(j*.31),Z+3+.48*Math.sin(j*.89)];
    fort.face([pt(i,77.8),pt(i,75),pt(i+1,75),pt(i+1,77.8)],i===6?trim:0xa23924,4);
  }
  join([fort.finish('PATCH'),cottage(-94,538,-1.63,8,13,2,ochre,brown)]);
}

// Shared tree prototypes. Instance data is generated once and compacted per
// camera. A coarser canopy is sufficient at the far side of the valley.
function inlandPlants({batch},bed,road,plant){
  const rand=mulberry32(8239),tau=Math.PI*2;
  const stands=[[],[],[],[]]; // pine, olive, cypress, grape vines
  function add(id,x,z,h,w){
    const y=bed(x,z);
    stands[id].push([x,y-.19,z,w,h,rand()*tau,.72+rand()*.5]);
  }
  for(let i=0;i<5200;i++){
    const x=rand()*1100-550,z=151+rand()*615,y=bed(x,z);
    if(y<3.5||road(x,z)<4.3||Math.hypot(x+108,z-530)<34||
        (x>-182&&x< -47&&z<300)||(x>108&&x<207&&z>370&&z<434))continue;
    if((Math.abs(x)<190&&z<175)||(Math.abs(x+108)<29&&z>438&&z<520))continue;
    const grove=Math.sin(x*.051+z*.017)+Math.sin(z*.094)+Math.cos(x*.024-z*.059);
    if(grove<.25&&rand()>.19)continue;
    const pine=y>22||grove>1.13||rand()>.72;
    const h=pine?6+rand()*9:3.9+rand()*4;
    add(pine?0:1,x,z,h,h*(pine?.235:.48));
  }
  for(let j=0;j<2;j++){
    const s=j*2-1;
    for(let i=0;i<9;i++)add(2,-114+s*(4.2+.12*rand()),245+i*5.44,7.8+rand()*4.2,.82+rand()*.48);
    for(let i=0;i<7;i++)add(2,76+s*4.8,301-6*i,6.4+4*rand(),1.13);
    for(let i=0;i<9;i++)add(2,-108+s*(28+rand()*6),498+7.6*i,6.8+rand()*4,1.15);
    for(let i=0;i<9;i++)add(2,119+rand()*79,422+rand()*5,7.8+rand()*6,1.15);
    for(let j=0;j<19;j++)for(let k=0;k<21;k++){
      const x=-114+s*(7+j*2.72+.65*Math.sin(k*.16));
      add(3,x,246+2*k,1.32+.56*rand(),.76+rand()*.17);
    }
  }
  // Smaller olive scrub clumps along field margins, the bridge and terraces.
  for(let i=0;i<1050;i++){
    const x=rand()*459-230,z=266+rand()*250,y=bed(x,z);
    if(y<.58||road(x,z)<3.5||Math.hypot(x+108,z-530)<37||
      (x>114&&x<202&&z>363&&z<429)||(x< -43&&z<298))continue;
    if(y>4&&road(x,z)>9&&rand()<.55)continue;
    const size=.96+rand()*2.68;
    add(1,x,z,size,size*.69);
  }
  for(let i=0;i<54;i++){
    const x=-196-7.7*(i%9),z=251+8.3*Math.floor(i/9);
    if(bed(x,z)>2.5)add(1,x,z,5+rand()*1.4,2.88);
  }
  const palette=[[0x3a512d,0x53673a,0x46522d],[0x676f3a,0x77844b,0x4a5f34],
    [0x304020,0x3b4b23,0x4b572a],[0x798334,0x68772c,0x5a6b24]];
  for(let id=0;id<4;id++)for(const near of [false,true]){
    const {face,oval,pole,finish}=batch(0,0,0);
    const colour=()=>palette[id][Math.floor(rand()*3)];
    if(id!==3||near)pole([0,0,0],[.022,.71,.03],id===2?.135:.065,.028,0x533923,0,near?6:3);
    const pine=id===0,spire=id===2,grape=id===3;
    if(pine||spire){
      const tiers=near?7:4,sides=near?8:5;
      const profile=t=>spire?Math.pow(Math.sin(Math.PI*(t*.82+.16)),.56):1-.96*t;
      const tip=(t,a,r)=>[r*Math.cos(a),.16+.84*t,r*Math.sin(a)];
      for(let j=0;j<tiers;j++){
        const t=j/tiers,q=(j+1)/tiers;
        const r=profile(t)*(near?.71:.91);
        for(let i=0;i<sides;i++){
          const a=tau*i/sides+j*.4,b=a+tau/sides;
          const top=profile(q)*(j===tiers-1?.04:.49);
          face([tip(t+rand()*.05,a,r),tip(t-rand()*.06,b,r*(.84+rand()*.36)),
            tip(q+.044,b,top),tip(q+.044,a,top)],colour(),4,.72+.27*t);
        }
      }
    }else{
      oval(0,.64,0,.78,.285,.83,colour(),near?7:5,near?4:3,4,.39);
      if(near&&!grape)for(let j=0;j<4;j++){
        const a=tau*j/4;
        pole([0,.27,0],[.62*Math.cos(a),.63,.62*Math.sin(a)],.045,.01,0x6b5740,0,4);
      }
    }
    // Loose sprays sit outside the opaque core. Their cutout textures are the
    // same Golden Line atlas cells used by the existing trees on the coast.
    const coords=[];
    const count=near?(grape?14:spire?86:pine?73:48):0;
    for(let i=0;i<count;i++){
      const a=i*2.39996,dx=Math.cos(a),dz=Math.sin(a),t=(i+rand())/count;
      const r=pine?.94*(1-t):spire?.87*Math.pow(Math.sin(.1+t*2.96),.55):.63+rand()*.25;
      const y=pine||spire?.18+t*.77:.41+.42*t;
      const w=grape?.64:spire?.57:pine?.25+.45*(1-t):.67;
      const h=(pine||spire?.11:.17)*(.7+rand()*.7);
      const reach=(pine||spire?.46:.24)*(rand()+.4);
      const pt=(k,m)=>[dx*(r-m*reach)-dz*w*k,y+m*h,dz*(r-m*reach)+dx*w*k];
      face([pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1)],colour(),4,.86+.48*t);
      const cell=pine?3+i%2:spire?10:grape?9:13;
      const u=(cell%4)*.25+.005,v=Math.floor(cell/4)*.25+.005;
      coords.push(u,v+.24,u+.24,v+.24,u+.24,v,u,v);
    }
    const g=finish('PATCH');
    const uv=new Float32Array(g.attributes.position.count*2);
    uv.set(coords,uv.length-coords.length);g.setAttribute('spray',new THREE.BufferAttribute(uv,2));
    plant(g,stands[id],near,id);
  }
}

function createInland({scene,renderer,builders,noiseTex,foliage,detail}){
  const root=new THREE.Group(),depth=new THREE.Scene(),lists=[];
  const total=[0,0,0,0];
  const light=new THREE.OrthographicCamera(-685,685,480,-480,10,1650);
  const centre=new THREE.Vector3(0,14,410);
  const uniforms=atmoUniformsGLSL({...INLAND_MAP,u_noiseTex:{value:noiseTex},leaves:{value:foliage},rough:{value:detail}});
  const view=new THREE.Matrix4(),planes=new Frustum(),sphere=new Sphere(),last=new THREE.Matrix4();
  const cast=new THREE.ShaderMaterial({side:THREE.DoubleSide,colorWrite:false,
    vertexShader:`void main(){
      vec4 p=vec4(position,1.);
      #ifdef USE_INSTANCING
        p=instanceMatrix*p;
      #endif
      gl_Position=projectionMatrix*modelViewMatrix*p;
    }`,fragmentShader:'void main(){gl_FragColor=vec4(0.);}'});
  let built=false,active=false,lastSun,rt,field,terrain,regions;
  root.name='内陆丘陵';scene.add(root);
  function surface(mode){
    // Reuse the coast's limewash, clay roof, masonry and warm window materials.
    const source=builders.material(mode,false);
    return new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms,defines:{[mode]:1},
      vertexShader:`uniform float u_time;attribute vec4 pigment;
        varying vec4 vPaint;varying vec3 vWorld,vN;
        #ifdef USE_INSTANCING
          attribute float tint;attribute vec2 spray;varying vec2 sprig;
        #endif
        void main(){
          vPaint=vec4(pigment.rgb,pigment.a*255.);
          vWorld=position;vN=normal;
          #ifdef USE_INSTANCING
            vPaint.rgb*=tint;sprig=spray;
            vWorld=(instanceMatrix*vec4(position,1.)).xyz;
            mat3 m=mat3(instanceMatrix);
            vN=m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])));
            vWorld.xz+=vec2(.03,.015)*position.y*position.y*sin(u_time*1.42+vWorld.z*.42+vWorld.x*.11);
          #endif
          gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
        }`,
      fragmentShader:HILL_SHADOW+(mode==='LEAF'?'uniform sampler2D leaves;varying vec2 sprig;':'')+source.fragmentShader
        .replace('vegShadow(vWorld+N*.092+L*.19)','hillLight(vWorld+N*.28+L*.27)')
        .replace('if(detail<.26)discard;', `
          if(sprig.x>0.){
            vec4 spray=texture2D(leaves,sprig);
            if(spray.a<.4)discard;
            albedo*=.47+1.49*spray.r;
          }else if(detail<.205&&kind>3.5)discard;`)
    });
  }
  function build(){
    field=mapInland();
    INLAND_MAP.upland.value=field.field;
    const n=2048;
    rt=new THREE.WebGLRenderTarget(n,n,{format:THREE.RedFormat,
      type:THREE.UnsignedByteType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,
      depthTexture:new THREE.DepthTexture(n,n,THREE.UnsignedIntType)});
    INLAND_MAP.hillDepth.value=rt.depthTexture;
    const stone=surface('STONE'),leaf=surface('LEAF');
    function put(g,mat=stone){
      const mesh=new THREE.Mesh(g,mat);
      root.add(mesh);
      depth.add(new THREE.Mesh(g,cast));
      return mesh;
    }
    terrain=put(field.g,inlandGround(uniforms));
    inlandBuildings(builders,field.bed,put);
    inlandPlants(builders,field.bed,field.road,(g,group,near,id)=>{
      group=group.filter(([x,y,z])=>!inGarden(x,z));
      const count=group.length;
      const m=new THREE.InstancedMesh(g,leaf,count);
      m.frustumCulled=false;m.instanceMatrix.setUsage(DynamicDrawUsage);
      const colors=new Float32Array(count);
      const tint=new THREE.InstancedBufferAttribute(new Float32Array(count),1);
      g.setAttribute('tint',tint);
      const source=new Float32Array(count*16);
      const matrix=new THREE.Matrix4(),s=new THREE.Vector3();
      for(let i=0;i<count;i++){
        const [x,y,z,w,h,yaw,c]=group[i];
        matrix.makeRotationY(yaw).scale(s.set(w,h,w)).setPosition(x,y,z);
        matrix.toArray(source,i*16);colors[i]=c;
      }
      root.add(m);
      if(!near){
        if(id!==3)for(const [x,y,z,w,h] of group){
          if(h>2.6)builders.navigation.trunk(x,z,y,h,Math.min(.41,w*.103));
        }
        total[id]=count;
        const shadow=new THREE.InstancedMesh(g,cast,count);
        shadow.instanceMatrix.array.set(source);depth.add(shadow);
      }
      lists.push({m,source,colors,tint,group,near,cut:id===3?57:id===2?111:125});
    });
    regions=createRegions({root,depth,builders,renderer,ground:field.bed,put,stone,leaf,noiseTex});
    built=true;
  }
  function enable(on){
    if(on&&!built)build();
    if(!on)regions?.hide();
    active=root.visible=on;last.identity();
    INLAND_MAP.withLand.value=Number(on);
    document.getElementById('withLand').checked=on;
  }
  function update(camera,dt,visitor){
    if(!active)return;
    camera.updateMatrixWorld();
    const m=camera.matrixWorld.elements;
    const maxZ=-m[10]+Math.tan(camera.fov*Math.PI/360)*(camera.aspect*Math.abs(m[2])+Math.abs(m[6]));
    root.visible=camera.position.z>80||maxZ>0;
    if(!root.visible){regions.hide();return}
    view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(!last.equals(view))planes.setFromProjectionMatrix(view);
    regions.update(camera,dt,planes,visitor);
    // Separate, cached shadow projection. The original moving tree shadow camera
    // remains centred on the beach and never redraws the whole countryside.
    const sun=ATMO.u.lightDir.value;
    if(!lastSun||lastSun.distanceToSquared(sun)>.00025){
      lastSun=sun.clone();
      light.position.copy(centre).addScaledVector(sun,825);light.lookAt(centre);
      light.updateMatrixWorld(true);
      INLAND_MAP.hillMatrix.value.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse);
      const target=renderer.getRenderTarget();
      try{renderer.setRenderTarget(rt);renderer.clear();renderer.render(depth,light)}
      finally{renderer.setRenderTarget(target)}
    }
    if(last.equals(view))return;
    last.copy(view);
    terrain.geometry=camera.position.z<83?field.far:field.g;
    for(const {m,source,colors,tint,group,near,cut} of lists){
      let k=0;
      const data=m.instanceMatrix.array;
      for(let i=0;i<group.length;i++){
        const tree=group[i],h=tree[4];
        sphere.center.set(tree[0],tree[1]+h*.5,tree[2]);
        sphere.radius=h*.78;
        const d=camera.position.distanceToSquared(sphere.center);
        if((d<cut*cut)!==near||!planes.intersectsSphere(sphere))continue;
        for(let j=0;j<16;j++)data[16*k+j]=source[16*i+j];
        tint.array[k++]=colors[i];
      }
      m.count=k;m.visible=!!k;
      if(k){m.instanceMatrix.needsUpdate=true;tint.needsUpdate=true}
    }
  }
  return {enable,update,root,total,get regions(){return regions},get active(){return active},
    bed:(x,z)=>active?field.bed(x,z):0};
}
