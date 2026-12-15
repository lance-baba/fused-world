"""Track three circuits, then validate every sample using all 96 spheres."""
from reference import *
route="""()=>{
 const w=wv.world.woods,samples=[],laps=[],seen=new WeakSet();
 let released=0,loads=0,peak=0,bytes=0;
 for(let lap=0;lap<3;lap++){
   for(let i=0;i<=200;i++){
     const t=i*Math.PI/100,p={x:84*Math.sin(t),z:70*Math.cos(t)-16,y:20};
     w.update(p);
     let size=0;
     for(const m of w.layer.children){
       const g=m.geometry;
       if(!seen.has(g)){
          seen.add(g);loads++;g.addEventListener('dispose',()=>released++);
       }
       size+=g.index.array.byteLength+g.attributes.position.array.byteLength+g.attributes.paint.array.byteLength;
     }
     if(loads-released!==w.resident()||w.layer.children.length!==w.resident())throw Error('leak');
     peak=Math.max(peak,w.resident());bytes=Math.max(bytes,size);
     samples.push([p,w.layer.children.filter(m=>m.visible).map(m=>m.id).join()]);
   }
   laps.push([w.resident(),loads,released]);
 }
 for(const m of w.parts)w.load(m);
 for(const [p,expected] of samples){
   const actual=w.parts.filter(m=>{
     const b=m.geometry.boundingSphere;
     return b.center.distanceToSquared(p)<(b.radius+18)**2;
   });
   if(actual.map(m=>m.id).join()!==expected)throw Error('visibility '+JSON.stringify(p));
 }
 w.update(wv.s);
 return [peak,bytes,laps]
}"""
with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as p:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:
        d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
        d.goto(f'http://127.0.0.1:{server.server_port}/?inspect'+('&backend=webgl2' if gl else ''))
        d.wait_for_function('window.wv',timeout=90000)
        assert d.evaluate('!!wv.renderer.isWebGPU')!=gl
        peak,size,laps=d.evaluate(route)
        print('GL',gl,'peak, bytes, live/build/release',peak,size,laps,flush=True)
        assert peak<=q['budget']['resident'] and size<2610244 and laps[-1][1]<302
        assert laps[1][0]==laps[2][0] and laps[2][1]-laps[1][1]==laps[1][1]-laps[0][1]
        for k,setup in [('start',''),('lake',shots['reeds']),('north','wv.place({x:-4,z:-94});wv.orbit(.37,.17)'),('back',shots['return'])]:
            uri=d.evaluate('()=>{'+setup+';wv.frame(.04);return wv.renderer.domElement.toDataURL()}')
            im=Image.open(io.BytesIO(base64.b64decode(uri.split(',')[1]))).convert('RGB')
            assert min(ImageStat.Stat(im).stddev)>8 and not d.locator('#problem').text_content()
            if not gl:im.save(root/'views'/('guild-'+k+'-'+q['version'].replace('.','')+'.webp'),quality=94)
        d.close()
    browser.close()
