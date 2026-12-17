"""Touch the real HUD. Inspection freezes time only, never grants rewards."""
from studio import *
version=int(q['version'].split('.')[-1])
def check(gl):
    d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    errors=[]
    d.on("console",lambda m:errors.append(m.text[:600]) if m.type=="error" and "Shader Error" in m.text else None)
    d.on('pageerror',lambda e:errors.append(str(e)))
    d.set_default_timeout(8000)
    js=d.evaluate
    url=f'http://127.0.0.1:{server.server_port}/?inspect&whale=1'+('&backend=webgl2' if gl else '')
    def start():
        d.goto(url)
        d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
        assert js('!!window.wv'),(errors,d.locator('#problem').text_content()[:160])
        assert js('!!wv.renderer.isWebGPU')!=gl
    def tap(sel):
        d.locator(sel).first.tap()
    def shot(n):
        assert not errors,errors
        assert js('document.documentElement.scrollWidth<=innerWidth')
        if not gl:
            im=Image.open(io.BytesIO(d.screenshot())).convert('RGB')
            assert min(ImageStat.Stat(im).stddev)>12
            assert im.size==(393,852)
    d.add_init_script("""window.edges=[];
      const connect=AudioNode.prototype.connect;
      AudioNode.prototype.connect=function(node,...args){
        edges.push([this,node]);return connect.call(this,node,...args)
      }""")
    start()
    js('wv.frame(.05)')
    print(js('[wv.renderer.info.render,document.querySelector("#dest").textContent,wv.s.depth]'),flush=True)
    fast=js('wv.renderer.info.render.triangles')
    assert js('wv.renderer.info.render.calls<=5') and 0<fast<64984
    js('wv.school.mesh.full=true;wv.draw()')
    assert js("wv.renderer.info.render.triangles===64984 && wv.renderer.info.render.calls===5")
    js('wv.school.mesh.full=false;wv.draw()')
    assert "点下潜" not in d.locator("#sayHint").text_content()
    shot('first')
    def portrait(n,id):
        uri=js("""id=>{
          const {camera:c,traveller,school,scene,uniforms:u,renderer}=wv;
          let [x,y,z]=[6,-3.14,-21.25],dx=0,dy=0,dz=5;
          if(id>=6){
            const g=scene.children.find(m=>m.layers.mask===16&&m.geometry.attributes.paint?.array.some((v,i)=>i%4===3&&v===6)).geometry.attributes;
            const sites=new Map();
            for(let k=0;k<g.paint.count;k++)if(g.paint.getW(k)===6&&(g.normal.getX(k)<5.6)===(id===7))sites.set(g.normal.getX(k),k);
            const j=[...sites.values()][id===7?0:3]??-1;
            if(j<0)throw Error('missing reef');
            x=g.normal.getX(j);y=g.normal.getY(j)+(id===7?.83:1.08);z=g.normal.getZ(j);
            dx=id===7?1:1.6;dy=1.4;dz=id===7?2.4:-3.4;
          }else if(id===5){x=6;y=-4.3;z=-11;dx=-2;dy=-6.6;dz=-10}
          else if(id===4){x=window.bankX;y=-5.22;z=-27.35;dx=1.25;dy=2.8;dz=1.95}
          else if(id===3){x=5;y=wv.bed(5,-22)+.58;z=-22;dx=.55;dy=1.02;dz=2.45}
          else if(id===0){
            const i=(id===0?17:24)*16,p=school.poses;
            x=p[i];y=p[i+1];z=p[i+2];
            dx=p[i+5]*p[i+3];dz=-p[i+4]*p[i+3];
            if(dz<0){dx=-dx;dz=-dz}
            dx+=.22*p[i+4];dz+=.22*p[i+5];dy=.05;
          }else if(id===1){
            const g=scene.children.find(m=>m.layers.mask===16&&m.geometry.attributes.paint?.array.some((v,i)=>i%4===3&&v===10)).geometry;
            const k=g.attributes.paint.array.findIndex((v,i)=>i%4===3&&v===10)>>2;
            [x,y,z]=Array.from(g.attributes.normal.array.slice(k*3,k*3+3));
            const a=u.uTime.value*1.88+x*1.9+z*.35;
            x+=.54*Math.cos(.23*a);y+=.43*Math.sin(.31*a)+.155*Math.sin(a+.49*Math.sin(a))-.27;z+=.48*Math.sin(.23*a);
            dz=2.25;dy=.26;
          }else{
            x=8;y=-3.06;z=-20.8;dx=1.65;dy=.45;dz=4.95;
          }
          c.position.set(x+dx,y+dy,z+dz);c.lookAt(x,y,z);c.fov=id===2?35:42;
          c.updateProjectionMatrix();c.updateMatrixWorld();
          traveller.mesh.visible=false;wv.draw();
          const uri=renderer.domElement.toDataURL();
          c.fov=61;c.updateProjectionMatrix();traveller.mesh.visible=true;
          return uri
        }""",id)
        im=Image.open(io.BytesIO(base64.b64decode(uri.split(',')[1]))).convert('RGB')
        assert min(ImageStat.Stat(im).stddev)>9
        if not gl and n and q['release']['economyCheck']=='reef-checks.py':im.save(root/'views'/f'guild-{n}-01{version}.webp',quality=95)
        return im
    js("wv.renderer.setSize(852,393);wv.camera.aspect=852/393")
    for i in [0,1,2,3,5,6,7]:
        fast=portrait(["first","second","third","fourth"][i] if i<4 else None,i)
        js('wv.school.mesh.full=true')
        assert not ImageChops.difference(fast,portrait(None,i)).getbbox(),i
        js('wv.school.mesh.full=false')
    # Keep geometry and time fixed while testing the daylight response.
    day=portrait('second',5)
    js("wv.uniforms.evening.value=1")
    night=portrait(None,5)
    assert sum(ImageStat.Stat(day).mean)>sum(ImageStat.Stat(night).mean)+10
    js("wv.uniforms.evening.value=0")
    portrait('third',6)
    portrait('fourth',7)
    # Anchor the swimmer beside the blossoms, outside the camera line.
    js("wv.uniforms.heroPos.value.set(5,wv.bed(5,-22)+.5,-22)")
    def leaves(speed):
        js("v=>wv.uniforms.wakeDir.value.set(1,v,0)",speed)
        return portrait(None,3)
    still,moving,reset=leaves(0),leaves(1),leaves(0)
    assert ImageChops.difference(still,moving).getbbox() and not ImageChops.difference(still,reset).getbbox()
    js("wv.renderer.setSize(393,852);wv.camera.aspect=393/852;wv.camera.updateProjectionMatrix();wv.frame(.01)")

    # Tap to unlock audio, sample the real direct and reflected paths.
    assert not js('!!wv.sound.context')
    d.touchscreen.tap(180,425)
    d.wait_for_function("wv.sound.context?.state==='running'")
    test=js("""async()=>{
      const {sound,s,camera,uniforms}=wv;
      const wait=ms=>new Promise(r=>setTimeout(r,ms));
      uniforms.uTime.value=7;wv.school.update(.01,s);
      await wait(110);sound.listen(s,camera);
      const link=edges.find(([a,b])=>b.delayTime?.value>.35);
      if(!link)return 'missing delay';
      const [input,delay]=link;
      const next=a=>edges.find(([n])=>n===a)[1];
      const direct=next(input),reflection=next(next(delay));
      const probe=a=>{const meter=sound.context.createAnalyser();a.connect(meter);
        return ()=>{const data=new Float32Array(2048);meter.getFloatTimeDomainData(data);
          return Math.max(...data)}};
      const dry=probe(input),wet=probe(delay);
      await wait(730);
      const first=[dry(),wet(),direct.pan.value,reflection.pan.value];
      camera.rotateY(Math.PI);camera.updateMatrixWorld();sound.listen(s,camera);
      await wait(480);
      first.push(direct.pan.value);
      sound.listen({...s,depth:0},camera);
      await wait(980);
      return [...first,dry()]
    }""")
    print('whale audio',gl,test,flush=True)
    assert isinstance(test,list) and .001<test[0]<.28 and test[1]>.001 and test[2]*test[3]<-.04 and test[2]*test[4]<-.04 and test[5]<.001

    def view(x,z,y,a,b):
        js(f"""()=>{{
          wv.place({{x:{x},z:{z}-3.6}});
          Object.assign(wv.s,{{swimming:true,diving:true,depth:{y},targetDepth:{y},y:-{y},face:{a}}});
          wv.orbit({a},{b});wv.frame(.04)
        }}""")
    # Keep camera, time and character fixed. Only the swim wake changes.
    def wake(name,x,z,y,angle):
        view(x,z,y,angle,0)
        def snap(speed):
            url=js("""speed=>{
              wv.uniforms.wakeDir.value.set(1,speed,0);
              wv.draw();
              return wv.renderer.domElement.toDataURL()
            }""",speed)
            return Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGB')
        still,moving,settled=snap(0),snap(1),snap(0)
        change=ImageStat.Stat(ImageChops.difference(still,moving))
        reset=ImageStat.Stat(ImageChops.difference(still,settled))
        print(name,gl,max(change.rms),max(reset.rms),flush=True)
        assert max(change.rms)>.05 and max(reset.rms)<.01
    wake('kelp',2.35,-16,9.4,0)
    wake('shoal',6,-19.8,5.6,0)
    view(3.2,-18.8,10,3.18,-.25)
    js("document.querySelector('#dusk').click();wv.frame(1.4)")
    assert js("wv.uniforms.evening.value>.89")
    shot('second')
    view(8.5,-19.8,10,2.88,-.22)
    shot('third')
    view(5.6,-20.4,5.48,0,.02)
    js("wv.steer(0,1);wv.advance(.28);wv.frame(.04);wv.steer(0)")
    shot('fourth')
    # Stand still through multiple foraging runs. Check movement as well as state labels.
    runs=js("""()=>{
      const {pool,update}=wv.school,U=wv.uniforms,p={x:6,y:-7,z:-13,motion:0};
      const tucked=new Set(),yielded=new Set(),calm=new Set();
      const hunters=new Set(),hidden=new Set(),returned=new Set();
      let visit=0,feed=0,closest=99,minRate=1,maxRate=0,breath=0,bend=0;
      const shift=U.whaleShift.value,offset=()=>Math.hypot(shift.x,shift.y,shift.z);
      for(let i=0;i<2700;i++){
        const angle=shift.w;
        U.uTime.value=i/30;update(1/30,p);
        const rate=30*(shift.w-angle);
        if(i){minRate=Math.min(rate,minRate);maxRate=Math.max(rate,maxRate)}
        visit=Math.max(visit,offset());
        breath=Math.max(breath,Math.abs(wv.school.poses[11]));
        bend=Math.max(bend,Math.abs(wv.school.poses[12]));
        for(const a of pool){
          if(a.activity==='feed')feed++;
          if(!a.type&&a.cover&&Math.hypot(a.x-a.cover.x,a.z-a.cover.z,a.y+5.35)<.85)tucked.add(a.id);
          // No player near the school. Only the whale can raise alarm here.
          if(!a.type&&a.alarm>.17&&a.vy<-.2)yielded.add(a.id);
          if(yielded.has(a.id)&&!a.alarm&&a.z> -26)calm.add(a.id);
          if(a.activity==='chase'){
            hunters.add(a.id);
            for(const b of pool)if(!b.type)closest=Math.min(closest,Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z));
          }
          if(!a.type&&a.activity==='hide'&&a.z< -26.4)hidden.add(a.id);
          if(hidden.has(a.id)&&a.activity!=='hide'&&a.z> -25.8)returned.add(a.id);
        }
      }
      p.motion=1;
      for(let i=0;i<150;i++)update(1/30,p);
      return [visit,offset(),feed,hunters.size,closest,hidden.size,returned.size,minRate,maxRate,breath,bend,tucked.size,yielded.size,calm.size]
    }""")
    print('wildlife',gl,runs,flush=True)
    near,away,feed,hunters,gap,hid,back,slow,fast,breath,bend,tucked,yielded,calm=runs
    assert tucked>=5 and yielded and calm
    assert 0<slow<.13 and fast>.22 and breath>.9 and bend>.5
    assert near>2 and away<.04 and feed and hunters>=2 and gap<3.4 and hid and back
    # Cross beneath the rim and surface from its centre without a second tap.
    view(6,-16,8.4,3.14159,0)
    assert js("""()=>{
      wv.steer(0,1);wv.advance(1.94);wv.steer(0);
      return wv.s.z>-10.8 && wv.s.z< -8.6 && Math.abs(wv.s.x-6)<.1 && wv.s.depth>7;
    }"""),js('[wv.s.x,wv.s.z,wv.s.depth]')
    view(6,-11,8,0,0)
    tap('#jump')
    js('wv.advance(4);wv.frame(.04)')
    assert js('!wv.s.depth && wv.s.swimming && Math.abs(wv.s.z+11)>.75')
    for z,title in [(-28,'南口'),(-32,'北口')]:
        view(5.6,z,9.4,0,.08)
        assert title in d.locator('#dest').text_content(),d.locator('#dest').text_content()
    js('wv.s.z=-38;wv.frame(.03)')
    assert d.locator('#dest').text_content()=='入水处'
    assert d.locator("#range").text_content()=="6 m"
    js("wv.orbit(Math.PI,.1);wv.frame(.05)")
    assert abs(float(d.locator("#bearing").evaluate("e=>parseFloat(e.style.transform.slice(7))")))<.001
    if not gl:
        start()
        js("""()=>{
          wv.frame(.05);
          wv.renderer.setSize(852,393);wv.camera.aspect=852/393;
          for(let i=0;i<900;i++){
            wv.uniforms.uTime.value=i/30;
            wv.school.update(1/30,{x:4,y:-4,z:-23,motion:i<30?1:0});
            const fish=wv.school.pool.filter(a=>a.cover&&Math.hypot(a.x-a.cover.x,a.z-a.cover.z,a.y+5.35)<1.15);
            if(fish.length>=4){
              window.bankX=fish.sort((a,b)=>a.x-b.x)[Math.floor(fish.length/2)].x;
              return;
            }
          }
        }""")
        assert js('Number.isFinite(window.bankX)')
        portrait('first',4)
    assert not errors,errors
    d.close()
with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:check(gl)
    browser.close()
