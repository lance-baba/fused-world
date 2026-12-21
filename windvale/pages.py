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
table{{width:100%;border-collapse:collapse;font-size:clamp(13px,3.65vw,16px);font-variant-numeric:tabular-nums}}
th,td{{padding:9px 3px;border-bottom:1px solid #b1d8bd33;text-align:right}}th:first-child,td:first-child{{text-align:left}}th{{color:#ffdc9a}}
section{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(335px,100%),1fr));gap:28px 20px;margin:28px auto}}
.roam{{grid-template-columns:repeat(auto-fit,minmax(min(245px,100%),1fr))}}figure{{margin:0}}figcaption{{margin:.65em .3em}}figcaption span{{display:block;color:#cadaD0;font-size:.94em}}footer{{margin-top:3em}}
</style><main id="top">{body}<footer><a href="#top">回到页首 ↑</a></footer></main></html>'''.encode()

def publish(q, md, phone, stats):
    ver=q['version']
    tag=ver.replace('.','')
    r=q['release']
    gallery=f'compare-{tag}.html'
    start=f'./?v={tag}&amp;{e(r["entry"])}'
    brand=f'<header><b>◇　风铃群岛　 WINDVALE</b><a href="./?v={tag}">开始探索</a>'
    prev=q['reference']['version']
    body=brand+'<a href="standard.html">制作标准</a></header>'
    head=body
    if r.get('economy'):
        pictures=''.join(f'<figure><a href="views/guild-{key}-{tag}.webp"><img src="views/guild-{key}-{tag}.webp" width="393" height="852" alt="{e(name)}"></a><figcaption>{e(name)}</figcaption></figure>' for key,name in r['economy'].items())
        if ver=='1.0.0':
            base='./?v=100&amp;'
            jump=''.join(f'<a href="{base}{route}">{title}</a>' for route,title in [
                ('moon=1','月潮遗迹'),('ruin=grove','年轮树庭'),('ruin=kiln','丹霞古窑'),
                ('ruin=ice','极光冰廊'),('ruin=lake','鲸歌沉城'),('ruin=stars','云上观星台')])
            head+=f"""<div class="cover"><h1>六境归风</h1><p>风铃群岛　·　1.0 正式版</p>
            <nav><a href="./?v=100">从启程坡出发</a><a href="https://github.com/lance-baba/fused-world/issues/new?title=%5BWindvale%201.0%5D%20">给我们反馈 ↗</a></nav></div>
            <style>.cover{{background:linear-gradient(90deg,#061f28ef 0%,#091e2954 100%),url(views/guild-stars3-100.webp) right 42%/cover;margin-top:24px;padding:28px clamp(18px,5vw,54px);border-radius:20px}}.cover h1{{font-size:clamp(36px,6vw,58px);margin:.6em 0 .2em}}.cover p{{color:#ffdf9e;letter-spacing:2px}}.cover nav a{{background:#15303aab;color:white}}.cover nav a:first-child{{color:#122931;background:#ffe4a9}}</style>
            <h2>从任意一座门开始</h2><p>轻触下方地名，直接来到门外。靠近机关才会出现操作。两条路先走哪边都可以，迷路时点右上角「线索」。</p>
            <nav>{jump}</nav><p>唤醒六境后，回到云上观星台奏响归风。合奏结束，旅途仍会继续。</p>"""
        clip=f'<video controls playsinline preload="none" poster="views/guild-third-{tag}.webp" src="views/stride-{tag}.mp4"></video><p>水下观察 · 游戏内逐帧录制，半速无声回放</p>' if r.get('strideClip') else ''
        body=head+f"""<h2>带走风铃群岛</h2><small>v{ver}　/　行旅指南</small>
        <nav><a download href="windvale-all-{ver}.html">单文件 · 全遗迹</a><a href="windvale-music-{ver}.zip">含音乐离线包</a><a href="source-{ver}.zip">源码包</a></nav>
        <p><a href="album-{tag}.html">听完整专辑　·　十三首　15 分 50 秒</a></p>
        <p>{e(r['intro'])}<a href="https://github.com/lance-baba/fused-world/tree/main/windvale/score">总谱与录音来源</a></p>
        <h2>沿途风景</h2>{clip}<section class="roam">{pictures}</section>
        <p>截图取自桌面 Chromium 软件 WebGPU。<a href="compare-{prev.replace('.','')}.html">上一版实景</a>　<a href="windvale-{prev}.zip">下载 v{prev}</a></p>{phone}"""
    else:
        import reports
        body=reports.gallery(q,md,phone,stats)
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
        manual+='<h3>'+e(card['id'])+'</h3><ul>'+''.join('<li>'+e(' · '.join(v) if isinstance(v,list) else v)+'</li>' for k,v in card.items() if k not in ('id','maturity'))+'</ul>'
        m=card['maturity'];manual+='<p>目标 L'+str(m['target'])+' · '+('试玩待复核' if m['status']=='trial' else '已复核')+' · '+e(' ／ '.join(m['levels']))+'</p>'
    return {gallery:page(r['title'],body),'standard.html':page('制作与验收标准',manual)}
