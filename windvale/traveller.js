// Articulated rig adapted from fused-world v5.4.2. Metres, facing local -Z.
function makeTraveller(scene,floor,role=0){
  const inkRGB=color;
  const rig=new THREE.Group(),parts=[],indices=[],paint=[];
  function joint(parent,x,y,z){
    const node=new THREE.Group();node.position.set(x,y,z);parent.add(node);return node;
  }

  const ball=new THREE.SphereGeometry(1,role?9:12,role?7:9),small=new THREE.SphereGeometry(1,role?6:8,role?5:6);
  function form(node,color,x,y,z,w,h,d,tilt=0,taper=0){
    const src=w+h+d<.24?small:ball,offset=paint.length/4,dye=inkRGB(color);
    const p=src.attributes.position.array.slice(),n=src.attributes.normal.array.slice();
    const co=Math.cos(tilt),si=Math.sin(tilt);
    for(let i=0;i<p.length;i+=3){
      const r=1+taper*p[i+1],a=p[i]*w*r,b=p[i+1]*h,e=p[i+2]*d*r;
      p[i]=x+a;p[i+1]=y+b*co-e*si;p[i+2]=z+e*co+b*si;
      const u=n[i]/w,v=n[i+1]/h,l=n[i+2]/d,len=Math.hypot(u,v,l);
      n[i]=u/len;n[i+1]=(v*co-l*si)/len;n[i+2]=(l*co+v*si)/len;
      paint.push(...dye,3);
    }
    for(const k of src.index.array)indices.push(k+offset);
    parts.push({node,p,n,offset:offset*3,cloth:color===coat||color===trim});
  }
  // Horizontal patterns in metres. Superellipse sections give the pack flat
  // panels, the sleeves a little ease and the boot a broad, level sole.
  function sew(node,color,x,z,sections,shape=1,count=12){
    const dye=inkRGB(color),offset=paint.length/4;
    const p=[],n=[],power=v=>Math.sign(v)*Math.pow(Math.abs(v),shape);
    for(let j=0;j<sections.length;j++){
      const [y,w,d,dz=0,shade=1]=sections[j];
      for(let i=0;i<count;i++){
        const a=i*Math.PI*2/count,xx=power(Math.sin(a)),zz=power(Math.cos(a));
        p.push(x+w*xx,y,z+dz+d*zz);
        const k=shade*(1+.026*Math.cos(5*a+j*1.3));
        paint.push(dye[0]*k,dye[1]*k,dye[2]*k,3);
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
    parts.push({node,p:new Float32Array(p),n:new Float32Array(n),offset:offset*3,cloth:color===coat||color===trim||color===canvas||color===denim});
  }
  const skin=[0xf3b489,0xffbd85,0xc37a52][role],hair=[0x27283e,0x653626,0x797069][role],
    coat=[0x205875,0xffe9bd,0x986146][role],trim=[0xe24524,0x26826c,0x223f51][role],denim=[0x293651,0x4d5344,0x453431][role],
    leather=0x623c33,canvas=0x465e57,sole=0x292522,binding=0x273e39,webbing=0x46332b;
  const body=joint(rig,0,0,0),head=joint(body,0,.612,0);
  // Hand-cut panels anchored to the joint. The cross section follows the
  // taper and the seam without introducing another mesh or material.
  function braid(node,col,path,depth=.54){
    const start=paint.length/4,p=[],n=[],dye=inkRGB(col),steps=6;
    for(let j=0;j<path.length;j++){
      const [x,y,z,w]=path[j],a=path[max(0,j-1)],b=path[min(j+1,path.length-1)];
      const dir=new V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
      const u=new V(dir.y,-dir.x,0).normalize(),v=new V().crossVectors(dir,u);
      for(let i=0;i<steps;i++){
        const t=TAU*i/steps,c=cos(t),r=sin(t);
        const f=u.clone().multiplyScalar(c).addScaledVector(v,r*depth);
        const h=u.clone().multiplyScalar(c*depth).addScaledVector(v,r).normalize();
        p.push(x+w*f.x,y+w*f.y,z+w*f.z);n.push(h.x,h.y,h.z);
        paint.push(...tint(dye,.89+.17*abs(c)),3);
        const k=start+j*steps+i,l=start+j*steps+(i+1)%steps;
        if(j)indices.push(k-steps,k,l,l,l-steps,k-steps);
      }
    }
    parts.push({node,p,n,offset:3*start});
  }
  const plume=joint(head,.072,.236,.061);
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

  sew(head,hair,0,.039,[[.02,.02,.021,.046],[.044,.073,.066,.022,.65],
    [.079,.1,.093,.005],[.169,.111,.103],[.206,.116,.108,-.007],[.226,.089,.097,-.005]],.89,16);

  form(head,skin,0,.098,-.12,.014,.032,.014,-.23);
  form(head,0xcd8765,0,.084,-.129,.016,.012,.013);
  form(head,0x7b4236,0,.056,-.119,.028,.0038,.004);
  form(head,0xc47b61,0,.051,-.119,.018,.0048,.003);

  // The courier carries a sun-coloured sash, a coral scarf and a high knot.
  form(head,hair,0,.188,.002,.123,.102,.132);
  if(role===1){
    sew(head,0xd09640,0,0,[[.153,.139,.14],[.162,.286,.287],[.181,.277,.273],[.196,.153,.147],
      [.261,.129,.128],[.299,.097,.097],[.31,0,0]],.92,18);
    sew(head,0x158577,0,0,[[.193,.158,.149],[.225,.146,.141]],.93,18);
    for(let i=0;i<5;i++)form(head,hair,.063,.081-i*.059,.095,.048-i*.004,.061,.05);
    form(head,0xf48139,.064,-.147,.109,.043,.021,.047);
    for(let i=-2;i<=2;i++)form(head,ivory,.156,.228+.028*sin(i*1.256),.026*cos(i*1.256),.02,.016,.017);
    sew(body,0x357965,0,0,[[-.43,.299,.254,0,.66],[-.401,.315,.27],[-.38,.316,.271,0,.83],
      [-.347,.301,.249],[-.126,.249,.198],[.072,.208,.145]],.9,16);
    sew(body,0xffda73,0,0,[[-.378,.316,.275],[-.348,.308,.255]],.9,16);
  }else if(role===2){
    sew(head,0x244e5e,0,.007,[[.168,.126,.138],[.196,.141,.15],[.267,.12,.124],[.304,.063,.076],[.309,.0,.0]]);
    sew(head,0xf0aa4b,0,.007,[[.183,.135,.15],[.202,.144,.157]]);
    sew(head,0xd0baa2,0,-.055,[[-.069,.036,.047,-.039],[-.023,.073,.078,-.018],[.044,.094,.079],[.075,.094,.071]]);
    for(const side of [-1,1])form(head,0xf2d7b4,side*.031,.068,-.136,.039,.015,.016);
    sew(body,0x324f56,0,-.069,[[-.236,.205,.115],[-.212,.206,.121],[.317,.185,.094],[.364,.154,.088]],.52);
    sew(body,0xc48b52,0,-.069,[[-.223,.212,.116],[-.203,.211,.129]],.52);
  }else{
    // A loose knot with two kingfisher plumes, framing the cheekbones.
    form(head,hair,0,.273,.082,.075,.076,.086,.32,.13);
    sew(head,0xc43a24,0,.072,[[.212,.084,.099],[.232,.089,.105],[.25,.082,.096]],.93);
    for(const h of [.22,.246])sew(head,gold,0,.072,[[h,.089,.106],[h+.008,.089,.106]]);
    for(let j=-3;j<=3;j++){
      const x=j*.024,z=.156-j*j*.003;
      braid(head,j%2?0x34354f:0x24223d,[[x*.57,.253,.092,.019],[x,.19,z-.02,.042],
        [x+.009,.106,z,.032],[x+.019,.054,z-.013,.026],[x+.028,.017+.015*cos(j*5),z-.028,.002]]);
    }
    for(const side of [-1,1]){
      braid(head,0x252540,[[side*.061,.256,-.039,.043],[side*.093,.17,-.062,.041],
        [side*.097,.116,-.073,.026],[side*.093,.056,-.072,.017],[side*.082,.021,-.1,.001]]);
      braid(head,0x3a3956,[[side*.026,.281,.086,.024],[side*.084,.232,.076,.024],
        [side*.122,.152,.045,.018],[side*.108,.086,.026,.001]]);
    }
    for(let j=-2;j<=2;j++){
      const u=j*.034;
      braid(head,j%2?0x393754:hair,[[u*.66-.034,.256,-.064,.03],[u-.013,.217,-.11,.038],
        [u+.004,.188,-.122+u*u*5,.026],[u+.024,.148-.019*cos(2*j),-.129+u*u*5,.001]]);
    }
    for(let j=0;j<2;j++){
      const w=j?.155:.096,h=j?.08:.144;
      braid(plume,j?0xed672c:0x24aca6,[[0,0,0,.009],[w*.45,h*.48,.012,.032],
        [w*.82,h*.77,.02,.022],[w,h,.028,.001]],.32);
      braid(plume,0xffdd77,[[0,0,.008,.005],[w*.59,h*.59,.028,.004],[w,h,.031,.001]]);
    }
    form(plume,gold,0,0,.017,.023,.023,.018);
  }
  if(role){
    for(let i=-3;i<=3;i++)form(head,hair,i*.023,.131,.097,.036,.108,.054,-.22+i*.09);
    form(head,hair,-.089,.145,-.077,.045,.104,.043,.22);
    form(head,hair,.089,.154,-.073,.032,.079,.052,.21);
  }
  for(const s of [-1,1])form(head,0xffd360,s*.105,.079,.0,.012,.024,.015);
  sew(body,0x163658,0,0,[[-.116,.234,.156],[-.087,.231,.153],[.107,.18,.125]],.88,16);
  sew(body,0xf5ad42,0,0,[[-.113,.235,.157],[-.09,.233,.156]],.88,16);
  sew(body,leather,0,0,[[.055,.206,.147],[.128,.2,.14]],.84,16);
  sew(body,0xffcb62,0,0,[[.112,.205,.144],[.128,.205,.146]],.84,16);
  form(body,0x964d2b,.18,.074,.104,.085,.104,.054);
  form(body,0xffbf59,.18,.097,.151,.024,.029,.015);
  sew(body,trim,0,0,[[.35,.212,.153],[.431,.252,.166],[.512,.264,.14],[.575,.149,.131]],.86,16);
  sew(body,0xffb24c,0,0,[[.342,.213,.154],[.363,.223,.158]],.86,16);
  form(body,0xfec359,0,.437,.166,.051,.058,.014);
  form(body,0x1d6767,0,.437,.173,.031,.037,.016);
  if(!role){
    // Folded ochre lining and scalloped embroidery on the vermilion mantle.
    for(const side of [-1,1]){
      for(let i=0;i<3;i++){
        const x=side*(.029+.056*i),z=-.164+.009*i*i;
        braid(body,0xffcc64,[[x-.027,.411,z-side*.006*i,.003],[x,.378,z,.008],[x+.027,.411,z+side*.006*i,.003]]);
      }
      braid(body,0xb32d24,[[side*.169,.515,-.111,.013],[side*.106,.505,-.154,.031],[0,.476,-.165,.008]]);
      braid(body,leather,[[side*.179,.365,-.103,.018],[side*.138,.256,-.116,.023],[side*.069,.121,-.142,.017]]);
    }
    form(body,gold,0,.469,-.175,.046,.048,.012);
    form(body,0x167878,0,.469,-.185,.032,.034,.012);
    form(body,0xb6ffdc,.008,.48,-.198,.009,.012,.003);
    form(body,gold,0,.086,-.148,.046,.041,.012);
    form(body,0x683427,0,.086,-.158,.028,.026,.009);
    for(let j=-1;j<=1;j++)for(const side of [-1,1]){
      const x=j*.073,z=side*(.16-.006*j*j);
      braid(body,0x65b5aa,[[x-.031,-.024,z-.004*x*side,.003],[x,-.068,z,.009],[x+.031,-.024,z-.004*x*side,.003]]);
    }
  }
  const scarf=joint(body,-.113,.54,.165),tail=joint(scarf,0,-.243,.068);
  const satchel=joint(body,.026,.155,.156),needle=joint(satchel,0,.142,.141);
  if(!role){
    sew(scarf,0xe43c26,0,0,[[-.25,.07,.015,.068],[-.12,.074,.021,.06],[.01,.061,.036]],.55,8);
    sew(tail,0xf2522d,0,0,[[-.34,.011,.006,.108],[-.248,.074,.012,.064],[0,.066,.019]],.61,8);

    // Stitch a roll-top satchel, a folded chart and a brass compass to the spine.
    sew(satchel,0x492e25,0,0,[[-.046,.081,.034],[0,.139,.074],[.21,.144,.071],[.251,.11,.035]],.54);
    sew(satchel,0xa1502c,0,.014,[[-.028,.126,.071],[.034,.144,.074],[.167,.139,.068],
      [.19,.124,.06],[.205,.102,.04]],.55);
    sew(satchel,0x367670,0,.03,[[.103,.128,.062],[.131,.143,.075],[.221,.138,.07],[.234,.08,.042]],.55);
    sew(satchel,0xf3b34c,0,.03,[[.111,.134,.068],[.12,.144,.072]],.56);
    for(const side of [-1,1]){
      const u=.091*side;
      sew(satchel,0x6e3b22,u,.103,[[-.012,.011,.006],[.112,.014,.008],[.227,.012,.007]],.47);
      form(satchel,0xffbc50,u,.081,.115,.015,.023,.007);
      sew(body,0x713323,.159*side,.017,[[.141,.014,.12],[.415,.015,.129],[.529,.016,.105]],.54);
      for(const h of [.484,.513])sew(body,gold,.163*side,.022,[[h,.016,.101],[h+.009,.017,.103]],.53);
    }
    form(satchel,gold,0,.142,.119,.049,.049,.013);
    form(satchel,0x194045,0,.142,.131,.037,.037,.007);
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      braid(satchel,ivory,[[.025*sin(a),.142+.025*cos(a),.139,.002],[.034*sin(a),.142+.034*cos(a),.139,.004]]);
    }
    for(const d of [-1,1])braid(needle,d===1?0xff6740:ivory,[[0,0,0,.011],[0,d*.032,0,.0001]]);
    // Blanket bound above the map case with two leather loops.
    const roll=joint(satchel,-.022,.268,.04);roll.rotation.z=PI/2;
    sew(roll,0x5b9784,0,0,[[-.178,.008,.008],[-.176,.052,.054],[-.151,.055,.058],[0,.048,.05],[.15,.056,.058],[.176,.05,.05],[.178,.001,.001]],1,10);
    for(const side of [-1,1]){
      const u=.096*side;
      sew(roll,0x693520,0,0,[[u-.014,.055,.058],[u+.014,.055,.058]],1,10);
      form(roll,0xffbf68,0,u,.055,.009,.012,.005);
      sew(roll,0xeac47d,0,0,[[side*.151,.057,.059],[side*.161,.056,.058]],1,10);
    }
    sew(satchel,0xffd788,.15,.024,[[.019,.027,.027],[.298,.031,.031],[.301,.006,.006]]);
    for(const h of [.092,.164,.231])sew(satchel,leather,.15,.024,[[h,.037,.037],[h+.015,.037,.037]]);
    for(const h of [-.232,-.208])sew(tail,0xffba44,0,.066,[[h,.055,.014,.02],[h+.012,.057,.014,.02]],.55,8);
  }
  sew(body,0xd69e61,0,0,[[.026,.005,.004,-.133],[.074,.005,.004,-.14],[.16,.005,.004,-.125],
    [.296,.005,.004,-.138],[.42,.005,.004,-.137],[.53,.005,.005,-.105]],.7,6);
  const limbs=[],eyes=[];
  for(const side of [-1,1]){
    const x=side*.106;
    const eye=joint(head,0,.123,0);eyes.push(eye);
    form(eye,0xffebcb,side*.042,0,-.113,.019,.011,.005);
    form(eye,0x633628,side*.041,0,-.116,.011,.011,.004);
    form(eye,0x251a17,side*.041,0,-.119,.007,.008,.003);
    form(eye,0xffe9be,side*.038,.004,-.122,.003,.003,.001);
    form(head,hair,side*.042,.142,-.111,.022,.0047,.005);
    form(head,skin,side*.101,.099,.002,.017,.031,.019);

    form(head,hair,side*.092,.17,-.034,.021,.054,.051);
    form(head,hair,side*.064,.17,-.086,.031,.042,.02);

    form(body,0x254567,side*.137,.187,-.104,.01,.068,.008,.14);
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
    if(!role){
      // Split gloves, brass cuff clasps and layered gaiters.
      sew(arm,0x164261,0,0,[[-.195,.075,.078],[-.13,.073,.077],[-.091,.083,.086]],1,10);
      for(const h of [-.192,-.165])sew(arm,gold,0,0,[[h,.076,.079],[h+.009,.076,.079]],1,10);
      sew(elbow,leather,0,0,[[-.235,.053,.056],[-.174,.061,.066],[-.094,.067,.075]],1,10);
      for(const h of [-.198,-.132])sew(elbow,0xd8893f,0,0,[[h,.067,.074],[h+.013,.067,.074]],1,10);
      form(elbow,0x492c29,0,-.274,0,.042,.061,.053);
      for(let f=-1;f<=1;f++)form(elbow,skin,0,-.333,-.024*f,.027,.031,.016);
      sew(knee,0x703d29,0,0,[[-.359,.071,.081],[-.292,.073,.079],[-.146,.086,.092],[-.104,.084,.089]],.92,10);
      sew(knee,0x98562d,0,0,[[-.139,.092,.098],[-.088,.087,.096]],1,10);
      for(const h of [-.139,-.31])sew(knee,0xe59d4e,0,0,[[h,.089,.096],[h+.014,.089,.096]],1,10);
      for(const d of [-1,1])braid(knee,0xbe7546,[[d*.041,-.144,.084,.01],[0,-.205,.09,.012],[-d*.044,-.274,.073,.01]]);
    }
    limbs.push({side,arm,elbow,hip,knee,foot});
  }
  const g=new THREE.BufferGeometry(),size=paint.length/4*3;
  const pos=new THREE.BufferAttribute(new Float32Array(size),3),norm=new THREE.BufferAttribute(new Float32Array(size),3);
  g.setAttribute('position',pos);g.setAttribute('normal',norm);
  g.setAttribute('paint',new THREE.Float32BufferAttribute(paint,4));g.setIndex(indices);
  const mesh=object(scene,g);mesh.frustumCulled=false;
  // Contact occlusion is much finer than the island shadow texels. One
  // translucent patch follows both ankle joints, fitted to the ground slope.
  const left={value:new THREE.Vector3()},right={value:new THREE.Vector3()};
  const slope={value:new THREE.Vector2()};
  const contact=object(scene,new THREE.PlaneGeometry(1.48,1.84),material('shade',{
    transparent:true,depthWrite:false,forceSinglePass:true,uniforms:{left,right,slope}
  }));
  contact.frustumCulled=false;
  function ground(s){
    contact.visible=!s.swimming&&!s.air&&s.y>-.02;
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
  function pack(){
    rig.updateMatrixWorld(true);
    for(const {node,p,n,offset,outfit} of parts){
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
    const a=s.climb||s.glide;
    const follow=1-Math.exp(-dt*15);
    function rot(node,x=0,y=0,z=0){
      node.rotation.x+=(x-node.rotation.x)*follow;
      node.rotation.y+=(y-node.rotation.y)*follow;
      node.rotation.z+=(z-node.rotation.z)*follow;
    }
    const blink=abs(((t+role*1.1)%4.67)-2.6);
    for(const eye of eyes)eye.scale.y=.11+.89*sstepGL(.015,.089,blink);
    const height=swim?-.19+.043*Math.sin(t*3):.936-.058*swing*swing-.125*s.land;
    rig.position.y+=(height-rig.position.y)*follow;
    rot(rig,swim?-.69-.4*m:s.glide?.23:s.climb?-.21:-s.land*.15,0,-s.bank*(s.glide?.269:.104));
    body.position.y=.004*Math.sin(t*2);
    const ease=!swim&&!air&&!a?1-m:0;
    const work=s.work||0;
    const weight=ease*(.022*Math.sin(.77*t+.78)+.008*Math.sin(1.57*t));
    body.position.x=.018*swing+weight;
    body.position.z=.004*ease*Math.sin(t*1.45);
    rot(body,swim?0:-.146*work-.145*m+.018*sin(t*2),swing*.15+ease*.067*sin(.76*t+.74),-weight);
    rot(head,swim?.68:s.climb?.27:.05-.31*work+.043*sin(t*2.7)*ease,.09*sin(t)+ease*.15*sin(.88*t+1.1)-(s.glance||0),weight);
    needle.rotation.z=-s.face;
    rot(plume,.14*sin(t*3.7)+m*.38,0,.06*cos(t*4.43)-.2*m);
    rot(satchel,-.024+.054*swing,.032*sin(phase)*m,-.041*swing);
    rot(scarf,-.5-m*.61-.094*sin(t*5)-(s.glide?.48:0),.27*s.bank,-.63+.15*cos(t*3));
    rot(tail,.32*sin(t*6)+.24*s.land,.4*sin(t*4)-.49*s.bank,-.13+.29*cos(t*5));
    for(const {side,arm,elbow,hip,knee,foot} of limbs){
      const f=side*swing,cycle=phase+(side<0?Math.PI:0);
      let leg=f*.54*pace,bend=.06+.18*m+Math.max(0,-Math.cos(cycle))*m*(s.running?1.1:.62);
      let shoulder=-f*.59*pace-.14+.024*side*Math.sin(t*1.5),curl=.31+.82*m*(pace-.5),spread=.112+.011*Math.sin(t*2.),hand=0;
      if(swim){
        leg=.32*Math.sin(cycle*1.5+t*1.65);bend=.28+.19*Math.cos(cycle*1.5+t*1.65);
        const stroke=t*1.9+phase*.255;
        shoulder=.68+.76*m+.39*Math.cos(stroke);spread=1.07+.46*Math.sin(stroke);
        curl=.36+.31*Math.cos(stroke);hand=-.27;
      }else if(s.glide){
        leg=-.38+.09*side+.08*sin(t*2);bend=.55;shoulder=.65;curl=.54;spread=2.41;
      }else if(s.climb){
        const u=sin(cycle*1.3);
        leg=.83+.59*u;bend=.99+.6*u;shoulder=2.28-.45*u;spread=.31;curl=.49;
      }else if(air){
        leg=side>0?.84:-.14;bend=.89;spread=.94;shoulder=.21;
      }
      if(!swim&&!air&&!s.climb){
        const crouch=s.land*.83;
        bend+=crouch;leg+=.22*crouch;spread+=.47*crouch;
        if(side===1){
          const reach=sin(PI*s.ring);
          shoulder+=reach*1.913;curl+=reach*.54;
        }
      }
      if(role&&side===1&&s.wave>0){
        shoulder+=.22*s.wave;curl-=.12*s.wave;
        spread+=s.wave*(1.29+.07*sin(8*t));hand=s.wave*(1.41+.39*sin(10*t));
      }
      shoulder+=side*.118*ease;
      curl+=.095*ease*(1.+side);
      spread+=.037*ease;
      if(work>0){
        const grain=role===1,stroke=grain?sin(14*t):sin(3*t+side*.6);
        shoulder=mix(shoulder,.455+.069*stroke,work);
        curl=mix(curl,(grain?1.079:1.022)+.096*stroke,work);
        spread=mix(spread,grain?.037-side*.114*sin(7*t):-.076,work);
        hand=mix(hand,grain?-side*.118*sin(7*t):-.133,work);
      }
      const angle=swim||air||!a?leg+.4*bend:leg;
      const planted=!swim&&!air&&!s.climb;
      const stride=-.418*sin(angle)-.406*sin(angle-bend);
      const dx=cos(s.face)*side*.106-sin(s.face)*stride;
      const dz=sin(s.face)*side*.106+cos(s.face)*stride;
      const ground=planted?clamp(floor(s.x+dx,s.z+dz)-s.y,-.136,.146):0;
      hip.position.y+=(-.021+ground-hip.position.y)*follow;
      rot(hip,angle);rot(knee,-bend);rot(foot,swim?-.94:s.glide?-.72:bend-angle,side*-.082);
      rot(arm,shoulder,0,spread*side);rot(elbow,curl,0,hand*side);
    }
    pack();
    mesh.position.set(s.x,s.y,s.z);mesh.rotation.y=-s.face;
    ground(s);
  }
  return {mesh,pose,contact};
}
function makeWing(scene){
  const b=batch();
  // Twin kite sails, bowed spar, bridle lines and two long streaming feathers.
  for(const s of [-1,1]){
    const pt=(u,t)=>[s*(u*2.78+.05),.39*(1-u*u)+.18*sin(PI*t)-.12*t,
      -.76+.96*u*u+t*(1.69-.88*u+.145*cos(PI*6*u))];
    for(let i=0;i<12;i++){
      const a=i/12,c=(i+1)/12;
      for(let j=0;j<5;j++){
        const y=j/5,f=(j+1)/5;
        b.face(pt(a,y),pt(c,y),pt(c,f),pt(a,f),j===0||j===4?gold:[0xd9472c,0xe86432,0xffe69c,0x278e87][floor(i/3)],12);
      }
      b.rod(pt(a,0),pt(c,0),.041,bronze);
      if(i%3===0)b.rod(pt(a,0),pt(a,1),.022,bronze);
    }
    for(let j=0;j<12;j++)b.rod(pt(j/12,1),pt((j+1)/12,1),.023,0x773319);
    const hand=[s*.43,-.4,0];
    b.rod(hand,pt(.57,0),.018,bronze);b.rod(hand,pt(.74,1),.018,bronze);
    b.rod(hand,[s*.28,-.71,-.3],.046,bronze);
    b.face(pt(.86,.78),pt(1,.78),[s*2.82,-.28,2.33],[s*2.68,-.37,1.9],0xed5527);
  }
  const m=b.mesh(scene);
  function turn(s){
    m.visible=s.glide;
    m.position.set(s.x,s.y+2.15+.027*sin(s.time*3.6),s.z);
    m.rotation.set(-.04+.017*sin(2*s.time),-s.face,.036*sin(3*s.time)-s.bank*.26,'YXZ');
  }
  turn.mesh=m;
  return turn;
}
