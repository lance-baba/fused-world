// One articulated mesh plus its shadow. Animate local frames, then pack only
// positions and normals into the same lit vertex format as the floatplane.
function makeTraveller(scene,depth,env,shadows,floor){
  const rig=new THREE.Group(),parts=[],indices=[],paint=[];
  function joint(parent,x,y,z){
    const node=new THREE.Group();node.position.set(x,y,z);parent.add(node);return node;
  }
  let outfit=0;
  const ball=new THREE.SphereGeometry(1,12,9),small=new THREE.SphereGeometry(1,8,6);
  function form(node,color,x,y,z,w,h,d,tilt=0,taper=0){
    const src=w+h+d<.24?small:ball,offset=paint.length/4,c=new THREE.Color(color);
    const p=src.attributes.position.array.slice(),n=src.attributes.normal.array.slice();
    const co=Math.cos(tilt),si=Math.sin(tilt);
    for(let i=0;i<p.length;i+=3){
      const r=1+taper*p[i+1],a=p[i]*w*r,b=p[i+1]*h,e=p[i+2]*d*r;
      p[i]=x+a;p[i+1]=y+b*co-e*si;p[i+2]=z+e*co+b*si;
      const u=n[i]/w,v=n[i+1]/h,l=n[i+2]/d,len=Math.hypot(u,v,l);
      n[i]=u/len;n[i+1]=(v*co-l*si)/len;n[i+2]=(l*co+v*si)/len;
      paint.push(c.r,c.g,c.b,0);
    }
    for(const k of src.index.array)indices.push(k+offset);
    parts.push({node,p,n,outfit,offset:offset*3,cloth:color===coat||color===trim});
  }
  // Horizontal patterns in metres. Superellipse sections give the pack flat
  // panels, the sleeves a little ease and the boot a broad, level sole.
  function sew(node,color,x,z,sections,shape=1,count=12){
    const c=new THREE.Color(color),offset=paint.length/4;
    const p=[],n=[],power=v=>Math.sign(v)*Math.pow(Math.abs(v),shape);
    for(let j=0;j<sections.length;j++){
      const [y,w,d,dz=0,shade=1]=sections[j];
      for(let i=0;i<count;i++){
        const a=i*Math.PI*2/count,xx=power(Math.sin(a)),zz=power(Math.cos(a));
        p.push(x+w*xx,y,z+dz+d*zz);
        const k=shade*(1+.026*Math.cos(5*a+j*1.3));
        paint.push(c.r*k,c.g*k,c.b*k,0);
        if(j){
          const u=offset+j*count+i,v=offset+j*count+(i+1)%count;
          indices.push(u-count,v-count,u,v-count,v,u);
        }
      }
    }
    for(let j=0;j<sections.length;j++)for(let i=0;i<count;i++){
      const a=(j*count+(i+count-1)%count)*3,b=(j*count+(i+1)%count)*3;
      const l=(Math.max(0,j-1)*count+i)*3,h=(Math.min(sections.length-1,j+1)*count+i)*3;
      const dx=p[b]-p[a],dz=p[b+2]-p[a+2],dy=p[h+1]-p[l+1];
      const nx=-dz*dy,ny=dz*(p[h]-p[l])-dx*(p[h+2]-p[l+2]),nz=dx*dy;
      const len=Math.hypot(nx,ny,nz)||1;
      n.push(nx/len,ny/len,nz/len);
    }
    parts.push({node,p:new Float32Array(p),n:new Float32Array(n),outfit,offset:offset*3,cloth:color===coat||color===trim||color===canvas||color===denim});
  }
  const skin=0xd29974,hair=0x382721,coat=0xb65329,trim=0xe5b875,denim=0x304458,
    leather=0x603b27,canvas=0x465e57,sole=0x292522,binding=0x273e39,webbing=0x46332b;
  const body=joint(rig,0,0,0),head=joint(body,0,.612,0);
  form(rig,denim,0,-.006,0,.175,.11,.115);
  sew(body,coat,0,0,[
    [.006,.156,.106,0,.56],[.021,.192,.132,0,.7],[.047,.195,.134],
    [.059,.189,.131,0,.8],[.078,.2,.14],[.124,.199,.13],[.162,.187,.123,0,.85],
    [.205,.193,.128],[.31,.203,.133,-.004],[.423,.221,.131,-.005],
    [.483,.234,.122],[.523,.216,.103,0,.86],[.56,.122,.091,0,.68],[.564,.001,.001]
  ],.83,16);
  // Stand collar, folded scarf, neck and jaw.
  sew(body,0x76371f,0,0,[[.514,.115,.112],[.554,.128,.113],[.594,.118,.106],[.598,.04,.06]],.92);
  sew(body,trim,0,-.01,[[.523,.095,.109],[.54,.128,.112],[.555,.125,.116,0,.74],
    [.572,.119,.112],[.606,.093,.091,-.005],[.61,.053,.055]]);
  form(body,skin,0,.608,0,.065,.09,.068);
  sew(head,skin,0,-.015,[[.006,.018,.027,-.052,.64],[.018,.049,.066,-.035,.83],
    [.049,.077,.084,-.018],[.088,.094,.104,-.005],[.114,.098,.106],
    [.13,.1,.101,0,.76],[.156,.102,.107,0,.88],[.202,.101,.102,0,.79],[.249,.059,.064]],.86,16);
  outfit=1;
  sew(head,hair,0,.039,[[.02,.02,.021,.046],[.044,.073,.066,.022,.65],
    [.079,.1,.093,.005],[.169,.111,.103],[.206,.116,.108,-.007],[.226,.089,.097,-.005]],.89,16);
  outfit=0;
  form(head,skin,0,.098,-.12,.014,.032,.014,-.23);
  form(head,0xcd8765,0,.084,-.129,.016,.012,.013);
  form(head,0x7b4236,0,.056,-.119,.028,.0038,.004);
  form(head,0xc47b61,0,.051,-.119,.018,.0048,.003);
  outfit=1;
  sew(head,0xd8b17a,0,-.012,[[.194,.099,.12],[.197,.183,.192],[.202,.192,.204],
    [.21,.185,.193],[.214,.134,.146],[.23,.127,.137],[.279,.118,.126],
    [.29,.11,.119],[.296,.083,.105],[.291,.001,.001]],.9,24);
  sew(head,leather,0,-.012,[[.212,.134,.146],[.218,.135,.146],[.239,.129,.139]],.9,24);
  // Waxed canvas shell, pocket, flap, rolled blanket and two buckle straps.
  sew(body,canvas,0,.175,[[.075,.01,.018],[.08,.135,.076,0,.54],[.112,.159,.099],
    [.206,.159,.098],[.338,.16,.083],[.377,.132,.069],[.38,.01,.01]],.48,16);
  sew(body,binding,0,.262,[[.121,.112,.014],[.133,.13,.042],[.22,.13,.043],[.243,.124,.028],[.245,.06,.008]],.45);
  sew(body,0x617462,0,.205,[[.244,.14,.093,0,.58],[.257,.156,.102],[.323,.164,.092],
    [.363,.163,.08],[.396,.136,.063],[.399,.055,.05]],.52,16);
  const roll=joint(body,0,.436,.198);roll.rotation.z=Math.PI/2;
  sew(roll,0xc6a164,0,0,[[-.189,.002,.002],[-.188,.046,.046],[-.179,.062,.064],
    [-.122,.066,.067],[-.098,.062,.065,0,.73],[0,.068,.071],[.098,.062,.065,0,.73],
    [.122,.066,.067],[.179,.062,.064],[.188,.046,.046],[.189,.002,.002]]);
  // Leather patch and the lid welt cast narrow baked contact shadows.
  sew(body,0x8b542e,0,.304,[[.266,.033,.005],[.269,.04,.005],[.304,.04,.005,-.004],[.308,.032,.005,-.005]],.46,8);
  form(body,0xc89658,0,.287,.309,.022,.009,.002);
  for(let i=-2;i<=2;i++){
    const x=i*.033;
    form(head,i%2?0x3c2620:0x36231e,x,.123+i*.004,.125-2.2*x*x,.035,.079,.021,.16);
  }
  for(const side of [-1,1]){
    const x=side*.096;
    sew(roll,webbing,0,0,[[x-.015,.065,.067],[x-.013,.067,.07],[x+.013,.067,.07],[x+.015,.065,.067]]);
    sew(body,webbing,x,.288,[[.161,.014,.018],[.24,.015,.021,.003],[.27,.014,.019],
      [.36,.014,.017,-.015],[.43,.014,.01,-.027]],.55,8);
    sew(body,0xc69657,x,.313,[[.191,.021,.005],[.195,.021,.006],[.222,.021,.006],[.225,.02,.004]],.48,8);
    form(body,webbing,x,.207,.319,.013,.011,.002);
    sew(body,webbing,side*.122,0,[[.15,.018,.021,-.092],[.36,.022,.023,-.102],
      [.471,.023,.021,-.1],[.536,.023,.028,-.073],[.555,.022,.054],[.507,.023,.05,.092]],.56,8);
    form(body,0xc2945c,side*.122,.347,-.126,.023,.016,.004);
  }
  outfit=2;
  sew(head,0x185463,0,0,[[.069,.092,.081,.045],[.126,.114,.128,.014],[.17,.12,.132],
    [.224,.105,.119],[.259,.075,.081],[.275,.002,.003]],.93,16);
  form(head,0x163244,0,.123,-.012,.126,.021,.123);
  for(const i of [-1,1]){
    form(head,0x152636,i*.05,.122,-.122,.059,.04,.024);
    form(head,0x599caa,i*.05,.122,-.139,.048,.03,.016);
    form(body,0xd38129,i*.112,.34,.111,.036,.216,.06);
  }
  outfit=0;
  sew(body,0xd69e61,0,0,[[.026,.005,.004,-.133],[.074,.005,.004,-.14],[.16,.005,.004,-.125],
    [.296,.005,.004,-.138],[.42,.005,.004,-.137],[.53,.005,.005,-.105]],.7,6);
  const limbs=[];
  for(const side of [-1,1]){
    const x=side*.106;
    form(head,0x522f21,side*.042,.123,-.112,.015,.009,.007);
    form(head,0x251a17,side*.042,.123,-.118,.006,.007,.003);
    form(head,0xffe9be,side*.04,.126,-.121,.002,.002,.001);
    form(head,hair,side*.042,.142,-.111,.022,.0047,.005);
    form(head,skin,side*.101,.099,.002,.017,.031,.019);
    outfit=1;
    form(head,hair,side*.092,.17,-.034,.021,.054,.051);
    form(head,hair,side*.064,.17,-.086,.031,.042,.02);
    outfit=0;
    form(body,0x89391f,side*.137,.187,-.104,.01,.068,.008,.14);
    const arm=joint(body,side*.21,.491,0),elbow=joint(arm,0,-.301,0);
    sew(arm,coat,0,0,[[-.327,.056,.057],[-.28,.067,.069],[-.26,.065,.063,0,.76],
      [-.225,.07,.071],[-.144,.073,.074],[-.04,.084,.092],[.024,.073,.08],[.055,.045,.058],[.062,.002,.003]]);
    sew(elbow,coat,0,0,[[-.218,.05,.059],[-.19,.056,.061],[-.162,.054,.061,0,.75],
      [-.135,.061,.064],[-.043,.066,.074],[.008,.066,.068],[.04,.047,.05]]);
    sew(elbow,0x843f23,0,0,[[-.242,.048,.05],[-.206,.054,.062],[-.197,.058,.063]]);
    form(elbow,skin,0,-.285,0,.036,.084,.048);
    form(elbow,skin,-side*.027,-.28,-.04,.016,.036,.018);
    const hip=joint(rig,x,-.021,0),knee=joint(hip,0,-.418,0),foot=joint(knee,0,-.406,0);
    sew(hip,denim,0,0,[[-.46,.067,.069],[-.408,.077,.081],[-.36,.081,.088,0,.81],
      [-.327,.079,.086],[-.21,.089,.095],[-.087,.099,.115],[.006,.095,.112],[.047,.049,.065]],.88);
    sew(knee,denim,0,0,[[-.352,.059,.063],[-.314,.073,.071],[-.294,.062,.063,0,.71],
      [-.264,.071,.075],[-.218,.07,.072],[-.117,.08,.085,.005],[-.04,.07,.074],
      [-.019,.076,.082,0,.86],[.028,.074,.08],[.06,.058,.066]],.9);
    sew(knee,leather,0,0,[[-.421,.069,.083],[-.359,.063,.075],[-.31,.068,.072],[-.302,.063,.066,0,.62]]);
    sew(foot,leather,0,-.044,[[-.065,.077,.139],[-.044,.077,.141],[-.005,.073,.133],
      [.019,.069,.116,.009],[.04,.064,.081,.039],[.064,.055,.065,.046]],.74);
    sew(foot,sole,0,-.047,[[-.094,.002,.003],[-.091,.072,.139],[-.082,.08,.147],[-.057,.08,.147],
      [-.052,.077,.144,0,1.5]],.68);
    for(let i=0;i<3;i++)form(foot,0x926639,0,.021+i*.009,-.113+i*.017,.049,.005,.006);
    limbs.push({side,arm,elbow,hip,knee,foot});
  }
  const g=new THREE.BufferGeometry(),size=paint.length/4*3;
  const pos=new THREE.BufferAttribute(new Float32Array(size),3),norm=new THREE.BufferAttribute(new Float32Array(size),3);
  g.setAttribute('position',pos);g.setAttribute('normal',norm);
  g.setAttribute('paint',new THREE.Float32BufferAttribute(paint,4));g.setIndex(indices);
  const fabric=new Float32Array(size/3*2);
  for(const {p,offset,cloth} of parts)if(cloth)for(let i=0;i<p.length;i+=3){
    const k=(offset+i)/3*2;
    fabric[k]=p[i]+p[i+2]*.53;fabric[k+1]=p[i+1]+p[i+2]*.22;
  }
  g.setAttribute('uv',new THREE.BufferAttribute(fabric,2));
  const cloth=outdoorMaterial(env,shadows);
  cloth.vertexShader='varying vec2 panel;'+cloth.vertexShader.replace('tint=paint;', 'tint=paint;panel=uv;');
  cloth.fragmentShader='varying vec2 panel;'+cloth.fragmentShader.replace('vec3 r=reflect',`
        vec2 st=panel*72.;
        vec2 footprint=fwidth(st);
        float weft=sin(6.283*st.y+.6*sin(st.x))*.032+sin(3.14*st.x+st.y)*.039;
        float fold=sin(panel.y*91.+sin(panel.x*21.))*sin(panel.x*27.)*.035;
        col*=1.+fold+weft*(1.-smoothstep(.26,.95,max(footprint.x,footprint.y)));
        vec3 r=reflect`);
  cloth.fragmentShader=cloth.fragmentShader.replace('(.14+.62*tint.a)','(.012+.08*tint.a)')
    .replace('.04+.08*fresnel','.008+.02*fresnel');
  const mesh=new THREE.Mesh(g,cloth);
  const caster=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,colorWrite:false,
    vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'void main(){gl_FragColor=vec4(0.);}'}));
  scene.add(mesh);depth.add(caster);
  mesh.frustumCulled=caster.frustumCulled=false;
  // Contact occlusion is much finer than the island shadow texels. One
  // translucent patch follows both ankle joints, fitted to the ground slope.
  const left={value:new THREE.Vector3()},right={value:new THREE.Vector3()};
  const slope={value:new THREE.Vector2()};
  const contact=new THREE.Mesh(new THREE.PlaneGeometry(1.48,1.84),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,forceSinglePass:true,side:THREE.DoubleSide,
    uniforms:{left,right,slope},
    vertexShader:`uniform vec2 slope;varying vec2 local;
      void main(){
        local=position.xy;
        vec3 p=vec3(local.x,dot(slope,local)+.019,local.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`uniform vec3 left,right;varying vec2 local;
      float shoe(vec3 foot){
        vec2 q=(local-foot.xy)*vec2(8.5,5.);
        return exp(-dot(q,q))*foot.z;
      }
      void main(){
        vec2 r=local*vec2(3.3,2.9);
        float occlusion=.25*exp(-dot(r,r))+.52*max(shoe(left),shoe(right));
        gl_FragColor=vec4(.048,.033,.023,occlusion);
      }`
  }));
  contact.frustumCulled=false;contact.name='Boot contact';scene.add(contact);
  function ground(s){
    contact.visible=!s.swimming&&!s.air&&s.y>-.02&&s.pose!=='垂足';
    if(!contact.visible)return;
    if(contact.position.x!==s.x||contact.position.z!==s.z||contact.rotation.y!==-s.face){
      const dx=.28*Math.cos(s.face),dz=.28*Math.sin(s.face);
      const grade=(x,z)=>clamp((floor(s.x+x,s.z+z)-floor(s.x-x,s.z-z))/.56,-.45,.45);
      slope.value.set(grade(dx,dz),grade(-dz,dx));
    }
    contact.position.copy(mesh.position);contact.rotation.y=-s.face;
    for(let i=0;i<2;i++){
      const m=limbs[i].foot.matrixWorld.elements;
      (i?right:left).value.set(m[12],m[14]-.047,1-sstepGL(.103,.27,m[13]));
    }
  }
  function pack(swim){
    rig.updateMatrixWorld(true);
    for(const {node,p,n,offset,outfit} of parts){
      if(outfit===(swim?1:2)){pos.array.fill(0,offset,offset+p.length);continue}
      const m=node.matrixWorld.elements;
      for(let i=0;i<p.length;i+=3){
        for(let j=0;j<3;j++){
          pos.array[offset+i+j]=m[j]*p[i]+m[j+4]*p[i+1]+m[j+8]*p[i+2]+m[j+12];
          norm.array[offset+i+j]=m[j]*n[i]+m[j+4]*n[i+1]+m[j+8]*n[i+2];
        }
      }
    }
    pos.needsUpdate=norm.needsUpdate=true;
  }
  function pose(s,dt){
    const t=s.time,phase=s.phase,pace=s.running?1.37:1,m=s.motion;
    const swing=Math.sin(phase)*m,air=s.air?1:0,swim=s.swimming;
    const a=s.pose,seat=a==='垂足',wave=a==='挥手',sit=a==='坐下',squat=a==='蹲下',dance=a==='舞蹈',reach=a==='伸展';
    const kneel=a==='跪坐',rest=a==='躺下',clap=a==='鼓掌',pick=a==='拾取';
    const bob=Math.sin(t*5),dip=seat?.805:rest?.67:kneel?.64:sit?.73:squat||pick?.445:dance?.065*(1+bob):0;
    const follow=1-Math.exp(-dt*13);
    function rot(node,x=0,y=0,z=0){
      node.rotation.x+=(x-node.rotation.x)*follow;
      node.rotation.y+=(y-node.rotation.y)*follow;
      node.rotation.z+=(z-node.rotation.z)*follow;
    }
    const height=swim?-.19+.043*Math.sin(t*3):.936-dip-.065*swing*swing;
    rig.position.y+=(height-rig.position.y)*follow;
    rot(rig,swim?(s.diving?-1.48:-.58-.46*m):rest?1.52:0);
    body.position.y=.004*Math.sin(t*2);
    const ease=!swim&&!air&&!a?1-m:0;
    const weight=ease*(.022*Math.sin(.77*t+.78)+.008*Math.sin(1.57*t));
    body.position.x=.018*swing+weight;
    body.position.z=.004*ease*Math.sin(t*1.45);
    rot(body,swim?0:pick?-1.05:squat?-.55:a==='鞠躬'?-.98:-.09*m+.013*Math.sin(t*2),swing*.15+ease*.067*Math.sin(.76*t+.74),dance?.21*bob:-weight*1.17);
    rot(head,swim?.58:a==='仰望'?.55:0,a==='张望'?.94*Math.sin(2*t):.08*Math.sin(t)+ease*.21*Math.sin(.88*t+1.1),wave?.12:weight);
    for(const {side,arm,elbow,hip,knee,foot} of limbs){
      const f=side*swing,cycle=phase+(side<0?Math.PI:0);
      let leg=f*.54*pace,bend=.06+.18*m+Math.max(0,-Math.cos(cycle))*m*(s.running?1.1:.62);
      let shoulder=-f*.59*pace-.14+.024*side*Math.sin(t*1.5),curl=.31+.82*m*(pace-.5),spread=.112+.011*Math.sin(t*2.),hand=0;
      if(swim){
        leg=.32*Math.sin(cycle*1.5+t*1.65);bend=.28+.19*Math.cos(cycle*1.5+t*1.65);
        const stroke=t*1.9+phase*.255;
        shoulder=.68+.76*m+.39*Math.cos(stroke);spread=1.07+.46*Math.sin(stroke);
        curl=.36+.31*Math.cos(stroke);hand=-.27;
      }else if(air){
        leg=side>0?.84:-.14;bend=.89;spread=.94;shoulder=.21;
      }else if(rest){
        leg=0;bend=.08;shoulder=.23;spread=.47;
      }else if(kneel){
        leg=1.08;bend=2.69;shoulder=.43;curl=.74;
      }else if(pick){
        leg=1.34;bend=2.36;shoulder=1.38;curl=.15;
      }else if(clap){
        shoulder=1.13;curl=.82;spread=.32;hand=-.98-.28*Math.sin(t*8);
      }else if(seat){
        leg=1.54;bend=1.48+.16*side*Math.sin(t*1.9);shoulder=-.21;curl=.16;spread=.26;
      }else if(sit||squat){
        leg=sit?1.45:1.32;bend=sit?.15:2.36;shoulder=sit?.45:1.02;curl=.68;
      }else if(wave&&side===1){spread=1.78;hand=.95+.45*Math.sin(t*7);curl=.16}
      else if(reach){spread=2.8;curl=.12}
      else if(dance){spread=1.68+side*.84*bob;curl=.65;leg=.33;bend=.57+.34*bob}
      else if(a==='敬礼'&&side===1){spread=1.32;hand=1.97;curl=.36;shoulder=.61}
      shoulder+=side*.118*ease;
      curl+=.095*ease*(1.+side);
      spread+=.037*ease;
      const angle=swim||air||!a?leg+.4*bend:leg;
      rot(hip,angle);rot(knee,-bend);rot(foot,swim?-.94:rest||kneel?-.65:bend-angle,side*-.082);
      rot(arm,shoulder,0,spread*side);rot(elbow,curl,0,hand*side);
    }
    pack(swim);
    for(const o of [mesh,caster]){
      o.position.set(s.x,s.y,s.z);o.rotation.y=-s.face;
    }
    ground(s);
  }
  return {mesh,pose,shift(dy){rig.position.y+=dy},show(on){contact.visible=mesh.visible=caster.visible=on}};
}

const TRAILHEADS={
  walk:[12,23,0],swim:[12,-62,0],trail:[76,376,0],lakeside:[-270,418.2,2.45],
  lotus:[-265,452,0],reef:[12,-62,0],pier:[138,376.6,0],catwalk:[42.6,39.4,-.07],burrow:[37.62,55.1,-.1],duckling:[75.95,26.25,-.04],
  vineyard:[-114,265,0],shrine:[280,541,0],rampart:[-108,503,Math.PI],
  waterfront:[148,395,-1.46],meadow:[38,48,-.32]
};
function createExplorer({navigation,life,scene,depth,env,shadows,camera,orbit,land,canvas,sound,noise,coast}){
  const $=id=>document.getElementById(id),keys=new Set(),look=new Map();
  const s={active:false},pad=$('pad'),menu=$('poses');
  let sequence=0,until=0,shoulder=0;
  const action=$('nearby');
  function nearby(){
    if(s.swimming||s.air)return '';
    if(s.pose==='垂足')return '起身';
    if(s.y>1.3&&s.z>375.48&&s.z<377.15&&Math.min(Math.abs(s.x-138),Math.abs(s.x-176))<1.15)return '坐看海湾';
    return companion()?'打招呼':'';
  }
  function companion(){
    const sites=s.z<100?life.wildlife.groups:land.regions?.sites;
    if(!sites)return;
    for(const group of sites){
      const site=group.site||group;
      if(Math.hypot(s.x-site.x,s.z-site.z)<(group.site?4.1:5.6)&&
         (s.z>=100||life.enabled.value))return site;
    }
  }
  function interact(){
    const choice=nearby();
    if(!choice)return;
    menu.hidden=true;
    if(choice==='起身'){s.pose='';return}
    if(choice==='坐看海湾'){
      s.pose='垂足';s.face=0;
    }else{
      const site=companion();
      s.face=Math.atan2(site.x-s.x,s.z-site.z);
      if(Math.cos(s.face-s.yaw)<.7)s.yaw=s.face;
      s.pose='挥手';s.greeting=++sequence;until=s.time+2.1;
    }
  }
  action.onclick=interact;
  let boom=0,focus=0,first=false;
  let dive,hero,stick=null,dx=0,dz=0,sprint=false,hold='',zoom=1,elevation=.21;
  function floor(x,z){
    const u=Math.abs(x+8*Math.sin(.055*z)+7*Math.sin(.09*z))-163;
    const v=z-163+12*Math.sin(.037*x)+4*Math.cos(.124*x);
    const rim=Math.hypot(Math.max(0,u),Math.max(0,v))+Math.min(Math.max(u,v),0)-44;
    let h=Math.min(shoreBed(x,z),-.18*rim);
    if(z>=64)h=Math.max(h,land.bed(x,z));
    if(Math.abs(x+265)<28.5&&z>404.5&&z<416.6)h=Math.max(h,2.33);
    if(Math.abs(x+270)<3.5&&z>=416.6&&z<419.5)
      h=Math.max(h,2.38-.285*Math.round((z-416.5)/.44));
    if(Math.abs(x+254)<3.5&&z>419.55&&z<426.45)h=Math.max(h,1.65);
    // Landings and steps use the same centres and treads as the visible mesh.
    if(Math.abs(x+254)<1.4&&z>=416.45&&z<419.55)
      h=Math.max(h,2.26-.16*clamp(Math.round((z-416.51)/.4),0,4));
    if(Math.abs(x-159)<39.5&&Math.abs(z-395)<2.66)h=Math.max(h,2.27);
    if(z>=397.16&&z<402.34&&x>126&&x<190&&Math.abs((x-118)%20-10)<1.55)
      h=Math.max(h,2.35+.183*clamp(Math.round((z-397.48)*2),0,9));
    if(z>375.48&&z<393.25&&(Math.abs(x-138)<1.68||Math.abs(x-176)<1.68))h=Math.max(h,1.395);
    const shrine=Math.max(Math.abs(x-280),Math.abs(z-522));
    if(shrine<5.9)h=Math.max(h,25.155+.224*Math.min(4,Math.floor((5.9-shrine)/.345)));
    if(z<0&&z> -307&&Math.abs(x)<185){
      const k=Math.floor((z+320)/.75)*512+Math.floor((x+192)/.75);
      h=Math.max(h,(coast()[k*4]-80)*.25);
    }
    if(Math.abs(x-76)<3.28&&Math.abs(z-350)<43&&s.y>7)h=Math.max(9.345,h);
    return h;
  }
  function reset(){
    dx=dz=0;stick=null;hold='';look.clear();keys.clear();
    $('knob').style.transform='none';
  }
  function labels(){
    $('pace').textContent=s.swimming?'下潜':sprint?'步行':'奔跑';
    $('rise').textContent=s.swimming?'上浮':'跳跃';
    $('act').textContent=s.swimming?'回岸':'动作';
    menu.hidden=true;
  }
  function start(name){
    reset();sprint=false;zoom=1;elevation=.21;
    if(!hero){
      hero=makeTraveller(scene,depth,env,shadows,floor);
      dive=makeDiveScene(hero.mesh,floor,noise);
    }
    const [x,startZ,yaw]=TRAILHEADS[name];
    // Leave enough room for the caudal fin on tall phones during a turn.
    const z=startZ+(name==='reef'?clamp((.50-camera.aspect)*1.72,0,.18):0);
    perspective(false);
    Object.assign(s,{active:true,greeting:0,x,z,y:10,face:yaw,yaw,vy:0,time:0,phase:0,motion:0,
      air:false,swimming:false,diving:false,depth:0,running:false,pose:''});
    if(['catwalk','burrow','duckling'].includes(name)){
      elevation=.34;zoom=.8;
    }
    if(name==='pier')s.yaw=-.86;
    const bed=floor(x,z);
    s.swimming=bed< -1.25;s.y=s.swimming?0:bed;
    if(name==='reef'||name==='lotus'){s.depth=Math.min(2.6,-bed-.73);perspective(true)}
    hero.show(true);hero.pose(s,1);
    $('travel').hidden=false;$('panelhide').click();labels();update(0);
  }
  function stop(){
    if(!s.active)return;
    reset();s.active=s.diving=s.swimming=false;s.depth=0;
    hero.show(false);$('travel').hidden=true;$('surface').style.opacity=0;
  }
  function perspective(on){
    first=on;
    $('perspective').textContent=on?'跟随':'第一人称';
    $('perspective').setAttribute('aria-pressed',String(on));
    elevation=on?(companion()?.48:.053):.21;
    boom=0;
  }
  $('perspective').onclick=()=>perspective(!first);
  function jump(){
    if(!s.active||s.swimming||s.air)return;
    s.pose='';s.air=true;s.vy=4.45;menu.hidden=true;
    sound.cue('jump');
  }
  for(const name of ['挥手','敬礼','鼓掌','张望','仰望','伸展','鞠躬','蹲下','拾取','坐下','跪坐','躺下','舞蹈','站立']){
    const b=document.createElement('button');b.textContent=name;
    b.onclick=()=>{if(first)perspective(false);s.pose=name==='站立'?'':name;menu.hidden=true};
    menu.appendChild(b);
  }
  $('act').onclick=()=>{if(s.swimming)orbit.setView('walk');else menu.hidden=!menu.hidden};
  $('leave').onclick=()=>orbit.setView('panorama');
  $('pace').onclick=()=>{if(!s.swimming){sprint=!sprint;labels()}};
  $('rise').onclick=jump;
  for(const id of ['pace','rise']){
    const b=$(id);
    b.onpointerdown=e=>{if(s.swimming){hold=id;b.setPointerCapture(e.pointerId)}};
    b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>{if(hold===id)hold=''};
  }
  function steer(e){
    if(e.pointerId!==stick)return;
    const box=pad.getBoundingClientRect(),r=box.width*.32;
    dx=(e.clientX-box.left-box.width/2)/r;dz=(box.top+box.height/2-e.clientY)/r;
    const len=Math.max(1,Math.hypot(dx,dz));dx/=len;dz/=len;
    $('knob').style.transform='translate('+dx*r+'px,'+(-dz*r)+'px)';
  }
  pad.onpointerdown=e=>{stick=e.pointerId;pad.setPointerCapture(stick);steer(e)};
  pad.onpointermove=steer;
  pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=e=>{
    if(e.pointerId===stick){dx=dz=0;stick=null;$('knob').style.transform='none'}
  };
  window.addEventListener('keydown',e=>{
    if(!s.active||e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==='INPUT')return;
    if(e.code==='Escape')return $('leave').click();
    if(e.code==='KeyF'&&!e.repeat)interact();
    if(e.code==='KeyV'&&!e.repeat)perspective(!first);
    if(e.code==='Space'){e.preventDefault();if(!e.repeat)jump()}
    keys.add(e.code);
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',reset);
  document.addEventListener('visibilitychange',reset);
  function distance(){
    const [a,b]=look.values();
    return Math.hypot(a.x-b.x,a.y-b.y);
  }
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel','wheel']){
    canvas.addEventListener(type,e=>{
      if(!s.active)return;
      e.stopImmediatePropagation();
      if(type==='wheel'){e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.001),.65,2);return}
      const k=e.pointerId,prev=look.get(k),p={x:e.clientX,y:e.clientY};
      if(type==='pointerdown'){canvas.setPointerCapture(k);look.set(k,p);menu.hidden=true}
      else if(type==='pointermove'&&prev){
        const pinch=look.size===2?distance():0;
        look.set(k,p);
        if(pinch)zoom=clamp(zoom*pinch/Math.max(1,distance()),.65,2);
        else{s.yaw-=(p.x-prev.x)*.006;elevation=clamp(elevation+(p.y-prev.y)*.004,first?-1.18:-.17,1.05)}
      }else look.delete(k);
    },{capture:true,passive:false});
  }
  function update(dt){
    if(!s.active)return;
    s.time+=dt;
    if(s.greeting&&(s.time>=until||s.pose!=='挥手')){
      if(s.pose==='挥手')s.pose='';
      s.greeting=0;
    }
    const key=k=>+keys.has('Key'+k);
    const x=dx+key('D')-key('A'),z=dz+key('W')-key('S'),len=Math.hypot(x,z);
    const moving=len>.12;
    s.running=!s.swimming&&(sprint||keys.has('ShiftLeft')||keys.has('ShiftRight'));
    const speed=(s.swimming?2.35:s.running?5.7:1.82)*(moving?Math.min(1,len):0);
    const ox=s.x,oz=s.z,oy=s.y;
    if(moving){
      s.pose='';menu.hidden=true;
      const dir=s.yaw+Math.atan2(x,z),diff=dir-s.face;
      s.face+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-dt*14));
      const nx=clamp(s.x+Math.sin(dir)*speed*dt,-585,585),nz=clamp(s.z-Math.cos(dir)*speed*dt,-285,784);
      navigation.move(s,nx,nz,floor);
    }
    if(s.pose==='垂足')s.z+=(375.69-s.z)*(1-Math.exp(-dt*7));
    const travel=s.pose==='垂足'?0:Math.hypot(s.x-ox,s.z-oz);
    const stride=dt?Math.min(1,travel/(dt*(s.running?4.2:1.5))):0;
    s.motion+=(stride-s.motion)*(1-Math.exp(-dt*12));
    const bed=reefBed(s.x,s.z,floor(s.x,s.z)),was=s.swimming;
    s.swimming=bed<(was?-1.05:-1.25)&&s.y<.15;
    if(was!==s.swimming){hold='';labels();s.pose='';sound.cue('splash')}
    if(s.swimming){
      const delta=+(hold==='pace'||!!key('Q'))-+(hold==='rise'||!!key('E'));
      s.depth=clamp(s.depth+delta*dt*1.75,0,Math.min(9,-bed-.73));
      s.y=-s.depth;s.air=false;s.vy=0;
    }else{
      s.depth=0;
      if(s.air||s.y>bed+.23&&!was){
        s.vy-=9.81*dt;s.y+=s.vy*dt;s.air=true;
        if(s.y<=bed){s.air=false;s.vy=0;s.y=bed;sound.cue('step')}
      }else s.y=bed;
    }
    s.diving=s.depth>.48;
    const step=Math.floor(s.phase/Math.PI);
    // Advance from real travel, so pushing a wall cannot trigger footsteps.
    s.phase+=travel*(s.running?2.25:3.69);
    const stone=(Math.abs(s.x-76)<3.3&&bed>8&&Math.abs(s.z-350)<43)||
      (s.z>392&&s.z<402&&s.x>119&&s.x<199)||(s.z>404&&s.z<420&&Math.abs(s.x+265)<29);
    const footfall=s.swimming||bed<0?'water':stone?'stone':bed>.6?'grass':'sand';
    if(!s.air&&Math.floor(s.phase/Math.PI)!==step)sound.cue(footfall);
    // Keep the pelvis continuous when the origin changes from feet to waterline.
    if(was!==s.swimming)hero.shift(oy-s.y);
    hero.pose(s,dt);
    const label=nearby();
    if(action.textContent!==label){action.textContent=label;action.hidden=!label}
    const low=['垂足','躺下','跪坐','坐下'].includes(s.pose);
    const target=s.y+(s.swimming?(first&&!s.diving?.35:0):low?(first?.84:.58):first?1.65:1.04);
    if(!dt||s.diving!==s.submerged||s.air||!boom)focus=target;
    else focus+=(target-focus)*(1-Math.exp(-dt*14));
    s.submerged=s.diving;
    const sin=Math.sin(s.yaw),cos=Math.cos(s.yaw),tilt=Math.cos(elevation);
    if(first){
      camera.position.set(s.x,s.diving?Math.min(-.32,focus):Math.max(.36,focus),s.z);
      camera.lookAt(s.x+sin*tilt,camera.position.y-Math.sin(elevation),s.z-cos*tilt);
    }else{
      const dist=(s.swimming?3.8:4.1)*zoom;
      const vx=-sin*dist*tilt,vz=cos*dist*tilt;
      let cy=focus+dist*Math.sin(elevation);
      if(s.diving)cy=Math.min(-.35,cy+.35);
      else cy=Math.max(s.swimming?.61:.32,cy);
      const free=navigation.clearance(s.x,focus,s.z,vx,cy-focus,vz,dist,floor);
      // Retract immediately, ease back once the obstruction clears.
      boom=!dt||!boom||free<boom?free:boom+(free-boom)*(1-Math.exp(-dt*5));
      const k=Math.max(.025,boom/dist);
      const y=focus+(cy-focus)*k;
      camera.position.set(s.x+vx*k,s.diving?Math.min(-.31,y):Math.max(.27,y),s.z+vz*k);
      // Frame a nearby animal beside the backpack instead of behind it.
      const pet=companion();
      const off=pet&&s.z<100?.35:0;
      shoulder+=(off-shoulder)*(!dt?1:1-Math.exp(-dt*6));
      const slide=shoulder*Math.min(1,boom/3);
      camera.lookAt(s.x+cos*slide,focus,s.z+sin*slide);
    }
    s.cameraDistance=first?0:boom;
    hero.mesh.visible=!first&&boom>.86;
    $('surface').style.opacity=camera.position.y<0?'1':'0';
  }
  return {state:s,start,stop,update,view:()=>s.active&&s.diving?dive(camera,s.time):scene,get active(){return s.active}};
}

// Underwater pass uses the same height samples and character. A small moving
// patch avoids drawing the above-water sky and every building through the sea.
function makeDiveScene(player,floor,noise){
  const scene=new THREE.Scene(),clock={value:0};
  const lakeMode={value:0};
  const mat=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{time:clock,grain:{value:noise},lakeMode},
    vertexShader:`varying vec3 world;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`uniform float time;uniform sampler2D grain;uniform float lakeMode;varying vec3 world;
      ${REEF_LIGHT}
      void main(){
        vec3 ray=world-cameraPosition;
        float r=length(ray);
        vec3 d=ray/r;
        vec3 haze=vec3(.012,.175,.214)*exp(.07*cameraPosition.y);
        vec3 col=lakeMode>.5?haze:seaLight(d,time);
        if(r>19.){
          vec2 p=cameraPosition.xz+d.xz*(-cameraPosition.y)/max(.06,d.y);
          float ripple=texture2D(grain,p*.049+time*.014).r;
          float gleam=texture2D(grain,p*.128-time*.007).g;
          float windowLight=smoothstep(.45,.88,d.y+.27*(ripple-.5));
          float shaft=pow(max(0.,dot(d,normalize(vec3(.4,1.,-.33)))),12.);
          col+=vec3(.26,.68,.68)*windowLight*(.28+gleam*.78)+vec3(.51,.79,.69)*shaft*ripple;
          col+=vec3(.035,.1,.083)*smoothstep(-.06,.45,d.y)*gleam;
          if(lakeMode<.5){
            float ocean=smoothstep(.51,.78,d.y+.24*(ripple-.5)+.08*(gleam-.5));
            // Stretch a moving caustic field along the sun direction.
            vec2 proj=d.xz-d.y*vec2(.385,-1.123);
            vec2 uv=proj/max(.14,length(proj));
            vec3 streak=texture2D(grain,uv*.36+time*.003).rgb;
            float visible=pow(max(0.,dot(d,normalize(vec3(.25,.65,-.73)))),3.);
            float shafts=visible*dot(streak,vec3(.68,.83,.41));
            col=seaLight(d,time)*(.55+.48*streak.r+.25*shafts);
            col+=vec3(.076,.32,.315)*pow(shafts,2.)*(.52+ripple);
            col+=vec3(.17,.72,.78)*ocean*(.13+gleam*gleam*1.82);
          }
        }else{
          vec2 p=world.xz;
          vec4 n=texture2D(grain,p*.031);
          vec4 grit=texture2D(grain,p*.44);
          float reef=smoothstep(.4,.63,n.r*.76+grit.r*.24);
          vec3 sand=mix(vec3(.38,.43,.27),vec3(.035,.118,.095),reef);
          vec2 uv=p*.074+vec2(time*.012,-time*.015)+n.gb*.041;
          float a=texture2D(grain,uv).b,b=texture2D(grain,uv.yx*1.24-time*.012).b;
          float caustic=1.-smoothstep(0.,.135,abs(a+b-1.));
          col=mix(sand*(.44+.67*grit.g+caustic*.65)*vec3(.51,.97,1.),haze,smoothstep(2.,15.,r));
          if(lakeMode<.5)col=throughWater(sand*vec3(.35,.83,.98)*(.49+grit.g*.47+caustic*.88),world,time);
        }
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const dome=new THREE.Mesh(new THREE.SphereGeometry(24,24,16),mat);
  const grid=new THREE.PlaneGeometry(36,36,48,48);
  grid.rotateX(-Math.PI/2);
  const bottom=new THREE.Mesh(grid,mat),p=grid.attributes.position;
  bottom.frustumCulled=false;
  const swimmer=new THREE.Mesh(player.geometry,player.material);
  swimmer.frustumCulled=false;
  scene.add(dome,bottom,swimmer);
  const schools=new Map();
  let current,garden,lens;
  const colors=[],idx=[],sphere=new THREE.SphereGeometry(1,8,5);
  const verts=sphere.attributes.position.array;
  function piece(tint){
    const base=colors.length/4,c=new THREE.Color(tint);
    for(const k of sphere.index.array)idx.push(k+base);
    for(let j=0;j<verts.length;j+=3)colors.push(c.r,c.g,c.b,.38);
    return base*3;
  }
  const bubbles=Array.from({length:14},()=>piece(0xbfe4ed));
  const shoal=new THREE.BufferGeometry(),xyz=new THREE.BufferAttribute(new Float32Array(colors.length/4*3),3);
  shoal.setAttribute('position',xyz);
  shoal.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(colors.length/2),2));
  shoal.setAttribute('normal',new THREE.Float32BufferAttribute(Array.from({length:colors.length/4},()=>[0,.87,.49]).flat(),3));
  shoal.setAttribute('paint',new THREE.Float32BufferAttribute(colors,4));shoal.setIndex(idx);
  const foam=new THREE.Mesh(shoal,player.material);foam.frustumCulled=false;scene.add(foam);
  function oval(k,x,y,z,w,h,d){
    for(let i=0;i<verts.length;i+=3){
      xyz.array[k+i]=x+w*verts[i];xyz.array[k+i+1]=y+h*verts[i+1];xyz.array[k+i+2]=z+d*verts[i+2];
    }
  }
  const fishBed=(x,z)=>reefBed(x,z,floor(x,z));
  return function(camera,t){
    clock.value=t;dome.position.copy(camera.position);
    swimmer.visible=player.visible;
    swimmer.position.copy(player.position);swimmer.rotation.copy(player.rotation);
    const x=Math.round(camera.position.x),z=Math.round(camera.position.z);
    if(bottom.position.x!==x||bottom.position.z!==z||!p.version){
      bottom.position.set(x,0,z);
      for(let i=0;i<p.count;i++)p.setY(i,floor(x+p.getX(i),z+p.getZ(i)));
      p.needsUpdate=true;
    }
    const distance=Math.hypot(camera.position.x-12,camera.position.z+62.55);
    if(!garden&&distance<17)garden=coralGarden(scene,clock,noise,floor);
    if(garden)garden(t,camera,player,distance);
    if(distance<1.25&&!lens)lens=reefLens();
    scene.lens=!player.visible&&distance<1.25?lens:null;
    const head=player.rotation.y;
    const lake=Math.hypot(.6*(player.position.x+265),player.position.z-467)<47||
      Math.hypot(.83*(player.position.x-273),player.position.z-678)<58;
    lakeMode.value=lake?1:0;
    if(!schools.has(lake)){
      const types=lake?LAKE_FISH:SEA_FISH.slice(0,24);
      const motion=fishMotion(types,true);
      const mesh=new THREE.Mesh(fishGeometry(types,true),motion.skin);
      mesh.frustumCulled=false;scene.add(mesh);
      schools.set(lake,{mesh,motion});
    }
    if(current)current.mesh.visible=false;
    current=schools.get(lake);current.mesh.visible=true;
    current.motion.update(t,null,player,fishBed);
    foam.visible=player.visible;
    if(!foam.visible)return scene;
    for(let i=0;i<bubbles.length;i++){
      const k=(t*.61+i*.167)%1,r=.009+.012*k;
      const y=player.position.y+.11+k*2.3;
      oval(bubbles[i],player.position.x-.67*Math.sin(head)+.07*Math.sin(i*4+t),y,
        player.position.z-.67*Math.cos(head)+.08*Math.cos(i),r,y<0?r:0,r);
    }
    xyz.needsUpdate=true;
    return scene;
  };
}
