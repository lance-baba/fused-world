// Tree centres form both the soft edge of a clearing and the seed points
// for its understory. A private random stream keeps the old paths clear.
function woodland(scene){
  const roots=[],r=sequence(62537),scatter=sequence(1415),cells=new Map(),parts=[],size=22;
  let g;
  function plot(x,z){
    const i=floor(x/size),j=floor(z/size),key=i+64*j;
    if(!cells.has(key))cells.set(key,batch());
    g=cells.get(key);
  }
  function clear(x,z,y){
    if(y<.8||road(x,z)<1.46||hypot(x,z-54)<2.1)return false;
    if(sites.some(a=>hypot(x-a.x,z-a.z)<4.45)||hypot(x,z+85)<4)return false;
    if(cottages.some(([a,b])=>abs(a-x)<4.7&&abs(b-z)<4.7))return false;
    if(z<-51&&z>-81&&x>-16&&x<-4)return false;
    return abs(y-bed(x+.51,z))+abs(y-bed(x,z+.51))<.66;
  }
  // Paint.w is flexibility, from anchored bases to fluttering tips.
  function fern(x,y,z,h,c){
    const turn=r()*TAU;
    for(let i=0;i<4;i++){
      const a=turn+i*2.4,u=cos(a),v=sin(a),s=h*(.64+.44*r());
      const point=(t,w)=>[x+s*(t*u-w*v),y+s*(t*(2.26-1.65*t)-.14*abs(w))-.024,z+s*(t*v+w*u)];
      const shade=tint(c,.71+.42*r());
      let last=g.point(x,y-.043,z,tint(c,.38));
      g.point(x+.012*u,y-.043,z+.012*v,tint(c,.38));
      for(let j=0;j<=5;j++){
        const t=.164+j*.14,w=.174*sin(PI*(t+.04));
        const k=g.point(...point(t,-.019),tint(shade,.59+t*.54),t);
        g.point(...point(t,.019),shade,t);
        g.quad(last,last+1,k+1,k);
        if(j)for(const sign of [-1,1]){
          const b=g.point(...point(t+.057,w*sign),tint(shade,1.29+.17*sign),t+.057);
          const side=sign<0?0:1;
          g.tri(last+side,k+side,b);
        }
        last=k;
      }
      const end=g.point(...point(1,0),tint(shade,1.25),1);
      g.tri(last,last+1,end);
    }
  }
  function rosette(x,y,z,h,c){
    const offset=r()*TAU;
    for(let i=0;i<8;i++){
      const a=offset+2.4*i,u=cos(a),v=sin(a),d=h*(.53+.54*r()),b=h*(.43+.67*r());
      const k=g.point(x,y-.053,z,tint(c,.46));
      g.point(x+u*d*.56,y+b*.83,z+v*d*.56,c,.5);
      g.point(x+u*d,y+b*.71,z+v*d,tint(c,1.2),1);
      for(const sign of [-1,1]){
        const l=g.point(x+u*d*.49-sign*v*d*.134,y+b*.69,z+v*d*.49+sign*u*d*.134,tint(c,.92+sign*.189),.44);
        g.tri(k,k+1,l);g.tri(k+1,k+2,l);
      }
    }
  }
  function spire(x,y,z,h,c,grain){
    const a=r()*TAU,dx=cos(a)*h*.19,dz=sin(a)*h*.19;
    const w=grain?.009:.014;
    const k=g.point(x-w,y-.045,z,0x426333);
    g.point(x+w,y-.045,z,0x426333);
    g.point(x+dx+w*.45,y+h,z+dz,c,1);
    g.point(x+dx-w*.45,y+h,z+dz,c,1);
    g.quad(k,k+1,k+2,k+3);
    // Alternating sides of the stalk catch different amounts of light.
    for(let j=0;j<(grain?5:10);j++){
      const t=grain?.79+j*.041:.554+j*.044;
      const angle=a+j*2.4,len=h*(grain?.038:.103)*(1.48-t);
      const u=len*cos(angle),v=len*sin(angle),px=x+t*dx,pz=z+t*dz,py=y+h*t;
      const b=g.point(px,py,pz,tint(c,.75),t);
      g.point(px+u+.6*v,py+h*.042,pz+v-.6*u,c,t+.04);
      g.point(px+u-.6*v,py+h*.042,pz+v+.6*u,tint(c,1.18),t+.04);
      g.point(px+1.12*u,py+h*.092,pz+1.12*v,blend(c,0xffefc3,grain?.46:.37),min(1,t+.092));
      g.quad(b,b+1,b+3,b+2);
    }
  }
  function tree(x,y,z,h,pine,rust){
    roots.push([x,z,h,pine]);
    plot(x,z);
    // Each folded leaf has one launch point shared by all its corners.
    if(!pine)for(let j=0;j<(rust?11:5);j++){
      const a=scatter()*TAU,d=h*(.12+.18*scatter());
      const anchor=[x+d*cos(a),y+h*(.53+.22*scatter()),z+d*sin(a)];
      const c=rust?blend(0xda4c17,0xffcb41,scatter()):blend(0x9eb740,0xf0cb48,scatter());
      const k=g.point(...anchor,c,-1);
      for(let l=2;l<=6;l++)g.point(...anchor,c,-l);
      g.quad(k,k+1,k+2,k+3);g.quad(k,k+3,k+4,k+5);
    }
    // Flared roots follow the local slope, even on the steep side.
    for(let i=0;i<5;i++){
      const a=i*1.257+.68*r(),u=cos(a),v=sin(a),d=h*(.084+.082*r()),w=.023*h;
      const end=bed(x+u*d,z+v*d);
      if(abs(end-y)>.8)continue;
      const k=g.point(x+.021*h*u,y+h*.08,z+.021*h*v,0x533b32);
      g.point(x+.033*h*u-w*v,y-.12,z+.033*h*v+w*u,0x493731);
      g.point(x+.033*h*u+w*v,y-.12,z+.033*h*v-w*u,0x493731);
      g.point(x+u*d,end-.078,z+v*d,0x3e3c28);
      g.tri(k,k+1,k+3);g.tri(k,k+3,k+2);
    }
    const start=r()*TAU;
    for(let j=0;j<6;j++){
      const a=start+j*2.4,d=h*(.086+r()*.278);
      const u=x+cos(a)*d,v=z+sin(a)*d,b=bed(u,v);
      if(!clear(u,v,b))continue;
      const s=.26+.48*r(),c=rust?blend(0xb77333,0xe4b144,r()):pine?blend(0x236851,0x83ae46,r()):blend(0x327946,0xafc947,r());
      if(j%3===0)fern(u,b,v,s*1.27,c);
      else rosette(u,b,v,s,c);
    }
  }
  function finish(){
    // Small colonies, not uniformly scattered single flowers.
    for(let i=0;i<460;i++){
      const x=i<50?r()*23-12:r()*201-100,z=i<50?r()*20+41:r()*207-105;
      const high=bed(x,z)>13&&z<-19;
      const c=high?blend(0x785ddb,0xc4bcff,r()):blend(0xe0a83e,0xffeda5,r());
      plot(x,z);
      for(let j=0;j<14;j++){
        const u=x+(r()-.5)*4.7,v=z+(r()-.5)*3.4,y=bed(u,v);
        if(!clear(u,v,y))continue;
        spire(u,y,v,.46+.47*r(),c,!high);
      }
    }
    const mat=material('understory');
    for(const b of cells.values()){
      const geo=b.geometry(false);
      if(!geo.index.count)continue;
      geo.computeBoundingSphere();geo.boundingSphere.radius+=.64;
      parts.push(object(scene,geo,mat));
    }
    cells.clear();g=null;
  }
  function update(p){
    for(const m of parts){
      const {center,radius}=m.geometry.boundingSphere;
      m.visible=center.distanceToSquared(p)<(radius+18)**2;
    }
  }
  return {roots,tree,finish,update,parts};
}
