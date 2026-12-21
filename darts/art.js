import {TAU,scores,ringsFor} from './rules.js';

const charcoal='#191817',cream='#ebd5ac',red='#b82624',green='#08735c';
function canvas(n){
  const c=document.createElement('canvas');c.width=c.height=n;return c.getContext('2d');
}
function random(seed=5){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
export function face(n,style){
  const radii=ringsFor(style),match=style==='match';
  const {out,double,triple,inner,center,bull}=radii;
  if(match)n=20;
  const ctx=canvas(1536),rnd=random(31);
  ctx.translate(768,768);ctx.scale(768,768);
  function ring(r,w,c){
    ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();
  }
  function disc(r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill()}
  function ray(a,r,s,w,color){
    ctx.save();ctx.rotate(a);ctx.fillStyle=color;ctx.fillRect(-w/2,-s,w,s-r);ctx.restore();
  }
  function wedge(a,b,r,s,c){
    ctx.beginPath();ctx.arc(0,0,s,a-TAU/4,b-TAU/4);
    ctx.arc(0,0,r,b-TAU/4,a-TAU/4,true);ctx.closePath();ctx.fillStyle=c;ctx.fill();
  }
  disc(1,'#33170e');
  for(let i=0;i<700;i++){
    const r=.927+rnd()*.073,a=rnd()*TAU;
    ctx.beginPath();ctx.arc(0,0,r,a,a+.9*rnd());ctx.lineWidth=rnd()*.005;
    ctx.strokeStyle=rnd()>.48?'#cf814828':'#14080733';ctx.stroke();
  }
  disc(.95,'#181411');ring(.939,.013,'#362219');ring(.928,.002,'#a27b4c');
  ctx.setLineDash([.009,.009]);ring(.921,.0022,'#c79d69');ctx.setLineDash([]);
  if(match){
    ring(.826,.002,'#a27b4c');
    for(let i=0;i<20;i++)ray(TAU*(i+.5)/20,out,.827,.003,'#946d48');
  }
  disc(out,'#151410');
  for(let i=0;i<20;i++){
    const a=TAU*i/20,t=TAU/40,c=i%2?green:red;
    wedge(a-t,a+t,double,out,c);wedge(a-t,a+t,inner,triple,c);
    wedge(a-t,a+t,bull,inner,i%2?cream:charcoal);
    ctx.save();ctx.rotate(a);ctx.shadowColor='black';ctx.shadowBlur=5;ctx.shadowOffsetY=3;
    ctx.font='500 .082px Georgia, "Times New Roman", serif';ctx.textAlign='center';
    ctx.fillStyle='#ffe6b3';ctx.fillText(scores[i],0,-.838);ctx.restore();
    disc(.001,'#000');
  }
  for(let i=0;i<n;i++){
    const a=(i-.5)*TAU/n,b=(i+.5)*TAU/n;
    wedge(a,b,triple,double,n%2&&i===n-1?'#194438':(i%2?cream:charcoal))
  }
  disc(bull,green);disc(center,red);
  // Fibre flecks. Static texture; no randomization of a shot.
  const data=ctx.getImageData(0,0,1536,1536),p=data.data;
  for(let i=0;i<p.length;i+=4){
    const v=(rnd()+rnd()-1)*(10+Math.sqrt(p[i])*3.1);
    p[i]+=v;p[i+1]+=v;p[i+2]+=v;
  }
  ctx.putImageData(data,0,0);
  for(let i=0;i<62000;i++){
    const r=Math.sqrt(rnd())*.805,a=rnd()*TAU;
    ctx.fillStyle=i%3?'#270c0038':'#fff2c239';ctx.fillRect(Math.cos(a)*r,Math.sin(a)*r,rnd()*.0035,rnd()*.005);
  }
  function wire(k,r,s){
    for(let j=0;j<k;j++){
      const a=TAU*(j+.5)/k;
      ray(a,r,s,.012,'#0008');ray(a,r,s,.0058,'#a37b4d');ray(a-.0017,r,s,.0023,'#fff3bf')
    }
  }
  wire(20,bull,triple);wire(n,triple,double);wire(20,double,out);
  for(let j=0;j<20;j++){
    const a=TAU*(j+.5)/20;
    ray(a,out,.832,.004,'#b39863');ray(a,.856,.868,.008,'#bba073');
  }
  for(const r of Object.values(radii)){
    ring(r,match?.012:.024,'#13050059');ring(r,match?.005:.009,'#ae7946');ring(r,match?.002:.004,'#ffdd98');
  }
  for(const r of [.95,.965,.99])ring(r,.004,'#c99b52');
  for(let i=0;i<16;i++){
    ctx.save();ctx.rotate((i+.5)*TAU/16);ctx.translate(0,-.978);
    disc(.009,'#211308');disc(.007,'#c38c42');ray(.7,-.006,.006,.0025,'#41220e');ctx.restore();
  }
  return ctx.canvas;
}
const food={
'火锅':'M6 23H58L53 41Q52 46 46 46H18Q12 46 11 41ZM8 27H2V34H9M56 27H62V34H55M21 46L18 52H46L43 46M14 23Q16 15 25 19Q31 12 38 18Q45 14 51 23M21 13C25 8 17 8 21 3M32 11C36 6 28 6 32 1M43 13C47 8 39 8 43 3',
'寿司':'M5 28Q14 8 42 10Q58 10 60 26Q52 23 39 27Q25 29 5 28ZM10 29Q6 42 17 44Q32 47 49 44Q58 42 55 26M28 28L31 45H40L39 27M22 14L14 27M33 11L25 27M45 10L37 26M54 14L47 24M16 33l1 1m3 4l1 1m27-5l1 1',
'汉堡':'M6 24C7 0 57 0 58 24ZM8 29L17 33L26 29L35 34L44 29L55 32M9 36Q3 39 9 43H55Q61 39 55 36ZM7 45Q7 53 17 53H47Q57 53 57 45M21 14l2 1m9-4l2 1m7 4l2 1m-15 2l2-1',
'披萨':'M9 18Q29 -1 56 13L29 54ZM9 18Q3 15 9 11Q30 -6 56 6Q62 10 56 13M24 20a4 4 0 1 0 .1 0M38 15a4 4 0 1 0 .1 0M30 32a3 3 0 1 0 .1 0M24 12l1 1m14 14l1 1',
'烧烤':'M6 52L17 41M48 12L58 2M8 34L19 24L33 38L22 48ZM22 21L34 10L48 24L36 35ZM37 7L43 2L56 15L51 20ZM14 29L28 43M28 16L42 30M40 40L55 54M48 32L58 42L50 49L39 39M7 3L19 15M10 22L5 16L16 5L26 13',
'饺子':'M4 39Q7 13 31 11Q54 9 60 35Q39 55 4 39ZM5 36Q8 29 15 33Q18 37 23 33Q27 29 33 33Q38 37 43 32Q48 28 54 31L60 34M13 33Q12 27 19 24M24 32Q21 27 28 23M37 33Q34 26 39 22M48 30L47 24',
'拉面':'M5 26H59Q54 46 32 46T5 26ZM19 49H45M16 25V15Q16 8 23 8H31Q35 9 35 13V25M22 15V25M28 14V25M14 10L58 1M14 12L59 9M42 25Q43 12 53 17Q58 20 55 25M10 33H54',
'炒饭':'M7 28H57Q52 47 32 47T7 28ZM20 50H44M10 27Q7 20 16 18Q16 12 24 12Q32 4 38 12Q48 9 48 18Q56 18 55 27M17 22l2 1m6-6l1 1m5 4l2 1m6-6l2 1m3 5l2-1M13 36H51'
};
export function label(text,idx,n,style){
  const g=canvas(256),light=style==="match"||idx%2===0,icon=style!=="match"&&food[text];
  const chars=Array.from(text),rows=chars.length<=4?[text]:[chars.slice(0,Math.ceil(chars.length/2)).join(''),chars.slice(Math.ceil(chars.length/2)).join('')];
  g.textAlign='center';g.textBaseline='middle';g.fillStyle=light?'#ffe5ac':'#291b13';
  g.shadowColor=light?'#000':'#fff8';g.shadowOffsetY=2;g.shadowBlur=3;
  if(icon){
    g.save();g.translate(69,18);g.scale(1.86,1.86);g.strokeStyle=light?'#ffd992':'#432716';g.lineJoin=g.lineCap='round';g.lineWidth=3;g.stroke(new Path2D(icon));g.restore();
  }
  const len=Array.from(rows[0]).length,size=Math.min(78,Math.floor(244/len));
  g.font='bold '+size+'px "PingFang SC","Noto Sans CJK SC","Microsoft YaHei",sans-serif';
  rows.forEach((s,i)=>g.fillText(s,128,(icon?172:123)+(i-(rows.length-1)/2)*size*1.12,247));
  return g.canvas;
}

// The extension carries the choices without covering any scoring wire.
export function collar(n){
 const g=canvas(1536);g.translate(768,768);g.scale(768,768);
 const grad=g.createRadialGradient(0,0,.65,0,0,1);
 for(const [p,c] of [[0,'#080402'],[.24,'#15130f'],[.65,'#24312b'],[.9,'#141510'],[1,'#090704']])grad.addColorStop(p,c);
 g.fillStyle=grad;g.beginPath();g.arc(0,0,1,0,TAU);g.fill();
 for(const r of [.727,.741,.944,.955,.984]){
   g.beginPath();g.arc(0,0,r,0,TAU);g.lineWidth=r===.955?.006:.002;g.strokeStyle='#a67945';g.stroke()
 }
 for(let i=0;i<n;i++){
   g.save();g.rotate((i+.5)*TAU/n);g.fillStyle='#8b6945';g.fillRect(-.001,-.943,.002,.202);
   g.translate(0,-.842);g.rotate(TAU/8);g.fillStyle='#eabc7d';g.fillRect(-.012,-.012,.024,.024);g.restore()
 }
 return g.canvas;
}
