"""Optional all-in-one offline edition. The site streams these same MP3s."""
from pathlib import Path
import base64, json, zipfile, io, sys
base=Path(__file__).resolve().parents[1]
out=base.parent/'docs/windvale'
ver=json.loads((base/'quality.json').read_text())['version']
clips='windward dawn ember soar stars shower crown reed patina snow village pines tide moon birds stream wind summer-night coffee-shop fireplace'.split()
data={k:'data:audio/mpeg;base64,'+base64.b64encode((out/'audio'/(k+'.mp3')).read_bytes()).decode() for k in clips}
payload=b'<script>window.windvaleAudio='+json.dumps(data).encode()+b';</script>'
voices=json.dumps({k:v for i in range(12) for k,v in json.loads((out/f'audio/lesson-1071-{i}.json').read_bytes()).items()},ensure_ascii=False).encode()
assert b'<' not in voices and len(json.loads(voices))>100
payload+=b'<script>window.windvaleLessons='+voices+b';</script>'
html=(out/f'windvale-all-{ver}.html').read_bytes()
assert html.count(b'<script>')==1
full=html.replace(b'<script>',payload+b'<script>',1)
def pack(path,entries):
    buf=io.BytesIO()
    with zipfile.ZipFile(buf,'w') as z:
        for name,b in entries:
            z.writestr(zipfile.ZipInfo(name,(2026,12,16,0,0,0)),b,compress_type=zipfile.ZIP_DEFLATED)
    if '--check' in sys.argv:assert path.read_bytes()==buf.getvalue(),path
    else:path.write_bytes(buf.getvalue())
    print(path.name,len(buf.getvalue()))
pack(out/f'windvale-music-{ver}.zip',[(f'Windvale-{ver}.html',full),('Credits.md',(base/'score/Credits.md').read_bytes()+'\n普通话合成语音 · sherpa-onnx / vits-zh-hf-fanchen-C\n'.encode())])
