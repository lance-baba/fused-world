export const TAU=2*Math.PI;
export const scores=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
export const presets=[
  ['午餐','今天中午吃什么？','火锅','寿司','汉堡','披萨','烧烤','饺子','拉面','炒饭'],
  ['饮品','来杯什么？','咖啡','奶茶','果汁','气泡水','柠檬茶','椰子水'],
  ['周末','周末去哪儿？','爬山','看电影','逛展','露营','骑行','逛街'],
  ['聚会','下一轮玩什么？','猜歌','你画我猜','真心话','大冒险','接龙','猜谜']
];
export const defaultConfig={title:presets[0][1],options:presets[0].slice(2),names:['玩家 1','玩家 2','玩家 3'],count:3,rounds:1,speed:1,style:"random",matchSpeed:-1,range:3};
export function valid(c){
  return c && [3,oche].includes(c.range)&&["match","random"].includes(c.style)&&[-1,0,1,2].includes(c.matchSpeed)&&[1,2,3].includes(c.count)&&[1,3,5].includes(c.rounds)&&[0,1,2].includes(c.speed)
    &&typeof c.title==='string'&&c.title.trim()&&c.title.length<=24&&Array.isArray(c.options)&&c.options.length>=2&&c.options.length<=12
    &&c.options.every(s=>typeof s==='string'&&s.trim()&&s.length<=10)
    &&Array.isArray(c.names)&&c.names.length===3&&c.names.every(s=>typeof s==='string'&&s.trim()&&s.length<=8);
}
export const wrap=a=>(a%TAU+TAU)%TAU;
export const omega=s=>[.14,.32,.65][s];
export const radii={out:.805,double:.751,triple:.407,inner:.354,bull:.076,center:.032};
// Coordinates in board radii, upwards +Y, clockwise from 12 o'clock.
export function hit(x,y,phase,n,style){
  const radii=ringsFor(style);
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
export const oche=2.37, bullHeight=1.73,R=.2255,eye=oche/R;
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

// The label surround is outside the 451 mm board. Distances below are
// horizontal to the face, measured from the back of the oche (DRA 6.5/6.7).
export const matchRings={out:170/225.5,double:162/225.5,triple:107/225.5,inner:99/225.5,bull:15.9/225.5,center:6.35/225.5};
export const ringsFor=style=>style==='match'?matchRings:radii;
export const spin=c=>c.style==='match'?(c.matchSpeed===-1?0:omega(c.matchSpeed)):omega(c.speed);
export const distance=c=>c.style==='match'&&c.matchSpeed===-1?c.range:oche;
export function viewSize(w,h,cal,metres=oche){
  // At the same visual angle, screen diameter / viewing distance = 451 mm / distance in mm.
  const focal=Math.min(w/(2*Math.tan(Math.PI/15)),h/(2*Math.tan(16*Math.PI/180)));
  const wanted=(cal?cal.px*cal.cm/3:focal)*2*R/metres;
  const limit=Math.min(w*.90,h*(w<=h?.418:.55));
  const diameter=Math.min(limit,wanted);
  return {diameter,limited:wanted>limit,surround:diameter*1.46<=Math.min(w*.96,h*(w<=h?.433:.60))};
}

// Independent phases keep each throw unpredictable. The angular speed
// always stays positive, with no snapping between frames or post-shot RNG.
export function seedMotion(rand=Math.random){
  return Array.from({length:6},()=>TAU*rand());
}
export function orbit(t,[a,b,c,d,e,f]){
  const angle=a+10*(t*(TAU*1.72+.8*Math.sin(f))+1.05*Math.sin(t*3.8+b)+.29*Math.sin(t*7+c));
  const radius=.51+.169*Math.sin(t*5.8+d)+.104*Math.sin(t*10.5+e);
  return [radius*Math.sin(angle),radius*Math.cos(angle)];
}
export function sway(t,[a,b,c,d,e,f]){
  const fatigue=1+Math.min(1.15,Math.max(0,t-2.6)*.33);
  const s=Math.sin;
  return [fatigue*(.033*s(3.6*t+a)+.013*s(13*t+b)+.006*s(52*t+c)),
          fatigue*(.046*s(2.9*t+d)+.012*s(16*t+e)+.008*s(48*t+f))];
}


// Both renderers use the same focus point. Hold a still frame after the impact flex.
export const closeDuration=1.68;
export function closeProgress(age){
  const t=Math.max(0,Math.min(1,age/.27,(closeDuration-age)/.23));
  return t*t*(3-2*t)
}
export function framing(half,shot){
  const k=shot?.focus||0;
  return {zoom:1+k*(Math.max(1.85,half*1.55)-1),x:k?shot.to[0]*k:0,y:k?shot.to[1]*k:0,k}
}
export function scoreLabel(shot,style){
  const ring=ringsFor(style);
  if(shot.dist<=ring.center)return '红心';
  if(shot.dist<=ring.bull)return '绿心';
  return scores[shot.zone]+' 区 · '+['','单倍','双倍','三倍'][shot.mult]
}
