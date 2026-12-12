// Three small districts on the mainland. Coordinates are relative to each
// foundation. Keep large silhouettes on flyovers and stream the finer meshes.
function inGarden(x,z){
  return Math.abs(x-280)<26&&Math.abs(z-526)<23||
    Math.abs(x-298)<32&&Math.abs(z-230)<21||
    Math.abs(x+265)<34&&Math.abs(z-410)<13;
}
const ROOF_INK=0x434752, CEDAR=0x693622, LIME=0xf1e6ce, VERMILION=0xbb4326;
function tiledRoof(b,x,y,z,width,h,ridge=0){
  // Concave roof courses and lifted corners, including the underside fascia.
  const {face,pole}=b;
  for(let i=0;i<4;i++){
    const pt=(u,v)=>{
      const reach=width*(1-v),a=reach*u+(i%2?0:ridge*u),c=reach+(i%2?ridge:0);
      const k=h*(.19*Math.pow(Math.abs(u),4)*(1-v)+v*(.45+.55*v));
      return [x+[a,c,-a,-c][i],y+k,z+[c,-a,-c,a][i]];
    };
    for(let j=-4;j<4;j++){
      const l=j/4,r=l+.25;
      for(let k=0;k<3;k++)face([pt(l,k/3),pt(r,k/3),pt(r,(k+1)/3),pt(l,(k+1)/3)],ROOF_INK,2,1+k*.085);
      const p=pt(l,0),q=pt(r,0);
      face([p,q,[q[0],q[1]-.23,q[2]],[p[0],p[1]-.23,p[2]]],0x302e32);
      face([[x,y+.48,z],p,q],0x512c20);
    }
    for(let j=0;j<3;j++)pole(pt(1,j/3),pt(1,(j+1)/3),.135,.127,0x73737a,2,6);
    const tip=pt(1,0);
    pole(tip,[tip[0]+Math.sign(tip[0]-x)*.36,tip[1]+h*.16,tip[2]+Math.sign(tip[2]-z)*.36],.15,.04,0x555464);
  }
  if(ridge)pole([x-ridge-.25,y+h,z],[x+ridge+.25,y+h,z],.15,.15,ROOF_INK);
}
function lakeTown(b,d){
  const {box,pole}=b;
  const elm=0x553326, stone=0x877969;
  function lantern(x,y,z){
    d.oval(x,y,z,.26,.36,.26,0xdb3721,10,7,3);
    d.pole([x,y-.69,z],[x,y+.57,z],.042,.032,0xc8863c);
    for(const s of [-1,1])d.box(x,y+s*.32,z,.28,.076,.28,0x7a4628);
  }
  box(0,1,0,59,2.6,11,stone,1);
  box(0,1.04,6,57,2.3,1,0x827873,1);
  box(0,2.23,6,57.2,.2,1.28,0xc3b7a0,1);
  // Stepped, tile-capped firewalls between houses along the embankment.
  for(const [x,z,w,n] of [[-22,-2,8,2],[-14,-.6,7,1],[-6,-1,8,2],[2,-1,7,2],[10,-2.8,8,1],[22,-2.3,9,2],[-18,-10,9,2],[3,-10,10,2],[15,-10,8,2]]){
    const top=2.3+n*2.8,f=z+3.5;
    box(x,(top+1.8)/2,z,w,top-1.8,7,LIME);
    for(const s of [-1,1]){
      const a=x+s*w*.5;
      b.face([[a,top,z-3.5],[a,top,z+3.5],[a,top+1.82,z]],LIME);
      b.face([[x-w*.5,top-.17,z+s*4.2],[x+w*.5,top-.17,z+s*4.2],[x+w*.5,top+1.76,z],[x-w*.5,top+1.76,z]],ROOF_INK,2);
      for(let j=-2;j<=2;j++){
        const y=top+2.15-Math.abs(j)*.58;
        box(a,(y+top-.1)/2,z+j*1.56,.24,y-top+.1,1.56,LIME);
        box(a,y,z+j*1.56,.45,.17,1.69,ROOF_INK,2);
      }
    }
    box(x,top+1.79,z,w+.6,.19,.21,0x333236);
    for(let l=0;l<n;l++){
      const cy=3.69+l*2.8;
      box(x,cy+1.2,f+.12,w,.19,.34,elm);
      for(let i=-1;i<=1;i++){
        const a=x+i*w*.301;
        d.box(a,cy-.1,f+.08,1.6,1.9,.12,elm);
        d.box(a,cy+.07,f+.16,1.35,1.38,.06,0x997951,3);
        for(let k=-2;k<=2;k++)d.box(a+k*.27,cy+.07,f+.21,.057,1.47,.046,elm);
        for(const k of [-.32,.46])d.box(a,cy+k,f+.22,1.43,.07,.052,elm);
      }
    }
    box(x,5.04,f+.62,w+.22,.14,1.5,ROOF_INK,2);
    for(const s of [-1,1]){
      box(x+s*(w*.5-.34),3.59,f+1.01,.17,2.8,.17,elm);
      lantern(x+s*w*.34,4.41,f+1.12);
    }
  }
  // Waterside gallery and open pavilion.
  for(let j=0;j<7;j++)box(-5,2.21-j*.285,6.5+j*.44,7,.34,.66,0xb8ab97,1);
  box(11,1.48,9,2.8,.25,6,elm);
  for(let i=0;i<4;i++)box(11,2.17-i*.16,6.51+i*.4,2.85,.18,.45,elm);
  box(11,1.46,13,7,.38,6.9,elm);
  for(const s of [-1,1])for(const t of [-1,1]){
    const x=11+2.72*s,z=13+2.72*t;
    pole([x,-1.8,z],[x,5.93,z],.23,.15,0x8f3220);
    box(x,1.03,z,.64,1.53,.64,stone,1);
    box(x,5.45,z,.76,.26,.75,0x803125);
    lantern(x-.37*s,5.06,z+.45*t);
  }
  for(let i=-1;i<=1;i+=2){
    for(const h of [2.05,2.5,5.32]){
      box(11,h,13+i*2.72,5.6,.122,.143,0x9e3723);
      box(11+i*2.72,h,13,.143,.122,5.6,0x9e3723);
    }
    for(let j=-5;j<=5;j++){
      d.box(11+j*.46,2.07,13+i*2.72,.068,.95,.07,CEDAR);
      d.box(11+i*2.72,2.07,13+j*.46,.068,.95,.07,CEDAR);
    }
  }
  tiledRoof(b,11,5.78,13,4.08,3.32);
  b.oval(11,9.14,13,.25,.44,.25,0xb68844);
  // A landing stage for the egrets.
  for(const x of [-4,-4.75]){
    pole([x,-2,14.5],[x,.38,14.5],.144,.14,elm);
    d.pole([x,.21,14.5],[x,.29,14.5],.158,.158,0xba956d);
  }
}
function mountainTemple(b,d){
  const {box,pole}=b,red=VERMILION,gold=0xd4a041;
  const grey=0xa19783;
  for(let k=0;k<5;k++)box(0,k*.224,0,11.8-k*.69,.31,11.8-k*.69,grey,1);
  for(let k=0;k<3;k++){
    const floor=1+k*5.2,w=3.75-k*.69,eave=floor+3.98;
    box(0,floor+1.64,0,w*2,3.37,w*2,LIME);
    for(const s of [-1,1]){
      for(const j of [-1,0,1]){
        box(j*w*.62,floor+1.55,w*s,w*.46,2.48,.19,CEDAR);
        box(w*s,floor+1.55,j*w*.62,.19,2.48,w*.46,CEDAR);
        for(let a=-2;a<=2;a++){
          d.box(j*w*.62+a*w*.086,floor+1.76,(w+.12)*s,.07,1.94,.09,red);
          d.box((w+.12)*s,floor+1.76,j*w*.62+a*w*.086,.09,1.94,.07,red);
        }
      }
      for(const j of [-1,-.33,.33,1]){
        for(const [x,z] of [[w*j,w*s],[w*s,w*j]]){
          pole([x,floor,z],[x,eave,z],.18,.16,red);
          d.box(x,eave-.68,z,.63,.18,.62,gold);
          box(x,eave-.46,z,.95,.22,.95,red);
          box(x,eave-.25,z,1.3,.21,1.3,0x8e3121);
        }
      }
      for(let i=-10;i<=10;i++){
        const u=i*(w+1)/10;
        d.box(u,floor+.45,(w+1)*s,.068,.98,.08,red);
        d.box((w+1)*s,floor+.45,u,.08,.98,.068,red);
      }
      for(const h of [.27,.95]){
        box(0,floor+h,(w+1)*s,2*w+2.2,.11,.12,red);
        box((w+1)*s,floor+h,0,.12,.11,2*w+2.2,red);
      }
    }
    box(0,floor,0,w*2+2.3,.24,w*2+2.3,0x8f3826);
    box(0,eave-.18,0,w*2+2.1,.25,w*2+2.1,red);
    tiledRoof(b,0,eave,0,w+2.65,2.36);
  }
  pole([0,17,0],[0,24,0],.32,.087,0x886532);
  for(let i=0;i<9;i++)pole([0,18.4+i*.41,0],[0,18.54+i*.41,0],.91-.055*i,.61-.039*i,gold,0,10);
  b.oval(0,23.35,0,.31,.46,.31,gold);
  // Timber gate and a procession of stone tōrō.
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      pole([s*3,0,8.6+t*1.2],[s*3,4.86,8.6+t*1.2],.26,.22,red);
      box(s*3,.22,8.6+t*1.2,.66,.44,.66,grey);
    }
    for(const z of [11.8,17,22]){
      const x=s*2.52;
      box(x,.11,z,.87,.22,.87,grey,1);
      pole([x,.22,z],[x,1.18,z],.19,.12,grey);
      box(x,1.18,z,.66,.16,.66,grey);
      box(x,1.48,z,.44,.47,.44,0xc3ad7f,3);
      for(const a of [-1,1])for(const c of [-1,1])d.box(x+a*.213,1.48,z+c*.213,.07,.5,.07,grey);
      pole([x,1.74,z],[x,2,z],.64,.087,grey,1,6);
      b.oval(x,2.06,z,.088,.15,.088,grey,6,4);
    }
  }
  box(0,4.44,8.6,8.13,.62,2.6,CEDAR);
  box(0,3.95,8.6,7.3,.32,2.5,red);
  tiledRoof(b,0,4.84,8.6,2.23,1.72,2.85);
}

function dutchFarm(b,d,sails){
  const {box,pole}=b, pine=0x28493e, planks=0x373235, cream=0xf7e4bd;
  pole([0,0,0],[0,4,0],4.24,3.7,0x975439,1,8);
  pole([0,4,0],[0,14.6,0],3.72,2.17,planks,0,8);
  for(let j=0;j<=4;j++)pole([0,4+j*2,0],[0,4.19+j*2,0],3.86-.29*j,3.84-.29*j,pine,0,8);
  pole([0,14,0],[0,15.3,0],2.61,2.47,pine,0,12);
  pole([0,15.3,0],[0,17.5,0],2.59,.48,planks,2,12);
  pole([0,5.1,0],[0,5.34,0],5.91,5.91,pine,0,16);
  pole([0,14.55,2],[0,14.55,4.7],.47,.38,pine);
  for(let i=0;i<24;i++){
    const p=(j,h,w)=>[w*Math.cos(j*Math.PI/12),h,w*Math.sin(j*Math.PI/12)];
    pole(p(i,5,5.7),p(i,6.47,5.7),.073,.06,cream,0,4);
    pole(p(i,6.47,5.7),p(i+1,6.47,5.7),.08,.08,cream,0,4);
    if(i%2===0)pole(p(i,2.1,3.87),p(i,5.19,5.64),.15,.14,planks);
    if(i%3===0)pole(p(i,5.31,3.56),p(i,14,2.34),.115,.11,0x74604d,0,5);
  }
  for(let i=0;i<4;i++){
    const p=(u,v,t=0)=>[[u,-v,-u,v][i],[v,u,-v,-u][i],t];
    sails.pole(p(0,0),p(0,12.3),.205,.105,0x692e1e,0,6);
    for(const v of [.63,1.25,1.84])sails.pole(p(v,2.34),p(v,12.25),.047,.049,pine,0,4);
    for(let j=0;j<19;j++)sails.pole(p(-.28,2.34+j*.55),p(1.91,2.34+j*.55),.048,.048,planks,0,4);
    sails.face([p(.13,3,.04),p(1.34,3,.04),p(1.34,12,.04),p(.13,12,.04)],cream,4);
  }
  sails.oval(0,0,.19,.54,.54,.3,0xb43e22);
  for(const [x,z,c,w] of [[-14,-3,0x94472d,7],[-22,-4,0x884331,6.5],[13,-2,0xad593d,7],[21,-3,0x783d2b,6.8]]){
    box(x,3,z,w,6,7,c,1);
    const front=z+3.55;
    for(let i=0;i<5;i++){
      const u=w-i*(w-1.28)/4;
      box(x,6.36+i*.72,front,u,.73,.45,c,1);
      box(x,6.69+i*.72,front,u+.09,.115,.52,cream);
    }
    for(const s of [-1,1])b.face([[x+w*.5*s,6,z+3.4],[x+w*.5*s,6,z-3.5],[x,9.5,z-3.5],[x,9.5,z+3.4]],0xb85b36,2);
    for(const h of [1.67,4.46,7.28])for(const j of h>6?[0]:[-1,0,1]){
      const a=x+j*w*.31;
      d.box(a,h,front+.21,1.37,2,.17,cream);
      d.box(a,h,front+.31,1.15,1.78,.1,0x263b40,3);
      d.box(a,h,front+.392,.072,1.92,.08,cream);
      d.box(a,h+.21,front+.392,1.31,.085,.08,cream);
    }
  }
  for(const x of [8,24])for(let z=8;z<=26;z+=3){
    box(x,.65,z,.16,1.42,.16,0x917256);
    if(z<26)for(const y of [.55,1.09])box(x,y,z+1.5,.116,.118,3.1,0xab8960);
  }
}

// A shared cutout atlas supplies the outer sprays. Keep the branching and
// irregular inner foliage in the cached sun map even outside the detail radius.
function orchard(b,willow,rand,foliage){
  const positions=willow?[[-27,7,1.1],[-15,6,.83],[3.35,7,.95],[19,6,1.14],[28,5,1]]:
    [[-11,3,1.34],[-9,13,1.13],[-7,18,.89],[-12,22,1],[8,8,1.1],[7.36,16,.87],[13,20,1.21],[10,-3,1.43],[-7,-8,1]];
  const bark=willow?0x6b5441:0x523a31;
  const colours=willow?[0x8fa933,0x98b940,0x657e22]:[0xe9aab9,0xf6d6d9,0xf5c1c3,0xe393a5];
  for(const [x,z,s] of positions){
    const y=willow?1.39:0;
    b.pole([x,y-1.22,z],[x+.43,y+s*3.61,z-.26],.35*s,.19*s,bark);
    for(let j=0;j<10;j++){
      const a=j*2.4,c=Math.cos(a),q=Math.sin(a),r=s*(1.45+rand()*1.6);
      const h=y+s*(6.6-r*.91+rand()*1.31),u=x+r*c,v=z+r*q;
      const joint=[x+r*c*.54,y+s*(2.48+rand()*1.56),z+r*q*.48];
      b.pole([x+.29,y+2.28*s,z-.15],joint,.14,.095,bark);
      b.pole(joint,[u,h,v],.105,.042,bark);
      b.oval(u,h,v,1.13*s,.68*s,1.04*s,colours[j%colours.length],6,4,4,.56);
      const sprigs=willow?31:48;
      for(let k=0;k<sprigs;k++){
        const theta=k*2.4,dx=Math.cos(theta),dz=Math.sin(theta);
        const t=rand()*2-1,reach=s*(.89+rand()*.95)*Math.sqrt(1-t*t);
        const w=s*(willow?.33:.51)*(.6+rand()*.81);
        const height=willow?s*(2.2+2*rand()):w*1.67;
        const anchor=h+(willow?.46:t+.52)*s;
        const p=(m,n)=>[u+dx*(reach+n*.32)-m*w*dz,anchor-height*n,v+dz*(reach+n*.32)+m*w*dx];
        foliage([p(-1,0),p(1,0),p(1,1),p(-1,1)],colours[k%colours.length],willow?10:13);
      }
    }
  }
}
function lotus(d,rand){
  for(const [x,z,r] of [[-6.5,14.6,2.4],[-2,13.1,1.97],[.22,18,1.18],[-3.7,20.64,.82],[8,17,1.5]]){
    for(let i=0;i<37;i++){
      const a=i*2.4,u=x+r*Math.sqrt(i/37)*Math.cos(a),v=z+r*Math.sqrt(i/37)*Math.sin(a);
      const h=.043+rand()*.088;
      d.pole([u,-.57,v],[u,h,v],.012,.01,0x56662a,0,4);
      d.oval(u,h,v,.163+rand()*.11,.034,.23,i%3?0x57813c:0x879540,9,3,4,.24);
      if(i%6)continue;
      const y=h+.123+rand()*.32;
      d.pole([u,h,v],[u,y,v],.01,.009,0x55732d,0,4);
      for(let j=0;j<14;j++){
        const l=j*Math.PI/4.5,w=j>8?.071:.137;
        const p=(k,b,c)=>[u+w*(Math.cos(l)*k-Math.sin(l)*b),y+c,v+w*(Math.sin(l)*k+Math.cos(l)*b)];
        d.face([p(0,0,0),p(.71,-.42,.038),p(1,0,j>8?.18:.115),p(.71,.42,.038)],j>8?0xffbed8:0xe86f9d,4);
      }
      d.oval(u,y+.086,v,.038,.051,.038,0xeab74c,6,4);
    }
  }
}

function tulipStrips({root,stone,batch,register,rand}){
  const hues=[0xad2345,0xf49a22,0xe45078,0xffd348,0xb01433,0xffcabf,0xbc5585,0xd72e24];
  const clump=batch(0,0,0),distant=batch(0,0,0),offsets=[];
  for(let i=0;i<8;i++){
    const x=-24+i*3.1+(i===7?4.5:0);
    const c=hues[i];
    // One repeating 2.8 × 1.5 m strip for each cultivar.
    for(let j=0;j<9;j++)for(let k=0;k<5;k++){
      const u=x+j*.30+rand()*.13,v=k*.295+rand()*.105,h=.35+.157*rand();
      const l=[u,0,v],p=[u+.04,h,v+.062];
      for(const s of [-1,1]){
        clump.face([l,[u+.059,0,v-.01],[u+.138*s,h*.8,v+.078*s],[u-.039,.1,v+.014]],s>0?0x43662c:0x728639,4);
      }
      clump.face([l,[u+.018,0,v],[p[0]+.015,h,p[2]],p],0x68823e,4);
      // Six open, tapered petals with a shaded base and uneven rim.
      const petal=(a,r,y)=>[p[0]+r*Math.cos(a),h+y,p[2]+r*Math.sin(a)];
      for(let t=0;t<6;t++){
        const a=t*Math.PI/3+u;
        clump.face([petal(a-.6,.034,-.071),petal(a+.6,.034,-.071),
          petal(a+.6,.079,.079),petal(a,.065,.102)],c,4,.87+.17*Math.sin(a));
        clump.face([petal(a-.6,.034,-.071),petal(a,.065,.102),petal(a-.6,.079,.079)],c,4);
      }
    }
    distant.box(x+1.3,.31,17.5,2.68,.27,21,c,4);
  }
  for(let i=0;i<14;i++)offsets.push(229+i*1.5);
  const material=new THREE.ShaderMaterial({
    side:THREE.DoubleSide,uniforms:stone.uniforms,defines:{FLOWERS:1},
    vertexShader:stone.vertexShader.replace('vPaint.rgb*=tint;sprig=spray;',''),
    fragmentShader:stone.fragmentShader
  });
  const m=new THREE.InstancedMesh(clump.finish('PATCH'),material,offsets.length);
  offsets.forEach((z,i)=>m.setMatrixAt(i,new THREE.Matrix4().setPosition(298,14,z)));
  m.computeBoundingSphere();root.add(m);
  const far=new THREE.Mesh(distant.finish('PATCH').translate(298,14,222),stone);
  root.add(far);
  register(m,78);register(far,350,78);
}

// Body coordinates in metres, +Z forward. Reuse the coast's skinning, eyes,
// contact shadows and tap response for the doe, fawn, cow and calf.
function grazers(ctx,cattle){
  const {g,animal,bone}=ctx;
  const herd=cattle?[[-1,-.08,1,1.04],[1.31,.55,.62,-.45],[3.67,-3,1,-1.27]]:
    [[-.53,-.11,1,.88],[.55,.22,.62,-.35],[2.88,-2.42,.94,-.86]];
  const white=0xf5e5cb,dark=0x282321;
  herd.forEach(([x,z,size,yaw],i)=>{
    const root=groundPatch(ctx,x,z,size,.5,.99);
    root.yaw=yaw;
    for(const sign of [-1,1])ctx.contact(root,cattle?.54:.32,cattle?.74:.43,sign*(cattle?.47:.29),.009);
    const h=cattle?1.04:.756,w=cattle?.423:.226,r=cattle?.478:.265,l=cattle?1.02:.598;
    const coat=cattle?dark:i===1?0xc4783b:0xad6535;
    const pattern=(u,v,q)=>{
      if(cattle)return Math.cos(7*q+1.1*Math.sin(v*7)+i)*.79+Math.cos(5*v+q*2+u*3)+.17*Math.sin(q*21+v*16)>.3?dark:white;
      if(v<-.57||q<-.84&&v<.5)return white;
      return coat;
    };
    g.ell([0,h,0],[w,r,l],pattern,0,cattle?30:19,(u,v,q)=>[u,v+.13*q*q,q]);
    for(const s of [-1,1]){
      if(!cattle)for(let k=0;k<3;k++)for(let j=0;j<8;j++){
        const a=.68-k*.35+.075*Math.cos(j*4),b=(j-3.86)*.187+(k%2)*.091;
        const dx=Math.sqrt(Math.max(0,1-a*a-b*b));
        if(dx<.32)continue;
        g.ell([w*dx*s,h+r*(a+.13*b*b),l*b],[.012,.024,.029],white,0,6);
      }
      for(const t of [-1,1]){
        const z=l*t*.646+(s===t?.045:-.045),x=w*s*.545;
        const skin=cattle?white:coat;
        g.ell([x,h-.081,z],[w*.46,h*.314,l*.303],skin,0,11);
        g.tube([[x,h*.79,z],[x,h*.47,z+t*.065],[x,.14,z-.044],[x,.063,z]],
          [w*.44,w*.238,w*.137,w*.176],skin,0,8);
        const hoof=bone(root,x,0,z+.015);
        ctx.contact(hoof,w*.41,w*.59,0,.012);
        g.bind(root.id);
        g.ell([x,.055,z+.015],[w*.21,.062,w*.29],0x3c3029,5,8);
      }
    }
    if(cattle&&size===1)g.ell([0,.58,-.51],[.2,.122,.231],0xecad95);
    const tail=bone(root,0,h+.14,-l*.87);
    if(cattle){
      g.tube([[0,0,0],[0,-.17,-.16],[0,-.78,-.25]],[.051,.032,.021],white);
      g.ell([0,-.75,-.25],[.066,.159,.053],dark,0,9);
    }else g.ell([0,-.031,-.075],[.073,.133,.084],white,0,11,(u,v,w)=>[u,v,w+.41*v]);
    const neck=bone(root,0,h+.06,l*.604),rise=cattle?.38:.455;
    g.tube([[0,0,0],[0,rise*.54,.16],[0,rise,.287]],cattle?[.339,.233,.177]:[.17,.125,.091],coat,0,13);
    const head=bone(neck,0,rise,.29);
    head.size=cattle?1.45:1;
    g.ell([0,.025,.051],[.142,.167,.186],(u,v,q)=>cattle&&Math.abs(u)<.28?white:coat,0,19);
    g.ell([0,-.043,.192],[.104,.101,.142],cattle?white:0xc28c5c,0,16,(u,v,w)=>[u,v-.414*w,w]);
    g.ell([0,-.096,.296],cattle?[.123,.077,.084]:[.064,.048,.052],cattle?0xd89381:dark,1,13);
    for(const s of [-1,1])g.ell([s*(cattle?.06:.03),-.087,cattle?.365:.337],[.014,.014,.01],0x251e1d,2,7);
    const ears=[-1,1].map(s=>{
      const ear=bone(head,.09*s,.134,.016);
      g.ell([0,.102,0],[.062,.154,.043],coat,0,11);
      g.ell([0,.112,.024],[.045,.123,.027],cattle?0xbe8471:0xf1bd97,1,10);
      return ear;
    });
    const eyes=animalEyes(ctx,head,.106,.044,.168,.029,0x56341c);
    animal(root,h,.57*size,2*i,(t,age,watch,wind,turn)=>{
      const nibble=(1-watch)*sstepGL(.22,.94,Math.sin(t*.56+i*1.61-1.9));
      neck.pitch=.085+nibble*(cattle?1.42:1.32)+.036*Math.sin(t*2);
      head.pitch=.065+.29*nibble+.052*Math.cos(t*2.86)-.17*watch;
      head.yaw=(-yaw*.53+.23*Math.sin(t*.95))*(1-nibble)-.37*yaw*watch+turn;
      head.roll=.069*Math.cos(t*1.3)+.119*watch;
      eyes.stretch=eyeOpen(t);
      ears.forEach((e,j)=>e.roll=(j?-1:1)*((cattle?1.39:.91)-.31*watch+.145*Math.sin(t*3+j*2)));
      tail.roll=.41*Math.sin(3*t)+.15*Math.sin(t*6);
    });
  });
}

function herons({g,bone,base,animal}){
  const white=0xfff9eb,grey=0xdadcd7;
  for(const s of [0,1]){
    const root=bone(base,-.75*s,0,0);
    root.yaw=s?-1.22:1.03;root.size=1-.18*s;
    for(const j of [-1,1]){
      const x=j*.046;
      g.tube([[x,.316,0],[x,.167,-.051],[x,.012,0]],[.017,.012,.01],0x463f31);
      for(const k of [-1,0,1])g.tube([[x,.012,0],[x+k*.032,.008,.099]],[.009,.003],0xb29244);
      g.ell([j*.077,.377,-.037],[.065,.116,.258],grey,0,13,(u,v,w)=>[u,v+w*.28,w]);
    }
    g.ell([0,.394,0],[.125,.145,.243],white,0,17);
    g.ell([0,.377,-.211],[.072,.058,.149],white,0,12);
    const neck=bone(root,0,.416,.116);
    const arc=[],radii=[];
    for(let j=0;j<=18;j++){
      const t=j/18;
      arc.push([0,.403*t,.045+.071*Math.sin(t*6.81-.44)+.038*t]);
      radii.push(.039+.056*(1-t)**3+.008*t**9);
    }
    g.tube(arc,radii,white,0,10);
    const head=bone(neck,0,.403,.119);
    g.ell([0,0,0],[.061,.064,.108],white,0,16);
    g.tube([[0,-.011,.069],[0,-.018,.158],[0,-.046,.327]],[.027,.022,.001],0x302b28,5,9);
    for(const j of [-1,1]){
      g.ell([.048*j,.003,.043],[.016,.015,.023],0xe7b340,5,9);
      g.ell([.058*j,.004,.045],[.012,.011,.012],0x151817,2,10);
      g.tube([[0,.043,0],[j*.012,.03,-.119],[j*.017,-.042,-.243]],[.009,.007,.001],white);
    }
    animal(root,.502,.305,s*3.29,(t,age,watch,wind,turn)=>{
      neck.pitch=(1-watch)*(.145+.49*Math.sin(t*1.46))-.15*watch;
      head.yaw=.48*Math.sin(t*.97)-root.yaw*(.32+.57*watch)+turn;
      head.pitch=.163-.29*watch+.195*Math.cos(t*1.1);
    });
  }
}

function createRegions({root,depth,builders,renderer,ground,put,stone,leaf,noiseTex}){
  const {batch}=builders,canvas=renderer.domElement;
  const rand=mulberry32(524),districts=[],fish=createShoals(renderer);
  const blank=()=>batch(0,0,0);
  let rotor,eye,press,time=0;
  const twigs=new THREE.ShaderMaterial({
    side:THREE.DoubleSide,uniforms:leaf.uniforms,defines:leaf.defines,
    vertexShader:leaf.vertexShader.replace('position.y*position.y*sin','min(1.2,position.y*.26)*sin'),
    fragmentShader:leaf.fragmentShader
  });
  function district(x,y,z,build,willow){
    const center=new THREE.Vector3(x,y+5,z),parts=[];
    districts.push({center,parts,bounds:new Sphere(center,41)});
    function register(mesh,max,min=0){
      parts.push({mesh,max:max*max,min:min*min});
    }
    const b=batch(0,0,0,0,{x,y,z}),d=blank(),fronds=blank(),uv=[],spin=blank();
    build(b,d,spin);
    if(build===dutchFarm){
      tulipStrips({root,stone,batch,register,rand});
      const moving=new THREE.ShaderMaterial({uniforms:stone.uniforms,side:THREE.DoubleSide,defines:stone.defines,
        vertexShader:stone.vertexShader.replace('vWorld=position;vN=normal;',
          'vWorld=(modelMatrix*vec4(position,1.)).xyz;vN=mat3(modelMatrix)*normal;'),
        fragmentShader:stone.fragmentShader});
      rotor=new THREE.Mesh(spin.finish('PATCH'),moving);
      rotor.position.set(x,y+14.55,z+4.8);root.add(rotor);register(rotor,490);
    }else{
      if(willow)lotus(d,rand);
      orchard(b,willow,rand,(points,c,cell)=>{
        fronds.face(points,c,4,.77+rand()*.32);
        const u=(cell%4)*.25+.005,v=Math.floor(cell/4)*.25+.005;
        uv.push(u,v,u+.24,v,u+.24,v+.24,u,v+.24);
      });
      const sprays=fronds.finish('PATCH');
      sprays.setAttribute('spray',new THREE.Float32BufferAttribute(uv,2));
      sprays.setAttribute('tint',new THREE.InstancedBufferAttribute(new Float32Array([1]),1));
      const crown=new THREE.InstancedMesh(sprays,twigs,1);
      // Keep motion local to the twigs, independent of the site's altitude.
      crown.setMatrixAt(0,new THREE.Matrix4().setPosition(x,y,z));
      crown.computeBoundingSphere();crown.boundingSphere.radius+=1.5;root.add(crown);register(crown,104);
    }
    register(put(b.finish('PATCH').translate(x,y,z)),490);
    register(put(d.finish('PATCH').translate(x,y,z)),109);
  }
  district(-265,0,410,lakeTown,true);
  district(280,25,522,mountainTemple,false);
  district(298,14,222,dutchFarm,false);
  const sites=[
    {name:'egret',x:-269,z:424.5,model:herons,level:()=>.381},
    {name:'deer',x:281,z:536,model:ctx=>grazers(ctx,false)},
    {name:'cows',x:311,z:237,model:ctx=>grazers(ctx,true)}
  ];
  const bound=new Sphere(new THREE.Vector3(),5);
  function hide(){
    eye=press=null;fish.hide();
    for(const site of sites){site.active=false;site.family?.visible(false)}
  }
  function update(camera,dt,planes,visitor){
    eye=camera;time+=dt;
    for(const {center,parts,bounds} of districts){
      const d=planes.intersectsSphere(bounds)?camera.position.distanceToSquared(center):Infinity;
      for(const {mesh,max,min} of parts)mesh.visible=d<max&&d>=min;
    }
    if(rotor.visible)rotor.rotation.z=.41-time*.32;
    for(const s of sites){
      const p=camera.position;
      // The two birds occupy less than a metre. A herd-sized bound
      // would keep both birds drawing behind the camera at the koi pond.
      const birds=s.name==='egret';
      bound.radius=birds?.91:5.8;
      bound.center.set(s.x-(birds?.375:0),(s.level||ground)(s.x,s.z)+(birds?.45:.85),s.z);
      s.active=p.distanceToSquared(bound.center)<44**2&&planes.intersectsSphere(bound);
      if(s.active&&!s.family){
        s.yaw=0;
        s.family=createFamily(s,s.name,true,{root,depth,noiseTex,shadowUniforms:INLAND_MAP,ground:s.level||ground,model:s.model});
      }
      if(s.family){
        s.family.visible(s.active);
        if(s.active)s.family.update(time,0,visitor);
      }
    }
    fish.update(camera,time,planes,visitor);
  }
  canvas.addEventListener('pointerdown',e=>{
    press=eye&&e.isPrimary&&e.button===0?{x:e.clientX,y:e.clientY,id:e.pointerId}:null;
  });
  canvas.addEventListener('pointermove',e=>{
    if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>7)press=null;
  });
  canvas.addEventListener('pointercancel',()=>press=null);
  canvas.addEventListener('pointerup',e=>{
    if(!eye||!press||press.id!==e.pointerId)return;
    press=null;eye.updateMatrixWorld();
    const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*2/r.width-1,y=1-(e.clientY-r.top)*2/r.height;
    let best=1,hit;
    for(const s of sites)if(s.active)for(const a of s.family.animals){
      const p=a.center.clone().project(eye);
      if(Math.abs(p.z)>1)continue;
      const distance=Math.hypot((x-p.x)*r.width,(y-p.y)*r.height)*.5;
      const radius=a.r*r.height*.5/Math.tan(eye.fov*Math.PI/360)/eye.position.distanceTo(a.center);
      const score=distance/Math.max(radius,20);
      if(score<best){best=score;hit=a}
    }
    if(hit)hit.tapped=time;
    else fish.tap(eye,x,y,time);
  });
  return {update,hide,sites,fish};
}
