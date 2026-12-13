"""Small, dependency-free public views of the release manifest and manual."""
import re
from html import escape as e

def page(title, body):
    return f'''<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#102c30"><title>{e(title)} · 风铃群岛</title>
<style>
*{{box-sizing:border-box}}body{{margin:0;background:#0e262c;color:#f5f2df;font:16px/1.85 system-ui,sans-serif;overflow-wrap:anywhere}}
main{{max-width:960px;margin:auto;padding:30px clamp(18px,4vw,36px) 72px}}
header{{display:flex;gap:1em;flex-wrap:wrap;align-items:center;font-size:.93rem}}
b,small{{color:#ecc78b;letter-spacing:.12em}}b{{margin-right:auto}}
h1,h2,h3{{font-family:serif;line-height:1.4;text-wrap:balance}}h1{{font-size:clamp(29px,6vw,52px);margin:1.2em 0 .5em}}
h2{{margin:2em 0 .6em;padding-top:1em;border-top:1px solid #b1d8bd44;color:#ffdc9a}}
h3{{color:#9fe2ce;margin-top:1.7em}}a{{color:#a8edd3;text-underline-offset:4px}}
nav{{display:flex;flex-wrap:wrap;gap:9px;margin:20px 0}}
nav a{{display:inline-block;border:1px solid #9fcebf66;border-radius:28px;padding:7px 16px;text-decoration:none}}
nav a:first-child{{color:#10272a;background:#ffdb91}}
p,li{{color:#daE7df}}code{{color:#ffe7bc;background:#081c21;padding:.16em .24em;border-radius:4px}}
ol,ul{{padding-left:1.4em}}li{{margin:.55em 0}}video,img{{border-radius:12px;width:100%;height:auto;display:block;background:#102c30}}
section{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(335px,100%),1fr));gap:28px 20px;margin:28px auto}}
figure{{margin:0}}figcaption{{margin:.65em .3em}}figcaption span{{display:block;color:#cadaD0;font-size:.94em}}footer{{margin-top:3em}}
</style><main id="top">{body}<footer><a href="#top">回到页首 ↑</a></footer></main></html>'''.encode()

def publish(q, md):
    ver=q['version']
    tag=ver.replace('.','')
    r=q['release']
    gallery=f'compare-{tag}.html'
    start=f'./?v={tag}&amp;{e(r["entry"])}'
    brand=f'<header><b>◇　风铃群岛　 WINDVALE</b><a href="./?v={tag}">开始探索</a>'
    body=brand+'<a href="standard.html">制作标准</a></header>'
    body+=f'''<h1>{e(r["title"])}</h1><small>V{ver}　 /　 WEBGPU 实景</small>
    <nav><a href="{start}">去风铃坡 ↗</a><a href="./?v={tag}&amp;seek=2">萤松林</a><a href="./?v={tag}&amp;seek=3">望月汀</a><a href="windvale-{ver}.zip">单文件包</a><a href="source-{ver}.zip">源码包</a></nav>
    <video playsinline muted controls preload="none" poster="views/bells-{tag}.webp" src="views/trail-{tag}.mp4"></video>
    <p><a href="views/trail-{tag}.mp4">播放寻珍短片（含解法）</a>　从采花到开匣，固定时间步长，未录入操作界面和声音。视频帧率与手机实测无关。</p>
    <p>任选一地启程，采下发光的花。卡住时打开「群岛手记 → 旅行图鉴」查看提示。集齐三枚纪念章后，试着在半空再按一次跳跃。以下为游戏内固定机位，点击可看原图。</p><section>'''
    for i,(key,title,desc,_) in enumerate(r['views'],1):
        path=f'views/{key}-{tag}.webp'
        body+=f'''<figure><a href="{path}"><img src="{path}" width="960" height="660" alt="{e(title)}"></a>
        <figcaption><small>0{i}　</small>{e(title)}<span>{e(desc)}</span></figcaption></figure>'''
    body+='</section>'
    manual=brand+f'<a href="{gallery}">本期实景</a></header>'
    toc=[]
    listing=False
    for line in md.splitlines():
        if not line.strip():continue
        if listing and not line.startswith('- '):
            manual+='</ul>'
            listing=False
        line=re.sub(r'`([^`]+)`',r'<code>\1</code>',e(line))
        if line.startswith('# '):manual+=f'<h1>{line[2:]}</h1>@@INDEX@@'
        elif line.startswith('## '):
            key='s'+str(len(toc)+1)
            toc.append(f'<li><a href="#{key}">{line[3:]}</a></li>')
            manual+=f'<h2 id="{key}">{line[3:]}</h2>'
        elif line.startswith('### '):manual+=f'<h3>{line[4:]}</h3>'
        elif line.startswith('- '):
            if not listing:manual+='<ul>'
            listing=True
            manual+='<li>'+line[2:]+'</li>'
        else:manual+='<p>'+line+'</p>'
    if listing:manual+='</ul>'
    manual=manual.replace('@@INDEX@@','<ol>'+''.join(toc)+'</ol>')
    manual+='<h2>模块索引</h2>'
    for module,area,rule,test in q['modules']:
        manual+=f'<h3>{e(area)} · {e(module)}</h3><p>{e(rule)}。复查{e(test)}。</p>'
    manual+=f'<h2>本期制作卡 · v{ver}</h2>'
    for card in r['cards']:
        manual+='<h3>'+e(card['id'])+'</h3><ul>'+''.join('<li>'+e(' · '.join(v) if isinstance(v,list) else v)+'</li>' for k,v in card.items() if k!='id')+'</ul>'
    return {gallery:page(r['title'],body),'standard.html':page('制作与验收标准',manual)}
