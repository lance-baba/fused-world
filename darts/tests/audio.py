"""Render the actual score and cue graph offline. Pass --export for the optional soundtrack."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,os,sys,subprocess
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--disable-gpu'])
    page=b.new_page(offline=True)
    def route(r):
        file=r.request.url.split('?')[0].split('/')[-1]
        if file in ('audio.js','score.js'):
            r.fulfill(body=(root/file).read_text(),content_type='text/javascript')
        else:r.fulfill(body='<html></html>',content_type='text/html')
    page.route('**/*',route)
    page.goto('https://localhost/')
    stats=page.evaluate("""async()=>{
      window.measure=buf=>{
        let peak=0,energy=0,diff=0;
        const a=buf.getChannelData(0),b=buf.getChannelData(1);
        for(let j=0;j<a.length;j++){
          peak=Math.max(peak,Math.abs(a[j]),Math.abs(b[j]));
          energy+=a[j]*a[j]+b[j]*b[j];diff+=Math.abs(a[j]-b[j]);
        }
        return {peak,rms:Math.sqrt(.5*energy/a.length),width:diff/a.length,seconds:buf.duration}
      };
      const {player,period,sequence}=await import('./score.js');
      const ctx=new OfflineAudioContext(2,Math.ceil(44100*(period+2)),44100);
      const play=player(ctx,ctx.destination);
      for(const e of sequence())play(e,.08+e.time);
      const buf=await ctx.startRendering();
      window.chunk=(offset,count)=>{
        const a=buf.getChannelData(0),b=buf.getChannelData(1);
        const arr=new Int16Array(Math.min(count,a.length-offset)*2);
        for(let i=0;i<arr.length/2;i++){
          arr[2*i]=32767*a[i+offset];arr[2*i+1]=32767*b[i+offset]
        }
        const bytes=new Uint8Array(arr.buffer);
        let binary='';
        for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
        return btoa(binary);
      };
      return {...measure(buf),frames:buf.length};
    }""")
    print('score',stats,flush=True)
    assert .015<stats['rms']<.33 and stats['peak']<.97 and stats['width']>.003
    cues=page.evaluate("""async()=>{
      const tracks={};
      for(const [id,s] of Object.entries({lift:null,throw:null,hit:{x:0,mult:3,score:60},miss:null,clap:null,win:null})){
        let ctx;
        window.AudioContext=class extends OfflineAudioContext{
          constructor(){super(2,44100*2,44100);ctx=this}
          resume(){return Promise.resolve()}
        };
        const api=await import('./audio.js?id='+id);
        api.soundEnabled(true,false);api.unlock();api.cue(id,s);
        tracks[id]=measure(await ctx.startRendering());
      }
      return tracks
    }""")
    print('effects',cues,flush=True)
    assert all(.001<s['rms'] and s['peak']<1 for s in cues.values())
    if '--export' in sys.argv:
        with subprocess.Popen(['ffmpeg','-v','error','-y','-f','s16le','-ar','44100','-ac','2','-i','pipe:0','-af','aecho=0.88:0.88:39|61|101:0.14|0.105|0.068,loudnorm=I=-17:TP=-2:LRA=10','-ar','44100','-codec:a','libmp3lame','-b:a','192k','-metadata','title=金色余韵 · Afterglow','-metadata','album=金镖酒馆 · Golden Darts',str(root.parent/'docs/darts/Afterglow.mp3')],stdin=subprocess.PIPE) as ff:
            for offset in range(0,stats['frames'],262144):
                ff.stdin.write(base64.b64decode(page.evaluate('i=>chunk(i,262144)',offset)))
            ff.stdin.close()
            assert ff.wait()==0
    b.close()
