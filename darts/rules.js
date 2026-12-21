export const TAU=2*Math.PI;
export const scores=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
export const presets=[
  ['午餐','今天中午吃什么？','火锅','寿司','汉堡','披萨','烧烤','饺子','拉面','炒饭'],
  ['饮品','来杯什么？','咖啡','奶茶','果汁','气泡水','柠檬茶','椰子水'],
  ['周末','周末去哪儿？','爬山','看电影','逛展','露营','骑行','逛街'],
  ['聚会','下一轮玩什么？','猜歌','你画我猜','真心话','大冒险','接龙','猜谜']
];
export const defaultConfig={title:presets[0][1],options:presets[0].slice(2),names:['玩家 1','玩家 2','玩家 3'],count:3,rounds:1,speed:1};
export function valid(c){
  return c && [1,2,3].includes(c.count)&&[1,3,5].includes(c.rounds)&&[0,1,2].includes(c.speed)
    &&typeof c.title==='string'&&c.title.trim()&&c.title.length<=24&&Array.isArray(c.options)&&c.options.length>=2&&c.options.length<=12
    &&c.options.every(s=>typeof s==='string'&&s.trim()&&s.length<=10)
    &&Array.isArray(c.names)&&c.names.length===3&&c.names.every(s=>typeof s==='string'&&s.trim()&&s.length<=8);
}
export const wrap=a=>(a%TAU+TAU)%TAU;
export const omega=s=>[.14,.32,.65][s];
export const radii={out:.805,double:.751,triple:.407,inner:.354,bull:.076,center:.032};
// Coordinates in board radii, upwards +Y, clockwise from 12 o'clock.
export function hit(x,y,phase,n){
  const r=Math.hypot(x,y),a=wrap(Math.atan2(x,y)-phase);
  if(r>radii.out)return null;
  const nearest=k=>Math.floor(a/TAU*k+.5+1e-12)%k;
  const zone=nearest(20),mult=r>=radii.double?2:r<=radii.triple&&r>=radii.inner?3:1;
  const score=r<=radii.center?50:r<=radii.bull?25:scores[zone]*mult;
  return {x,y,phase:wrap(phase),slot:nearest(n),score,zone,mult,dist:r};
}
export function totals(c,shots){
  return c.names.slice(0,c.count).map((name,i)=>{
    const own=shots.filter((_,j)=>j%c.count===i);
    return {name,i,points:own.reduce((s,v)=>s+v.score,0),best:Math.min(...own.map(v=>v.dist))};
  });
}
export const rank=(a,b)=>b.points-a.points||a.best-b.best;
export const R=.2255, eye=2.37/R;
// Ballistic trajectory to the selected point at a fixed distance, with downward acceleration.
export function trajectory(from,to,t,duration){
  const lift=4.905*duration*duration/R;
  return [from[0]+(to[0]-from[0])*t, from[1]+(to[1]-from[1])*t+lift*t*(1-t),from[2]*(1-t)];
}

// Highest total wins; closest dart resolves a tie. Keep the winning
// throw so that the displayed answer and the highlighted wedge agree.
export function decision(c,shots){
 const table=totals(c,shots).sort(rank);
 const tied=table.filter(p=>rank(p,table[0])===0);
 const winner=tied[0];
 const best=shots.filter((_,i)=>i%c.count===winner.i).sort((a,b)=>b.score-a.score||a.dist-b.dist)[0];
 return {winner,best,tied};
}
