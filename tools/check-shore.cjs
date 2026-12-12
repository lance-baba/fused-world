// Exercise the actual terrain builder without a GPU.
const fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync(__dirname+'/../src/inland.js','utf8');
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
class Grid{
  attributes={};
  setAttribute(name,v){this.attributes[name]=v}
  setIndex(v){this.index=v}
  computeVertexNormals(){}
  computeBoundingSphere(){}
}
const build=new Function('sstepGL','clamp','shoreBed','THREE',
  src.slice(src.indexOf('function inletZ'),src.indexOf('return {g,far,bed,road,field};'))+
  'return {g,far,field};} return mapInland()');
const {g,far,field}=build(smooth,(x,a,b)=>Math.max(a,Math.min(b,x)),()=>3,{
  BufferGeometry:Grid,Float32BufferAttribute:Float32Array,
  DataTexture:class{constructor(data){this.data=data}}
});
const fetchAt=(x,z)=>field.data[4*((z-64)/2*640+(x+640)/2)+3]/255;
const lake=fetchAt(-264,468),bridge=fetchAt(76,350),sea=fetchAt(-600,468);
console.log({lake,bridge,sea});
assert(lake<.12 && bridge<.36 && sea>.95);
function edgeTriangles(mesh){
  const p=mesh.attributes.position,idx=mesh.index,result=new Set();
  for(let i=0;i<idx.length;i+=3){
    const v=idx.slice(i,i+3),y=v.map(k=>p[k*3+1]);
    if(Math.min(...y)<.5&&Math.max(...y)>-.5)result.add(v.join(','));
  }
  return result;
}
const coast=edgeTriangles(g),low=edgeTriangles(far);
console.log('shore triangles',coast.size,low.size,'total',g.index.length/3,far.index.length/3);
assert(coast.size>1000);
assert.deepEqual(low,coast);
assert(far.index.length<g.index.length*.5);
