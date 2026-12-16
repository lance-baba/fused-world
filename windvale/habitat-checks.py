"""Wildlife, flight and surface waters."""
from reference import *
def test(gl):
    d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
    js=d.evaluate
    errors=[]
    d.on('pageerror',lambda e:errors.append(str(e)))
    d.goto(f'http://127.0.0.1:{server.server_port}/?inspect'+('&backend=webgl2' if gl else ''))
    d.wait_for_function('window.wv||document.querySelector("#problem").textContent',timeout=90000)
    assert js('!!wv.renderer.isWebGPU')!=gl,errors
    assert js('wv.renderer.info.render.calls')<=q['budget']['calls']
    assert js('wv.renderer.info.render.triangles')+(0 if gl else 5*js('wv.renderer.grassCount()'))<=q['budget']['triangles']
    js("""()=>{
      window.show=(k)=>{
        const {world:w,bed,camera:c,renderer:r,s}=wv;
        const i=['pika','chip','swallow','kite','brook','lake','sea'].indexOf(k);
        const [u,v]=[[-6,-96],[49,-20],[1,-18],[53,-26],[-12,-69],[4,-25],[137,0]][i];
        wv.place({x:u,z:v+1.5});wv.frame(.04);
        let a,dx=2,dy=.6,dz=1.1;
        if(i<2){
          const g=w.warrens[4-i];
          a=g.rabbits[0];
          const view=a.face+(i?-.71:.67);dx=1.6*Math.sin(view);dz=-1.6*Math.cos(view);dy=i?.86:.83;
        }else if(i<4){
          w.gulls.update(s,6,.2,0);
          a=w.gulls.birds[i===2?4:12];
          dx=i===2?1.6:4;dy=i===2?.55:.42;dz=-1;
        }else{
          a=w.leaps[(i-4)*2];
          a.step({x:u,y:i===4?15:0,z:v},[3.415,3.535,.92][i-4],0);
          dx=i===4?1.69:.69;dy=i===6?1.34:.62;dz=i===4?.42:2.24;
        }
        if(!a||a.hidden)throw Error(k);
        const {x,y,z}=a;
        c.position.set(x+dx,y+dy,z+dz);c.lookAt(x,y,z);c.updateMatrixWorld();wv.draw();
        return [r.domElement.toDataURL(),[a.title,x,y,z,bed(x,z),r.info.render.calls,r.info.render.triangles]]
      }
    }""")
    for k in q['release']['economy']:
        data,stats=js('show',k)
        print(gl,k,stats,errors,flush=True)
        im=Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB')
        assert min(ImageStat.Stat(im).stddev)>8 and not errors,errors
        if not gl:im.save(root/'views'/('guild-'+k+'-0178.webp'),quality=94)
    assert js("""()=>{
      const {world:w,bed}=wv;
      let skim=false;
      for(let i=0;i<360;i++){
        w.gulls.update({x:0,y:0,z:0},10+i*.1,.1,i>240?1:0);
        for(const a of w.gulls.birds){
          if(!(a.y>bed(a.x,a.z)+.9))throw Error('clearance');
          if(a.mode==='skim')skim=true;
        }
      }
      const bird=w.gulls.birds[4];
      w.gulls.update({...bird},46,.1,0);
      if(!skim||bird.mode!=='veer')throw Error('flight');
      if(w.rabbits.length!==7||w.deer[5].dam!==w.deer[1])throw Error('family');
      const chip=w.warrens[3],home=chip.rabbits[0].home;
      const far={x:home.x+6,z:home.z,y:bed(home.x,home.z)};
      for(let j=0;j<320;j++){
        w.gulls.update(far,47+j*.1,.1,0);
        chip.update(far,47+j*.1,.1,0);
        if(chip.rabbits[0].activity==='hide')break;
      }
      if(chip.rabbits[0].activity!=='hide')throw Error('kite response');
      w.gulls.update(far,6,.2,0);
      for(const g of w.warrens.slice(3)){
        const a=g.rabbits[0],p={x:a.x+6,z:a.z,y:bed(a.x,a.z)};
        let stand=false,fled=false;
        for(let j=0;j<360;j++){
          g.update(j>=90&&j<110?{...a,running:true}:p,50+.05*j,.05,j>260?1:0);
          stand ||= ['feed','sentinel'].includes(a.activity);
          fled ||= a.mode==='flee';
          if(!Number.isFinite(a.y)||a.y<bed(a.x,a.z)-.05)throw Error('footing');
        }
        if(!stand||!fled||a.mode!=='shelter')throw Error([a.title,stand,fled,a.mode]);
      }
      for(const [i,a] of w.leaps.entries()){
        const p={x:[-12,-12,4,1,137,-138,136,-139][i],y:[15,7][i]||0,z:[-69,-60,-25,-8,0,7,-1.7,5.2][i]};
        let seen=0;
        for(let j=0;j<300;j++){
          a.step(p,12+j*.04,.3);
          if(a.hidden)continue;
          if(!(a.y>bed(a.x,a.z)))throw Error([a.title,i,a.x,a.y,a.z,bed(a.x,a.z)]);
          seen++;
        }
        if(seen<15)throw Error('no leap '+i);
        a.step({x:0,z:80,y:0},24,0);
        if(!a.hidden)throw Error('distance');
      }
      const a=w.leaps[2],p={x:4,y:0,z:-25};
      a.step({...p,swimming:true,motion:1},27.45,0);
      a.step(p,31.45,0);if(!a.hidden)throw Error('disturbance');
      a.step(p,35.45,0);return !a.hidden;
    }""")
    js("wv.place({x:4,z:-25.6});wv.s.time=39.41;wv.frame(.04)")
    js("document.getElementById('settings').click();document.getElementById('compose').click()")
    assert '胭脂鲤' in d.locator('#subject').text_content(),d.locator('#subject').text_content()
    assert js('wv.s.depth===0&&!wv.world.leaps[2].hidden')
    assert not errors,errors
    d.close()
with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:test(gl)
    browser.close()
