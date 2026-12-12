// A closed relief around the playable basin. Each band has its own
// drainage pattern, snow line and parallax as you move across the lake.
function ridgelines(scene){
  const g=batch(),seed=sequence(92757),count=832;
  for(let layer=0;layer<3;layer++){
    const profile=new Float32Array(count);
    for(let scale=1;scale<=64;scale*=2){
      const a=Float32Array.from({length:9*scale},seed);
      for(let i=0;i<count;i++){
        const f=i*a.length/count,j=floor(f);
        const sample=mix(a[j],a[(j+1)%a.length],f-j);
        profile[i]+=(1-abs(sample*2-1))*Math.pow(scale,-.76);
      }
    }
    let first;
    const sections=6;
    for(let i=0;i<count;i++){
      const a=TAU*i/count,wave=profile[i],r=[264,353,478][layer];
      const folds=.088*sin(a*13+layer)+.053*sin(a*39+1.5*layer)+.038*sin(a*81);
      const h=[5,14,24][layer]+[16,29,66][layer]*Math.pow(wave,.98);
      const mountain=h*(.67+.27*sin(a*6+layer)+.115*sin(a*22)+.053*sin(a*105)+.039*sin(a*237))*(1-.36*exp(-32*(1+cos(a))));
      for(let j=0;j<=sections;j++){
        const t=j/sections;
        // Tributary ridges fan out below the peaks and fade into broader foothills.
        const fan=sin(PI*t),spur=sin(18*a+layer+3*t)+.42*sin(41*a+5*t);
        const bend=a+.063*(1-t)*sin(a*7+layer)+.012*fan*sin(a*23-4*t)+.053*(1-t)*cos(a*3);
        const dist=r*(.773+.227*t+folds*(.44+t*.56)+.021*seed());
        const mid=(12+layer*8)*fan*fan;
        const y=mix(-9,mountain,Math.pow(t,1.29))+mid*(.38+.64*spur)+(1-t)*(.54-seed())*14;
        const id=g.point(sin(bend)*dist,y,cos(bend)*dist,[layer*.5,seed(),t],13);
        if(!i&&!j)first=id;
        if(i&&j)g.quad(id-sections-2,id-1,id,id-sections-1);
        if(i===count-1&&j)g.quad(id-1,first+j-1,first+j,id);
      }
    }
  }
  const m=object(scene,g.geometry(),material('horizon'));
  m.renderOrder=4;
  partition(scene,m,260);
}

// Broken columns following the same relief the player walks on.
// The cliff stays climbable. Only the shallow lip protrudes past the surface.
function terraces(g){
  const r=sequence(758),rock=[0x6b6860,0x706b5e,0x71625a,0x807364];
  for(let i=0;i<690;i++){
    const x=r()*146-73,z=-79+r()*97;
    if(road(x,z)<1.8||x>-16&&x<-4&&z<-40)continue;
    const y=bed(x,z),dx=(bed(x+1,z)-bed(x-1,z))*.5,dz=(bed(x,z+1)-bed(x,z-1))*.5;
    const slope=hypot(dx,dz);
    if(y<-.4||slope<1.28||cottages.some(([cx,cz])=>abs(x-cx)<5&&abs(z-cz)<5))continue;
    const w=.45+r()*1.57,h=.52+r()*2.3,c=rock[floor(r()*rock.length)];
    const a=Math.atan2(dx,dz);
    const point=(u,k,d)=>[x+u*w*cos(a)+(d-k*h/slope)*sin(a),y-k*h,
      z-u*w*sin(a)+(d-k*h/slope)*cos(a)];
    const head=point(-.58,0,.43),edge=point(.56,.035,.2);
    const p=point(-.49,.08,-.14),q=point(.45,.09,-.23);
    const left=point(-.45,.92,.51),right=point(.41,.87,.46);
    g.face(head,edge,q,p,tint(c,1.3));
    g.face(p,q,right,left,c);
    g.face(head,p,left,null,tint(c,.7));
    g.face(edge,right,q,null,tint(c,.83));
  }
}

// Basalt organ pipes, moss aprons and pendant roots around the aerial islets.
function hangingGarden(g,x,y,z,r){
  const rnd=sequence(106347+floor(x+z*57));
  for(let i=0;i<27;i++){
    const a=i*TAU/27,dx=cos(a),dz=sin(a),w=r*(.053+.086*rnd()),d=r*(.815+.099*rnd());
    const h=r*(.18+.61*rnd()),px=x+d*dx,pz=z+d*dz;
    g.lathe(px,y-.037*r,pz,[[-h,.31*w,.37*w,-.19*dx*r,-.19*dz*r,.6],
      [-h*.8,.86*w,w,-.14*dx*r,-.14*dz*r,.87],[-h*.42,w,w,-.046*dx*r,-.046*dz*r],
      [-h*.24,1.24*w,w],[0,w,w]],5,blend(0x443e43,0x88765c,rnd()));
    const len=r*(.083+.15*rnd());
    g.lathe(px,y,pz,[[-len,.34*w],[0,1.26*w],[.026*r,.21*w]],6,blend(0x37634a,0x8fa23c,rnd()),2);
    if(rnd()>.52){
      const root=[x+r*dx,y-.049*r,z+r*dz];
      const end=[root[0]-.24,y-r*(.34+.46*rnd()),root[2]+.13];
      g.rod(root,end,.042*r,0x496042,.008,4,2);
    }
  }
}
