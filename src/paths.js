// Register solid parts at construction time, independently of render LOD.
// A cell contains the shapes within reach of a walker or camera lens.
function createPaths(){
  const cells=new Map(),cell=x=>Math.floor(x/5),key=(i,j)=>i+1024*j;
  const nearby=(x,z)=>cells.get(key(cell(x),cell(z)));
  function add(x,z,bottom,top,u,v,r,yaw,layer){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const dx=Math.abs(c)*u+Math.abs(s)*v+r+.55,dz=Math.abs(c)*v+Math.abs(s)*u+r+.55;
    const shape={x,z,bottom,top,u,v,r,c,s,layer};
    for(let i=cell(x-dx);i<=cell(x+dx);i++)for(let j=cell(z-dz);j<=cell(z+dz);j++){
      const id=key(i,j);
      if(!cells.has(id))cells.set(id,[]);
      cells.get(id).push(shape);
    }
  }
  function box(x,z,bottom,h,width,length,yaw=0,layer=null){
    add(x,z,bottom,bottom+h,width/2,length/2,0,yaw,layer);
  }
  function trunk(x,z,bottom,h,r,layer=null){
    add(x,z,bottom,bottom+h,0,0,r,0,layer);
  }
  // Project a disc out of the nearest face, preserving tangential motion.
  // A missing result requests a cheap overlap test only (camera).
  function contact(x,z,low,high,radius,result){
    const list=nearby(x,z);
    if(!list)return false;
    let hit=false;
    for(const b of list){
      if(low>=b.top||high<=b.bottom||(b.layer&&!b.layer.value))continue;
      const u=(x-b.x)*b.c-(z-b.z)*b.s,v=(x-b.x)*b.s+(z-b.z)*b.c;
      const r=b.r+radius;
      if(Math.abs(u)>=b.u+r||Math.abs(v)>=b.v+r)continue;
      let du=u-clamp(u,-b.u,b.u),dv=v-clamp(v,-b.v,b.v);
      const d2=du*du+dv*dv;
      if(d2>=r*r)continue;
      if(!result)return true;
      if(d2>1e-12){
        const factor=r/Math.sqrt(d2)-1;
        du*=factor;dv*=factor;
      }else if(b.u-Math.abs(u)<b.v-Math.abs(v)){
        du=(u<0?-1:1)*(b.u+r)-u;
      }else dv=(v<0?-1:1)*(b.v+r)-v;
      x+=du*b.c+dv*b.s;z+=dv*b.c-du*b.s;
      hit=true;
    }
    if(hit){result.x=x;result.z=z}
    return hit;
  }
  const end={x:0,z:0};
  function move(state,x,z,floor){
    const low=state.y+(state.swimming?-.55:.14),high=state.y+(state.swimming?.64:1.76);
    // Split long strides. A runner cannot skip thin rails at low frame rates.
    const n=Math.max(1,Math.ceil(Math.hypot(x-state.x,z-state.z)/.13));
    const dx=(x-state.x)/n,dz=(z-state.z)/n;
    for(let i=0;i<n;i++){
      end.x=state.x+dx;end.z=state.z+dz;
      for(let j=0;j<3;j++)if(!contact(end.x,end.z,low,high,.29,end))break;
      // A layer can be switched on around the player. Allow a longer
      // correction only when already embedded and the exit is clear.
      if(Math.hypot(end.x-state.x,end.z-state.z)>.18 &&
         (!contact(state.x,state.z,low,high,.28)||contact(end.x,end.z,low,high,.28)))break;
      if(floor(end.x,end.z)>state.y+.36)break;
      state.x=end.x;state.z=end.z;
    }
  }
  function clearance(x,y,z,dx,dy,dz,distance,floor){
    // Stop a little before the first hit, including the camera near plane.
    const n=Math.ceil(distance/.16);
    for(let i=1;i<=n;i++){
      const t=i/n,u=x+dx*t,v=z+dz*t,h=y+dy*t;
      if(h<floor(u,v)+.16||contact(u,v,h-.17,h+.17,.2))
        return distance*(i-1)/n;
    }
    return distance;
  }
  return {box,trunk,move,clearance,contact};
}
