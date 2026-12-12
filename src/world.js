// Bottle Sea (StarKnightt/bottle-sea, MIT) · exact static town construction.
function originalTown(){
 const {Vector3:j, Matrix4:nn, Quaternion:Nt}=THREE;
var b8=(e,t=0,n=1)=>e<t?t:e>n?n:e,x8=(e,t,n)=>e+(t-e)*n,Z=(e,t,n)=>{let r=b8((n-e)/(t-e));return r*r*(3-2*r)},S8=e=>(e=b8(e),e*e*e*(e*(e*6-15)+10));function C8(e){let t=e>>>0;return()=>{t=t+0x6d2b79f5>>>0;let e=Math.imul(t^t>>>15,t|1);return e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}var w8=new Uint8Array(512),T8=new Float32Array(256);{let e=C8(1337);for(let t=0;t<256;t++)w8[t]=t,T8[t]=e();for(let t=255;t>0;t--){let n=e()*(t+1)|0,r=w8[t];w8[t]=w8[n],w8[n]=r}for(let e=0;e<256;e++)w8[256+e]=w8[e]}function E8(e,t,n,r=0){let i=Math.floor(e),a=Math.floor(t),o=Math.floor(n),s=e-i,c=t-a,l=n-o;if(s=s*s*(3-2*s),c=c*c*(3-2*c),l=l*l*(3-2*l),r>0){let e=1/(1-r);s=b8((s-.5)*e+.5),c=b8((c-.5)*e+.5),l=b8((l-.5)*e+.5)}let u=i&255,d=a&255,f=o&255,p=w8[u]+d,m=w8[u+1]+d,h=w8[p]+f,g=w8[p+1]+f,_=w8[m]+f,v=w8[m+1]+f,y=T8[w8[h]],b=T8[w8[_]],x=T8[w8[g]],S=T8[w8[v]],C=T8[w8[h+1]],ee=T8[w8[_+1]],w=T8[w8[g+1]],te=T8[w8[v+1]],T=y+(b-y)*s,ne=x+(S-x)*s,E=C+(ee-C)*s,re=w+(te-w)*s,ie=T+(ne-T)*c;return ie+(E+(re-E)*c-ie)*l}function D8(e,t){let n=Math.floor(e),r=Math.floor(t),i=e-n,a=t-r;i=i*i*(3-2*i),a=a*a*(3-2*a);let o=n&255,s=r&255,c=T8[w8[w8[o]+s]],l=T8[w8[w8[o+1]+s]],u=T8[w8[w8[o]+s+1]],d=T8[w8[w8[o+1]+s+1]],f=c+(l-c)*i;return f+(u+(d-u)*i-f)*a}function O8(e,t,n=4){let r=0,i=.5;for(let a=0;a<n;a++)r+=i*D8(e,t),e=e*2.03+17.1,t=t*2.03+9.2,i*=.5;return r/(1-.5**n)}function k8(e){let t=Math.sin(e*127.1+311.7)*43758.5453;return t-Math.floor(t)}function A8(e,t,n){let r=e.length,i=Array(n);if(t<=e[0][0]){for(let t=0;t<n;t++)i[t]=e[0][t+1];return i}if(t>=e[r-1][0]){for(let t=0;t<n;t++)i[t]=e[r-1][t+1];return i}let a=0;for(;t>e[a+1][0];)a++;let o=e[a],s=e[a+1],c=e[a-1]||o,l=e[a+2]||s,u=s[0]-o[0],d=(t-o[0])/u,f=d*d,p=f*d;for(let e=1;e<=n;e++){let t=a>0?(s[e]-c[e])/(s[0]-c[0]):(s[e]-o[e])/u,n=a<r-2?(l[e]-o[e])/(l[0]-o[0]):0;i[e-1]=(2*p-3*f+1)*o[e]+(p-2*f+d)*u*t+(-2*p+3*f)*s[e]+(p-f)*u*n}return i}function j8(e,t){if(t<=e[0][0])return e[0][1];for(let n=1;n<e.length;n++)if(t<=e[n][0])return x8(e[n-1][1],e[n][1],Z(e[n-1][0],e[n][0],t));return e[e.length-1][1]}var Q={plaster:0,tile:1,glass:2,wood:3,paint:4,stone:5,metal:6,cloth:7,lamp:8,leaf:9,cobble:10,net:11,hull:12,sail:13},U8=e=>e.isVector3?e:new j(...e),W8=class{constructor(capacity=2880){
      this.capacity=capacity;
      this.allocate(capacity);this.count=0;this.i=0;this.matrix=new nn,this.stack=[],this.setWear(.3,8)}allocate(n){
      const copy=(old,length,T=Float32Array)=>{const a=new T(length);if(old)a.set(old);return a};
      this.pos=copy(this.pos,n*3);this.nrm=copy(this.nrm,n*3);this.tint=copy(this.tint,n*3);
      this.uvs=copy(this.uvs,n*2);this.kind=copy(this.kind,n);this.wear=copy(this.wear,n*2);
      this.index=copy(this.index,n*2,Uint32Array);
    }
    setWear(e,t){return this.age=e,this.top=t,this}push(e,t=0,n=1){this.stack.push(this.matrix.clone());let r=new nn().compose(U8(e),new Nt().setFromAxisAngle(new j(0,1,0),t),new j(n,n,n));return this.matrix.multiply(r),this}pop(){return this.matrix.copy(this.stack.pop()),this}vertex(e,t,n,r,i,a){let o=e.clone().applyMatrix4(this.matrix),s=t.clone().transformDirection(this.matrix);if(this.count===this.capacity)this.allocate(this.capacity+=16384);
      const v=this.count++,p=v*3,q=v*2;
      this.pos[p]=o.x;this.pos[p+1]=o.y;this.pos[p+2]=o.z;
      this.nrm[p]=s.x;this.nrm[p+1]=s.y;this.nrm[p+2]=s.z;
      this.tint[p]=n[0];this.tint[p+1]=n[1];this.tint[p+2]=n[2];
      this.uvs[q]=i;this.uvs[q+1]=a;this.kind[v]=r;
      this.wear[q]=this.age;this.wear[q+1]=this.top;return v;}face(e,t,n,r=null){let i=e.map(U8),a=new j().subVectors(i[1],i[0]).cross(new j().subVectors(i[2],i[0])).normalize(),o=new j(0,1,0).cross(a);o.lengthSq()<1e-4&&o.set(1,0,0),o.normalize();let s=a.clone().cross(o),c=i.map((e,i)=>this.vertex(e,r?U8(r[i]):a,t,n,e.dot(o),e.dot(s)));for(let e=1;e<c.length-1;e++){this.index[this.i++]=c[0];this.index[this.i++]=c[e];this.index[this.i++]=c[e+1];};return this}lastUVs(e){let t=this.count*2-e.length*2;return e.forEach(([e,n],r)=>{this.uvs[t+r*2]=e,this.uvs[t+r*2+1]=n}),this}box(e,t,n,r,i,a,o,s,{top:c=!0,bottom:l=!1}={}){let u=e-r/2,d=e+r/2,f=n-a/2,p=n+a/2,m=t,h=t+i;return this.face([[u,m,p],[d,m,p],[d,h,p],[u,h,p]],o,s),this.face([[d,m,f],[u,m,f],[u,h,f],[d,h,f]],o,s),this.face([[d,m,p],[d,m,f],[d,h,f],[d,h,p]],o,s),this.face([[u,m,f],[u,m,p],[u,h,p],[u,h,f]],o,s),c&&this.face([[u,h,p],[d,h,p],[d,h,f],[u,h,f]],o,s),l&&this.face([[u,m,f],[d,m,f],[d,m,p],[u,m,p]],o,s),this}lathe(e,t,n,r,i,a){let o=typeof i==`function`?i:()=>i;for(let i=0;i<n.length-1;i++){let[s,c]=n[i],[l,u]=n[i+1],d=Math.atan2(s-l,u-c),f=o(i);for(let n=0;n<r;n++){let i=n/r*Math.PI*2,o=(n+1)/r*Math.PI*2,p=(n,r,i)=>new j(e+Math.sin(n)*r,i,t+Math.cos(n)*r),m=e=>new j(Math.sin(e)*Math.cos(d),Math.sin(d),Math.cos(e)*Math.cos(d)),h=[this.vertex(p(i,s,c),m(i),f,a,i*s,c),this.vertex(p(o,s,c),m(o),f,a,o*s,c),this.vertex(p(o,l,u),m(o),f,a,o*l,u),this.vertex(p(i,l,u),m(i),f,a,i*l,u)];{this.index[this.i++]=h[0];this.index[this.i++]=h[1];this.index[this.i++]=h[2];this.index[this.i++]=h[0];this.index[this.i++]=h[2];this.index[this.i++]=h[3];}}}return this}rod(e,t,n,r,i){let a=U8(e),o=U8(t),s=new j().subVectors(o,a).normalize(),c=new j(0,1,0).cross(s);c.lengthSq()<1e-4&&c.set(1,0,0),c.normalize().multiplyScalar(n/2);let l=s.clone().cross(c).normalize().multiplyScalar(n/2),u=e=>[e.clone().add(c).add(l),e.clone().sub(c).add(l),e.clone().sub(c).sub(l),e.clone().add(c).sub(l)],d=u(a),f=u(o);for(let e=0;e<4;e++){let t=(e+1)%4;this.face([d[e],d[t],f[t],f[e]],r,i)}return this}build(){
       return {position:this.pos.subarray(0,this.count*3), normal:this.nrm.subarray(0,this.count*3),
        color:this.tint.subarray(0,this.count*3), index:this.index.subarray(0,this.i),
        uv:this.uvs.subarray(0,this.count*2),kind:this.kind.subarray(0,this.count*1),
        wear:this.wear.subarray(0,this.count*2)};
    }};var $={x:149,lipY:59,width:6},q8={path:[[108,52],[103,32],[97,12],[90,-5],[81,-17],[66,-30]],half:9.5,height:14},J8={x:48,z:-40,r:33,lean:8,beach:{x:55,z:-66,rx:20,ry:3.3,rz:12}},Y8=[-.458,.829,.321],X8=[{x:91.5,y:11,z:11,r:4.4},{x:79.5,y:11,z:-6,r:3.5}];function Z8(e){return Z(40,18,e.z)*Z(-34,-16,e.z)*Z(20,11,e.y)*Z(20,9,Q8(e.x,e.z)[0])}function Q8(e,t){let n=1e9,r=0,i=q8.path;for(let a=0;a<i.length-1;a++){let o=i[a+1][0]-i[a][0],s=i[a+1][1]-i[a][1],c=Math.max(0,Math.min(1,((e-i[a][0])*o+(t-i[a][1])*s)/(o*o+s*s))),l=Math.hypot(e-i[a][0]-o*c,t-i[a][1]-s*c);l<n&&(n=l,r=a+c)}return[n,r]}var $8=[[452,-78],[420,-24],[388,22],[340,44],[298,14],[254,6],[224,38],[184,46],[146,20],[106,26],[74,48],[44,56],[22,96],[-2,130],[-34,136],[-54,112],[-50,72],[-66,28],[-92,-10],[-132,-36],[-182,-44],[-240,-43],[-292,-34],[-330,-8],[-356,26],[-390,46],[-430,26],[-458,-42],[-440,-118],[-372,-182],[-254,-226],[-96,-248],[60,-234],[190,-248],[318,-194],[412,-142]],ex=[[410,-60,34],[340,-10,52],[262,-34,66],[196,-4,74],[128,-16,60],[70,10,50],[40,-50,46],[200,-130,84],[70,-150,66],[310,-150,54],[-10,112,28],[-22,70,33],[-24,10,30],[-66,-70,34],[-130,-120,38],[-215,-130,46],[-300,-110,36],[-392,-20,20],[-394,-124,42],[-160,-200,58],[-20,-200,50],[30,40,42]],tx=[[303,217,5.5,5],[236,188,3.6,6.5],[260,140,8.5,22],[208,154,3.4,4.2],[283,168,2.6,2.4],[345,240,4.4,3.2],[140,100,5.5,15],[124,112,3,6],[356,92,12,36],[376,112,5,11],[58,112,6.5,19],[74,124,3.2,6],[-70,150,4.2,6],[-398,88,8,17],[-424,66,5,8],[440,20,9,24],[-470,-10,7,12]],nx={x:196,z:113,hx:-.86,hz:-.51,half:27,thick:6.5,height:25,holeW:10.5,holeH:16};function rx(e,t){return Z(-360,-318,e)*(1-Z(-96,-66,e))*Z(-175,-135,t)*(1-Z(20,40,t))}function ix(e,t){let n=1e12,r=!1;for(let i=0,a=$8.length-1;i<$8.length;a=i++){let o=$8[a][0],s=$8[a][1],c=$8[i][0],l=$8[i][1],u=c-o,d=l-s,f=e-o,p=t-s,m=b8((f*u+p*d)/(u*u+d*d)),h=f-u*m,g=p-d*m,_=h*h+g*g;_<n&&(n=_),s>t!=l>t&&e<o+(t-s)/(l-s)*u&&(r=!r)}return Math.sqrt(n)*(r?-1:1)}function ax(e,t){let n=rx(e,t),r=1-n,i=ix(e+(O8(e*.028+11,t*.028,3)-.5)*26*r,t+(O8(e*.028,t*.028+23,3)-.5)*26*r),a=D8(e*.062+5.3,t*.062+1.9);i+=(Math.abs(a-.5)*17-3.2)*r;let o=0,s=0;for(let[n,r,i]of ex){let a=(e-n)*(e-n)+(t-r)*(t-r)+260,c=1/(a*a);o+=i*c,s+=c}let c=o/s+(O8(e*.022,t*.022,4)-.5)*15+(D8(e*.085,t*.085)-.5)*3.2,l=Math.max(0,-i);if(c+=Z(0,45,l)*5-3,n>0){let r=1.65+Math.max(0,l-11)*.375+(O8(e*.05,t*.05,3)-.5)*2.2*Z(13,34,l);c=x8(c,Math.min(c+4,r),n)}return{d:i,H:c,v:n}}var ox=(e,t,n)=>{let r=b8(.5-.5*(t-e)/n);return x8(t,e,r)+n*r*(1-r)},sx=(e,t,n)=>-ox(-e,-t,n);function cx(e,t,n){let r=D8(e*.016+3.1,n*.016+7.7)*11,i=(t+r)/5.6,a=Math.floor(i),o=i-a,s=x8(k8(a),k8(a+1),Z(.8,.97,o)),c=(t+r*.6)/1.9,l=Math.floor(c),u=c-l,d=x8(k8(l+57),k8(l+58),Z(.7,.95,u));return(s-.5)*5.2+(d-.5)*1.3}function lx(e,t,n,r){let i=(t-.7)/1.5,a=cx(e,t,n)-2.6*Math.exp(-i*i);return t<9&&(a+=(1-b8(t/9))*(D8(e*.09,n*.09)-.42)*7),t<0&&(a+=-t*1.4),a-=Math.max(0,t)*.085,ox(r.d-a,t-r.H,3.2)}function ux(e,t,n,r){let i=r.v<.999?lx(e,t,n,r):0;if(r.v>.001){let e=ox(r.d-(t<0?-t:0),(t-r.H)*.92,.8);i=r.v>=.999?e:x8(i,e,r.v)}return i}function dx(e,t,n){let r=1e9;for(let i=0;i<tx.length;i++){let[a,o,s,c]=tx[i],l=e-a,u=n-o,d=s*2.2+4;if(l>d||l<-d||u>d||u<-d){r=Math.min(r,Math.max(Math.abs(l),Math.abs(u))-s*1.5);continue}let f=s*(1.3-.55*b8(t/c)-.2*Math.exp(-(((t-1)/1.6)**2)))+cx(e+i*31,t,n)*.22*Math.min(1,s/5),p=Math.hypot(l+Math.sin(t*.19+i)*s*.12,u)-f-Math.max(0,-t)*.8,m=t-c*(.86+.28*D8(e*.28+i,n*.28));r=Math.min(r,ox(p,m,Math.min(2.2,s*.35)))}return r}function fx(e,t,n){let r=e-nx.x,i=n-nx.z;if(Math.abs(r)>50||Math.abs(i)>50)return Math.max(Math.abs(r),Math.abs(i))-34;let a=r*nx.hx+i*nx.hz,o=r*-nx.hz+i*nx.hx,s=cx(e,t,n),c=nx.thick*(1+.5*Z(8,26,Math.abs(o)))+s*.35+Math.max(0,5-t)*.3,l=nx.height*(1-.35*Z(9,27,o)-.18*Z(12,27,-o))+(D8(o*.16,a*.16)-.5)*5,u=ox(Math.abs(a)-c,Math.abs(o)-nx.half-s*.6,4);u=ox(u,t-l,3),t<0&&(u-=-t*.6);let d=(Math.hypot(o/nx.holeW,Math.max(0,t-1)/nx.holeH)-1)*Math.min(nx.holeW,nx.holeH)-s*.28;return ox(u,-d,2)}function px(e,t,n){if(e<45||e>132||n<-50||n>72)return 40;let[r,i]=Q8(e,n),a=1+.45*(1-Z(.7,1.8,i))+.4*Z(3.7,5,i),o=q8.half*a+(D8(i*2.7+3,t*.13)-.5)*4.5,s=q8.height*(.82+.2*a)+(D8(e*.1,n*.1)-.5)*5,c=(Math.hypot(r/o,Math.max(0,t-1)/s)-1)*Math.min(o,s);return Math.max(c,-(t+7))}function mx(e,t,n){let r=e-J8.x,i=n-J8.z,a=Math.hypot(r,i);if(a>J8.r+22)return a-J8.r-12;let o=Math.atan2(i,r),s=(D8(Math.cos(o)*2.6+4,Math.sin(o)*2.6+t*.05)-.5)*13+cx(e,t,n)*.75,c=J8.r+s-J8.lean*Z(14,44,t);return Math.max(a-c,-(t+8))}function hx(e,t,n){let r=1e9;for(let i of X8){let a=e-i.x,o=t-i.y,s=n-i.z,c=b8(a*Y8[0]+o*Y8[1]+s*Y8[2],0,75),l=Math.hypot(a-Y8[0]*c,o-Y8[1]*c,s-Y8[2]*c);r=Math.min(r,l-i.r*(.8+.5*D8(c*.21+i.x,a*.2)))}return r}function gx(e,t,n){let r=$.x,i=$.lipY+2.4,a=4.6,o=b8(((e-r)*-5+(t-i)*a+(n-40)*-38)/1490.16),s=$.width*(.62+.25*D8(o*9,3.1));return Math.hypot((e-r- -5*o)/1.25,t-i-a*o,(n-40- -38*o)/1.25)-s*.8}function _x(e,t,n){let r=J8.beach,i=(D8(e*.16,n*.16)-.5)*.7;return(Math.hypot((e-r.x)/r.rx,(t+1.5-i)/r.ry,(n-r.z)/r.rz)-1)*Math.min(r.rx,r.ry*2)}function vx(e,t,n,r){let i=ux(e,t,n,r);i=sx(i,dx(e,t,n),2.5),i=sx(i,fx(e,t,n),2.5);let a=e>5&&e<172&&n>-95&&n<75;if(a){let r=Math.min(px(e,t,n),mx(e,t,n),hx(e,t,n),gx(e,t,n));i=ox(i,-r,2)}return i<14&&i>-14&&(i=yx(i,e,t,n,r)),a&&n<-45&&t<8&&(i=sx(i,_x(e,t,n),1.2)),i}function yx(e,t,n,r,i){let a=(1-i.v*.93)*(1-Z(-7,0,n-i.H)*.72);return a>.02?(e+=(E8(t*.071,n*.036,r*.071,.3)-.5)*6.4*a,e+=(E8(t*.19,n*.075,r*.19,.55)-.5)*3.1*a,e+=(E8(t*.24,n*.46,r*.24,.68)-.5)*1.5*a,e+=(E8(t*.71,n*.8,r*.71,.3)-.5)*.62*a):e+=(E8(t*.2,n*.2,r*.2)-.5)*.3,e}function bx(e,t,n=105){let r=ax(e,t),i=Math.min(n,105);for(let n=0;n<160&&i>-3;n++){let n=vx(e,i,t,r);if(n<.06)return i;i-=Math.max(.08,n*.45)}return-3}function xx(e=520){let t=C8(515),n=[],r=$8.map((e,t)=>Math.hypot(e[0]-$8[(t+1)%$8.length][0],e[1]-$8[(t+1)%$8.length][1])),i=r.reduce((e,t)=>e+t,0),a=0;for(;n.length<e&&a++<e*8;){let e=t()*i,a=0;for(;e>r[a];)e-=r[a++];let o=$8[a],s=$8[(a+1)%$8.length],c=e/r[a],l=o[0]+(s[0]-o[0])*c,u=o[1]+(s[1]-o[1])*c,d=l+(t()-.5)*22,f=u+(t()-.5)*22;if(rx(d,f)>.1)continue;let p=ax(d,f);if(p.d<-1||p.d>9||Math.hypot(d-105,f-36)<19||Math.hypot(d-$.x,f-38)<13)continue;let m=.5+t()**2.6*3.6;n.push([d,-m*.25+t()*.35,f,m,t()*6.283,t()*6.283])}return n}var Sx=[[.62,.015,.19],[.62,.015,.19],[.72,.035,.025],[.85,.46,.015],[.8,.72,.62],[.28,.07,.48]],Cx=[.07,.14,.022],wx=[.035,.032,.03],Tx=[.33,.19,.085],Ex=[[.82,.8,.74],[.82,.8,.74],[.62,.05,.03],[.04,.13,.36],[.85,.52,.04],[.05,.26,.22],[.5,.2,.3],[.12,.12,.14]],Dx=(e,t)=>t[e()*t.length|0],Ox=(e,t)=>e.map(e=>e*t);function kx(e,t,n,r,i,a,o,s,c,l,u){for(let d=0;d<c;d++){let c=t()*6.283,d=Math.acos(t()*2-1),f=.35+t()*.65,p=n+Math.sin(d)*Math.cos(c)*a*f,m=r+Math.cos(d)*o*f,h=i+Math.sin(d)*Math.sin(c)*s*f,g=t()*6.283,_=(t()-.5)*2.2,v=l*(.7+t()*.7)*.5,y=Math.cos(g)*v,b=Math.sin(g)*v,x=-Math.sin(g)*Math.sin(_)*v,S=Math.cos(_)*v,C=Math.cos(g)*Math.sin(_)*v;e.face([[p-y-x,m-S,h-b-C],[p+y-x,m-S,h+b-C],[p+y+x,m+S,h+b+C],[p-y+x,m+S,h-b+C]],u,Q.leaf)}}function Ax(e,t,n,r,i,a=1){let o=Ox([.48,.17,.065],.7+t()*.6);e.lathe(n,i,[[.13*a,r],[.24*a,r+.38*a],[.28*a,r+.42*a],[.02,r+.4*a]],7,o,Q.stone),kx(e,t,n,r+.62*a,i,.34*a,.3*a,.34*a,11,.32*a,t()<.55?Dx(t,Sx):Cx)}function jx(e,t,n,r){e.rod(n,r,.03,wx,Q.metal);let i=r[0]-n[0],a=r[2]-n[2],o=Math.hypot(i,a),s=i/o,c=a/o,l=.15;for(;l<o-.5;){let r=Math.min(.35+t()*.7,o-l-.1),i=.4+t()*.75,a=Dx(t,Ex),u=(t()-.5)*.5,d=(e,t)=>[n[0]+s*(l+r*e)-c*u*t*t,n[1]-i*t,n[2]+c*(l+r*e)+s*u*t*t];for(let t=0;t<3;t++)e.face([d(0,(t+1)/3),d(1,(t+1)/3),d(1,t/3),d(0,t/3)],a,Q.cloth);l+=r+.08+t()*.35}}function Mx(e,t,n,r,i,a=!1){let o=Ox(Dx(t,Ex),.5+t()*.3),s=Dx(t,[[.035,.048,.09],[.12,.1,.07],[.028,.028,.032]]),c=Ox([.45,.24,.14],.65+t()*.6),l=Ox([.07,.04,.02],.4+t()*1.6);e.push([n,r-(a?.36:0),i],t()*6.283,.9+t()*.1);let u=(t()-.5)*.4;for(let n of[-1,1])e.rod([n*.09,.86,0],[n*.11,.44,a?.4:n*u/2],.14,s,Q.cloth),e.rod([n*.11,.44,a?.4:n*u/2],[n*.12,0,a?.44:n*u],.11,s,Q.cloth),e.rod([n*.18,1.36,0],[n*.25,1.08,(t()-.5)*.12],.085,o,Q.cloth),e.rod([n*.25,1.08,0],[n*.26,.8,(t()-.4)*.22],.065,c,Q.cloth);e.lathe(0,0,[[.12,.82],[.14,.98],[.12,1.08],[.18,1.3],[.17,1.38],[.06,1.45]],7,o,Q.cloth),e.lathe(0,0,[[.045,1.43],[.05,1.5],[.1,1.55],[.11,1.63],[.07,1.7]],7,c,Q.cloth),t()<.3?e.lathe(0,0,[[.2,1.66],[.1,1.69],[.08,1.77],[.01,1.78]],8,[.6,.48,.27],Q.cloth):e.lathe(0,0,[[.105,1.62],[.115,1.68],[.07,1.74],[.01,1.75]],7,l,Q.cloth),e.pop()}function Nx(e,t,n,r,i){let a=Dx(t,[[.04,.13,.11],[.05,.08,.12],[.19,.12,.055],[.1,.13,.05],[.17,.1,.05]]);for(let o=0;o<4;o++){let o=n+(t()-.5)*1.5,s=i+(t()-.5)*1.1,c=.4+t()*.55,l=.15+t()*.38,u=Array.from({length:9},(e,n)=>{let i=n/9*6.283,a=c*(.65+t()*.7);return[o+Math.cos(i)*a,r+.02,s+Math.sin(i)*a]}),d=u.map(([e,,n])=>[o+(e-o)*.6+(t()-.5)*.2,r+l*(.5+t()*.7),s+(n-s)*.6]),f=Ox(a,.7+t()*.8);for(let t=0;t<9;t++){let n=(t+1)%9;e.face([u[n],u[t],d[t],d[n]],f,Q.net),e.face([d[n],d[t],[o,r+l,s]],f,Q.net)}}for(let a=0;a<5;a++){let a=n+(t()-.5)*1.8,o=i+(t()-.5)*1.4,s=r+.1+t()*.35;e.lathe(a,o,[[.01,s],[.13,s+.07],[.13,s+.17],[.01,s+.24]],6,t()<.7?[.85,.26,.02]:[.8,.76,.62],Q.paint)}}function Px(e,t,n,r,i){let a=2+(t()*5|0);for(let o=0;o<a;o++){let a=o<3?0:1;e.push([n+(o%3-1)*.78+(t()-.5)*.15,r+a*.46,i+(t()-.5)*.2],(t()-.5)*.6);let s=Ox(Tx,.7+t()*.8),c=.33,l=.42,u=.45;for(let t of[-.33,c]){for(let n of[-.45,u])e.rod([t,0,n],[t,l,n],.05,s,Q.wood);for(let n of[.04,l])e.rod([t,n,-.45],[t,n,u],.05,s,Q.wood)}for(let t of[-.45,-.15,u/3,u])e.rod([-.33,l,t],[c,l,t],.04,s,Q.wood);e.box(0,.03,0,c*1.6,l*.62,u*1.6,[.045,.1,.09],Q.net),e.pop()}}function Fx(e,t,n,r,i){let a=t()<.3?Dx(t,[[.04,.12,.3],[.5,.08,.03]]):Ox(Tx,.7+t()*.6);e.lathe(n,i,[[.27,r],[.35,r+.28],[.35,r+.55],[.27,r+.84],[.01,r+.84]],10,a,Q.wood);for(let t of[.14,.68])e.lathe(n,i,[[.34,r+t],[.345,r+t+.06]],10,wx,Q.metal)}function Ix(e,t,n,r,i){let a=2+(t()*4|0);for(let o=0;o<a;o++){let a=o>2?.42:0;e.push([n+o%3*.66-.66+(t()-.5)*.2,r+a,i+(t()-.5)*.35],(t()-.5)*.9);let s=t()<.35?Dx(t,[[.04,.16,.42],[.75,.2,.03],[.62,.6,.55]]):Ox([.42,.27,.12],.7+t()*.6);e.box(0,0,0,.62,.4,.5,s,Q.wood);for(let t of[-.24,.24])e.box(0,t+.2-.03,0,.66,.06,.54,Ox(s,.7),Q.wood);e.pop()}}function Lx(e,t,n,r,i){let a=Ox([.5,.37,.18],.6+t()*.7);for(let t=0;t<3;t++){let o=.46-t*.11,s=r+.02+t*.045;e.lathe(n,i,[[o+.055,s],[o,s+.08],[o-.055,s]],12,a,Q.cloth)}}function Rx(e,t,n,r,i,a,o){let s=Dx(t,[[.78,.76,.7],[.04,.17,.36],[.55,.06,.03],[.05,.28,.25],[.8,.55,.08]]),c=3.4+t()*1.2;e.push([n,r,i],a);let l=e=>{let t=e/9,n=.74*(t>.5?Math.sqrt(Math.max(.003,1-((t-.5)/.5)**2)):.72+.28*Math.sin(t*Math.PI)),r=.5+.28*(2*t-1)**2,i=e=>o?r-e+.04:e;return[[(t-.5)*c,i(0),n*.15],[(t-.5)*c,i(.2),n*.8],[(t-.5)*c,i(r),n]]};for(let t=0;t<9;t++){let n=l(t),r=l(t+1),i=e=>[e[0],e[1],-e[2]];for(let t=0;t<2;t++){let a=t===1?s:Ox([.32,.07,.04],1);e.face([n[t],r[t],r[t+1],n[t+1]],a,Q.paint),e.face([i(r[t]),i(n[t]),i(n[t+1]),i(r[t+1])],a,Q.paint)}if(e.face([n[0],i(n[0]),i(r[0]),r[0]],[.32,.07,.04],Q.paint),!o)for(let t of[1,-1])e.rod([n[2][0],n[2][1],n[2][2]*t],[r[2][0],r[2][1],r[2][2]*t],.09,Tx,Q.wood)}let u=l(0);if(e.face([[u[2][0],u[2][1],-u[2][2]],[u[0][0],u[0][1],-u[0][2]],u[0],u[2]],s,Q.paint),!o){for(let t of[-c*.2,c*.1])e.box(t,.33,0,.24,.06,1.22,Tx,Q.wood);e.rod([-c*.3,.45,.3],[c*.32,.5,.12],.06,[.55,.4,.2],Q.wood)}e.pop()}function zx(e,t,n,r,i,a,o){e.push([n,r,i],a),e.box(0,.44,0,.44,.06,.44,o,Q.paint),e.box(0,.5,-.2,.44,.48,.05,o,Q.paint);for(let t of[-.18,.18])for(let n of[-.18,.18])e.rod([t,0,n],[t,.45,n],.04,wx,Q.metal);e.pop()}function Bx(e,t,n,r,i){let a=Dx(t,[[.72,.07,.035],[.84,.76,.56],[.035,.2,.46],[.86,.46,.02],[.05,.27,.19]]),o=t()<.5?[.84,.8,.68]:Ox(a,.75);if(t()<.8){e.rod([n,r,i],[n,r+2.5,i],.07,[.6,.6,.58],Q.metal);let s=1.35+t()*.45;for(let t=0;t<10;t++){let c=t/10*6.283,l=(t+1)/10*6.283,u=e=>[n+Math.cos(e)*s,r+2.12,i+Math.sin(e)*s],d=t%2?a:o;e.face([u(l),u(c),[n,r+2.68,i]],d,Q.cloth);let f=e=>[n+Math.cos(e)*s*1.01,r+1.94,i+Math.sin(e)*s*1.01];e.face([f(l),f(c),u(c),u(l)],d,Q.cloth)}}for(let a=0;a<2;a++){let o=n+(a?1.2:-.9)+(t()-.5)*.4,s=i+(t()-.5)*1.1;e.rod([o,r,s],[o,r+.72,s],.07,wx,Q.metal),e.lathe(o,s,[[.42,r+.72],[.42,r+.76],[.01,r+.77]],10,[.78,.76,.7],Q.paint),e.lathe(o+.12,s,[[.05,r+.77],[.04,r+.98],[.01,r+.99]],6,[.2,.35,.12],Q.paint);let c=Dx(t,[[.76,.74,.68],[.04,.16,.34],[.4,.24,.1]]);for(let n of[-1,1]){if(t()<.2)continue;let i=o+n*.75,a=s+(t()-.5)*.4;zx(e,t,i,r,a,-n*1.5708+(t()-.5),c),t()<.45&&Mx(e,t,i,r,a,!0)}}}function Vx(e,t,n,r){e.rod([t,n,r],[t,n+3.4,r],.12,wx,Q.metal),e.box(t,n+3.4,r,.3,.4,.3,[.12,.1,.06],Q.lamp),e.box(t,n+3.8,r,.46,.09,.46,wx,Q.metal)}function Hx(e,t,n,r,i){let a=[Dx(t,[[.72,.06,.03],[.03,.22,.45],[.05,.3,.16]]),[.85,.8,.68]];for(let t of[-1.25,1.25])for(let a of[-.7,.7])e.rod([n+t,r,i+a],[n+t,r+(a>0?2.1:2.55),i+a],.08,Tx,Q.wood);for(let t=0;t<8;t++){let o=n-1.45+t*.3625,s=o+.3625;e.face([[o,r+2,i+1],[s,r+2,i+1],[s,r+2.6,i-.75],[o,r+2.6,i-.75]],a[t%2],Q.cloth)}e.box(n,r,i+.15,2.4,.85,.85,Ox(Tx,.9),Q.wood);for(let a=0;a<46;a++){let a=n-1.05+t()*2.1,o=i-.15+t()*.6,s=r+.85,c=Dx(t,[[.8,.28,.01],[.85,.65,.02],[.65,.04,.02],[.2,.36,.03]]);e.lathe(a,o,[[.01,s],[.1,s+.07],[.07,s+.15],[.01,s+.17]],5,c,Q.paint)}Mx(e,t,n+.4,r,i-.55)}function Ux(e,t,n,r){let i=Math.max(4,Math.round(Math.hypot(r[0]-n[0],r[2]-n[2])/.55)),a=e=>[n[0]+(r[0]-n[0])*e,n[1]+(r[1]-n[1])*e-Math.sin(e*Math.PI)*.7,n[2]+(r[2]-n[2])*e];for(let n=0;n<i;n++){let r=a(n/i),o=a((n+1)/i),s=a((n+.5)/i);e.rod(r,o,.025,wx,Q.metal),e.face([r,[s[0],s[1]-.42,s[2]],o],Dx(t,Ex),Q.cloth)}}function Wx(e,t,n,r,i){let a=1.6+t()*1.6;e.rod([n,r-.5,i],[n+(t()-.5)*.5,r+a,i+(t()-.5)*.5],.16,[.12,.08,.045],Q.wood);let o=.9+t()*1.1;kx(e,t,n,r+a+o*.4,i,o,o*.8,o,Math.round(46*o),.62,t()<.3?Dx(t,[[.9,.6,.02],[.7,.04,.2],[.85,.3,.02]]):Cx)}var Gx=[.03,.04,.05],Kx=[[.8,.77,.7],[.64,.55,.4],[.78,.7,.55],[.55,.45,.32]],qx=[[.05,.19,.22],[.08,.18,.08],[.2,.065,.03],[.05,.11,.3],[.38,.38,.32],[.1,.28,.33],[.27,.16,.065]],Jx=[.035,.032,.03],Yx=[.5,.4,.26];function Xx(e,t,n,r,i){let{w:a,h:o,shutter:s,frame:c}=i;if(e.box(n,r-.09,0,a+.2,o+.19,.09,c,Q.stone),e.box(n,r,.05,a,o,.04,Gx,Q.glass),e.box(n,r+o*i.bar,.08,a,.05,.02,c,Q.wood),e.box(n,r,.08,.05,o,.02,c,Q.wood),e.box(n,r-.17,.12,a+.34,.11,.26,c,Q.stone),i.lintel&&e.box(n,r+o+.08,.1,a+.36,.17,.18,c,Q.stone),s){let i=t(),c=Ox(s,.65+t()*.7);for(let s of[-1,1])i>.93&&s>0||(i<.5?e.box(n+s*a*.77,r,.1,a*.5,o,.06,c,Q.wood):i<.68?e.box(n+s*a*.25,r,.13,a*.49,o,.06,c,Q.wood):(e.push([n+s*a*.52,r,.12],-s*(.5+t()*1.1)),e.box(s*a*.24,0,0,a*.48,o,.055,c,Q.wood),e.pop()))}t()<i.flowers&&(e.box(n,r-.44,.26,a+.12,.22,.26,Ox([.36,.17,.075],.7+t()*.6),Q.wood),kx(e,t,n,r-.14,.34,a*.68,.24,.2,16,.27,i.bloom))}function Zx(e,t,n,r,i,a,o){let s=.42+t()*.34;e.box(n,i,r,s,a-i,s*.85,Ox(o,.85),Q.plaster),e.box(n,a,r,s+.18,.1,s*.85+.18,[.4,.17,.08],Q.tile),t()<.6&&e.lathe(n,r,[[.14,a+.1],[.1,a+.5],[.15,a+.52],[.01,a+.5]],7,[.45,.18,.08],Q.stone)}function Qx(e,t,n,r,i,a,o,s,c){let l=Math.min(n,r)/2*(.38+t()*.24),u=.32+t()*.22,d=-n/2-u,f=n/2+u,p=r/2+u,m=-r/2-u,h=i-.08,g=(.05+t()*.24)*c,_=s?Math.min(n*.32,r*.5):0,v=d+_,y=f-_,b=Array.from({length:5},(e,n)=>Math.sin(n/4*Math.PI)*g+(n%4?(t()-.5)*.07:0)),x=(e,t)=>[d+(f-d)*e/4,h-b[e]*.35,t],S=e=>[v+(y-v)*e/4,i+l-b[e],0];for(let t=0;t<4;t++)e.face([x(t,p),x(t+1,p),S(t+1),S(t)],o,Q.tile),e.face([x(t+1,m),x(t,m),S(t),S(t+1)],o,Q.tile);s?(e.face([x(4,p),x(4,m),S(4)],o,Q.tile),e.face([x(0,m),x(0,p),S(0)],o,Q.tile)):(e.face([[n/2,i,r/2],[n/2,i,-r/2],[n/2,i+l,0]],a,Q.plaster),e.face([[-n/2,i,-r/2],[-n/2,i,r/2],[-n/2,i+l,0]],a,Q.plaster));for(let n of[p,m])for(let r=d+.15;r<f-.1;r+=.31){let i=Math.min(3,Math.floor((r-d)/(f-d)*4)),a=x(i,n)[1]+(x(i+1,n)[1]-x(i,n)[1])*((r-d)/(f-d)*4-i);t()<.06||e.box(r,a-.09+(t()-.5)*.04,n+(t()-.5)*.09,.19,.11,.2,Ox(o,.6+t()*.7),Q.stone)}let C=Math.max(1,Math.round((y-v)/.42));for(let n=0;n<=C;n++){let r=n/C*4,i=Math.min(3,Math.floor(r)),a=S(i),s=S(i+1);e.box(a[0]+(s[0]-a[0])*(r-i),a[1]+(s[1]-a[1])*(r-i)-.05+(t()-.5)*.05,(t()-.5)*.05,.4,.16,.28,Ox(o,.8+t()*.6),Q.stone)}let ee=t()<.8?t()<.35?2:1:0;for(let o=0;o<ee;o++){let o=(t()-.5)*r*.6;Zx(e,t,(t()-.5)*n*.65,o,i+l*.15,i+l*(1-Math.abs(o)/(r/2+u))+.55+t()*.5,a)}if(t()<.22){let r=(t()-.5)*n*.5,a=i+l+1.2+t();e.rod([r,i+l*.7,0],[r,a,0],.05,Jx,Q.metal);for(let t=0;t<3;t++)e.rod([r-.35+t*.05,a-t*.22,0],[r+.35-t*.05,a-t*.22,0],.035,Jx,Q.metal)}}function $x(e,t,n,r,i,a){e.face([[-n/2,i-.05,r/2],[n/2,i-.05,r/2],[n/2,i-.05,-r/2],[-n/2,i-.05,-r/2]],[.46,.25,.13],Q.cobble);let o=.45+t()*.4;for(let[t,s,c,l]of[[0,r/2-.1,n,.2],[0,-r/2+.1,n,.2],[n/2-.1,0,.2,r],[-n/2+.1,0,.2,r]])e.box(t,i-.1,s,c,o,l,a,Q.plaster),e.box(t,i-.1+o,s,c+.1,.08,l+.1,Yx,Q.stone);if(t()<.55){let a=(t()-.5)*n*.4,o=n*.42,s=r*.62;for(let t of[-1,1])for(let n of[-1,1])e.rod([a+t*o/2,i,n*s/2],[a+t*o/2,i+2.15,n*s/2],.1,[.25,.15,.07],Q.wood);for(let t=0;t<=4;t++)e.rod([a-o/2-.2,i+2.15,-s/2+s*t/4],[a+o/2+.2,i+2.15,-s/2+s*t/4],.08,[.25,.15,.07],Q.wood);kx(e,t,a,i+2.3,0,o*.65,.22,s*.65,60,.55,t()<.5?Sx[0]:Cx)}t()<.55&&jx(e,t,[-n/2+.35,i+1.7,-r/2+.6],[n/2-.35,i+1.7,-r/2+.6]);for(let t of[-n/2+.35,n/2-.35])e.rod([t,i,-r/2+.6],[t,i+1.75,-r/2+.6],.07,Jx,Q.metal);for(let a=0;a<4;a++)t()<.6&&Ax(e,t,(t()-.5)*(n-1),i,r/2-.5,.8+t()*.5);if(t()<.45){let t=n/2-1,a=-r/2+1.4;e.lathe(t,a,[[.5,i+.35],[.55,i+1.45],[.4,i+1.6],[.01,i+1.62]],10,[.55,.57,.58],Q.paint);for(let n of[-.35,.35])e.rod([t+n,i,a],[t+n,i+.4,a],.07,Jx,Q.metal)}}function e5(e,t,n,r,i,a){e.rod([n,-.3,i-.02],[n+(t()-.5),r*.8,i-.02],.09,[.13,.08,.04],Q.wood);for(let o=0;o<16;o++){let s=o/15,c=.25+Math.max(0,s-.6)*3.4;kx(e,t,n+(t()-.5)*c*1.6,s*r+(t()-.5)*.5,i+.14,.3+c*.4,.42,.18,13,.34,s>.35||t()<.3?a:Cx)}}function t5(e,t,n){let{x:r,y:i,z:a,rot:o,w:s,d:c,floors:l,wall:u,roof:d}=n,f=n.age??.12+t()**.8*.88,p=n.style??(t()<.15?`flat`:t()<.3?`hip`:`gable`),m=p===`gable`&&s<8&&t()<.3,h=2.7+t()*.4,g=l*h+.2+t()*.45,_=Ox(d,.8+t()*.35);e.push([r,i,a],o),e.setWear(f,g),e.box(0,-5,0,s,g+5,c,u,Q.plaster,{top:!1}),t()<.55&&e.box(0,-5,0,s+.16,5.35+t()*.75,c+.16,Ox(Yx,.75+t()*.4),Q.stone),p===`flat`?$x(e,t,s,c,g,u):m?(e.push([0,0,0],Math.PI/2),Qx(e,t,c,s,g,u,_,!1,f),e.pop()):Qx(e,t,s,c,g,u,_,p===`hip`,f);let v={w:.66+t()*.42,h:.95+t()*.6,bar:.45+t()*.28,lintel:t()<.3,frame:Dx(t,Kx),shutter:t()<.8?Dx(t,qx):null,flowers:t()<.45?.35:.04,bloom:Dx(t,Sx)};[{rot:0,width:s,depth:c/2,front:!0},{rot:Math.PI/2,width:c,depth:s/2},{rot:-Math.PI/2,width:c,depth:s/2},{rot:Math.PI,width:s,depth:c/2}].forEach((n,r)=>{let i=Math.max(1,Math.floor((n.width-.7)/(1.9+t()*.7)));e.push([Math.sin(n.rot)*(n.depth+.01),0,Math.cos(n.rot)*(n.depth+.01)],n.rot);let a=n.front?t()*i|0:-1;for(let r=0;r<l;r++)for(let o=0;o<i;o++){let s=(o-(i-1)/2)*(n.width/(i+.2))+(t()-.5)*.35;if(r===0&&o===a){let n=Ox(v.shutter||[.2,.11,.05],.6+t()*.7);e.box(s,0,0,1.4,2.35,.09,v.frame,Q.stone),t()<.4&&e.lathe(s,0,[[.7,2.3],[.55,2.7],[.01,2.9]],10,v.frame,Q.stone),e.box(s,0,.04,1.05,2.15,.05,n,Q.wood),e.box(s,-.5,.35,1.6,.55,.65,Yx,Q.stone),e.box(s,-.8,.75,1.9,.65,.5,Yx,Q.stone),t()<.75&&Ax(e,t,s-1.05,0,.35,.8+t()*.7),t()<.5&&Ax(e,t,s+1.05,0,.35,.7+t()*.6);continue}if(t()<(n.front?.12:.48))continue;let c=t()<.14;Xx(e,t,s,r*h+1+(c?.3:(t()-.5)*.16),c?{...v,w:v.w*.65,h:v.h*.55}:v)}r<2&&t()<.5&&e.rod([n.width/2-.15,-.2,.09],[n.width/2-.15,g-.15,.09],.11,t()<.5?[.2,.1,.06]:[.3,.31,.3],Q.paint),e.pop()});let y=c/2,b=t();if(l>1&&b<.34){let n=s*(.4+t()*.45),r=h+.7,i=(t()-.5)*(s-n)*.8;e.box(i,r,y+.5,n,.14,1,v.frame,Q.stone);for(let t of[-1,1])e.box(i+t*n/3,r-.3,y+.25,.14,.3,.5,v.frame,Q.stone);let a=Math.round(n/.22);for(let t=0;t<=a;t++)e.rod([i-n/2+t*n/a,r+.1,y+.95],[i-n/2+t*n/a,r+1.05,y+.95],.04,Jx,Q.metal);e.rod([i-n/2,r+1.05,y+.95],[i+n/2,r+1.05,y+.95],.08,Jx,Q.metal);for(let a=0;a<3;a++)t()<.6&&Ax(e,t,i+(t()-.5)*(n-.5),r+.14,y+.6,.65);t()<.4&&jx(e,t,[i-n/2+.1,r+1.03,y+1.04],[i+n/2-.1,r+1.03,y+1.04])}else if(b<.52){let n=Dx(t,[[.62,.07,.035],[.04,.19,.43],[.8,.7,.46],[.05,.28,.2],[.8,.42,.03]]),r=s*(.45+t()*.4),i=Math.round(r/.42);for(let t=0;t<i;t++){let a=-r/2+r*t/i,o=-r/2+r*(t+1)/i,s=t%2?n:[.82,.78,.66];e.face([[a,2.3,y+1.4],[o,2.3,y+1.4],[o,2.92,y+.03],[a,2.92,y+.03]],s,Q.cloth),e.face([[a,2.08,y+1.42],[o,2.08,y+1.42],[o,2.3,y+1.4],[a,2.3,y+1.4]],s,Q.cloth)}}else if(b<.66){let n=(l>1?h:0)+2.45;jx(e,t,[-s/2+.2,n,y+.55],[s/2-.2,n,y+.55])}if(t()<.24&&e5(e,t,(t()<.5?-1:1)*(s/2-.5),g*(.65+t()*.35),y,t()<.65?Sx[0]:Cx),t()<.4){let n=t()<.5?-1:1,r=1.8+t()*2.2,i=2.3+t()*1.3,a=c*(.5+t()*.42),o=n*(s/2+r/2-.05),l=(t()-.5)*(c-a)+.1,d=t()<.5?u:Ox(u,.72+t()*.2);if(e.setWear(Math.min(1,f+.25),i),e.box(o,-5,l,r,i+5,a,d,Q.plaster),t()<.65){let s=o-n*r/2,c=o+n*(r/2+.3),u=[[s,i+.85,l+a/2+.2],[c,i+.05,l+a/2+.2],[c,i+.05,l-a/2-.2],[s,i+.85,l-a/2-.2]];e.face(n>0?u:[u[1],u[0],u[3],u[2]],Ox(_,.75+t()*.4),Q.tile);for(let t of[-1,1])e.face([[s,i,l+t*a/2],[c-n*.3,i,l+t*a/2],[s,i+.78,l+t*a/2]],d,Q.plaster)}else for(let n=0;n<3;n++)Ax(e,t,o+(t()-.5)*r*.7,i,l+(t()-.5)*a*.7);e.push([o,0,l+a/2+.01],0),Xx(e,t,0,.95,{...v,w:.6,h:.75}),e.pop()}if(l>1&&b>=.66&&t()<.45){let n=t()<.5?1:-1;for(let r=0;r<11;r++)e.box(-n*(s/2-.3)+n*r*.34,-1.2,y+.55,.36,1.2+(r+1)*h/11,1.05,Ox(Yx,.9+t()*.2),Q.stone);e.rod([-n*(s/2-.3),1.2,y+1.05],[-n*(s/2-.3)+n*3.4,h+1,y+1.05],.07,Jx,Q.metal)}e.pop(),e.setWear(.3,8)}var n5={x:-18,z:108},r5=[.84,.82,.76],i5=[.55,.035,.02],a5=[.03,.03,.032],o5=[.55,.46,.33];function s5(e,t){let{x:n,z:r}=n5,i=Math.max(bx(n,r),bx(n+3,r),bx(n-3,r),bx(n,r+3));n5.base=i;let a=i-.4;e.lathe(n,r,[[7.2,a-7],[7,a+1.1],[6.2,a+1.1]],8,o5,Q.stone),e.lathe(n,r,[[6.2,a+1.1],[.01,a+1.15]],8,o5,Q.stone);let o=e=>4.1-1.55*e-.25*Math.sin(e*Math.PI);for(let t=0;t<5;t++){let i=[];for(let e=0;e<=4;e++){let n=(t+e/4)/5;i.push([o(n),a+1.1+n*21])}e.setWear(.55,a+1.1+21),e.lathe(n,r,i,40,t%2?i5:r5,Q.plaster)}let s=a+1.1+21;for(let t=0;t<5;t++){let i=.14+t*.18,s=.35+t*1.25,c=o(i)+.04;e.push([n+Math.sin(s)*c,a+1.1+i*21,r+Math.cos(s)*c],s),e.box(0,-.15,0,.9,1.4,.14,r5,Q.plaster),e.box(0,0,.07,.6,1.1,.06,[.03,.04,.05],Q.glass),e.pop()}e.push([n,a+1.1,r+o(0)-.05],0),e.box(0,0,0,1.9,3,.45,o5,Q.stone),e.box(0,0,.22,1.2,2.5,.1,[.07,.12,.16],Q.wood),e.pop(),e.lathe(n,r,[[2.55,s-.5],[3.75,s],[3.75,s+.35],[.01,s+.36]],40,r5,Q.plaster);for(let t=0;t<28;t++){let i=t/28*Math.PI*2,a=(t+1)/28*Math.PI*2,o=(e,t)=>[n+Math.sin(e)*3.55,s+.35+t,r+Math.cos(e)*3.55];e.rod(o(i,0),o(i,1.15),.09,a5,Q.metal),e.rod(o(i,1.15),o(a,1.15),.12,a5,Q.metal),e.rod(o(i,.6),o(a,.6),.06,a5,Q.metal)}e.lathe(n,r,[[2.35,s+.35],[2.35,s+1.15]],24,r5,Q.paint),e.lathe(n,r,[[2.15,s+1.15],[2.15,s+3.7]],24,[.05,.08,.09],Q.glass),e.lathe(n,r,[[.6,s+1.5],[.85,s+2.1],[.85,s+2.8],[.5,s+3.3]],12,[.6,.45,.2],Q.lamp);for(let t=0;t<12;t++){let i=t/12*Math.PI*2;e.rod([n+Math.sin(i)*2.19,s+1.1,r+Math.cos(i)*2.19],[n+Math.sin(i)*2.19,s+3.75,r+Math.cos(i)*2.19],.13,i5,Q.paint)}e.lathe(n,r,[[2.2,s+2.4],[2.22,s+2.5]],24,i5,Q.paint),e.lathe(n,r,[[2.7,s+3.7],[2.55,s+4],[2.1,s+4.75],[1.3,s+5.35],[.4,s+5.65],[.28,s+6.2],[.01,s+6.4]],28,i5,Q.paint),e.rod([n,s+6.3,r],[n,s+8.2,r],.1,a5,Q.metal),n5.top=s+2.4;let c=n-3,l=r-15;t5(e,t,{x:c,y:bx(c,l)-.2,z:l,rot:.12,w:10,d:6.5,floors:1,wall:r5,roof:[.5,.09,.045],style:`gable`,age:.3});for(let t=0;t<18;t++){let a=t/18*Math.PI*2,o=(t+.86)/18*Math.PI*2;if(Math.abs(a-Math.PI)<.5)continue;let s=n+Math.sin(a)*11,c=r+Math.cos(a)*11,l=n+Math.sin(o)*11,u=r+Math.cos(o)*11,d=Math.min(bx(s,c),bx(l,u));d<i-6||(e.push([(s+l)/2,d-.6,(c+u)/2],Math.atan2(l-s,u-c)),e.setWear(.8,1.6),e.box(0,0,0,.45,1.6,Math.hypot(l-s,u-c),r5,Q.plaster),e.pop())}}var c5=[[-338,6],[-330,-8],[-292,-34],[-240,-43],[-182,-44],[-132,-36],[-92,-10],[-80,8]];function l5(e){if(e<=c5[0][0])return c5[0][1];for(let t=1;t<c5.length;t++)if(e<=c5[t][0]){let n=(e-c5[t-1][0])/(c5[t][0]-c5[t-1][0]);return x8(c5[t-1][1],c5[t][1],n)}return c5[c5.length-1][1]}var u5=[[.82,.79,.71],[.82,.79,.71],[.8,.77,.7],[.76,.7,.56],[.82,.68,.45],[.77,.52,.24],[.68,.34,.19],[.74,.46,.36],[.83,.81,.76],[.55,.62,.62],[.74,.6,.38]],d5=[[.48,.15,.06],[.54,.2,.075],[.38,.11,.048],[.55,.27,.12],[.33,.13,.07],[.45,.21,.12]],f5={x:-204,z:-96},p5=[.53,.43,.29],m5=[.55,.46,.32];function h5(e,t){let n=[],r=(e,t,r)=>n.push([e,t,r]);for(let n=0;n<8;n++){let i=-322+t()*6;for(;i<-92;){let a=t()<.22,o=a?3.7+t()*1.3:5.2+t()*4.4,s=4.8+t()*3,c=i+o/2;if(i+=o+(t()<(n<3?.62:.35)?.05+t()*.15:.9+t()*(n<3?2.4:4.8)),n>3&&t()<(n-3)*.19||n>0&&t()<.07)continue;let l=l5(c)-11.6-n*10.2+(t()-.5)*(n===0?2.6:5);if(Math.hypot(c-f5.x,l-f5.z)<15)continue;let u=bx(c,l+s*.3);if(u<.5||u>40)continue;let d=(l5(c+5)-l5(c-5))/10,f=-Math.atan(d)+(t()-.5)*(n===0?.16:.62),p=n===0?t()<.12?1:t()<.55?2:3:1+(t()*(a?2.7:2.1)|0);t5(e,t,{x:c,y:Math.max(u-.25,1.75),z:l,rot:f,w:o,d:s,floors:p,wall:Dx(t,u5),roof:Dx(t,d5)}),r(c,l,Math.max(o,s)*.66+.7)}}let i=bx(f5.x,f5.z)-.4,a=[.82,.76,.62];t5(e,t,{x:f5.x+6,y:i,z:f5.z-1,rot:.05,w:17,d:9.5,floors:2,wall:a,roof:d5[1],style:`gable`,age:.6}),e.push([f5.x-5.5,i,f5.z+1],.05),e.setWear(.65,19.5),e.box(0,-5,0,5.2,23,5.2,a,Q.plaster);for(let t of[12.2,17.9])e.box(0,t,0,5.8,.35,5.8,[.7,.58,.4],Q.stone);for(let t of[-2.55,2.55])for(let n of[-2.55,2.55])e.box(t,-5,n,.55,17.2,.55,[.62,.5,.33],Q.stone);for(let t=0;t<4;t++){e.push([0,0,0],t*Math.PI/2);for(let t of[-.95,.95])e.box(t,13.4,2.6,1.4,2.9,.07,[.62,.5,.33],Q.stone),e.box(t,13.5,2.65,1.1,2.65,.05,[.03,.025,.02],Q.metal),e.lathe(t,2.65,[[.56,16.1],[.4,16.55],[.01,16.7]],8,[.03,.025,.02],Q.metal);e.box(0,8.1,2.63,1.9,1.9,.05,[.62,.5,.33],Q.stone),e.box(0,8.3,2.67,1.5,1.5,.04,[.8,.76,.64],Q.paint),e.box(0,9,2.71,.1,.6,.03,[.03,.03,.03],Q.metal),e.box(.22,9,2.71,.45,.09,.03,[.03,.03,.03],Q.metal),e.pop()}e.box(0,18.25,0,4.3,1.3,4.3,a,Q.plaster);let o=[0,25.5,0],s=2.7,c=19.55,l=[.5,.16,.065];return e.face([[-2.7,c,s],[s,c,s],o],l,Q.tile),e.face([[s,c,s],[s,c,-2.7],o],l,Q.tile),e.face([[s,c,-2.7],[-2.7,c,-2.7],o],l,Q.tile),e.face([[-2.7,c,-2.7],[-2.7,c,s],o],l,Q.tile),e.rod([0,25.3,0],[0,27.2,0],.14,[.05,.05,.05],Q.metal),e.rod([-.55,26.55,0],[.55,26.55,0],.14,[.05,.05,.05],Q.metal),e.pop(),e.setWear(.4,8),r(f5.x,f5.z,15),g5(e,t),_5(e,t,(e,t,r=.8)=>!n.some(([n,i,a])=>(e-n)**2+(t-i)**2<(a*.8+r)**2)),v5(e,t),y5(e,t),{blocked:(e,t)=>e>-330&&e<-95&&t>l5(e)-9.5||n.some(([n,r,i])=>(e-n)**2+(t-r)**2<i*i)}}function g5(e,t){for(let n=1;n<=6;n++){let r=3.2;for(let i=-318+t()*8;i<-102-n*4;i+=r){let a=i+r,o=l5(i)-11.6-n*10.2+5.4,s=l5(a)-11.6-n*10.2+5.4,c=bx(i,o),l=bx(a,s);if(c<1||l<1||c>38||Math.abs(l-c)>3)continue;let u=[(i+a)/2,(o+s)/2];if(Math.hypot(u[0]-f5.x,u[1]-f5.z)<13)continue;let d=.22;if(e.face([[i,c+d,o+1.1],[a,l+d,s+1.1],[a,l+d+.12,s-1.1],[i,c+d+.12,o-1.1]],Ox(m5,.8+t()*.3),Q.cobble),t()<.82){let n=Math.max(c,l)+.35+t()*.5;e.push([u[0],0,u[1]+1.3],-Math.atan2(s-o,a-i)),e.box(0,Math.min(c,l)-2.6,0,3.35,n-Math.min(c,l)+2.6,.45,Ox(p5,.7+t()*.45),Q.stone),t()<.4&&kx(e,t,(t()-.5)*2,n+.1,.1,1.1,.35,.45,26,.45,t()<.4?Dx(t,Sx):Cx),e.pop()}t()<.09&&Mx(e,t,i+t()*r,c+d,o+(t()-.5)),t()<.12&&Ax(e,t,i+t()*r,c+d,o-.8,1+t()*.6)}}}function _5(e,t,n){let r=0;for(let i=0;i<1500&&r<260;i++){let i=-324+t()*234,a=l5(i)-15-t()**1.15*74;if(!n(i,a,1.4))continue;let o=bx(i,a);if(o<1.5||o>40)continue;r++;let s=t();if(s<.55)Wx(e,t,i,o,a);else if(s<.68){let n=2.2+t()*2;for(let t of[-n/2,n/2])e.rod([i+t,o-.8,a],[i+t,o+1.9,a],.09,[.2,.12,.06],Q.wood);jx(e,t,[i-n/2,o+1.85,a],[i+n/2,o+1.85,a])}else if(s<.8){let n=1.6+t()*1.6,r=1.4+t()*1.2;e.push([i,o,a],t()*3),e.setWear(.9,1.8),e.box(0,-1.5,0,n,3.3,r,Ox(Dx(t,u5),.75),t()<.5?Q.wood:Q.plaster),e.face([[-n/2-.2,2.15,r/2+.2],[n/2+.2,2.15,r/2+.2],[n/2+.2,1.75,-r/2-.2],[-n/2-.2,1.75,-r/2-.2]],Dx(t,[[.28,.12,.06],[.25,.27,.27],[.45,.17,.07]]),Q.tile),e.pop(),e.setWear(.4,8)}else kx(e,t,i,o+.35,a,1.4,.55,1.4,46,.55,t()<.45?Dx(t,Sx):Cx)}}function v5(e,t){for(let n=-326;n<-98;n+=6){let r=Math.min(n+6,-98),i=l5(n),a=l5(r),o=Math.hypot(r-n,a-i);e.push([(n+r)/2,0,(i+a)/2],-Math.atan2(a-i,r-n)),e.setWear(.8,2),e.box(0,-4,-1.4,o+.5,5.75+(t()-.5)*.12,6.4,Ox(p5,.85+t()*.3),Q.stone),e.box(0,-3,-8.1,o+.9,4.74+t()*.04,7.4,Ox(m5,.85+t()*.25),Q.cobble);for(let n=-2.5;n<3;n+=1.15)e.box(n+(t()-.5)*.1,1.68,1.62,1.05,.22+t()*.1,.55+t()*.12,Ox(m5,.8+t()*.4),Q.stone);let s=1.76;if(t()<.8&&e.lathe(t()*3-1.5,1.2,[[.2,s],[.15,2.16],[.25,2.2800000000000002],[.01,2.34]],8,[.05,.045,.04],Q.metal),t()<.5){let n=t()*4-2;for(let t=0;t<10;t++){let r=e=>[n+Math.cos(e/10*6.283)*.42,.75+Math.sin(e/10*6.283)*.42,1.9];e.rod(r(t),r(t+1),.2,[.02,.02,.02],Q.cloth)}e.rod([n,1.15,1.9],[n,1.8,1.75],.05,[.35,.25,.12],Q.cloth)}for(let n=0;n<3;n++){let r=-2.2+n*2.2+(t()-.5)*.9,i=t()*1.4-.4,a=-4.2-t()*2.6,o=t();if(o<.15)Nx(e,t,r,s,i);else if(o<.25)Px(e,t,r,s,i-.2);else if(o<.34)Ix(e,t,r,s,i-.5);else if(o<.41)for(let n=0;n<3;n++)Fx(e,t,r+n*.7-.7,s,-1.8-t());else if(o<.47)Lx(e,t,r,s,i+.2);else if(o<.6)Bx(e,t,r,1.73,a);else if(o<.66)Hx(e,t,r,1.73,-5.4);else if(o<.72)Rx(e,t,r,1.78,-2.4,(t()-.5)*.6,!0);else if(o<.8)Vx(e,r,s,-.2);else for(let n=0,i=1+(t()*3|0);n<i;n++)Mx(e,t,r+n*.65,s,-1-t()*3);t()<.55&&Mx(e,t,r+(t()-.5)*2,s,-2.6-t()*3.4),t()<.3&&Ax(e,t,r+t()-.5,1.72,-7.9,1.1+t()*.7)}if(t()<.16&&Ux(e,t,[-3,5.4,-.2],[3,5.2,-7.6]),e.pop(),t()<.42){let o=n+t()*5,s=l5(o)+3.1+t()*1.6;Rx(e,t,o,-.14,s,-Math.atan2(a-i,r-n)+(t()-.5)*.5,!1),e.rod([o+1.6,.5,s],[o+2.2,1.85,l5(o+2.2)+1.5],.04,[.4,.3,.15],Q.cloth)}}e.setWear(.4,8)}function y5(e,t){let n=[[-322,-14],[-318,6],[-308,22],[-292,33],[-272,38]],r=C8(515);for(let i=0;i<n.length-1;i++){let[a,o]=n[i],[s,c]=n[i+1],l=Math.hypot(s-a,c-o);e.push([(a+s)/2,0,(o+c)/2],-Math.atan2(c-o,s-a)),e.box(0,-5,0,l+2.4,6.7+i*.01,3.8,p5,Q.stone),e.box(0,1.7,-1.5,l+2,.7,.6,m5,Q.stone);for(let t=0;t<l*1.6;t++){let t=.7+r()*1.6,n=r()<.5?-1:1;e.push([(r()-.5)*l,-.9+r()*.9,n*(2.1+r()*1.4)],r()*3),e.box(0,0,0,t,t*(.55+r()*.45),t*(.8+r()*.6),Ox(p5,.55+r()*.45),Q.stone),e.pop()}t()<.7&&Nx(e,t,(t()-.5)*l*.6,1.72,.5),t()<.7&&Px(e,t,(t()-.5)*l*.6,1.72,.9),e.pop()}let[i,a]=n[n.length-1];e.lathe(i,a,[[1.2,1.6],[.75,5.2],[1.05,5.4]],12,[.55,.035,.02],Q.paint),e.lathe(i,a,[[.55,5.4],[.55,6.3]],10,[.1,.1,.1],Q.lamp),e.lathe(i,a,[[.8,6.3],[.05,7]],12,[.55,.035,.02],Q.paint)}var x5=[.84,.82,.76],S5=[.03,.025,.02],C5=[.38,.22,.1];function w5(e,t,n,r,i){let a=e=>{let r=e/18,i=(r-.5)*t,a=n/2*(r>.45?Math.sqrt(Math.max(.004,1-((r-.45)/.55)**2)):.8+.2*Math.sin(r/.45*Math.PI*.5)),o=.55+.35*(2*r-1)**2+.5*r*r*r;return[[i*.86,-.42,a*.08],[i*.94,-.18,a*.72],[i,.16,a*.95],[i*1.015,o-.22,a*1.02],[i*1.03,o,a*1.03]]},o=[[.28,.04,.025],r,r,i],s=(t,n)=>e.face(t,n,Q.hull).lastUVs(t.map(e=>[e[0],e[1]]));for(let t=0;t<18;t++){let n=a(t),r=a(t+1);for(let e=0;e<4;e++){s([n[e],r[e],r[e+1],n[e+1]],o[e]);let t=e=>[e[0],e[1],-e[2]];s([t(r[e]),t(n[e]),t(n[e+1]),t(r[e+1])],o[e])}for(let t of[1,-1])e.rod([n[3][0],n[3][1],n[3][2]*t*1.015],[r[3][0],r[3][1],r[3][2]*t*1.015],.09,[.16,.09,.045],Q.wood);let i=[n[4][0],n[4][1]-.2,n[4][2]*.94],c=[r[4][0],r[4][1]-.2,r[4][2]*.94];e.face([i,c,[c[0],c[1],-c[2]],[i[0],i[1],-i[2]]],C5,Q.wood);for(let t of[1,-1])e.rod([n[4][0],n[4][1],n[4][2]*t],[r[4][0],r[4][1],r[4][2]*t],.11,x5,Q.paint)}let c=a(0);s([[c[4][0],c[4][1],-c[4][2]],[c[1][0],c[1][1],-c[1][2]],c[1],c[4]],r)}function T5(e,t,n,r=8.5){let i=new W8;i.setWear(.85,2),w5(i,r,r*.34,t,n);for(let[t,n]of[[-.24,1],[.04,1],[-.12,-1],[.17,-1]]){let a=n*(r*.17+.12),o=.16+e()*.16;i.lathe(t*r,a,[[.08,o],[.24,o+.07],[.24,o+.2],[.08,o+.27]],9,[.018,.018,.02],Q.cloth),i.rod([t*r,o+.27,a],[t*r,.75,a-n*.14],.03,[.3,.24,.14],Q.cloth)}let a=-r*.22;i.box(a,.5,0,r*.22,1.45,r*.2,x5,Q.paint),i.box(a,1.25,0,r*.225,.5,r*.205,[.04,.06,.08],Q.glass,{top:!1}),i.box(a,1.95,0,r*.27,.12,r*.25,n,Q.paint);let o=r*.12,s=4.2+e()*2.6;i.rod([o,.4,0],[o,s,0],.13,C5,Q.wood),i.rod([o,2.1,0],[o+r*.28,2.5,0],.09,C5,Q.wood),i.rod([o,s,0],[r*.52,1.4,0],.035,S5,Q.metal),i.rod([o,s,0],[-r*.47,1.2,0],.035,S5,Q.metal),i.box(o,s-.35,.28,.02,.35,.5,[.7,.1,.05],Q.cloth);for(let e=0;e<3;e++){let t=r*.08-e*.7;i.lathe(t,r*.15,[[.02,.45],[.2,.65],[.2,.8],[.02,1]],8,[.85,.28,.03],Q.paint)}return i.lathe(r*.27,0,[[.75,.55],[.55,.85],[.05,1]],10,[.05,.22,.2],Q.cloth),i.box(-r*.4,.62,0,.7,.4,.9,C5,Q.wood),i.build()}var k5=[[-152,-33,.15,[.82,.8,.74],[.55,.05,.03],8.2],[-170,-35,3.2,[.05,.22,.42],[.85,.82,.7],9],[-196,-34,.05,[.82,.8,.74],[.04,.28,.22],7.4],[-219,-32,-.12,[.62,.08,.04],[.85,.82,.7],8.6],[-254,-29,2.9,[.82,.8,.74],[.05,.18,.45],9.4],[-278,-17,-.7,[.05,.3,.3],[.85,.65,.1],7.8],[-228,11,1.9,[.84,.82,.76],[.6,.07,.03],11.5],[-194,-9,.8,[.07,.16,.36],[.8,.78,.7],7],[-292,8,1.1,[.8,.55,.12],[.05,.12,.25],6.6]];
 const data=new W8(800000), seed=C8(2024);
 s5(data,seed); h5(data,seed);
 const town=data.build();
 const mooredSeed=C8(88);
 town.boats=k5.map(([x,z,yaw,body,paint,l],i)=>({
   ...T5(mooredSeed,body,paint,l),x,z,yaw,i
 }));
 return town;
}
const TOWN_SHADE="\nvec3 builtShade(vec3 wp, vec3 nrm, vec3 tint, float kind, vec2 uvv, vec2 wear, vec3 cam,\n  vec3 sun, vec3 sunCol, vec3 zen, vec3 hor, vec3 glow, float golden,\n  float fog, vec3 skyAmb, vec3 gndAmb) {\n  vec2 shift = vec2(wp.x, wp.z) * 0.0071;\n  vec4 n1 = texture(u_bottleNoise2D, uvv * 0.105 + shift);\n  vec4 n2 = texture(u_bottleNoise2D, uvv * 0.61 + shift * 3.0);\n  // long vertical runs\n  vec4 n3 = texture(u_bottleNoise2D, vec2(uvv.x * 0.42, uvv.y * 0.032) + shift * 5.0);\n  vec4 n4 = texture(u_bottleNoise2D, uvv * 0.23 + vec2(0.37, 0.11) + shift * 2.0);\n  vec4 bx = texture(u_bottleNoise2D, uvv * 0.61 + shift * 3.0 + vec2(0.012, 0.0));\n  vec4 by = texture(u_bottleNoise2D, uvv * 0.61 + shift * 3.0 + vec2(0.0, 0.012));\n  vec4 leafN = texture(u_bottleNoise2D, uvv * 1.7 + shift * 9.0);\n  vec4 cobN = texture(u_bottleNoise2D, uvv * 0.34);\n\n  vec3 toEye = cam - wp;\n  float dist = length(toEye);\n  vec3 V = toEye / dist;\n\n  vec3 n = normalize(nrm);\n  if (dot(n, V) < 0.0) { n = -n; }\n  int m = int(kind + 0.5);\n  vec3 col = tint;\n  float rough = 0.0;\n  float ao = 1.0;\n  float nearView = 1.0 - smoothstep(90.0, 320.0, dist);\n  float age = wear.x;\n  vec3 T = cross(vec3(0.0, 1.0, 0.0), n);\n  T = T / max(length(T), 0.001);\n  vec3 B = cross(n, T);\n  vec2 grain = vec2(bx.r - n2.r, by.r - n2.r);\n\n  if (m == 0) {\n    // limewash laid on in uneven coats, sun-bleached in places and grimy in others\n    col *= 0.8 + 0.34 * n1.r;\n    col = mix(col, col * vec3(0.88, 0.76, 0.56), smoothstep(0.42, 0.72, n4.r) * (0.3 + age * 0.6));\n    col = mix(col, col * vec3(0.7, 0.72, 0.74), smoothstep(0.55, 0.8, n1.a) * age * 0.55);\n    // rain runs down from the eaves\n    float top = max(wear.y - uvv.y, 0.0);\n    float streak = smoothstep(0.48, 0.74, n3.r) * (exp(-top * 0.38) + 0.22);\n    col *= 1.0 - clamp(streak, 0.0, 1.0) * (0.14 + 0.4 * age);\n    // plaster fallen away to the stone underneath\n    float low = (1.0 - smoothstep(0.0, 2.4, uvv.y));\n    float hole = n4.g * 0.5 + n1.g * 0.32 + n2.r * 0.22 + low * 0.17;\n    float edge = 0.86 - age * 0.2;\n    float peel = smoothstep(edge, edge + 0.025, hole);\n    float rim = smoothstep(edge - 0.07, edge, hole) * (1.0 - peel);\n    float course = floor(uvv.y * 3.3);\n    float block = fract(uvv.x * 1.9 + course * 0.47);\n    float mortar = max(1.0 - smoothstep(0.03, 0.14, block), 1.0 - smoothstep(0.05, 0.2, fract(uvv.y * 3.3)));\n    vec3 rubble = mix(vec3(0.34, 0.21, 0.11), vec3(0.5, 0.38, 0.22), n2.a) * (0.75 + 0.5 * n2.r);\n    rubble = mix(rubble, vec3(0.55, 0.48, 0.36), mortar * 0.7 * nearView);\n    col *= 1.0 - rim * 0.22;\n    col = mix(col, rubble, peel);\n    // damp rising from the ground\n    float damp = (1.0 - smoothstep(0.0, 2.2, uvv.y + (n2.r - 0.5) * 2.2));\n    col *= mix(vec3(1.0), vec3(0.55, 0.54, 0.42), damp * (0.3 + 0.55 * age));\n    // cracks\n    float crack = (1.0 - smoothstep(0.0, 0.05, n4.b)) * smoothstep(0.5, 0.68, n1.r);\n    col *= 1.0 - crack * (0.2 + 0.3 * age) * nearView;\n    n = normalize(n - (T * grain.x + B * grain.y) * (0.9 + peel * 2.0) * nearView);\n    ao = 1.0 - exp(-top * 2.4) * 0.28;\n  } else if (m == 1) {\n    // hand-laid curved clay tiles: no two the same, rows that wander\n    float jx = uvv.x * 3.1 + (n4.r - 0.5) * 1.1;\n    float jy = uvv.y * 2.35 + (n1.a - 0.5) * 1.0 + (n2.r - 0.5) * 0.25;\n    vec2 id = floor(vec2(jx, jy));\n    float lane = fract(jx);\n    float row = fract(jy);\n    float r = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453);\n    float r2 = fract(sin(dot(id, vec2(39.3468, 11.135))) * 24634.6345);\n    vec3 c = tint;\n    c = mix(c, tint * vec3(0.55, 0.45, 0.45), step(0.58, r));\n    c = mix(c, vec3(0.62, 0.38, 0.21), step(0.78, r));\n    c = mix(c, vec3(0.55, 0.43, 0.3), step(0.9, r));\n    c = mix(c, vec3(0.1, 0.065, 0.05), step(0.955, r));\n    col = mix(tint * 0.9, c * (0.72 + 0.5 * r2), nearView);\n    // whole patches replaced or sooted\n    col *= mix(vec3(1.0), vec3(1.3, 1.05, 0.8), smoothstep(0.6, 0.64, n4.g) * 0.8);\n    col *= 0.7 + 0.55 * n1.r;\n    // lichen bloom and moss in the hollows\n    col = mix(col, vec3(0.4, 0.38, 0.24), smoothstep(0.55, 0.78, n1.g + (n2.a - 0.5) * 0.5) * (0.2 + age * 0.55));\n    col = mix(col, vec3(0.06, 0.085, 0.018), smoothstep(0.6, 0.76, n4.a + (1.0 - abs(lane - 0.5) * 2.0 - 0.5) * -0.25) * smoothstep(0.35, 0.9, age) * 0.85);\n    float lip = 1.0 - smoothstep(0.0, 0.24, row);\n    float gap = smoothstep(0.32, 0.5, abs(lane - 0.5));\n    col *= 1.0 - lip * 0.5 * nearView - gap * 0.48 * nearView;\n    n = normalize(n + T * sin((lane - 0.5) * 3.14159) * 0.75 * nearView + B * (row - 0.5) * 0.35 * nearView - (T * grain.x + B * grain.y) * 0.8 * nearView);\n  } else if (m == 3) {\n    // old paint on boards, scoured back to grey wood\n    float plank = fract(uvv.x * 5.5);\n    col *= 0.72 + 0.5 * n2.a;\n    col = mix(col, vec3(0.3, 0.25, 0.18) * (0.6 + n2.r), smoothstep(0.62 - age * 0.18, 0.72 - age * 0.18, n3.r * 0.6 + n2.g * 0.4));\n    col *= 1.0 - (1.0 - smoothstep(0.02, 0.12, plank)) * 0.35 * nearView;\n  } else if (m == 5) {\n    float wob = uvv.y * 2.1 + (n4.r - 0.5) * 0.7;\n    float course = floor(wob);\n    float run = uvv.x * 1.15 + course * 0.43 + (n2.r - 0.5) * 0.4;\n    float mortar = max(1.0 - smoothstep(0.02, 0.11, fract(run)), 1.0 - smoothstep(0.03, 0.17, fract(wob)));\n    float r = fract(sin(dot(vec2(floor(run), course), vec2(12.9898, 78.233))) * 43758.5453);\n    col *= (0.66 + 0.55 * r) * (0.72 + 0.55 * n2.r) * (1.0 - mortar * 0.38 * nearView);\n    col = mix(col, col * vec3(0.62, 0.68, 0.4), smoothstep(0.55, 0.75, n1.g) * 0.7);\n    n = normalize(n - (T * grain.x + B * grain.y) * 2.2 * nearView);\n  } else if (m == 4) {\n    // painted metal and hull paint, chipped and rust-run\n    col *= 0.86 + 0.24 * n1.r;\n    col = mix(col, vec3(0.22, 0.09, 0.03), smoothstep(0.66, 0.8, n3.r * 0.55 + n2.g * 0.45) * age * 0.8);\n    col *= 1.0 - smoothstep(0.55, 0.8, n4.a) * 0.18;\n    rough = 1.0;\n  } else if (m == 12) {\n    // a working boat's planking (uv: along the hull, height above the waterline). Paint gone chalky in the sun,\n    // knocked through to the wood, rust weeping down from the fittings, weed and a salt tide-mark at the water\n    col *= 0.72 + 0.5 * n1.r;\n    col = mix(col, col * 0.62 + vec3(0.16, 0.15, 0.13), smoothstep(0.45, 0.72, n4.g) * 0.75);\n    col = mix(col, vec3(0.23, 0.15, 0.085) * (0.6 + n2.r), smoothstep(0.6, 0.69, n2.g * 0.55 + n1.a * 0.45) * 0.9 * nearView);\n    col = mix(col, vec3(0.2, 0.075, 0.022), smoothstep(0.55, 0.74, n3.r) * 0.7);\n    float strake = 1.0 - smoothstep(0.02, 0.13, fract(uvv.y * 5.4 + (n4.r - 0.5) * 0.18));\n    col *= 1.0 - strake * 0.42 * nearView;\n    float level = uvv.y + (n2.r - 0.5) * 0.2 + (n1.r - 0.5) * 0.08;\n    col = mix(col, vec3(0.52, 0.5, 0.41), smoothstep(0.17, 0.22, level) * (1.0 - smoothstep(0.24, 0.34, level)) * 0.65);\n    col *= 1.0 - (1.0 - smoothstep(0.2, 0.3, level)) * 0.42;\n    col = mix(col, vec3(0.032, 0.052, 0.014) * (0.7 + n2.a), 1.0 - smoothstep(0.03, 0.16, level));\n    n = normalize(n - (T * grain.x + B * grain.y) * 0.7 * nearView + B * strake * 0.25 * nearView);\n  } else if (m == 13) {\n    // sailcloth (uv: across the sail, up it, both 0..1): stitched panels, a grubby foot, a patch\n    float panel = fract(uvv.y * 11.0 + uvv.x * 0.9);\n    col *= 0.9 + 0.16 * n2.r;\n    col *= 1.0 - (1.0 - smoothstep(0.0, 0.07, panel)) * 0.22;\n    col = mix(col, col * vec3(0.78, 0.68, 0.5), (1.0 - smoothstep(0.02, 0.3, uvv.y + (n1.r - 0.5) * 0.25)) * 0.7);\n    col = mix(col, col * vec3(0.82, 0.76, 0.66), smoothstep(0.56, 0.7, n4.r) * 0.6);\n    if (abs(uvv.x - 0.46) < 0.13 && abs(uvv.y - 0.33) < 0.036) { col *= vec3(0.84, 0.8, 0.7); }\n  } else if (m == 7) {\n    col *= 0.82 + 0.3 * n2.r;\n    n = normalize(n - (T * grain.x + B * grain.y) * 1.2);\n  } else if (m == 9) {\n    // leaves and blossom: ragged cut-outs\n    if (leafN.a + (leafN.r - 0.5) * 0.7 < 0.5 + 0.06 * nearView) { discard; }\n    float r = fract(sin(dot(floor(uvv * 7.0 + wp.xz), vec2(12.9898, 78.233))) * 43758.5453);\n    vec3 green = mix(vec3(0.035, 0.085, 0.012), vec3(0.14, 0.2, 0.035), leafN.r);\n    col = mix(green, tint * (0.7 + 0.6 * leafN.g), step(0.52, r));\n  } else if (m == 10) {\n    // worn cobbles with weeds between\n    float seam = 1.0 - smoothstep(0.0, 0.11, cobN.b);\n    col *= (0.68 + 0.55 * n2.r) * (0.8 + 0.4 * n1.r);\n    col = mix(col, vec3(0.13, 0.12, 0.05), seam * 0.65 * nearView);\n    col = mix(col, vec3(0.07, 0.11, 0.025), smoothstep(0.6, 0.75, n4.g) * 0.7);\n    n = normalize(n - (T * grain.x + B * grain.y) * 1.6 * nearView);\n  } else if (m == 11) {\n    // knotted mesh bunched in folds\n    vec2 k = (wp.xz + vec2(wp.y * 0.7, -wp.y * 0.5)) * 11.0 + vec2(n2.r, bx.a) * 5.0;\n    float cord = max(smoothstep(0.55, 0.95, abs(sin(k.x + k.y * 0.4))), smoothstep(0.55, 0.95, abs(sin(k.y - k.x * 0.4))));\n    col *= mix(1.0, mix(0.35, 2.1, cord), nearView) * (0.5 + 1.0 * n2.r);\n    n = normalize(n - (T * grain.x + B * grain.y) * 3.0);\n  }\n  // wet and weedy just above the water\n  float wet = 1.0 - smoothstep(0.25, 0.75, wp.y + (n2.r - 0.5) * 0.35);\n  if (m == 5) { col = mix(col, vec3(0.04, 0.05, 0.02), wet * 0.8); }\n\n  float shadow = pbrEvaluateSunShadow(u_shadowMap,u_shadowMatrix,u_shadowEnabled,\n        vWorld + normalize(nrm) * (dot(nrm,V)>0.0?0.1125:-0.1125),vec3(0.0),gl_FragCoord.xy);\n  float lit = max(dot(n, sun), 0.0);\n  float hemi = n.y * 0.5 + 0.5;\n  // light bounced up off sunlit stone and water\n  vec3 amb = mix(gndAmb * 1.15, skyAmb, hemi) * (0.66 + 0.34 * smoothstep(0.0, 6.0, wp.y));\n  vec3 litColor = col * (sunCol * lit * shadow * 0.9 + amb * 0.84 * ao);\n\n  vec3 R = reflect(-V, n);\n  if (m == 2 || m == 8) {\n    vec3 up = vec3(R.x, abs(R.y) + 0.02, R.z);\n    vec3 sky = bottleAtmos(normalize(up),sun,zen,hor,glow);\n    float F = 0.1 + 0.9 * pow(1.0 - max(dot(n, V), 0.0), 4.0);\n    // some rooms have a curtain drawn, some are dark\n    float pane = fract(sin(dot(floor(wp.xz * 0.9) + floor(wp.y * 0.7), vec2(12.9898, 78.233))) * 43758.5453);\n    vec3 inside = mix(tint, vec3(0.32, 0.27, 0.19), step(0.7, pane));\n    litColor = inside * (amb * 0.55 + sunCol * lit * shadow * 0.22) + sky * F * 0.75;\n    litColor += sunCol * pow(max(dot(R, sun), 0.0), 260.0) * shadow * 5.0;\n    // the lamp itself, turning on as the sun sinks\n    if (m == 8) { litColor += vec3(3.4, 2.2, 0.9) * (0.25 + golden * 0.75); }\n  }\n  if (m == 4 || m == 6 || m == 12) {\n    float F = 0.04 + 0.96 * pow(1.0 - max(dot(n, V), 0.0), 5.0);\n    litColor += sunCol * pow(max(dot(R, sun), 0.0), 55.0) * shadow * 0.45 + skyAmb * F * 0.45;\n  }\n  if (m == 7 || m == 9 || m == 13) {\n    // cloth and leaves let the sun through\n    litColor += col * sunCol * max(dot(-n, sun), 0.0) * 0.5 * shadow;\n  }\n  litColor = bottleAerial(litColor, cam, wp, sun, zen, hor, glow, fog);\n  return litColor;\n}\n";

// Opt-in only. The original v5 camera set, materials and placements remain intact.
function makePort(island) {
  const town=originalTown(),group=new THREE.Group(),boats=[];
  const shared=island.material.uniforms;
  const material=new THREE.ShaderMaterial({
    uniforms:shared, side:THREE.DoubleSide,
    vertexShader:`
      varying vec3 vLocal,vWorld,vNrm,vTint;
      varying vec2 vUV,vWear;
      varying float vKind;
      attribute vec3 tint;
      attribute vec2 wear;
      attribute float kind;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.0);
        vWorld=world.xyz;
        vLocal=(vWorld-vec3(0.,0.,-150.))*4.;
        vTint=tint;vWear=wear;vUV=uv;vKind=kind;
        vNrm=normalize(mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:ATMO_GLSL_COMMON + PBR_SUN_SHADOW_GLSL +
      BOTTLE_ROCK_GLSL.slice(0,BOTTLE_ROCK_GLSL.indexOf('float sdBox2r')) + TOWN_SHADE + `
      varying vec3 vTint;
      varying vec2 vUV,vWear;
      varying float vKind;
      void main(){
        vec3 lit=builtShade(vLocal,vNrm,vTint,vKind,vUV,vWear,u_camLocal,
          normalize(u_lightDir),u_sunColor*u_sunIntensity*.72,
          u_zenith,u_horizonAway,u_glow*u_glowStrength,1.-smoothstep(.01,.42,u_lightDir.y),
          u_fogDensity,u_hemiSky*u_hemiIntensity,u_hemiGround*u_hemiIntensity);
        gl_FragColor=vec4(lit,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  function add(src){
    const geo=new THREE.BufferGeometry();
    for(const name of ['position','normal','color','kind','wear','uv']){
      const size=name==='kind'?1:name==='wear'||name==='uv'?2:3;
      geo.setAttribute(name==='color'?'tint':name,new THREE.BufferAttribute(src[name],size));
    }
    geo.setIndex(new THREE.BufferAttribute(src.index,1));
    geo.computeBoundingSphere();
    const mesh=new THREE.Mesh(geo,material);
    group.add(mesh);return mesh;
  }
  const village=add(town);
  for(const b of town.boats)boats.push({mesh:add(b),x:b.x,z:b.z,i:b.i,yaw:b.yaw});
  group.position.copy(BOTTLE_ISLAND_OFFSET);group.scale.setScalar(BOTTLE_ISLAND_SCALE);
  // Building shadows share the same sunlight, depth map and filtering as the v5 cliff.
  const depth=new THREE.ShaderMaterial({colorWrite:false,side:THREE.DoubleSide,
    vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'void main(){gl_FragColor=vec4(0.);}'});
  const caster=new THREE.Mesh(village.geometry,depth);
  caster.scale.copy(group.scale);caster.position.copy(group.position);
  return {group,caster,update(t){
    for(const {mesh,x,z,i,yaw} of boats){
      const phase=i*1.7;
      mesh.position.set(x,(Math.sin(t*1.5+phase)*.16+Math.sin(t*2.3+phase*2)*.07)*.35*1.6,z);
      mesh.rotation.set(Math.sin(t*1.15+phase)*.08*.35,yaw+Math.sin(t*.31+i)*.06,Math.sin(t*.9+phase*1.3)*.06*.35,'YXZ');
    }
  }};
}

// Distant silhouette of the supplied SDF, with its own normals, AO and sky data.
// Only used for added outlying islands. Main island remains full resolution.
function distantRock(island){
  const points=[],normals=[],ao=[],sky=[],ids=[],cells=new Map();
  for(const mesh of island.group.children){
    const g=mesh.geometry,a=g.attributes,p=a.position.array,n=a.normal.array;
    const remap=new Uint32Array(a.position.count);
    for(let i=0;i<remap.length;i++){
      const x=p[3*i],y=p[3*i+1],z=p[3*i+2];
      const key=Math.floor(x/11)+128*Math.floor(z/11)+16384*Math.floor(y/8);
      if(!cells.has(key)){
        const k=ao.length;cells.set(key,k);
        points.push(x,y,z);normals.push(n[3*i],n[3*i+1],n[3*i+2]);
        ao.push(a.ao.array[i]);sky.push(a.sky.array[i]);
      }
      remap[i]=cells.get(key);
    }
    const src=g.index.array;
    for(let i=0;i<src.length;i+=3){
      const x=remap[src[i]],y=remap[src[i+1]],z=remap[src[i+2]];
      if(x!==y&&x!==z&&y!==z)ids.push(x,y,z);
    }
  }
  const g=new THREE.BufferGeometry();
  for(const [name,data,m] of [['position',points,3],['normal',normals,3],['ao',ao,1],['sky',sky,1]]){
    g.setAttribute(name,new THREE.Float32BufferAttribute(data,m));
  }
  g.setIndex(ids);g.computeBoundingSphere();return g;
}
function makeOutliers(island){
  const group=new THREE.Group(),proxy=distantRock(island),source=island.material;
  const layout=[
    [-375,-318,.31,1.1],[-542,-490,.17,-.7],[-185,-631,.29,2.6],[98,-785,.43,-1.1],
    [414,-506,.24,-2.4],[660,-668,.17,.88],[875,-381,.36,-1.4],[1035,-671,.21,2.3],
    [624,-1070,.31,-1.2],[-887,-928,.35,1.46],[-974,-561,.18,1.21],[-911,-200,.21,.9],
    [807,-1361,.48,1.04],[-647,-1462,.34,.4],[-290,-1790,.49,.2],[370,-1907,.28,1.79],
    [1026,-2005,.27,-1.45],[-1017,-1982,.42,2.4],[-118,-2129,.28,-1.43],[180,-1268,.35,-2.6]
  ];
  const active=layout.map(([x,z,s,yaw])=>{
    const mat=new THREE.ShaderMaterial({vertexShader:source.vertexShader,fragmentShader:source.fragmentShader,
      side:THREE.DoubleSide,uniforms:{...source.uniforms,u_camLocal:{value:new THREE.Vector3()},u_lightDir:{value:new THREE.Vector3()}}});
    const root=new THREE.Group(),far=new THREE.Mesh(proxy,mat),near=new THREE.Group();
    root.position.set(x,-.36,z);root.scale.setScalar(s);root.rotation.y=yaw;
    for(const m of island.group.children)near.add(new THREE.Mesh(m.geometry,mat));
    root.add(far);root.add(near);group.add(root);root.updateMatrixWorld(true);
    const inv=root.matrixWorld.clone().invert();
    return {root,far,near,mat,inv,s}
  });
  return {group,update(camera){
    for(const {root,far,near,mat,inv,s} of active){
      const distance=root.position.distanceTo(camera.position);
      near.visible=distance<745*s;
      far.visible=!near.visible;
      mat.uniforms.u_camLocal.value.copy(camera.position).applyMatrix4(inv);
      mat.uniforms.u_lightDir.value.copy(ATMO.u.lightDir.value).transformDirection(inv);
    }
  }};
}
function setupExpansion({scene,island,trees,rockShadow,syncShadowEnabled,orbit}){
  const byId=id=>document.getElementById(id);
  let port,outer;
  const state={town:false,wide:false};
  function town(on){
    if(on&&!port){
      port=makePort(island);
      scene.add(port.group);
      trees.casterMesh.userData.extra=port.caster;
      rockShadow.getCompileSpecs()[0].scene.add(port.caster);
    }
    state.town=on;
    if(port){port.group.visible=on;port.caster.visible=on}
    byId('withTown').checked=on;
    rockShadow.bake();syncShadowEnabled();
  }
  function wide(on,reset=true){
    if(on&&!outer){outer=makeOutliers(island);scene.add(outer.group)}
    if(outer)outer.group.visible=on;
    state.wide=on;byId('withSea').checked=on;
    orbit.state.extended=on;
    if(!on&&reset)orbit.setView('panorama');
  }
  const guard=fn=>{
    try{fn()}catch(e){byId('extraNote').textContent=e.message;console.error(e)}
  };
  byId('withTown').onchange=e=>guard(()=>town(e.target.checked));
  byId('withSea').onchange=e=>guard(()=>wide(e.target.checked));
  document.querySelectorAll('[data-visit]').forEach(b=>b.onclick=()=>guard(()=>{
    const place=b.dataset.visit;
    if(place==='port'||place==='beacon'){if(!state.town)town(true)}
    else if(!state.wide)wide(true);
    orbit.setView(place)
  }));
  byId('restoreV5').onclick=()=>{
    if(state.town)town(false);if(state.wide)wide(false);orbit.setView('panorama')
  };
  return {town,wide,state,update(camera,t){
    if(state.town){port.group.visible=camera.position.distanceTo(BOTTLE_ISLAND_OFFSET)<490;port.update(t)}
    if(state.wide)outer.update(camera)
  }};
}

// Cull runs of whole original indexed triangles. Neither tessellation nor
// attributes are regenerated. The order matters for alpha-blended foam.
function makeSurfaceVisibility(ocean,ring,foam,coast) {
  const vp=new THREE.Matrix4(), prev=new THREE.Matrix4(), frustum=new Frustum();
  function prepare(mesh,pad,skipDry=false){
    const g=mesh.geometry,pos=g.attributes.position,index=g.index;
    // In both shaders above +0.68 m the dry mesh is buried below opaque soil.
    // At z > 43 m the minimum analytic bed is (43-15-6.1)*.04 = .876 m.
    // Keep the original indices along the shore, on the ring and on the ground.
    const dst=index.array, group=6*16;
    let src=dst.slice();
    if(skipDry){
      let n=0;
      for(let i=0;i<src.length;i+=3){
        if(pos.getZ(src[i])>43 && pos.getZ(src[i+1])>43 && pos.getZ(src[i+2])>43)continue;
        src[n++]=src[i];src[n++]=src[i+1];src[n++]=src[i+2];
      }
      src=src.subarray(0,n);
      dst.set(src);g.setDrawRange(0,n);
    }
    const bounds=[], keep=new Uint8Array(Math.ceil(src.length/group)).fill(1);
    // Each group is a contiguous strip on the original plane or annulus.
    const v=new THREE.Vector3();
    for(let start=0;start<src.length;start+=group){
      const box=new Box3(),end=Math.min(start+group,src.length);
      for(let k=start;k<end;k++)box.expandByPoint(v.fromBufferAttribute(pos,src[k]));
      box.expandByScalar(pad);
      bounds.push(box);
    }
    index.setUsage(DynamicDrawUsage);
    return ()=>{
      let dirty=false;
      for(let i=0;i<bounds.length;i++){
        const on=frustum.intersectsBox(bounds[i])?1:0;
        if(keep[i]!==on){keep[i]=on;dirty=true}
      }
      if(!dirty)return;
      let written=0;
      for(let i=0;i<keep.length;){
        if(!keep[i]){i++;continue}
        const start=i*group;
        while(i<keep.length&&keep[i])i++;
        const end=Math.min(src.length,i*group);
        dst.set(src.subarray(start,end),written);written+=end-start;
      }
      g.setDrawRange(0,written);
      index.clearUpdateRanges();
      if(written){ index.addUpdateRange(0,written); index.needsUpdate=true }
    };
  }
  // Keep wide shifts on top of the complete v5 wave and wet sand envelope.
  const jobs=[prepare(ocean,16,true),prepare(ring,16),prepare(foam,16,true)],land=prepare(coast,.5);
  let wasOcean=false;
  return camera=>{
    camera.updateMatrixWorld();
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(prev.equals(vp)&&wasOcean===ocean.visible)return;
    wasOcean=ocean.visible;
    prev.copy(vp);
    frustum.setFromProjectionMatrix(vp);
    land();
    if(wasOcean)for(const job of jobs)job();
  };
}


// Compact v5's world-space vegetation in place for the main camera, retaining
// input order, the same shader inputs, and the original object-level sort bounds.
// The independent RockShadowPass geometry still includes all off-screen casters.
function makeVegetationCull(grassGroup, treesGroup, bakedGroup, life) {
  const jobs = [], frustum = new Frustum(), vp = new THREE.Matrix4(), prev = new THREE.Matrix4();
  let previousPixel = -1, previousLife = -1, previousView;
  function batch(meshes, sources, bounds, ribbon = 0, meadow = null) {
    // Save immutable inputs. The work buffers keep full capacity even if empty.
    const entries = sources.map(a => {
      a.setUsage(THREE.DynamicDrawUsage);
      return [a, a.array.slice()];
    });
    const n = bounds.length, keep = new Uint8Array(n).fill(1);
    const closeGrass=meshes[0].geometry.attributes.aBlade&&meshes[0].material.uniforms.u_farDim?.value===1;
    jobs.push((eye, pixel) => {
      // The original blades are behind the ridge, below a pixel from inland.
      if((ribbon&&eye.z>157)||(closeGrass&&(FW.view==='flight'||FW.view==='overland'))){
        for(const m of meshes)m.visible=false;
        return;
      }
      if(ribbon||closeGrass)for(const m of meshes)m.visible=true;
      if(meadow){
        const visible=!!life.enabled.value;
        for(const m of meshes)m.visible=visible;
        if(!visible)return;
      }
      let changed = false, count = 0;
      for (let i = 0; i < n; ++i) {
        const s = bounds[i], r = s.radius;
        if (ribbon) s.radius += ribbon * pixel * Math.max(.05, eye.distanceTo(s.center) + r);
        const inRange=!meadow||eye.distanceToSquared(s.center)<meadow.range**2;
        const inside = inRange&&frustum.intersectsSphere(s) ? 1 : 0;
        s.radius = r;
        if (keep[i] !== inside) { changed = true; keep[i] = inside; }
        count += inside;
      }
      if (!changed) return;
      for (const m of meshes) {
        if (m.isInstancedMesh) m.count = count;
        else m.geometry.instanceCount = count;
      }
      if (!count) return;
      for (const [attr, src] of entries) {
        const out = attr.array, step = attr.itemSize;
        let dest = 0;
        for (let i = 0; i < n; ++i) if (keep[i]) {
          for (let k = 0; k < step; ++k) out[dest++] = src[i*step+k];
        }
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, dest);
        attr.needsUpdate = true;
      }
    });
  }
  const byBase = new Map();
  for (const mesh of grassGroup.children) {
    const base = mesh.geometry.attributes.iBase;
    if (!base) continue;
    if (!byBase.has(base)) byBase.set(base, []);
    byBase.get(base).push(mesh);
  }
  for (const [base, meshes] of byBase) {
    // Stems and heads may share an instance buffer. Keep the union of their bounds.
    const a = meshes[0].geometry.attributes;
    let h = 0, r = 0, ribbon = 0;
    for (let i = 0; i < base.count; ++i) h = Math.max(h, a.iData1.getY(i));
    for (const m of meshes) {
      const {position:p, aTan:t, aBlade:b} = m.geometry.attributes;
      for (let i = 0; i < p.count; ++i) {
        const step2 = b.getY(i)**2, part = b.getZ(i), head = part > 1.5 && part < 2.5;
        const half = head ? Math.hypot(t.getX(i),t.getY(i)) : Math.abs(b.getX(i));
        // Conservative sums of local stretch, slump, bend, flutter, sag and width.
        const local = Math.hypot(1.16*p.getX(i), h*p.getY(i), 1.16*p.getZ(i));
        r = Math.max(r, local + (.897*h+.0216)*step2 + .067*h*step2*step2 + half + .03);
        ribbon = Math.max(ribbon, part < .5 ? 1 : half / (head ? .012 : .016));
      }
    }
    const spheres = Array.from({length:base.count}, (_,i) =>
      new Sphere(new THREE.Vector3().fromBufferAttribute(base, i), r));
    batch(meshes, Object.values(a).filter(x => x.isInstancedBufferAttribute), spheres, ribbon, meshes[0].userData.meadow);
  }
  const mat = new THREE.Matrix4();
  for (const group of [treesGroup, bakedGroup]) for (const m of group.children) {
    if (!m.isInstancedMesh) continue;
    m.computeBoundingSphere(); // compute once, with all original instance matrices
    const a = m.geometry.attributes, u = m.material.uniforms;
    let extra = 0;
    if (a._WIND) {
      // Upper bound on the three terms in bakedWindOffset, gust <= 1.
      const w = a._WIND, o = a._WIND_ORIGIN, p = a.position, resp = u.uResp.value;
      for (let i = 0; i < w.count; ++i) {
        const len = Math.hypot(p.getX(i)-o.getX(i),p.getY(i)-o.getY(i),p.getZ(i)-o.getZ(i));
        const tree = .15*Math.abs(resp.x*w.getX(i)) + .13*Math.abs(resp.y*w.getY(i));
        const leaf = w.getZ(i) < 0 ? .35 : .2*Math.abs(resp.z);
        extra = Math.max(extra, (tree*u.uWindHeight.value + leaf*len*Math.abs(w.getZ(i))) * Math.abs(u.uWindStrength.value));
      }
    } else if (a.iH && a.aData) {
      const d = a.aData;
      for (let i = 0; i < d.count; ++i) extra = Math.max(extra, .085*Math.abs(d.getY(i)*(1-d.getW(i))));
    } else continue;
    const spheres = Array.from({length:m.count}, (_,i) => {
      m.getMatrixAt(i, mat);
      const s = m.geometry.boundingSphere.clone().applyMatrix4(mat);
      s.radius += .04 + extra + (a.iH ? .012*a.iH.getX(i) : 0);
      return s;
    });
    batch([m], [m.instanceMatrix, ...Object.values(a).filter(x=>x.isInstancedBufferAttribute)], spheres);
  }
  return camera => {
    camera.updateMatrixWorld();
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const pixel = grassGroup.children[0]?.material.uniforms.u_pixelK.value || 0;
    if (pixel === previousPixel && prev.equals(vp) && previousLife===life.enabled.value && previousView===FW.view) return;
    previousView=FW.view;
    previousLife=life.enabled.value;
    previousPixel = pixel;
    prev.copy(vp);
    frustum.setFromProjectionMatrix(vp);
    for (const run of jobs) run(camera.position, pixel);
  };
}

// ============================================================================
// host-sky.js — [HOST GLUE / 原版翻译] Golden Line 大气与天空
//
// 来源: StarKnightt/golden-line (MIT) src/render/atmosphere.js +
//       src/render/ridges.js, commit 279ad16b。
// 移植方式: 原版是 three TSL 节点图 (WebGPU)。融合世界必须与 NSO 的
// WebGL2 管线共用一个渲染器, 而 TSL 本身的编译产物就是 GLSL/WGSL ——
// 这里把节点图按公式逐行译为等价 GLSL, 公式/常数/结构与原文件一一对应,
// 不做任何近似替换。云的成败关键 —— 程序噪声纹理 —— 用的是原版
// noise-textures.js 的生成代码本体 (见 build 的 GL 部分), 不是逐像素
// value noise (gl-showcase 云 A 正是栽在替换噪声上)。
// JS 侧 apply()/directionFrom() 是 atmosphere.js 同名函数的逐字移植,
// 仅 uniform 容器换成宿主的普通对象。ridges.follow() 同理逐字移植。
// 已知省略 (与原版差异, 见 FUSION.md): PMREM 环境改为宿主按 NSO
// pbrSampleSkyEnv 的经纬扭曲约定烘焙的 equirect 图 (供 NSO 水面/海床采样,
// 约定逐式对齐); scene.fogNode 的逐材质注入改为宿主在自有材质里调用
// 同一 aerial 公式 (fogChunk)。
// ============================================================================

// ridges.js RIDGE_LAYERS table (data reproduced from the original file;
// the GLSL below consumes the same numbers, this JS copy drives follow()).
const RIDGE_LAYERS = [
  { ring: 0.52, tile: 9200, drift: 0.5, base: 0.040, rise: 0.038, air: 0.31, woods: 0.0030, at: [0.13, 0.71] },
  { ring: 0.60, tile: 11500, drift: 0.4, base: 0.056, rise: 0.046, air: 0.53, woods: 0.0017, at: [0.57, 0.23] },
  { ring: 0.46, tile: 15000, drift: 0.32, base: 0.071, rise: 0.056, air: 0.72, woods: 0, at: [0.31, 0.47] },
  { ring: 0.40, tile: 19000, drift: 0.26, base: 0.084, rise: 0.068, air: 0.86, woods: 0, at: [0.83, 0.05] },
];

const ATMO = (() => {
  const C = () => new THREE.Color();
  const u = {
    sunDir: { value: new THREE.Vector3(0, 0.15, 1) },
    lightDir: { value: new THREE.Vector3(0, 0.15, 1) },
    sunTan: { value: 0.15 },
    sunColor: { value: C() },
    sunIntensity: { value: 5 },
    sunVisible: { value: 1 },
    zenith: { value: C() }, mid: { value: C() },
    horizonSun: { value: C() }, horizonAway: { value: C() },
    glow: { value: C() }, glowStrength: { value: 1 },
    fogSun: { value: C() }, fogAway: { value: C() },
    fogDensity: { value: 0.0002 }, valleyDensity: { value: 0.0018 },
    valleyBase: { value: -30 }, valleyFalloff: { value: 1 / 19 },
    cloudLit: { value: C() }, cloudShade: { value: C() }, cloudAmount: { value: 0.45 },
    cloudShift: { value: new THREE.Vector2() },
    stars: { value: 0 },
    groundBounce: { value: C() },
    bounce: { value: C() },
    groundFill: { value: 1 },
    lamps: { value: 0 },
    hazeScale: { value: 1 },
    hemiSky: { value: C() }, hemiGround: { value: C() }, hemiIntensity: { value: 1 },
    time: { value: 0 },
  };
  const dir = new THREE.Vector3();
  function directionFrom(elevationDeg, out) {
    const el = deg(elevationDeg);
    return out.set(Math.sin(SUN_AZIMUTH) * Math.cos(el), Math.sin(el), Math.cos(SUN_AZIMUTH) * Math.cos(el));
  }
  // atmosphere.js apply() — verbatim, plus hemi colours the host lights need
  // (timeofday params carry them; the original feeds them to its lights).
  function apply(p) {
    directionFrom(p.sunElevation, dir);
    u.sunDir.value.copy(dir);
    directionFrom(Math.max(p.sunElevation, 1.8), u.lightDir.value);
    u.sunTan.value = Math.tan(deg(p.sunElevation));
    u.sunColor.value.copy(p.sunColor);
    u.sunIntensity.value = p.sunIntensity;
    u.sunVisible.value = Math.max(0, Math.min(1, (p.sunElevation + 1) / 2));
    u.zenith.value.copy(p.skyZenith);
    u.mid.value.copy(p.skyMid);
    u.horizonSun.value.copy(p.skyHorizonSun).multiplyScalar(1.12);
    u.horizonAway.value.copy(p.skyHorizonAway);
    u.glow.value.copy(p.skyGlow);
    u.glowStrength.value = p.glow;
    u.fogSun.value.copy(p.fogSun);
    u.fogAway.value.copy(p.fogAway);
    u.fogDensity.value = p.fogDensity;
    u.valleyDensity.value = p.valleyDensity;
    u.cloudLit.value.copy(p.cloudLit);
    u.cloudShade.value.copy(p.cloudShade);
    u.cloudAmount.value = p.cloudAmount;
    u.stars.value = p.stars;
    u.lamps.value = p.lamps;
    u.groundBounce.value.copy(p.hemiGround).multiplyScalar(0.8);
    u.bounce.value.copy(p.sunColor).multiplyScalar(p.sunIntensity * 0.036 * u.sunVisible.value);
    u.groundFill.value = p.groundFill;
    u.hemiSky.value.copy(p.hemiSky);
    u.hemiGround.value.copy(p.hemiGround);
    u.hemiIntensity.value = p.hemiIntensity;
  }
  // ridges.js follow() — verbatim (RIDGE_LAYERS lives in the GLSL below).
  const ridgeShift = RIDGE_LAYERS.map(() => ({ value: new THREE.Vector2() }));
  function ridgesFollow(cameraTrue) {
    for (let i = 0; i < RIDGE_LAYERS.length; i++) {
      const layer = RIDGE_LAYERS[i];
      const x = (cameraTrue.x * layer.drift) / layer.tile + layer.at[0];
      const z = (cameraTrue.z * layer.drift) / layer.tile + layer.at[1];
      ridgeShift[i].value.set(x - Math.floor(x), z - Math.floor(z));
    }
  }
  return { u, apply, directionFrom, ridgeShift, ridgesFollow };
})();

// --- GLSL: shared atmosphere chunk (hazeColor / valleyDepth / fog) ---------
const ATMO_GLSL_COMMON = /* glsl */`
uniform vec3 u_sunDir; uniform vec3 u_sunColor; uniform float u_sunIntensity; uniform float u_sunVisible;
uniform vec3 u_zenith; uniform vec3 u_mid; uniform vec3 u_horizonSun; uniform vec3 u_horizonAway;
uniform vec3 u_glow; uniform float u_glowStrength;
uniform vec3 u_fogSun; uniform vec3 u_fogAway; uniform float u_fogDensity;
uniform float u_valleyDensity; uniform float u_valleyBase; uniform float u_valleyFalloff;
uniform vec3 u_cloudLit; uniform vec3 u_cloudShade; uniform float u_cloudAmount; uniform vec2 u_cloudShift;
uniform float u_stars; uniform vec3 u_groundBounce; uniform float u_hazeScale;
uniform vec3 u_bounce; uniform float u_lamps; uniform float u_groundFill;
uniform vec3 u_hemiSky; uniform vec3 u_hemiGround; uniform float u_hemiIntensity;
uniform vec3 u_lightDir; uniform float u_time;
uniform sampler2D u_noiseTex;
const vec2 SUN_FLAT = vec2(${Math.sin(0.6632251157578453)}, ${Math.cos(0.6632251157578453)});

vec3 hazeColor(vec3 rd) {
  vec2 flatV = normalize(rd.xz + vec2(1e-5, 0.0));
  float toward = max(dot(flatV, SUN_FLAT), 0.0);
  float side = pow(toward, 3.0);
  vec3 base = mix(u_fogAway, u_fogSun, side);
  float mu = max(dot(rd, u_sunDir), 0.0);
  base += u_glow * (pow(mu, 7.0) * 0.2 + pow(mu, 48.0) * 0.45) * u_glowStrength;
  return base;
}
float valleyDepth(vec3 ro, vec3 rd, float dist) {
  float k = u_valleyFalloff;
  float x = max(k * rd.y * dist, -40.0);
  bool flatV = abs(x) < 1e-3;
  float safeX = flatV ? 1.0 : x;
  float factor = flatV ? (1.0 - x * 0.5) : (1.0 - exp(-safeX)) / safeX;
  float atEye = exp(min(-k * (ro.y - u_valleyBase), 2.2));
  return u_valleyDensity * atEye * dist * factor;
}
/* atmosphere.js fogNode, as a function of the shaded colour + world point. */
vec3 applyAerial(vec3 col, vec3 world) {
  vec3 v = world - cameraPosition;
  float dist = length(v);
  vec3 rd = v / max(dist, 1e-4);
  float air = max(dist - (u_fogDensity>.001 ? 4.0 : 35.0), 0.0);
  float depth = u_fogDensity * air + valleyDepth(cameraPosition, rd, dist) * smoothstep(20.0, 220.0, dist);
  vec3 T = exp(-vec3(0.9, 1.0, 1.16) * (depth * u_hazeScale));
  return col * T + hazeColor(rd) * (1.0 - T);
}
`;

// --- GLSL: cloud density + far ridges + full sky (makeSky visible) --------
const ATMO_GLSL_SKY = /* glsl */`
float cloudDensity(vec2 p) {
  float a = texture2D(u_noiseTex, p).r;
  float b = texture2D(u_noiseTex, p * 3.17 + vec2(0.31, 0.77)).g;
  float c = texture2D(u_noiseTex, p * 9.3).b;
  return a * 0.68 + b * 0.24 + c * 0.08;
}
uniform vec2 u_ridgeShift0; uniform vec2 u_ridgeShift1; uniform vec2 u_ridgeShift2; uniform vec2 u_ridgeShift3;
vec2 ridgeShiftAt(int i) { return i == 0 ? u_ridgeShift0 : i == 1 ? u_ridgeShift1 : i == 2 ? u_ridgeShift2 : u_ridgeShift3; }
vec3 ridgesPaint(vec3 rd, vec3 sky, float pixel) {
  vec2 flatV = normalize(rd.xz + vec2(1e-5, 0.0));
  float toward = dot(flatV, SUN_FLAT);
  float nearSun = pow(max(toward, 0.0), 5.0);
  vec3 air = hazeColor(rd);
  float mu = max(dot(rd, u_sunDir), 0.0);
  float el = rd.y;
  vec3 land = u_groundBounce * 0.42 + u_fogAway * 0.07;
  vec3 colour = sky;
  if (el < 0.156) {
    for (int i = 3; i >= 0; i--) {
      // RIDGE_LAYERS[i]: ring, tile, drift(JS), base, rise, air, woods
      float ring; float base; float rise; float airF; float woods;
      if (i == 0) { ring = 0.52; base = 0.040; rise = 0.038; airF = 0.31; woods = 0.0030; }
      else if (i == 1) { ring = 0.60; base = 0.056; rise = 0.046; airF = 0.53; woods = 0.0017; }
      else if (i == 2) { ring = 0.46; base = 0.071; rise = 0.056; airF = 0.72; woods = 0.0; }
      else { ring = 0.40; base = 0.084; rise = 0.068; airF = 0.86; woods = 0.0; }
      vec2 p = flatV * ring + ridgeShiftAt(i);
      vec4 s = textureLod(u_noiseTex, p, i < 2 ? 1.0 : 1.4);
      float broad = smoothstep(0.22, 0.8, s.r);
      float peaks = 1.0 - abs(s.g * 2.0 - 1.0);
      float shape = broad * 0.78 + peaks * peaks * 0.22;
      float saddle = 1.0 - exp((toward - 1.0) * 16.0) * 0.46;
      float height = (shape * rise + base) * saddle;
      float serrated = height;
      if (woods > 0.0) {
        serrated = height + (textureLod(u_noiseTex, p * 7.0, 0.6).b - 0.45) * woods * 2.2 * (smoothstep(0.34, 0.62, s.g) * 0.75 + 0.25);
      }
      float under = height - el;
      float cover = smoothstep(-pixel, pixel, serrated - el);
      float amount = airF + nearSun * (1.0 - airF) * 0.42;
      vec3 ground = land;
      if (i < 2) ground = land * ((textureLod(u_noiseTex, p * 5.0 + vec2(el * 9.0, el * -23.0), 1.0).g - 0.5) * 1.1 + 1.0);
      vec3 body = mix(ground, air, amount);
      vec3 mist = air * 1.06 + u_glow * nearSun * 0.05;
      float pooled = i == 0 ? 0.46 : i == 1 ? 0.6 : i == 2 ? 0.72 : 0.74;
      float patchy = textureLod(u_noiseTex, p * 2.3 + vec2(el * 5.0, el * -11.0), 1.2).r * 0.7 + 0.65;
      body = mix(body, mist, clamp(smoothstep(0.003, 0.03 + float(i) * 0.004, under) * pooled * patchy, 0.0, 1.0));
      body += u_glow * u_glowStrength * pow(mu, 22.0) * exp(max(under, 0.0) * -420.0) * (1.0 - airF) * 0.42;
      body = mix(body, air, smoothstep(0.011, -0.002, el));
      colour = mix(colour, body, cover);
    }
  }
  return colour;
}
/* atmosphere.js makeSky({disc:true, clouds:true, ground:false, far:true}) */
vec3 skyColor(vec3 dirIn, float pixel) {
  vec3 rd = normalize(dirIn);
  float el = rd.y;
  float up = max(el, 0.0);
  vec2 flatV = normalize(rd.xz + vec2(1e-5, 0.0));
  float side = pow(max(dot(flatV, SUN_FLAT) * 0.5 + 0.5, 0.0), 3.2);
  vec3 horizon = mix(u_horizonAway, u_horizonSun, side);
  vec3 col = mix(horizon, u_mid, smoothstep(0.0, 0.24, up));
  col = mix(col, u_zenith, smoothstep(0.08, 0.78, up));
  float mu = max(dot(rd, u_sunDir), 0.0);
  float glare = pow(mu, 5.0) * 0.2 + pow(mu, 28.0) * 0.42 + pow(mu, 240.0) * 1.1;
  col += u_glow * glare * u_glowStrength;
  col += u_glow * (exp(up * -13.0) * side * 0.22) * u_glowStrength;
  // clouds (cumulus + cirrus)
  {
    vec2 proj = rd.xz / (up + 0.11);
    vec2 p = proj * 0.115 + u_cloudShift;
    float d0 = cloudDensity(p);
    float d1 = cloudDensity(p + SUN_FLAT * 0.012);
    float coverAmt = u_cloudAmount;
    float body = smoothstep(0.74 - coverAmt * 0.34, 0.9 - coverAmt * 0.26, d0);
    float lit = clamp((d0 - d1) * 7.0 + 0.45, 0.0, 1.0);
    float thin = body * (1.0 - body) * 4.0;
    vec3 cumulus = mix(u_cloudShade, u_cloudLit, lit);
    cumulus += u_glow * (pow(mu, 10.0) * thin * 1.5 + pow(mu, 3.0) * 0.1);
    float fade = smoothstep(0.012, 0.2, up);
    col = mix(col, cumulus, body * fade * 0.92);
    vec2 q = proj * vec2(0.032, 0.115) + u_cloudShift * 0.4 + vec2(0.37, 0.13);
    float streak = texture2D(u_noiseTex, q).g * 0.7 + texture2D(u_noiseTex, q * 4.1).b * 0.3;
    float veil = smoothstep(0.56, 0.86, streak) * smoothstep(0.05, 0.3, up) * 0.5 * (1.0 - body);
    col = mix(col, u_cloudLit * 1.08 + u_glow * (pow(mu, 4.0) * 0.35), veil);
  }
  // low cloud bars
  {
    float reach = up + 0.085;
    float along = dot(rd.xz, SUN_FLAT) / reach;
    float across = (rd.x * SUN_FLAT.y - rd.z * SUN_FLAT.x) / reach;
    vec2 drift = u_cloudShift * 0.55;
    float field = texture2D(u_noiseTex, vec2(across * 0.042, along * 0.21) + drift).g * 0.68
      + texture2D(u_noiseTex, vec2(across * 0.15, along * 0.62) + drift * 1.6 + vec2(0.43, 0.29)).b * 0.32;
    float bodyB = smoothstep(0.545, 0.72, field);
    float band = smoothstep(0.03, 0.085, up) * smoothstep(0.46, 0.17, up);
    vec3 burning = u_cloudLit * 1.1 + u_glow * (pow(mu, 3.0) * 0.42 + pow(mu, 16.0) * 0.75) * u_glowStrength;
    vec3 dull = mix(col, u_cloudShade, 0.42);
    vec3 bar = mix(dull, burning, smoothstep(0.6, 0.76, field));
    col = mix(col, bar, bodyB * band * 0.78);
  }
  col = mix(hazeColor(rd), col, smoothstep(0.0, 0.075, up));
  col = mix(col, hazeColor(rd), step(el, 0.0));
  // sun disc + halo
  {
    float ang = length(rd - u_sunDir);
    float core = exp(ang * ang * (-1.0 / (0.0082 * 0.0082))) * 24.0;
    float halo = exp(ang * (-1.0 / 0.019)) * 2.6 + exp(ang * (-1.0 / 0.075)) * 0.42;
    vec3 tint = mix(u_sunColor, vec3(1.0, 0.93, 0.82), exp(ang * -70.0) * 0.55);
    col += tint * (core + halo) * u_sunVisible * smoothstep(-0.004, 0.006, el);
    vec3 cell = rd * 380.0;
    float h = fract(sin(dot(floor(cell), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    float dotShape = smoothstep(0.38, 0.0, length(fract(cell) - 0.5));
    float twinkle = sin(u_time * 2.3 + h * 400.0) * 0.25 + 0.75;
    col += vec3(0.75, 0.82, 1.0) * (smoothstep(0.9965, 1.0, h) * dotShape * twinkle * u_stars * smoothstep(0.06, 0.35, up) * 1.6);
  }
  col = ridgesPaint(rd, col, pixel);
  col += u_glow * (pow(mu, 60.0) * 0.16 + pow(mu, 12.0) * 0.035) * u_glowStrength * u_sunVisible;
  return col;
}
`;

// --- sky dome + equirect environment bake ----------------------------------
function atmoUniformsGLSL(extra) {
  // Map the ATMO.u JS bundle onto the GLSL uniform names above.
  const u = ATMO.u;
  const m = {
    u_sunDir: u.sunDir, u_sunColor: u.sunColor, u_sunIntensity: u.sunIntensity, u_sunVisible: u.sunVisible,
    u_zenith: u.zenith, u_mid: u.mid, u_horizonSun: u.horizonSun, u_horizonAway: u.horizonAway,
    u_glow: u.glow, u_glowStrength: u.glowStrength, u_fogSun: u.fogSun, u_fogAway: u.fogAway,
    u_fogDensity: u.fogDensity, u_valleyDensity: u.valleyDensity, u_valleyBase: u.valleyBase,
    u_valleyFalloff: u.valleyFalloff, u_cloudLit: u.cloudLit, u_cloudShade: u.cloudShade,
    u_cloudAmount: u.cloudAmount, u_cloudShift: u.cloudShift, u_stars: u.stars,
    u_groundBounce: u.groundBounce, u_hazeScale: u.hazeScale,
    u_bounce: u.bounce, u_lamps: u.lamps, u_groundFill: u.groundFill,
    u_hemiSky: u.hemiSky, u_hemiGround: u.hemiGround, u_hemiIntensity: u.hemiIntensity,
    u_lightDir: u.lightDir, u_time: u.time,
    u_ridgeShift0: ATMO.ridgeShift[0], u_ridgeShift1: ATMO.ridgeShift[1],
    u_ridgeShift2: ATMO.ridgeShift[2], u_ridgeShift3: ATMO.ridgeShift[3],
  };
  return Object.assign(m, extra || {});
}

function createSkyDome(noiseTex) {
  const mat = new THREE.ShaderMaterial({
    uniforms: atmoUniformsGLSL({ u_noiseTex: { value: noiseTex }, u_pixel: { value: 0.0009 } }),
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = position;
        vec4 mv = modelViewMatrix * vec4(position, 0.0);
        vec4 clip = projectionMatrix * vec4(mv.xyz, 1.0);
        gl_Position = vec4(clip.xy, clip.w, clip.w);
      }`,
    fragmentShader: ATMO_GLSL_COMMON + ATMO_GLSL_SKY + /* glsl */`
      uniform float u_pixel;
      varying vec3 vDir;
      void main() {
        gl_FragColor = vec4(skyColor(normalize(vDir), u_pixel), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), mat);
  dome.frustumCulled = false;
  dome.renderOrder = 1000;
  dome.name = 'sky';
  return { dome, mat };
}

// Equirect bake matching NSO pbrSampleSkyEnv's inverse mapping exactly:
//   u = atan(d.x, -d.z)/TAU + 0.5
//   v = y>=0 ? 0.20 + 0.80*pow(y, 0.62) : 0.20*(1 - pow(-y, 0.55))
// The bake inverts v so textureLod(uv, 0) returns the sky in direction d.
function createEnvBake(renderer, noiseTex) {
  const W = 1024, H = 512;
  const rt = new THREE.WebGLRenderTarget(W, H, {
    type: THREE.HalfFloatType, format: THREE.RGBAFormat,
    minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
    generateMipmaps: true, depthBuffer: false, stencilBuffer: false,
  });
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mat = new THREE.ShaderMaterial({
    uniforms: atmoUniformsGLSL({ u_noiseTex: { value: noiseTex } }),
    depthTest: false, depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: ATMO_GLSL_COMMON + ATMO_GLSL_SKY + /* glsl */`
      varying vec2 vUv;
      void main() {
        float v = vUv.y;
        float y = v >= 0.20 ? pow((v - 0.20) / 0.80, 1.0 / 0.62) : -pow(1.0 - v / 0.20, 1.0 / 0.55);
        y = clamp(y, -1.0, 1.0);
        float a = (vUv.x - 0.5) * 6.28318530718;
        float ce = sqrt(max(0.0, 1.0 - y * y));
        vec3 rd = vec3(sin(a) * ce, y, -cos(a) * ce);
        gl_FragColor = vec4(skyColor(rd, 0.0012), 1.0);
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  scene.add(quad);
  return {
    texture: rt.texture,
    bake() {
      const old = renderer.getRenderTarget();
      const oldTone = renderer.toneMapping;
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.setRenderTarget(rt);
      renderer.render(scene, cam);
      renderer.setRenderTarget(old);
      renderer.toneMapping = oldTone;
      rt.texture.needsUpdate = true;
    },
  };
}

// ============================================================================
// host-veg.js — [HOST GLUE / 原版翻译] Golden Line 植被在融合世界里的落地
//
// 来源: StarKnightt/golden-line (MIT) src/vegetation/, commit 279ad16b。
// 原版进场的部分 (代码本体, 由 build 直接拼接, 不在本文件):
//   treegen.js (树木生长/几何), palette.js (实例配色表), textures.js +
//   atlas.js (叶图集/树皮程序纹理), grass-geometry.js (叶片/花丛几何),
//   grass-textures.js (草图集), noise-textures.js (噪声纹理)。
// 本文件做三件事:
//   1. 放置 (胶水): 原版放置是 WebGPU compute + 间接绘制 (grass.js /
//      trees.js 的世界系统), WebGL2 无此能力。宿主以 CPU 散布替代,
//      高度采样 NSO 的 shoreBed (同一地形函数), 密度/间距参考原版
//      RINGS 参数。实例配色在 CPU 复刻 trees.js instanceColours 的
//      公式 (wideView 项取 0 —— 那是原版列车广角机位的修正, 本世界
//      无此机位; 其余逐式一致, 噪声漂移用原版噪声纹理 CPU 采样)。
//   2. 材质 (翻译): foliage/bark 的 albedo 公式与 ThinMaterial 的
//      透射项、skyFill、rimGlow 逐式译为 GLSL; 树木风动 (trees.js
//      windOffset) 第一版漏接, 2026-12-09 补接 (FUSION.md P-07);
//      草的逐叶片颜色公式
//      (GRASS/FLOWER 分支) 与风动 (shading.js createWind 的 gustAt /
//      swell + grass.js 的 bend/flutter 与叶片朝向相机的展开) 逐式
//      译为 GLSL; 光照用 shading.js BladeLightingModel / 薄叶模型的
//      公式 (Lambert/π + 透射 + 半球/π·fill + sky 驻留项)。
//      CSM 级联阴影与 horizonVisibility (烘焙地平线) 未移植: 阴影改走
//      NSO 原版 RockShadowPass (树木 caster 几何是 treegen 原版产出),
//      采样函数是 PBRShading 原版 pbrEvaluateSunShadow; rimGlow 的
//      horizon 因子取 1 (已登记)。
//   3. WHEAT 分支未移植 (本世界是海岸草甸, 不是麦田), 见 FUSION.md。
// ============================================================================

// ---- CPU sampling of the original noise texture (for instance drifts) ----
function makeNoiseSampler(noiseTex) {
  const img = noiseTex.image; // { data: Uint8Array, width, height }
  const W = img.width, H = img.height, d = img.data;
  const at = (x, y, ch) => {
    const xi = ((x % W) + W) % W, yi = ((y % H) + H) % H;
    return d[(yi * W + xi) * 4 + ch] / 255;
  };
  return (u, v) => { // bilinear, RepeatWrapping — matches a level-0 GPU sample
    const x = u * W - 0.5, y = v * H - 0.5;
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const out = [0, 0, 0, 0];
    for (let ch = 0; ch < 4; ch++) {
      const a = at(x0, y0, ch), b = at(x0 + 1, y0, ch), c = at(x0, y0 + 1, ch), e = at(x0 + 1, y0 + 1, ch);
      out[ch] = (a + (b - a) * fx) + ((c + (e - c) * fx) - (a + (b - a) * fx)) * fy;
    }
    return out;
  };
}
const fractJS = (x) => x - Math.floor(x);

// Golden Line core/math.js smoothstep(e0, e1, v), verbatim formula — the
// host cannot use the bundle's smoothstep(x, min, max) (different order).
const sstepGL = (e0, e1, v) => { const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

// trees.js instanceColours(), CPU replica (wideView = 0, see header).
function instanceColours(protoIdx, tint, rnd, baseX, baseZ, sampleNoise) {
  const P = PALETTES[protoIdx].pairs;
  const mix3a = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const t1 = sstepGL(0, 0.55, tint), t2 = sstepGL(0.55, 1.0, tint);
  const A = mix3a(mix3a(P[0], P[2], t1), P[4], t2);
  const B = mix3a(mix3a(P[1], P[3], t1), P[5], t2);
  const autumn = fractJS(rnd * 13.71) < PALETTES[protoIdx].autumn;
  const drift = sampleNoise(baseX / 256, baseZ / 256);
  const drift2 = sampleNoise(baseX / 64 + 0.31, baseZ / 64 + 0.12);
  const bright = (fractJS(rnd * 29.37) * 0.34 + 0.82) * ((drift[1] - 0.5) * 0.7 + (drift2[0] - 0.5) * 0.45 + 1);
  const warm = [1 + 0.3 * (drift[0] - 0.5), 1 + 0.1 * (drift[0] - 0.5), 1 - 0.12 * (drift[0] - 0.5)];
  const colA = (autumn ? P[6] : A).map((v, i) => v * bright * warm[i]);
  const colB = (autumn ? P[7] : B).map((v, i) => v * bright * warm[i]);
  return { colA, colB };
}

// ---- shared GLSL: shadow sampling (original function, string from build) --
const VEG_SHADOW_GLSL = `
uniform sampler2D u_shadowMap; uniform mat4 u_shadowMatrix; uniform float u_shadowEnabled;
float vegShadow(vec3 world) {
  return pbrEvaluateSunShadow(u_shadowMap, u_shadowMatrix, u_shadowEnabled, world, vec3(0.0), gl_FragCoord.xy);
}
`;
const VEG_LIGHT_GLSL = `
vec3 hemiIrr(vec3 N) { return u_hemiIntensity * mix(u_hemiGround, u_hemiSky, N.y * 0.5 + 0.5); }
`;

// ---- tree wind (trees.js windOffset + shading.js gustAt, translated) ------
// Fused v1 did not port this at all: the trees stood rigid. Restored
// 2026-12-09 (FUSION.md P-07). iH = prototype height x instance scale,
// iRnd = the instance random the original reads from its instance record.
const VEG_WIND_GLSL = `
uniform float u_time; uniform sampler2D u_noiseTex;
attribute float iRnd; attribute float iH;
vec3 treeWindOffset(vec3 world, float localY, float flutter) {
  vec2 baseXZ = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
  vec2 wdir = vec2(0.86, 0.51) / length(vec2(0.86, 0.51));
  float phaseW = iRnd * 40.0 + baseXZ.x * 0.13 + baseXZ.y * 0.17;
  float ga = texture2D(u_noiseTex, (baseXZ - wdir * u_time * 5.2) / 128.0).g;
  float gb = texture2D(u_noiseTex, (baseXZ - wdir * u_time * 7.4) / 32.0 + vec2(0.37, 0.61)).g;
  float gust = clamp((ga * 0.72 + gb * 0.28 - 0.34) * 2.6, 0.0, 1.0);
  float lean = (sin(u_time * 1.12 + phaseW) * 0.5 + sin(u_time * 2.37 + phaseW * 1.7) * 0.2 + gust * 0.9) * 0.0075;
  float iScale = length(vec3(instanceMatrix[1][0], instanceMatrix[1][1], instanceMatrix[1][2]));
  float h01 = clamp(localY * iScale / max(iH, 0.1), 0.0, 1.0);
  float push = lean * iH * h01 * h01;
  float shiver = sin(u_time * 5.1 + phaseW + dot(world, vec3(2.7, 1.9, 3.1))) * flutter * (gust * 0.05 + 0.016);
  return vec3(wdir.x * push + shiver * 0.6, shiver, wdir.y * push + shiver * 0.5);
}
`;

// ---- foliage material (trees.js foliageMaterial + ThinLightingModel) -----
function createFoliageMaterial(foliageTex, shadowUniforms, noiseTex) {
  return new THREE.ShaderMaterial({
    uniforms: atmoUniformsGLSL(Object.assign({
      u_foliage: { value: foliageTex }, u_noiseTex: { value: noiseTex },
    }, shadowUniforms)),
    side: THREE.DoubleSide,
    vertexShader: VEG_WIND_GLSL + /* glsl */`
      attribute vec4 aData; attribute vec3 aColor;
      attribute vec3 iColA; attribute vec3 iColB;
      varying vec3 vWorld; varying vec3 vN; varying vec2 vUv;
      varying vec4 vData; varying vec2 vHue; varying vec3 vBark; varying vec3 vColA; varying vec3 vColB;
      void main() {
        vUv = uv; vData = aData; vHue = aColor.xy; vBark = aColor;
        vColA = iColA; vColB = iColB;
        vec4 wp = instanceMatrix * vec4(position, 1.0);
        vWorld = (modelMatrix * wp).xyz;
        vWorld += treeWindOffset(vWorld, position.y, aData.y * (1.0 - aData.w));
        vN = normalize(mat3(modelMatrix) * (mat3(instanceMatrix) * normal));
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
      }`,
    fragmentShader: ATMO_GLSL_COMMON + PBR_SUN_SHADOW_GLSL + VEG_SHADOW_GLSL + VEG_LIGHT_GLSL + /* glsl */`
      uniform sampler2D u_foliage;
      varying vec3 vWorld; varying vec3 vN; varying vec2 vUv;
      varying vec4 vData; varying vec2 vHue; varying vec3 vBark; varying vec3 vColA; varying vec3 vColB;
      void main() {
        vec4 t = texture2D(u_foliage, vUv);
        float sharp = clamp((t.a - 0.45) / max(fwidth(t.a), 0.02) + 0.5, 0.0, 1.0);
        if (sharp < 0.5) discard;
        // trees.js foliage albedo (verbatim formula)
        float yellow = clamp(t.g + vHue.x * 0.2, 0.0, 1.0);
        vec3 leaf = mix(vColA, vColB, yellow) * (t.r * 1.55 + 0.14 + vHue.y * 0.07);
        vec3 twig = vec3(0.075, 0.05, 0.03) * (t.r * 1.4 + 0.2);
        vec3 albedo = mix(leaf, twig, step(0.5, t.b));
        albedo = mix(albedo, vBark * (t.r * 0.9 + 0.45), vData.w);
        albedo *= mix(0.5, 1.0, vData.x);
        float ao = vData.x * 0.6 + 0.4;
        vec3 N = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
        vec3 L = normalize(u_lightDir);
        vec3 V = normalize(cameraPosition - vWorld);
        vec3 shadowBias = N * max(0.1, length(vWorld - cameraPosition) * 0.003) + L * 0.5;
        float shadow = vegShadow(vWorld + shadowBias);
        vec3 sunIrr = u_sunColor * u_sunIntensity * shadow;
        vec3 col = albedo * sunIrr * max(dot(N, L), 0.0) / 3.14159265;
        // ThinLightingModel transmission (transmit from trees.js thin params)
        vec3 transmit = albedo * vec3(1.5, 1.2, 0.42) * (vData.z * 0.65 + 0.35) * (1.0 - vData.w) * 0.42;
        float through = pow(clamp(dot(V, -L), 0.0, 1.0), 3.0);
        float back = clamp(dot(N, L) * -0.7 + 0.3, 0.0, 1.0);
        col += sunIrr * transmit * (through + back * 0.22);
        col += albedo * hemiIrr(N) / 3.14159265;
        // emissive: rimGlow (horizon factor = 1, registered) + skyFill
        float intoSun = pow(clamp(dot(normalize(vWorld - cameraPosition), u_sunDir), 0.0, 1.0), 5.0);
        vec3 rimGlow = albedo * vec3(2.1, 1.45, 0.42) * u_sunColor * (u_sunIntensity * 0.2) * u_sunVisible * intoSun * (vData.z * (1.0 - vData.w) * 0.85);
        vec3 skyFill = albedo * (u_mid + u_groundBounce * 0.5) * (ao * 0.7 + 0.3) * 0.42;
        col += rimGlow + skyFill;
        col = applyAerial(col, vWorld);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// ---- bark material (trees.js barkMaterial) --------------------------------
function createBarkMaterial(barkTex, shadowUniforms, noiseTex) {
  return new THREE.ShaderMaterial({
    uniforms: atmoUniformsGLSL(Object.assign({ u_bark: { value: barkTex }, u_noiseTex: { value: noiseTex } }, shadowUniforms)),
    vertexShader: VEG_WIND_GLSL + /* glsl */`
      attribute vec4 aData; attribute vec3 aColor;
      varying vec3 vWorld; varying vec3 vN; varying vec2 vUv; varying vec4 vData; varying vec3 vBark;
      void main() {
        vUv = uv; vData = aData; vBark = aColor;
        vec4 wp = instanceMatrix * vec4(position, 1.0);
        vWorld = (modelMatrix * wp).xyz;
        vWorld += treeWindOffset(vWorld, position.y, 0.0);
        vN = normalize(mat3(modelMatrix) * (mat3(instanceMatrix) * normal));
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
      }`,
    fragmentShader: ATMO_GLSL_COMMON + PBR_SUN_SHADOW_GLSL + VEG_SHADOW_GLSL + VEG_LIGHT_GLSL + /* glsl */`
      uniform sampler2D u_bark;
      varying vec3 vWorld; varying vec3 vN; varying vec2 vUv; varying vec4 vData; varying vec3 vBark;
      void main() {
        vec4 t = texture2D(u_bark, vUv);
        vec3 albedo = vBark * (t.r * 1.25 + 0.22) * mix(0.45, 1.0, vData.x);
        float ao = vData.x * 0.6 + 0.4;
        vec3 N = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
        vec3 L = normalize(u_lightDir);
        float shadow = vegShadow(vWorld);
        vec3 sunIrr = u_sunColor * u_sunIntensity * shadow;
        vec3 col = albedo * sunIrr * max(dot(N, L), 0.0) / 3.14159265;
        col += albedo * hemiIrr(N) / 3.14159265;
        col += albedo * (u_mid + u_groundBounce * 0.5) * (ao * 0.7 + 0.3) * 0.42; // skyFill
        col = applyAerial(col, vWorld);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// ---- grass material (grass.js blade vertex + BladeLightingModel) ----------
// One shader, two defines: ALPHA (near/mid, atlas coverage) or solid (far).
// far: the original's ring-2 material tweaks (colour x0.86, rim x0.16).
// Only the expanded world has a root-density map. Retain the v5.2.6 meadow
// when visiting the original coast. The same uniform group feeds all clumps.
const meadowWalker={value:new THREE.Vector3(0,0,0)};
function createGrassMaterial(grassTex, shadowUniforms, { alpha = true, far = false } = {}, noiseTex = null) {
  return new THREE.ShaderMaterial({
    uniforms: atmoUniformsGLSL(Object.assign({
      meadowWalker, fieldGrowth:INLAND_MAP.withLand, u_grassTex: { value: grassTex }, u_pixelK: { value: 0.001 },
      u_type: { value: 0 }, u_windTime: { value: 0 },
      u_noiseTex: { value: noiseTex }, // fused v1 never bound this: gustAt sampled black, gust was identically 0 (FUSION.md P-02)
      u_rimK: { value: far ? 0.16 : 0.4 }, u_farDim: { value: far ? 0.86 : 1.0 },
    }, shadowUniforms)),
    side: THREE.DoubleSide,
    defines: alpha ? { FW_ALPHA: 1 } : {},
    vertexShader: ATMO_GLSL_COMMON + /* glsl */`
      uniform vec3 meadowWalker;
      uniform float fieldGrowth;
      attribute vec4 aBlade; attribute vec3 aTan;
      attribute vec3 iBase; attribute vec3 iData1; // rnd, H, phase
      attribute vec3 iData2; // drifts, dry, fieldTint
      attribute vec3 iGround; attribute float iKind;
      #ifdef FW_ORIGINAL_CARDS
        uniform float withPasture;
      #endif
      #ifdef FW_MEADOW
        uniform float meadowLimit;
      #endif
      uniform float u_pixelK; uniform float u_windTime; uniform float u_type; uniform float u_farDim;
      varying vec3 vWorld; varying vec3 vColor; varying vec3 vNormal; varying vec3 vPetal;
      varying float vDeep; varying float vMelt; varying float vLift; varying vec2 vUv; varying float vPetalMix;
      void main() {
        float rnd = iData1.x; float H = iData1.y; float phase = iData1.z;
        float t = aBlade.y; float part = aBlade.z;
        float bladeRnd = fract(aBlade.w * 7.13 + rnd * 3.7);
        float yaw = fract(rnd * 17.31) * 6.2832;
        float cs = cos(yaw), sn = sin(yaw);
        vec3 base = iBase;
        vec3 local = position * vec3(fract(rnd * 5.77) * 0.28 + 0.88, H, fract(rnd * 5.77) * 0.28 + 0.88);
        vec3 world = vec3(local.x * cs + local.z * sn, local.y, local.z * cs - local.x * sn) + base;
        vec3 tangent = vec3(aTan.x * cs + aTan.z * sn, aTan.y, aTan.z * cs - aTan.x * sn);
        // slump (GRASS)
        float heel = fract(rnd * 29.17) * 6.2832;
        float slump = pow(fract(rnd * 43.7), 2.0) * 0.55 * H * t * t;
        world.x += cos(heel) * slump; world.z += sin(heel) * slump;
        // wind (shading.js createWind + grass.js bend/flutter)
        float gust = clamp((texture2D(u_noiseTex, (base.xz - vec2(0.86, 0.51) / length(vec2(0.86, 0.51)) * u_windTime * 5.2) / 128.0).g * 0.72
          + texture2D(u_noiseTex, (base.xz - vec2(0.86, 0.51) / length(vec2(0.86, 0.51)) * u_windTime * 7.4) / 32.0 + vec2(0.37, 0.61)).g * 0.28 - 0.34) * 2.6, 0.0, 1.0);
        float wave = sin(dot(base.xz, vec2(0.86, 0.51) / length(vec2(0.86, 0.51))) * 0.42 - u_windTime * 2.5 + phase) * 0.5 + 0.5;
        float press = gust * (wave * 0.7 + 0.5);
        float bend = (press * 0.26 + 0.035) * H * t * t;
        float flutter = sin(u_windTime * 4.4 + bladeRnd * 31.0 + t * 2.2) * 0.016 * (gust + 0.35) * t * t;
        vec2 wdir = vec2(0.86, 0.51) / length(vec2(0.86, 0.51));
        world.x += wdir.x * bend - wdir.y * flutter;
        world.z += wdir.y * bend + wdir.x * flutter;
        world.y -= bend * bend * 0.55 / max(H, 0.12);
        #ifdef FW_MEADOW
          float meadowD=distance(base,cameraPosition);
          float scale=1.-smoothstep(meadowLimit*.73,meadowLimit,meadowD);
          if(part>2.5)scale*=smoothstep(7.,14.,meadowD);
          world.y=mix(base.y-.08,world.y,scale);
        #endif
        #ifdef FW_ORIGINAL_CARDS
          if(withPasture>.5){
            float path=abs(base.x-34.-(base.z-37.)*.32-1.3*sin((base.z-37.)*.26));
            float cover=smoothstep(7.,15.,distance(cameraPosition,base));
            if(base.z>37.&&path<1.62)cover=0.;
            world.y=mix(base.y-.18,world.y,cover);
          }
        #endif
        // Bend from the root, not from the moving tip. A crouching or
        // walking traveller parts the taller blades without moving the turf.
        if(fieldGrowth>.5 && meadowWalker.z>0. && part<2.5){
          vec2 away=base.xz-meadowWalker.xy;
          float pressD=dot(away,away);
          if(pressD<.56){
            float k=(1.-smoothstep(.015,.56,pressD))*meadowWalker.z;
            float rise=max(.0,world.y-base.y);
            world.xz+=away*inversesqrt(pressD+.007)*rise*.74*k;
            world.y-=rise*k*.53;
          }
        }
        // camera-facing ribbon expansion (grass.js)
        vec3 toCam = cameraPosition - world;
        float camDist = max(length(toCam), 0.05);
        vec3 view = toCam / camDist;
        float minHalf = camDist * u_pixelK;
        bool isHead = part > 1.5 && part < 2.5;
        vec3 along = tangent + vec3(0.0, 1e-4, 0.0);
        vec3 sideRaw = cross(normalize(along), view);
        vec3 side = sideRaw / max(length(sideRaw), 0.05);
        float signW = aBlade.x > 0.0 ? 1.0 : aBlade.x < 0.0 ? -1.0 : 0.0;
        float halfWidth = abs(aBlade.x);
        float widened = part < 0.5 ? max(halfWidth, minHalf) : halfWidth * max(1.0, minHalf / 0.016);
        float closeBlade=fieldGrowth*(1.-smoothstep(5.,15.,camDist));
        if(part<.5) widened*=1.-closeBlade*(.12+.19*smoothstep(.24,.91,t));
        float own3 = fract(bladeRnd * 23.7) * 6.2832;
        vec3 cardDir = vec3(cos(own3), 0.0, sin(own3));
        if (dot(cardDir, side) < 0.0) cardDir = -cardDir;
        vec3 cardSide = normalize(mix(side, cardDir, 0.55));
        vec3 ribbonOffset = (part > 2.5 ? cardSide : side) * signW * widened;
        vec3 facing = normalize(view + vec3(0.0, 1.25, 0.0));
        vec3 hx = normalize(cross(vec3(0.0, 1.0, 0.0), facing) + vec3(1e-4, 0.0, 0.0));
        vec3 hy = cross(facing, hx);
        float grow = max(1.0, minHalf / 0.012);
        vec3 headOffset = (hx * aTan.x + hy * aTan.y) * grow;
        world += isHead ? headOffset : ribbonOffset;
        // ---- colour (grass.js GRASS / FLOWER branches; kind from iKind) ----
        float kind = iKind;
        float drifts = iData2.x; float patchA = iData2.y;
        float tone = (bladeRnd * 0.42 + 0.8) * (fract(rnd * 11.3) * 0.24 + 0.88);
        vec3 colour;
        vPetal = vec3(0.0); vPetalMix = 0.0;
        if (u_type > 1.5) {
          // FLOWER: stems are leaf green; heads take the petal table.
          vec3 leafGreen = mix(vec3(0.02, 0.035, 0.005), vec3(0.11, 0.165, 0.028), t);
          colour = leafGreen * tone;
          vec3 petals = kind < 0.5 ? vec3(0.54, 0.52, 0.44) : kind < 1.5 ? vec3(0.6, 0.38, 0.03)
            : kind < 2.5 ? vec3(0.3, 0.03, 0.012) : kind < 3.5 ? vec3(0.17, 0.11, 0.3) : vec3(0.54, 0.33, 0.022);
          vec3 grey = vec3(dot(petals, vec3(0.3, 0.55, 0.15)));
          vPetal = mix(petals, grey * vec3(0.92, 0.9, 1.05), u_lamps * 0.72) * (bladeRnd * 0.3 + 0.82) * (1.0 - u_lamps * 0.62);
          vPetalMix = isHead ? 1.0 : 0.0;
        } else {
          float dryness = clamp((patchA - 0.5) * 3.3 + (kind > 3.5 && kind < 4.5 ? 0.5 : kind > 0.5 && kind < 1.5 ? -0.12 : 0.22) + (bladeRnd - 0.5) * 1.15 - (kind > 4.5 ? 1.0 : 0.0), 0.0, 1.0);
          vec3 green = mix(vec3(0.016, 0.028, 0.0042), vec3(0.125, 0.19, 0.03), smoothstep(0.02, 0.9, t));
          vec3 olive = mix(vec3(0.034, 0.031, 0.006), vec3(0.29, 0.245, 0.048), smoothstep(0.02, 0.9, t));
          vec3 dry = mix(vec3(0.075, 0.046, 0.012), vec3(0.58, 0.41, 0.135), smoothstep(0.0, 0.86, t));
          colour = mix(green, olive, smoothstep(0.1, 0.52, dryness));
          colour = mix(colour, dry, smoothstep(0.52, 0.9, dryness));
          colour = mix(colour, iGround * (smoothstep(0.0, 0.9, t) * 1.5 + 0.25), (kind > 0.5 && kind < 1.5) ? 0.42 : 0.24);
          if(closeBlade>.0 && part<.5){
            // Green basal growth and sun-dried upper leaves share the
            // original patch noise. Shade opposite sides of the leaf fold.
            float tender=clamp(.74-(patchA-.5)*2.-.29*bladeRnd,0.,1.);
            vec3 stem=mix(vec3(.022,.045,.006),vec3(.155,.245,.036),smoothstep(.01,.76,t));
            colour=mix(colour,stem,tender*closeBlade*.73);
            colour*=1.+closeBlade*(.16*signW*(.48+bladeRnd)-.15+.18*t);
          }
          vec3 headColour = mix(vec3(0.52, 0.36, 0.13), vec3(0.24, 0.11, 0.05), step(0.72, bladeRnd));
          if (part > 0.5 && part < 1.5) colour = headColour;
          colour *= (part > 0.5 && part < 1.5) ? (1.0 - u_lamps * 0.58) : 1.0;
          colour *= tone;
        }
        colour *= drifts * 0.65 + 0.35;
        colour *= u_farDim; // grass.js ring-2 only: colour x0.86 (1.0 for other rings)
        float melt = smoothstep(34.0, 122.0, camDist);
        if (u_type < 1.5) {
          float lookDown = smoothstep(0.1, 0.45, view.y) * smoothstep(14.0, 34.0, camDist);
          melt = max(melt, lookDown * 0.82);
        }
        colour = mix(colour, iGround * drifts * (t * 0.46 + (u_type < 1.5 ? 0.74 : 0.62)), melt * 0.92);
        float against = smoothstep(-0.35, 0.55, dot(normalize(-toCam.xz + vec2(1e-4, 0.0)), SUN_FLAT));
        float inCrop = mix(smoothstep(0.05, 0.7, clamp(t, 0.0, 1.0)) * 0.62 + 0.38, 1.0, melt);
        vDeep = mix(mix(inCrop * 0.4 + 0.66, inCrop, against), 1.0, u_lamps);
        vColor = colour;
        vMelt = melt;
        vLift = clamp(t, 0.0, 1.0);
        vec3 jitter = vec3(bladeRnd - 0.5, 0.0, fract(bladeRnd * 13.7) - 0.5) * 0.55;
        vNormal = normalize(vec3(0.0, 0.9, 0.0) + vec3(SUN_FLAT.x, 0.0, SUN_FLAT.y) * 0.55 + vec3(view.x, 0.0, view.z) * 0.22 + jitter);
        if(closeBlade>.0 && part<.5){
          vNormal=normalize(vNormal+side*(.17*signW+.38*(bladeRnd-.5))*closeBlade);
        }
        vUv = uv;
        vWorld = world;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
      }`,
    fragmentShader: ATMO_GLSL_COMMON + PBR_SUN_SHADOW_GLSL + VEG_SHADOW_GLSL + VEG_LIGHT_GLSL + /* glsl */`
      uniform sampler2D u_grassTex; uniform float u_rimK; uniform float u_type;
      varying vec3 vWorld; varying vec3 vColor; varying vec3 vNormal; varying vec3 vPetal;
      varying float vDeep; varying float vMelt; varying float vLift; varying vec2 vUv; varying float vPetalMix;
      void main() {
        // grass.js alpha material: surface = vColor modulated by the atlas
        // red channel (shade = tx.r*0.95+0.34); FLOWER heads blend petal ->
        // heart by tx.b. Fused v1 skipped this modulation entirely (only the
        // alpha cutout was used) — restored, FUSION.md P-01.
        vec3 surface = vColor;
        #ifdef FW_ALPHA
          vec4 gtx = texture2D(u_grassTex, vUv);
          float sharp = clamp((gtx.a - 0.4) / max(fwidth(gtx.a), 0.03) + 0.5, 0.0, 1.0);
          if (sharp < 0.5) discard;
          surface = vColor * (gtx.r * 0.95 + 0.34);
          if (u_type > 1.5) {
            vec3 petal = vPetal * (gtx.r * 0.75 + 0.35);
            vec3 heart = vec3(0.62, 0.36, 0.015) * (gtx.r + 0.2);
            surface = mix(surface, mix(petal, heart, gtx.b), vPetalMix);
          }
        #else
          surface = mix(vColor, vPetal, vPetalMix);
        #endif
        float bloomDim = u_type > 1.5 ? 1.0 - vPetalMix * 0.75 : 1.0; // grass.js FLOWER rim/emissive dimmer
        vec3 N = normalize(vNormal);
        vec3 L = normalize(u_lightDir);
        vec3 V = normalize(cameraPosition - vWorld);
        float shadow = vegShadow(vWorld + vec3(0.0, 0.07, 0.0));
        vec3 lightColor = u_sunColor * u_sunIntensity * shadow * vDeep;
        float facing = clamp(dot(N, L), 0.0, 1.0);
        vec3 col = surface * lightColor * facing / 3.14159265;
        float glow = pow(vLift, 2.0) * 0.5;
        float own = 1.0 - vMelt * 0.86;
        vec3 transmit = surface * vec3(1.35, 1.12, 0.5) * glow * own * (1.0 - u_lamps * 0.78);
        float through = pow(clamp(dot(V, -L), 0.0, 1.0), 3.0);
        float back = clamp(dot(N, L) * -0.7 + 0.3, 0.0, 1.0);
        col += lightColor * transmit * (through + back * 0.24);
        float into = pow(clamp(dot(normalize(vWorld - cameraPosition), u_sunDir), 0.0, 1.0), 4.0);
        vec3 rim = surface * vec3(1.7, 1.28, 0.46) * (u_sunVisible * 0.2) * into * pow(vLift, 2.6) * u_rimK
          * (smoothstep(0.2, 0.03, u_sunDir.y) * 1.5 + 1.0) * own;
        col += lightColor * rim * bloomDim;
        float fill = u_groundFill * 0.5 + 0.5;
        vec3 skyAmb = (mix(u_mid, u_zenith, 0.2) * 0.5 + u_horizonSun * (u_sunVisible * 0.1 + 0.1) + u_bounce * 1.4) * u_groundFill;
        float ao = mix(smoothstep(0.0, 0.75, vLift) * (1.0 - 0.46) + 0.46, 1.0, vMelt);
        col += (hemiIrr(N) / 3.14159265 * fill + skyAmb) * surface * ao;
        col += surface * mix(u_mid, u_horizonSun, u_sunVisible * 0.45) * 0.2 * (vLift * 0.8 + 0.2) * own * u_groundFill * bloomDim;
        col = applyAerial(col, vWorld);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// ---- placement (host glue; heights from NSO shoreBed) ----------------------
function bedSlope(x, z) {
  const e = 0.6;
  const dx = shoreBed(x + e, z) - shoreBed(x - e, z);
  const dz = shoreBed(x, z + e) - shoreBed(x, z - e);
  return Math.hypot(dx, dz) / (2 * e);
}
function groundColorAt(bed) {
  const t = sstepGL(0.25, 0.95, bed);
  return [lerp(0.45, 0.055, t), lerp(0.375, 0.075, t), lerp(0.265, 0.02, t)]; // NSO sand albedo -> meadow (host approx)
}

function buildTrees(noiseTex, count) {
  const sampleNoise = makeNoiseSampler(noiseTex);
  const protos = PROTOS.map((p) => buildPrototype(p));
  const rng = mulberry32(1927);
  const placements = [];
  let guard = 0;
  while (placements.length < count && guard++ < count * 60) {
    const x = (rng() * 2 - 1) * 168;
    const z = -40 + rng() * 200;
    const bed = shoreBed(x, z);
    if (bed < 0.4 || bed > 9.5) continue;
    if (bedSlope(x, z) > 0.55) continue;
    if (placements.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 30)) continue;
    const r = rng();
    const species = r < 0.22 ? 0 : r < 0.44 ? 1 : r < 0.70 ? 2 : r < 0.88 ? 3 : 4;
    const protoIdx = SPECIES_PROTOS[species][0] + (rng() < SPECIES_PROTOS[species][1] ? 1 : 0);
    placements.push({
      x, z, y: bed - 0.05, protoIdx,
      scale: species === 4 ? 0.7 + rng() * 0.5 : 0.85 + rng() * 0.6,
      yaw: rng() * Math.PI * 2, tint: rng(), rnd: rng(),
    });
  }
  const group = new THREE.Group();
  const byProto = new Map();
  for (const p of placements) {
    if (!byProto.has(p.protoIdx)) byProto.set(p.protoIdx, []);
    byProto.get(p.protoIdx).push(p);
  }
  const shadowUniforms = {
    u_shadowMap: { value: null }, u_shadowMatrix: { value: new THREE.Matrix4() }, u_shadowEnabled: { value: 0 },
  };
  const foliageTex = createFoliageAtlas();
  const barkTex = createBarkTexture();
  const leafMat = createFoliageMaterial(foliageTex, shadowUniforms, noiseTex);
  const barkMat = createBarkMaterial(barkTex, shadowUniforms, noiseTex);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3();
  const YAXIS = new THREE.Vector3(0, 1, 0); // (no THREE.Euler in the trimmed NSO bundle)
  for (const [idx, list] of byProto) {
    const proto = protos[idx];
    for (const [geoKey, mat] of [['wood', barkMat], ['leaf', leafMat]]) {
      const geo = proto.geometries[geoKey].clone();
      const n = list.length;
      { // per-instance wind inputs (trees.js instance record: rnd + proto height)
        const iRnd = new Float32Array(n), iH = new Float32Array(n);
        list.forEach((p, i) => { iRnd[i] = p.rnd; iH[i] = proto.height * p.scale; });
        geo.setAttribute('iRnd', new THREE.InstancedBufferAttribute(iRnd, 1));
        geo.setAttribute('iH', new THREE.InstancedBufferAttribute(iH, 1));
      }
      if (geoKey === 'leaf') {
        const colA = new Float32Array(n * 3), colB = new Float32Array(n * 3);
        list.forEach((p, i) => {
          const c = instanceColours(idx, p.tint, p.rnd, p.x, p.z, sampleNoise);
          colA.set(c.colA, i * 3); colB.set(c.colB, i * 3);
        });
        geo.setAttribute('iColA', new THREE.InstancedBufferAttribute(colA, 3));
        geo.setAttribute('iColB', new THREE.InstancedBufferAttribute(colB, 3));
      }
      const mesh = new THREE.InstancedMesh(geo, mat, n);
      list.forEach((p, i) => {
        q.setFromAxisAngle(YAXIS, p.yaw); s.setScalar(p.scale); v.set(p.x, p.y, p.z);
        m4.compose(v, q, s); mesh.setMatrixAt(i, m4);
      });
      mesh.frustumCulled = false;
      mesh.instanceMatrix.needsUpdate = true;
      group.add(mesh);
    }
  }
  // Merged caster geometry (original treegen `caster` LOD) for RockShadowPass.
  // [GLUE G37] Per-vertex wind inputs ride along so the depth pass can apply
  // the same treeWindOffset as the colour pass (round 4: Sean's phone showed
  // crowns swaying over static shadows). Encoding shared with host-baked:
  //   aCast0 = (baseX, baseZ, iRnd, iH)   aCast1 = (h01, flutter, 0, -1)
  //   aCastN = unused (0) for GL trees; aCast1.w < 0 marks the GL branch.
  // h01/flutters are precomputed from the colour shader's own inputs
  // (localY x instanceScale / iH, aData.y x (1 - aData.w) of the caster LOD).
  const casterPos = [], casterIdx = [], casterW0 = [], casterW1 = [], casterWN = [];
  let vOff = 0;
  for (const p of placements) {
    const g = protos[p.protoIdx].geometries.caster;
    const pos = g.attributes.position, index = g.index, data = g.attributes.aData;
    const iH = protos[p.protoIdx].height * p.scale;
    q.setFromAxisAngle(YAXIS, p.yaw); s.setScalar(p.scale); v.set(p.x, p.y, p.z);
    m4.compose(v, q, s);
    const tv = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      tv.fromBufferAttribute(pos, i).applyMatrix4(m4);
      casterPos.push(tv.x, tv.y, tv.z);
      const h01 = Math.min(1, Math.max(0, (pos.getY(i) * p.scale) / Math.max(iH, 0.1)));
      casterW0.push(p.x, p.z, p.rnd, iH);
      casterW1.push(h01, data.getY(i) * (1 - data.getW(i)), 0, -1);
      casterWN.push(0, 0, 0);
    }
    for (let i = 0; i < index.count; i++) casterIdx.push(index.getX(i) + vOff);
    vOff += pos.count;
  }
  const casterGeo = new THREE.BufferGeometry();
  casterGeo.setAttribute('position', new THREE.Float32BufferAttribute(casterPos, 3));
  casterGeo.setAttribute('aCast0', new THREE.Float32BufferAttribute(casterW0, 4));
  casterGeo.setAttribute('aCast1', new THREE.Float32BufferAttribute(casterW1, 4));
  casterGeo.setAttribute('aCastN', new THREE.Float32BufferAttribute(casterWN, 3));
  casterGeo.setIndex(casterIdx);
  const casterMesh = new THREE.Mesh(casterGeo, new THREE.MeshBasicMaterial());
  return { group, casterMesh, shadowUniforms, foliageTex, count: placements.length, placements, protos };
}

function buildGrass(noiseTex, shadowUniforms) {
  const sampleNoise = makeNoiseSampler(noiseTex);
  const atlas = createGrassAtlas();
  const rng = mulberry32(777);
  const group = new THREE.Group();
  const mats = [];
  // Bake coverage from actual roots once. R is canopy cover and G is
  // short-range grounding. Use no extra grass instances or shadow draws.
  const width=640,height=320,cover=new Uint8Array(width*height*4);
  function imprint(x,z){
    const cx=(x+64)*5-.5,cz=(z-8)*5-.5;
    for(let j=Math.max(0,Math.ceil(cz-4));j<=Math.min(height-1,cz+4);j++)
      for(let i=Math.max(0,Math.ceil(cx-4));i<=Math.min(width-1,cx+4);i++){
        const k=4*(j*width+i),d=(i-cx)**2+(j-cz)**2;
        cover[k]=Math.min(255,cover[k]+115*Math.max(0,1-d/16));
        cover[k+1]=Math.max(cover[k+1],255*Math.max(0,1-d/3.35));
      }
  }
  function scatterClumps(geoFn, { discs, H0, H1, kind = 0, type = 0, alpha = true, far = false, meadow = null }) {
    const made = geoFn();
    // grassNear returns { stems, heads }: two clump geometries sharing one
    // instance set in the original (drawn as two instanced meshes).
    const baseList = made && made.stems ? [made.stems, made.heads] : [made];
    const inst = [];
    for (const [cx, cz, radius, n] of discs) {
      for (let i = 0; i < n; i++) {
        const a = rng() * Math.PI * 2, rr = radius * Math.sqrt(rng());
        const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
        const bed = shoreBed(x, z);
        if (bed < 0.12 || bed > 3.2 || bedSlope(x, z) > 0.4) continue;
        if(meadow){
          const gap=Math.abs(x-34-(z-37)*.32-1.3*Math.sin((z-37)*.26));
          if((x>19&&z>37&&gap<(far?1.76:1.07))||Math.hypot(x-43.45,z-37.6)<1.05)continue;
          const patch=sampleNoise(x*.127,z*.127);
          const taper=1-sstepGL(.72,1,rr/radius);
          if(rng()>taper*(.61+.7*patch[1]))continue;
          const short=x>19&&z>37?sstepGL(1.04,2.06,gap):1;
          inst.push({x,z,y:bed-.022,vigour:(.58+patch[0]*.75)*(.38+.62*short)});
        }else inst.push({ x, z, y: bed - 0.02 });
      }
    }
    if (!inst.length) return 0;
    const n = inst.length;
    const iBase = new Float32Array(n * 3), iD1 = new Float32Array(n * 3), iD2 = new Float32Array(n * 3), iG = new Float32Array(n * 3), iK = new Float32Array(n);
    inst.forEach((p, i) => {
      if(!far && type===0)imprint(p.x,p.z);
      iBase.set([p.x, p.y, p.z], i * 3);
      // Record fields filled with the SAME noise samples the original
      // compute pass bakes (grass.js ringPass): swellPhase from broad.r,
      // drifts as the two-scale product, patchA from the dryPatch sample.
      // Fused v1 sampled other channels/scales here (FUSION.md P-04).
      const broad = sampleNoise(p.x / 64 + 0.19, p.z / 64 + 0.53);
      const n256 = sampleNoise(p.x / 256, p.z / 256);
      const n32 = sampleNoise(p.x / 32, p.z / 32);
      const drifts = ((n256[0] - 0.5) * 0.42 + 1) * ((n32[1] - 0.5) * 0.36 + 1);
      const patchA = sampleNoise(p.x / 64 + 0.81, p.z / 64 + 0.27)[1];
      iD1.set([rng(), (H0 + rng() * (H1 - H0))*(p.vigour??1), broad[0] * 7], i * 3);
      iD2.set([drifts, patchA, 0.5], i * 3);
      iG.set(groundColorAt(p.y), i * 3);
      iK[i] = type === 2 ? Math.floor(rng() * 5) : kind;
    });
    const iAttrs = {
      iBase: new THREE.InstancedBufferAttribute(iBase, 3),
      iData1: new THREE.InstancedBufferAttribute(iD1, 3),
      iData2: new THREE.InstancedBufferAttribute(iD2, 3),
      iGround: new THREE.InstancedBufferAttribute(iG, 3),
      iKind: new THREE.InstancedBufferAttribute(iK, 1),
    };
    const mat = createGrassMaterial(atlas, shadowUniforms, { alpha, far }, noiseTex);
    mat.uniforms.u_type.value = type;
    if(far&&!meadow){
      mat.defines.FW_ORIGINAL_CARDS=1;
      mat.uniforms.withPasture={value:0};
    }
    if(meadow){
      // Fade the stems into the turf before dropping the whole clump.
      mat.defines.FW_MEADOW=1;
      mat.uniforms.meadowLimit={value:meadow.range};
    }
    mats.push(mat);
    // [GLUE G30] Conservative world-space bounds covering every scattered
    // instance of this call, so frustum culling can stay ON: instance
    // offsets live in instanced attributes, so the clump-local position
    // bounds three would compute are ~1 m and would cull visible grass.
    // The sphere covers the full disc set (+ margin), hence culling only
    // ever skips grass that is entirely off-screen — drawn pixels are
    // unchanged in every view where any of the ring is visible.
    let bcx = 0, bcz = 0;
    for (const d of discs) { bcx += d[0]; bcz += d[1]; }
    bcx /= discs.length; bcz /= discs.length;
    let brad = 0;
    for (const d of discs) brad = Math.max(brad, Math.hypot(d[0] - bcx, d[1] - bcz) + d[2]);
    // NB: bare `Sphere` — the trimmed NSO bundle declares the class at top
    // level but omits it from the THREE namespace (same gap as G23).
    const boundSphere = new Sphere(new THREE.Vector3(bcx, 1.5, bcz), brad + 2.5);
    for (const base of baseList) {
      const geo = new THREE.InstancedBufferGeometry();
      geo.index = base.index; geo.attributes.position = base.attributes.position;
      geo.attributes.aTan = base.attributes.aTan; geo.attributes.aBlade = base.attributes.aBlade;
      geo.attributes.uv = base.attributes.uv;
      for (const [k, attr] of Object.entries(iAttrs)) geo.setAttribute(k, attr);
      geo.instanceCount = n;
      geo.boundingSphere = boundSphere;
      const mesh = new THREE.Mesh(geo, mat);
      if(meadow)mesh.userData.meadow=meadow;
      mesh.frustumCulled = true;
      group.add(mesh);
    }
    return n;
  }
  // Meadow anchors are set by host-main via window-level config before call.
  // Heights follow the original meadowH output range (kind-4 hay meadow
  // 0.52 base + rank/verge terms, x0.77..1.57 per-plant spread -> roughly
  // 0.35..0.85 m); fused v1 used 0.75..1.25 m, 2-4x too tall (FUSION.md P-05).
  // Densities raised toward the original ring candidate densities
  // (ring0 spacing 0.32 m ~ 9.8 candidates/m^2 before mask thinning).
  const A = window.__fwMeadow || { near: [0, 30], mid: [0, 30], far: [0, 30] };
  let total = 0;
  total += scatterClumps(() => grassNear(41), { discs: [[A.near[0], A.near[1], 11, 2400]], H0: 0.38, H1: 0.8 });
  total += scatterClumps(() => grassMid(47), { discs: [[A.mid[0], A.mid[1], 30, 2400]], H0: 0.38, H1: 0.8 });
  total += scatterClumps(() => grassFar(), { discs: [[A.far[0], A.far[1], 85, 3000]], H0: 0.38, H1: 0.82, alpha: true, far: true });
  total += scatterClumps(() => flowers(53, { count: 7, radius: 0.5, head: 0.055, leaves: 5 }), { discs: [[A.near[0] + 4, A.near[1] + 3, 9, 220]], H0: 0.32, H1: 0.58, type: 2 });
  // Additional pasture uses Golden Line seed stalks, curved ribbons, atlas and
  // backlighting. Keep the original placements and random sequence intact.
  const patches=[[36,46,15],[45,51,12],[-29,44,16],[8,26,8]];
  for(const [geo,density,range,far] of [
    [()=>grassNear(41),4.8,7,false],[()=>grassMid(47),1.65,18,false],[grassFar,.85,70,true]
  ]){
    const discs=patches.map(([x,z,r])=>[x,z,r,Math.round(Math.PI*r*r*density)]);
    total+=scatterClumps(geo,{discs,H0:.29,H1:.59,kind:1,far,meadow:{range}});
  }
  const roots=new THREE.DataTexture(cover,width,height,THREE.RGBAFormat);
  roots.minFilter=roots.magFilter=THREE.LinearFilter;
  roots.needsUpdate=true;
  return { group, mats, total, roots };
}

// [GENERATED] by tools/pack-baked-trees.mjs from assets/baked-trees/*.glb —
// tree.js (Casmo/tree.js, MIT) baked plants, quantized transport pack.
// Do not edit by hand; regenerate with: node tools/pack-baked-trees.mjs
const BAKED_TREES_META = {"blobBytes":1938616,"trees":[{"id":"oak-s42","species":"oak","style":"stylized","seed":42,"resp":[0.08,0.3,0.6,0.9],"height":10.378158301115036,"vertexCount":10451,"triangleCount":18648,"bboxMin":[-6.90272855758667,-0.2199999988079071,-7.878688335418701],"bboxSize":[13.075776100158691,10.378158301115036,13.52979564666748],"windScale":1,"phaseScale":10.158158302307129,"arrays":{"position":{"off":0,"type":"u16"},"windOrigin":{"off":62708,"type":"u16"},"normal":{"off":125416,"type":"i16"},"tint":{"off":188124,"type":"u8"},"kind":{"off":219480,"type":"u8"},"wind":{"off":229932,"type":"i16"},"windPhase":{"off":292640,"type":"i16"},"windRandom":{"off":355348,"type":"u8"},"index":{"off":365800,"type":"u32"}},"bytes":589576},{"id":"pine-s42","species":"pine","style":"low-poly","seed":42,"resp":[0.08,0.3,0.4,0.8],"height":13.526254504919052,"vertexCount":10488,"triangleCount":3496,"bboxMin":[-5.465670108795166,-0.2687004506587982,-4.622777462005615],"bboxSize":[9.91277027130127,13.526254504919052,9.670394897460938],"windScale":1,"phaseScale":13.257554054260254,"arrays":{"position":{"off":589576,"type":"u16"},"windOrigin":{"off":652504,"type":"u16"},"normal":{"off":715432,"type":"i16"},"tint":{"off":778360,"type":"u8"},"kind":{"off":809824,"type":"u8"},"wind":{"off":820312,"type":"i16"},"windPhase":{"off":883240,"type":"i16"},"windRandom":{"off":946168,"type":"u8"},"index":{"off":956656,"type":"u32"}},"bytes":409032},{"id":"pine-s7","species":"pine","style":"low-poly","seed":7,"resp":[0.08,0.3,0.4,0.8],"height":13.143212109804153,"vertexCount":10680,"triangleCount":3560,"bboxMin":[-4.05199670791626,-0.31015661358833313,-4.696929454803467],"bboxSize":[9.02485990524292,13.143212109804153,9.457651138305664],"windScale":1,"phaseScale":12.83305549621582,"arrays":{"position":{"off":998608,"type":"u16"},"windOrigin":{"off":1062688,"type":"u16"},"normal":{"off":1126768,"type":"i16"},"tint":{"off":1190848,"type":"u8"},"kind":{"off":1222888,"type":"u8"},"wind":{"off":1233568,"type":"i16"},"windPhase":{"off":1297648,"type":"i16"},"windRandom":{"off":1361728,"type":"u8"},"index":{"off":1372408,"type":"u32"}},"bytes":416520},{"id":"birch-s42","species":"birch","style":"low-poly","seed":42,"resp":[0.12,0.45,0.9,1.2],"height":9.218079149723053,"vertexCount":6711,"triangleCount":2237,"bboxMin":[-4.824124336242676,-0.2530665993690491,-3.4731850624084473],"bboxSize":[7.910491228103638,9.218079149723053,7.304425239562988],"windScale":1,"phaseScale":8.965012550354004,"arrays":{"position":{"off":1415128,"type":"u16"},"windOrigin":{"off":1455396,"type":"u16"},"normal":{"off":1495664,"type":"i16"},"tint":{"off":1535932,"type":"u8"},"kind":{"off":1556068,"type":"u8"},"wind":{"off":1562780,"type":"i16"},"windPhase":{"off":1603048,"type":"i16"},"windRandom":{"off":1643316,"type":"u8"},"index":{"off":1650028,"type":"u32"}},"bytes":261744},{"id":"birch-s7","species":"birch","style":"low-poly","seed":7,"resp":[0.12,0.45,0.9,1.2],"height":8.977070897817612,"vertexCount":6711,"triangleCount":2237,"bboxMin":[-2.4732513427734375,-0.2898493707180023,-2.9634106159210205],"bboxSize":[5.966471433639526,8.977070897817612,6.479338884353638],"windScale":1,"phaseScale":8.68722152709961,"arrays":{"position":{"off":1676872,"type":"u16"},"windOrigin":{"off":1717140,"type":"u16"},"normal":{"off":1757408,"type":"i16"},"tint":{"off":1797676,"type":"u8"},"kind":{"off":1817812,"type":"u8"},"wind":{"off":1824524,"type":"i16"},"windPhase":{"off":1864792,"type":"i16"},"windRandom":{"off":1905060,"type":"u8"},"index":{"off":1911772,"type":"u32"}},"bytes":261744}]};

// Reconstruct both original asset strings before the unchanged v5 loaders run.
function fwRestoreBytes(size, layout, encoded) {
  const src = atob(encoded), bytes = new Uint8Array(size), out = new DataView(bytes.buffer);
  let read = 0, columns = [];
  for (const [base, stride, n, channels, flags, mode, extra, m, c] of layout) {
    if (mode !== 2) columns = [];
    for (let j=0; j<channels; ++j) {
      const col = new Uint16Array(n);
      let last = 0;
      for (let i=0; i<n; ++i) {
        let x = src.charCodeAt(read+i);
        if (stride > 1) x += src.charCodeAt(read+n+i) << 8;
        last = col[i] = (x + ((flags & (1<<j)) ? last : 0)) & (stride===1 ? 255 : 65535);
      }
      if (!mode) {
        for (let i=0, p=base+j*stride; i<n; ++i, p+=channels*stride) {
          if (stride===1) bytes[p] = col[i];
          else if (stride===2) out.setUint16(p,col[i],true);
          else out.setUint32(p,col[i],true);
        }
      } else columns.push(col);
      read += n*Math.min(stride,2);
    }
    if (mode === 2) {
      const [u,v,meta] = columns;
      for (let i=0,p=base; i<n; ++i,p+=6) {
        const x=u[i]<<16>>16, y=v[i]<<16>>16, k=meta[i]%3;
        const z=Math.round(Math.sqrt(1073676289-x*x-y*y))+Math.floor(meta[i]/6)-1;
        out.setInt16(p+2*k,Math.floor(meta[i]/3)&1?-z:z,true);
        out.setInt16(p+2*((k+1)%3),x,true);
        out.setInt16(p+2*((k+2)%3),y,true);
      }
    }
    if (mode === 4) {
      for (const start of extra) {
        // Read the compact prefix before its duplicate expansion rewrites it.
        const compact = bytes.slice(start,start+6*n);
        let cursor=0;
        for(let i=0,p=start;i<n;++i,p+=6) {
          const back=columns[0][i];
          if (back) bytes.copyWithin(p,p-6*back,p-6*back+6);
          else {bytes.set(compact.subarray(cursor,cursor+6),p);cursor+=6;}
        }
      }
    }
    if (mode === 5) {
      for(let i=0;i<3*n;++i) {
        const p=base+i*2, q=out.getUint16(extra+i*2,true);
        const pred=Math.floor((q*m[i%3]+c[i%3]+32768)/65536);
        out.setUint16(p,out.getUint16(p,true)+pred,true);
      }
    }
    if (mode === 3) {
      const [step,dx,dy,residual] = columns;
      let c=0;
      for (let i=0,p=base; i<n; ++i,p+=24) {
        c += step[i]>>1;
        const flip=step[i]&1, b=c-dx[i], d=c-dy[i], a=b+d-c+(residual[i]<<16>>16);
        out.setUint32(p,a,true);
        out.setUint32(p+4,flip?c:b,true);
        out.setUint32(p+8,flip?b:c,true);
        out.setUint32(p+12,a,true);
        out.setUint32(p+16,flip?d:c,true);
        out.setUint32(p+20,flip?c:d,true);
      }
    }
  }
  if (read !== src.length) throw Error('资源长度错误');
  const chunks = [];
  for(let i=0;i<size;i+=16384) chunks.push(String.fromCharCode.apply(null,bytes.subarray(i,i+16384)));
  return btoa(chunks.join(''));
}
const BAKED_TREES_B64 = fwRestoreBytes(1938616,[[0,2,10112,3,7,0],[229932,2,10112,3,2,0],[292640,2,10112,3,0,0],[0,2,10451,1,0,4,[0,229932,292640]],[292640,0,10451,0,0,5,0,[42179,33477,43643],[-1459225569,-46507641,-1665541875]],[125416,2,9763,2,0,1],[125416,1,9763,1,0,2],[0,2,10451,1,0,4,[125416]],[62708,2,10451,3,7,0],[188124,1,10451,3,5,0],[219480,1,10451,1,1,0],[355348,1,10451,1,1,0],[365800,4,55944,1,1,0],[589576,2,2453,3,7,0],[820312,2,2453,3,3,0],[883240,2,2453,3,2,0],[0,2,10488,1,0,4,[589576,820312,883240]],[883240,0,10488,0,0,5,589576,[24500,33432,23901],[-885312550,-43523278,-748783374]],[715432,2,3293,2,1,1],[715432,1,3293,1,0,2],[0,2,10488,1,0,4,[715432]],[652504,2,10488,3,7,0],[778360,1,10488,3,0,0],[809824,1,10488,1,1,0],[946168,1,10488,1,1,0],[956656,4,10488,1,1,0],[998608,2,2493,3,7,0],[1233568,2,2493,3,7,0],[1297648,2,2493,3,0,0],[0,2,10680,1,0,4,[998608,1233568,1297648]],[1297648,0,10680,0,0,5,998608,[23044,33559,24149],[-678040481,-51900027,-785960240]],[1126768,2,3376,2,3,1],[1126768,1,3376,1,0,2],[0,2,10680,1,0,4,[1126768]],[1062688,2,10680,3,7,0],[1190848,1,10680,3,5,0],[1222888,1,10680,1,1,0],[1361728,1,10680,1,1,0],[1372408,4,10680,1,1,0],[1415128,2,1461,3,7,0],[1562780,2,1461,3,3,0],[1603048,2,1461,3,0,0],[0,2,6711,1,0,4,[1415128,1562780,1603048]],[1603048,0,6711,0,0,5,1415128,[28913,33692,26698],[-1155537922,-60617851,-831943120]],[1495664,2,2004,2,3,1],[1495664,1,2004,1,0,2],[0,2,6711,1,0,4,[1495664]],[1455396,2,6711,3,7,0],[1535932,1,6711,3,7,0],[1556068,1,6711,1,1,0],[1643316,1,6711,1,1,0],[1650028,4,6711,1,1,0],[1676872,2,1461,3,3,0],[1824524,2,1461,3,3,0],[1864792,2,1461,3,0,0],[0,2,6711,1,0,4,[1676872,1824524,1864792]],[1864792,0,6711,0,0,5,1676872,[22505,33861,24440],[-611369782,-71648661,-732533597]],[1757408,2,1982,2,3,1],[1757408,1,1982,1,0,2],[0,2,6711,1,0,4,[1757408]],[1717140,2,6711,3,7,0],[1797676,1,6711,3,7,0],[1817812,1,6711,1,1,0],[1905060,1,6711,1,1,0],[1911772,4,6711,1,1,0]],"@@TREES@@");

// ============================================================================
// host-baked.js — [HOST GLUE] tree.js 烘焙树在融合世界里的落地（第三轮混植）
//
// 来源: Casmo/tree.js (MIT, 克隆 HEAD 1567b640) 的 exportBakedPlant 烘焙
// 产物 (assets/baked-trees/*.glb; growth 1, season 0.35, windAttributes)。
// Sean 2026-12-10 拍板: 近景用烘焙新树、远景留 Golden Line 树。
//
// 本文件做四件事:
//   1. 解码 (胶水 G32): src/baked-trees-pack.js 是构建期量化打包 (见
//      tools/pack-baked-trees.mjs: 原语合并、TEXCOORD_0 丢弃、
//      baseColorFactor x COLOR_0 预乘为 aTint、材质名 -> aKind;
//      量化编码与 _WIND 存活验证见 FUSION.md G36)。
//      tree.js 官方路径用 GLTFLoader, 但融合宿主的 three 是 NSO 裁剪
//      bundle (无 GLTFLoader), 且 GLTFLoader 会把自定义属性名小写化
//      (_WIND -> _wind, 试点实测) — 本解析器直接按 GLB/打包清单里的
//      原始名绑定属性, 该坑由构造避免。风注入用独立 ShaderMaterial,
//      不走 onBeforeCompile, 试点的 customProgramCacheKey 坑同样不适用。
//   2. 材质 (胶水 G33): 宿主 ShaderMaterial, 光照项与 host-veg 的树皮
//      材质同构 (Lambert/PI + 半球 + skyFill + applyAerial), 叶片 kind
//      额外加薄叶透射 (foliage 公式的常量形, 烘焙数据无透射通道,
//      取中值 0.65)。阴影采样与全场共用同一 pbrEvaluateSunShadow +
//      RockShadowPass 深度图 (trees.shadowUniforms 同一对象)。
//   3. 风回放 (胶水 G33): tree.js src/wind/node.ts 的 windOffset 公式
//      逐式复刻 (试点 A/B 页已验证: 常数 0.15/0.1/0.2/0.25、阵风曲线、
//      _WIND_PHASE 空间相位、叶 flutter 以 _WIND_ORIGIN 为杠杆、负
//      _WIND.z 走钟摆分支; 不含 Wind Bursts)。宿主适配三处: 风向对齐
//      本世界风向 (0.86, 0.51) (试点场景用的是 (1, 0, 0.35)); 全局
//      相位按实例基点 XZ 派生 (试点为单树 phase=0); 位移在世界空间
//      施加 (与 host-veg 的 GL 树风一致, 实例 yaw 不改变风向)。
//   4. 放置 (胶水 G34): 近景区按物种成簇植入 (松簇/桦簇/橡树组),
//      不与 GL 树逐株交错; 高度采样同一 shoreBed, y = bed - 0.05
//      (烘焙树根系在原点下 ~0.3 m, 与 GL 树同口径下沉)。
//      caster 几何 (胶水 G35): 全几何世界空间合并, 由 host-main 并入
//      RockShadowPass 的单一 caster 几何 — 新树既投影也受影。
// ============================================================================

// ---- decode the quantized transport pack (G32) ----------------------------
function decodeBakedTrees() {
  const bin = atob(BAKED_TREES_B64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const buf = bytes.buffer;
  const out = new Map();
  for (const meta of BAKED_TREES_META.trees) {
    const n = meta.vertexCount, A = meta.arrays;
    const take = (spec, TA, count) => new TA(buf, spec.off, count);
    const qPos = take(A.position, Uint16Array, n * 3), qOrg = take(A.windOrigin, Uint16Array, n * 3);
    const qNor = take(A.normal, Int16Array, n * 3), qTint = take(A.tint, Uint8Array, n * 3);
    const qKind = take(A.kind, Uint8Array, n), qWind = take(A.wind, Int16Array, n * 3);
    const qPhase = take(A.windPhase, Int16Array, n * 3), qRand = take(A.windRandom, Uint8Array, n);
    const qIdx = take(A.index, Uint32Array, meta.triangleCount * 3);
    const position = new Float32Array(n * 3), windOrigin = new Float32Array(n * 3);
    const normal = new Float32Array(n * 3), tint = new Float32Array(n * 3);
    const kind = new Float32Array(n), wind = new Float32Array(n * 3);
    const windPhase = new Float32Array(n * 3), windRandom = new Float32Array(n);
    for (let i = 0; i < n * 3; i++) {
      const c = i % 3;
      position[i] = (qPos[i] / 65535) * meta.bboxSize[c] + meta.bboxMin[c];
      windOrigin[i] = (qOrg[i] / 65535) * meta.bboxSize[c] + meta.bboxMin[c];
      normal[i] = qNor[i] / 32767;
      tint[i] = qTint[i] / 255;
      wind[i] = (qWind[i] / 32767) * meta.windScale;
      windPhase[i] = (qPhase[i] / 32767) * meta.phaseScale;
    }
    for (let i = 0; i < n; i++) { kind[i] = qKind[i]; windRandom[i] = qRand[i] / 255; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    geo.setAttribute('aTint', new THREE.BufferAttribute(tint, 3));
    geo.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
    geo.setAttribute('_WIND', new THREE.BufferAttribute(wind, 3));
    geo.setAttribute('_WIND_ORIGIN', new THREE.BufferAttribute(windOrigin, 3));
    geo.setAttribute('_WIND_PHASE', new THREE.BufferAttribute(windPhase, 3));
    geo.setAttribute('_WIND_RANDOM', new THREE.BufferAttribute(windRandom, 1));
    geo.setIndex(new THREE.BufferAttribute(qIdx.slice(), 1));
    out.set(meta.id, { geo, meta });
  }
  return out;
}

// ---- wind replay (tree.js wind/node.ts windOffset, translated; G33) -------
const BAKED_WIND_GLSL = /* glsl */`
uniform float uWindTime; uniform float uWindStrength; uniform vec4 uResp; uniform float uWindHeight;
attribute vec3 _WIND; attribute vec3 _WIND_ORIGIN; attribute vec3 _WIND_PHASE; attribute float _WIND_RANDOM;
vec3 bakedWindOffset(vec3 localPos, vec3 worldN) {
  vec2 baseXZ = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
  float wt = uWindTime * uResp.w + dot(baseXZ, vec2(0.11, 0.07));
  float gust = 0.8 + 0.1 * (sin(wt * 0.37) + sin(wt * 0.91 + 1.7));
  float wscale = uWindStrength * uWindHeight * gust;
  vec3 wdir = normalize(vec3(0.86, 0.0, 0.51));
  vec3 across = cross(wdir, vec3(0.0, 1.0, 0.0));
  float sp = dot(_WIND_PHASE, vec3(0.9, 0.4, 0.7));
  vec3 woff = wdir * ((0.75 + 0.25 * sin(wt * 1.1)) * uResp.x * _WIND.x * wscale * 0.15);
  woff += (wdir * (0.65 + 0.35 * sin(wt * 2.3 + sp)) + across * (0.3 * sin(wt * 1.7 + sp * 1.3)))
        * (uResp.y * _WIND.y * wscale * 0.1);
  float leafLen = length(localPos - _WIND_ORIGIN);
  if (_WIND.z >= 0.0) {
    woff += worldN * (sin(wt * 9.0 + _WIND_RANDOM * 6.2832) * uResp.z * _WIND.z * leafLen * uWindStrength * gust * 0.2);
  } else {
    woff += (wdir + across * 0.4) * (sin(wt * 2.3 + _WIND_RANDOM * 6.2832) * (-_WIND.z) * leafLen * uWindStrength * gust * 0.25);
  }
  return woff;
}
`;

// ---- material (host lighting, same terms as host-veg bark/foliage) --------
function createBakedTreeMaterial(shadowUniforms, meta) {
  return new THREE.ShaderMaterial({
    uniforms: atmoUniformsGLSL(Object.assign({
      uWindTime: { value: 0 }, uWindStrength: { value: 1 },
      uResp: { value: new THREE.Vector4(meta.resp[0], meta.resp[1], meta.resp[2], meta.resp[3]) },
      uWindHeight: { value: meta.height },
    }, shadowUniforms)),
    side: THREE.DoubleSide,
    vertexShader: BAKED_WIND_GLSL + /* glsl */`
      attribute vec3 aTint; attribute float aKind;
      varying vec3 vWorld; varying vec3 vN; varying vec3 vTint; varying float vKind;
      void main() {
        vTint = aTint; vKind = aKind;
        vec4 wp = instanceMatrix * vec4(position, 1.0);
        vWorld = (modelMatrix * wp).xyz;
        vec3 wN = normalize(mat3(modelMatrix) * (mat3(instanceMatrix) * normal));
        vWorld += bakedWindOffset(position, wN);
        vN = wN;
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
      }`,
    fragmentShader: ATMO_GLSL_COMMON + PBR_SUN_SHADOW_GLSL + VEG_SHADOW_GLSL + VEG_LIGHT_GLSL + /* glsl */`
      varying vec3 vWorld; varying vec3 vN; varying vec3 vTint; varying float vKind;
      void main() {
        vec3 albedo = vTint;
        vec3 N = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
        vec3 L = normalize(u_lightDir);
        vec3 V = normalize(cameraPosition - vWorld);
        vec3 shadowBias = N * max(0.1, length(vWorld - cameraPosition) * 0.003) + L * 0.5;
        float shadow = vegShadow(vWorld + shadowBias);
        vec3 sunIrr = u_sunColor * u_sunIntensity * shadow;
        vec3 col = albedo * sunIrr * max(dot(N, L), 0.0) / 3.14159265;
        if (vKind > 0.5 && vKind < 1.5) {
          // thin-leaf transmission, foliage formula at its mid constant
          // (baked data has no translucency channel; see header note 2)
          vec3 transmit = albedo * vec3(1.5, 1.2, 0.42) * 0.65 * 0.42;
          float through = pow(clamp(dot(V, -L), 0.0, 1.0), 3.0);
          float back = clamp(dot(N, L) * -0.7 + 0.3, 0.0, 1.0);
          col += sunIrr * transmit * (through + back * 0.22);
        }
        col += albedo * hemiIrr(N) / 3.14159265;
        col += albedo * (u_mid + u_groundBounce * 0.5) * 0.42; // skyFill (bark terms, ao = 1)
        col = applyAerial(col, vWorld);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// ---- placement (G34): near-zone clusters by species, never interleaved ----
// Each entry: [geometryId, x, z, scale, yawDeg]. y = shoreBed - 0.05 at build.
const BAKED_PLACEMENTS = [
  // pine cluster — grove view background centre (beyond the grove target)
  ['pine-s42', 17, 90, 1.00, 20], ['pine-s42', 24, 97, 1.08, 140], ['pine-s42', 27, 89, 0.92, 260],
  ['pine-s7', 19, 99, 1.05, 80], ['pine-s7', 26, 103, 0.95, 200], ['pine-s7', 13, 96, 1.12, 310],
  // birch cluster — grass view left mid-ground (kept east/south of the GL
  // tree at (-14.5, 48.2); layout probe shots/probe-layout.json)
  ['birch-s42', -6, 45, 1.00, 40], ['birch-s42', -4, 51, 1.06, 170], ['birch-s42', -8, 54, 0.94, 290],
  ['birch-s7', -10, 40, 1.10, 110], ['birch-s7', -16, 37, 0.97, 230], ['birch-s7', -1, 47, 1.03, 340],
  // oak trio — east accent group, visible from grove (right) and panorama
  ['oak-s42', 16, 61, 1.00, 60], ['oak-s42', 23, 66, 0.90, 190], ['oak-s42', 19, 70, 1.08, 320],
];

function buildBakedTrees(shadowUniforms) {
  const decoded = decodeBakedTrees();
  const group = new THREE.Group();
  const mats = [];
  const byGeo = new Map();
  const placements = [];
  for (const [geoId, x, z, scale, yawDeg] of BAKED_PLACEMENTS) {
    const y = shoreBed(x, z) - 0.05;
    const p = { geoId, x, z, y, scale, yaw: (yawDeg * Math.PI) / 180, h: decoded.get(geoId).meta.height * scale };
    placements.push(p);
    if (!byGeo.has(geoId)) byGeo.set(geoId, []);
    byGeo.get(geoId).push(p);
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3();
  const YAXIS = new THREE.Vector3(0, 1, 0);
  // merged caster chunk (world space, full geometry) — host-main appends it
  // to the GL caster geometry so the single RockShadowPass sees every tree.
  // [GLUE G37] Wind inputs ride along (round 4: crowns swayed over static
  // shadows on Sean's phone). Encoding shared with host-veg:
  //   aCast0 = (_WIND.xyz, sp)  sp = dot(_WIND_PHASE, vec3(.9,.4,.7))
  //   aCast1 = (_WIND_RANDOM, leafLen, basePhase, speciesIdx >= 0)
  //   aCastN = world normal (instance yaw applied; uniform scale)
  // leafLen/basePhase/sp are precomputed from the colour shader's own
  // inputs, so the depth pass evaluates the identical bakedWindOffset.
  // resp/height are per-geometry: returned as uniform arrays indexed by
  // speciesIdx (assignment order = byGeo iteration order below).
  const casterPos = [], casterIdx = [], casterW0 = [], casterW1 = [], casterWN = [];
  const respArr = [], heightArr = [];
  let vOff = 0;
  for (const [geoId, list] of byGeo) {
    const { geo, meta } = decoded.get(geoId);
    const speciesIdx = respArr.length;
    respArr.push(new THREE.Vector4(meta.resp[0], meta.resp[1], meta.resp[2], meta.resp[3]));
    heightArr.push(meta.height);
    const mat = createBakedTreeMaterial(shadowUniforms, meta);
    mats.push(mat);
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((p, i) => {
      q.setFromAxisAngle(YAXIS, p.yaw); s.setScalar(p.scale); v.set(p.x, p.y, p.z);
      m4.compose(v, q, s); mesh.setMatrixAt(i, m4);
    });
    mesh.frustumCulled = false;
    mesh.instanceMatrix.needsUpdate = true;
    group.add(mesh);
    const pos = geo.attributes.position, index = geo.index;
    const wnd = geo.attributes._WIND, org = geo.attributes._WIND_ORIGIN;
    const phs = geo.attributes._WIND_PHASE, rnd = geo.attributes._WIND_RANDOM;
    const nor = geo.attributes.normal;
    const tv = new THREE.Vector3(), tn = new THREE.Vector3();
    for (const p of list) {
      q.setFromAxisAngle(YAXIS, p.yaw); s.setScalar(p.scale); v.set(p.x, p.y, p.z);
      m4.compose(v, q, s);
      const basePhase = p.x * 0.11 + p.z * 0.07;
      for (let i = 0; i < pos.count; i++) {
        tv.fromBufferAttribute(pos, i).applyMatrix4(m4);
        casterPos.push(tv.x, tv.y, tv.z);
        tn.fromBufferAttribute(nor, i).applyQuaternion(q).normalize();
        casterWN.push(tn.x, tn.y, tn.z);
        const sp = phs.getX(i) * 0.9 + phs.getY(i) * 0.4 + phs.getZ(i) * 0.7;
        casterW0.push(wnd.getX(i), wnd.getY(i), wnd.getZ(i), sp);
        const leafLen = Math.hypot(pos.getX(i) - org.getX(i), pos.getY(i) - org.getY(i), pos.getZ(i) - org.getZ(i));
        casterW1.push(rnd.getX(i), leafLen, basePhase, speciesIdx);
      }
      for (let i = 0; i < index.count; i++) casterIdx.push(index.getX(i) + vOff);
      vOff += pos.count;
    }
  }
  return {
    group, mats, placements, count: placements.length, respArr, heightArr,
    caster: {
      positions: new Float32Array(casterPos), index: new Uint32Array(casterIdx),
      aCast0: new Float32Array(casterW0), aCast1: new Float32Array(casterW1),
      aCastN: new Float32Array(casterWN),
    },
  };
}

// [GENERATED] tools/pack-bottle-island.mjs — Bottle Sea SDF island geometry,
// produced at build time by the ORIGINAL meshChunk() surface-nets mesher
// (sources/bottle-sea-repo/src/world/terrain-worker.js + island.js +
// places.js + core/math.js, MIT) over the original DOMAIN at the original
// low-tier voxel 2.1. Do not edit by hand; rerun the pack tool.
// 104 chunks, 141631 verts, 256758 tris, 8 sectors.
// Quantization: position uint16 over bbox, normal int16, ao/sky uint8, index uint32.
// Round-trip error: position <= 7.21e-3 m (island-local), normal <= 1.53e-5.
const BOTTLE_ISLAND_PACK = {
  bboxMin: [-487.9688720703125,-7.0999650955200195,-262.3483581542969],
  bboxMax: [457.5038757324219,86.59193420410156,249.62509155273438],
  sectors: [{"key":0,"verts":20150,"idx":111444,"offset":0},{"key":1,"verts":28196,"idx":154404,"offset":727876},{"key":2,"verts":19760,"idx":107070,"offset":1740236},{"key":3,"verts":13457,"idx":72846,"offset":2445156},{"key":4,"verts":30514,"idx":165294,"offset":2924938},{"key":5,"verts":23764,"idx":130530,"offset":4013310},{"key":7,"verts":2575,"idx":12756,"offset":4868126},{"key":8,"verts":3215,"idx":15930,"offset":4955200}],
  tris: 256758,
  verts: 141631,
  blob: "",
};
// StarKnightt/bottle-sea (MIT), original embedded terrain worker.
function v5SurfaceNets(self) {
(function(){let e=(e,t=0,n=1)=>e<t?t:e>n?n:e,t=(e,t,n)=>e+(t-e)*n,n=(t,n,r)=>{let i=e((r-t)/(n-t));return i*i*(3-2*i)};function r(e){let t=e>>>0;return()=>{t=t+0x6d2b79f5>>>0;let e=Math.imul(t^t>>>15,t|1);return e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}let i=/* @__PURE__ */ new Uint8Array(512),a=/* @__PURE__ */ new Float32Array(256);{let e=r(1337);for(let t=0;t<256;t++)i[t]=t,a[t]=e();for(let t=255;t>0;t--){let n=e()*(t+1)|0,r=i[t];i[t]=i[n],i[n]=r}for(let e=0;e<256;e++)i[256+e]=i[e]}function o(t,n,r,o=0){let s=Math.floor(t),c=Math.floor(n),l=Math.floor(r),u=t-s,d=n-c,f=r-l;if(u=u*u*(3-2*u),d=d*d*(3-2*d),f=f*f*(3-2*f),o>0){let t=1/(1-o);u=e((u-.5)*t+.5),d=e((d-.5)*t+.5),f=e((f-.5)*t+.5)}let p=s&255,m=c&255,h=l&255,g=i[p]+m,_=i[p+1]+m,v=i[g]+h,y=i[g+1]+h,b=i[_]+h,x=i[_+1]+h,S=a[i[v]],C=a[i[b]],w=a[i[y]],T=a[i[x]],E=a[i[v+1]],D=a[i[b+1]],O=a[i[y+1]],k=a[i[x+1]],A=S+(C-S)*u,j=w+(T-w)*u,M=E+(D-E)*u,N=O+(k-O)*u,P=A+(j-A)*d;return P+(M+(N-M)*d-P)*f}function s(e,t){let n=Math.floor(e),r=Math.floor(t),o=e-n,s=t-r;o=o*o*(3-2*o),s=s*s*(3-2*s);let c=n&255,l=r&255,u=a[i[i[c]+l]],d=a[i[i[c+1]+l]],f=a[i[i[c]+l+1]],p=a[i[i[c+1]+l+1]],m=u+(d-u)*o;return m+(f+(p-f)*o-m)*s}function c(e,t,n=4){let r=0,i=.5;for(let a=0;a<n;a++)r+=i*s(e,t),e=e*2.03+17.1,t=t*2.03+9.2,i*=.5;return r/(1-.5**n)}function l(e){let t=Math.sin(e*127.1+311.7)*43758.5453;return t-Math.floor(t)}let u={x:149,lipY:59,width:6},d={path:[[108,52],[103,32],[97,12],[90,-5],[81,-17],[66,-30]],half:9.5,height:14},f={x:48,z:-40,r:33,lean:8,beach:{x:55,z:-66,rx:20,ry:3.3,rz:12}},p=[-.458,.829,.321],m=[{x:91.5,y:11,z:11,r:4.4},{x:79.5,y:11,z:-6,r:3.5}];function h(e,t){let n=1e9,r=0,i=d.path;for(let a=0;a<i.length-1;a++){let o=i[a+1][0]-i[a][0],s=i[a+1][1]-i[a][1],c=Math.max(0,Math.min(1,((e-i[a][0])*o+(t-i[a][1])*s)/(o*o+s*s))),l=Math.hypot(e-i[a][0]-o*c,t-i[a][1]-s*c);l<n&&(n=l,r=a+c)}return[n,r]}let g=[[452,-78],[420,-24],[388,22],[340,44],[298,14],[254,6],[224,38],[184,46],[146,20],[106,26],[74,48],[44,56],[22,96],[-2,130],[-34,136],[-54,112],[-50,72],[-66,28],[-92,-10],[-132,-36],[-182,-44],[-240,-43],[-292,-34],[-330,-8],[-356,26],[-390,46],[-430,26],[-458,-42],[-440,-118],[-372,-182],[-254,-226],[-96,-248],[60,-234],[190,-248],[318,-194],[412,-142]],_=[[410,-60,34],[340,-10,52],[262,-34,66],[196,-4,74],[128,-16,60],[70,10,50],[40,-50,46],[200,-130,84],[70,-150,66],[310,-150,54],[-10,112,28],[-22,70,33],[-24,10,30],[-66,-70,34],[-130,-120,38],[-215,-130,46],[-300,-110,36],[-392,-20,20],[-394,-124,42],[-160,-200,58],[-20,-200,50],[30,40,42]],v=[[303,217,5.5,5],[236,188,3.6,6.5],[260,140,8.5,22],[208,154,3.4,4.2],[283,168,2.6,2.4],[345,240,4.4,3.2],[140,100,5.5,15],[124,112,3,6],[356,92,12,36],[376,112,5,11],[58,112,6.5,19],[74,124,3.2,6],[-70,150,4.2,6],[-398,88,8,17],[-424,66,5,8],[440,20,9,24],[-470,-10,7,12]],y={x:196,z:113,hx:-.86,hz:-.51,half:27,thick:6.5,height:25,holeW:10.5,holeH:16};function b(e,t){return n(-360,-318,e)*(1-n(-96,-66,e))*n(-175,-135,t)*(1-n(20,40,t))}function x(t,n){let r=1e12,i=!1;for(let a=0,o=g.length-1;a<g.length;o=a++){let s=g[o][0],c=g[o][1],l=g[a][0],u=g[a][1],d=l-s,f=u-c,p=t-s,m=n-c,h=e((p*d+m*f)/(d*d+f*f)),_=p-d*h,v=m-f*h,y=_*_+v*v;y<r&&(r=y),c>n!=u>n&&t<s+(n-c)/(u-c)*d&&(i=!i)}return Math.sqrt(r)*(i?-1:1)}function S(e,r){let i=b(e,r),a=1-i,o=x(e+(c(e*.028+11,r*.028,3)-.5)*26*a,r+(c(e*.028,r*.028+23,3)-.5)*26*a),l=s(e*.062+5.3,r*.062+1.9);o+=(Math.abs(l-.5)*17-3.2)*a;let u=0,d=0;for(let[t,n,i]of _){let a=(e-t)*(e-t)+(r-n)*(r-n)+260,o=1/(a*a);u+=i*o,d+=o}let f=u/d+(c(e*.022,r*.022,4)-.5)*15+(s(e*.085,r*.085)-.5)*3.2,p=Math.max(0,-o);if(f+=n(0,45,p)*5-3,i>0){let a=1.65+Math.max(0,p-11)*.375+(c(e*.05,r*.05,3)-.5)*2.2*n(13,34,p);f=t(f,Math.min(f+4,a),i)}return{d:o,H:f,v:i}}let C=(n,r,i)=>{let a=e(.5-.5*(r-n)/i);return t(r,n,a)+i*a*(1-a)},w=(e,t,n)=>-C(-e,-t,n);function T(e,r,i){let a=s(e*.016+3.1,i*.016+7.7)*11,o=(r+a)/5.6,c=Math.floor(o),u=o-c,d=t(l(c),l(c+1),n(.8,.97,u)),f=(r+a*.6)/1.9,p=Math.floor(f),m=f-p,h=t(l(p+57),l(p+58),n(.7,.95,m));return(d-.5)*5.2+(h-.5)*1.3}function E(t,n,r,i){let a=(n-.7)/1.5,o=T(t,n,r)-2.6*Math.exp(-a*a);n<9&&(o+=(1-e(n/9))*(s(t*.09,r*.09)-.42)*7),n<0&&(o+=-n*1.4),o-=Math.max(0,n)*.085;let c=i.d-o,l=n-i.H;return C(c,l,3.2)}function D(e,n,r,i){let a=i.v<.999?E(e,n,r,i):0;if(i.v>.001){let e=C(i.d-(n<0?-n:0),(n-i.H)*.92,.8);a=i.v>=.999?e:t(a,e,i.v)}return a}function O(t,n,r){let i=1e9;for(let a=0;a<v.length;a++){let[o,c,l,u]=v[a],d=t-o,f=r-c,p=l*2.2+4;if(d>p||d<-p||f>p||f<-p){i=Math.min(i,Math.max(Math.abs(d),Math.abs(f))-l*1.5);continue}let m=l*(1.3-.55*e(n/u)-.2*Math.exp(-(((n-1)/1.6)**2)))+T(t+a*31,n,r)*.22*Math.min(1,l/5),h=Math.hypot(d+Math.sin(n*.19+a)*l*.12,f)-m-Math.max(0,-n)*.8,g=n-u*(.86+.28*s(t*.28+a,r*.28));i=Math.min(i,C(h,g,Math.min(2.2,l*.35)))}return i}function k(e,t,r){let i=e-y.x,a=r-y.z;if(Math.abs(i)>50||Math.abs(a)>50)return Math.max(Math.abs(i),Math.abs(a))-34;let o=i*y.hx+a*y.hz,c=i*-y.hz+a*y.hx,l=T(e,t,r),u=y.thick*(1+.5*n(8,26,Math.abs(c)))+l*.35+Math.max(0,5-t)*.3,d=y.height*(1-.35*n(9,27,c)-.18*n(12,27,-c))+(s(c*.16,o*.16)-.5)*5,f=C(Math.abs(o)-u,Math.abs(c)-y.half-l*.6,4);f=C(f,t-d,3),t<0&&(f-=-t*.6);let p=(Math.hypot(c/y.holeW,Math.max(0,t-1)/y.holeH)-1)*Math.min(y.holeW,y.holeH)-l*.28;return C(f,-p,2)}function A(e,t,r){if(e<45||e>132||r<-50||r>72)return 40;let[i,a]=h(e,r),o=1+.45*(1-n(.7,1.8,a))+.4*n(3.7,5,a),c=d.half*o+(s(a*2.7+3,t*.13)-.5)*4.5,l=d.height*(.82+.2*o)+(s(e*.1,r*.1)-.5)*5,u=(Math.hypot(i/c,Math.max(0,t-1)/l)-1)*Math.min(c,l);return Math.max(u,-(t+7))}function j(e,t,r){let i=e-f.x,a=r-f.z,o=Math.hypot(i,a);if(o>f.r+22)return o-f.r-12;let c=Math.atan2(a,i),l=(s(Math.cos(c)*2.6+4,Math.sin(c)*2.6+t*.05)-.5)*13+T(e,t,r)*.75,u=f.r+l-f.lean*n(14,44,t);return Math.max(o-u,-(t+8))}function M(t,n,r){let i=1e9;for(let a of m){let o=t-a.x,c=n-a.y,l=r-a.z,u=e(o*p[0]+c*p[1]+l*p[2],0,75),d=Math.hypot(o-p[0]*u,c-p[1]*u,l-p[2]*u);i=Math.min(i,d-a.r*(.8+.5*s(u*.21+a.x,o*.2)))}return i}function N(t,n,r){let i=u.x,a=u.lipY+2.4,o=4.6,c=e(((t-i)*-5+(n-a)*o+(r-40)*-38)/1490.16),l=u.width*(.62+.25*s(c*9,3.1));return Math.hypot((t-i- -5*c)/1.25,n-a-o*c,(r-40- -38*c)/1.25)-l*.8}function P(e,t,n){let r=f.beach,i=(s(e*.16,n*.16)-.5)*.7;return(Math.hypot((e-r.x)/r.rx,(t+1.5-i)/r.ry,(n-r.z)/r.rz)-1)*Math.min(r.rx,r.ry*2)}function F(e,t,n,r){let i=D(e,t,n,r);i=w(i,O(e,t,n),2.5),i=w(i,k(e,t,n),2.5);let a=e>5&&e<172&&n>-95&&n<75;if(a){let r=Math.min(A(e,t,n),j(e,t,n),M(e,t,n),N(e,t,n));i=C(i,-r,2)}return i<14&&i>-14&&(i=I(i,e,t,n,r)),a&&n<-45&&t<8&&(i=w(i,P(e,t,n),1.2)),i}function I(e,t,r,i,a){let s=(1-a.v*.93)*(1-n(-7,0,r-a.H)*.72);return s>.02?(e+=(o(t*.071,r*.036,i*.071,.3)-.5)*6.4*s,e+=(o(t*.19,r*.075,i*.19,.55)-.5)*3.1*s,e+=(o(t*.24,r*.46,i*.24,.68)-.5)*1.5*s,e+=(o(t*.71,r*.8,i*.71,.3)-.5)*.62*s):e+=(o(t*.2,r*.2,i*.2)-.5)*.3,e}let L=[[0,1,0]];for(let e=0;e<4;e++){let t=e/4*Math.PI*2,n=t+Math.PI/4;L.push([Math.cos(t)*.5,.866,Math.sin(t)*.5],[Math.cos(n)*.82,.574,Math.sin(n)*.82])}function R(e,t,r,i,a,o){if(e<5||e>135||r<-95||r>62)return 1;let s=e+i*2.5,c=t+a*2.5,l=r+o*2.5,u=0;for(let[e,t,n]of L){let r=1;for(let i of[2,5,9,15,23,33,46]){let a=s+e*i,o=l+n*i;if(F(a,c+t*i,o,S(a,o))<0){r=0;break}}u+=r}return n(0,.5,u/L.length)}function z(t,n,r,i,a){let o=i+2,s=i*a*.87,c=t+i*a/2,l=n+i*a/2,u=r+i*a/2;if(Math.abs(F(c,l,u,S(c,u)))>s+16)return null;let d=new Float32Array(o*o*o),f=0;for(let e=0;e<o;e++){let i=r+(e-1)*a;for(let r=0;r<o;r++){let s=t+(r-1)*a,c=S(s,i);for(let t=0;t<o;t++){let l=F(s,n+(t-1)*a,i,c);d[(e*o+t)*o+r]=l,l<0&&f++}}}if(f===0||f===d.length)return null;let p=o-1,m=new Int32Array(p*p*p).fill(-1),h=[],g=[],_=/* @__PURE__ */ new Float32Array(8),v=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];for(let e=0;e<p;e++)for(let i=0;i<p;i++)for(let s=0;s<p;s++){let c=0;for(let t=0;t<8;t++){let n=d[((e+(t>>2))*o+i+(t>>1&1))*o+s+(t&1)];_[t]=n,n<0&&(c|=1<<t)}if(c===0||c===255)continue;let l=0,u=0,f=0,y=0;for(let[e,t]of v){if((c>>e&1)==(c>>t&1))continue;let n=_[e]/(_[e]-_[t]);l+=(e&1)+((t&1)-(e&1))*n,u+=(e>>1&1)+((t>>1&1)-(e>>1&1))*n,f+=(e>>2)+((t>>2)-(e>>2))*n,y++}l/=y,u/=y,f/=y,m[(e*p+i)*p+s]=h.length/3,h.push(t+(s-1+l)*a,n+(i-1+u)*a,r+(e-1+f)*a);let b=(_[1]-_[0])*(1-u)*(1-f)+(_[3]-_[2])*u*(1-f)+(_[5]-_[4])*(1-u)*f+(_[7]-_[6])*u*f,x=(_[2]-_[0])*(1-l)*(1-f)+(_[3]-_[1])*l*(1-f)+(_[6]-_[4])*(1-l)*f+(_[7]-_[5])*l*f,S=(_[4]-_[0])*(1-l)*(1-u)+(_[5]-_[1])*l*(1-u)+(_[6]-_[2])*(1-l)*u+(_[7]-_[3])*l*u,C=Math.hypot(b,x,S)||1;g.push(b/C,x/C,S/C)}let y=[],b=[1,o,o*o],x=[1,p,p*p];for(let e=1;e<=i;e++)for(let t=1;t<=i;t++)for(let n=1;n<=i;n++){let r=(e*o+t)*o+n,i=d[r],a=(e*p+t)*p+n;for(let e=0;e<3;e++){let t=d[r+b[e]];if(i<0==t<0)continue;let n=x[(e+1)%3],o=x[(e+2)%3],s=m[a-n-o],c=m[a-o],l=m[a],u=m[a-n];s<0||c<0||l<0||u<0||(i<0?y.push(s,c,l,s,l,u):y.push(s,l,c,s,u,l))}}if(!y.length)return null;let C=h.length/3,w=new Float32Array(C),T=new Float32Array(C);for(let t=0;t<C;t++){let n=h[t*3],r=h[t*3+1],i=h[t*3+2],a=g[t*3],o=g[t*3+1],s=g[t*3+2],c=0;for(let[t,l]of[[1.6,.4],[4.5,.35],[12,.25]]){let u=n+a*t,d=r+o*t+t*.25,f=i+s*t;c+=l*e(F(u,d,f,S(u,f))/(t*.85))}w[t]=e(.12+c*1.05),T[t]=R(n,r,i,a,o,s)}return{position:new Float32Array(h),normal:new Float32Array(g),ao:w,sky:T,index:new Uint32Array(y)}}function B(e,t,n,r,i){let a=0;r[0]=0,i[0]=-1e20,i[1]=1e20;for(let n=1;n<t;n++){let t=(e[n]+n*n-(e[r[a]]+r[a]*r[a]))/(2*n-2*r[a]);for(;t<=i[a];)a--,t=(e[n]+n*n-(e[r[a]]+r[a]*r[a]))/(2*n-2*r[a]);a++,r[a]=n,i[a]=t,i[a+1]=1e20}a=0;for(let o=0;o<t;o++){for(;i[a+1]<o;)a++;n[o]=(o-r[a])*(o-r[a])+e[r[a]]}}function V(e,t,n,r){let i=new Float32Array(t*n);for(let a=0;a<t*n;a++)i[a]=e[a]===r?0:1e12;let a=Math.max(t,n),o=new Float64Array(a),s=new Float64Array(a),c=new Int32Array(a),l=new Float64Array(a+1);for(let e=0;e<t;e++){for(let r=0;r<n;r++)o[r]=i[r*t+e];B(o,n,s,c,l);for(let r=0;r<n;r++)i[r*t+e]=s[r]}for(let e=0;e<n;e++){for(let n=0;n<t;n++)o[n]=i[e*t+n];B(o,t,s,c,l);for(let n=0;n<t;n++)i[e*t+n]=Math.sqrt(s[n])}return i}function H({x0:r,z0:i,cell:a,nx:o,nz:s}){let l=new Uint8Array(o*s),u=new Float32Array(o*s);for(let e=0;e<s;e++){let t=i+(e+.5)*a;for(let n=0;n<o;n++){let i=r+(n+.5)*a,s=S(i,t);if(!(s.d>40&&!(i>80&&i<470&&t<280)&&!(i<-380&&t>40&&t<120))&&F(i,.4,t,s)<0){l[e*o+n]=1;let r=.6;for(let e=2;e<100;e+=3)F(i,e,t,s)<0&&(r=e+1.5);u[e*o+n]=r}}}let d=V(l,o,s,1),p=V(l,o,s,0),m=new Float32Array(o*s*4);for(let g=0;g<s;g++){let s=i+(g+.5)*a;for(let i=0;i<o;i++){let _=r+(i+.5)*a,v=g*o+i,y=l[v]===1,x=y?-(p[v]-.5)*a:(d[v]-.5)*a,S=Math.max(1-n(60,190,Math.hypot((_-275)*.9,s-170)),1-n(60,160,Math.hypot(_+215,s*1.25)),.75*(1-n(50,150,Math.hypot(_-60,s-160)))),C=Math.max(0,x),w=1.2+C*.2+n(45,170,C)*16,T=2.1+C*.016+(c(_*.03,s*.03,3)-.5)*3.4;w=t(w,Math.min(w,Math.max(.8,T)),S),w=Math.min(38,w+(c(_*.012+40,s*.012,4)-.5)*5*n(4,40,C));let E=e((1-n(2,26,C))*.75*(1-b(_,s))+(c(_*.026,s*.026+90,3)-.56)*2.4),D=1-.82*(1-n(55,105,Math.hypot(_+232,(s+12)*1.5))),O=1-n(34,52,Math.hypot(_-f.x,s-f.z)),k=s<46&&_>40&&_<130?1-n(11,19,h(_,s)[0]):0;if(O>0||k>0){let r=1.4+n(2,22,C)*2.6+(c(_*.09,s*.09,3)-.5)*2.6;w=t(w,Math.max(.7,r),Math.max(O,k)),E=t(E,e((c(_*.075,s*.075+7,3)-.55)*4),Math.max(O,k)),D=Math.min(D,1-.86*O,1-.7*k)}m[v*4]=y?u[v]:-Math.max(.6,w),m[v*4+1]=x,m[v*4+2]=E,m[v*4+3]=D}}return m}self.onmessage=e=>{let t=e.data;if(t.type===`coast`){let e=H(t);self.postMessage({id:t.id,data:e},[e.buffer]);return}let n=z(t.x,t.y,t.z,t.n,t.h);n?self.postMessage({id:t.id,mesh:n},[n.position.buffer,n.normal.buffer,n.ao.buffer,n.sky.buffer,n.index.buffer]):self.postMessage({id:t.id,mesh:null})}})();
}
async function restoreTerrain(stage=()=>{}){
  const pack=BOTTLE_ISLAND_PACK;
  if(pack.blob)return;
  const length=5063930,hash='49c3986d167c95401bf672eedc845407edc3c3dc0d37f194dddc52ec0099a32f';
  async function exact(bytes){
    if(bytes?.length!==length || !globalThis.crypto?.subtle)return false;
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')===hash;
  }
  // Storage is optional; a private or stalled IndexedDB must not block startup.
  function cache(value){
    return new Promise(resolve=>{
      const req=indexedDB.open('fw5-terrain',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('sdf');
      req.onblocked=req.onerror=()=>resolve(null);
      req.onsuccess=()=>{
        const db=req.result;
        try{
          const store=db.transaction('sdf',value?'readwrite':'readonly').objectStore('sdf');
          const result=value?store.put(value,hash):store.get(hash);
          result.onsuccess=()=>resolve(result.result);
          result.onerror=()=>resolve(null);
        }catch{resolve(null)}finally{db.close()}
      };
    });
  }
  function install(bytes){pack.bytes=bytes}
  stage('读取 Bottle Sea 海岛地形…');
  const saved=await Promise.race([cache().catch(()=>null),new Promise(r=>setTimeout(()=>r(null),220))]);
  if(await exact(saved)){install(saved);return}
  // Keep accumulated floating point coordinates, matching the author's traversal.
  const active=new Set([2, 3, 4, 5, 19, 20, 21, 22, 23, 36, 37, 38, 39, 40, 54, 55, 56, 57, 72, 73, 74, 75, 90, 91, 92, 93, 94, 108, 109, 110, 111, 112, 113, 114, 126, 127, 128, 129, 130, 131, 132, 136, 137, 144, 145, 146, 147, 148, 149, 150, 153, 154, 155, 156, 157, 162, 163, 165, 166, 167, 168, 171, 172, 173, 174, 175, 180, 181, 184, 185, 186, 187, 189, 190, 191, 192, 193, 198, 199, 200, 201, 202, 204, 205, 208, 209, 210, 211, 217, 218, 219, 220, 221, 222, 223, 235, 236, 237, 238, 239, 240, 254, 255, 256]),jobs=[];
  let id=0;
  for(let x=-490,i=0;x<480;x+=67.2,i++)
    for(let y=-5;y<108;y+=67.2)
      for(let z=-285,k=0;z<285;z+=67.2,k++){
        if(active.has(id++)) jobs.push({id:jobs.length,x,y,z,n:32,h:2.1,key:Math.floor(i/5)+3*Math.floor(k/3)});
      }
  const meshes=new Array(jobs.length);
  let count=0;
  function receive({id,mesh}){
    meshes[id]=mesh;
    if(++count%4===0)stage('生成原版海岛地形 '+count+'/'+jobs.length+'…');
  }
  async function parallel(){
    const url=URL.createObjectURL(new Blob(['('+v5SurfaceNets.toString()+')(self);'],{type:'text/javascript'}));
    const workers=[];
    try{
      let next=0;
      const cores=Math.min(3,Math.max(1,(navigator.hardwareConcurrency||4)-1));
      await Promise.all(Array.from({length:cores},()=>new Promise((resolve,reject)=>{
        const worker=new Worker(url);
        workers.push(worker);
        function send(){if(next<jobs.length)worker.postMessage(jobs[next++]);else resolve()}
        worker.onmessage=e=>{receive(e.data);send()};
        worker.onerror=worker.onmessageerror=e=>{e.preventDefault?.();reject(Error('地形线程无法启动'))};
        send();
      })));
    }finally{for(const worker of workers)worker.terminate();URL.revokeObjectURL(url)}
  }
  try{await parallel()}catch{
    // No blob: workers, e.g. an embedded browser, run the same code in slices.
    const local={postMessage:receive};
    v5SurfaceNets(local);
    count=0;
    for(const job of jobs){local.onmessage({data:job});await new Promise(r=>setTimeout(r,0))}
  }
  const bytes=new Uint8Array(length),ref=[[[1015221716, 22761845932118, 33197261765749], [185879062, 21634578636220, 10280244394134], [4995114, 1255834646, 50452267533], [5138250, 1310253750, 51765299625], [1129152183, 15229699237701, 83821790184701]], [[2241505784, 81465436759350, 105170133850569], [342395980, 30273378399100, 14041846731650], [7034908, 1773057696, 99482268858], [7189980, 1833444900, 101360743050], [2157149477, 40463311985661, 222809220596468]], [[1998485514, 93424474047196, 60567062360459], [329236514, 21215845917450, 11482492825305], [4873141, 1219458845, 48104726003], [5038800, 1284894000, 49780824600], [1058118688, 13991952912328, 75658557459043]], [[699100937, 17792542393389, 14515779152801], [394945287, 14448461206351, 9904900416708], [3339918, 838840616, 22732095877], [3431535, 875041425, 23087367480], [489450305, 4386048019773, 23772374072603]], [[2887831435, 103371601184573, 141347973545497], [553584365, 32762163227613, 25687213437698], [7499760, 1871389300, 113571443838], [6904204, 1698331124, 103552335607], [2494375999, 50362318269675, 275336276556462]], [[2805873834, 129712229827398, 99168306085513], [689030107, 25514847154993, 23938765633471], [5867241, 1468870939, 69456746789], [6059820, 1545254100, 71999751330], [1537222799, 24169480159021, 133852464091749]], [[244601116, 10087995562342, 965602135809], [57883059, 2764716907551, 205006046910], [641464, 161290944, 826245569], [656625, 167439375, 845076375], [16197881, 27510002947, 137905837347]], [[364068938, 18373796876884, 1794195543834], [51046525, 3451868731321, 300905772330], [813897, 206405939, 1311850172], [819825, 209055375, 1317458775], [25314312, 53439008678, 268285717706]]];
  const check=(ok)=>{if(!ok)throw Error('海岛重建与 v5 网格不一致')};
  for(let s=0;s<pack.sectors.length;s++){
    const {verts:v,idx,key,offset}=pack.sectors[s];
    const pos=new Uint16Array(bytes.buffer,offset,3*v);
    const norm=new Int16Array(bytes.buffer,offset+6*v,3*v);
    const ao=new Uint8Array(bytes.buffer,offset+12*v,v);
    const sky=new Uint8Array(bytes.buffer,offset+13*v,v);
    // The v5 format doesn't align every index block to four bytes.
    const inds=new Uint32Array(idx);
    let b=0,d=0;
    for(const j of jobs){
      if(j.key!==key)continue;
      const mesh=meshes[j.id];
      check(mesh && mesh.position.length===3*mesh.ao.length && mesh.normal.length===mesh.position.length && mesh.sky.length===mesh.ao.length);
      for(let i=0;i<mesh.position.length;i++){
        const k=i%3,lo=pack.bboxMin[k];
        const q=Math.round((mesh.position[i]-lo)/(pack.bboxMax[k]-lo)*65535);
        const n=Math.round(mesh.normal[i]*32767);
        check(q>=0&&q<=65535&&n>=-32767&&n<=32767);
        pos[3*b+i]=q;norm[3*b+i]=n;
      }
      for(let i=0;i<mesh.ao.length;i++){
        const a=Math.round(mesh.ao[i]*255),u=Math.round(mesh.sky[i]*255);
        check(a>=0&&a<=255&&u>=0&&u<=255);
        ao[b+i]=a;sky[b+i]=u;
      }
      for(const n of mesh.index){check(n>=0&&n<mesh.ao.length);inds[d++]=n+b}
      b+=mesh.ao.length;
      meshes[j.id]=null;
    }
    check(b===v&&d===idx);
    bytes.set(new Uint8Array(inds.buffer),offset+14*v);
    [pos,norm,ao,sky,inds].forEach((arr,k)=>{
      let sum=0,square=0,weighted=0;
      for(let i=0;i<arr.length;i++){const a=arr[i];sum+=a;square+=a*a;weighted+=i*a}
      const [a,b,c]=ref[s][k],eps=k===4?0:3;
      check(Math.abs(sum-a)<=eps && Math.abs(square-b)<=eps*131071 && Math.abs(weighted-c)<=eps*arr.length);
    });
  }
  if(await exact(bytes))cache(bytes).catch(()=>{});
  else if(globalThis.crypto?.subtle)console.warn('海岛属性存在平台舍入差异，未缓存。');
  install(bytes);
}


// ============================================================================
// host-island.js — [HOST GLUE / 原版移植] Bottle Sea SDF 岛屿 (模块 10)
//
// 来源: StarKnightt/bottle-sea (MIT) src/world/{island,places,terrain,
//       terrain-worker,rock}.js + src/core/{math,noise}.js +
//       src/sky/lib.js + src/reveal/shape.js。
// 几何: 构建期由原版 meshChunk() surface-nets 本体生成 (tools/
//       pack-bottle-island.mjs, 原版 low 档 voxel 2.1), 本文件只解码。
// 材质: rock.js 的 rockShade WGSL 逐式译为 GLSL (公式/常量/阈值/采样
//       一一对应), sky/lib.js 的 atmos/aerial 同法译入; 着色器全程在
//       「岛本地坐标」运行 (wp = 原版世界坐标), 因此岩层/城镇土/瀑布
//       浸润/泻湖沙滩/洞穴光源位置等以原版坐标写死的公式全部原样成立,
//       宿主只把相机位置换算进岛本地系 (uCamLocal)。
// 噪声纹理: noise3D 为原版 makeNoise3D CPU 生成代码逐字 (rng 改名
//       bottleRng 防命名冲突); noise2D 为原版 gen2D WGSL 生成着色器
//       逐式译 GLSL 后在宿主跑一遍全屏 pass (原版 low 档 512)。
// 胶水登记见 FUSION.md G38 起: 放置变换 (scale 0.25 / offset z-150)、
//       光照输入映射 (TOD -> bottle U 接口)、阴影采样换宿主单一真值源、
//       bottleOutside 以原版开海状态 clip=60 中性化 (恒不 discard)。
// ============================================================================

// [GLUE G23 pattern] The NSO three-bundle declares Data3DTexture as a
// top-level class but omits it from its trimmed THREE namespace; the
// original makeNoise3D constructs THREE.Data3DTexture — re-attach it.
Object.assign(THREE, { Data3DTexture });

const BOTTLE_ISLAND_SCALE = 0.25;
const BOTTLE_ISLAND_OFFSET = new THREE.Vector3(0, 0, -150);

// ---- bottle core/math.js rng (verbatim, renamed: host already has rng
// ---- shaped names from other modules; body unchanged) -------------------
function bottleRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let v = Math.imul(s ^ (s >>> 15), s | 1);
    v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- bottle core/noise.js makeNoise3D (verbatim body; only the final
// ---- texture construction is host-side because the bundle's THREE
// ---- namespace is the same class the original uses) ---------------------
function makeBottleNoise3D(size = 64) {
  const r = bottleRng(91);
  const lattice = new Float32Array(32 * 32 * 32 * 3);
  for (let i = 0; i < lattice.length; i++) lattice[i] = r();
  const wrap = (i, p) => ((i % p) + p) % p;
  const idx = (x, y, z, p, c) => ((wrap(z, p) * 32 + wrap(y, p)) * 32 + wrap(x, p)) * 3 + c;

  const value = (x, y, z, p) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    let u = x - xi, v = y - yi, w = z - zi;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
    const g = (a, b, c) => lattice[idx(xi + a, yi + b, zi + c, p, 0)];
    const x1 = g(0, 0, 0) + (g(1, 0, 0) - g(0, 0, 0)) * u;
    const x2 = g(0, 1, 0) + (g(1, 1, 0) - g(0, 1, 0)) * u;
    const x3 = g(0, 0, 1) + (g(1, 0, 1) - g(0, 0, 1)) * u;
    const x4 = g(0, 1, 1) + (g(1, 1, 1) - g(0, 1, 1)) * u;
    const y1 = x1 + (x2 - x1) * v, y2 = x3 + (x4 - x3) * v;
    return y1 + (y2 - y1) * w;
  };

  const worley = (x, y, z, p) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    let best = 9;
    for (let c = -1; c <= 1; c++) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const k = idx(xi + a, yi + b, zi + c, p, 0);
      const dx = xi + a + lattice[k] - x, dy = yi + b + lattice[k + 1] - y, dz = zi + c + lattice[k + 2] - z;
      const d = dx * dx + dy * dy + dz * dz;
      if (d < best) best = d;
    }
    return 1 - Math.min(1, Math.sqrt(best));
  };

  const data = new Uint8Array(size * size * size * 4);
  let o = 0;
  for (let z = 0; z < size; z++) {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size, w = z / size;
        const fbm = value(u * 4, v * 4, w * 4, 4) * 0.55 + value(u * 8, v * 8, w * 8, 8) * 0.3
          + value(u * 16, v * 16, w * 16, 16) * 0.15;
        const w1 = worley(u * 4, v * 4, w * 4, 4), w2 = worley(u * 8, v * 8, w * 8, 8), w3 = worley(u * 16, v * 16, w * 16, 16);
        const wf = w1 * 0.6 + w2 * 0.28 + w3 * 0.12;
        const billow = Math.max(0, Math.min(1, (fbm - (1 - wf) * 0.75) / (1 - (1 - wf) * 0.75) * 1.25));
        const fine = value(u * 16 + 3.7, v * 16 + 1.1, w * 16 + 9.3, 16) * 0.6 + value(u * 32, v * 32, w * 32, 32) * 0.4;
        data[o++] = billow * 255;
        data[o++] = (w2 * 0.6 + w3 * 0.4) * 255;
        data[o++] = fbm * 255;
        data[o++] = fine * 255;
      }
    }
  }
  const t = new THREE.Data3DTexture(data, size, size, size);
  t.format = THREE.RGBAFormat;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

// ---- bottle core/noise.js gen2D WGSL, translated formula-for-formula ---
const BOTTLE_NOISE2_GEN_GLSL = /* glsl */`
vec2 phash(vec2 c, float per) {
  vec2 w = c - floor(c / per) * per;
  vec3 q = fract(vec3(w.x, w.y, w.x) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
float pvalue(vec2 uv, float per) {
  vec2 p = uv * per;
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = phash(i, per).x;
  float b = phash(i + vec2(1.0, 0.0), per).x;
  float c = phash(i + vec2(0.0, 1.0), per).x;
  float d = phash(i + vec2(1.0, 1.0), per).x;
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float pfbm(vec2 uv, float per, int oct) {
  float s = 0.0;
  float a = 0.5;
  float f = per;
  float n = 0.0;
  for (int i = 0; i < 8; i++) {
    if (i >= oct) break;
    s += a * pvalue(uv, f);
    n += a;
    a *= 0.55;
    f *= 2.0;
  }
  return s / n;
}
float pridge(vec2 uv, float per, int oct) {
  float s = 0.0;
  float a = 0.5;
  float f = per;
  float n = 0.0;
  for (int i = 0; i < 8; i++) {
    if (i >= oct) break;
    float v = 1.0 - abs(pvalue(uv, f) * 2.0 - 1.0);
    s += a * v * v;
    n += a;
    a *= 0.55;
    f *= 2.0;
  }
  return s / n;
}
float pworley(vec2 uv, float per) {
  vec2 p = uv * per + vec2(pvalue(uv, per * 2.0), pvalue(uv + vec2(0.5), per * 2.0)) * 0.7;
  vec2 i = floor(p);
  float f1 = 9.0;
  float f2 = 9.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 c = i + vec2(float(x), float(y));
      float d = length(c + phash(c, per) - p);
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) { f2 = d; }
    }
  }
  return clamp(f2 - f1, 0.0, 1.0);
}
vec4 noise2Gen(vec2 p, float size) {
  vec2 uv = p / size;
  float r = pfbm(uv, 6.0, 6);
  float g = pridge(uv + vec2(0.19, 0.53), 5.0, 5);
  float b = pworley(uv, 22.0);
  float a = pfbm(uv + vec2(0.37, 0.11), 40.0, 4);
  return vec4(r, g, b, a);
}
`;

function makeBottleNoise2D(renderer, size = 512) {
  // Original makeTarget: UnsignedByte, mips, RepeatWrapping, aniso 8.
  const rt = new THREE.WebGLRenderTarget(size, size, {
    type: THREE.UnsignedByteType, format: THREE.RGBAFormat,
    minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
    generateMipmaps: true, depthBuffer: false, stencilBuffer: false,
  });
  rt.texture.wrapS = rt.texture.wrapT = THREE.RepeatWrapping;
  rt.texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mat = new THREE.ShaderMaterial({
    uniforms: { u_size: { value: size } },
    depthTest: false, depthWrite: false,
    vertexShader: `void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: BOTTLE_NOISE2_GEN_GLSL + /* glsl */`
      uniform float u_size;
      void main() { gl_FragColor = noise2Gen(gl_FragCoord.xy - 0.5, u_size); }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  scene.add(quad);
  const old = renderer.getRenderTarget();
  const oldTone = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setRenderTarget(rt);
  renderer.render(scene, cam);
  renderer.setRenderTarget(old);
  renderer.toneMapping = oldTone;
  return rt.texture;
}

// ---- sky/lib.js atmos/aerial + reveal/shape.js bottleLib + rock.js
// ---- rockShade, WGSL -> GLSL formula-for-formula. Only two seams differ
// ---- from the original text, both registered glue (FUSION.md G41/G42):
// ---- (1) sunShadow(...) is replaced by the host's single shadow truth
// ----     source pbrEvaluateSunShadow sampled at the world position;
// ---- (2) clip is fed the original open-sea value 60, at which
// ----     bottleOutside() is identically false (no bottle in this world).
const BOTTLE_ROCK_GLSL = /* glsl */`
uniform sampler2D u_bottleNoise2D;
uniform sampler3D u_bottleNoise3D;
uniform vec3 u_camLocal;
uniform float u_bottleTime;
uniform sampler2D u_shadowMap; uniform mat4 u_shadowMatrix; uniform float u_shadowEnabled;
varying vec3 vLocal; varying vec3 vWorld; varying vec3 vNrm;
varying float vAo; varying float vSkyVis;

vec3 bottleAtmos(vec3 d, vec3 sun, vec3 zen, vec3 hor, vec3 glow) {
  float h = clamp(d.y, 0.0, 1.0);
  float t = pow(1.0 - h, 4.2);
  vec3 col = mix(zen, hor, t);
  float mu = max(dot(d, sun), 0.0);
  float side = max(dot(normalize(d.xz + vec2(1e-5, 0.0)), normalize(sun.xz + vec2(1e-5, 0.0))), 0.0);
  col = mix(col, col * vec3(0.84, 0.91, 1.04), (1.0 - side) * 0.6);
  col += glow * (pow(mu, 6.0) * 0.14 + pow(mu, 48.0) * 0.4 + pow(mu, 600.0) * 1.7);
  col += glow * pow(side, 5.0) * t * t * 0.3;
  return col;
}
vec3 bottleAerial(vec3 col, vec3 cam, vec3 wp, vec3 sun, vec3 zen, vec3 hor, vec3 glow, float fog) {
  vec3 v = wp - cam;
  float dist = length(v);
  vec3 d = v / max(dist, 1e-3);
  float H = 120.0;
  float h0 = max(cam.y, 0.0);
  float h1 = max(wp.y, 0.0);
  float avg = exp(-h0 / H);
  if (abs(h1 - h0) > 0.5) { avg = H * (exp(-h0 / H) - exp(-h1 / H)) / (h1 - h0); }
  float f = 1.0 - exp(-dist * fog * avg);
  vec3 hd = normalize(vec3(d.x, max(d.y, 0.0) * 0.4 + 0.03, d.z));
  vec3 haze = bottleAtmos(hd, sun, zen, hor, glow * 0.75);
  return mix(col, haze, f);
}
float sdBox2r(vec2 q, vec2 b, float rad) {
  vec2 d = abs(q) - b + rad;
  return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - rad;
}
float sminB(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
float bottleSDF(vec3 p) {
  float a = p.x;
  float r = length(vec2(p.y - 100.0, p.z));
  float body = sdBox2r(vec2(a + 130.0, r), vec2(625.0, 322.0), 105.0);
  float neck = sdBox2r(vec2(a - 640.0, r), vec2(262.0, 88.0), 14.0);
  float d = sminB(body, neck, 170.0);
  float lip = sdBox2r(vec2(a - 902.0, r), vec2(20.0, 103.0), 15.0);
  d = sminB(d, lip, 10.0);
  return d;
}
bool bottleOutside(vec3 p, float k) {
  if (k > 40.0) { return false; }
  vec3 c = vec3(-110.0, 100.0, 0.0);
  vec3 q = c + (p - c) / k;
  return bottleSDF(q) > -13.0;
}

vec4 rockShade(vec3 wp, vec3 nrm, float ao, float vis, vec3 cam,
  vec3 sun, vec3 sunCol, vec3 zen, vec3 hor, vec3 glow, float fog, vec3 skyAmb, vec3 gndAmb,
  float time, float clip) {

  vec3 n0 = normalize(nrm);
  vec3 w = pow(abs(n0), vec3(4.0));
  w /= (w.x + w.y + w.z);
  vec3 toEye = cam - wp;
  float dist = length(toEye);
  vec3 V = toEye / dist;

  vec4 tx = texture2D(u_bottleNoise2D, wp.zy * 0.037);
  vec4 ty = texture2D(u_bottleNoise2D, wp.xz * 0.037);
  vec4 tz = texture2D(u_bottleNoise2D, wp.xy * 0.037);
  vec4 big = tx * w.x + ty * w.y + tz * w.z;
  vec4 fx = texture2D(u_bottleNoise2D, wp.zy * vec2(0.17, 0.23));
  vec4 fy = texture2D(u_bottleNoise2D, wp.xz * 0.19);
  vec4 fz = texture2D(u_bottleNoise2D, wp.xy * vec2(0.17, 0.23));
  vec4 fine = fx * w.x + fy * w.y + fz * w.z;
  float side = w.x / (w.x + w.z + 1e-4);
  vec4 streak = mix(texture2D(u_bottleNoise2D, vec2(wp.x * 0.052, wp.y * 0.0065)), texture2D(u_bottleNoise2D, vec2(wp.z * 0.052, wp.y * 0.0065)), side);

  float e = 0.012;
  vec3 q = wp * vec3(0.062, 0.1, 0.062);
  float h0 = texture(u_bottleNoise3D, q).g;
  vec3 g1 = vec3(texture(u_bottleNoise3D, q + vec3(e, 0.0, 0.0)).g - h0,
                 texture(u_bottleNoise3D, q + vec3(0.0, e, 0.0)).g - h0,
                 texture(u_bottleNoise3D, q + vec3(0.0, 0.0, e)).g - h0);
  vec3 q2 = wp * vec3(0.27, 0.36, 0.27);
  float k0 = texture(u_bottleNoise3D, q2).g;
  vec3 g2 = vec3(texture(u_bottleNoise3D, q2 + vec3(e, 0.0, 0.0)).g - k0,
                 texture(u_bottleNoise3D, q2 + vec3(0.0, e, 0.0)).g - k0,
                 texture(u_bottleNoise3D, q2 + vec3(0.0, 0.0, e)).g - k0);
  float bumpFade = 1.0 - smoothstep(140.0, 600.0, dist);
  vec3 n = normalize(n0 - (g1 * 4.2 + g2 * 3.0 * bumpFade) * (1.0 + (1.0 - vis) * 0.9));

  if (bottleOutside(wp, clip)) { discard; }

  float ys = wp.y + (big.r - 0.5) * 7.0 + (wp.x + wp.z) * 0.012;
  float bedA = textureLod(u_bottleNoise2D, vec2(0.31, ys * 0.019), 0.0).r;
  float bedB = textureLod(u_bottleNoise2D, vec2(0.67, ys * 0.047), 0.0).r;
  vec3 col = mix(vec3(0.6, 0.43, 0.23), vec3(0.52, 0.28, 0.105), smoothstep(0.44, 0.58, bedA));
  col = mix(col, vec3(0.74, 0.62, 0.43), smoothstep(0.52, 0.66, bedB));
  col = mix(col, vec3(0.34, 0.27, 0.19), smoothstep(0.62, 0.74, big.r) * 0.75);
  col = mix(col, vec3(0.42, 0.16, 0.05), smoothstep(0.55, 0.78, streak.r) * 0.62);
  col *= 1.0 - smoothstep(0.52, 0.74, streak.g) * 0.38;
  float seam = abs(fract(ys / 2.7 + fine.r * 0.35) - 0.5);
  col *= 1.0 - (1.0 - smoothstep(0.015, 0.075, seam)) * 0.34 * (1.0 - w.y) * (0.3 + 0.7 * vis);
  col *= 1.0 - (1.0 - smoothstep(0.0, 0.17, big.b)) * 0.13 * smoothstep(0.52, 0.7, big.a) * vis * vis;
  float pit = textureLod(u_bottleNoise3D, wp * vec3(0.19, 0.31, 0.19), 0.0).r;
  col *= 0.8 + 0.34 * smoothstep(0.2, 0.75, pit);
  col *= 0.74 + 0.52 * fine.r;
  col *= 0.85 + 0.3 * fine.a;

  float flatV = smoothstep(0.55, 0.82, n0.y + (fine.r - 0.5) * 0.35) * smoothstep(4.5, 9.0, wp.y);
  float patchy = textureLod(u_bottleNoise2D, wp.xz * 0.013, 0.0).r + (fine.a - 0.5) * 0.4;
  vec3 plant = mix(vec3(0.2, 0.19, 0.055), vec3(0.07, 0.11, 0.024), smoothstep(0.4, 0.52, patchy));
  plant = mix(plant, vec3(0.022, 0.044, 0.01), smoothstep(0.52, 0.62, patchy + (fine.b - 0.3) * 0.18));
  plant = mix(plant, vec3(0.44, 0.34, 0.17), smoothstep(0.7, 0.8, big.a) * 0.65);
  plant *= 0.62 + 0.76 * fine.a;
  col = mix(col, plant, flatV * (1.0 - smoothstep(0.7, 0.82, big.g) * 0.7));
  float town = smoothstep(-360.0, -318.0, wp.x) * (1.0 - smoothstep(-96.0, -66.0, wp.x)) * smoothstep(-175.0, -135.0, wp.z) * (1.0 - smoothstep(20.0, 40.0, wp.z));
  if (town > 0.001) {
    vec4 yard = textureLod(u_bottleNoise2D, wp.xz * 0.061, 0.0);
    vec3 soil = mix(vec3(0.2, 0.145, 0.085), vec3(0.33, 0.27, 0.18), smoothstep(0.45, 0.62, yard.r));
    soil = mix(soil, vec3(0.07, 0.1, 0.022), smoothstep(0.5, 0.62, yard.g + (fine.a - 0.5) * 0.4));
    soil *= 0.6 + 0.8 * fine.a;
    col = mix(col, soil, town * smoothstep(0.55, 0.8, n0.y) * smoothstep(1.0, 1.8, wp.y));
  }

  float fx0 = (wp.x - 149.0 + (big.r - 0.5) * 9.0) / 11.5;
  float soaked = exp(-fx0 * fx0 * fx0 * fx0) * smoothstep(16.0, 24.0, wp.z) * (1.0 - smoothstep(60.0, 66.0, wp.y));
  if (soaked > 0.003) {
    vec3 moss = mix(vec3(0.012, 0.026, 0.005), vec3(0.07, 0.1, 0.016), fine.a * fine.r * 1.7);
    float behind = exp(-pow(abs(wp.x - 149.0) / 6.5, 4.0));
    col = mix(col, col * vec3(0.3, 0.28, 0.25) * (1.0 - 0.42 * behind), soaked);
    float tuft = textureLod(u_bottleNoise3D, wp * vec3(0.23, 0.31, 0.23), 0.0).g;
    col = mix(col, moss, soaked * smoothstep(0.5, 0.66, big.g * 0.35 + fine.r * 0.4 + tuft * 0.35 + n0.y * 0.35) * 0.9);
  }
  float sandy = (1.0 - smoothstep(18.0, 26.0, length((wp.xz - vec2(55.0, -66.0)) * vec2(1.0, 1.5)))) * (1.0 - smoothstep(2.2, 3.2, wp.y)) * smoothstep(0.35, 0.7, n0.y);
  if (sandy > 0.003) {
    vec3 sand = vec3(0.82, 0.68, 0.46) * (0.82 + 0.34 * fine.a) * (0.9 + 0.2 * big.r);
    sand *= mix(0.62, 1.0, smoothstep(0.15, 0.7, wp.y));
    col = mix(col, sand, sandy);
    n = normalize(mix(n, n0, sandy * 0.75));
  }

  float tide = 1.7 + (big.r - 0.5) * 2.4 + sin(time * 1.4 + wp.x * 0.11 + wp.z * 0.07) * 0.45;
  float wet = 1.0 - smoothstep(tide - 0.5, tide + 0.5, wp.y);
  col = mix(col, col * vec3(0.27, 0.26, 0.24), wet);
  col = mix(col, vec3(0.035, 0.042, 0.012), (1.0 - smoothstep(0.35, 1.15, wp.y)) * 0.75 * (1.0 - sandy));

  float lit = max(dot(n, sun), 0.0);
  lit *= smoothstep(-0.12, 0.2, dot(n0, sun));
  // [GLUE G41] original: sunShadow(wp + n0 * 0.9, smat, smap, sh, 1.6) with
  // the bottle's own shadow map. Host: the single RockShadowPass truth
  // source every other module samples, at the world position (the 0.9 m
  // normal offset is island-local, scaled to world metres here).
  float shadow = pbrEvaluateSunShadow(u_shadowMap, u_shadowMatrix, u_shadowEnabled,
    vWorld + n0 * (0.9 * ${BOTTLE_ISLAND_SCALE}), vec3(0.0), gl_FragCoord.xy);
  float hemi = n.y * 0.5 + 0.5;
  vec3 amb = mix(gndAmb * 0.85, skyAmb, hemi) * (0.22 + 0.78 * ao);
  amb += vec3(0.02, 0.13, 0.13) * sunCol * 0.22 * (1.0 - hemi) * (1.0 - smoothstep(1.0, 22.0, wp.y));
  amb += vec3(0.17, 0.1, 0.045) * sunCol * 0.2 * (1.0 - abs(n.y)) * ao;
  amb *= mix(0.1, 1.0, vis);
  if (vis < 0.995) {
    vec3 a1 = vec3(105.0, 7.0, 38.0) - wp;
    vec3 a2 = vec3(62.0, 20.0, -33.0) - wp;
    float l1 = pow(max(dot(n, normalize(a1)), 0.0), 1.4) / (1.0 + dot(a1, a1) / 420.0);
    float l2 = pow(max(dot(n, normalize(a2)), 0.0), 1.4) / (1.0 + dot(a2, a2) / 520.0);
    vec3 cave = vec3(0.62, 0.72, 0.74) * l1 * 1.15 + vec3(1.05, 0.8, 0.52) * l2 * 1.3;
    cave += vec3(0.095, 0.058, 0.032);
    cave += vec3(0.02, 0.1, 0.095) * (1.0 - smoothstep(0.5, 7.0, wp.y)) * (1.0 - n.y * 0.5);
    amb += cave * (1.0 - vis) * (0.15 + 0.85 * ao * ao);
    col *= 1.0 - smoothstep(0.5, 0.72, streak.g) * 0.4 * (1.0 - vis);
  }
  vec3 outCol = col * (sunCol * lit * shadow * 0.93 + amb * 0.92);
  if (vis < 0.97) {
    float u1 = textureLod(u_bottleNoise2D, vec2(wp.x + wp.z, wp.y * 2.2) * 0.045 + vec2(time * 0.031, -time * 0.047), 0.0).b;
    float u2 = textureLod(u_bottleNoise2D, vec2(wp.z - wp.x, wp.y * 2.2) * 0.038 + vec2(-time * 0.027, -time * 0.036), 0.0).b;
    float net = pow(1.0 - clamp(min(u1, u2) * 2.4, 0.0, 1.0), 2.0) * smoothstep(0.3, 0.75, big.a);
    float low = max(wp.y, 0.0);
    outCol += (col + 0.1) * vec3(0.1, 0.5, 0.48) * (0.16 * exp(-low / 5.0) + net * 0.17 * exp(-low / 2.8)) * (1.0 - vis);
  }
  vec3 H = normalize(V + sun);
  outCol += sunCol * pow(max(dot(n, H), 0.0), 60.0) * wet * shadow * 0.22;
  float lap = sin(time * 1.9 + wp.x * 0.23 - wp.z * 0.19) * 0.4 + sin(time * 3.1 + wp.z * 0.41) * 0.2;
  float wash = 1.0 - smoothstep(0.1, 0.95, wp.y - lap - (fine.r - 0.5) * 1.3);
  float froth = textureLod(u_bottleNoise3D, wp * 0.33 + vec3(0.0, time * 0.21, 0.0), 0.0).r;
  float still = max(1.0 - smoothstep(34.0, 48.0, distance(wp.xz, vec2(48.0, -40.0))), 1.0 - vis);
  outCol = mix(outCol, vec3(0.85, 0.89, 0.9) * (sunCol * 0.2 * (0.3 + 0.7 * shadow) + skyAmb * 0.7),
            wash * smoothstep(0.22, 0.75, froth) * 0.85 * (1.0 - 0.85 * still));

  outCol = bottleAerial(outCol, cam, wp, sun, zen, hor, glow, fog);
  return vec4(outCol, 2.0 + log(max(dist, 1.0)));
}
`;

function buildBottleIsland(renderer, shadowUniforms) {
  const pack = BOTTLE_ISLAND_PACK;
  const bytes=pack.bytes;
  pack.bytes=null;
  const [mnx, mny, mnz] = pack.bboxMin;
  const [mxx, mxy, mxz] = pack.bboxMax;

  const noise2D = makeBottleNoise2D(renderer, 512);
  const noise3D = makeBottleNoise3D(64);

  const uniforms = atmoUniformsGLSL({
    u_bottleNoise2D: { value: noise2D },
    u_bottleNoise3D: { value: noise3D },
    u_camLocal: { value: new THREE.Vector3() },
    u_bottleTime: { value: 0 },
    u_shadowMap: shadowUniforms.u_shadowMap,
    u_shadowMatrix: shadowUniforms.u_shadowMatrix,
    u_shadowEnabled: shadowUniforms.u_shadowEnabled,
  });
  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide, // rockMaterial original
    vertexShader: /* glsl */`
      attribute float ao; attribute float sky;
      varying vec3 vLocal; varying vec3 vWorld; varying vec3 vNrm;
      varying float vAo; varying float vSkyVis;
      void main() {
        vLocal = position;
        vNrm = normal;
        vAo = ao; vSkyVis = sky;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    // [GLUE G40] bottle U-interface inputs mapped from the host TOD track:
    // sun = lightDir (host convention, elevation floored at 1.8 deg),
    // sunCol = sunColor*sunIntensity*0.72 (0.72 = bottle DAY sun
    // luminance 3.9-ish vs host t=0 product, keeps rock in its original
    // brightness range while hue tracks TOD), zen/hor/glow from ATMO
    // zenith/horizonAway/glow*glowStrength, fog = ATMO fogDensity
    // (same magnitude as bottle fog 0.00022), skyAmb/gndAmb =
    // hemiSky/hemiGround * hemiIntensity. clip = 60 (original open-sea
    // state; bottleOutside identically false — G42).
    fragmentShader: ATMO_GLSL_COMMON + PBR_SUN_SHADOW_GLSL + BOTTLE_ROCK_GLSL + /* glsl */`
      void main() {
        vec3 sunCol = u_sunColor * u_sunIntensity * 0.72;
        vec4 c = rockShade(vLocal, vNrm, vAo, vSkyVis, u_camLocal,
          normalize(u_lightDir), sunCol, u_zenith, u_horizonAway,
          u_glow * u_glowStrength, u_fogDensity,
          u_hemiSky * u_hemiIntensity, u_hemiGround * u_hemiIntensity,
          u_bottleTime, 60.0);
        gl_FragColor = vec4(c.rgb, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

  const group = new THREE.Group();
  const casterPos = [];
  const casterIdx = [];
  let casterVertBase = 0;
  for (const s of pack.sectors) {
    let off = s.offset;
    const take = (Type, count) => {
      const byteLen = count * Type.BYTES_PER_ELEMENT;
      const copy = new Uint8Array(byteLen);
      copy.set(bytes.subarray(off, off + byteLen));
      off += byteLen;
      return new Type(copy.buffer);
    };
    const posQ = take(Uint16Array, s.verts * 3);
    const nrmQ = take(Int16Array, s.verts * 3);
    const aoQ = take(Uint8Array, s.verts);
    const skyQ = take(Uint8Array, s.verts);
    const idx = take(Uint32Array, s.idx);
    const pos = new Float32Array(s.verts * 3);
    const nrm = new Float32Array(s.verts * 3);
    const ao = new Float32Array(s.verts);
    const sky = new Float32Array(s.verts);
    for (let i = 0; i < s.verts; i++) {
      pos[i * 3] = mnx + posQ[i * 3] / 65535 * (mxx - mnx);
      pos[i * 3 + 1] = mny + posQ[i * 3 + 1] / 65535 * (mxy - mny);
      pos[i * 3 + 2] = mnz + posQ[i * 3 + 2] / 65535 * (mxz - mnz);
      nrm[i * 3] = nrmQ[i * 3] / 32767;
      nrm[i * 3 + 1] = nrmQ[i * 3 + 1] / 32767;
      nrm[i * 3 + 2] = nrmQ[i * 3 + 2] / 32767;
      ao[i] = aoQ[i] / 255;
      sky[i] = skyQ[i] / 255;
      casterPos.push(
        pos[i * 3] * BOTTLE_ISLAND_SCALE + BOTTLE_ISLAND_OFFSET.x,
        pos[i * 3 + 1] * BOTTLE_ISLAND_SCALE + BOTTLE_ISLAND_OFFSET.y,
        pos[i * 3 + 2] * BOTTLE_ISLAND_SCALE + BOTTLE_ISLAND_OFFSET.z);
    }
    for (let i = 0; i < idx.length; i++) casterIdx.push(idx[i] + casterVertBase);
    casterVertBase += s.verts;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    g.setAttribute('ao', new THREE.BufferAttribute(ao, 1));
    g.setAttribute('sky', new THREE.BufferAttribute(sky, 1));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, material);
    mesh.scale.setScalar(BOTTLE_ISLAND_SCALE);
    mesh.position.copy(BOTTLE_ISLAND_OFFSET);
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    group.add(mesh);
  }

  // Shadow caster in world space. The island is static: wind attributes
  // are encoded so both G37 wind branches displace by exactly zero
  // (aCast1.w = -1 selects the Golden Line branch, whose push/shiver
  // both multiply by zeroed aCast0.w / aCast1.y).
  const caster=new THREE.BufferGeometry();
  caster.setAttribute('position',new THREE.BufferAttribute(new Float32Array(casterPos),3));
  caster.setIndex(new THREE.BufferAttribute(new Uint32Array(casterIdx),1));
  return {
    group, material, caster,
    tris: pack.tris, verts: pack.verts, sectors: pack.sectors.length,
    update(camera, time) {
      uniforms.u_camLocal.value.set(
        (camera.position.x - BOTTLE_ISLAND_OFFSET.x) / BOTTLE_ISLAND_SCALE,
        (camera.position.y - BOTTLE_ISLAND_OFFSET.y) / BOTTLE_ISLAND_SCALE,
        (camera.position.z - BOTTLE_ISLAND_OFFSET.z) / BOTTLE_ISLAND_SCALE);
      uniforms.u_bottleTime.value = time;
    },
  };
}

// ============================================================================
// host-main.js — [HOST GLUE] 融合世界宿主: 渲染器/相机/主循环/装配/界面。
// 装配顺序与逐帧推进仿照 NSO 原版 demo.js 的 boot/seek/animate 编排
// (波浪 bracket、泡沫分片、swash 步进的节律都按原版), 但 demo.js 本体
// 不进场: 与岩石/PINN/音频/水下/影院后期相关的编排被裁掉, 逐项登记
// 在 FUSION.md。宿主自有部分只有: 相机与轨道控制、UI、把 Golden Line
// 的时间轨道接到 NSO 的 sunDirection/skyTop/skyHorizon/uNightMix 输入
// (原版这些输入来自 NSO 自带 SkyCloudEnv; 融合世界的天空是 Golden
// Line 的, 这正是融合点), 以及渲染器曝光跟随 TOD。
// ============================================================================

// --- globals the verbatim NSO demo.js extracts expect -----------------------
let ocean, bathymetry, foamField, long, short, chop;
let longPrevious = null, previousGradient = 0;
let phase = 0, sampleTime = 0, lastShortWavePhase = -1, lastChopWavePhase = -1;
let foamSliceIdx = 0, foamSliceAccumDt = 0;
const requestedChop = 2.24;
// demo.js:1440 (orchestrator constant, outside the verbatim extract range;
// value copied unchanged, used by the host's copy of the demo frame cadence)
const FOAM_STEP_PERIOD = 0.10;
function shoreBed(x, z) { return shoreBedWithOffshoreSlope(x, z); }

const FW = {
  ready: false, todAuto: false, todT: 0.08, lastEnvT: -1, lastShadowT: -1,
  view: 'panorama', stats: { fps: 0, calls: 0, tris: 0 },
};

const LIFE_VIEWS=['catwalk','burrow','duckling','meadow','flight','mill','pasture','chapel','gulls',...Object.keys(HABITATS)];
const VIEWS = {
  ...LAND_VIEWS,
  flight: {},overland: {}, ...TRAILHEADS,
  ...Object.fromEntries(Object.entries(HABITATS).map(([name,site])=>[name,animalView(site)])),
  mill: {pos:[49,5.5,60],tgt:[34,5.8,37]},
  pasture: {pos:[40.6,2.56,49.7],tgt:[38.4,1.99,46.2]},
  chapel: {pos:[-17.8,3.5,52],tgt:[-28,4.8,34]},
  gulls: {pos:[11,5.48,1.35],tgt:[10,4.82,-3.35]},
  port: {pos: [-63,8,-120],tgt:[-50,4,-163]},
  beacon: {pos: [-26,11,-97],tgt:[-4.5,10,-123]},
  west: {pos:[-278,17,-245],tgt:[-375,9,-318]},
  east: {pos:[752,17,-358],tgt:[875,6,-381]},
  far: {pos:[-179,24,-2013],tgt:[-118,6,-2129]},
  over: {pos:[-39,143,-180],tgt:[120,12,-525]},
  panorama: { pos: [58, 9.5, -74], tgt: [-6, 2.0, 34] },
  tide: {pos:[12,1.62,19.55],tgt:[16.6,.04,15.7]},
  shore: { pos: [17, 2.1, -16], tgt: [-8, 0.6, 18] },
  grass: { pos: [7.5, 1.7, 21], tgt: [-2, 0.9, 37] },
  sky: { pos: [0, 2.6, 26], tgt: [26, 26, 62] },
  grove: { pos: [-16, 3.4, 50], tgt: [8, 3.5, 76] },
  island: { pos: [34, 7, -52], tgt: [6, 7, -150] },
  cave: { pos: [28.5, 2.2, -128], tgt: [15, 2.5, -160] },
};

function makeOrbit(camera, canvas) {
  // Spherical coords kept as plain numbers: the NSO three-bundle is trimmed
  // and does not export THREE.Spherical. Convention matches three's
  // Spherical (x = r·sinφ·sinθ, y = r·cosφ, z = r·sinφ·cosθ).
  const state = { target: new THREE.Vector3(0, 2, 30), sph: { radius: 95, phi: 1.15, theta: 0.7 } };
  function apply() {
    if(state.extended||state.land?.active){
      const half=175*Math.sqrt(50);
      state.target.x=clamp(state.target.x,-half,half);
      state.target.z=clamp(state.target.z,-half*2+185,state.land?.active?830:185);
      state.target.y=clamp(state.target.y,0,160);
    }
    const s = state.sph, sp = Math.sin(s.phi);
    camera.position.set(
      state.target.x + s.radius * sp * Math.sin(s.theta),
      state.target.y + s.radius * Math.cos(s.phi),
      state.target.z + s.radius * sp * Math.cos(s.theta));
    if(state.land?.active&&camera.position.z>160){
      camera.position.y=Math.max(camera.position.y,state.land.bed(camera.position.x,camera.position.z)+1.45);
    }
    camera.lookAt(state.target);
  }
  function portraitScale(site,aspect) {
    return clamp(site.fit/aspect,1,3.1);
  }
  function reframe(aspect) {
    // Rotation should keep the animal family in shot without losing an orbit or pinch.
    const site=HABITATS[FW.view],v=LAND_VIEWS[FW.view];
    if(!site&&!v)return;
    const fit=a=>site?portraitScale(site,a):clamp((v.fit??.62)/a,1,1.48);
    const factor=fit(aspect)/fit(camera.aspect);
    state.sph.radius=clamp(state.sph.radius*factor,.42,state.extended ? 2550 : state.land?.active ? 950 : 420);
    apply();
  }
  function setView(name) {
    if(Object.hasOwn(LAND_VIEWS,name))state.inland(true);
    const v = VIEWS[name]; if (!v) return;
    state.hero?.stop();
    if(Object.hasOwn(TRAILHEADS,name)){
      state.flight.stop(name);
      state.inland(true);
      FW.view=name;
      state.hero.start(name);
      document.querySelectorAll('[data-view],[data-visit]').forEach(b=>b.classList.toggle('on',b.dataset.view===name));
      return;
    }
    if(name==='flight'||name==='overland'){
      if(name==='overland')state.inland(true);
      FW.view=name;
      state.flight.start(name==='overland');
      document.querySelectorAll('[data-view],[data-visit]').forEach(b=>b.classList.toggle('on',b.dataset.view===name));
      return;
    }
    state.flight?.stop(name);
    state.target.set(...v.tgt);
    const dx = v.pos[0] - v.tgt[0], dy = v.pos[1] - v.tgt[1], dz = v.pos[2] - v.tgt[2];
    const r = Math.hypot(dx, dy, dz);
    // Keep the whole rotor and steeple in frame on narrow iPhone screens.
    const site=HABITATS[name];
    document.getElementById('hint').textContent=v.fish ? '轻点水面惊起鱼群 · 拖动环视 · 双指缩放' : site||v.fauna ? '轻点小动物 · 拖动环视 · 双指或滚轮缩放' : '拖动旋转 · 滚轮缩放 · 右键/双指平移';
    const framing=LAND_VIEWS[name] ? (v.fit??.62) : name==='mill' ? .596 : name==='chapel' ? .545 : name==='pasture' ? .535 : 0;
    state.sph.radius = r*(site ? portraitScale(site,camera.aspect) : clamp(framing/camera.aspect,1,1.48));
    state.sph.phi = Math.acos(Math.min(1, Math.max(-1, dy / r)));
    state.sph.theta = Math.atan2(dx, dz);
    FW.view = name; apply();
    document.querySelectorAll('[data-view],[data-visit]').forEach(b=>
      b.classList.toggle('on',(b.dataset.view||b.dataset.visit)===name));
  }
  const pointers = new Map();
  let lastPinch = 0;
  canvas.addEventListener('pointerdown', (e) => { pointers.set(e.pointerId, [e.clientX, e.clientY, e.button]); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    const prev = pointers.get(e.pointerId);
    const dx = e.clientX - prev[0], dy = e.clientY - prev[1];
    pointers.set(e.pointerId, [e.clientX, e.clientY, prev[2]]);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      if(state.extended||state.land?.active){
        const k=state.sph.radius*.0008;
        state.target.x-=k*(dx*Math.cos(state.sph.theta)+dy*Math.sin(state.sph.theta));
        state.target.z+=k*(dx*Math.sin(state.sph.theta)-dy*Math.cos(state.sph.theta));
      }
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (lastPinch > 0) state.sph.radius = clamp(state.sph.radius * (lastPinch / d), HABITATS[FW.view] ? .42 : 2, state.extended ? 2550 : state.land?.active ? 950 : 420);
      lastPinch = d; apply(); return;
    }
    if (prev[2] === 2 || e.shiftKey) {
      const s = state.sph.radius * 0.0016;
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0).multiplyScalar(-dx * s);
      const up = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 1).multiplyScalar(dy * s);
      if(state.extended||LAND_VIEWS[FW.view]){
        state.target.add(right);
        state.target.x-=dy*s*Math.sin(state.sph.theta);state.target.z-=dy*s*Math.cos(state.sph.theta)
      }else state.target.add(right).add(up);
    } else {
      state.sph.theta -= dx * 0.005;
      state.sph.phi = clamp(state.sph.phi - dy * 0.005, 0.05, 1.62);
    }
    apply();
  });
  const end = (e) => { pointers.delete(e.pointerId); if (pointers.size < 2) lastPinch = 0; };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); state.sph.radius = clamp(state.sph.radius * (1 + Math.sign(e.deltaY) * 0.09), HABITATS[FW.view] ? .42 : 2, state.extended ? 2550 : state.land?.active ? 950 : 420); apply(); }, { passive: false });
  return { setView, apply, state, reframe };
}

window.__fusedBoot = async (stage, tick) => {
  const canvas = document.getElementById('gl');
  stage('创建渲染器…'); await tick();
  const options=new URLSearchParams(location.search);
  const compat=options.get('backend')==='webgl2';
  const engine=compat?'WebGL2':'WebGPU';
  const dialog=document.getElementById('gpuChoice'),stay=document.getElementById('gpuStay');
  document.getElementById('backend').textContent=engine;
  document.getElementById('fpsbadge').textContent=engine+' · fps —';
  let failed=false,prompted=false,slow=0;
  function choose(reason,error){
    if(failed)return;
    failed=error;prompted=true;
    document.getElementById('gpuTitle').textContent=error?'WebGPU 暂不可用':'切换至 WebGL2 试试？';
    document.getElementById('gpuReason').textContent=reason+' 切换后将重新加载当前机位。';
    stay.textContent=error?'重试 WebGPU':'继续使用 WebGPU';
    stay.onclick=()=>error?location.reload():dialog.close();
    if(!dialog.open)dialog.showModal();
  }
  dialog.oncancel=e=>{if(failed)e.preventDefault()};
  document.getElementById('gpuCompat').onclick=()=>{
    const u=new URL(location.href);u.hash='';u.searchParams.set('backend','webgl2');
    if(window.__fw){
      u.searchParams.set('view',FW.view);
      u.searchParams.set('sea',__fw.sea.name);
      u.searchParams.set('weather',__fw.weather.name);
      u.searchParams.set('land',Number(__fw.land.active));
    }
    location.replace(u);
  };
  const failure=message=>{if(!failed){console.error(message);choose(String(message).slice(0,155),true)}};
  let renderer;
  if(compat)renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  else try{renderer=await makeGPU(canvas,failure)}
  catch(e){failure(e.message);throw e}
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const size = () => { const w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); };
  size(); window.addEventListener('resize', size);

  // ---- dynamic-resolution governor + fps badge [GLUE G31] -----------------
  // Quality-first: the world always starts at the full base pixel ratio
  // (min(devicePixelRatio, 2)); the governor only steps the render scale
  // down when the measured frame rate stays under target, and steps back
  // up with hysteresis when there is sustained headroom. It never raises
  // the ratio above the boot value and never touches scene content, module
  // parameters or shader code — only the canvas backing size.
  const GOV = {
    base: Math.min(window.devicePixelRatio || 1, 2),
    rungs: [1, 0.875, 0.75, 0.65, 0.55, 0.45],
    idx: 0, winT: 0, winFrames: 0, lowStreak: 0, highStreak: 0, cooldown: 0,
    fps: 0, ms: 0,
  };
  function govApply() {
    const pr = Math.max(1, GOV.base * GOV.rungs[GOV.idx]);
    renderer.setPixelRatio(pr);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    GOV.cooldown = 2; // seconds of settle time after any change (downshift cadence ≈ every 3 s while fps stays low; upshift needs 6 straight headroom windows on top)
  }
  function govBadge() {
    const el = document.getElementById('fpsbadge');
    if (!el || el.style.display === 'none') return;
    const pr = Math.max(1, GOV.base * GOV.rungs[GOV.idx]);
    el.textContent = `${engine} · fps ${GOV.fps.toFixed(1)} · ${GOV.ms.toFixed(1)} ms · 渲染比例 ×${GOV.rungs[GOV.idx].toFixed(2)} (DPR ${pr.toFixed(2)})`;
  }
  function govStep(fps) { // one call per 0.5 s evaluation window
    if (GOV.cooldown > 0) { GOV.cooldown -= 0.5; GOV.lowStreak = 0; GOV.highStreak = 0; return; }
    if (fps < 57) {
      GOV.highStreak = 0;
      if (++GOV.lowStreak >= 2 && GOV.idx < GOV.rungs.length - 1) { GOV.idx++; GOV.lowStreak = 0; govApply(); }
    } else if (fps > 59.5) {
      GOV.lowStreak = 0;
      if (++GOV.highStreak >= 6 && GOV.idx > 0) { GOV.idx--; GOV.highStreak = 0; govApply(); }
    } else { GOV.lowStreak = 0; GOV.highStreak = 0; }
  }
  document.addEventListener('visibilitychange',()=>{slow=0;GOV.winT=GOV.winFrames=0});
  function govFeed(rdt) {
    if (!(rdt > 0) || document.hidden || rdt > 5) {slow=0;return} // ignore tab-switch / hitch spikes
    GOV.winT += rdt; GOV.winFrames++;
    if (GOV.winT < 0.5) return;
    GOV.fps = GOV.winFrames / GOV.winT; GOV.ms = 1000 / GOV.fps;
    const interval=GOV.winT;
    GOV.winT = 0; GOV.winFrames = 0;
    govStep(GOV.fps); govBadge();
    if(!compat&&!prompted){
      const atFloor=GOV.idx===GOV.rungs.length-1||GOV.base*GOV.rungs[GOV.idx]<=1;
      slow=atFloor&&GOV.cooldown<=0&&GOV.fps<24&&!document.hidden?slow+interval:0;
      if(slow>=8)choose('当前约 '+Math.round(GOV.fps)+' 帧/秒。降低渲染分辨率后仍持续低于 24 帧/秒。',false);
    }
  }
  const gl = renderer.getContext();
  const floatLinearSupported = !compat || !!(renderer.capabilities?.isWebGL2 && gl.getExtension('OES_texture_float_linear'));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 9000);
  const orbit = makeOrbit(camera, canvas);
  orbit.setView('panorama');
  window.addEventListener('resize', () => {
    const aspect=window.innerWidth/window.innerHeight;
    orbit.reframe(aspect);
    camera.aspect=aspect;
    camera.updateProjectionMatrix();
  });

  stage('生成原版噪声纹理…'); await tick();
  const noiseTextures = createNoiseTextures();

  stage('装配 Golden Line 大气与时间轨道…'); await tick();
  const tod = createTimeOfDay({ start: FW.todT });
  ATMO.apply(tod.params);
  renderer.toneMappingExposure = tod.params.exposure;
  const sky = createSkyDome(noiseTextures.noise);
  scene.add(sky.dome);
  const envBake = createEnvBake(renderer, noiseTextures.noise);
  envBake.bake();

  stage('装配海岸与水深场…'); await tick();
  ocean = createOffshore(THREE, { size: 350, segments: 320 });
  scene.add(ocean.mesh);
  ocean.uniforms.amplitude.value = 0.64;
  ocean.uniforms.foamBoost.value = 0.94; // demo.js goalFoamBoost default (was 1.0 in fused v1 — fixed, FUSION.md P-06)
  const oceanRing = createOceanRing(THREE, ocean.mesh.material, ocean.uniforms);
  scene.add(oceanRing.mesh);
  const waveLinear = floatLinearSupported;
  long = createSpectralWaves(THREE, { size: 128, length: 240, wind: 16, seed: 84, band: 'long', geometrySpacing: 350 / 320, linearFilter: waveLinear, pingPong: true });
  short = createSpectralWaves(THREE, { size: 64, length: 28, wind: 11, seed: 601, band: 'short', geometrySpacing: 350 / 320, linearFilter: waveLinear });
  chop = createSpectralWaves(THREE, { size: 64, length: 11.3, wind: 12.5, seed: 1907, band: 'chop', geometrySpacing: 0, linearFilter: waveLinear });
  const wrapUpdate = (band) => { const raw = band.update; let last = NaN; band.update = (t) => { if (t === last) return; raw(t); last = t; }; };
  wrapUpdate(long); wrapUpdate(short); wrapUpdate(chop);
  ocean.uniforms.uWaveLinear.value = waveLinear ? 1.0 : 0.0;
  ocean.uniforms.uIsDepthCapture = { value: 0.0 };
  const detail = createDetailTexture(THREE);
  const foamTexture = createFoamTexture(THREE, renderer, { size: 512, deferBake: true });
  const splashFlipbook = createSplashFlipbook(THREE, renderer, { size: 512, deferBake: true });
  bathymetry = createBathymetryField(THREE, shoreBed, [], floatLinearSupported);
  const swashRig = createSwashRigGPU(THREE, renderer, bathymetry.texture, detail);
  swashRig.setCoastalContactMap(null);
  const fallbackContact = new THREE.DataTexture(new Uint8Array([0, 128, 128, 0]), 1, 1, THREE.RGBAFormat);
  fallbackContact.needsUpdate = true;
  ocean.uniforms.coastalContactMap = { value: fallbackContact };
  foamField = createFoamField(THREE, { renderer });
  ocean.uniforms.bathymetryMap.value = bathymetry.texture;
  ocean.uniforms.swashStateMap.value = swashRig.texture;
  ocean.uniforms.foamMap.value = foamField.texture;
  ocean.uniforms.foamMaterialMap.value = foamField.materialTexture;
  ocean.uniforms.longWave.value = long.texture;
  ocean.uniforms.longPrevious.value = long.previousTexture;
  ocean.uniforms.shortWave.value = short.texture;
  ocean.uniforms.chopWave.value = chop.texture;
  ocean.uniforms.detailMap.value = detail;
  ocean.uniforms.skyEnvMap.value = envBake.texture;
  ocean.uniforms.skyEnvReady = { value: 1 };
  oceanRing.mesh.material.uniforms.skyEnvMap = ocean.uniforms.skyEnvMap;
  oceanRing.mesh.material.uniforms.skyEnvReady = ocean.uniforms.skyEnvReady;
  oceanRing.mesh.material.uniforms.bathymetryMap = ocean.uniforms.bathymetryMap;
  oceanRing.mesh.material.uniforms.swashStateMap = ocean.uniforms.swashStateMap;
  oceanRing.mesh.material.uniforms.chopWave = ocean.uniforms.chopWave;
  oceanRing.mesh.material.uniforms.longWave = ocean.uniforms.longWave;
  oceanRing.mesh.material.uniforms.longPrevious = ocean.uniforms.longPrevious;
  oceanRing.mesh.material.uniforms.longMix = ocean.uniforms.longMix;
  oceanRing.mesh.material.uniforms.uOceanQuality = ocean.uniforms.uOceanQuality;
  const foamLayer = createCoastalFoamLayer(THREE, buildCoastGeometry(336), ocean.uniforms, foamTexture.texture, null, splashFlipbook.texture);
  scene.add(foamLayer.mesh);

  stage('种植 Golden Line 植被 (原版生长器)…'); await tick();
  window.__fwMeadow = { near: [0, 36], mid: [2, 42], far: [0, 50] };
  const trees = buildTrees(noiseTextures.noise, 40);
  scene.add(trees.group);
  const grass = buildGrass(noiseTextures.noise, trees.shadowUniforms);
  scene.add(grass.group);

  stage('混植 tree.js 烘焙树 (近景簇)…'); await tick();
  const baked = buildBakedTrees(trees.shadowUniforms);
  scene.add(baked.group);
  { // [GLUE G35] append the baked trees' world-space geometry to the single
    // RockShadowPass caster, so near-zone trees cast through the same pass.
    // [GLUE G37] the per-vertex wind attributes (aCast0/aCast1/aCastN) merge
    // the same way, so the depth pass displaces casters with the identical
    // wind formulas the colour pass uses.
    const g0 = trees.casterMesh.geometry;
    const p0 = g0.attributes.position.array, i0 = g0.index.array;
    const pos = new Float32Array(p0.length + baked.caster.positions.length);
    pos.set(p0); pos.set(baked.caster.positions, p0.length);
    const idx = new Uint32Array(i0.length + baked.caster.index.length);
    idx.set(i0);
    const vOff = p0.length / 3;
    for (let i = 0; i < baked.caster.index.length; i++) idx[i0.length + i] = baked.caster.index[i] + vOff;
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    for (const name of ['aCast0', 'aCast1', 'aCastN']) {
      const a0 = g0.attributes[name].array, a1 = baked.caster[name];
      const arr = new Float32Array(a0.length + a1.length);
      arr.set(a0); arr.set(a1, a0.length);
      merged.setAttribute(name, new THREE.BufferAttribute(arr, name === 'aCastN' ? 3 : 4));
    }
    merged.setIndex(new THREE.BufferAttribute(idx, 1));
    trees.casterMesh.geometry = merged;
  }
  // [GLUE G37] wind uniforms for the shadow depth material. RockShadowPass
  // is NSO original code; build.mjs substitutes only its depth-material
  // vertex shader + this uniforms hook (caster material = host glue, the
  // bake procedure and pbrEvaluateSunShadow stay verbatim). uCastTime is
  // driven with the same clock the colour-pass wind reads, so a rebake at
  // time t shadows exactly the crowns drawn at time t.
  const castWindUniforms = {
    uCastTime: { value: 0 },
    uCastNoise: { value: noiseTextures.noise },
    uBakedResp: { value: baked.respArr },
    uBakedHeight: { value: baked.heightArr },
  };
  trees.casterMesh.userData.castWindUniforms = castWindUniforms;

  stage('升起 Bottle Sea SDF 海岛 (原版 surface-nets 几何)…'); await tick();
  await restoreTerrain(stage);
  const island = buildBottleIsland(renderer, trees.shadowUniforms);
  scene.add(island.group);
  trees.casterMesh.userData.dynamicBounds=new Box3().setFromBufferAttribute(trees.casterMesh.geometry.attributes.position).expandByScalar(8);
  trees.casterMesh.userData.staticGeo=island.caster;

  stage('烘焙原版阴影 (RockShadowPass · 树冠投影)…'); await tick();
  const rockShadow = createRockShadowPass(THREE, renderer, trees.casterMesh, ocean.uniforms.sunDirection);
  ocean.uniforms.rockShadowMap.value = rockShadow.depthTexture;
  ocean.uniforms.rockShadowMatrix.value = rockShadow.shadowMatrix;
  ocean.uniforms.rockShadowEnabled = rockShadow.shadowEnabled;
  oceanRing.mesh.material.uniforms.rockShadowMap = ocean.uniforms.rockShadowMap;
  oceanRing.mesh.material.uniforms.rockShadowMatrix = ocean.uniforms.rockShadowMatrix;
  oceanRing.mesh.material.uniforms.rockShadowEnabled = ocean.uniforms.rockShadowEnabled;
  oceanRing.mesh.material.uniforms.uNightMix = ocean.uniforms.uNightMix;
  oceanRing.mesh.material.uniforms.uCelestialSpin = ocean.uniforms.uCelestialSpin;
  trees.shadowUniforms.u_shadowMap.value = rockShadow.depthTexture;
  trees.shadowUniforms.u_shadowMatrix.value = rockShadow.shadowMatrix;
  // Single sync point for shadow-enabled state. FW.shadowForceOff is a probe
  // hook (shadow-mask A/B); bake() re-asserts shadowEnabled=1, so every
  // bake site must re-sync through here or the toggle is stomped (round 4).
  function syncShadowEnabled() {
    if (FW.shadowForceOff) rockShadow.shadowEnabled.value = 0;
    trees.shadowUniforms.u_shadowEnabled.value = rockShadow.shadowEnabled.value;
  }

  stage('铺设 NSO 海岸 (原版海床材质)…'); await tick();
  const shoreDetail = { value: 1 }, shoreDebug = { value: 0 };
  const beach = createBeach(THREE, detail, ocean.uniforms.swashStateMap, ocean.uniforms.bathymetryMap,
    ocean.uniforms.time, ocean.uniforms.amplitude, shoreDetail, shoreDebug, ocean.uniforms.foamScaleDebug, 272);
  const seabedMaterial = createSeabedMaterialFromDemo(ocean, shoreDetail, shoreDebug, fallbackContact);
  const seabedGroup = new THREE.Group();
  const bottom = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), seabedMaterial);
  bottom.rotation.x = -Math.PI / 2; bottom.position.y = -16;
  seabedGroup.add(bottom);
  const coastPanel = new THREE.Mesh(beach.mesh.geometry, seabedMaterial);
  seabedGroup.add(coastPanel);
  scene.add(seabedGroup);

  stage('装配海面频谱与泡沫…'); await tick();
  const params=new URLSearchParams(location.search);
  let water=null,nsoReady=false,bottleTime=24,land;
  let countryside=params.get('land')!=='0'&&params.get('life')!=='0';
  const sea={
    get name(){return ocean.mesh.visible?'nso':'bottle'},
    get fft(){return water?.fft},
    set(name){
      if(name!=='nso')name='bottle';
      const classic=name==='nso';
      if(classic&&!nsoReady)warmCoast();
      if(!classic&&!water)water=createBottleWater({renderer,scene,island,shadowUniforms:trees.shadowUniforms,
        noise:noiseTextures.noise,env:envBake.texture,detail,ocean});
      if(water)water.mesh.visible=!classic;
      if(land){
        land.enable(countryside&&!classic);
        if(classic&&(LAND_VIEWS[FW.view]||orbit.state.hero?.active))orbit.setView('panorama');
      }
      ocean.mesh.visible=oceanRing.mesh.visible=foamLayer.mesh.visible=classic;
      seabedMaterial.uniforms.bsWater.value=classic?0:1;
      for(const b of document.querySelectorAll('[data-sea]')){
        b.classList.toggle('on',b.dataset.sea===name);
        b.setAttribute('aria-pressed',String(b.dataset.sea===name));
      }
    }
  };
  Object.assign(seabedMaterial.uniforms,{bsWater:{value:0},withLand:INLAND_MAP.withLand},atmoUniformsGLSL({}));
  for(const b of document.querySelectorAll('[data-sea]'))b.onclick=()=>sea.set(b.dataset.sea);
  phase=24;
  sea.set(params.get('sea')||'bottle');
  function warmCoast(){
    nsoReady=true;
    foamTexture.bake(); splashFlipbook.bake();
    phase = 24.0; sampleTime = 24.0;
    long.update(24.0); uploadLongPrevious(); previousGradient = long.maxGradient;
    short.update(24.0); chop.update(24.0);
    lastShortWavePhase = 24.0; lastChopWavePhase = 24.0 - 1 / 120;
    ocean.uniforms.longMix.value = 0;
    ocean.uniforms.time.value = phase;
    syncBound();
    foamField.reset(); foamPrevX.fill(0); foamPrevZ.fill(0); foamFlowReady = false;
    foamSliceIdx = 0; foamSliceAccumDt = 0; foamClock = 0;
    for (let i = 0; i < 16; i++) updateOffshoreFoam(0.1);
    foamField.syncMaterialHistory();
    swashRig.warmup(24.0, ocean.uniforms.amplitude.value, ocean.uniforms.foamBoost.value, null);
    ocean.uniforms.swashStateMap.value = swashRig.texture;
  }
  applySunToOcean();
  rockShadow.setResolution(4096); // [GLUE G29+G38] 2048 (v1) -> 3072 (G27 full-field, 0.16 m/texel) -> 4096 (G38 island-extended frustum 580 m wide, 0.142 m/texel). Rebaked every 2nd frame since G37.
  syncShadowEnabled();
  FW.lastEnvT = tod.t; FW.lastShadowT = tod.t;

  function applySunToOcean() {
    const p = tod.params;
    ocean.uniforms.sunDirection.value.copy(ATMO.u.sunDir.value);
    const zenith=ATMO.u.zenith.value,horizon=ATMO.u.horizonAway.value;
    ocean.uniforms.skyTop.value.set(zenith.r,zenith.g,zenith.b);
    ocean.uniforms.skyHorizon.value.set(horizon.r,horizon.g,horizon.b);
    ocean.uniforms.uNightMix.value = clamp(p.stars * 1.4, 0, 1);
  }

  // ---- UI ------------------------------------------------------------------
  const $ = (id) => document.getElementById(id);
  $('slots').innerHTML = [
    ['天空/云', 'Golden Line atmosphere + 原版噪声纹理'],
    ['时间/光', 'Golden Line timeofday 轨道 + TOD 曝光'],
    ['飞行', '双浮筒水上飞机 · 环岛巡航与手动驾驶'],
    ['内陆', '海湾丘陵、石拱桥、葡萄庄园、城堡和山村'],
    ['海面', 'Bottle Sea 三层 GPU FFT、岸线反射、累积白沫 / 原版 NSO'],
    ['海岸', 'NSO Beach 几何与海床材质、牧场草坡和小径'],
    ['阴影', 'NSO RockShadowPass (喂树冠 caster)'],
    ['树木', 'Golden Line treegen 生长器（远景）+ tree.js 烘焙混植（近景）'],
    ['草地', 'Golden Line grass-geometry + 草图集 + 风场'],
    ['海岛', 'Bottle Sea SDF 岛 (原版 surface-nets + 岩石材质)'],
    ['牧场', '石砌农舍、风车、柏树、花田、羊群与海鸥'],
    ['天气', '云层、散射与雾、海况、风速及三维降雨'],
  ].map(([a, b]) => `<div class="slot"><span class="cat">${a}</span><span class="impl">${b}</span></div>`).join('');
  $('b-fps').addEventListener('click', () => {
    const el = $('fpsbadge');
    const on = el.style.display === 'none';
    el.style.display = on ? 'block' : 'none';
    $('b-fps').textContent = on ? 'FPS 显示：开' : 'FPS 显示：关';
    if (on) govBadge();
  });
  document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => {
    if(LIFE_VIEWS.includes(b.dataset.view))life.enable(true);
    orbit.setView(b.dataset.view);
    if((LAND_VIEWS[b.dataset.view]||HABITATS[b.dataset.view])&&innerWidth<=640)$('panelhide').click();
  }));
  document.querySelectorAll('[data-tod]').forEach((b) => b.addEventListener('click', () => { setTod(parseFloat(b.dataset.tod)); }));
  $('r-tod').addEventListener('input', (e) => { FW.todAuto = false; $('b-play').textContent = '▶ 自动推进'; setTod(parseFloat(e.target.value)); });
  $('b-play').addEventListener('click', () => { FW.todAuto = !FW.todAuto; $('b-play').textContent = FW.todAuto ? '⏸ 暂停推进' : '▶ 自动推进'; });
  function setTod(t) {
    tod.set(t); FW.todT = t;
    ATMO.apply(tod.params);weather.apply();
    renderer.toneMappingExposure = tod.params.exposure;
    $('r-tod').value = String(t); $('v-tod').textContent = t.toFixed(2);
    envBake.bake(); applySunToOcean(); rockShadow.bake();
    syncShadowEnabled();
    FW.lastEnvT = t; FW.lastShadowT = t;
  }
  const expansion=setupExpansion({scene,island,trees,rockShadow,syncShadowEnabled,orbit});
  const weather=coastalWeather({scene,ocean,ground:seabedMaterial,tod,refresh:setTod,
    surfaces:[ocean.mesh.material,oceanRing.mesh.material,foamLayer.mesh.material]});
  const navigation=createPaths();
  for(const p of trees.placements)navigation.trunk(p.x,p.z,p.y,7*p.scale,.23*p.scale);
  for(const p of baked.placements)navigation.trunk(p.x,p.z,p.y,p.h,.25*p.scale);
  const life=createCoastLife({navigation,scene,orbit,shadowScene:rockShadow.getCompileSpecs()[0].scene,
    shadowUniforms:trees.shadowUniforms,noiseTex:noiseTextures.noise,weather,
    rebake(){rockShadow.bake();syncShadowEnabled()}});
  land=createInland({scene,renderer,builders:life.builders,foliage:trees.foliageTex,detail,noiseTex:noiseTextures.noise});
  orbit.state.land=land;
  function inland(on){
    countryside=on;
    if(on&&sea.name==='nso')sea.set('bottle');
    land.enable(on);
    if(!on&&(LAND_VIEWS[FW.view]||orbit.state.hero?.active))orbit.setView('panorama');
  }
  orbit.state.inland=inland;
  $('withLand').onchange=e=>inland(e.target.checked);
  const flight=createFlight({scene,land,depth:rockShadow.getCompileSpecs()[0].scene,env:envBake.texture,
    shadows:trees.shadowUniforms,orbit,camera,expansion,canvas});
  orbit.state.flight=flight;
  const sound=createSoundscape();
  const hero=orbit.state.hero=createExplorer({navigation,life,scene,land,orbit,camera,canvas,sound,noise:noiseTextures.noise,coast:()=>water.mesh.material.uniforms.coast.value.image.data,
    depth:rockShadow.getCompileSpecs()[0].scene,env:envBake.texture,shadows:trees.shadowUniforms});

  seabedMaterial.uniforms.rootMap={value:grass.roots};
  seabedMaterial.uniforms.fwLife=life.enabled;
  for(const m of grass.mats)if(m.uniforms.withPasture)m.uniforms.withPasture=life.enabled;
  $('withLife').onchange=e=>life.enable(e.target.checked);
  $('restoreV5').addEventListener('click',()=>{inland(false);life.enable(false);sea.set('nso');weather.set('clear')});
  const place=params.get('view');
  life.enable(params.get('life')!=='0'||LIFE_VIEWS.includes(place));
  if(countryside&&sea.name==='bottle'){
    stage('铺设丘陵、石桥与山村…');await tick();land.enable(true);
  }
  if(place&&Object.hasOwn(VIEWS,place)){
    if(['port','beacon'].includes(place))expansion.town(true);
    if(['west','east','far','over'].includes(place))expansion.wide(true);
    orbit.setView(place);
    if(window.innerWidth>640)$('panelhide').click();
  }
  weather.set(params.get('weather'));
  window.__fw = { hero,sound,land,sea,flight,life,weather,expansion,setTod, setView: (n) => orbit.setView(n), tod, renderer, scene, camera, stats: FW.stats,
    baked: { placements: baked.placements, mats: baked.mats, count: baked.count, setWindT: (t) => { FW.bakedWindT = t; } },
    island: { tris: island.tris, verts: island.verts, sectors: island.sectors },
    // [GLUE G37] probe hooks: rebake the shadow depth map at a given wind
    // time; report caster size for the performance ledger.
    shadow: {
      bake: (t) => { castWindUniforms.uCastTime.value = t; rockShadow.bake(); syncShadowEnabled(); },
      setEnabled: (on) => { FW.shadowForceOff = !on; if (on) rockShadow.bake(); syncShadowEnabled(); },
      casterInfo: () => {
        const g = trees.casterMesh.geometry;
        return { verts: g.attributes.position.count + island.verts, tris: g.index.count / 3 + island.tris, resolution: rockShadow.resolution };
      },
    },
    gov: GOV, govStep, // governor test hooks (probe drives synthetic window fps)
    // screenshot hooks: pause the loop so headless capture is not starved by
    // software rendering; step() renders exactly one frame on demand.
    pause: () => { FW.paused = true; }, resume: () => { FW.paused = false; }, step: (dt = 1 / 60) => renderFrame(dt) };

  // ---- main loop -------------------------------------------------------------
  const filterSurfaces=makeSurfaceVisibility(ocean.mesh,oceanRing.mesh,foamLayer.mesh,coastPanel);
  const updateVegetationVisibility = makeVegetationCull(grass.group, trees.group, baked.group,life);
  const clock = new THREE.Clock();
  let statTimer = 0, frames = 0;
  const waveStep = 1 / 45;
  let priorTime=24-waveStep;
  let pendingGPU=0;
  let govLast = performance.now();
  function frame() {
    if(failed)return;
    requestAnimationFrame(frame);
    if (FW.paused) { clock.oldTime = performance.now(); govLast = performance.now(); return; } // freeze elapsedTime too: pause must hold wind time still for screenshot probes (getDelta would advance it)
    if(pendingGPU>=2)return;
    const govNow = performance.now();
    const rdt = (govNow - govLast) / 1000; govLast = govNow;
    try{renderFrame(Math.min(clock.getDelta(), 0.05))}catch(e){if(compat)throw e;failure(e.message)}
    if(!compat){
      pendingGPU++;
      renderer.device.queue.onSubmittedWorkDone().then(()=>pendingGPU--,e=>failure(e.message));
    }
    govFeed(rdt);
  }
  function renderFrame(dt) {
    const tNow = clock.elapsedTime;
    ATMO.u.time.value = tNow;
    if (FW.todAuto) {
      tod.update(dt);
      if (Math.abs(tod.t - FW.lastEnvT) > 0.004) {
        ATMO.apply(tod.params);weather.apply();
        renderer.toneMappingExposure = tod.params.exposure;
        $('r-tod').value = String(tod.t); $('v-tod').textContent = tod.t.toFixed(2);
        applySunToOcean();
      }
      if (Math.abs(tod.t - FW.lastEnvT) > 0.012) { envBake.bake(); FW.lastEnvT = tod.t; }
      if (Math.abs(tod.t - FW.lastShadowT) > 0.02) { rockShadow.bake(); syncShadowEnabled(); FW.lastShadowT = tod.t; }
    }
    ATMO.u.cloudShift.value.x += dt * weather.wind * 0.00042;
    ATMO.u.cloudShift.value.y += dt * weather.wind * 0.00017;
    flight.update(dt);
    hero.update(dt);
    const walker=hero.state;
    meadowWalker.value.set(walker.x||0,walker.z||0,hero.active&&!walker.air&&!walker.swimming?1:0);
    sound.update(camera.position,weather.name,flight.active,hero.state);
    FW.frameNo = (FW.frameNo || 0) + 1;
    if(hero.state.diving){
      // No surface draw during a dive. Leave shadow, wave and foliage work
      // until the next above-water frame, including on the compatibility path.
      bottleTime+=dt;
      drawView(dt);
      return;
    }
    life.update(camera,dt,hero.state);
    land.update(camera,dt,hero.state);
    ATMO.ridgesFollow(camera.position);
    sky.dome.position.copy(camera.position);
    sky.mat.uniforms.u_pixel.value = (Math.tan((camera.fov * Math.PI) / 360) * 2) / Math.max(1, renderer.domElement.height);
    const pixelK = (Math.tan((camera.fov * Math.PI) / 360) * 2 * 0.52) / Math.max(1, renderer.domElement.height); // grass.js pixelK carries a constant 0.52 factor (fused v1 omitted it — fixed, FUSION.md P-03)
    for (const m of grass.mats) { m.uniforms.u_pixelK.value = pixelK; m.uniforms.u_windTime.value = tNow; }
    const bakedWindT = FW.bakedWindT !== undefined ? FW.bakedWindT : tNow; // probe override (wind replay test)
    for (const m of baked.mats) m.uniforms.uWindTime.value = bakedWindT;
    island.update(camera, tNow);
    expansion.update(camera,tNow);
    weather.update(dt,GOV.idx>=3||GOV.fps>0&&GOV.fps<25);
    // [GLUE G37] shadow rebake cadence: the depth pass now displaces casters
    // with the colour-pass wind formulas, so the map must be rebaked as the
    // crowns move (round 4: static map under swaying crowns read as broken
    // on Sean's phone). Every 2nd frame = 30 Hz at 60 fps (15 Hz at 30 fps);
    // crown sway is <=0.45 Hz, so this samples it 30-70x per period and the
    // shadow edge step stays ~1 cm, far under the 0.16 m texel. Per-frame
    // rebake would double the depth-pass cost for no visible gain; 0.3-0.5 s
    // cadence would step the edge ~1 texel at a time (visible popping).
    // Governor (G31) logic untouched; TOD-change bakes above still apply.
    if (FW.frameNo % 2 === 0) {
      castWindUniforms.uCastTime.value = bakedWindT;
      rockShadow.bake();
      syncShadowEnabled();
    }

    if(!ocean.mesh.visible){
      bottleTime+=dt;
      water.update(bottleTime,hero.state);
      ocean.uniforms.time.value=bottleTime;
    }else{
      phase+=dt;
      // Rotate buffers before writing. Without this the left endpoint never
      // moves past the initial 24 s spectrum, pulling every other wave back.

      const ticks=Math.floor((phase-sampleTime+1e-9)/waveStep);
      if (ticks>0) {
        priorTime=sampleTime;
        long.advanceBracket();
        sampleTime += waveStep*ticks;
        long.update(sampleTime);
        longPrevious = long.previousTexture;
        ocean.uniforms.longPrevious.value = longPrevious;
        ocean.uniforms.longWave.value = long.texture;
      }
      // The interpolation window can span multiple spectral ticks on slow phones.
      ocean.uniforms.longMix.value=clamp((phase-waveStep-priorTime)/Math.max(waveStep,sampleTime-priorTime),0,1);
      if (Math.abs(phase - lastShortWavePhase) >= 1 / 60 - 1e-9) { lastShortWavePhase = phase; short.update(phase); }
      if (Math.abs(phase - lastChopWavePhase) >= 1 / 60 - 1e-9) { lastChopWavePhase = phase; chop.update(phase); }
      ocean.uniforms.time.value = phase;
      // foam slices (demo.js FOAM_STEP cadence, verbatim logic)
      foamClock += dt;
      while (foamSliceIdx < 4 && foamClock >= (foamSliceIdx + 1) * (FOAM_STEP_PERIOD / 4)) {
        if (foamSliceIdx === 0) { foamSliceAccumDt = FOAM_STEP_PERIOD; prepareFoamStepParams(foamSliceAccumDt); }
        const done = foamField.updateSlice(foamSliceAccumDt, evalOffshoreFoamCell, foamSliceIdx, 4);
        if (done) { foamSliceIdx = 0; foamClock = Math.max(0, Math.min(FOAM_STEP_PERIOD * 0.25, foamClock - FOAM_STEP_PERIOD)); foamFlowReady = true; break; }
        foamSliceIdx++;
      }
      ocean.uniforms.foamTransportMix.value = Math.min(1, foamClock / FOAM_STEP_PERIOD);
      swashRig.step(phase, Math.min(dt, 1 / 30), ocean.uniforms.amplitude.value, ocean.uniforms.foamBoost.value);
    }
    updateVegetationVisibility(camera);
    filterSurfaces(camera);
    drawView(dt);
  }
  function drawView(dt){
    const view=hero.view();
    if(!view.lens?.(renderer,view,camera))renderer.render(view,camera);
    FW.stats.submitted=FW.frameNo;
    frames++; statTimer += dt;
    if (statTimer >= 1) {
      FW.stats.fps = GOV.fps || frames / statTimer; frames = 0; statTimer = 0;
      FW.stats.calls = renderer.info.render.calls; FW.stats.tris = renderer.info.render.triangles;
      $('stats').textContent =
        `fps ${FW.stats.fps.toFixed(1)} · ${engine}\n绘制调用 ${FW.stats.calls} · 三角 ${FW.stats.tris.toLocaleString()}\n树木实例 ${trees.count} + 烘焙混植 ${baked.count} · 草叶实例 ${grass.total.toLocaleString()}\n时段 t=${tod.t.toFixed(2)} · 太阳高 ${tod.params.sunElevation.toFixed(1)}°`;
    }
  }
  FW.ready = true;
  frame();
};
