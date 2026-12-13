field('spire',0,2);
const windGate={x:-8,z:8.3};
let ruins;
const restoration=chapter('重建家园','共筑 · 风门',()=>{
  note(['湖畔残垣　修补梁柱需要 2 香杉木。','重立门架　需 1 晶砂与 6 风币点亮风门。','风门已复苏。穿门可乘风横越青岚湖。'][purse.spire]);
  note(stock());
  entry(purse.spire===2?'前往风门':'前往工地',()=>travel(siteTrip),'on');
});
function makeGate(){
  const foundation=batch(),beam=batch(),light=batch();
  for(const side of [-1,1]){
    const x=side*2;
    foundation.lathe(x,0,0,[[-2,.78],[.48,.71],[.55,.61],[1.3,.46],[1.48,.57]],8,0x71887c);
    for(let j=0;j<5;j++)foundation.orb(x+.34*sin(j*2),.12,-.48*j,.36,.31,.26,0x8a9284);
    beam.lathe(x,1.42,0,[[0,.38],[2.65,.29],[2.94,.54]],8,0x883e27);
    beam.rod([x,3.41,0],[.95*side,4.52,0],.12,0xd4883e);
    beam.rod([0,4.48,0],[3.23*side,4.73,0],.27,0x326266,.134,8);
    for(let j=0;j<4;j++)light.ring(x,j*.49+2,0,.45,.033,0xffdc72,0,16);
    light.face([x-.24,4,0],[x+.24,4,0],[x+.27,1.52,0],[x,1.88,0],0x38abb5);
  }
  light.ring(0,3.97,0,.58,.078,0xffd947);
  light.lathe(0,3.43,0,[[0,0],[.53,.28],[1,0]],6,0x6cffee);
  const y=bed(windGate.x,windGate.z);
  return [foundation,beam,light].map(g=>{const m=g.mesh(scene);m.position.set(windGate.x,y,windGate.z);return m});
}
events.push({draw(){
  if(distanceTo(windGate)>44||(!purse.spire&&trip?.id!==restoration&&distanceTo(windGate)>18)){
    if(ruins)ruins.forEach(m=>m.visible=false);
    return;
  }
  ruins??=makeGate();
  ruins[0].scale.y=purse.spire?1:.46;
  ruins.forEach((m,j)=>m.visible=j<=purse.spire);
  ruins[2].position.z=windGate.z+sin(s.time*2)*.07;
}});
function siteTrip(local=false){
  if(!local)arrive(windGate.x,windGate.z+4.4);
  const close=()=>!s.air&&!s.swimming&&distanceTo(windGate)<2.1;
  return {id:restoration,
    hud(){
      label('goal','风门修复　'+purse.spire+' / 2');pointTo(windGate,'风门');
      return close()?['架梁','点亮','乘风'][purse.spire]:'';
    },
    act(){
      if(!close())return;
      if(purse.spire===2){
        stopTrip();
        arrive(windGate.x,windGate.z-1.2);
        s.air=s.glide=true;s.vy=20;s.tailwind=1.25;s.y=max(1,s.y);s.swimming=false;
        ringBell(3);message('借风横渡青岚湖');return;
      }
      if(!exchange(purse.spire?{sand:-1,coins:-6}:{wood:-2},{spire:purse.spire+1}))
        return message(purse.spire?'需 1 晶砂和 6 风币':'需要 2 份香杉木');
      sound.cue('stone');message(purse.spire===2?'跨湖风路已开':'梁柱已修复');
    }
  };
}
