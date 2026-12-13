// Cross sections run west to east. Keep the ridge above the cave walkable.
const hollows=[
  {x:-113,z:39,title:'海风洞口',dir:1},{x:-78,z:49,title:'萤松洞口',dir:-1}
];
const glyphs=[
  {x:-104,z:37.54,title:'潮纹',ink:0x55ffdf},
  {x:-87,z:50.53,title:'叶纹',ink:0xffae46},
  {x:-96.75,z:35.18,title:'星盘',ink:0xffed91}
];
function brook(x){return 39+10*sstepGL(-106,-85,x)}
function bend(x){return sstepGL(-105,-97,x)*(1-sstepGL(-95,-87,x))}
function northBank(x){return brook(x)-3+1.6*sstepGL(-105,-101,x)-11.2*sstepGL(-101,-97,x)*(1-sstepGL(-96,-91,x))}
function southBank(x){return brook(x)+3+2*bend(x)}
function bench(x){return 5.3+.085*(x+109)+2.85*sstepGL(-89,-82,x)}
function stream(x){return brook(x)+.49*sin((x+109)*.71)+1.56*bend(x)}
function shelf(x,z){
  const d=abs(z-stream(x));
  return bench(x)-.27*(1-sstepGL(.48,1.25,d))*sstepGL(0,2,min(x+109,-82-x));
}
function soffit(x,z){
  const lip=min(z-northBank(x),southBank(x)-z);
  // The north shoulder of the ridge falls away behind the orrery.
  const taper=sstepGL(-104,-100,x)*(1-sstepGL(34,37,z));
  return bench(x)+4.28+2.18*bend(x)-1.18*(1-sstepGL(0,2.4,lip))-1.41*taper;
}
function underHill(x,y,z){
  return x>=-109&&x<=-82&&z>29&&z<53&&z>=northBank(x)&&z<=southBank(x)&&y<soffit(x,z)+.24;
}
function hillSolid(x,y,z,pad){
  if(x< -109||x> -82||z<29||z>53)return false;
  if(z<northBank(x)+pad||z>southBank(x)-pad||y+pad>soffit(x,z))return true;
  if(x> -101&&x< -92&&z<38.22+pad&&z>37.33-pad&&
    (world.delve.shut||abs(x+96.75)>1.46-pad||y+pad>10.14))return true;
  return false;
}
// Outside, cut only the two aprons. The high side of each cut retains
// the original surface and every existing tree consumes its old seed.
function breach(x,z){return x===-108&&z>36&&z<=42||x===-82&&z>46&&z<=52}
function cutAprons(ground){
  const g=ground.geometry,pos=g.attributes.position,map=uniforms.landMap.value.image.data;
  for(const [edge,z,sign] of [[-109,39,-1],[-82,49,1]]){
    for(let i=0;i<8;i++)for(let j=-5;j<=5;j++){
      const x=edge+i*sign,index=(z+j+192)*grid+x+192;
      const fall=sstepGL(0,8,i),rim=sstepGL(3,5,abs(j));
      const y=mix(bench(edge)+i*(sign>0?.19:-.16),heights[index],max(rim,fall));
      heights[index]=y;pos.setY(index,y);
      const h=(y+32)*255/128;
      map[index*4]=floor(h);map[index*4+1]=Math.round((h%1)*255);
    }
  }
  pos.needsUpdate=true;g.computeVertexNormals();uniforms.landMap.value.needsUpdate=true;
}
function rootEntry(i){
  const a=hollows[i];
  place({x:a.x,z:a.z-3.6});yaw=a.dir*PI/2;s.face=yaw;pitch=.084;
  followLetter=false;notice=0;hud();
}
function inGrotto(){
  return underHill(s.x,s.y,s.z)||s.x< -109&&s.x> -116&&abs(s.z-39)<3.5||
    s.x> -82&&s.x< -75&&abs(s.z-49)<3.5;
}
function stoneHere(){
  if(s.air||s.climb||s.swimming||!underHill(s.x,s.y,s.z))return -1;
  return glyphs.findIndex((a,i)=>!(save.roots&1<<i)&&(i!==2||!world.delve.shut)&&hypot(a.x-s.x,a.z-s.z)<2.55);
}
function readStone(i){
  const a=glyphs[i],d=world.delve;
  save.roots|=1<<i;
  if(save.roots===3)d.start=s.time;
  if(i===2){save.spark=true;d.awake=s.time}
  write();s.ring=1;ringBell(i===2?3:i);
  world.chime.strike({...a,y:shelf(a.x,a.z)},s.time);
  message(i===2?'星萤苏醒 · 随你同行':save.roots===3?'树根后传来石门声':a.title+'亮了 · 沿溪找另一岸的石刻');
  hud();
}
function rootsBook(close){
  const n=save.roots;
  label('rootsTitle','树海下的星河　'+(n===7?'✧ 已唤醒':((n&1)+(n>>1))+' / 2'));
  label('rootNote',n===7?'星萤会跟着你走出洞穴。重访时两边都能进入星殿。':
    n===3?'跟着水面上的流光，穿过巨根，朝北找亮起的门楣。':n?'沿溪找另一侧洞口的发光石刻。':
    '萤松林西侧有座老山。海风和溪声从两道洞口相遇，石刻藏在不同岸边。');
  el('west').onclick=()=>{rootEntry(0);close()};
  el('east').onclick=()=>{rootEntry(1);close()};
  el('spark').hidden=n!==7;label('spark',save.spark?'让星萤休息':'唤来星萤');
  el('spark').onclick=()=>{save.spark=!save.spark;write();rootsBook(close)};
  el('hillPin').onclick=()=>{
    const i=n===1?1:n===2?0:Number(s.x> -95.5);
    stopTrail();walkingTo=hollows[i];followLetter=false;yaw=bearing(s,walkingTo);close();hud();
  };
}
// Only draw the buried layer if neither aperture can be seen. Slice
// the sightline at integer sections, keeping the full portal width.
function buried(c,cone){
  const {x,y,z}=c.position;
  if(!underHill(x,y,z)||x< -108||x> -83)return false;
  const f=c.getWorldDirection(new V());
  for(const edge of [-109,-82]){
    const dx=edge-x,viewZ=brook(edge),dy=bench(edge)+2-y,dz=viewZ-z;
    const r=hypot(dx,dy,dz);
    if(r>4&&f.x*dx+f.y*dy+f.z*dz<r*cos(min(PI,cone+Math.asin(4/r))))continue;
    let seen=true;
    for(let i=1;i<abs(dx);i++){
      const t=i/abs(dx),u=x+t*dx,v=z+t*dz;
      if(v+3*t<northBank(u)-.55||v-3*t>southBank(u)+.55){seen=false;break}
    }
    if(seen)return false;
  }
  return true;
}
function rootCave(scene){
  for(const p of barriers){
    if(p.x< -109||p.x> -82||p.z<32||p.z>53)continue;
    p.bottom=bed(p.x,p.z)-1.1;
  }
  const b=batch(),rim=batch(),garden=batch(),rng=sequence(55237);
  const slate=0x384458,schist=0x556378,moss=0x648048,bark=0x704533,sea=0x65ffde;
  const stoneWall=(x,z,r,bottom,top)=>barriers.push({x,z,r,bottom,top});
  function crystal(g,x,y,z,h,c){
    const lean=(rng()-.5)*h*.48,w=h*.172;
    g.lathe(x,y,z,[[-.16,w,w,0,0,.51],[h*.19,w*1.17,w,0,0,.69],
      [h*.77,w*.88,w*.82,lean*.7,0,.96],[h,.001,.001,lean,0,1.36]],5,c,4);
  }
  // Faceted sections share the vertices at each seam. The dark outer
  // shell runs all the way to the cut edges of the terrain triangles.
  let last;
  for(let i=0;i<=81;i++){
    const x=-109+i/3,n=northBank(x),s=southBank(x),strip=[];
    for(let j=0;j<=32;j++){
      const z=mix(n,s,j/32);
      strip.push([x,shelf(x,z),z]);
    }
    for(let j=1;j<=6;j++)strip.push([x,mix(shelf(x,s),soffit(x,s),j/6),s+(j<6?rng()*.31:0)]);
    for(let j=1;j<=18;j++){
      const z=mix(s,n,j/18);
      strip.push([x,soffit(x,z)+(j===18?0:rng()*.38),z]);
    }
    for(let j=1;j<6;j++)strip.push([x,mix(soffit(x,n),shelf(x,n),j/6),n-rng()*.31]);
    if(last)for(let j=0;j<strip.length;j++){
      const k=(j+1)%strip.length;
      const dye=j<32?blend(0x515067,0x867667,.39+.21*sin(x*2)+.07*rng()):blend(slate,schist,rng());
      b.face(last[j],last[k],strip[k],strip[j],dye,26);
    }
    last=strip;
    if(i){
      const point=(x,d)=>[x,bench(x)-.076,stream(x)+d];
      b.face(point(x-1/3,-1.16),point(x-1/3,1.16),point(x,1.16),point(x,-1.16),jade,27);
    }
  }
  // Shore gravel, mineral ribs and bioluminescent pockets. Leave the
  // stones alternating banks so they read against different backgrounds.
  for(let i=0;i<198;i++){
    const x=-108.6+26.2*rng(),side=i%2?1:-1;
    const z=stream(x)+side*(.95+rng()*.82),size=.037+rng()**4*.145;
    b.orb(x,shelf(x,z)-.012,z,size*1.41,size*.65,size,i%5?schist:0x7e9276,26,5);
  }
  for(const sign of [-1,1])for(let j=0;j<46;j++){
    const x=-108.7+j*.58,z=sign===1?southBank(x):northBank(x),y=bench(x);
    const h=soffit(x,z)-y,r=.29+.38*rng();
    const c=blend(0x313c53,0x626779,rng());
    b.lathe(x,y,z+sign*.23,[[-.4,r*1.36],[.6,r],[h*.64,r*.72],[h+.54,r*1.29]],6,c,26);
    b.orb(x,y+.048,z,.52,.24,.51,moss,26,6);
    if(j%4===0){
      for(let i=0;i<5;i++)crystal(b,x-.34+rng()*.69,y+.11,z-sign*(.27+rng()*.38),.31+rng()**2*1.18,i===1?0x8aabff:0x54d8c6);
    }
    if(j%3===0){
      const top=soffit(x,z)-.08;
      for(let i=0;i<5;i++){
        const dx=x+rng()*.52,dz=z-sign*rng()*.39;
        const end=top-.24-1.04*rng();
        b.rod([dx,top+.52,dz],[dx-.17,end,dz],.043,moss,.012,5,8);
        b.orb(dx-.17,end,dz,.038,.067,.038,i===1?sea:0x80a94d,i===1?4:3,5);
      }
    }
  }
  const foliage=sequence(6172);
  // Arched masonry frames the lip without raising the floor or closing
  // the opening. Exterior triangles meet the high side of the terrain.
  for(const [x,z,d] of [[-109,39,1],[-82,49,-1]]){
    const y=bench(x);
    for(let i=-4;i<=4;i++){
      const side=i*.78,cap=4.95-.119*side*side;
      for(let k=0;k<3;k++){
        const r=.8+.17*sin(i*9+k*4);
        rim.orb(x+d*(k*.3+.1),y+cap+k*.98,z+side,.67,r*1.19,.95,
          k===2?0x607638:blend(0x605848,0x817866,.5+.48*cos(i+3*k)),8,7);
      }
      const u=x-.51*d,h=y+cap+.031;
      for(let k=0;k<4;k++){
        const v=z+side+.15*k,drop=.28+.43*(1+cos(i*17+k*4));
        rim.rod([u,h+.63,v],[u-.074*d,h-drop,v],.038,moss,.017,5,8);
        rim.orb(u-.074*d,h-drop,v,.063,.126,.063,k===1?gold:moss,3,6);
      }
    }
    for(let i=-3;i<3;i++){
      const pt=v=>[x,soffit(x,z+v),z+v];
      const high=v=>[x+d,bed(x+d,z+v),z+v];
      rim.face(pt(i),pt(i+1),high(i+1),high(i),schist,26);
      if(i===-3||i===2){
        const w=i===2?3:-3;
        rim.face(pt(w),high(w),[x,y,z+w],null,slate,26);
      }
    }
    for(const sign of [-1,1]){
      const a=z+sign*2.86;
      rim.lathe(x,y,a,[[-.45,.59],[.26,.63],[.37,.455],[2.68,.394],[2.73,.55],[3.39,.56]],8,0x786e5b,8);
      for(const h of [.51,2.49,2.93])rim.lathe(x,y+h,a,[[0,.539],[.102,.532]],8,gold,3);
      for(let i=0;i<6;i++){
        const v=z+sign*(3.34+i*.31),size=1.19-i*.087;
        const base=bed(x,v),h=size*(1.04+foliage()*.42),u=x-d*(.39+foliage()*.35);
        rim.orb(u,base+h*.23,v,.96,h,size,blend(0x4a5248,0x8e7961,foliage()),14,7);
        rim.orb(u,base+h*1.01,v,.77,h*.31,size*.78,moss,2,7);
      }
      for(let j=0;j<37;j++){
        const u=x-d*(.95+foliage()*4.51),v=z+sign*(1.74+foliage()*1.47);
        const h=bed(u,v),w=.15+foliage()*.41;
        for(let k=0;k<8;k++){
          const a=2.4*k+j,f=cos(a)*w,g=sin(a)*w;
          const q=[u+f*.36,h+.77*w,v+g*.36],top=[u+f,h+(.31+foliage()*.99)*w,v+g];
          rim.face([u,h-.068,v],[q[0]+.19*g,q[1],q[2]-.19*f],top,
            [q[0]-.19*g,q[1],q[2]+.19*f],blend(0x406c39,0x9fb83e,foliage()),2);
        }
        if(j%3===0){
          rim.rod([u,h,v],[u,h+w,v],.022,moss,.015,5,2);
          for(let k=0;k<5;k++)rim.orb(u+.081*sin(k*1.257),h+w,v+.081*cos(k*1.257),.069,.039,.069,d>0?ivory:gold,3,5);
        }
      }
      crystal(rim,x-d*.62,y+.55,a,1.11,d>0?sea:0xffcb67);
    }
    const arch=(a,r,dx)=>[x+dx*d,y+2.17+r*.76*sin(a),z+r*cos(a)];
    for(let i=0;i<17;i++){
      const u=PI*i/17,v=PI*(i+.98)/17;
      const c=i===8?gold:i%2?0x89765d:0xa39470;
      rim.face(arch(u,2.6,-.46),arch(u,3.51,-.46),arch(v,3.51,-.46),arch(v,2.6,-.46),c,8);
      rim.face(arch(u,2.6,-.46),arch(v,2.6,-.46),arch(v,2.6,.64),arch(u,2.6,.64),c,8);
      rim.face(arch(u,3.51,-.46),arch(v,3.51,-.46),arch(v,3.51,.52),arch(u,3.51,.52),moss,8);
      rim.rod(arch(u,2.91,-.49),arch(v,2.91,-.49),.04,i%3?bronze:gold,.04,5,3);
    }
  }
  // Fluted roots from a single trunk, with a high walk-through span.
  function tendon(points,r,ink){
    let prev;
    const steps=12;
    for(let i=0;i<=steps;i++){
      const t=i/steps,v=1-t;
      const q=points[0].map((_,j)=>points[0][j]*v**3+3*points[1][j]*v*v*t+3*points[2][j]*v*t*t+points[3][j]*t**3);
      const w=r*(1-.83*t+.046*sin(i*2));
      if(prev)b.rod(prev.q,q,prev.w,ink,w,9,8);
      b.orb(...q,w*.97,w*.97,w*.97,ink,8,5);
      if(i===steps-1&&r>.7)stoneWall(q[0],q[2],.29,q[1]-2,q[1]+2.53);
      prev={q,w};
    }
  }
  const tx=-95.5,tz=42.17,ty=bench(tx);
  stoneWall(tx,tz,1.35,ty-.55,ty+6.61);
  for(let j=0;j<12;j++){
    const a=j*TAU/12,dx=sin(a),dz=cos(a);
    const c=blend(bark,0xc77e3e,rng()*.54);
    tendon([[tx+dx*.64,ty+7.1,tz+dz*.64],[tx+dx*.61,ty+3.2,tz+dz*.61],
      [tx+dx*1.2,ty+.56,tz+dz*1.2],[tx+dx*1.73,ty-.18,tz+dz*1.73]],.58,c);
    if(j%3===0){
      const endX=tx+dx*4.3+(dz<-.9?1.02:0),endZ=tz+dz*5.23+(dx<-.9?1.47:0);
      tendon([[tx,ty+3.85,tz],[tx+dx*3.9,ty+6.62,tz+dz*3.56],
        [endX,ty+4.82,endZ],[endX,ty-.61,endZ]],.77,c);
    }
  }
  for(const side of [-1,1]){
    tendon([[tx,ty+5.7,tz],[tx+side*4.7,ty+3.2,tz],[tx+side*5,ty+5.3,tz+side*3.7],
      [tx+side*6.96,ty-.87,tz+side*5.9]],.58,bark);
  }
  // Luminous shelf fungi trace the wood, with their brightest faces
  // looking back down the passage toward the stone carvings.
  for(let j=0;j<49;j++){
    const a=j*2.4,r=1.18+.18*cos(j),u=tx+sin(a)*r,v=tz+cos(a)*r;
    const h=ty+.32+j*.092+.17*sin(3*j),w=.06+foliage()**2*.23;
    b.orb(u,h,v,w,.26*w,w,j%3?0xc48743:0x469689,8,7);
    b.orb(u,h-.11*w,v,w*.91,.14*w,w*.91,j%3?gold:sea,4,6);
  }
  // A sliding slab separates the north transept from the stream.
  const cx=-96.75,cz=37.77,door=batch();
  for(const side of [-1,1]){
    for(let i=0;i<8;i++){
      b.box(cx+side*3.27,5.65+i*.94,cz,3.6,.93,.85,i%2?slate:schist,0,26);
    }
    const px=cx+side*1.68;
    b.box(px,8.3,cz,.44,5.6,1.17,jade,0,26);
    for(const h of [6.53,6.72,9.79,9.99])b.box(px,h,cz,.57,.096,1.29,gold,0,3);
    for(let i=0;i<8;i++)crystal(b,cx+side*(1.53+rng()*.79),6.2,34.27+rng()*1.64,.59+rng()*1.31,side<0?sea:gold);
  }
  b.box(cx,11.74,cz,3.23,3.2,.91,slate,0,26);
  b.box(cx,10.31,cz,4.12,.32,1.28,bronze,0,3);
  door.box(cx,7.99,cz,2.93,4.5,.69,0x214057,0,26);
  for(const r of [.78,.96,1.23])door.ring(cx,8.14,cz+.36,r,.038,gold,3,28);
  for(let i=0;i<8;i++){
    const a=i*PI/4;
    const at=(v,r)=>[cx+r*sin(v),8.14+r*cos(v),cz+.403];
    door.face(at(a,1.2),at(a-.39,.44),at(a,.16),at(a+.39,.44),i%2?jade:bronze,3);
    door.rod(at(a,.15),at(a,.85),.024,i<4?gold:sea,.009,5,4);
  }
  const gate=door.mesh(scene);
  const seals=glyphs.map(({x,z,ink},i)=>{
    const y=shelf(x,z),r=i===2?.81:.44;
    stoneWall(x,z,r,y-.38,y+2.48);
    b.lathe(x,y,z,[[-.36,r],[.19,r*1.17],[.29,r],[.36,r],[.73,r*.56],[.89,r],[.98,0]],9,jade,26);
    for(const h of [.32,.84])b.lathe(x,y+h,z,[[0,r],[.067,r]],9,gold,3);
    const g=batch();
    g.ring(0,0,0,r,.033,gold,3,27);
    for(let j=0;j<12;j++){
      const a=j*PI/6;
      g.orb(r*cos(a),r*sin(a),0,.048,.048,.048,j%3?gold:ink,j%3?3:4,5);
    }
    crystal(g,0,-r*.36,0,r*.92,ink);
    const seal=g.mesh(scene);
    seal.position.set(x,y+1.16+r,z);
    if(i<2){
      garden.ring(cx+(i?1:-1)*1.68,8.13,cz+.63,.17,.039,ink,4,8);
      for(let j=0;j<4;j++)crystal(b,x+.35*cos(j*1.57),y,z+.35*sin(j*1.57),.46,ink);
    }else{
      for(const size of [1.12,1.24,1.54])b.ring(x,y+1.97,z-.54,size,.033,gold,3,49);
      for(let j=0;j<24;j++){
        const pt=h=>[x+h*cos(j*PI/12),y+1.97+h*sin(j*PI/12),z-.54];
        b.rod(pt(1.14),pt(j%3===0?1.72:1.42),.024,j%3?bronze:ink,.016,5,j%3?3:4);
      }
    }
    return seal;
  });
  const signs=garden.mesh(scene),night=batch(),bug=batch();
  for(let i=0;i<70;i++){
    const a=rng()*TAU,r=.41+rng()*1.58,w=.012+rng()**3*.033;
    night.orb(r*cos(a),r*sin(a),rng()-.5,w,w,w,i%3?ivory:sea,4,5);
  }
  const stars=night.mesh(scene);stars.position.copy(seals[2].position);
  bug.orb(0,0,0,.066,.087,.066,gold,4);
  for(const d of [-1,1])bug.orb(d*.09,.047,0,.071,.041,.038,sea,4);
  for(let j=1;j<6;j++)bug.orb(0,-.043*j,-.012*j*j,.023/j,.031,.02,ivory,4,5);
  const spark=bug.mesh(scene);
  // When both seals are alive, motes run upstream into the concealed
  // turn. The path is readable from the eastern as well as western bank.
  const thread=batch();
  for(let i=0;i<11;i++){
    const h=.045-i*.003;
    thread.orb(sin(i*.41)*.09,h,-i*.081,h,h,h,i<3?gold:sea,4,5);
  }
  const wisp=thread.mesh(scene);
  const course=[[-87,49],[-91,47.4],[-95.9,45.4],[-98.5,43.6],[-100,41],[-98.4,40.18],[cx,39.45],[cx,36.6]];
  const shell=b.mesh(scene),exterior=rim.mesh(scene);
  for(const m of [shell,wisp,gate,spark,signs,stars,...seals])m.layers.enable(3);
  return {shell,wisp,exterior,gate,spark,shut:true,start:-20,awake:-20,blocked:hillSolid,ceiling:soffit,
    reset(){this.shut=true;this.start=this.awake=-20},
    update(p,t){
      spark.visible=save.roots===7&&save.spark;
      if(spark.visible){
        const a=p.face+sin(t*.87)*.44;
        spark.position.set(p.x+.73*cos(a),p.y+1.84+.14*sin(t*3.4),p.z+.73*sin(a));
        spark.rotation.y=p.face; spark.scale.x=.76+.24*cos(t*29);
      }
      const near=abs(p.x+95.5)<53&&abs(p.z-44)<42;
      this.shell.visible=gate.visible=exterior.visible=near;
      signs.visible=near&&(save.roots&3)===3;
      stars.visible=near&&save.roots===7;
      for(const m of seals)m.visible=near;
      if(!near){wisp.visible=false;return}
      const lift=signs.visible?sstepGL(0,1.7,t-this.start):0;
      this.shut=lift<.85;gate.position.y=lift*4.48;
      wisp.visible=near&&save.roots===3;
      if(wisp.visible){
        const u=(t-this.start)*1.17%7,i=floor(u),l=u-i;
        const [x,z]=course[i],[endX,endZ]=course[i+1];
        const a=mix(x,endX,l);
        wisp.position.set(a,bench(a)+1.11+.19*sin(t*4),mix(z,endZ,l));
        wisp.rotation.y=Math.atan2(endX-x,endZ-z);
        wisp.scale.setScalar(sstepGL(0,.36,min(u,7-u)));
      }
      for(let i=0;i<3;i++){
        const m=seals[i],on=save.roots&1<<i;
        m.rotation.y=i===2?.39*sin(t*.79):1.32+.22*sin(t*2);
        m.rotation.z=on?t*1.3:.12*sin(t*2);
        m.scale.setScalar(on?1.09+.052*cos(t*4):.91);
      }
      if(stars.visible){
        stars.rotation.z=t*.27;stars.scale.setScalar(sstepGL(0,1.1,t-this.awake));
      }
    }
  };
}
