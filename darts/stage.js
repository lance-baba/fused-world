import * as T from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {TAU,eye as standardEye,framing,ringsFor,trajectory,hit} from './rules.js';
import {face,label,collar} from './art.js';
const V=T.Vector3, Z=new V(0,0,1), size=1.6;
function texture(c){
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t;
}
function metal(c,s=40){return new T.MeshPhongMaterial({color:c,specular:0xffebbc,shininess:s})}
function mesh(parent,geo,mat,z=0){
  const m=new T.Mesh(geo,mat);m.position.z=z;parent.add(m);return m;
}
function dart(scene){
  const group=new T.Group();scene.add(group);
  // Local +Z points from the tip to the flight. All dimensions in board radii.
  function turned(profile,c){
    const g=new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z)),20);
    g.rotateX(TAU/4);return mesh(group,g,metal(c,48));
  }
  turned([[0,0],[.005,.036],[.005,.13]],0xc4c4be);
  const p=[[.005,.118],[.012,.135],[.016,.165]];
  for(let i=0;i<18;i++){const z=.168+i*.008;p.push([.016,z],[.013,z+.002],[.016,z+.005])}
  p.push([.015,.32],[.009,.345],[.008,.35]);turned(p,0xd69846);
  turned([[.009,.344],[.009,.41],[.006,.51],[.004,.65],[0,.65]],0x252126);
  for(let i=0;i<4;i++){
    const a=new T.Shape();a.moveTo(0,.462);a.lineTo(.094,.559);a.quadraticCurveTo(.11,.58,.081,.65);a.lineTo(.032,.677);a.lineTo(0,.643);
    const f=new T.ShapeGeometry(a);f.rotateX(TAU/4);f.rotateZ(i*TAU/4);
    const m=metal(i%2?0x98131f:0xd73128,23);m.side=T.DoubleSide;mesh(group,f,m);
    const l=new T.LineSegments(new T.EdgesGeometry(f),new T.LineBasicMaterial({color:0xffc572}));group.add(l);
  }
  group.visible=false;return group;
}
export function fallback(host){
  // Browsers with both hardware APIs disabled can still complete a local match.
  const canvas=document.createElement('canvas');host.replaceChildren(canvas);
  canvas.width=canvas.height=1024;const g=canvas.getContext('2d');
  let plate,labels=[],rim,style;
  function setup(a,kind){
    style=kind;rim=style==='match'?collar(a.length):null;
    plate=face(a.length,style);labels=a.map((s,i)=>label(s,i,a.length,style))
  }
  let half=size,eye=standardEye;
  function resize(depth=eye){eye=depth;half=host.getBoundingClientRect().width/host.parentNode.getBoundingClientRect().width}
  function render(phase,shot){
    g.setTransform(512/half,0,0,-512/half,512,512);g.clearRect(-half,-half,half*2,half*2);
    const frame=framing(half,shot);
    g.scale(frame.zoom,frame.zoom);g.translate(-frame.x,-frame.y);
    const framed=!!rim&&host.parentNode.dataset.frame==='true';
    g.save();g.rotate(-phase);g.scale(1,-1);if(framed)g.drawImage(rim,-1.43,-1.43,2.86,2.86);g.drawImage(plate,-1,-1,2,2);g.restore();
    if(!rim||framed)labels.forEach((l,i)=>{const a=phase+TAU*i/labels.length,w=framed?.392:scale(labels.length),r=framed?1.202:.574;
      g.save();g.translate(r*Math.sin(a),r*Math.cos(a));g.scale(1,-1);g.drawImage(l,-w/2,-w/2,w,w);g.restore()});
    if(shot?.t>0){const [x,y,z]=trajectory(shot.from,shot.to,shot.t,shot.duration),m=eye/(eye-z);
      g.translate(x*m,y*m);g.scale(m,m);g.fillStyle='#e3b35d';g.fillRect(0,-.006,.23,.012);
      g.fillStyle='#ca2520';g.fillRect(.19,-.035,.073,.07)}
  }
  return {setup,render,resize,backend:'Canvas'};
}
const scale=n=>Math.min(.303,3.22/n);
export async function createStage(host){
  let renderer;
  try{
    const forceWebGL=new URLSearchParams(location.search).get('backend')==='webgl2';
    renderer=new T.WebGPURenderer({antialias:true,alpha:true,forceWebGL});
    await renderer.init();
  }catch(err){console.warn('3D context unavailable',err);return fallback(host)}
  renderer.domElement.className="gpu";
  let eye=standardEye,half=size;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(2*Math.atan(size/eye)*360/TAU,1,.05,20);
  cam.position.z=eye;
  const board=new T.Group();scene.add(board);
  scene.add(new T.HemisphereLight(0xfff1dc,0xd8ad92,1.05));
  for(const [x,y,z,p] of [[-3,5,2.5,2.4],[4,1,3,1.2],[0,-3,1,.5]]){
    const l=new T.DirectionalLight(0xffe3b6,p);l.position.set(x,y,z);scene.add(l);
  }
  const base=new T.CylinderGeometry(.995,.991,.103,144);base.rotateX(TAU/4);
  mesh(board,base,metal(0x613a22),-.06);
  const surface=mesh(board,new T.CircleGeometry(1,192),new T.MeshBasicMaterial(),-.004);
  const wire=mesh(board,new T.BufferGeometry(),metal(0xd59e53,30));
  const trim=mesh(board,new T.CircleGeometry(1.43,192),new T.MeshBasicMaterial(),-.10);
  let style;
  mesh(board,new T.TorusGeometry(.936,.01,10,180),metal(0x4e2a16,20));
  const tex=new T.PlaneGeometry(1,1),labels=[],arrow=dart(scene);
  const shadow=mesh(scene,new T.CircleGeometry(.11,32),new T.MeshBasicMaterial({transparent:true,color:0x120600,opacity:.54,depthWrite:false}),.012);
  shadow.scale.y=.12;shadow.visible=false;
  const flash=mesh(scene,new T.RingGeometry(.95,1,72),new T.MeshBasicMaterial({color:0xffda86,transparent:true,depthWrite:false}),.018);
  flash.visible=false;
  let highlight;
  function setup(options,kind){
    style=kind;
    const match=kind==='match',radii=ringsFor(style);
    const rings=Object.values(radii).map(r=>new T.TorusGeometry(r,match?.0022:.0038,6,144));
    rings.push(new T.TorusGeometry(.951,.008,10,180),new T.TorusGeometry(.993,.007,10,180),
      new T.TorusGeometry(.966,.003,6,180),new T.TorusGeometry(radii.out+.009,.004,6,180));
    wire.geometry.dispose();wire.geometry=mergeGeometries(rings);
    trim.material.map?.dispose();trim.material.map=match?texture(collar(options.length)):null;
    trim.material.needsUpdate=true;
    if(highlight){board.remove(highlight);highlight.geometry.dispose();highlight.material.dispose()}
    const arc=TAU/options.length;
    highlight=mesh(board,new T.RingGeometry(match?.995:radii.triple,match?1.36:radii.double,96,1,TAU/4-arc/2,arc),
      new T.MeshBasicMaterial({color:0xffb22e,transparent:true,depthWrite:false,opacity:.27}),.001);
    highlight.visible=false;highlight.renderOrder=-1;
    surface.material.map?.dispose();surface.material.map=texture(face(options.length,style));surface.material.needsUpdate=true;
    for(const l of labels){l.material.map.dispose();l.material.dispose();scene.remove(l)}
    labels.length=0;
    options.forEach((s,i)=>{
      const l=mesh(scene,tex,new T.MeshBasicMaterial({map:texture(label(s,i,options.length,style)),transparent:true,depthWrite:false}),.003);
      l.scale.setScalar(match?.392:scale(options.length));labels.push(l);
    });
  }
  const direction=new V();
  function render(phase,shot){
    // Dolly in and move off the barrel axis so the shaft does not hide the tip.
    const {x,y,k,zoom}=framing(half,shot);
    const depth=Math.max(2.4,eye/zoom);
    cam.position.set(x-.98*k,y-.32*k,depth);cam.lookAt(x,y,0);
    cam.zoom=zoom*depth/eye;cam.updateProjectionMatrix();
    board.rotation.z=-phase;
    const match=style==='match',r=match?1.202:.574;
    trim.visible=match&&host.parentNode.dataset.frame==='true';
    for(let i=0;i<labels.length;i++){
      const a=phase+TAU*i/labels.length;
      labels[i].visible=!match||trim.visible;labels[i].position.set(r*Math.sin(a),r*Math.cos(a),.003);
    }
    highlight.visible=false;
    if(shot?.t===1){
      const pick=hit(...shot.to,phase,labels.length,style);
      if(pick&&(!match||trim.visible)){
        highlight.rotation.z=-pick.slot*TAU/labels.length;
        highlight.material.opacity=.25+.19*Math.max(0,1-shot.age*2);
        highlight.visible=true;
      }
    }
    arrow.visible=shot?.t>0;flash.visible=shadow.visible=false;
    if(arrow.visible){
      const {from,to,duration,t,age}=shot;
      arrow.position.fromArray(trajectory(from,to,t,duration));
      // The close camera of the random board magnifies nearby geometry. Match
      // the length in the throwing hand, then let perspective take over.
      const depth=eye-arrow.position.z;
      arrow.scale.setScalar(shot.gripSpan?Math.min(1,shot.gripSpan*depth/(.677*eye)):1);
      direction.fromArray(trajectory(from,to,t-.001,duration)).sub(arrow.position).normalize();
      // Grip release rolls the flight into line with velocity. Small damped impact flex.
      direction.x+=2.1*(1-t)**5+.055+Math.sin(age*80)*.11*Math.exp(-age*12);
      direction.y+=.07-.42*(1-t)**5;
      arrow.quaternion.setFromUnitVectors(Z,direction.normalize());
      arrow.rotateZ(.37+t*1.4);
      if(t===1){
        shadow.visible=true;shadow.position.set(to[0]+.065,to[1]-.078,.012);shadow.rotation.z=-.88;
        if(age<.5){flash.visible=true;flash.position.set(...to,.02);flash.scale.setScalar(.04+age*.48);flash.material.opacity=1-age*2}
      }
    }
    renderer.render(scene,cam);
    if(!renderer.domElement.isConnected)host.replaceChildren(renderer.domElement)
  }
  function resize(depth=eye){
    eye=depth;half=host.getBoundingClientRect().width/host.parentNode.getBoundingClientRect().width;
    cam.fov=2*Math.atan(half/eye)*360/TAU;cam.updateProjectionMatrix();
    const px=Math.min(1760,Math.ceil(host.clientWidth*Math.min(2,devicePixelRatio||1)));
    renderer.setSize(px,px,false);
  }
  resize();
  return {setup,render,resize,backend:renderer.backend.isWebGPUBackend?'WebGPU':'WebGL2'};
}
