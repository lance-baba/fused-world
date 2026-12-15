from reference import *
route="""()=>{
 const g=wv.scene.children.find(m=>m.geometry?.relief).geometry,a=g.attributes.position.array;
 let worst=0,cut=0;
 function edges(ids){
   const boundary=new Set();
   for(let i=0;i<ids.length;i+=3){
     for(let j=0;j<3;j++){
       const u=ids[i+j],v=ids[i+(j+1)%3];
       if(!boundary.delete(v*65536+u))boundary.add(u*65536+v);
       const mid=k=>(a[u*3+k]+a[v*3+k])/2;
       worst=Math.max(worst,Math.abs(mid(1)-wv.bed(mid(0),mid(2))));
     }
   }
   return [...boundary].sort().join();
 }
 for(const t of g.relief)if(t.far){
   if(edges(t.ids)!==edges(t.far))throw Error('seam');
   cut+=t.n-t.far.length;
 }
 wv.draw(true);
 const saved=(g.index.count-g.drawRange.count)/3;
 for(const z of [-110,54]){
   wv.place({x:0,z:z-3.6});wv.frame(.04);wv.draw(true);
   for(const t of g.relief)if(t.low&&Math.hypot(t.x-wv.s.x,t.z-wv.s.z)<64)throw Error('near');
 }
 return [worst,cut/3,saved]
}"""
with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)) as server,sync_playwright() as p:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=flags)
    for gl in [False,True]:
        d=browser.new_page(viewport={'width':393,'height':852},has_touch=True)
        d.goto(f'http://127.0.0.1:{server.server_port}/?inspect'+('&backend=webgl2' if gl else ''))
        d.wait_for_function('window.wv',timeout=90000)
        assert d.evaluate('!!wv.renderer.isWebGPU')!=gl
        d.wait_for_function('wv.scene.children.some(m=>m.geometry?.relief)',timeout=30000)
        error,total,saved=d.evaluate(route)
        print('GL',gl,'height, total, opening',error,total,saved,flush=True)
        assert error<=.06501 and total>saved>0
        for k,setup in [('start',''),('lake',shots['reeds']),('north','wv.place({x:-4,z:-94});wv.orbit(.37,.17)'),('back',shots['return'])]:
            uri=d.evaluate('()=>{'+setup+';wv.frame(.04);return wv.renderer.domElement.toDataURL()}')
            im=Image.open(io.BytesIO(base64.b64decode(uri.split(',')[1]))).convert('RGB')
            assert min(ImageStat.Stat(im).stddev)>8 and not d.locator('#problem').text_content()
            if not gl:im.save(root/'views'/('guild-'+k+'-'+q['version'].replace('.','')+'.webp'),quality=94)
        d.close()
    browser.close()
