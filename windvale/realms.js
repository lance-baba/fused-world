// Windvale • The five approaches. Local metres, Y up. This module loads
// once when a traveller nears a gate. Only the visited sanctuary owns a scene.
window.windvaleRealms=function(env){
  const {THREE,V,object,material,scene,batch,uniforms,sequence,tint,blend,arc,band,jewel,flower,votive,el,label,actionLabel,traveller,renderer,camera,sound,purse,exchange,s,ringBell,message,hud,move,steer,townDay,surface,gates,cameraState,orbit,launch,stopTrip,fade,fast}=env;
  const {sin,cos,abs,min,max,hypot,PI,floor,exp,atan2}=Math,T=PI*2,gold=0xf8bd62,cream=0xffedbe,ink=0x152a45;
  const clamp=(v,l=0,h=1)=>min(h,max(l,v)),mix=(a,b,t)=>a+(b-a)*t;
  const ease=t=>clamp(t)**2*(3-2*clamp(t));
  // Ground, glaze, tracer, sky, sunset, distance to east/west terraces,
  // stagger, elevation, crown height, companion and permanent advantage.
  const atlas=[
    [0x788a65,0x286b53,0xc3fe6e,0x468eab,0xffda89,16,2,1.32,2.2,'萤蝶','奔跑省力'],
    [0xc6754d,0x922f2b,0xffa440,0xb26567,0xffc475,17,-4,2.55,3.16,'火羽','休息更快'],
    [0x91bdde,0x26569b,0x8effed,0x162454,0x9f80ff,18,0,.44,4.14,'雪燕','攀登省力'],
    [0x63bdbd,0x155682,0xff8fb8,0x0e3c67,0x21d5ce,15,4,1.7,1.48,'银鱼','游泳加速'],
    [0xe2b486,0x45446f,0xffd077,0x292058,0xfb8860,20,-2,3.12,6.16,'星鸢','滑翔省力']
  ];
  let door,gateNo=-1;
  function gate(p){
    if((p?.i??-1)===gateNo)return;
    if(door){scene.remove(door);door.geometry.dispose();door.material.dispose();door=null;gateNo=-1}
    if(!p)return;
    const {x,z,i}=p,[rock,glaze,fire]=atlas[i],y=i===3?-6.88:surface(x,z,0);
    gateNo=i;
    const g=batch(),rd=sequence(66+i);
    for(const d of [-1,1]){
      const u=x+2.08*d;
      g.lathe(u,y,z,[[-3,.85],[.14,.83],[.35,.61],[2.85,.42],[3.09,.63],[3.32,0]],i===1?6:8,glaze);
      for(let j=0;j<3;j++){
        const h=j?2.75+j*.14:.51;
        g.lathe(u,y+h,z,[[0,.64],[.083,.64]],8,gold,1);
      }
      for(let j=0;j<6;j++)flower(g,u+(rd()-.5)*1.36,i===3?y:surface(u,z+1,0),z+.68+rd(),.61,rd);
      jewel(g,u,y+3.45,z,.26,fire);
      for(const a of [-1,1])g.rod([u,y+.6,z],[x+d*3.1,y+2.86,z+a*.96],.34,rock,.04,6);
    }
    for(const r of [1.75,2.06,2.29])arc(g,x,y+1.96,z,r,r===2.06?.19:.033,r===2.06?rock:gold,1,-.58,PI+.58,26);
    emblem(g,i,x,y+3.65,z+.28,.61,fire);
    for(let j=0;j<14;j++)g.orb(x+rd()*3-1.5,y+rd()*3,z+.1,.032,.068,.032,fire,7,4);
    door=object(scene,g.geometry(),material('lucent'));
    if(i===3)door.layers.set(4);
  }
  function emblem(g,i,x,y,z,r,c){
    const n=[3,4,6,5,8][i],p=(j,w)=>[x+r*w*sin(T*j/n),y+r*w*cos(T*j/n),z];
    for(let j=0;j<n;j++){
      g.face(p(j,.09),p(j+.34,.49),p(j,1),p(j-.34,.49),c,2);
      g.rod(p(j,.92),p(j+1,.92),r*.028,gold,r*.028,5,1);
    }
    jewel(g,x,y,z+.02,r*.19,cream);
  }
  function enter(site){
    const {i,id,title}=site,[rock,glaze,fire,sky,ray,D,shift,H,top,pet,prize]=atlas[i];
    const stage=new THREE.Scene(),base=material('lucent'),fog=material('lucent',{transparent:true,depthWrite:false,forceSinglePass:true});
    const seed=sequence(9014+i),g=batch(),lights=batch(),solids=[],updates=[],actions=[],pads=[],bridges=[];
    const back=cameraState(),names=['quest','bag'],captions=names.map(k=>el(k).lastChild.nodeValue);
    const travellerState={...s,x:0,y:0,z:16.55,motion:0,gait:0,face:0,phase:0,air:false,vy:0,spring:false,land:0,
      swimming:false,diving:false,depth:0,climb:false,glide:false,gesture:null,helm:null,tumble:0,vault:null,idle:0,sit:0,edge:0,gradeWalk:0,glance:0,pickUntil:0};
    const a=travellerState,dist=(x,z)=>hypot(x-a.x,z-a.z);
    const key=id+'Seal',date=id+'Day',number=id+'Count',day=townDay();
    const bits=()=>purse[key],has=b=>(bits()&b)===b,lit=()=>fresh?(progress&3)===3:has(3),won=()=>has(4);
    const all=()=>gates.every(p=>purse[p.id+'Seal']&4)&&!!(purse.tideSeals&32);
    const initial=won(),index=purse[number],fresh=initial&&purse[date]<day;
    const W={x:-D,z:shift,h:H},E={x:D,z:-shift,h:H},N={x:0,z:-18,h:top},O={x:0,z:0,h:0},S={x:0,z:16,h:0};
    let t=0,work=null,carrying='',status='',assist=0,hintAt=-10,finished=false,progress=0;
    let opening=lit()?1:0,light=won()?1:0,slideX=0,slideZ=0,gust=0,secret=0;
    const hot=new V(0,0,2+i);
    const chime=j=>ringBell(j%4);
    function commit(bit,text,extra={}){
      if(has(bit))return;
      if(!exchange({},{[key]:bits()|bit,...extra}))return;
      chime(bit===4?3:bit%3);assist=0;
      message(bit!==4&&bit<4&&lit()?'两端共鸣 · 天桥正升起':text);
    }
    function mesh(fn,update,glass=false){
      const b=batch();fn(b);
      const m=object(stage,b.geometry(),glass?fog:base);
      if(update)updates.push(dt=>update(m,dt));
      return m;
    }
    function action(x,z,word,finish,kind=3,test=()=>true,r=1.9,span=.68){
      actions.push({x,z,word,finish,kind,test,r,span});
    }
    function nearest(){
      if(work||a.air)return;
      let best,d=Infinity;
      for(const p of actions){
        const l=dist(p.x,p.z);
        if(l<d&&l<p.r&&p.test()){best=p;d=l}
      }
      return best;
    }
    function act(){
      const q=nearest();if(!q)return;
      if(!q.span)return q.finish();
      const len=dist(q.x,q.z);
      a.face=atan2(q.x-a.x,a.z-q.z);
      assistMotion(q);slideX=slideZ=0;work={q,walk:max(0,len-.86),time:0};
    }
    function pillar(x,z,h,r=.5,c=glaze){
      g.lathe(x,h,z,[[0,r*1.16],[.14,r*1.16],[.28,r*.72],[.72,r*.51],[.89,r],[.95,r],[.95,0]],8,c);
      band(g,x,h+.96,z,r*.77,.061,gold,1,14);
      g.lathe(x,h+.16,z,[[0,r*1.1],[.064,r*1.08]],8,gold,1);
      solids.push([x,z,r+.18,h+1.35]);
    }
    function petal(b,x,y,z,r,n,c,k=8){
      for(let j=0;j<n;j++){
        const p=(w,h,o)=>[x+w*r*cos(T*(j+o)/n),y+r*h,z+w*r*sin(T*(j+o)/n)];
        b.face(p(.06,0,0),p(.61,.25,.46),p(1,.57,0),p(.61,.25,-.46),j%2?c:blend(c,cream,.2),k);
      }
    }
    function column(b,x,h,z,k,width=1){
      const w=width;
      b.lathe(x,h,z,[[-.37,.73*w],[.23,.74*w],[.37,.51*w],[k-.65,.4*w],[k-.5,.65*w],[k-.12,.67*w],[k,0]],8,glaze);
      for(const a of [.31,k-.45,k-.24])b.lathe(x,h+a,z,[[0,.67*w],[.064,.67*w]],8,gold,1);
      jewel(b,x,h+k+.22,z,.216*w,fire);
    }
    function beacon(b,x,y,z,r,c=fire){
      b.lathe(x,y,z,[[0,r],[r*.73,r*.85],[r,r*1.23],[r*1.07,0]],7,glaze);
      petal(b,x,y+r,z,r*1.36,7,gold,1);jewel(b,x,y+1.98*r,z,.73*r,c);
    }
    function crystal(b,x,y,z,h,r,c=fire){
      b.lathe(x,y,z,[[-.3,r],[h*.58,r*.78],[h,0]],5,c,1);
      b.lathe(x,y,z,[[h*.64,r*.61],[h*.72,r*.47]],5,cream,2);
    }
    // Every boundary and rise is sampled from the same island description
    // for geometry, stepping, free movement, and the follow camera.
    function terrace(p,r){
      p.r=r;pads.push(p);
      const {x,z,h}=p,n=i===1?12:28;
      g.lathe(x,h,z,[[-12,1.14*r],[-1.8,.87*r],[-.51,r*.98],[-.23,r],[0,r]],n,glaze);
      g.lathe(x,h-.32,z,[[0,r+.01],[.083,r+.01]],n,gold,1);
      const pt=(j,w,y=0)=>[x+w*cos(T*j/n),h+y,z+w*sin(T*j/n)];
      for(let j=0;j<n;j++)for(let k=0;k<4;k++){
        const u=k*r*.25,v=u+r*.25;
        g.face(pt(j,u),pt(j,v),pt(j+1,v),pt(j+1,u),tint(rock,.79+.21*seed()));
        if(k>0)g.rod(pt(j,u),pt(j,v),.012,glaze,.012,3);
      }
      for(const d of [.67,.84])band(g,x,h+.023,z,r-d,.038,gold,1,n);
      for(let j=0;j<n;j++){
        const a=T*j/n,u=x+(r-.42)*cos(a),v=z+(r-.42)*sin(a);
        if(abs(u-x)<2.43||abs(v-z)<2.34)continue;
        if(j%3===0)beacon(g,u,h,v,.31);
        else if(i===2)crystal(g,u,h,v,.28+.43*seed(),.23,0xb2eaff);
        else if(i===0||i===3)flower(g,u,h,v,.55,seed);
        else g.box(u,h+.18,v,.42,.36,.74,glaze,-a);
      }
    }
    terrace(O,6.1);terrace(S,4.25);terrace(W,6.41);terrace(E,6.41);terrace(N,6.6);
    function path(p,crown=false,origin=O){
      const L=hypot(p.x-origin.x,p.z-origin.z),dx=(p.x-origin.x)/L,dz=(p.z-origin.z)/L,A=origin.r-.53,B=L-p.r+.53,w=crown?1.92:1.68;
      const height=u=>mix(origin.h,p.h,clamp((u-A)/(B-A)));
      bridges.push({origin,dx,dz,A,B,w,crown,height});
      const build=b=>{
        const n=Math.ceil((B-A)/.58),at=(u,v,h=0)=>[origin.x+dx*u-dz*v,height(u)+h,origin.z+dz*u+dx*v];
        for(let j=0;j<n;j++){
          const u=mix(A,B,j/n),v=mix(A,B,(j+1)/n);
          b.face(at(u,-w),at(v,-w),at(v,w),at(u,w),tint(crown?blend(glaze,cream,.36):i===0?0xae7145:rock,j%2?.87:.96));
          for(const d of [-1,1]){
            b.face(at(u,d*w),at(v,d*w),at(v,d*w,-.49),at(u,d*w,-.49),glaze);
            b.rod(at(u,w*d,.027),at(v,w*d,.027),.046,gold,.046,5,1);
            if(j%3===0){
              b.rod(at(u,w*d),at(u,w*d,.59),.078,glaze,.056,6);
              b.orb(...at(u,w*d,.68),.076,.136,.076,crown?gold:fire,2,5);
            }
            b.rod(at(u,d*.61,.03),at(u+.17,0,.03),.018,fire,.018,4,2);
          }
        }
      };
      if(crown)mesh(build,m=>{m.visible=opening>0;m.position.y=-11*(1-ease(opening))});
      else build(g);
    }
    path(S);path(W);path(E);path(N,true);
    function floorAt(x,z){
      for(const p of pads)if(hypot(x-p.x,z-p.z)<p.r-.27)return p.h;
      for(const b of bridges){
        const X=x-b.origin.x,Z=z-b.origin.z,u=b.dx*X+b.dz*Z,v=b.dz*X-b.dx*Z;
        if(u>b.A-.41&&u<b.B+.41&&abs(v)<b.w-.18&&(!b.crown||opening>=.999))return b.height(u);
      }
    }
    function walkable(x,z){
      return floorAt(x,z)!=null&&!solids.some(([u,v,r])=>hypot(x-u,z-v)<r);
    }
    // Layered horizon, relief and volumetric shafts are geometry. The
    // panorama is never used for reflections in the outdoor renderer.
    for(let j=0;j<60;j++){
      const a=T*j/60,q=T*(j+1)/60,at=(u,h,r)=>[r*cos(u),h,r*sin(u)];
      for(let k=0;k<12;k++){
        const h=k*3-8,c=blend(ray,sky,ease(k/8));
        g.face(at(a,h,38),at(a,h+3,38),at(q,h+3,38),at(q,h,38),c,16);
      }
      g.face(at(a,28,38),at(q,28,38),[0,28,0],null,sky,16);
      const w=3.2+seed()*3,R=29+seed()*5,h=(i===4?2:6)+seed()*10;
      const x=R*cos(a),z=R*sin(a);
      if(i!==4){
        g.lathe(x,-9,z,[[0,w*1.33],[h*.68,w],[h+1,w*.61],[h+2.8,0]],7,blend(glaze,rock,seed()*.71));
        if(i===2)g.lathe(x,-9,z,[[h*.83,w*.87],[h+1.1,w*.65],[h+2.91,0]],7,cream);
      }else{
        g.orb(x,h-5.8,z,w,1.51,w,blend(cream,ray,.4),6,7);
        if(j%5===2)g.lathe(x,h,z,[[-6,0],[0,2.6],[.45,2.86],[.47,0]],7,glaze);
      }
      if(j%4===0&&i!==1){
        const x=seed()*38-19,z=seed()*30-21;
        lights.face([x,21,z],[x+1.36,21,z],[x-5,-1,z],[x-8,-1,z],ray,5);
      }
    }
    g.box(0,i===4?-8:-1.38,0,84,.1,84,i===1?0xe34a21:sky,0,i===1||i===4?6:3);
    for(let j=0;j<220;j++){
      const x=seed()*50-25,z=seed()*44-25,y=seed()*(i===4?25:11);
      g.lathe(x,y,z,[[-.059,0],[0,.034],[.062,0]],4,j%3?fire:cream,7);
    }
    // Local terrain palette and silhouettes. No inherited exterior assets.
    function tree(x,y,z,k,c){
      const off=(seed()-.5)*k*.43;
      g.lathe(x,y,z,[[-2,.164*k],[.24*k,.084*k],[.54*k,.057*k,.057*k,off],[.95*k,.016*k,.016*k,off-.28]],8,0x764535);
      for(let j=0;j<7;j++){
        const u=j*2.4,A=[x+off*.76,y+k*.49,z],B=[x+off+.26*k*sin(u),y+k*(.82+.16*sin(u*4.2)),z+.26*k*cos(u)];
        g.rod(A,B,.052*k,0x764535,.014*k);
        g.orb(...B,k*.236,k*.16,k*.218,tint(c,.77+seed()*.44),8);
        if(j%2)g.rod(B,[B[0],B[1]-2.41,B[2]],.044,glaze,.009,4,8);
      }
    }
    if(!i){
      for(let j=0;j<22;j++){
        const a=T*j/22;
        tree(26*cos(a),-1,24*sin(a),9+7*seed(),[0x729843,0x2faf67,0xc4ab41][j%3]);
      }
      tree(0,1,-25.89,13,0x80c63d);
      for(const d of [-1,1])for(let j=0;j<7;j++){
        const x=d*(5+seed()*5),z=seed()*28-16,r=1+seed()*2;
        if(abs(z)<4)continue;
        g.lathe(x,-1.36,z,[[0,r*1.32],[.35,r],[.39,0]],10,0x54983b);
        petal(g,x,-1,z,r*.58,9,0xff86ab);
      }
    }
    if(i===1){
      for(let j=0;j<13;j++){
        const a=j*T/13,x=26*cos(a),z=26*sin(a),h=6+seed()*9;
        g.lathe(x,-2,z,[[0,3],[3,2.8],[h-1,1.5],[h,1.65],[h+.32,1.33]],8,rock);
        for(let n=0;n<3;n++){
          const y=h*(.37+.19*n);
          g.lathe(x,-2+y,z,[[0,2.58-.33*n],[.33,2.57-.33*n]],8,n===2?gold:glaze);
        }
        for(let n=0;n<5;n++)g.orb(x+n*.33,h+n*.82-1.88,z,.86+n*.16,.88,.91,0xa37569,7);
      }
    }
    if(i===2){
      for(let j=0;j<64;j++){
        const a=j*2.4,r=21+seed()*10;
        crystal(g,r*sin(a),-1.3,r*cos(a),4+seed()*13,.8+seed()*1.8,j%2?0x7ed2fc:0x87a2e9);
      }
      for(let j=0;j<3;j++)for(let l=0;l<60;l++){
        const p=(v,h)=>[v-30,14+2.57*sin(v*.26+j)+h,-18-j*2+3*cos(v*.18)];
        lights.face(p(l,0),p(l+1,0),p(l+1,5),p(l,5),[0x53ffdd,0xb2e2ff,0xea6bff][j],5);
      }
    }
    if(i===3){
      for(let j=0;j<16;j++){
        const x=(j%2?-1:1)*(7+seed()*4.7),z=seed()*37-21,y=4+seed()*8;
        if(abs(z)<5)continue;
        column(g,x,-1.6,z,y,2.18);
        for(let n=0;n<6;n++){
          const u=seed()*T,r=.54*seed()+.51;
          g.rod([x,y-2,z],[x+r*cos(u),y-.34+seed(),z+r*sin(u)],.16,n%2?fire:0xf07157,.076,6,8);
          g.orb(x+r*cos(u),y-.36,z+r*sin(u),.24,.42,.24,fire,8);
        }
      }
      for(let j=0;j<68;j++){
        const a=j*2.4,r=24+seed()*6;
        flower(g,r*cos(a),-1.5,r*sin(a),1.3+seed()*4,seed);
      }
      g.box(0,20,0,74,.28,74,sky,0,3);
    }
    for(const d of [-1,1]){
      for(const p of [S,N]){
        const x=d*(p===S?2.91:4.46),z=p.z+(p===N?-2.71:.97);
        column(g,x,p.h,z,p===S?3.52:6.38,1.02);
        solids.push([x,z,.78,p.h+6]);
      }
      for(const p of [W,E]){
        const u=p.x+(p.x<0?-4.2:4.2);
        column(g,u,p.h,p.z+3.37*d,4);
        solids.push([u,p.z+3.37*d,.72,p.h+4]);
      }
      beacon(g,d*1.34,.05,-5.41,.34);
    }
    arc(g,0,3.45,16.97,2.91,.174,glaze,0,0,PI);
    arc(g,0,3.45,16.97,2.73,.051,fire,2,0,PI);
    // Central compass and a raised destination visible from both wings.
    for(let j=0;j<10;j++){
      const a=T*j/10;
      g.box(3.74*sin(a),.021,3.74*cos(a),.166,.049,1.26,j%2?gold:glaze,a,1);
    }
    band(g,0,.024,0,2.93,.05,gold);
    if(!i||i===4){
      const z=-20.71;
      arc(g,0,top+6.2,z,4.46,.236,glaze,0,0,PI);
      arc(g,0,top+6.2,z+.22,4.33,.074,gold,1,0,PI);
      for(const d of [-1,1])for(let j=0;j<7;j++){
        const x=d*(2.72+j*.35),y=top+6+Math.sqrt(23-x*x*.89);
        g.rod([x,y,z],[x,y-2.63,z],.029,gold);
        jewel(g,x,y-2.85,z,.114,fire);
      }
    }
    // Five facades, one common scale. The crest is a sight-line marker
    // from the entrance, framed by local craft and geology.
    if(i===0){
      for(const d of [-1,1]){
        const u=d*4.84;
        for(let j=0;j<11;j++){
          const p=k=>[u+k*.34*d,top+6.1*sin(k*.23)+4,-21+1.32*cos(k)];
          g.rod(p(j),p(j+1),.64-.038*j,0x805133,.61-.038*j,7);
          if(j%2===1)g.orb(...p(j+1),2.18,1.75,2.53,j%4===1?0x81be39:0xd8ca5b,8);
        }
        for(let j=0;j<60;j++){
          const q=j*PI/60,x=d*4.67*cos(q*.5),y=top+6.12+4.58*sin(q*.5),z=-20.47;
          flower(g,x,y,z,.37+seed()*.65,seed);
          if(j%4===1){
            const l=.4+seed()*2.76;
            g.rod([x,y,z],[x,y-l,z],.021,0x427539,.018,4,8);
            jewel(g,x,y-l,z,.088,j%3?gold:fire);
          }
        }
        for(let j=0;j<7;j++){
          g.box(d*(5.51+j*.32),top*.36,-20.73,.33,8+seed()*2,.11,j%2?0x19b6b1:0x419bbc,0,4);
          const x=d*(6.94+.28*j);
          g.orb(x,.12,-16,1.3,.68,2.2,glaze);
          petal(g,x,.69,-16,.91,6,j%2?fire:0xf47969);
        }
      }
    }else if(i===1){
      const z=-23;
      for(let j=0;j<9;j++){
        const w=17-j;
        g.box(0,top+j*1.4,z,w,1.4,2.76,j%2?0xc35427:0xaa4429);
        g.box(0,top+j*1.4+.64,z,w+.38,.22,2.97,gold,0,1);
        for(const d of [-1,1])for(let k=0;k<3;k++){
          const x=d*(w/2-.57-k*.71);
          g.box(x,top+j*1.4,-21.54,.38,.76,.16,k%2?glaze:0x235463);
          g.box(x,top+j*1.4,-21.45,.19,.19,.08,gold,0,1);
        }
      }
      for(const d of [-1,1]){
        g.rod([0,top+14,z],[d*7,top+8,z],.27,glaze,.4,5);
        for(let j=0;j<6;j++){
          const x=d*(j*.89+4.4),h=top+6.3-j*.46;
          g.face([x,h-1,-21],[x+d*.58,h+1,-21],[x+d*.37,h+3,-21],[x-.47*d,h-.3,-21],j%2?0x248899:gold,1);
          g.box(d*(9+j*.83),.5,-18,.84,12+j,.71,glaze);
          g.box(d*(9+j*.83),6.71+j*.5,-18,.84,.59,.72,fire,0,2);
        }
      }
      for(const p of [W,E])for(let j=0;j<9;j++){
        const x=p.x-3.41+j*.84,z=p.z-4.47;
        g.box(x,H+.24,z,.86,.51,.95,glaze);
        g.lathe(x,H+.51,z,[[0,.21],[.52,.42],[.79,.31],[.95,.16],[1.09,.24]],9,j%2?0xd87832:cream);
        band(g,x,H+1.61,z,.21,.053,0x417889);
      }
    }else if(i===2){
      for(const d of [-1,1])for(let j=0;j<12;j++){
        const x=d*(4.16+j*.69),z=-22+3*sin(j),h=top+3+6*seed()+3*sin(j);
        crystal(g,x,-1,z,h+4,1.64,j%2?0x80cdff:0x5884dc);
        g.lathe(x,h,z,[[0,.56],[4.07,0]],5,cream,2);
        g.rod([x*.46,top+10.3,-21],[x*.46,top+6.24+3.4*seed(),-21],.236,0xa5dcff,.021,6,1);
      }
      for(let j=0;j<6;j++){
        const q=T*j/6,pt=(a,l)=>[l*cos(a),top+6.24+l*sin(a),-20.78];
        g.rod(pt(q,1),pt(q,4.7),.096,0x92e4ff,.142,6,2);
        for(const d of [-1,1])g.rod(pt(q,3.43),pt(q+.24*d,4),.11,0x73caff,.046,6,2);
      }
    }else if(i===3){
      for(let j=0;j<24;j++){
        const q=PI*(j-12)/19;
        const f=(l,k=0)=>[l*sin(q+k),top+3+l*cos(q+k),-21-.05*l];
        g.face(f(.38,-.08),f(8.7,-.08),f(9.2),f(.38),j%2?0xf39b97:0xfddaa9,1);
        g.face(f(.38),f(9.2),f(8.7,.08),f(.38,.08),j%2?0xe57f7a:0xc69376);
        g.rod(f(.23),f(9.2),.055,gold,.071,6,1);
        jewel(g,...f(9.23),.186);
      }
      for(let j=0;j<82;j++){
        const x=(j%2?1:-1)*(5+seed()*11);
        g.orb(x,seed()*12-1,-15+seed()*3,.068,.086,.068,0x77fffc,7,5);
      }
    }else{
      for(const d of [-1,1])for(let j=0;j<7;j++){
        const x=d*(6+j*2.3),z=-22+4.5*sin(j),h=8+3*cos(j)+.7*j;
        g.lathe(x,h,z,[[-5,0],[-2.1,1.57],[-.46,2.08],[0,2.16],[.25,0]],8,glaze);
        band(g,x,h,z,2.26,.09,gold);
        column(g,x,h,z,2+.91*sin(j));
        g.rod([x,h-3,z],[x,h-7,z],.027,gold);
        jewel(g,x,h-7.31,z,.21);
      }
      for(let j=0;j<60;j++){
        const q=T*j/60,x=5.39*cos(q),y=top+6.46+5.39*sin(q);
        g.rod([x,y,-21],[x*1.19,top+6.46+6.38*sin(q),-21],.053,gold,.017,4,1);
      }
    }
    const variation=fresh?1+((index-1)%3):0;
    const clear=b=>fresh?!!(progress&b):has(b);
    function resolve(b,text){
      if(clear(b))return;
      if(fresh){progress|=b;chime(b);assist=0;message(lit()?'桥升起来了 · 回天井往前走':text)}
      else commit(b,text);
    }
    let challenge=()=>{},help=()=>[],blocking=()=>false,feet=()=>'',assistMotion=()=>{};
    // A high landmark has a recognisable silhouette even when the traveller
    // approaches from the other side of the ravine.
    mesh(b=>{
      emblem(b,i,0,0,0,2.36,fire);
      for(let j=0;j<17;j++){
        const q=T*j/17;
        b.rod([2.58*cos(q),2.58*sin(q),0],[3.11*cos(q),3.11*sin(q),0],.092,gold,.034,5,1);
      }
      arc(b,0,0,0,2.55,.07,gold);
    },m=>{
      m.position.set(0,top+6.6+.18*sin(t),-20.57);
      m.rotation.z=t*.047+light*.91;
      m.scale.setScalar(.68+.08*(+clear(1)+Number(clear(2)))+.29*light);
    });
    // Grove • carry dew from a high spring to an empty seed cup. Reflected
    // sun petals turn as a pair. The gilt notches show where they should stop.
    if(i===0){
      let drops=0,angles=[0,0],aim=[0,0];
      const targets=[(1+variation)%4,(2+variation*2)%4];
      if(!targets[0]&&!targets[1])targets[1]=3;
      if(clear(2))angles=targets.slice();
      const need=variation?2:1;
      for(const d of [-1,1]){
        const x=W.x+d*2.7;
        g.rod([x,H,W.z-3],[x+d*.4,H+5,W.z-3],.54,0x754630,.32,7);
        g.orb(x,H+5,W.z-3,2.73,1.29,2.76,0x92b840,8);
      }
      g.rod([W.x,H+5,W.z-2.7],[W.x,H+.98,W.z-2.7],.196,0x56d8de,.12,6,4);
      for(const z of [W.z-2.7,W.z+2.7]){
        pillar(W.x,z,H);
        petal(g,W.x,H+.91,z,.86,8,z>W.z?0xa1d944:0xa4f8ff,1);
      }
      mesh(b=>b.orb(0,0,0,.165,.232,.165,0x8dffff,2),m=>{
        m.visible=!clear(1);
        if(carrying)m.position.set(a.x+.52*sin(a.face),a.y+1.25,a.z-.52*cos(a.face));
        else m.position.set(W.x,H+1.52+.16*sin(2*t),W.z-2.7);
      });
      mesh(b=>{
        b.rod([0,0,0],[0,2.04,0],.09,glaze,.04);
        for(let j=1;j<=4;j++)petal(b,0,j*.36,0,.87-j*.1,4,0x95ce44);
        petal(b,0,1.95,0,1.23,12,0xff8980);
        jewel(b,0,2.41,0,.31,cream);
      },(m,dt)=>{
        m.position.set(W.x,H+.98,W.z+2.7);
        m.scale.setScalar(m.scale.x+((clear(1)?1:drops?.5:.08)-m.scale.x)*(1-exp(-dt*2.1)));
      }).scale.setScalar(clear(1)?1:.08);
      action(W.x,W.z-2.7,'接一捧露水',()=>{carrying='露水';sound.cue('water');message('转身 · 送到绿叶中央')},2,()=>!carrying&&!clear(1));
      action(W.x,W.z+2.7,'浇灌种子',()=>{
        sound.cue('splash');carrying='';
        if(++drops>=need)resolve(1,'睡莲醒了');else message('新芽还缺一捧水');
      },1,()=>!!carrying);
      for(let j=0;j<2;j++){
        const x=E.x+(j?2:-2),z=E.z-1.4;
        pillar(x,z,H);aim[j]=angles[j]*PI/2;
        arc(g,x,H+1.98,z,1.1,.055,gold);
        const q=targets[j]*PI/2;
        jewel(g,x-1.29*sin(q),H+1.98+1.29*cos(q),z,.161,cream);
        mesh(b=>{
          for(let k=0;k<4;k++){
            const p=(u,d)=>[u*cos((k+d)*PI/2),u*sin((k+d)*PI/2),0];
            b.face(p(.07,0),p(.61,.39),p(.94,0),p(.61,-.39),k===1?fire:glaze,k===1?2:1);
          }
          jewel(b,0,.84,.02,.118,gold);
        },(m,dt)=>{
          m.position.set(x,H+1.98,z+.08);
          m.rotation.z=steer(m.rotation.z,aim[j],dt*4.8);
        }).rotation.z=aim[j];
        action(x,z,'转动'+(j?'右':'左')+'花轮',()=>{
          for(let k=0;k<2;k++)if(k===j||j===0){angles[k]=(angles[k]+1)%4;aim[k]+=PI/2}
          if(angles.every((v,k)=>v===targets[k]))resolve(2,'花叶向阳 · 阳光照进树庭');
          else chime(j);
        },3,()=>!clear(2));
      }
      help=left=>left?[carrying?'绿叶在泉眼的另一边':'蓝叶接水，绿叶育种','从水柱下取露，转身浇到另一朵花里']:
        ['把发光的叶尖对准白色花苞','左轮会带动两轮，先调左，再调右'];
    }
    // Kiln • the clay rotates under the hands; every blow shapes a
    // different band. Airflow acts on temperature continuously.
    if(i===1){
      let blows=0,heat=0,fuel=0;
      const shape=2+variation,low=.36+.09*variation,high=low+.29;
      for(const p of [W,E])pillar(p.x,p.z-1.86,H,.81);
      mesh(b=>{
        b.lathe(0,0,0,[[0,.89],[.16,.89],[.17,0]],16,gold);
        b.lathe(0,.15,0,[[0,.33],[.13,.44],[.68,.65],[1.2,.41],[1.29,.29],[1.46,.38],[1.53,.36],[1.53,.27],[1.38,.24]],14,0xc96032);
        for(let k=0;k<12;k++){
          const a=T*k/12;
          b.box(.61*cos(a),.82,.61*sin(a),.085,.26,.17,k%2?cream:glaze,-a);
        }
        band(b,0,1.68,0,.303,.081,gold);
      },m=>{
        const f=clear(1)?1:blows/shape;
        m.position.set(W.x,H+.96,W.z-1.86);m.rotation.y=t*(clear(1)?.29:1.87);m.scale.y=.24+.76*f;
      });
      // Clay pressure is read at the start of a stroke, independent of FPS.
      const phase=()=>.5+.5*sin(t*1.83);
      mesh(b=>jewel(b,0,0,0,.122,cream),m=>{
        m.position.set(W.x-1.36,H+.52+phase()*1.73,W.z-1.86);m.visible=!clear(1);
      });
      for(const [x,f,h,k] of [[W.x-1.36,.34,.34,1.73],[E.x+1.34,low,high-low,2.4]]){
        const z=x<0?W.z-1.86:E.z-1.86;
        g.rod([x,H+.5,z],[x,H+.5+k,z],.051,ink);
        g.rod([x,H+.5+k*f,z],[x,H+.5+k*(f+h),z],.112,0x5dfad2,.112,6,2);
      }
      action(W.x,W.z-1.86,'拍打陶坯',()=>{
        const exact=abs(workStart-.5)<.177;
        blows+=exact?2:1;sound.cue('stone');
        if(blows>=shape)resolve(1,'陶坯成形 · 窑门留下了你的纹样');
        else message(exact?'拍中青段 · 纹样加深':'转盘还在转 · 再拍一次');
      },1,()=>!clear(1));
      g.lathe(E.x,H,E.z-3.75,[[0,1.63],[1.66,1.61],[2.81,.91],[4.55,.62],[4.78,.84]],10,glaze);
      arc(g,E.x,H+1,E.z-2.17,1.03,.17,gold,1,0,PI);
      mesh(b=>{
        for(let j=0;j<9;j++)b.lathe(.63*sin(j),0,.52*cos(j),[[0,.36],[.72,.31],[1.39+.61*cos(j),0]],6,j%2?0xff902f:cream,7);
      },m=>{m.position.set(E.x,H+.79,E.z-1.93);m.scale.y=clear(2)?1.1:.17+heat});
      mesh(b=>jewel(b,0,0,0,.16,cream),m=>m.position.set(E.x+1.34,H+.5+heat*2.4,E.z-1.86));
      for(const d of [-1,1]){
        const x=E.x+2.61*d;
        pillar(x,E.z+1.38,H);
        petal(g,x,H+.95,E.z+1.38,.71,6,d<0?fire:0x6fe0ef,1);
      }
      action(E.x-2.61,E.z+1.38,'鼓风添柴',()=>{fuel=9;sound.cue('wing');message('火在升 · 去蓝色风口合闸')},1,()=>!clear(2));
      action(E.x+2.61,E.z+1.38,'合上风闸',()=>{
        if(workStart>=low&&workStart<=high){resolve(2,'恰到好处 · 釉色透亮');fuel=0}
        else if(workStart>high){fuel=0;message('太热了 · 等它落回青段再合闸')}
        else message('火还小 · 从橙色风口鼓风');
      },3,()=>!clear(2));
      challenge=dt=>{
        if(clear(2)){heat=.5*(low+high);return}
        fuel=max(0,fuel-dt);heat=clamp(heat+(fuel?.112:-.085)*dt);
      };
      assistMotion=q=>workStart=q.x<0?phase():heat;
      feet=()=>a.x< -10&&!clear(1)?'塑形 '+blows+' / '+shape:a.x>10&&!clear(2)?heat<low?'小火':heat>high?'过热':'现在合闸':'';
      help=left=>left?['陶坯会在拍打中长高','亮点进青段再拍，成形更快']:['橙色鼓风，蓝色合闸','鼓风后走到蓝口，等火到青色刻度再按'];
    }
    // Ice • a movable lens is stopped at each etched grid junction.
    // The eastern floor has inertia. The order is shown on the ice itself.
    if(i===2){
      const step=1.72,tx=variation%2?1:-1,tz=variation>=2?1:-1;
      let ix=clear(1)?tx:0,iz=clear(1)?tz:0,crossed=0;
      const stones=[[0,-3.14],[3.43,0],[0,3.14],[-2.79,0]];
      for(let j=-1;j<=1;j++)for(const d of [-1,1]){
        const x=W.x+j*step,z=W.z+j*step;
        g.box(x,H+.034,W.z,.039,.061,4.63,cream,0,1);
        g.box(W.x,H+.036,z,4.63,.065,.042,gold,0,1);
        crystal(g,W.x+4.54*d,H,W.z+j*1.19,1.41+.62*sin(j),.42);
      }
      band(g,W.x+tx*step,H+.082,W.z+tz*step,.76,.12,fire,2);
      const gem=mesh(b=>{
        crystal(b,0,0,0,2.02,.58,0x84cae7);
        b.lathe(0,.11,0,[[-.09,.73],[.06,.72],[.16,.54]],8,gold,1);
        jewel(b,0,.81,.06,.47);
      },(m,dt)=>{
        const gain=1-exp(-dt*9);
        m.position.x=mix(m.position.x,W.x+step*ix,gain);
        m.position.z=mix(m.position.z,W.z+step*iz,gain);
      });
      gem.position.set(W.x+step*ix,H,W.z+step*iz);
      const onIce={x:gem.position.x,z:gem.position.z,word:'推移冰晶',kind:1,r:1.88,span:.51,test:()=>!clear(1),finish(){
        const dx=onIce.x-a.x,dz=onIce.z-a.z;
        const x=ix+(abs(dx)>abs(dz)?Math.sign(dx):0),z=iz+(abs(dx)<=abs(dz)?Math.sign(dz):0);
        if(max(abs(x),abs(z))>1){message('碰到边了 · 绕到冰晶另一面');return}
        ix=x;iz=z;onIce.x=W.x+step*ix;onIce.z=W.z+step*iz;
        sound.cue('stone');
        if(ix===tx&&iz===tz)resolve(1,'冰晶归位 · 脚下有回音');
      }};
      actions.push(onIce);
      blocking=(x,z)=>hypot(x-onIce.x,z-onIce.z)<.84;
      for(const [j,[x,z]] of stones.entries()){
        band(g,E.x+x,H+.065,z,1.05,.13,glaze);
        for(let k=0;k<=j;k++)g.box(E.x+x-.17*j+.34*k,H+.071,z,.18,.056,.18,cream,PI/4,2);
      }
      const next=()=>stones[(crossed+variation)%4];
      mesh(b=>{
        band(b,0,.082,0,.93,.081,fire,2);
        for(let j=0;j<6;j++)jewel(b,.88*cos(j*T/6),.3,.88*sin(j*T/6),.063,cream);
      },m=>{m.visible=!clear(2);const [u,v]=next();m.position.set(E.x+u,H,v);m.rotation.y=t});
      challenge=()=>{
        const [u,v]=next();
        if(!a.air&&!clear(2)&&dist(E.x+u,v)<.96){
          if(++crossed===4)resolve(2,'雪下的四枚足印全亮了');
          else chime(crossed-1);
        }
      };
      feet=()=>a.x>10&&!clear(2)?'滑过亮圈 · '+crossed+' / 4':'';
      help=l=>l?['蓝色圆座还空着','从侧面推一格，再绕到另一面，把冰晶推上圆座']:
        ['看冰上的光','依次滑过亮圈，提前松手会继续滑一小段'];
    }
    if(i===3){
      // A pocket of air below the old lake. The fish wait if they lose
      // sight of their guide. Fast turns and running will stretch the shoal.
      let shoal=false,fx=W.x,fz=W.z-3.41,answer=0,beatAt=0,cursor=0,shine=0,pulse=-1;
      const order=[[2,0,1],[0,2,0,1],[1,2,1,0],[2,0,1,0,2]][variation];
      const coral=(b,x,z,k,c)=>{
        for(let j=0;j<8;j++){
          const u=cos(j*2.4),v=sin(j*2.4),p=[x+.56*u,H+.64*k,z+.56*v];
          b.rod([x,H,z],p,.123,c,.081,5,8);
          for(let n=-1;n<=1;n++){
            const q=[p[0]+n*.24,H+(1+.34*cos(j+n))*k,p[2]+.35*v];
            b.rod(p,q,.079,c,.035,5,8);
            b.orb(...q,.089,.109,.089,cream,2,4);
          }
        }
      };
      coral(g,W.x,W.z-3.41,1.15,0x73dcdb);
      coral(g,W.x,W.z+3.41,1.22,0xed6886);
      band(g,W.x,H+.049,W.z+3.41,1.37,.085,fire,2);
      action(W.x,W.z-3.41,'招呼小银鱼',()=>{shoal=true;chime(1);message('慢慢走 · 护送它们到粉珊瑚')},2,()=>!shoal&&!clear(1));
      mesh(b=>{
        for(let j=0;j<12;j++){
          const x=.73*sin(j*2.4),z=.61*cos(j*2.4),y=.47*cos(j);
          b.orb(x,y,z,.116,.134,.32,j%3?0x83ecff:gold,8,6);
          b.orb(x+.096,y,z-.146,.028,.028,.028,ink,8,4);
          b.face([x,y,z+.19],[x,y-.19,z+.44],[x,y+.19,z+.44],null,fire,8);
        }
      },m=>{
        m.position.set(fx,H+1.12+.14*sin(t),clear(1)?W.z+3.41:fz);
        m.rotation.y=shoal?atan2(fx-a.x,fz-a.z):t;
      });
      for(let j=0;j<3;j++){
        const x=E.x+2.98*(j-1),z=E.z-1.94;
        pillar(x,z,H);
        arc(g,x,H+1.58,z,.63,.06,gold,1,0,PI*1.87);
        for(let k=0;k<=j;k++)jewel(g,x+.32*(k-j/2),H+1.55,z,.114,[0x7cffdf,cream,fire][j]);
        mesh(b=>arc(b,x,H+1.58,z,.8,.058,cream,2),m=>m.visible=shine>t&&pulse===j);
        action(x,z,'回应 · '+['一音','二音','三音'][j],()=>{
          pulse=j;shine=t+.55;chime(j);
          if(order[answer]!==j){answer=0;message('再试一次 · 大海螺可以重听')}
          else if(++answer===order.length)resolve(2,'湖底传来了回答');
        },3,()=>!clear(2)&&cursor===order.length&&!beatAt,1.82);
      }
      pillar(E.x,E.z+2.56,H);
      for(let j=0;j<9;j++)g.orb(E.x+.17*cos(j),H+1.13+j*.056,E.z+2.56+.17*sin(j),.45-.038*j,.18,.45-.038*j,cream,1);
      action(E.x,E.z+2.56,'听海螺',()=>{cursor=answer=0;beatAt=t+.18;orbit(0,.12,5.68)},2,()=>!clear(2)&&!beatAt);
      challenge=dt=>{
        if(shoal&&!clear(1)){
          const d=dist(fx,fz);
          if(d<5.72){
            const u=min(1,2.9*dt/max(.01,d));
            fx=mix(fx,a.x,u);fz=mix(fz,a.z,u);
            if(hypot(fx-W.x,fz-W.z-3.41)<1.45)resolve(1,'鱼群安家 · 粉珊瑚在发光');
          }
        }
        if(beatAt&&t>=beatAt){
          pulse=order[cursor++];shine=t+.67;chime(pulse);
          beatAt=cursor<order.length?t+.98:0;
        }
      };
      feet=()=>a.x>8&&cursor&&!clear(2)?order.slice(0,cursor).map(n=>'一二三'[n]).join(' · ')+'　'+answer+'/'+order.length:
        shoal&&!clear(1)?dist(fx,fz)>5.7?'鱼群掉队了 · 回头找它们':'带到粉珊瑚':'';
      help=l=>l?['在蓝珊瑚里寻找迷路的小鱼','招呼它们，慢慢走向另一头的粉珊瑚']:
        ['找高台上的大海螺','听完走到三座贝钟前，按晶石数目回应'];
    }
    if(i===4){
      // Lens and epicycle independently snap to a star on the meridian.
      // The upper route only responds when feet leave the wind dais.
      const target=[1+variation,(3+variation)%6],turns=clear(1)?target.slice():[0,0];
      let feathers=0;
      for(const d of [-1,1]){
        const j=d===-1?0:1,x=W.x+1.96*d,z=W.z+1.37;
        pillar(x,z,H);
        jewel(g,x,H+1.32,z,.17,j?fire:cream);
        action(x,z,j?'转外环':'转内环',()=>{
          turns[j]=(turns[j]+1)%6;chime(j);
          if(turns.every((v,u)=>target[u]===v))resolve(1,'双星归位 · 天穹打开了');
        },3,()=>!clear(1));
        const r=j?2.86:1.63,at=target[j]*T/6;
        jewel(g,W.x-r*sin(at),H+3.56+r*cos(at),W.z-3.27,.28,j?fire:cream);
        mesh(b=>{
          arc(b,0,0,0,r,.049,j?gold:cream);
          arc(b,0,r,0,.43,.073,j?fire:cream,2);
          for(let k=1;k<6;k++){
            const u=k*T/6;
            b.rod([r*sin(u),r*cos(u),0],[(r-.22)*sin(u),(r-.22)*cos(u),0],.04,gold);
          }
        },(m,dt)=>{
          m.position.set(W.x,H+3.56,W.z-3.22);
          m.rotation.z=steer(m.rotation.z,turns[j]*T/6,dt*3.18);
        });
      }
      const vents=[[0,-2.96],[2.92,1.32],[-2.92,1.32]];
      for(const [j,[u,v]] of vents.entries()){
        const x=E.x+u,z=E.z+v;
        band(g,x,H+.042,z,1.03,.11,gold);
        for(let k=0;k<6;k++){
          const q=T*k/6,p=(r,a,h)=>[x+r*cos(a),H+h,z+r*sin(a)];
          g.face(p(.13,q,.05),p(.88,q,.05),p(.63,q+.98,.05),null,cream,1);
          lights.face(p(.83,q,.05),p(.98,q+.36,.05),p(.45,q+1,3.5),p(.39,q+.6,3.48),cream,5);
        }
      }
      function active(){return vents[(variation+feathers)%3]}
      mesh(b=>{
        band(b,0,0,0,.79,.084,fire,2);
        for(let j=0;j<8;j++)b.rod([.18,j*.2,0],[.45-.034*j,j*.2+.23,.05],.071,cream,.018,5,2);
      },m=>{
        const [u,v]=active();
        m.position.set(E.x+u,H+1.82+.19*sin(t*3),E.z+v);
        m.rotation.y=t*1.8;m.visible=!clear(2);
      });
      challenge=()=>{
        const [u,v]=active();
        const near=dist(E.x+u,E.z+v)<1.14;
        gust=near&&!clear(2);
        if(gust&&a.y>H+1.97&&a.air){
          if(++feathers===3)resolve(2,'风羽集齐 · 星桥的风起了');
          else chime(feathers);
        }
      };
      feet=()=>!clear(2)&&a.x>12?(gust?'跳跃 · 乘风':'寻找风羽')+'　'+feathers+'/3':'';
      help=l=>l?['看两个星环上的小圆圈','转动两个座台，把圆圈套在同色星星外']:
        ['亮羽会挑出一股上升气流','站到金羽正下方，点跳跃'];
      for(let j=0;j<30;j++){
        const x=-30+2*j,y=10+5*sin(.73*j),z=-27+3*sin(j);
        g.rod([x,y,z],[x+2,10+5*sin(.73*(j+1)),-27+3*sin(j+1)],.023,cream,.026,4,2);
        jewel(g,x,y,z,.13,cream);
      }
    }
    // Local wildlife leads to an optional, off-axis resting place. A
    // different route is remembered at each site even after the bridge opens.
    const refuge=[W,E,E,W,E][i],X=refuge.x+(refuge===W?-3.83:3.83),Z=refuge.z+.11;
    g.lathe(X,refuge.h,Z,[[0,.65],[.34,.69],[.47,.54],[.41,0]],8,glaze);
    petal(g,X,refuge.h+.4,Z,.62,7,fire,1);
    // A short detour, never required for the main ending. Lead a local
    // creature back to its perch. Every rescued voice returns in the coda.
    const perch={x:refuge.x+(refuge===E?-1.17:1.17),z:refuge.z+13.1,h:refuge.h+[1.4,-.93,1.04,1.12,-1.8][i]};
    terrace(perch,3.72);path(perch,false,refuge);
    const {x:px,z:pz,h:ph}=perch;
    for(const d of [-1,1]){
      const x=px+d*2.47,z=pz+1.08;
      if(i===0){
        tree(x,ph,z,4.91,0xb7de39);
        for(let j=0;j<6;j++)petal(g,x+.29*sin(j),ph,z+j*.23,.41,6,fire);
      }else if(i===1){
        for(let j=0;j<4;j++){
          const u=x+.52*cos(j*1.64),v=z+.62*sin(j*1.64),h=.61+.41*seed();
          g.lathe(u,ph,v,[[0,.19],[h,.44],[h+.29,.29],[h+.38,.24],[h+.51,.33]],8,j%2?rock:glaze);
          band(g,u,ph+h,v,.44,.024,gold,1,12);
        }
      }else if(i===2){
        for(let j=0;j<6;j++)crystal(g,x+.52*sin(j),ph,z+.83*cos(j),1.74+sin(j),.37,j%2?0x4cb5cd:0xa9e0ff);
      }else if(i===3){
        for(let j=0;j<7;j++)flower(g,x+.58*sin(j),ph,z+.58*cos(j),1.74+seed(),seed);
      }else{
        column(g,x,ph,z,3.15,.63);g.rod([x,ph+3.56,z],[px,ph+5.1,pz+2.24],.025,gold);
      }
    }
    pillar(px,pz+.43,ph,.71);
    petal(g,px,ph+.96,pz+.43,.91,13,fire,1);
    const memory=['苔灯小径','赤陶小匠','从云中来的雪','银鳞摇篮曲','风筝的故乡'][i];
    action(px,pz+.43,()=>has(16)?'重听 · '+memory:has(8)?'送'+pet+'回家':'查看空巢',()=>{
      if(!has(8)){message('回桥的另一头，沿外侧找'+pet);return}
      if(!has(16))commit(16,memory+' · 归风曲多了一道和声');
      else{chime(3);message(memory)}
      secret=0;
    },2);
    let petX=has(16)?px:X,petY=has(16)?ph+1.58:H+1.21,petZ=has(16)?pz+.43:Z;
    function wing(b,size,c){
      const p=(x,y,z)=>[size*x,size*y,size*z];
      b.orb(0,0,0,.14*size,.133*size,.47*size,c,9);
      for(const d of [-1,1]){
        const bird=i!==3;
        b.face(p(0,0,-.41),p(d*.45,.06,-.5),p(d*(bird?1.06:.37),.26,.13),p(0,0,.31),c,9);
        b.face(p(0,0,.17),p(d*(bird?.66:.26),.11,.5),p(d*.38,.24,.71),p(0,0,.44),gold,9);
        b.orb(...p(.11*d,0,-.24),size*.042,.044*size,.053*size,ink,9,5);
        if(bird)b.rod(p(0,.08,-.19),p(d*.23,.21,-.51),size*.023,cream,size*.012,4,9);
      }
    }
    mesh(b=>wing(b,.51,cream),(m,dt)=>{
      const u=t*1.39,k=1-exp(-dt*3.1);
      const x=has(16)?px+.45*sin(u):has(8)?a.x+1.09*cos(a.face):X;
      const z=has(16)?pz+.43+.33*cos(u):has(8)?a.z+1.09*sin(a.face):Z;
      const y=has(16)?ph+1.68+1.8*sin(PI*clamp(secret)):has(8)?a.y+1.74:H+1.15;
      petX=mix(petX,x,k);petY=mix(petY,y,k);petZ=mix(petZ,z,k);
      m.position.set(petX,petY+.17*sin(t*3),petZ);
      m.rotation.y=has(16)?u-PI/2:has(8)?-a.face:2.86+.49*sin(t);
    });
    secret=has(8)?1:0;
    action(X,Z,'轻唤'+pet,()=>{commit(8,pet+'跟来了 · 沿旁边的小桥找到巢');secret=0},2,()=>!has(8));
    for(let j=0;j<2;j++)mesh(b=>{
      for(let k=0;k<(i===3?11:4);k++){
        // A single wing object or a loose school sharing an orbit.
        if(!k)wing(b,i===3?.63:1.16,j?fire:cream);
        else{
          const x=k*.58,y=sin(k*3),z=cos(k)*1.2;
          b.orb(x,y,z,.126,.079,.24,k%2?fire:cream,8,5);
          b.face([x,y,z+.11],[x-.17,y+.13,z+.39],[x+.17,y-.09,z+.38],null,gold,8);
        }
      }
    },m=>{
      const h=t*(.29+j*.107)+j*PI;
      m.position.set(9.2*cos(h),4.4+1.23*cos(h*2)+light*1.4,-4.5+7.64*sin(h));
      m.rotation.set(.21*sin(2*h),PI-h,-.16*cos(h));
    });
    for(const [j,p] of [W,E].entries()){
      mesh(b=>{
        b.rod([p.x,p.h+1.28,p.z],[0,5,-18],.039,j?fire:cream,.068,6,6);
        jewel(b,p.x,p.h+1.63,p.z,.27,fire);
      },m=>m.visible=clear(1<<j));
    }
    pillar(0,-18,top,.78);
    for(let j=0;j<6;j++){
      const u=T*j/6,x=4.36*sin(u),z=-18+4.36*cos(u);
      g.box(x,top+.025,z,.87,.053,.87,glaze,u+PI/4);
      const alive=j?(purse[gates[j-1].id+'Seal']&4):purse.tideSeals&32;
      if(alive||i===j-1)band(g,x,top+.076,z,.45,.046,cream,2,14);
    }
    mesh(b=>{
      jewel(b,0,0,0,.27,fire);arc(b,0,0,0,.57,.052,gold);
    },m=>{
      m.position.set(0,top+1.69+.19*sin(2.24*t)+light*.72,-18);m.rotation.y=t*.74;
    });
    let finale=0,beat=0;
    const friends=gates.filter(q=>purse[q.id+'Seal']&16);
    const voices=friends.length+Number(!!(purse.tideSeals&128));
    function sing(){
      finale=t+.12;beat=0;orbit(0,-.21,6.72);
      if(!purse.lastChord)exchange({},{lastChord:1});
      message('六境归风 · 谢谢你走到这里');
    }
    if(i===4){
      mesh(b=>{
        for(let j=0;j<6;j++){
          const q=T*j/6;
          emblem(b,j,5.32*sin(q),5.32*cos(q),0,.87,j?atlas[j-1][2]:0x5feae5);
        }
        arc(b,0,0,0,5.32,.047,gold);
      },m=>{m.visible=!!(purse.lastChord||finale);m.position.set(0,top+6.54,-20.6);m.rotation.z=t*.19});
      mesh(b=>{
        for(let j=0;j<120;j++){
          const q=j*T/120,r=6.8+seed()*4;
          b.rod([r*sin(q),r*cos(q),0],[(r+.24)*sin(q),(r+.24)*cos(q),0],.046,j%2?gold:cream,.013,4,7);
        }
        for(let j=0;j<voices;j++){
          const v=j*T/voices;
          emblem(b,j,3.8*cos(v),3.8*sin(v),.06,.49,cream);
        }
      },m=>{m.visible=!!finale;m.position.set(0,top+6.54,-20.54);m.rotation.z=-t*.36;m.scale.setScalar(.89+.13*cos(t*7.4))});

    }
    action(0,-18,()=>!won()?'唤醒'+title:fresh&&purse[date]!==day?'收下回响':i===4&&all()?'奏响归风':'聆听余音',()=>{
      if(!won())commit(4,'印记入手 · '+prize,{[date]:day,[number]:1});
      else if(fresh&&purse[date]!==day){
        exchange({coins:5},{[date]:day,[number]:index+1});message('回响 '+(index+1)+' · 5 风币');chime(3);
      }else if(i===4&&all())sing();
      else{
        const lost=gates.filter(q=>!(purse[q.id+'Seal']&4)).map(q=>q.title);
        if(!(purse.tideSeals&32))lost.unshift('月潮遗迹');
        message(lost.length?'还在等你 · '+lost[0]:'去云上观星台合奏');chime(3);
      }
    },2,()=>lit()&&!finale,2.13,.98);
    action(0,17.83,'原路返回',exit,0,()=>a.z>17.18,2.41,0);
    action(0,-4.72,'查看断桥',()=>message(!clear(1)?'回圆台，沿左边灯火走':'回圆台，沿右边灯火走'),0,()=>!lit(),1.36,0);
    object(stage,g.geometry(),base);
    if(lights.count())object(stage,lights.geometry(),fog);
    let workStart=0;
    function exit(){stopTrip();hud();message('回到了'+title+'门前')}
    function stop(){
      if(finished)return;finished=true;
      scene.add(traveller.mesh,traveller.contact);
      stage.traverse(m=>m.geometry?.dispose());base.dispose();fog.dispose();
      orbit(...back);names.forEach((k,j)=>el(k).lastChild.nodeValue=captions[j]);
      sound.tideSong();el('goal').hidden=true;traveller.pose(s,.06);
    }
    function hint(){
      if(t-hintAt>14)assist=0;hintAt=t;
      const left=a.x< -7||a.x<7&&!clear(1);
      if(has(8)&&!has(16)&&dist(px,pz)<15)return message('带'+pet+'沿小桥走到尽头，靠近花形的巢');
      const tips=lit()?won()&&purse[date]===day?
        [!has(8)?'在'+(X<0?'左':'右')+'侧台沿还有一只'+pet:'下一游戏日再来试试变奏',
         all()?'回到云上观星台，奏响六境归风':'六境都有印记，云上听齐最后一曲']:
        ['回到圆台，沿升起的金桥前进','在拱门下的石座前伸手']:
        abs(a.x)<7?['圆台左右都有一条路，走哪边都行',clear(1)?'去右侧，向亮着的光走':'去左侧，向亮着的光走']:
        clear(left?1:2)?['这一侧完成了，回圆台走对面']:help(left);
      message(tips[min(assist++,tips.length-1)]);
    }
    function drive(dt,dx,dz){
      t+=dt;a.time+=dt;challenge(dt);
      if(lit())opening=min(1,opening+.46*dt);
      if(won())light=min(1,light+dt*.4);
      if(has(8))secret=min(1,secret+dt*.43);
      if(finale&&t>=finale){
        sound.cue('wing');chime([0,1,2,1,2,0,1,2,3][beat++]);
        if(beat===9){finale=0;message('风铃群岛 · 归航　　旅途还可以继续')}
        else finale+=.86;
      }
      if(work){
        const w=work;
        if(w.walk>.012){
          const v=min(dt*2.86,w.walk),x=a.x+v*sin(a.face),z=a.z-v*cos(a.face);
          if(walkable(x,z)&&!blocking(x,z)){
            a.x=x;a.z=z;a.y=floorAt(x,z);a.motion=.71;a.phase+=v*2.6;w.walk-=v;return;
          }
          w.walk=0;
        }
        w.time+=dt;a.motion*=exp(-dt*17);
        if(w.time>=w.q.span){work=null;w.q.finish()}
        return;
      }
      const d=cameraState()[0]+atan2(dx,dz),mag=min(1,hypot(dx,dz)),v=(carrying?3.21:fast()?6.44:4.42)*mag;
      const x=a.x,z=a.z,ice=i===2&&x>7&&abs(z)<5;
      slideX=mix(slideX,sin(d)*v,ice?1-exp(-dt*3.82):1);
      slideZ=mix(slideZ,-cos(d)*v,ice?1-exp(-dt*3.82):1);
      const nx=x+dt*slideX,nz=z+dt*slideZ;
      if(walkable(nx,z)&&!blocking(nx,z))a.x=nx;
      if(walkable(a.x,nz)&&!blocking(a.x,nz))a.z=nz;
      const ground=floorAt(a.x,a.z),ds=hypot(a.x-x,a.z-z),prev=floor(a.phase/PI);
      if(mag>.02)a.face=steer(a.face,d,dt*10);
      a.motion=mix(a.motion,min(1,ds/(dt*3.68)),1-exp(-dt*18));
      if(!a.air){
        if(ds>.001)a.phase+=ds*(ice?1.22:2.86);
        if(prev!==floor(a.phase/PI))sound.cue(i===0?'grass':'stone');
        a.y=ground;
      }else{
        a.y+=(a.vy-=dt*17)*dt;
        if(a.y<=ground){
          a.air=false;a.vy=0;a.y=ground;a.land=1;a.landingAt=a.time;sound.cue('stone');
        }
      }
      a.land=max(0,a.land-4*dt);
    }
    function show(){
      const q=nearest(),word=q&&(typeof q.word==='function'?q.word():q.word);
      for(const k of ['heading','rest','energy','extra','tickets','bite'])el(k).hidden=true;
      el('action').hidden=!word;
      if(word)label('action',word);
      const info=finale?'归风  ·  '+beat+' / 9':feet()||(t<4.2?title+(fresh?' · 变奏':''):abs(a.x)<5&&abs(a.z)<5&&!lit()?(clear(1)?'向右 →':clear(2)?'← 向左':'← 两条路任选 →'):'');
      el('goal').hidden=!info;
      if(info)label('goal',info);
      el('jump').hidden=!!(work||carrying);el('run').hidden=false;
      label('jumpLabel','跳跃');label('runLabel','疾跑');
      actionLabel('jump','跳跃');actionLabel('run','疾跑');
    }
    // Call once per musical phrase, scheduled on the same Web Audio clock
    // as the outdoor score. A distinct meter, voicing and response per ruin.
    const root=[164.81,110,196,130.81,146.83][i],tempo=[.39,.305,.52,.57,.35][i];
    const themes=[
      [[0,2,4,3],[1,3,6],[4,3,1,2],[1,0]],
      [[0,0,3,2],[4,2,1,0],[0,2,3],[4,3,0]],
      [[4,6,8],[7,6],[3,4,6],[4,2,1]],
      [[2,0,1],[3,2,4],[5,4,2],[3,1,0]],
      [[0,2,4,6],[5,3,7],[6,4,3,2],[3,1,0]]
    ];
    function music(play,pan,bus,now,j){
      if(j<0){
        const out=pan(bus,clamp((W.x-a.x)*.042+.53,-.91,.91));
        if(i===0){play(893,1893,.067,.28,0,out);play(1620,1200,.054,.53,.24,out)}
        if(i===1){play(150,56,.084,.41,0,out,true);play(783,720,.026,.51,.08,out)}
        if(i===2)play(1190,1140,.04,3.1,0,out);
        if(i===3){play(173,328,.085,2.6,0,out);play(238,114,.067,3.18,1.15,out)}
        if(i===4)play(990,656,.04,4.8,0,out,true);
        return now+2.84+sin(t)+i*.39;
      }
      const scale=[1,1.125,1.25,1.5,1.667,2,2.25,2.5,3],bar=j%4;
      const notes=themes[i][bar],low=root*[1,.75,.8333,.75][bar],time=tempo*(finale?.89:1);
      play(low,low*.999,.114,4.31,0,bus);
      play(low*1.5,low*1.498,.061,3.7,time,bus);
      notes.forEach((n,k)=>{
        const u=time*[0,i===1?1:2,3.48,5][k],f=root*scale[n]*2,out=pan(bus,.42*sin(k+j));
        play(f,f*.999,.118,i===1?1.53:3.63,u,out);
        play(f*2,f*2.006,i===2?.062:.028,1.68,u,out);
        play(f,f,.027,2.08,u+.28,out);
        if(finale&&k<voices)play(f*1.25,f*1.25,.039,2.25,u+.26,out);
        if(clear(1)&&k%2===0)play(f*.5,f*.498,.041,2.75,u+.08,out);
        if(clear(2))play(f*1.5,f*1.498,.023,2.01,u+.17,out);
      });
      return now+6*time;
    }
    function draw(dt){
      el('notice').hidden=fade(dt)<=0;
      for(let j=0,n=Math.ceil(dt*90);j<n;j++)move(dt/n);
      for(const fn of updates)fn(dt);
      const [yaw,pitch,zoom]=cameraState(),dx=-sin(yaw)*cos(pitch),dz=cos(yaw)*cos(pitch);
      let d=zoom;
      for(let k=.31;k<d;k+=.18){
        const u=a.x+k*dx,v=a.z+k*dz,h=a.y+1.46+k*sin(pitch);
        if(h<(floorAt(u,v)??-1)+.26||solids.some(([x,z,w,y])=>h<y&&hypot(u-x,v-z)<w)){
          d=max(.63,k-.24);break;
        }
      }
      camera.position.set(a.x+d*dx,a.y+1.58+d*sin(pitch),a.z+d*dz);
      camera.lookAt(a.x+.72*sin(yaw),a.y+1.24,a.z-.72*cos(yaw));
      a.vaultPose=work?work.q.kind:carrying?2:0;a.vaultReach=work?sin(PI*work.time/work.q.span):1;
      traveller.pose(a,dt);sound.tideSong(a,won(),music);show();
      const {uTime,heroPos,wakeDir}=uniforms,old=[uTime.value,heroPos.value,wakeDir.value];
      hot.y=.58*light;uTime.value=a.time;heroPos.value=traveller.mesh.position;wakeDir.value=hot;
      try{renderer.render(stage,camera)}finally{[uTime.value,heroPos.value,wakeDir.value]=old}
    }
    launch({id:-15,sanctum:true,a,act,show,stop,exit,drive,draw,hint,get timed(){return !!(work||a.air||a.motion>.1||finale)},
      jump(){if(!(work||carrying||a.air)){a.air=true;a.vy=gust?10.45:5.83}return true}});
    names.forEach((k,j)=>el(k).lastChild.nodeValue=j?'线索':'返回');
    traveller.mesh.visible=true;sound.mute();stage.add(traveller.mesh,traveller.contact);
    orbit(0,.15,5.43);show();
  }
  return {enter,gate};
};
