// Windvale vault kit. Rooms share a survey in local metres, with the sea
// and its clocks held outside. Static walls, animated objects and effects
// have separate lifetimes. Colours are display-space paints.
const moonVault=(()=>{
  const basalt=0x233752,rock=0x405369,jade=0x168787,green=0x376269,ivory=0xd3ccaf,
    gold=0xe6ab56,copper=0x995639,light=0x60ffeb,honey=0xffc467;
  const arc=(g,x,y,z,r,w,c,k=1,start=0,end=TAU,n=36)=>{
    const p=i=>[x+r*cos(mix(start,end,i/n)),y+r*sin(mix(start,end,i/n)),z];
    for(let i=0;i<n;i++)g.rod(p(i),p(i+1),w,c,w,5,k);
  };
  function band(g,x,y,z,r,w,c,k=1,n=32){
    const p=(i,d)=>[x+(r+d)*cos(TAU*i/n),y,z+(r+d)*sin(TAU*i/n)];
    for(let j=0;j<n;j++)g.face(p(j,w),p(j+1,w),p(j+1,-w),p(j,-w),c,k);
  }
  function jewel(g,x,y,z,r,c=light){
    g.lathe(x,y,z,[[-1.55*r,0],[-.07*r,r],[.24*r,r],[1.44*r,0]],6,c,2);
    g.lathe(x,y,z,[[-.043,r*1.06],[.04,r*1.06]],6,gold,1);
  }
  function votive(g,x,y,z,r=1){
    const rows=[[-.16,.38],[.08,.35],[.19,.2],[.55,.12],[.77,.36],[.85,.37],[.85,0]];
    g.lathe(x,y,z,rows.map(([a,b])=>[a*r,b*r]),8,green);
    g.lathe(x,y,z,[[.78*r,.375*r],[.83*r,.375*r]],8,gold,1);
    g.orb(x,y+1.04*r,z,.19*r,.29*r,.19*r,honey,2,6);
    for(let i=0;i<6;i++){
      const a=i*PI/3,p=(k,h,d=0)=>[x+r*k*cos(a+d),y+r*h,z+r*k*sin(a+d)];
      g.face(p(.12,.82),p(.33,1.03,-.43),p(.38,1.25),p(.33,1.03,.43),i%2?copper:gold,1);
    }
  }
  function arch(g,x,z,w,h,c){
    for(const d of [-1,1]){
      const X=x+d*(w+.47);
      g.lathe(X,0,z,[[-1,.92],[.24,.94],[.46,.61],[h-.4,.54],[h-.25,.82],[h+.18,.81],[h+.2,0]],8,c);
      for(const v of [.36,.6,h-.34,h])g.lathe(X,v,z,[[0,v>h-1?.84:.69],[.095,v>h-1?.84:.69]],8,gold,1);
      for(let j=0;j<5;j++)g.box(X,.89+j*.52,z+.57,.22,.22,.09,j===2?light:gold,0,j===2?2:1);
    }
    const p=(a,r,d)=>[x+r*cos(a),h+r*sin(a),z+d];
    for(let i=0;i<18;i++){
      const a=i*PI/18,b=a+.173,base=tint(c,.83+.19*sin(i*45));
      for(const d of [-.63,.63])g.face(p(a,w,d),p(a,w+1,d),p(b,w+1,d),p(b,w,d),base);
      g.face(p(a,w,-.63),p(a,w,.63),p(b,w,.63),p(b,w,-.63),green);
      g.face(p(a,w+1,-.63),p(a,w+1,.63),p(b,w+1,.63),p(b,w+1,-.63),base);
      if(i%3===0)g.rod(p(a+.083,w+.16,.66),p(a+.083,w+.84,.66),.074,gold,.05,5,1);
    }
    for(const r of [w+.09,w+.94])arc(g,x,h,z+.66,r,.056,gold,1,0,PI,22);
    jewel(g,x,h+w+.33,z+.77,.343);
  }
  function flower(g,x,y,z,r,seed){
    for(let i=0;i<9;i++){
      const a=i*2.4,k=r*(.6+.4*seed()),p=(l,h,d)=>[x+k*l*cos(a+d),y+k*h,z+k*l*sin(a+d)];
      g.face(p(.04,0,0),p(.44,.24,-.42),p(.88,.47+seed()*.62,0),p(.49,.22,.43),i%2?jade:0x48ae92,8);
    }
    for(let i=0;i<3;i++){
      const u=x+(seed()-.5)*r,v=z+(seed()-.5)*r,h=y+r*(.54+.86*seed());
      g.rod([x,y,z],[u,h,v],.017,green,.01,4,8);
      g.lathe(u,h,v,[[-.1,0],[0,.076],[.09,0]],4,i?0x8fffe7:0xffad7e,2);
    }
  }
  function construct(stage,solids){
    const paint=material('lucent'),mist=material('lucent',{transparent:true,depthWrite:false,forceSinglePass:true});
    function mesh(fn,glass=false){
      const g=batch();fn(g);
      const m=object(stage,g.geometry(),glass?mist:paint);
      return m;
    }
    const r=sequence(29451);
    mesh(g=>{
      // Broken basalt ribs run up to a real oculus. The bright cap is
      // behind the cornice, seen through the aperture from below.
      const count=48;
      for(let j=0;j<count;j++){
        const a=TAU*j/count,b=a+TAU/count;
        const p=(t,k,h)=>[k*1.12*cos(t),h,-4+k*sin(t)*(sin(t)>.84&&h<10?1.85:1)];
        for(const [lo,hi,u,v] of [[-5,9,29,27],[9,15,27,18],[15,20,18,7],[20,23,7,7],[23,24,7,0]]){
          g.face(p(a,u,lo),p(b,u,lo),p(b,v,hi),p(a,v,hi),hi===24?0xb4f8ff:tint(basalt,.68+.41*r()),hi===24?2:0);
        }
        const x=27*cos(a),z=-4+24*sin(a),h=7+9*r(),w=2.1+r()*1.65;
        if(z<12||abs(x)>8)g.lathe(x,-3,z,[[0,w*1.43],[h*.59,w],[h,.61*w],[h+.69,0]],7,tint(rock,.48+.44*r()));
        for(let i=0;i<3;i++){
          const d=8+11*r(),X=d*cos(a),Z=-4+d*sin(a);
          g.rod([X,20,Z],[X,10+r()*7,Z],.23+r(),basalt,.014,5);
        }
      }
      for(const d of [-1,1]){
        g.box(d*5.45,4.1,24,1.5,11,24,basalt);
        g.box(d*13.6,6,13,21,16,2,basalt);
        for(let j=0;j<10;j++){
          const z=14.3+2.13*j;
          g.lathe(4.77*d,0,z,[[-1,1.44],[3.9,.8+r()*.54],[10.4,.73]],6,tint(rock,.56+r()*.33));
        }
      }
      g.box(0,4,34.6,13,11,2,rock);g.box(0,10,24,12,1,24,basalt);
      g.box(0,12,13,7,8,2,basalt);
      for(const z of [32,26,19,13])arch(g,0,z,2.78,4,z===13?ivory:green);
      for(const d of [-1,1])for(let i=0;i<9;i++){
        const z=13.44+2.25*i;
        g.box(d*3.43,.11,z,.29,.28,2.18,green);
        if(i%2)continue;
        g.rod([2.8*d,9,z],[2.8*d,4.69,z],.022,gold);
        jewel(g,2.8*d,4.54,z,.116,honey);
      }
      // A sunken plaza framed by the processional path and transepts.
      const paving=(x,z,w,d)=>{
        g.box(x,-1.48,z,w,2.82,d,basalt);
        const u=Math.ceil(w/1.6),v=Math.ceil(d/1.75);
        for(let i=0;i<u;i++)for(let j=0;j<v;j++)
          g.box(x-w*.5+(i+.5)*w/u,-.097,z-d*.5+(j+.5)*d/v,w/u-.022,.194,d/v-.022,tint(0x667887,.72+.31*r()));
      };
      paving(0,22,7.2,24);paving(0,8,5,4);paving(0,0,12,12);
      paving(0,-8,5,4);paving(0,-14,12,8);
      for(const d of [-1,1]){
        paving(d*9,0,6,4.6);paving(d*16,0,8,14);
        for(const e of [-1,1]){
          const x=d*9,z=e*7;
          arch(g,x,z,2.27,7.1,rock);
          for(const f of [-1,1]){
            const X=x+f*2.74;
            g.lathe(X,0,z,[[-4,1.45],[.4,1.35],[.54,0]],8,green);
            for(let i=0;i<6;i++)flower(g,X+r()*2-1,.42,z+r()*1.53-.77,.36+r()*.51,r);
          }
        }
        for(const z of [30,24,17,10,5,-5,-11,-16]){
          const x=d*(z===17?2.86:z>11?2.26:abs(z)===5?4.92:2.16);
          votive(g,x,0,z,1.17);solids.push([x,z,.65]);
          g.box(x,.006,z,.82,.016,.82,green,PI/4);
        }
        for(let i=0;i<31;i++)flower(g,d*(2.84+r()*.6),0,13+r()*19,.29+.49*r(),r);
        if(d===1)for(const z of [-14,0,22]){
          const h=z===22?2.4:4.62;
          for(let j=0;j<3;j++)band(g,0,.012,z,h-j*.13,.027,j===2?jade:gold,1,40);
        }
        g.box(d*1.62,.006,8,.06,.014,29,gold,0,1);
      }
      for(let j=0;j<12;j++){
        const a=j*PI/6;
        g.box(3.36*sin(a),.013,3.36*cos(a),.18,.03,1.31,gold,a,1);
      }
      for(let i=0;i<176;i++){
        const x=r()*46-23,z=r()*31-19;
        if(abs(x)<6.3||abs(z)<2.42||abs(x)>11.8&&abs(z)<7.3)continue;
        const w=.19+r()*.47;
        g.lathe(x,-.56,z,[[0,w],[.045,w],[.059,0]],8,tint(jade,.55+.49*r()));
        if(i%3)continue;
        for(let j=0;j<7;j++){
          const a=j*TAU/7;
          g.lathe(x+.15*cos(a),-.465,z+.15*sin(a),[[-.1,0],[.01,.11],[.24,0]],4,j%2?0xf4a4b2:0xffd795,2);
        }
      }
      for(const d of [-1,1]){
        arch(g,d*15,-9.4,3.15,5.7,green);
        for(let j=0;j<11;j++){
          const x=d*(12.4+j*.52),y=8.6+Math.sqrt(max(0,9-(j*.52-2.6)**2));
          g.box(x,(y-1)/2,-10.6,.53,y+1,.24,j%3?0x349aab:0x258e97,0,4);
          for(const side of [-1,1]){
            const u=d*(15+side*(2.5+r())),v=-10+r()*1.77,h=1+r()*5;
            g.lathe(u,-1,v,[[0,.88],[h,.66],[h+.36,0]],6,tint(green,.54+.48*r()));
            if(j%3===1)flower(g,u,h-.71,v,.79,r);
          }
          for(let n=0;n<6;n++)g.orb(x,r()*.73-.39,-10+r(),.079,.136,.081,ivory,7,4);
        }
      }
      arch(g,0,-18.5,5.4,7.7,ivory);
      for(const d of [-1,1])for(let i=0;i<8;i++){
        const x=d*(4.53+i*.94),y=9+r()*6;
        g.rod([x,19,-17],[x,y,-17],.03,gold);
        jewel(g,x,y-.4,-17,.18+r()*.29,i%2?honey:light);
      }
    });
    mesh(g=>g.box(0,-.66,-1,68,.22,60,jade,0,3));
    const wheel=mesh(g=>{
      for(const [radius,c] of [[4.8,gold],[4.55,copper],[3.91,gold],[3.84,light],[2.6,gold]])
        arc(g,0,0,0,radius,.075,c,c===light?2:1,0,TAU,64);
      for(let i=0;i<48;i++){
        const a=i*PI/24;
        const f=i%4?4.13:3.92;g.rod([f*sin(a),f*cos(a),0],[4.56*sin(a),4.56*cos(a),0],i%4?.031:.075,gold,.035,4,1);
      }
    });
    wheel.position.set(0,7.2,-16.5);
    mesh(g=>{
      // Concave crescent, pale stone inlaid with gold.
      for(let j=0;j<32;j++){
        const p=(k,t)=>{
          const a=(k/32-.5)*PI;
          return [2.33*sin(a),7.2-2.33*cos(a)*(t?.42:1),-16.26];
        };
        g.face(p(j,0),p(j+1,0),p(j+1,1),p(j,1),ivory,2);
      }
      jewel(g,0,7.24,-16.27,.52,honey);
      for(let i=0;i<250;i++)g.lathe(r()*42-21,r()*13,r()*42-17,[[-.048,0],[0,.035],[.048,0]],3,i%4?light:honey,7);
    });
    mesh(g=>{
      for(const d of [-1,1])for(let i=0;i<4;i++){
        const x=d*(i+1)*1.14,z=-7+i*.73;
        g.face([x,20,z],[x+.78,20,z],[x-6.38,0,z+1],[x-9,0,z+1],0x9eefff,5);
      }
    },true);
    return {mesh,wheel};
  }
  field('tideDay');field('tideSongs');field('moonArt',0,2);
  field('tideFlow',0,7);
  field('tideWind',0,2);
  field('tideRay',0,15);
  field('tideSeals',0,255);
  function enter(){
    stopTrip();endGesture();forgetRoute();endStreet();stopTrail();walkingTo=fieldTarget=null;
    s.motion=0;notice=0;
    const last=[yaw,pitch,zoom],stage=new THREE.Scene(),solids=[];
    const a={...s,x:0,y:0,z:29,face:0,air:false,vy:0,motion:0,gradeWalk:0,edge:0,phase:0,
      vault:null,climb:false,glide:false,swimming:false,helm:null,
      idle:0,gait:0,glance:0,pickUntil:0,land:0,sit:0,gesture:null,running:false};
    const room=construct(stage,solids);
    stage.add(traveller.mesh,traveller.contact);
    yaw=0;pitch=.14;zoom=5;
    const buttons=['quest','bag'],old=buttons.map(k=>el(k).lastChild.nodeValue);
    buttons.forEach((k,i)=>el(k).lastChild.nodeValue=i?'线索':'回岛');
    let live=true,clock=0;
    function stop(){
      if(!live)return;
      live=false;sound.tideSong();scene.add(traveller.mesh,traveller.contact);
      const mats=new Set(),geometries=new Set();
      stage.traverse(m=>{if(m.geometry){geometries.add(m.geometry);mats.add(m.material)}});
      for(const geo of geometries)geo.dispose();
      for(const m of mats)m.dispose();
      [yaw,pitch,zoom]=last;
      buttons.forEach((k,i)=>el(k).lastChild.nodeValue=old[i]);
      el('run').hidden=false;el('jump').hidden=false;
      notice=0;traveller.pose(s,.1);
    }
    function exit(){stopTrip();hud();message('回到月牙屿')}
    // No one-shot menu choices. A mechanism owns its radius, movement,
    // reversible preview and the transaction at the end of the gesture.
    const {mesh}=room,range=(x,z)=>hypot(a.x-x,a.z-z);
    let holding=false,carried=false,work=null,lastTip=-5,tips=0,pose=0;
    const flags=()=>purse.tideSeals,done=bit=>!!(flags()&bit);
    function earn(bit,msg,extra={}){
      if(!done(bit)&&exchange({},{tideSeals:flags()|bit,...extra})){
        sound.cue('wood');ringBell(2);message(msg);tips=0;
      }
    }
    function doWork(x,z,kind,finish,length=.72){
      const dist=range(x,z),reach=.86;
      a.face=Math.atan2(x-a.x,a.z-z);
      work={x,z,kind,finish,length,time:0,walk:max(0,dist-reach)};
    }
    const stone=mesh(g=>{
      for(const [h,w,c] of [[.13,1.51,basalt],[.26,1.48,gold],[.68,1.35,green],[1.13,1.44,gold],[1.22,1.51,rock]])
        g.box(0,h,0,w,h===.68?.79:.13,w,c);
      for(const d of [-1,1]){
        for(const f of [-1,1])g.box(d*.634,.69,f*.644,.126,.86,.126,copper);
        arc(g,0,.68,d*.69,.29,.042,gold,1,0,TAU,16);
        jewel(g,0,.68,d*.704,.138);
        g.rod([-.49,.94,d*.818],[.49,.94,d*.818],.059,gold);
      }
    });
    stone.position.z=done(1)?20.2:25;
    const plate=mesh(g=>{
      g.box(0,0,0,1.87,.09,1.87,green);
      band(g,0,.052,0,.72,.064,light,2);
      for(let j=0;j<4;j++){
        const t=j*PI/2;
        g.box(.78*sin(t),.05,.78*cos(t),.24,.08,.24,honey,PI/4,2);
      }
    });
    plate.position.z=20.2;
    const pearl=mesh(g=>{
      g.orb(0,0,0,.216,.226,.216,light,2,12);
      band(g,0,0,0,.229,.026,gold);
      arc(g,0,0,0,.241,.017,gold);
    });
    const door=mesh(g=>{
      for(let j=-5;j<=5;j++){
        const x=j*.51,h=4+Math.sqrt(8-x*x);
        g.box(x,h/2,0,.511,h,.435,j%2?green:basalt);
        g.box(x,h/2,.234,.037,h,.06,gold,0,1);
      }
      for(const w of [1.52,1.32,.82])arc(g,0,2.4,.25,w,.064,w===1.32?light:gold,w===1.32?2:1);
      jewel(g,0,2.4,.33,.42,honey);
    });
    door.position.set(0,done(2)?7:0,13);
    mesh(g=>{
      for(const d of [-1,1]){
        g.box(.66*d,.024,23.55,.07,.05,8.6,gold,0,1);
        for(let i=0;i<5;i++)g.rod([0,.038,22+i*1.14],[d*.29,.038,22.28+i*1.14],.032,light,.013,4,2);
        const x=d*1.78,z=15.43;
        g.lathe(x,0,z,[[0,.55],[.23,.53],[.44,.28],[.92,.24],[1.09,.48],[1.13,0]],8,green);
        band(g,x,1.134,z,.39,.073,gold);
        for(let i=0;i<6;i++)g.rod([x+.41*cos(i*1.047),1.07,z+.41*sin(i*1.047)],[x+.32*cos(i*1.047),1.32,z+.32*sin(i*1.047)],.073,gold,.024,5);
        solids.push([x,z,.73]);
      }
    });
    const g=batch(),locks=[],rays=[],lamps=[],keysound=['潮','星','月'];
    function post(x,z,c=green){
      solids.push([x,z,.66]);
      g.lathe(x,0,z,[[0,.62],[.16,.62],[.34,.36],[.74,.28],[.88,.51],[.98,.5],[.98,0]],8,c);
      for(const h of [.19,.83,.98])band(g,x,h,z,h===.19?.56:.46,.057,gold,1,16);
    }
    for(const d of [-1,1])for(let j=0;j<11;j++){
      const x=d*(4.7+j*.71);
      g.box(x,.014,0,.19,.025,.19,d<0?light:honey,PI/4,2);
    }
    for(let i=0;i<3;i++){
      const x=-18.6+2.6*i;
      post(x,-4);
      for(const d of [-1,1])g.box(x+d*.22,.032,0,.055,.048,8,copper);
      if(i!==1)g.rod([x,.1,4],[-16,.1,4],.1,green);
      g.box(x,.91,-5.3,.45,.36,2.21,rock);
      for(const j of [i,min(2,i+1)])g.rod([x,.13,-4],[-18.6+j*2.6,.13,-3],.041,gold);
      const crank=mesh(b=>{
        arc(b,0,0,0,.49,.067,gold,1,0,TAU,16);
        for(let j=0;j<4;j++){
          const a=j*PI/2;
          b.rod([0,0,0],[.55*cos(a),.55*sin(a),0],.043,copper);
        }
        jewel(b,0,.48,0,.098);
      });
      crank.position.set(x,1.41,-4);
      const k=10+i;
      g.box(x,1.78,-6.27,.342,1.54,.28,jade,0,k);
      g.box(x,1.1,-5.26,.35,.076,2.24,light,0,k);
      g.box(x,.62,-3.73,.28,1.08,.13,jade,0,k);
      g.box(x,.054,.16,.37,.04,7.67,light,0,k);
      locks.push({x,crank});
      const u=(i-1)*3.45,c=[light,honey,0xff95bf][i];
      post(u,-15);
      arc(g,u,1.82,-15,.86,.066,gold);
      if(i!==1)arc(g,u,1.82,-15,.47,.062,c,2,i===0?0:PI,TAU,18);
      else for(const d of [-1,1])for(const f of [-1,1])
        g.rod([u+d*.48,1.82,-15],[u,1.82+.48*f,-15],.064,c,.044,5,2);
      const lamp=mesh(b=>{
        jewel(b,0,0,0,.23,c);
        arc(b,0,0,0,.91,.062,c,2);
        b.box(0,2.14,0,.095,4.3,.095,c,0,6);
      });
      lamp.position.set(u,1.82,-15);
      lamps.push(lamp);
    }
    post(0,-10.89);jewel(g,0,1.33,-10.89,.21,honey);
    post(-16,4);
    const vane=mesh(b=>{
      for(let j=0;j<6;j++){
        const t=j*PI/3,p=(r,q)=>[r*cos(t+q),r*sin(t+q),0];
        b.rod([0,0,0],p(1.12,0),.042,gold);
        b.face(p(.18,0),p(1.09,0),p(.92,.44),p(.4,.61),j%2?jade:ivory,8);
      }
      arc(b,0,0,0,1.12,.06,gold);jewel(b,0,0,0,.19);
    });
    vane.position.set(-16,2.14,4);
    const windTail=mesh(b=>{
      for(const d of [-1,1]){
        b.rod([0,0,0],[.96,0,.25*d],.067,honey,.023,5,2);
        b.face([.98,0,.25*d],[1.49,.04,0],[.65,0,0],null,honey,2);
      }
    });
    windTail.position.set(-16,1.09,4);
    for(let j=0;j<6;j++)g.box(-14.64+j*.36,.03,4,.23,.038,.1,honey,0,2);
    const breeze=mesh(b=>{
      for(let i=0;i<5;i++)for(let j=0;j<15;j++){
        const p=t=>[-16+t,2+.49*i+.28*sin(t*.87+i),4-t*.23+.4*cos(t*.7+i)];
        b.rod(p(j),p(j+1),.022,light,.016,4,7);
      }
    });
    const X=[13.8,18.35];
    g.rod([X[0],9,-4],[X[0],1.58,-4],.072,honey,.051,6,6);
    for(const x of X){
      post(x,-4);
      const ray=mesh(b=>{
        arc(b,0,1.59,0,.61,.069,gold);
        b.rod([0,1.59,-.043],[0,1.59,.043],.59,jade,.59,16);
        jewel(b,0,1.59,.09,.149,honey);
        b.rod([0,1.59,.15],[0,1.59,1.11],.13,gold,.05,6,1);
      });
      ray.position.set(x,0,-4);
      const beam=mesh(b=>b.rod([0,1.59,.28],[0,1.59,1],.047,honey,.044,6,6));
      beam.position.copy(ray.position);rays.push({x,ray,beam});
      post(x,4);arc(g,x,1.59,4,.57,.081,copper);
      jewel(g,x,1.59,4,.28,x===X[0]?light:honey);
    }
    for(let j=0;j<3;j++){
      const x=(j-1)*1.26,c=j===2?honey:light;
      g.rod([x,.047,-5.2],[x,.047,-10],.049,c,.049,5,13+j);
      g.lathe(x,1.25,-10.93,[[-.23,0],[0,.15],[.23,0]],6,c,13+j);
    }
    // An optional rescue. The cyan receiver works even if the player
    // has already sealed the main beam and left the vault.
    post(-18.6,4);
    for(let i=0;i<7;i++){
      const t=i*TAU/7;
      g.rod([-18.6+.39*sin(t),.97,4+.39*cos(t)],[-18.6+.61*sin(t),1.4,4+.61*cos(t)],.074,gold,.012,6,1);
    }
    object(stage,g.geometry(),room.wheel.material);
    // The keeper is a continuous wing surface. Both skins, edge stripes,
    // fins and constellation spots bend in the same local space.
    const keeper=mesh(b=>{
      for(const d of [-1,1]){
        const p=(i,j,m=1)=>{
          const u=i/16,v=j/10;
          return [d*3.47*u,.16*u-.21*sin(u*PI)+m*(.06+.27*exp(-17*u*u))*(.1+sin(v*PI)),
            -1.13+1.28*u**1.45+(2.74-2.53*u**.68)*v];
        };
        for(let i=0;i<16;i++)for(let j=0;j<10;j++){
          for(const m of [-1,1]){
            const a=p(i,j,m),f=p(i+1,j,m),u=p(i+1,j+1,m),v=p(i,j+1,m);
            b.face(a,f,u,v,j===0?gold:j===9||i===15?light:m<0?0x8bebdd:j===2?0x3384a7:0x234074,9);
          }
          if(!j||j===9){
            const t=j?10:0;
            b.face(p(i,t),p(i+1,t),p(i+1,t,-1),p(i,t,-1),gold,9);
          }
          if(j===5||j===3&&i%3===0){
            const [x,y,z]=p(i,j,-1);
            b.orb(x,y-.012,z,.045,.03,.048,i%3?ivory:honey,9,5);
          }
        }
        b.rod([.37*d,.04,-.79],[d*.54,.14,-1.62],.162,ivory,.04,6,9);
        b.orb(d*.42,.006,-.86,.122,.131,.136,honey,9);
        for(let j=0;j<4;j++)b.rod([.13*d,-.328,-.38+j*.18],[.42*d,-.229,-.32+j*.17],.026,jade,.013,5,9);
      }
      for(let i=0;i<11;i++){
        const p=j=>[.073*j*sin(j*.51),.045*j,1.25+j*.27];
        b.rod(p(i),p(i+1),.112-.009*i,i%3?jade:light,.094-.008*i,6,9);
      }
    });
    const young=object(stage,keeper.geometry,keeper.material);
    const spark=mesh(b=>{
      jewel(b,0,0,0,.111);
      for(const r of [.22,.31])band(b,0,0,0,r,.018,honey);
    });
    let release=-8;
    const dial=mesh(b=>{
      for(const r of [.49,.34])arc(b,0,0,0,r,.041,gold);
      jewel(b,0,0,0,.18,honey);
      for(let j=0;j<12;j++){
        const t=j*PI/6;
        b.rod([.34*cos(t),.34*sin(t),0],[.51*cos(t),.51*sin(t),0],.035,light,.014,5,2);
      }
    });
    const sunrise=mesh(b=>{
      for(let i=0;i<19;i++){
        const t=i*TAU/19,p=(a,r)=>[r*cos(a),r*sin(a),0];
        b.face(p(t,2.48),p(t+.096,2.48),p(t+.04,3.75),null,i%3?honey:light,6);
        jewel(b,5.19*cos(t),5.19*sin(t),0,.116);
      }
    });
    sunrise.position.set(0,7.2,-16.38);
    let wake=done(32)?0:-1;
    const day=townDay(),replay=()=>done(32)&&purse.tideDay<day;
    function newfound(){
      keeper.visible=sunrise.visible=done(32);
      dial.visible=done(32)&&!purse.moonArt;
      spark.visible=done(64)&&!done(128);
      spark.position.set(a.x+.7*cos(a.face),1.63+.18*sin(clock*3),a.z+.7*sin(a.face));
      young.visible=a.z<13;
      const w=clock*.269-.34,h=done(128)?sstepGL(0,5,clock-release):0;
      young.scale.setScalar(.186+.125*h);
      young.position.set(mix(-18.6,9*sin(w),h),1.62+.13*sin(clock*2)+h*(2.07+.44*sin(w*2)+4*sin(PI*h)),mix(4,-4-6*cos(w),h));
      young.rotation.set(.06,-1.4-h*w,.18*sin(w),'YXZ');
      if(!done(32))return;
      if(wake<0)wake=clock;
      const t=clock-wake,v=.269*t;
      sunrise.rotation.z=-v*.4;
      const k=.11+.89*sstepGL(0,1.59,t);
      sunrise.scale.setScalar(k);
      keeper.scale.setScalar(k);
      keeper.position.set(9.28*sin(v),4.66+.77*sin(2*v),-5.29-6.76*cos(v));
      keeper.rotation.set(.17*cos(2*v),-PI/2-v,.23*sin(v),'YXZ');
      dial.position.set(0,1.99+.15*sin(2*t),-10.89);
      dial.rotation.y=.78*sin(t);
    }
    function finishTune(){
      songAt=note=index=0;
      if(!done(32)){
        earn(32,'月轮醒了 · 去石碑取潮汐仪',{tideDay:day,tideSongs:1});
        ringBell(3);
      }else if(replay()){
        const n=purse.tideSongs+1;
        exchange({coins:5},{tideDay:day,tideSongs:n});ringBell(3);
        message(n===3?'三首潮歌 · 双效潮汐仪':'新潮歌 · 5 风币');
      }
    }
    function setDial(){
      const v=purse.moonArt===1?2:1;
      exchange({},{moonArt:v});ringBell(1);
      message(v===1?'逐风 · 帆速提升，轻触碑可换稳舵':'定潮 · 风暴中更稳，轻触碑可换加速');
    }
    let songAt=0,note=0,index=0,lit=-1,until=0;
    const tune=done(32)&&purse.tideSongs?[[1,0,2,1,2],[2,1,0,1,2],[2,0,1,0,2,1],[1,2,0,2,0,1]][(purse.tideSongs-1)%4]:[0,2,1,2],flow=()=>purse.tideFlow^2;
    function flash(i){lit=i;until=clock+.76;ringBell(i)}
    function tick(){
      if(songAt&&clock>=songAt){
        flash(tune[note++]);songAt=note<tune.length?clock+1.09:0;
      }
    }
    function mechanisms(){
      if(!done(2))return [];
      if(!done(128)){
        if(range(-18.6,4)<1.57)return [done(64)?'送回星光':'轻抚幼鳐',()=>doWork(-18.6,4,2,()=>{
          if(done(64)){release=clock;earn(128,'小鳐回家了 · 船头多了一双铜翼')}
          else {ringBell(0);message('幼鳐望向对岸 · 蓝晶里有颗星')}
        })];
        if(!done(64)&&range(13.8,4)<1.78)return ['拾取星光',()=>doWork(13.8,4,2,()=>{
          if((purse.tideRay&3)===1||done(16))earn(64,'星光在向风轮边的小巢呼唤');
          else message('镜光扫过蓝晶时，星光才会醒来');
        })];
      }
      for(const [i,{x}] of locks.entries())if(!done(4)&&range(x,-4)<1.86)
        return ['转水闸',()=>doWork(x,-4,3,()=>{
          const v=purse.tideFlow^[3,6,4][i];
          if(v===5)earn(4,'水道汇流 · 去转动风轮',{tideFlow:v});
          else exchange({},{tideFlow:v});
          sound.cue('splash');
        })];
      if(range(-16,4)<1.81&&!done(8))return ['转风轮',()=>doWork(-16,4,3,()=>{
        if(!done(4))return message('三条水道都要有水');
        if(purse.tideWind===1)earn(8,'风送到了天井',{tideWind:2});
        else {exchange({},{tideWind:1});sound.cue('wing')}
      })];
      for(const [i,{x}] of rays.entries())if(!done(16)&&range(x,-4)<2)
        return ['转铜镜',()=>doWork(x,-4,3,()=>{
          const v=(purse.tideRay+(i?4:1))&(i?15:3)|(i?0:purse.tideRay&12);
          if(v===10)earn(16,'金光入殿 · 听潮台有了回音',{tideRay:v});
          else {exchange({},{tideRay:v});ringBell(i)}
        })];
      if(range(0,-10.89)<2){
        if(!done(8)||!done(16))return ['触摸石碑',()=>doWork(0,-10.89,1,()=>message(!done(8)?'循蓝石去西廊 · 水满才有风':'循金石去东廊 · 引光入金晶'))];
        if(done(32)&&!purse.moonArt)return ['取潮汐仪',()=>doWork(0,-10.89,2,setDial)];
        if(done(32)&&!replay())return purse.tideSongs>=3?['聆听潮声',()=>{ringBell(3);message('逐风与定潮同在 · 明日还有新潮歌')}]:
          [purse.moonArt===1?'换定潮':'换逐风',()=>doWork(0,-10.89,3,setDial)];
        if(!songAt)return [replay()?'听新潮歌':'听钟声',()=>doWork(0,-10.89,1,()=>{yaw=0;pitch=.17;songAt=clock+.38;note=index=0})];
      }
      if(note===tune.length&&!songAt)for(let i=0;i<3;i++){
        const x=(i-1)*3.45;
        if(range(x,-15)<1.94)return ['敲'+keysound[i]+'钟',()=>doWork(x,-15,3,()=>{
          flash(i);
          if(i!==tune[index]){index=0;message('再从第一声试试 · 碑上可重听')}
          else if(++index===tune.length)finishTune();
        })];
      }
      return [];
    }
    function paintWorks(dt){
      const west=a.z<13&&a.x<4,east=a.z<13&&a.x> -4;
      door.visible=door.position.y<6.87;
      lightState.x=flow()|((flags()&28)<<1);
      for(const [i,{crank}] of locks.entries()){
        crank.visible=west;
        crank.rotation.z=steer(crank.rotation.z,flow()&1<<i?1.42:0,dt*4);
      }
      windTail.visible=vane.visible=west;
      breeze.visible=west&&done(8);
      windTail.rotation.y=steer(windTail.rotation.y,(purse.tideWind-2)*PI/2,dt*4);
      vane.rotation.y=.67*cos(windTail.rotation.y);
      if(done(4))vane.rotation.z+=dt*1.63;
      for(const [i,{ray,beam}] of rays.entries()){
        const turn=((purse.tideRay>>(i*2))&3)-i-1;
        ray.visible=east;
        beam.visible=east&&(!i||sin(rays[0].ray.rotation.y)>.999);
        beam.rotation.y=ray.rotation.y=steer(ray.rotation.y,turn*PI/2,dt*4.1);
        beam.scale.z=turn===0?8:turn===1&&!i||turn===-1&&i?4.55:2.33;
      }
      lamps.forEach((o,i)=>o.visible=clock<until&&lit===i);
      newfound();lightState.y=done(32)?1:0;
    }
    function hints(){
      if(a.x< -8&&!done(8))return !done(4)?['顺着铜管，看每个闸管几条水道','左闸改左中，中闸改中右，右闸只管右边',
        flow()&1?flow()&2?'再转右闸':'再转中闸':'再转左闸']:['让风吹向天井','转风轮，让箭头指着金线'];
      if(a.x>8&&!done(16))return ['有光的镜子才照得远','从天上落下的光，先送去另一面镜子，再送到金晶'];
      if(done(32)&&!done(128)&&purse.moonArt&&!replay())return [done(64)?'把星光送到风轮旁边的小巢':'东廊的蓝晶里还有一颗星','明日再听 · 奏满三首，两种力量都能留在船上'];
      if(done(32)&&!replay())return purse.moonArt?['明日再听 · 奏满三首，两种力量都能留在船上']:['去月轮下，捧起金色的小圆盘'];
      if(!done(8)||!done(16))return ['天井的蓝石通向水声，金石通向光',!done(8)?'沿蓝石走，找瀑布前的三个闸':'沿金石走，找天光下的镜子'];
      return ['月轮下的石碑能放出钟声','照亮起的顺序敲钟，走近石碑能重听',tune.map(i=>keysound[i]).join(' · ')];
    }
    function hand(){
      if(a.air||work)return [];
      if(holding)return ['松手',()=>{holding=false}];
      const z=stone.position.z;
      if(!done(1)&&a.z>z+.97&&range(0,z)<2.24)return ['握住石柄',()=>{
        work={walk:0,time:0,kind:1,length:.37,finish(){holding=true},grip:[a.x,a.z]};
        a.face=yaw=0;pitch=.37;
        message('推摇杆移动石块 · 对准发亮的圆盘');
      }];
      if(!done(2)&&done(1)&&range(carried?1.78:-1.78,15.43)<1.95){
        const x=carried?1.78:-1.78;
        return [carried?'嵌入月珠':'捧起月珠',()=>doWork(x,15.43,1,()=>{
          if(carried)earn(2,'月门升起 · 跟着水声往前走');
          carried=!carried;sound.cue('water');
        })];
      }
      if(a.z>30.6)return ['走出回廊',exit];
      return mechanisms();
    }
    function moveWorks(dt,dx,dz){
      if(work){
        const w=work;
        if(w.walk>.01){
          const ds=min(w.walk,dt*2.8),x=a.x+ds*sin(a.face),z=a.z-ds*cos(a.face);
          if(allowed(x,z)){a.x=x;a.z=z;a.phase+=ds*2.82;a.motion=.74;w.walk-=ds;return true}
          w.walk=0;
        }
        a.motion*=exp(-dt*16);
        w.time+=dt;
        if(w.grip){
          const k=sstepGL(0,w.length,w.time);
          a.x=mix(w.grip[0],0,k);a.z=mix(w.grip[1],stone.position.z+1.32,k);
        }
        pose=sin(PI*min(1,w.time/w.length));
        if(w.time>=w.length){work=null;w.finish();pose=0}
        return true;
      }
      if(holding){
        const z=stone.position.z,delta=(dz*cos(yaw)-dx*sin(yaw))*dt*1.66;
        stone.position.z=clamp(z-delta,19.97,27.4);
        a.phase+=abs(stone.position.z-z)*3.49;a.motion=abs(dz)*.55;
        a.x=0;a.z=stone.position.z+1.32;a.face=0;
        if(floor(3*z)!==floor(3*stone.position.z))sound.cue('stone');
        if(abs(stone.position.z-20.2)<.15){
          stone.position.z=20.2;holding=false;earn(1,'压印落定 · 听，门左边有回声');
        }
        return true;
      }
      return false;
    }
    function updateWorks(dt){

      plate.position.y=done(1)?-.037:.09;
      pearl.visible=done(1);
      if(carried)pearl.position.set(a.x+.52*sin(a.face),a.y+1.182+.025*sin(a.phase),a.z-.52*cos(a.face));
      else pearl.position.set(done(2)?1.78:-1.78,1.51+.076*sin(clock*2.5),15.43);
      pearl.rotation.y=clock;
      a.vaultPose=holding?1:carried?2:work?work.kind:0;
      a.vaultReach=work?pose:1;
    }
    function act(){hand()[1]?.()}
    function allowed(x,z){
      if(abs(z-13)<.72&&door.position.y<2.32||abs(x)<1.04&&abs(z-stone.position.z)<1.04)return false;
      const X=abs(x),Z=abs(z);
      return ((z>10&&z<32.46&&X<3.18&&!(abs(z-13)<1.21&&X>2.45))||
        X<2.06&&z>=-10.5&&z<=10.42||X<5.61&&(Z<5.68||abs(z+14)<3.7)||
        Z<1.97&&X<12.73||abs(X-16)<3.66&&Z<6.66)&&
        !solids.some(([u,v,w])=>hypot(x-u,z-v)<w);
    }
    function drive(dt,dx,dz){
      clock+=dt;a.time+=dt;tick();
      if(done(2))door.position.y=min(7,door.position.y+dt*3.2);
      if(moveWorks(dt,dx,dz))return;
      const mag=min(1,hypot(dx,dz)),dir=yaw+Math.atan2(dx,dz),oldX=a.x,oldZ=a.z;
      const speed=mag*dt*(carried?.62:1)*(sprint||keys.has('ShiftLeft')?6.2:3.96);
      if(mag>.01){
        const x=a.x+sin(dir)*speed,z=a.z-cos(dir)*speed;
        if(allowed(x,a.z))a.x=x;
        if(allowed(a.x,z))a.z=z;
        a.face=steer(a.face,dir,dt*9.4);
      }
      const d=hypot(a.x-oldX,a.z-oldZ),prev=floor(a.phase/PI);
      a.motion+=(min(1,d/(dt*3.65))-a.motion)*(1-exp(-17*dt));
      a.phase+=d*2.81;
      if(!a.air&&prev!==floor(a.phase/PI))sound.cue('stone');
      if(a.air){
        a.y+=(a.vy-=dt*19)*dt;
        if(a.y<0){a.air=false;a.y=a.vy=0;a.land=1;a.landingAt=a.time;sound.cue('stone')}
      }
      a.land=max(0,a.land-4*dt);
    }
    function view(){
      let d=zoom;
      const dx=-sin(yaw)*cos(pitch),dz=cos(yaw)*cos(pitch);
      for(let t=.25;t<d;t+=.16){
        const x=a.x+t*dx,z=a.z+t*dz;
        if(hypot(x+16,z-4)<1.21&&t*sin(pitch)<1.6){vane.visible=windTail.visible=false;continue}
        if(abs(z-13)<.48&&door.position.y<2.5||abs(z-stone.position.z)<.89&&abs(x)<.89&&1.57+t*sin(pitch)<1.48||z>33||z>12&&abs(x)>3.35||z< -17.94||solids.some(([u,v,w])=>v!==4&&hypot(x-u,z-v)<w&&t*sin(pitch)<(v===-15?1.14:.27))){
          d=max(.32,t-.22);break;
        }
      }
      camera.position.set(a.x+d*dx,max(.52,1.57+a.y*.63+d*sin(pitch)),a.z+d*dz);
      camera.lookAt(a.x+.82*sin(yaw),1.16+a.y*.63,a.z-.82*cos(yaw));
    }
    function show(){
      el('heading').hidden=el('rest').hidden=el('energy').hidden=true;
      el('goal').hidden=el('action').hidden=el('extra').hidden=true;
      if(note){
        el('goal').hidden=false;
        label('goal',songAt||clock<until&&index===0?'听 · '+tune.slice(0,note).map(i=>keysound[i]).join(' '):'敲钟 · '+index+' / '+tune.length);
      }
      if(until>clock&&done(32)&&!note){el('goal').hidden=false;label('goal',keysound[lit])}
      const [word]=hand();
      el('action').hidden=!word;
      if(word)label('action',word);
      el('jump').hidden=!!(holding||work||carried);
      el('notice').hidden=notice<=0;
      label('jumpLabel','跳跃');label('runLabel','疾跑');
      actionLabel('jump','跳跃');actionLabel('run','疾跑');
    }
    function draw(dt){
      notice-=dt;
      const n=Math.ceil(dt*90);
      for(let j=0;j<n;j++)move(dt/n);
      room.wheel.rotation.z=.068*clock;
      sound.tideSong(a,done(32));paintWorks(dt);updateWorks(dt);traveller.pose(a,dt);view();show();
      const {uTime,heroPos,wakeDir}=uniforms,save=[uTime.value,heroPos.value,wakeDir.value];
      uTime.value=a.time;heroPos.value=traveller.mesh.position;wakeDir.value=lightState;
      try{renderer.render(stage,camera)}finally{[uTime.value,heroPos.value,wakeDir.value]=save}
    }
    const lightState=new V();
    function hint(){
      if(clock-lastTip>12)tips=0;
      lastTip=clock;
      const clue=done(2)?hints():!done(1)?['石块两边有轮轨','从正面握住石柄，往前推到圆盘']:!done(2)?carried?['另一边的座台是空的','绕过石块，走到门右边放下月珠']:['门左有一点蓝光','去左边的铜座捧起月珠']:['沿着金线，走向月轮'];
      message(clue[min(tips++,clue.length-1)]);
    }
    trip={id:-14,sanctum:true,get timed(){return !!(work||songAt||a.air||a.motion>.12||until>clock)},drive,draw,stop,show,exit,hint,act,a,
      jump(){if(!holding&&!carried&&!work&&!a.air){a.air=true;a.vy=5.6}return true}};
    sound.mute();show();return trip;
  }
  field('moonDoor',0,1);
  events.push({draw:updateDoor,reset(){ebb=0}});
  let fall,seal,ebb=0;
  function entryHeight(z){return min(5.1,.84+.257*floor((z-147.6)/.393))}
  function facade(g,parent){
    for(let i=0;i<21;i++){
      const z=147.7965+.393*i,h=entryHeight(z);
      g.box(33,h-.48,z,3.22,.96,.39,i%3?0xb1b393:0xe8d29d);
      for(const d of [-1,1]){
        g.box(33+d*1.49,h-.16,z,.32,.56,.393,green);
        g.box(33+d*1.48,h+.127,z,.217,.06,.14,i%3?honey:light,0,4);
      }
    }
    for(const d of [-1,1]){
      for(const i of [2,8,14]){
        const z=147.8+.393*i;
        votive(g,33+d*1.53,entryHeight(z)+.08,z,.74);
      }
      g.lathe(33+2.13*d,5.07,155.6,[[-2,.67],[.23,.71],[.45,.43],[2.81,.41],[3.06,.6],[3.08,0]],8,green);
      jewel(g,33+2.13*d,8.43,155.6,.22,honey);
    }
    const z=155.67;
    for(const [r,w,c] of [[2,.22,rock],[1.84,.075,gold],[2.19,.075,gold],[1.72,.054,light]])
      arc(g,33,6.52,z,r,w,c,c===light?4:1);
    for(let i=0;i<28;i++){
      const t=i*TAU/28;
      g.rod([33+1.77*cos(t),6.52+1.77*sin(t),z-.16],[33+2.2*cos(t),6.52+2.2*sin(t),z-.16],.039,gold,.06,5);
    }
    const face=batch();
    for(let j=0;j<40;j++){
      const p=(i,r)=>[r*cos(i*TAU/40),r*sin(i*TAU/40),0];
      face.face([0,0,0],p(j,1.83),p(j+1,1.83),null,0x173447);
      face.face(p(j,1.4),p(j,1.58),p(j+1,1.58),p(j+1,1.4),j%4?jade:gold);
    }
    face.ring(0,0,-.03,.81,.055,gold);
    jewel(face,0,0,-.12,.4,honey);
    seal=face.mesh(parent);
    const veil=batch();
    for(let j=-8;j<=8;j++){
      const h=1.51+Math.sqrt(3.1-j*j*.04);
      veil.box(j*.2,h/2,0,.208,h,.076,j%2?0x2bbfcd:0x1a879e,0,4);
    }
    fall=object(parent,veil.geometry(),material('lucent'));
    updateDoor(0);
  }
  function updateDoor(dt){
    if(!fall||!fall.parent.visible)return;
    const k=purse.moonDoor||sin(s.time*.177)<-.65?1:0;
    ebb+=clamp(k-ebb,-dt*.51,dt*.51);
    seal.position.set(33,6.52,155.66);
    seal.rotation.z=sstepGL(0,1,ebb)*1.57;
    fall.position.set(33,5.01,155.33);
    fall.scale.y=max(.001,1-ebb);
  }
  function near(){
    if(s.z<145||s.z>158||abs(s.x-33)>2.5||s.swimming||s.air)return;
    if(s.z>153&&ebb>.91)return [['穿过月门',()=>{
      exchange({},{moonDoor:1});enter();
    }]];
    if(!purse.moonDoor&&ebb<=.91)return [['敲响引潮石',()=>{
      gesture('pet',{x:33,z:155});sound.cue('water');ringBell(1);
      exchange({},{moonDoor:1});message('水幕退了 · 沿金边石阶向上');
    }]];
    return [['望向月门',()=>{yaw=PI;pitch=-.09;message('沿着两行灯往上走')}]];
  }
  function arriveMoon(){
    arrive(33,147.28,PI);s.y=bed(s.x,s.z);pitch=-.17;
  }
  // No island is loaded at launch. The independent bundle is also
  // embedded in both self-contained downloads.
  const gates=[['grove','年轮树庭',-63,-38],['kiln','丹霞古窑',63,-35],['ice','极光冰廊',-14,-180],
    ['lake','鲸歌沉城',-12,-18],['stars','云上观星台',-53,-69]].map(([id,title,x,z],i)=>({id,title,x,z,i}));
  for(const p of gates){
    field(p.id+'Seal',0,255);field(p.id+'Day');field(p.id+'Count');
  }
  field('lastChord',0,1);
  let sites,loading;
  function load(){
    if(sites||loading)return;
    const ready=()=>{sites=window.windvaleRealms({THREE,V,object,material,scene,batch,uniforms,sequence,tint,blend,arc,band,jewel,flower,votive,
      el,label,actionLabel,traveller,renderer,camera,sound,purse,exchange,s,ringBell,message,hud,move,steer,townDay,surface,gates,
      cameraState:()=>[yaw,pitch,zoom],orbit:(x,y,z)=>{yaw=x;pitch=y;zoom=z},
      launch:t=>{stopTrip();endGesture();forgetRoute();stopTrail();endStreet();walkingTo=fieldTarget=null;notice=s.motion=0;trip=t},
      stopTrip,fade:t=>notice-=t,fast:()=>sprint||keys.has('ShiftLeft')
    })};
    if(window.windvaleRealms)return ready();
    const j=document.createElement('script');
    loading=true;j.src='realms-100.js';j.onload=ready;
    j.onerror=()=>{loading=-1;j.remove()};
    document.head.append(j);
  }
  function outside(){
    if(s.air||s.climb)return;
    const p=gates.find(g=>hypot(s.x-g.x,s.z-g.z)<2.92);
    if(p&&(p.i===3?s.depth>3:!s.swimming))return [['进入'+p.title,()=>{
      if(sites)return sites.enter(p);
      if(loading===-1)loading=false;
      load();message('正在连接遗迹 · 离线请使用完整版');
    }]];
  }
  function travelTo(id){
    const p=gates.find(g=>g.id===id);if(!p)return false;
    arrive(p.x,p.z+2.46);s.y=surface(s.x,s.z,s.y);
    if(p.i===3)Object.assign(s,{swimming:true,diving:true,depth:5.6,targetDepth:5.6,y:-5.6});
    pitch=.16;load();return true;
  }
  let active;
  events.push({draw(){
    let p;
    // The underwater approach is shorter than the dry sight line. Keep
    // normal dives free of an extra batch, with 2 m hysteresis at the edge.
    for(const g of gates){
      if(g.i===3&&!s.depth)continue;
      if(hypot(s.x-g.x,s.z-g.z)<(g.i===3?14:24)+(active===g?2:0)){p=g;break}
    }
    active=p;
    if(p)load();
    sites?.gate(p);
  }});
  return {gates,outside,travelTo,enter,facade,near,arriveMoon,entryHeight};

})();
