// The two settlements share building proportions, not their trades.
// Coordinates are in metres. Local joinery is scaled with its cottage.
function roofCraft(b,pt,k,index,roof,trim,block,pole){
  const walnut=0x5b3528,brass=0xe8ac46;
  const east=index>=6;
  // Lapped ridge caps and a copper-lined chimney mouth.
  for(let j=-6;j<=6;j++){
    const x=j*.55;
    b.rod(pt(x-.288,6.3,0),pt(x+.292,6.3,0),.197*k,tint(roof,1.16),.15*k,7,8);
  }
  block(1.86,6.956,-.83,.73,.048,.78,0x332424);
  for(const u of [1.66,2.06]){
    b.lathe(...pt(u,6.95,-.83),[[0,.176*k],[.31*k,.15*k],[.35*k,.197*k],[.42*k,.196*k],[.42*k,.127*k],[.28*k,.12*k]],8,0xb65938,0);
  }
  // A projecting loft with a deep sill and an inset round-topped window.
  const u=index%2?-.88:0;
  if(index!==2&&index!==7){
    const p=(a,h,z)=>pt(u+a,h,z);
    for(const s of [-1,1]){
      b.face(p(.82*s,4.35,2.36),p(.82*s,5.41,2.36),p(.82*s,5.41,1),null,ivory,7);
      b.face(p(1.046*s,5.34,2.59),p(0,6.05,2.59),p(0,6.05,.16),p(1.046*s,5.34,.16),tint(roof,.88),6);
      pole([u+s*1.06,5.33,2.59],[u,6.065,2.59],.075,walnut);
      block(u+.78*s,4.89,2.39,.12,1.15,.123);
      block(u+.55*s,4.93,2.45,.23,.852,.078,trim);
    }
    b.face(p(-.82,5.34,2.365),p(.82,5.34,2.365),p(0,6,2.365),null,ivory,7);
    block(u,4.92,2.343,1.64,1.01,.096,ivory,7);
    block(u,4.454,2.44,1.91,.13,.313);
    block(u,4.93,2.434,.831,.95,.096,walnut);
    block(u,4.944,2.489,.683,.786,.039,0xffb84b,10);
    block(u,4.93,2.532,.06,.85,.063);
    block(u,5.04,2.532,.764,.062,.062);
    block(u,5.427,2.465,1.74,.107,.115);
    b.orb(...p(0,5.664,2.414),.1*k,.137*k,.06*k,brass,3,5);
  }
  for(const s of [-1,1]){
    // Gable cross-bracing and loft vents on the two side walls.
    for(const d of [-1,1]){
      pole([3.065*s,4.49,1.92*d],[3.065*s,5.419,.83*d],.084);
      pole([3.028*s,3.7,2.22*d],[3.028*s,3.03,1.58*d],.074);
      block(3.09*s,1.841,d*1.05,.368,.122,1.18);
      block(3.063*s,3.206,d*1.05,.24,.124,1.13,trim);
      block(2.922*d,1.075,2.365*s,.371,2.44,.28,0x706761,9);
    }
    block(s*3.061,5.007,0,.182,.886,.84,walnut);
    for(let i=-2;i<=2;i++)block(s*3.157,5.01+i*.149,0,.083,.082,.69,trim);
    for(let j=-9;j<=9;j++){
      const x=j*.36;
      const at=(u,y)=>pt(x+u,y,s*3.21);
      b.face(at(-.141,3.863),at(.141,3.863),at(.092,3.762),at(-.092,3.762),tint(roof,1.14+.12*cos(j*2)));
    }
    for(const d of [-1,1]){
      const x=d*1.78;
      block(x,3.217,s*2.541,1.18,.114,.186,walnut);
      for(const sign of [-1,1])pole([x+sign*.572,2.035,s*2.505],[x+sign*.814,3.052,s*2.505],.032,walnut);
    }
  }
  // Knocker, hinges and lintel paint. The ridge villages use turquoise bands.
  if(!shopSites.includes(cottages[index]))for(const h of [.49,2.35]){
    block(-.487,h,2.65,.362,.071,.05,0x313843);
    for(const x of [-.58,-.38])b.orb(...pt(x,h,2.691),.026,.025,.018,brass,3,4);
  }
  block(0,2.826,2.532,1.62,.166,.168,east?0x197c7e:trim);
  for(let i=-3;i<=3;i++){
    const x=i*.201;
    b.face(pt(x-.071,2.884,2.62),pt(x+.071,2.884,2.62),pt(x,2.762,2.62),null,ivory);
  }
  // Rim and cage keep the lamp legible against the plaster at dusk.
  for(const h of [2,2.25])block(-.94,h,2.81,.236,.033,.235,0x453327);
  for(const d of [-1,1])block(-.94+d*.086,2.126,2.893,.021,.247,.018,0x40332e);
}

function millCraft(b,x,y,z){
  const wood=0x68402d,blue=0x276669;
  for(let j=0;j<12;j++){
    const a=TAU*j/12,u=sin(a),v=cos(a);
    b.rod([x+2.074*u,y+5.61,z+2.074*v],[x+2.42*u,y+6.16,z+2.42*v],.093,wood,.076,5,8);
    if(j%3)continue;
    const at=(h,d,w,H,c,k=8)=>b.box(x+d*u,y+h,z+d*v,w,H,.12,c,a,k);
    at(4.24,2.385,.56,.971,0xffb35a,10);
    at(4.24,2.457,.071,1.012,wood);
    at(4.32,2.46,.61,.077,wood);
    at(3.638,2.462,.92,.119,wood);
    at(4.88,2.291,.896,.138,blue);
  }
  b.box(x,y+1.43,z+2.46,1.49,2.72,.32,wood,0,8);
  for(let i=-3;i<=3;i++)b.box(x+i*.173,y+1.405,z+2.637,.165,2.36,.078,tint(blue,1+.1*sin(i*3)),0,8);
  for(const h of [.41,2.43])b.box(x,y+h,z+2.68,1.28,.109,.13,wood,0,8);
  b.orb(x+.37,y+1.34,z+2.8,.107,.105,.072,gold,3);
  b.lathe(x,y,z,[[9.74,1.82],[10.04,1.805]],12,blue,8);
  b.lathe(x,y,z,[[10.28,2.41],[10.49,2.45]],12,wood,8);
  b.rod([x,y+13.74,z],[x,y+15.6,z],.067,wood,.043);
  b.orb(x,y+15.46,z,.137,.137,.137,gold,3);
  b.face([x,y+15.39,z],[x+1.68,y+15.13,z],[x,y+14.73,z],null,0xe04e25,17);
  b.rod([x,y+8.7,z+1.56],[x,y+8.7,z+2.97],.293,wood,.218,10,8);
}

// A small world-space mask. R is paving, G is the evening light cast by
// windows and lanterns. The paths follow the walk mesh, including stairs.
const streets=[
  [[-10,16.6],[-16.3,15],[-23.7,15.24],[-28.2,15.72],[-33,15.4],[-41.4,13.3],[-46,16.6]],
  [[-26,7],[-26.86,10],[-27.65,15.6]],
  [[-26,15.6],[-24.95,19.1],[-24.8,25.42],[-28,26.72],[-36.8,28.4]],
  [[-17,15],[-16.46,20.1],[-17.5,24.9],[-21,25.5]],
  [[52,-24],[54.3,-21.8],[55,-18.54],[58,-18.47],[62,-19.22],[66,-21.3]]
];
function laneMap(stamp){
  const size=512,data=new Uint8Array(size*size*4);
  function dab(x,z,w,channel,strength=1){
    const u=256+x*3,v=256+z*3,R=w*3;
    for(let j=floor(v-R);j<=v+R;j++)for(let i=floor(u-R);i<=u+R;i++){
      const at=(i+j*size)*4+channel;
      const d=hypot(i+.5-u,j+.5-v)/R;
      const a=channel?exp(-d*d*4):1-sstepGL(.56,1,d);
      data[at]=max(data[at],255*strength*a);
    }
  }
  for(const path of streets)for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i],count=Math.ceil(hypot(x-u,z-v)*3);
    for(let j=0;j<=count;j++){
      const a=mix(x,u,j/count),b=mix(z,v,j/count);
      dab(a,b,1.62,0);stamp(a,b,1.23,1.23,.064,1,.72);
    }
  }
  for(const [x,z,,k] of cottages){
    dab(x,z+3.69*k,1.61,0);
    dab(x-.94*k,z+2.81*k,3.87,1);
    for(const s of [-1,1]){
      dab(x+1.78*s*k,z+2.7*k,2.37,1,.62);
      dab(x+3.19*s*k,z,3.69,1,.54);
    }
  }
  for(const {x,z} of stalls){
    stamp(x,z+.35,3.55,2.53,.21,1,.88,true);dab(x,z+1.27,3.15,0);
    for(const s of [-1,1])dab(x+s*1.91,z+1.12,3.26,1,.96);
  }
  uniforms.laneMap={value:texture(data,size)};
}

function courtyards(b){
  const r=sequence(8791);
  // Draped festival cloths span the lane above head height.
  function garland(a,d,count){
    const at=(t,h=0)=>[mix(a[0],d[0],t),mix(a[1],d[1],t)-.68*sin(t*PI)-h,mix(a[2],d[2],t)];
    for(let j=0;j<count;j++){
      const t=j/count,u=(j+1)/count;
      b.rod(at(t),at(u),.016,0x684631,.016,4);
      const l=t+.071/count,h=u-.071/count,m=(l+h)/2;
      const c=[0x21797b,0xffefbf,0xdb552b,0xf2a62d][j%4];
      const k=b.point(...at(l),c,19);
      b.point(...at(h),c,19);b.point(...at(m,.46+r()*.185),c,19.4);
      b.tri(k,k+1,k+2);
    }
  }
  garland([-16.66,6.02,12.5],[-19.2,7.49,17.91],11);
  garland([-26,5.74,6.54],[-29.2,6.6,12.2],12);
  // Drystone kitchen beds with dark soil, herbs and ripening squash.
  for(const [x,z,n] of [[-21.2,17.31,5],[-16.47,6.43,5],[-31.86,8.86,4],
    [-37.6,28.33,5],[-27.76,7.62,3],[68.08,-8.85,5],[39.12,-16.61,5]]){
    for(let j=0;j<n;j++){
      const u=x+.664*(j-.5*(n-1)),y=bed(u,z);
      b.box(u,y-.08,z,.678,.792,.852,0x836345,0,9);
      b.box(u,y+.343,z,.691,.109,.868,0xb8a181);
      b.box(u,y+.403,z,.658,.033,.672,0x593c26);
      barriers.push({x:u,z,r:.367,rail:true,top:y+.406});
      for(let k=0;k<9;k++){
        const a=k*2.4,d=.22+r()*.214,dx=cos(a)*d,dz=sin(a)*d,h=y+.62+r()*.267;
        b.face([u,y+.394,z],[u+dx*.52-.28*dz,h,z+dz*.52+.28*dx],
          [u+dx,h-.174,z+dz],[u+dx*.52+.28*dz,h,z+dz*.52-.28*dx],
          blend(0x2c6437,0xa8c24b,r()));
      }
      if(j%2===0){
        for(let k=0;k<6;k++){
          const a=k*PI/3;
          b.orb(u+.081*cos(a),y+.56,z+.12+.074*sin(a),.114,.16,.123,k%2?0xe67719:0xf59929,0,5);
        }
        b.rod([u,y+.65,z+.12],[u+.06,y+.799,z+.12],.043,0x485624,.027,5);
      }
    }
  }
}

// A single translucent batch shared by the lit hearths in both villages.
function hearths(scene){
  const b=batch(),rng=sequence(319);
  for(const [i,[x,z,,k]] of cottages.entries()){
    if(i%3===1)continue;
    const seed=rng();
    // The bakehouse burns both hearths. Stagger the taller leeward plume.
    const n=i===0||i===5?14:8;
    for(let j=-n;j<11;j++){
      const tall=j<0;
      const ink=[tall?(j+n+.4)/n:(j+seed)/11,tall?1-seed:seed,k*(tall?1.91:1)];
      const p=w=>b.point(x+(tall?2.06:1.66)*k,bed(x,z)+7.37*k,z-.83*k,ink,w);
      b.quad(p(-3),p(-1),p(3),p(1));
    }
  }
  const m=object(scene,b.geometry(),material('hearth',{transparent:true,depthWrite:false,forceSinglePass:true}));
  m.geometry.computeBoundingSphere();
  m.geometry.boundingSphere.radius+=19;
  m.renderOrder=8;
}
