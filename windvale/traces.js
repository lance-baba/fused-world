// Local visual responses only. No collision, inventory, weather or save writes.
function groundTraces(scene,roots,snow,blooms){
  const cells=new Map(),marks=[],sprays=[],near=[],leaves=[];
  const cell=(x,z)=>floor(x/5)+128*floor(z/5);
  for(const [i,a] of roots.entries()){
    if(!a[3])a.id=7000+i;
    const key=cell(a[0],a[1]);
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(a);
  }
  let mesh,pos,dye,count=0,lastX=Infinity,lastZ=0,loaded=false;
  const cap=512;
  function create(){
    const g=new THREE.BufferGeometry(),idx=[],n=new Float32Array(cap*12);
    for(let i=0;i<cap*4;i+=4)idx.push(i,i+1,i+2,i,i+2,i+3);
    for(let i=1;i<n.length;i+=3)n[i]=1;
    pos=new THREE.BufferAttribute(new Float32Array(n.length),3);
    dye=new THREE.BufferAttribute(new Float32Array(cap*16),4);
    g.setAttribute('normal',new THREE.BufferAttribute(n,3));
    g.setAttribute('position',pos);g.setAttribute('paint',dye);g.setIndex(idx);
    mesh=object(scene,g);mesh.frustumCulled=false;
  }
  function quad(a,b,c,d,ink){
    if(count>=cap*4)return;
    if(!mesh)create();
    const r=(ink>>16)/255,g=(ink>>8&255)/255,f=(ink&255)/255;
    for(const v of [a,b,c,d]){
      pos.setXYZ(count,...v);dye.setXYZW(count++,r,g,f,17);
    }
  }
  function clear(){
    near.length=marks.length=sprays.length=leaves.length=0;
    if(mesh)mesh.visible=false;
    for(const a of blooms)delete a.hit;
    lastX=Infinity;
  }
  function step(p,kind,i,impact){
    if(p.depth||p.climb||p.vault||p.air)return;
    const side=(i%2?-.124:.124),a=p.face,u=cos(a),v=sin(a);
    const x=p.x+side*u+.25*v,z=p.z+side*v-.25*u,t=p.time,h=-119-z;
    const creek=h>21&&h<73&&abs(x-snowRun(h))<1.82;
    const pool=hypot((x+41.5)/1.49,(z+68.7)/2.18)<1;
    const y=creek?snowRise(h)-.22:pool?2.23:0;
    if((creek||pool||kind==='water')&&p.y<y+.045&&p.y>y-1&&(!p.swimming||impact>0)){
      if(sprays.length>=5)sprays.shift();
      sprays.push({x,z,y,t,creek,k:.68+.39*p.running+.53*impact});
    }else if(h>0&&p.y>39&&abs(p.y-snowFloor(x,z))<.28){
      if(marks.length>=16)marks.shift();
      marks.push({x,z,t,a:a+side*.7});
    }
  }
  // A split sole and a lip of kicked-up powder. Sample the actual slope.
  function print(m,age){
    const u=cos(m.a),v=sin(m.a),k=1-sstepGL(6,10,age);
    function at(w,d,l=0){
      const x=m.x+(u*w+v*d)*k,z=m.z+(v*w-u*d)*k;
      return [x,snowFloor(x,z)+.019+l,z];
    }
    quad(at(-.044,-.17),at(.044,-.17),at(.072,-.132),at(-.072,-.132),0x8298b1);
    quad(at(-.072,-.132),at(.072,-.132),at(.064,-.036),at(-.064,-.036),0x536983);
    quad(at(-.068,-.011),at(.068,-.011),at(.094,.13),at(-.094,.13),0x456289);
    quad(at(-.094,.13),at(.094,.13),at(.054,.19),at(-.052,.19),0x526e92);
    quad(at(-.09,.132),at(-.054,.19),at(.062,.19),at(-.04,.216,.021),0xbfd9ec);
    if(age<.34)for(let i=0;i<6;i++){
      const f=age/.34,w=sin(i*5)*(.11+f*.17),d=cos(i*4)*(.13+f*.19),r=.029*(1-f);
      const l=snowFloor(m.x,m.z)+(.4+i*.064)*f*(1-f)+.025;
      const x=m.x+w,z=m.z+d;
      quad([x-r,l,z],[x,l+r,z+r],[x+r,l,z],[x,l-r,z-r],0xe7f7ff);
    }
  }
  function splash(m,age){
    const f=age/.98;
    for(let j=0;j<2;j++){
      const a=f-.19*j;
      if(a<0)continue;
      const r=.085+m.k*(1.16*a-.39*a*a),w=(1-f)*(.043-.014*j);
      const at=(b,d)=>{
        const x=m.x+cos(b)*d,z=m.z+sin(b)*d+.27*a*m.creek;
        return [x,(m.creek?snowRise(-119-z)-.22:m.y)+.026,z];
      };
      for(let i=0;i<22;i++){
        const b=i*TAU/22+m.t;
        if(sin(i*7+m.x+j)<f-.91)continue;
        if(m.creek){
          const h=-119-m.z-sin(b)*r-.27*a;
          if(h<21||h>73||abs(m.x+cos(b)*r-snowRun(h))>1.79)continue;
        }
        quad(at(b,r),at(b+.275,r),at(b+.275,r+w),at(b,r+w),j?0x86cecb:0xc2f4ee);
      }
    }
    for(let i=0;i<9;i++){
      const b=2.4*i+m.t,l=age*(2.6+i*.13);
      if(l>=1)continue;
      const x=m.x+.46*l*cos(b),z=m.z+.46*l*sin(b),y=m.y+1.23*m.k*l*(1-l),w=.032*(1-l*l);
      quad([x-w,y,z],[x,y+2*w,z+w],[x+w,y,z],[x,y-w,z-w],0xe2fff6);
    }
  }
  // A flexible low shoot on the near side of each tree. Its root stays fixed.
  function leaf(x,y,z,a,k,tilt,c){
    const u=cos(a)*k,v=sin(a)*k;
    quad([x-u,y-tilt,z-v],[x-v*.47,y+.29*k,z+u*.47],[x+u,y+tilt,z+v],[x+v*.47,y-.12*k,z-u*.47],c);
  }
  function gather(p){
    if(hypot(lastX-p.x,lastZ-p.z)<1&&loaded===!!snow.group.length)return;
    loaded=!!snow.group.length;lastX=p.x;lastZ=p.z;
    const old=near.splice(0);
    function add(root){
      const [x,z,h,pine,y]=root;
      if(abs(p.x-x)>5||abs(p.z-z)>5)return;
      const prev=old.find(b=>b.root===root);
      if(prev){near.push(prev);return}
      const a=x*7+z;
      near.push({root,x,z,y:y??bed(x,z),pine,a,u:cos(a),v:sin(a),hit:-10});
    }
    if(loaded)for(const a of snow.roots)add(a);
    const id=cell(p.x,p.z);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)cells.get(id+i+128*j)?.forEach(add);
  }
  function brush(p,t,b,rain){
    const {x,z,y,u,v,pine,a}=b,d=hypot(x-p.x,z-p.z,y-p.y);
    const size=1-sstepGL(2.4,4,d);
    if(!size)return;
    const ink=pine?0x558756:x>25?0xdd812b:0x95b843;
    const touch=hypot(x+u-p.x,z+v-p.z,y+.38-p.y);
    if(touch<.97&&p.motion>.22&&!p.air&&t-b.hit>1.45){
      b.hit=t;if(p.running)b.scare=t;b.sign=(p.x-x)*v-(p.z-z)*u>0?1:-1;
      for(let i=0;i<7&&leaves.length<28;i++){
        const q=a+i*2.4;
        leaves.push({x:x+u+.34*cos(q),z:z+v+.34*sin(q),y:y+1.48+i*.049,t,q,ink:i%3?ink:0xe5ac47});
      }
    }
    const age=t-b.hit;
    const sway=.063*sin(a+t*2.6)+(age<1.45?b.sign*.86*sin(age*12)*exp(-3.7*age):0);
    const dx=size*(1.49*u-sway*v),dz=size*(1.49*v+sway*u),h=y+1.12;
    const pt=(f,w)=>[x+f*dx-w*v,h+(.74-.41*f)*f+.15*sway*f+w*.42,z+f*dz+w*u];
    quad(pt(0,.043),pt(0,-.043),pt(.51,-.028),pt(.51,.028),0x67442b);
    quad(pt(.51,.028),pt(.51,-.028),pt(1,-.011),pt(1,.011),0x986538);
    if(b.root.id){
      const fruit=b.root.fruit,age=t-(b.scare??-30);
      if(!purse.regrow[b.root.id]){
        const f=fruit?clamp((t-fruit.t)*1.6,0,1):0;
        const [X,H,Z]=pt(.76,0),Y=mix(H-.12,(fruit?.y??y)+.16,f*f)+.12*sin(PI*f);
        const U=mix(X,x+u,f),W=mix(Z,z+v,f);
        const berry=(i,h)=>[U+.142*size*cos(i*PI/3),Y+h*size,W+.142*size*sin(i*PI/3)];
        for(let i=0;i<6;i++){
          const l=berry(i,-.05),r=berry(i+1,-.05),m=berry(i,.061),n=berry(i+1,.061);
          quad(l,r,n,m,i<3?0xdc281c:0xee3923);
          quad(m,n,[U,Y+.132*size,W],m,i===1?0xff9670:0xff5332);
          quad(r,l,[U,Y-.136*size,W],r,0xb72314);
        }
        leaf(U+.04*size,Y+.137*size,W,a,.096*size,.037*size,0x90c335);
      }
      if(age>9||age<1.6){
        const f=age>9?0:age;
        for(const side of [-1,1]){
          const [X,Y,Z]=pt(.45+side*.18,0);
          const U=X+side*f*1.6,H=Y+.13+f*(1.3+f),W=Z+f*1.6;
          const wing=f?.21*sin(32*t+side):-.055;
          for(const l of [-1,1]){
            const P=(x,y,z)=>[U+x*side,H+y,W+z*l];
            quad(P(-.17,.02,0),P(0,.105,0),P(.142,.012,0),P(0,0,.086),0x855240);
            quad(P(-.17,.02,0),P(0,0,.086),P(.142,.012,0),P(.03,-.084,0),0xffce89);
            quad(P(.07,.042,.06),P(-.09,.04,.06),P(-.19,wing,f?.32:.09),P(.04,wing*.6,f?.22:.09),0x493749);
            quad(P(-.09,.04,0),P(-.26,.07,.064),P(-.28,.02,.023),P(-.1,0,0),0x493749);
            leaf(U+.113*side,H+.078,W+.021*l,l*.68,.089,.021,0x482c28);
          }
          leaf(U+.2*side,H+.071,W,0,.061,-.01*side,0xffad30);
        }
      }
    }
    for(let i=0;i<12;i++){
      const r=i%2?1:-1,l=.24+.056*i;
      const [X,Y,Z]=pt(l,.108*r*size);
      const f=(t*1.6+i*.37+abs(a))%1;
      if(rain>.1&&i%3===2&&f<.63){
        const k=size*rain*.024;
        leaf(X+f*.23,Y-3*f*f,Z,a,k,k*2,0xc1edfa);
      }
      leaf(X,Y-.06*rain*exp(-6*f),Z,a+r*.85+sway,(pine?.225:.186)*size,.054*sin(i+t*3)*size,i%3?ink:0xb1c759);
    }
    const f=(t*.18+abs(a))%1;
    if(!pine&&f<.48)leaf(x+dx+2*f,y+2.1-4*f,z+dz+.29*sin(f*16),a+t*4,size*.108*sin(f*6.54),size*.044*sin(f*26),ink);
  }
  function meadow(p,t,rain){
    const sun=1-sstepGL(.1,.66,max(rain,uniforms.evening.value));
    for(const pair of blooms){
      const [[x,y,z],end]=pair,d=hypot(p.x-x,p.z-z,p.y-y);
      if(d>=4)continue;
      const k=1-sstepGL(3,4,d),a=t+x;
      if(d<(p.air?1.68:1)&&(p.motion>.2||p.air)&&rain<.2&&t-(pair.hit??-20)>15)pair.hit=t;
      const age=t-(pair.hit??-20),X=x+.2+.045*sin(3*a),Y=y+.16;
      quad([x+.18,y-.58,z],[x+.2,y-.58,z],[X+.006,Y,z],[X-.006,Y,z],0x95aa42);
      for(let i=0;i<15;i++){
        const b=i*2.4,f=age>10?0:clamp((age-i*.023)/3,0,1),r=.079+.38*f;
        const u=X+r*cos(b)+f*(1.2+i*.1)+.29*f*sin(t*4+i),v=Y+.083*sin(i*5)+f*(1+.47*sin(b+f*9)),w=z+r*sin(b);
        const l=k*.038*(age>10?sstepGL(10,14,age):1-sstepGL(.7,1,f));
        if(l){
          const m=.15*l;
          quad([u-m,v,w],[u+m,v,w],[u+.38*l,v-2*l,w],[u+.22*l,v-2*l,w],0xe3cd8c);
          for(let j=0;j<3;j++){
            const q=b+j*2.1,U=u+l*cos(q),W=w+l*sin(q);
            quad([u-m,v,w],[U,v+.62*l,W],[U+m,v+.74*l,W+m],[u+m,v,w],0xfffbe1);
          }
        }
      }
      if(!sun)continue;
      for(let j=0;j<2;j++){
        const phase=(t*(j?.98:.68)+j*PI+x),q=clamp(.72*cos(phase)+.5,0,1),fly=4*q*(1-q);
        const u=mix(x,end[0],q)+.25*fly*sin(phase),w=mix(z,end[2],q)+.31*fly*cos(phase*3);
        const rise=max(1-sstepGL(.4,1.2,hypot(p.x-u,p.z-w)),1-sstepGL(.12,1.8,age)),v=mix(y,end[1],q)+.046+fly*(.38+.1*sin(a*5))+.77*rise;
        const b=phase+.28*sin(4*a),s=k*sun*(j?.066:.101);
        leaf(u,v,w,b,s,.012*s,0x281c23);
        if(j){
          for(let i=0;i<3;i++)leaf(u-.06*cos(b)+.03*i,v-.03,w+.06*sin(b),b,.017,.011,0xffcc37);
          leaf(u,v+s*.13,w,b,s*.72,s*.09,0xffae20);
          leaf(u,v+s*.22,w,b+1.57,s*.36,s*.08,0x492331);
        }
        for(const side of [-1,1]){
          const flap=.66+(j?.68:.36+.41*fly)*sin(a*(j?51:16)+fly*5);
          const pt=(h,r,l=0)=>[u+s*(h*cos(b)-side*r*sin(b)*cos(flap)),v+s*(r*sin(flap)+l),w+s*(h*sin(b)+side*r*cos(b)*cos(flap))];
          if(j)quad(pt(0,0),pt(.25,.87),pt(-.52,1),pt(-.45,0),0xd9f9ff);
          else{
            const wing=(x,y)=>pt(x,y,.026);
            quad(pt(.42,0),pt(1.06,1.17),pt(.19,1.47),pt(-.42,0),0x332540);
            quad(pt(1.06,1.17),pt(.92,1.4),pt(.58,1.52),pt(.19,1.47),0x332540);
            quad(wing(.34,.14),wing(.86,1),wing(.21,1.29),wing(-.35,.17),0xff9225);
            quad(wing(.21,.1),wing(.63,1.16),wing(.53,1.2),wing(.17,.1),0x602729);
            for(let i=0;i<3;i++)leaf(...pt(.43+i*.18,1.39-i*.07,.04),b,.062*s,.034*s,0xfffadd);
            quad(pt(0,.2),pt(-.32,1.17),pt(-1,.8),pt(-.58,0),0x502036);
            quad(wing(-.04,.22),wing(-.33,1.06),wing(-.85,.79),wing(-.51,.11),0xffba32);
            quad(pt(.61,0),pt(1.28,.32,.19),pt(1.17,.31,.18),pt(.52,0),0x352338);
          }
        }
      }
    }
  }
  let drips=0;
  function runoff(p,t,wet){
    if(wet<.14||p.depth)return;
    for(const {x,y,z,k} of roofEdges.values()){
      if(hypot(p.x-x,p.y-y,p.z-z)>14)continue;
      const ground=z< -113?snowFloor:bed;
      for(const side of [-1,1])for(let i=-2;i<=2;i++){
        const u=x+i*k*1.43,v=z+side*3.17*k,h=ground(u,v)+.025;
        const d=y+3.71*k-h;
        if(d<.3||d>6)continue;
        const f=(t*(.64+.041*i)+x*.83+v*.42+i*.73+99)%1;
        const a=f/.63,l=h+d*(1-a*a),r=.015*wet;
        if(a<1)quad([u-r,l,v],[u,l+.14*a,v-r],[u+r,l,v],[u,l-.04,v+r],0xc3eff3);
        drips++;
        const w=wet*.19;
        if(abs(ground(u+w,v)-h)<.06&&abs(ground(u-w,v)-h)<.06){
          quad([u-w,h,v],[u-.42*w,h,v-w*.42],[u+w,h,v],[u+.56*w,h,v+w*.48],0x72999e);
          if(a>1){
            const b=w*(a-1);
            quad([u-b,h+.009,v],[u,h+.009,v-b],[u+b,h+.009,v],[u,h+.009,v+b],0xb3d3d7);
          }
        }
      }
    }
  }
  function update(p,t){
    count=0;gather(p);
    const rain=uniforms.weather.value.x;
    for(const b of near)brush(p,t,b,rain);
    for(let i=leaves.length-1;i>=0;i--){
      const l=leaves[i],a=t-l.t;
      if(a>=1.8){leaves.splice(i,1);continue}
      const x=l.x+.43*a+.24*sin(l.q+4*a),z=l.z+.33*cos(l.q+3*a);
      const y=max(l.y+.25*sin(a*4)-1.26*a,surface(x,z,l.y)+.068);
      leaf(x,y,z,l.q+5*a,.134*(1-sstepGL(1.35,1.8,a)),.068*sin(l.q+7*a),l.ink);
    }
    for(const list of [marks,sprays])for(let i=list.length-1;i>=0;i--){
      const m=list[i],a=t-m.t,ice=list===marks;
      if(a>=(ice?10:.98))list.splice(i,1);
      else if(hypot(p.x-m.x,p.z-m.z)<15)(ice?print:splash)(m,a);
    }
    if(!p.depth)meadow(p,t,rain);
    drips=0;runoff(p,t,uniforms.weather.value.z);
    if(!mesh)return;
    mesh.visible=count>0&&!p.depth;
    if(!mesh.visible)return;
    mesh.geometry.setDrawRange(0,1.5*count);
    for(const attr of [pos,dye]){
      const n=count*attr.itemSize;
      attr.liveBytes=n*4;attr.clearUpdateRanges();attr.addUpdateRange(0,n);attr.needsUpdate=true;
    }
  }
  return {step,update,clear,roofEdges,get drips(){return drips},marks,sprays,leaves,near,get mesh(){return mesh}};
}
