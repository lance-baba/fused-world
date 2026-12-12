// Run inside the paused acceptance scene. Measure only the connected mainland
// in plan view. No offshore rocks, village harbour or distant islets.
() => {
  const land=__fw.land;
  if(!land.active||land.total.some(n=>!n))throw Error('Missing inland patches');
  const step=2,cols=640,rows=410;
  const old=new Uint8Array(cols*rows),now=new Uint8Array(cols*rows);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const x=i*step-640,z=j*step-10,k=j*cols+i;
    const u=Math.abs(x+8*Math.sin(.055*z)+7*Math.sin(.09*z))-163;
    const v=z-163+12*Math.sin(.037*x)+4*Math.cos(.124*x);
    const shore=15+3*Math.sin(.035*x)+1.1*Math.sin(.11*x)-2*Math.sin(.07*x);
    old[k]=z>shore&&Math.hypot(Math.max(0,u),Math.max(0,v))+Math.min(Math.max(u,v),0)<44;
    now[k]=old[k]||land.bed(x,z)>0;
  }
  function area(map){
    const q=[30*cols+cols/2];
    map[q[0]]=0;
    for(let i=0;i<q.length;i++){
      const k=q[i];
      for(const j of [k+1,k-1,k+cols,k-cols])if(map[j]){map[j]=0;q.push(j)}
    }
    return q.length*step*step;
  }
  const before=area(old),after=area(now);
  if(after<before*6||land.bed(76,350)>=0||land.bed(76,307)<9||land.bed(76,393)<9||
     land.bed(-108,530)<48||land.bed(-114,227)<19)throw Error('Check terrain and foundations');
  return {before,after,ratio:after/before,stands:land.total};
}
