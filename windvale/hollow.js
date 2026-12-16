// Water Curtain trail. Deck centre lines drive the boards, footing and guide.
// East jetty, waterfall gallery, crystal passage, hanging walk, forest court.
const trailNodes=[
  [-3.4,-47.6,.25],[-3.4,-53.97,.63],[-11.6,-53.97,.63],
  [-17,-53.97,.63],[-24,-53.97,1.68],[-24,-56,2.25],
  [-24,-60,5.12],[-24,-63,6.24],[-24,-66.55,7.42],
  [-28.7,-66.55,6.75],[-32,-66.55,5.28],[-36.9,-66.55,3.37],
  [-38,-66.55,3.37],[-38,-68.8,3.37]
];
const trailSigns=['北岸栈桥','水帘入口','瀑后听泉','临崖栈道','萤石洞口','石门','萤石回廊','洞天出口','隐谷','悬廊','松林','古径','遗迹前庭','星环遗迹'];
const trail=trailNodes.map(([x,z,y],i)=>({x,z,y,title:trailSigns[i]}));
const starPads=[[-39.4,-68.35,2],[-36.6,-68.35,1],[-38,-69.74,3]];
const relics=[2,6,13].map((index,i)=>({...trail[index],index,bit:1<<i,name:['泉音','岩音','林音'][i]}));
const trailSteps=trail.slice(1).map((b,i)=>{
  const a=trail[i],u=b.x-a.x,v=b.z-a.z,length=hypot(u,v);
  return {a,b,i,length,dx:u/length,dz:v/length,w:i===0?1.14:i<4?.97:i<8?1.31:1.08};
});
// Unmarked east spur. It shares the deck sampler but never enters the guide.
const spill=[[-22.77,-60,5.12],[-17.15,-60,8.04],[-17.15,-62.7,9],[-8.5,-62.7,15.16],[-8.5,-65.45,15.16]];
for(let j=1;j<spill.length;j++){
  const [x,z,y]=spill[j-1],[u,v,h]=spill[j],length=hypot(x-u,z-v);
  trailSteps.push({a:{x,z,y},b:{x:u,z:v,y:h},i:trailSteps.length,length,dx:(u-x)/length,dz:(v-z)/length,w:.78});
}
function elevation(i,d){
  const {a,b,length}=trailSteps[i];
  if(i>=13)return mix(a.y,b.y,clamp((d-.76)/(length-1.52),0,1));
  const lo=i===4?.99:i===8?1.31:0;
  const hi=length-(i===0?.98:i===3?1.31:i===7?1.09:0);
  return mix(a.y,b.y,clamp((d-lo)/(hi-lo),0,1));
}
function underVault(x,z){return z<=-56&&z>=-65.05&&abs(x+24)<3.68}
function vaultTop(z){return 11.9+(-z-56)*.44}
function vaultCeiling(x,z){
  return trailFloor(-24,z)+4.32-.69*max(0,abs(x+24)-.91);
}
function trailFloor(x,z){
  if(z> -46.4||z< -71.2||x> -2||x< -41)return -Infinity;
  let y=-Infinity;
  for(const {a,b,i,length,dx,dz,w} of trailSteps){
    const rx=x-a.x,rz=z-a.z;
    if(abs(rx*dz-rz*dx)>w)continue;
    const d=rx*dx+rz*dz;
    if(d<-.00001||d>length+.00001)continue;
    y=max(y,elevation(i,d));
  }
  // Square landings on the right-angle bends.
  for(const i of [1,4,8,12]){
    const a=trail[i];
    if(max(abs(x-a.x),abs(z-a.z))<1.01&&y===-Infinity)y=a.y;
  }
  for(const [u,v,h] of spill)if(abs(x-u)<.78&&abs(z-v)<.78)y=max(y,h);
  if(hypot(x+38,z+68.8)<2.61)y=max(y,3.37);
  return y;
}
function vaultBlock(x,y,z,pad){
  if(pad<1&&(abs(x+13.67)<.95&&abs(z+62.7)<1&&y>13&&y<16))return true;
  if(!underVault(x,z)||y>=vaultTop(z)-.16)return false;
  if(pad<1&&abs(x+25.48)<.56&&abs(z+60)<.76&&y<7.6)return true;
  if(x> -23&&abs(z+60)<1.01&&y<9.5)return false;
  return abs(x+24)>2.02-pad||y+pad>vaultCeiling(x,z);
}
function trailMarks(stamp){
  for(const {a,length,dx,dz,w} of trailSteps)for(let l=0;l<length;l+=.71)
    stamp(a.x+l*dx,a.z+l*dz,w+.42,w+.42,.41,1,.74);
  stamp(-38,-68.8,3.3,3.3,.59,1,.77);
}
function hollow(scene,save){
  const g=batch(),fine=batch(),r=sequence(18353);
  const rock=0x52616b,oak=0x875638,rope=0xd1a265,brass=0xd19e4a,glow=0x7bffe7;
  function wall(x,z,hx,hz,y,top){
    barriers.push({x,z,hx,hz,r:max(hx,hz),bottom:y,top,rail:true});
  }
  function lantern(x,y,z,h=1.24){
    g.rod([x,y-.14,z],[x,y+h,z],.084,oak,.066,6,8);
    const b=y+h;
    g.lathe(x,b,z,[[-.06,.185],[.047,.203],[.081,.144]],6,bronze);
    g.lathe(x,b,z,[[.078,.131],[.26,.17],[.427,.116]],6,0xffce70,4);
    g.lathe(x,b,z,[[.42,.225],[.475,.226],[.657,.038],[.74,0]],6,jade);
    for(let j=0;j<4;j++){
      const dx=.135*cos(j*PI/2),dz=.135*sin(j*PI/2);
      fine.rod([x+dx,b+.04,z+dz],[x+dx,b+.44,z+dz],.014,brass,.014,4);
    }
  }
  // Each board follows the actual ramp, with a dark continuous underlay.
  function deck({a,b,i,length,dx,dz,w}){
    const at=(l,k=0,up=0)=>[a.x+l*dx-k*dz,elevation(i,l)+up,a.z+l*dz+k*dx];
    const tunnel=i>=5&&i<=7||i>=13,n=Math.ceil(length/(tunnel?.64:.34));
    const panel=(l,q,bias,c,kind)=>{
      g.face(at(l,-w,bias),at(l,w,bias),at(q,w,bias),at(q,-w,bias),c,kind);
    };

    for(let j=0;j<n;j++){
      const l=j*length/n,q=(j+1)*length/n;
      panel(l,q,-.051,0x362c2a,8);
      panel(l+.007,q-.006,0,tunnel?blend(0x394854,0x899497,r()):blend(0x74442e,0xbc8153,r()),tunnel?0:8);
      if(j%2===0)for(const side of [-1,1]){
        const nail=at((l+q)/2,side*(w-.14),.008);
        fine.orb(...nail,.037,.014,.035,tunnel?glow:0x46362a,tunnel?4:3,4);
      }
    }
    for(const side of [-1,1]){
      const k=side*(w-.083);
      g.rod(at(0,k,-.125),at(length,k,-.125),.137,oak,.137,6,8);
      if(tunnel||i===12)continue;
      const count=Math.ceil(length/2.36);
      let last;
      for(let j=0;j<=count;j++){
        const l=j*length/count,pt=at(l,k,.78);
        if(i!==0||j){
          const h=at(l,k,-.21);
          g.rod([h[0],min(h[1],bed(h[0],h[2])-.19),h[2]],pt,.098,oak,.082,6,8);
          fine.rod(at(l,k,.57),at(l,k,.698),.101,rope,.101,6,3);
        }
        // Leave the bends open to the adjoining walk.
        if(j&&!(i===0&&side<0&&j===count||i===1&&side<0&&j===1||
          i===3&&side>0&&j===count||i===4&&side>0||i===7&&side<0||
          i===8&&side<0&&j===1||i>=11)){
          const mid=at(l-length/count*.5,k,.526);
          g.rod(last,mid,.031,rope,.031,5,8);g.rod(mid,pt,.031,rope,.031,5,8);
          if(i===0||i>=8)g.rod(at(l-length/count,k,-.86),at(l,k,-.17),.072,oak,.072,5,8);
        }
        last=pt;
      }
    }
  }
  trailSteps.slice(0,13).forEach(deck);
  for(const i of [1,4,8,12]){
    const a=trail[i];
    g.box(a.x,a.y-.12,a.z,2.04,.19,2.04,oak,0,8);
  }
  for(const [i,x,z] of [[0,1,0],[1,1,-.78],[2,0,-.76],[3,0,.82],[4,-.85,.62],[8,1,-.84],[9,0,-.92],[11,0,.9]]){
    const a=trail[i];lantern(a.x+x,a.y,a.z+z);
  }
  // A stone soundbox under the falling sheet, just outside the spray.
  for(const x of [-13.48,-9.69]){
    g.lathe(x,0,-54.71,[[-.97,.32],[.86,.281],[1.16,.18],[3.61,.17],[3.89,.37]],7,rock,14);
    for(const y of [1.16,3.33])g.lathe(x,y,-54.71,[[0,.231],[.13,.231]],7,brass);
  }
  g.box(-11.59,3.97,-54.71,4.51,.33,.46,stone);
  g.box(-11.59,4.19,-54.71,4.78,.12,.53,jade);
  for(let i=-4;i<=4;i++){
    const x=-11.59+i*.39,len=.48+.26*cos(i*.9);
    fine.rod([x,3.86,-54.71],[x,3.86-len,-54.71],.019,rope,.019,4);
    fine.lathe(x,3.86-len,-54.71,[[-.21,.102],[-.17,.107],[0,.049]],6,brass);
  }
  function crystal(x,y,z,h,ink){
    const w=h*.211;
    fine.lathe(x,y,z,[[-.14,w,w,0,0,.46],[.57*h,.94*w,.91*w,.05*h,0,.88],
      [.76*h,.77*w,.7*w,.09*h,0,1.14],[h,0,0,.18*h,0,1.46]],5,ink,4);
  }
  // Continuous, double-ended vault with an actual walkable ridge above.
  // The open cross-section, side blocks and camera use the same limits.
  const layers=[];
  for(let j=0;j<=18;j++){
    const z=-56-j*9.05/18,base=trailFloor(-24,z),top=vaultTop(z),row=[];
    for(const [dx,h] of [[-3.68,-4],[-3.68,0],[-2.02,0],[-2.02,2.68],[-1.56,3.89],
      [-.72,4.42],[.72,4.42],[1.56,3.89],[2.02,2.68],[2.02,0],[3.68,0],[3.68,-4]]){
      const v=abs(dx)<3.6?.145*r():0;
      row.push([-24+dx+Math.sign(dx)*v,base+h+v,z]);
    }
    if(j>=6&&j<=10)row[8][1]=9.38;
    layers.push(row);
    if(j){
      const prev=layers[j-1],door=j>=7&&j<=10;
      for(let i=0;i<row.length-1;i++)if(!door||i<8)
        g.face(prev[i],prev[i+1],row[i+1],row[i],blend(0x283647,0x4b6374,r()),14);
        else r(); // Keep stone colours downstream of the doorway stable.
      const t=vaultTop(prev[0][2]);
      for(const side of [-1,1]){
        const x=-24+side*3.68;
        if(door&&side>0){
          g.face([x,9.5,z],[x,top,z],[x,t,prev[0][2]],[x,9.5,prev[0][2]],rock,14);
          g.face([x,9.5,z],row[8],prev[8],[x,9.5,prev[0][2]],rock,14);
          continue;
        }
        g.face([x,base-4,z],[x,top,z],[x,t,prev[0][2]],[x,prev[0][1],prev[0][2]],rock,14);
      }
      g.face([-27.68,top,z],[-20.32,top,z],[-20.32,t,prev[0][2]],[-27.68,t,prev[0][2]],0x6e8a49,14);
    }
    if(j===0||j===18){
      for(let i=1;i<10;i++){
        const a=row[i],b=row[i+1];
        g.face(a,b,[b[0],top,z],[a[0],top,z],rock,14);
      }
    }
    for(const side of [-1,1]){
      const wallX=-24+side*1.96;
      // Lift the old ornaments over the opening. Preserve the random
      // sequence for the western court, including its collision posts.
      const lift=side>0&&j>=6&&j<=10?4:0;
      if(j%2===0){
        const h=.24+.8*r();
        for(let q=0;q<3;q++)crystal(wallX-side*(.12+r()*.33),base+lift-.04,z+r()*.27,h*(.4+.74*r()),q===1?0x64ddcb:0x668fc9);
        g.rod([wallX-side*.37,base+lift+3.87,z],[wallX-side*.47,base+lift+3.21+r()*.5,z],.27,rock,.028,5,14);
      }
      if(j%3===0)outcrop(g,-24+side*4.54,base+lift*2.5-2.4,z,1.76,top-base+2.1-lift*2.5+r(),1.91,.2,rock,r);
    }
  }
  for(const side of [-1,1]){
    if(side<0)wall(-26.85,-60.525,.83,4.525,-2,15);
    else for(const [z,h] of [[-57.5,1.5],[-63.025,2.025]]){
      wall(-21.15,z,.83,h,-2,15);
      g.box(-21.15,6.55,z+(z>-60?-h:h),1.78,4.36,.12,rock,0,14);
    }
    for(const [z,y] of [[-55.98,2.18],[-65.08,6.69]]){
      for(let i=0;i<4;i++){
        const x=-24+side*(2.87+.26*r()+i*.49);
        outcrop(g,x,y-1.87,z,1.04+i*.26,5.41+3*r(),1.17,.17,blend(0x475965,0x7b8678,r()),r);
      }
      lantern(-24+side*1.42,y,z,.93);
    }
  }
  for(let j=0;j<27;j++){
    const x=-27.24+6.48*r(),z=-56.09-8.75*r();
    outcrop(g,x,vaultTop(z)-1.21,z,.76+r(),1.32,1.1,.1,0x75835a,r);
  }
  // A broken observatory and a suspended brass astrolabe in the pine bowl.
  const ax=-38,az=-68.8;
  g.lathe(ax,3.397,az,[[-1.45,2.77],[-.19,2.76],[-.17,2.59],[0,2.59],[0,0]],20,stone);
  for(let j=0;j<18;j++){
    const a=j*TAU/18;
    g.box(ax+2.21*sin(a),3.411,az+2.21*cos(a),.66,.026,.159,j%3?jade:brass,a,3);
  }
  for(const side of [-1,1]){
    const x=ax+side*2.51,z=az-1.8;
    const foot=min(3.27,bed(x,z)-.47);
    g.box(x,(foot+3.45)*.5,z,1.28,3.45-foot,1.32,rock);
    for(let j=0;j<7;j++)g.box(x,3.68+j*.81,z,1.09+.11*r(),.79,1.03,tint(stone,.78+.23*r()),.1*r());
    for(let i=0;i<3;i++)g.box(x,4.06+i*2.17,z,1.27,.174,1.32,jade);
    g.box(x,8.98,z,1.58,.46,1.61,stone);
    wall(x,z,.6,.59,1,9.3);
    for(let j=0;j<3;j++){
      const u=ax+side*(3.78+.58*r()),v=az+.38+j*2.4,h=1.51+r()*3;
      if(side<0&&j<2)continue; // Open the sightline above the spring.
      g.lathe(u,bed(u,v),v,[[-.52,.59],[.26,.67],[.4,.49],[h,.437],[h+.21,.56],[h+.23,0]],8,rock);
      collide(u,v,.46,h+.22);
    }
  }
  g.box(ax,9.42,az-1.8,7.41,.67,1.46,stone);
  g.box(ax,9.84,az-1.8,7.77,.19,1.64,jade);
  g.ring(ax,6.79,az-1.69,1.975,.137,brass,3,36);
  g.ring(ax,6.79,az-1.66,1.71,.053,jade,3,32);
  for(let j=0;j<12;j++){
    const a=TAU*j/12;
    g.box(ax+1.85*cos(a),6.79+1.85*sin(a),az-1.58,.19,.19,.21,ivory,0,3);
  }
  for(let j=0;j<25;j++){
    const x=ax-3.6+r()*7.2,z=az-1.04,d=.33+1.61*r();
    fine.rod([x,9.95,z],[x+.05,9.95-d,z],.031,0x406133,.015,4);
    for(let k=0;k<6;k++)fine.orb(x+.09*(k%2?1:-1),9.94-k*d/6,z,.126,.158,.079,k%2?0x759633:0x99b848,2,4);
  }
  const wheels=[];
  function seal(x,y,z,n,r){
    g.lathe(x,y,z,[[0,r],[.037,r],[.037,0]],12,brass);
    g.lathe(x,y+.038,z,[[0,r*.87],[.01,r*.87],[.01,0]],12,0x174150);
    for(let j=0;j<n;j++)g.orb(x+(2*j-n+1)*r*.26,y+.056,z,r*.18,.025,r*.18,[0,glow,gold,0xabff76][n],4,6);
  }
  for(const [x,z,n] of starPads)seal(x,3.397,z,n,.51);
  for(const [i,{x,y,z}] of relics.entries()){
    const u=x+[0,-1.48,0][i],v=z+[-.66,0,-1.67][i],height=[1.22,1.34,3.42][i];
    if(i<2)for(const k of i?[0]:[-1,1])
      g.orb(u+k*.13,y+height+.47,v,.083,.083,.083,i?glow:gold,4,6);
    const b=batch(),w=i===2?1:.55;
    b.ring(0,0,0,.86*w,.077*w,gold,3,18);
    b.lathe(0,0,0,[[-.67*w,0],[0,.29*w],[.67*w,0]],6,glow,4);
    const m=b.mesh(scene);m.position.set(u,y+height,v);
    wheels.push(m);
  }
  trailSteps.slice(13).forEach(deck);
  for(const [x,z,y] of spill.slice(1)){
    g.box(x,y-.11,z,1.55,.2,1.55,rock,0,14);
    g.lathe(x,y-.21,z,[[bed(x,z)-y-.28,.39],[0,.25],[.1,.58]],7,stone);
  }
  for(let j=0;j<8;j++){
    const x=-21.6+j*1.82,z=j<3?-60:-62.7,y=trailFloor(x,z);
    const side=j%2?1:-1;
    crystal(x,y,z+.68*side,.31+.23*r(),glow);
    if(j>3){
      g.rod([x,y-.1,z+.68],[x,bed(x,z)-.24,z+.68],.09,oak,.16,6,8);
      g.rod([x,y-.16,z+.68],[x-1.49,y-1.23,z+.68],.084,oak,.084,5,8);
    }
  }
  for(const x of [-19.78,-18.47]){
    const y=trailFloor(x,-60);
    for(const d of [-1,1])g.rod([x,y-.9,-60+d*1.15],[x,y+2.94,-60+d*.87],.36,rock,.22,7,14);
    g.box(x,y+3,-60,.57,.42,2.73,stone);
  }
  // Three bronze drops mark the overlook without a new quest or marker.
  for(const x of [-9.5,-7.5])g.lathe(x,15.16,-64.93,[[-2,.22],[.16,.21],[.29,.11],[2.94,.1],[3.07,.21]],7,jade);
  g.box(-8.5,18.27,-64.93,2.84,.16,.34,brass);
  for(const j of [-1,0,1]){
    const x=-8.5+j*.46,y=17.86+.18*abs(j);
    fine.rod([x,y,-64.93],[x,18.26,-64.93],.021,rope);
    fine.lathe(x,y,-64.93,[[-.18,.13],[0,.083],[.07,0]],8,brass,3);
    crystal(x,y-.37,-64.93,.16,glow);
  }
  const shell=g.mesh(scene),detail=fine.mesh(scene);
  function update(p,t){
    const gap=hypot(p.x+22,p.z+59);
    detail.visible=gap<48;
    for(const [i,m] of wheels.entries()){
      const active=save.echo&(1<<i);
      m.visible=gap<59;
      m.rotation.y=i===1?PI/2:0;
      m.rotation.z=.12*sin(t*1.5+i)+(active?t*.84:0);
      m.scale.setScalar(active?1.1+.082*sin(t*3):.74);
      if(i===2&&save.echo===7)m.scale.setScalar(1.66+.056*sin(3*t));
    }
  }
  return {shell,update};
}
