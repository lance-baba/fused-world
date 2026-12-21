"""Render one loop with the actual Web Audio score. Requires Node 24 and Chromium."""
from pathlib import Path
import base64
import shutil
import subprocess
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
js = subprocess.check_output([
    "node", "--input-type=module", "-e",
    """import {stripTypeScriptTypes} from 'node:module'
    import {readFileSync} from 'node:fs'
    console.log(stripTypeScriptTypes(readFileSync('src/music.ts','utf8')))"""
], cwd=root, text=True)

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which("chromium"))
    page=browser.new_page()
    page.add_script_tag(content=js.replace('export ', ''))
    # Offline rendering advances faster than real time. Drive the scheduler at
    # the same 200 ms intervals from the audio clock instead of the wall clock.
    result=page.evaluate("""async()=>{
      const rate=24000,length=32
      const audio=new OfflineAudioContext(1,rate*length,rate)
      let tick
      window.setInterval=(fn,ms)=>{if(ms!==200)throw Error(ms);tick=fn;return 1}
      const mix=soundtrack(audio)
      mix.sync(true,false,false)
      const checkpoints=[]
      for(let i=1;i<159;i++){
        checkpoints.push(audio.suspend(i/5).then(()=>{
          if(i===151)mix.sync(false,false,false)
          else if(i===153)mix.reward()
          else if(i<151)tick()
          return audio.resume()
        }))
      }
      const pcm=(await audio.startRendering()).getChannelData(0)
      await Promise.all(checkpoints)
      let peak=0,tail=0,energy=0
      const samples=new Int16Array(pcm.length)
      for(let i=0;i<pcm.length;i++){
        peak=Math.max(peak,Math.abs(pcm[i]))
        energy+=pcm[i]*pcm[i]
        if(i>31*rate)tail=Math.max(tail,Math.abs(pcm[i]))
        samples[i]=Math.round(pcm[i]*32767)
      }
      const bytes=new Uint8Array(samples.buffer)
      let data=""
      for(let i=0;i<bytes.length;i+=8192)data+=String.fromCharCode(...bytes.subarray(i,i+8192))
      return {peak,tail,rms:Math.sqrt(energy/pcm.length),data:btoa(data)}
    }""")
    browser.close()
pcm=base64.b64decode(result.pop('data'))
print(result)
assert .001 < result['rms'] < result['peak'] < .5
assert result['tail'] < .00001
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','s16le','-ar','24000','-ac','1',
                '-i','-','-c:a','libmp3lame','-b:a','96k',
                str(root/'evidence/apricot-bay.mp3')],input=pcm,check=True)
