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

def results(report, versions, budget):
    # Recalculate medians directly from the recorded frames so that the
    # browser table and the archived input cannot drift apart.
    from statistics import median
    data=[]
    for ver,sha in versions:
        if report['html'].get(ver)!=sha:
            return '<p>当前版本待复测。</p>'
        rows=report['runs'][ver]
        if len(rows)!=3 or any(len(r['samples'])!=14 or (r['width'],r['height'])!=(393,852) for r in rows):
            raise ValueError('Incomplete benchmark '+ver)
        still=[f for r in rows for f in r['samples'][2:8]]
        orbit=[f for r in rows for f in r['samples'][8:]]
        data.append([median(r['ms'] for r in rows),median(r['calls'] for r in rows),
                     median(r['triangles'] for r in rows),median(r['init'][1] for r in rows),
                     median(r['init'][0] for r in rows)]+
                    [median(f[i] for f in action) for i in range(3) for action in (still,orbit)])
    old,new=data
    aa=report['runs']['taa']
    if len(aa)!=3 or any(len(r['samples'])!=14 or (r['width'],r['height'])!=(393,852) for r in aa):
        raise ValueError('Incomplete temporal timings')
    costs=[median(f[0] for r in aa for f in r["samples"][i:i+6]) for i in (2,8)]
    counts=[median(r["grass"] for r in report["runs"][v]) for v,_ in versions]
    # Include the worst orbit frame. A low median can hide a full rewrite
    # of the rolling index buffer during a single pan.
    for value,limit in zip([new[4],new[9],new[10],max(f[2] for f in orbit)],budget['upload'],strict=True):
        if value>limit:raise ValueError(f'Buffer upload {value} exceeds {limit} bytes')
    def fmt(k,v):
        if k in (1,2,3):return f'{v:,}'
        if k in (4,9,10):return f'{v/1000000:.3f} MB'
        if k==0:return f'{v/1000:.3f} s'
        return f'{v:.2f} ms'
    labels=['首帧完成','主画面绘制次数','主画面三角形','首帧总三角形','首帧写入','原地每帧','转镜每帧',
            '原地 CPU 提交','转镜 CPU 提交','原地每帧写入','转镜每帧写入']
    rows=''.join(f'<tr><td>{label}</td><td>{fmt(i,old[i])}</td><td>{fmt(i,new[i])}</td></tr>' for i,label in enumerate(labels))
    def saving(i):
        if not new[i]-old[i]:return '不变'
        if i==4 and abs(new[i]-old[i])<1000:return f'变化 {new[i]-old[i]:+d} 字节'
        return ('降低' if new[i]<=old[i] else '增加')+f'{abs(new[i]/old[i]-1):.1%}'
    delta=new[8]-old[8]
    tag=versions[1][0].replace('.','')
    return f'''<table><thead><tr><th>指标</th><th>v{versions[0][0]}</th><th>v{versions[1][0]}</th></tr></thead><tbody>{rows}</tbody></table>
    <p>上表使用默认原画。另开时域抗锯齿后，原地 {costs[0]:.2f} ms（{costs[0]/new[5]-1:+.1%}），转镜 {costs[1]:.2f} ms（{costs[1]/new[6]-1:+.1%}）。差值包含运行波动。这一档需多画一次全屏、保存深度，另用三张全尺寸颜色纹理、四倍采样运动矢量和草丛历史。</p>
    <p>开场实际绘制草丛，前版 {counts[0]:,} 丛，本版 {counts[1]:,} 丛。间接绘制数量在每帧计时结束后读取。</p>
    <p>首帧等待时间{saving(0)}。原地单帧耗时{saving(5)}，转镜{saving(6)}。转镜时，CPU 提交耗时变化 {delta:+.2f} ms。尚未达到百倍提速，真机发热待测。</p>
    <p>缓冲区写入量在首帧{saving(4)}，原地时{saving(9)}，转镜时{saving(10)}。本版转镜写入最高的一帧为 {fmt(10,max(f[2] for f in orbit))}。这些数据只衡量传输量。</p>
    <p><a href="measure-{tag}.json">查看全部九轮原始记录</a>　包含两个 HTML 文件的 SHA-256 校验值、浏览器版本和每帧采样值。</p>'''

def timings(report,versions):
    from statistics import median
    if report['html']!=dict(versions):return '<p>分段计时待复测。</p>'
    rows=[]
    for label,site,groups in [
        ('坡地 · 林木花草','hill','crown wood'),('坡地 · 地面','hill','soil'),
        ('坡地 · 天空','hill','sky'),('坡地 · 人物和动物','hill','figure'),
        ('坡地 · 动态投影','hill','figureDepth'),('坡地 · 草地计算','hill','compute'),
        ('坡地 · 草叶绘制','hill','blades'),('坡地 · 水面','hill','water'),
        ('湖心 · 水面','lake','water'),('湖心 · 草地计算','lake','compute'),
        ('转镜 · 倒影','turn','reflect')]:
        def value(ver):
            data=report['runs'][ver][site]
            if len(data)!=5:raise ValueError('Incomplete timestamp run')
            return median(sum(frame.get(k,0) for k in groups.split()) for frame in data)
        a,b=(value(v) for v,_ in versions)
        if min(a,b)<=0:raise ValueError('Missing pass '+label)
        rows.append(f'<tr><td>{label}</td><td>{a:.2f}</td><td>{b:.2f}</td></tr>')
    tag=versions[1][0].replace('.','')
    dives=[report['runs'][v]['dive'] for v,_ in versions]
    if any(len(samples)!=5 for samples in dives):raise ValueError('Incomplete dive timing')
    for key,title in [('benthos','湖床与岩体'),('diver','旅人'),('motes','气泡与悬粒'),('window','水面与散射'),('shoal','淡水鱼群')]:
        cells=[]
        for i,samples in enumerate(dives):
            if not i and key=='shoal' and 'shoal' not in samples[0]:cells.append('—')
            else:cells.append(f'{median(row[key] for row in samples):.2f}')
        rows.append(f'<tr><td>水下 · {title}</td><td>{cells[0]}</td><td>{cells[1]}</td></tr>')
    return f"""<h2 id="timing">时间花在哪里</h2>
    <p>在 {e(report['device'])} 下，用实验性 WebGPU 时间戳测量材质批次，单位为毫秒。各机位预热一帧，再取五帧中位数。两版都在水下 5.2 米处悬停，两版均绘制鱼群。坡地的林木、岩石和花草按同一组比较。云层和着色器内的阴影采样计入各自材质。湖心转镜时单列倒影更新。</p>
    <table><thead><tr><th>区域与阶段</th><th>v{versions[0][0]}</th><th>v{versions[1][0]}</th></tr></thead><tbody>{''.join(rows)}</tbody></table>
    <p>分段插入时间戳会影响调度，结果有波动，各行不能直接加成整帧。上表只列部分批次。<a href="passes-{tag}.json">下载全部分段记录</a></p>"""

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
    cards=[]
    for n,(title,hint) in enumerate(r['chapters'],27):
        path=f'views/master-{n}-{tag}.webp'
        cards.append(f'''<figure><a href="./?v={tag}&amp;play={n}"><img src="{path}" width="960" height="660" alt="{e(title)}"></a>
        <figcaption><small>0.1.{n}　</small><a href="./?v={tag}&amp;play={n}">{e(title)} ↗</a>
        <span>{e(hint)}</span><small><a href="{path}">进阶实景</a>　<a href="views/play-{n}-{tag}.webp">基础实景</a>　<a href="windvale-0.1.{n}.zip">本阶段单文件</a>　<a href="source-0.1.{n}.zip">源码</a></small></figcaption></figure>''')
    moments=[('wing','侧风里的选择','看下环的风。存下 110 分换一次冲刺，或继续连穿。'),('dial','转动日、海、叶','逐柱推演下一手。走近石柱才能拨动指针。'),('grid','量出埋点','试着找一个从甲1 走两步、从丁1 走一步都能到的格子。'),('pal','小杏的口令','点头记短哨，竖耳记长哨。等它停下再按顺序回应。')]
    trio=''.join(f'<figure><a href="views/trio-{key}-{tag}.webp"><img class="handheld trio" src="views/trio-{key}-{tag}.webp" width="393" height="852" alt="{name}"></a><figcaption>{name}<span>{hint}</span></figcaption></figure>' for key,name,hint in moments)
    shifts=[('run','冲刺时放线','命中、快提、控竿各亮一点。'),('pack','精选食材','背包星标按件计，存入仓箱也保留。'),('cook','两桌同时开火','点桌签切桌。小条看火候，底边看耐心。'),('menu','把果酱挂成招牌','下轮五桌里有两桌点它，记得留够库存。')]
    food=''.join(f'<figure><a href="views/table-{key}-{tag}.webp"><img class="handheld supper" src="views/table-{key}-{tag}.webp" width="393" height="852" alt="{name}"></a><figcaption>{name}<span>{hint}</span></figcaption></figure>' for key,name,hint in shifts)
    visits=[('ferry','渡口 · 清晨找汐生'),('rain','山雨 · 送货途中回棚避雨'),('market','午市 · 清梨和汐生到食摊'),('dinner','晚归 · 桌上开饭，檐下挂旗')]
    village=''.join(f'<figure><a href="views/village-{key}-{tag}.webp"><img src="views/village-{key}-{tag}.webp" width="960" height="660" alt="{title}"></a><figcaption>{title}</figcaption></figure>' for key,title in visits)
    fields=''.join(f'<figure><a href="views/field-{key}-{tag}.webp"><img class="handheld" src="views/field-{key}-{tag}.webp" width="393" height="852" alt="{name}"></a><figcaption>{name}</figcaption></figure>' for key,name in [('path','启程坡 · 靠近采集'),('lake','原地垂钓 · 抬竿看漂'),('bag','背包 · 选择鱼获加工')])
    body+=f'''<h1>{e(r["title"])}</h1><small>V{ver}　 /　 WEBGPU 实景</small>
    <nav><a href="{start}">从启程坡出发 ↗</a><a href="#bag">行囊与同行</a><a href="#trio">风痕寻迹</a><a href="#table">山海一席</a><a href="#village">松帆驿</a><a href="#roam">看竖屏实测</a><a href="#tour">十章玩法</a><a href="#compare">本机测帧</a><a href="#timing">分段耗时</a><a href="windvale-{ver}.zip">单文件包</a><a href="source-{ver}.zip">源码包</a></nav>
    <h2 id="bag">山野行囊 · 轻装同行</h2>
    <p>在野外靠近小杏，直接轻点它，或点背包上方的「小杏」。拖动视角、采集或钓鱼时都不会弹出同行选项。散步找到的松露会自动收进背包。</p>
    <section class="roam"><figure><a href="views/bag-walk-{tag}.webp"><img class="handheld bag" src="views/bag-walk-{tag}.webp" width="393" height="852" alt="小杏同行"></a><figcaption>草坡同行<span>靠近小杏时，互动位置留给沿途物品。</span></figcaption></figure>
    <figure><a href="views/bag-full-{tag}.webp"><img class="handheld bag" src="views/bag-full-{tag}.webp" width="393" height="852" alt="接近满载的随身背包"></a><figcaption>随身 47 件<span>选中红果，在详情下方食用、做果酱或存入仓箱。</span></figcaption></figure></section>
    <p>初始容量 48 件。点「行装」里的「买卖与扩容」，每次花 30 风币多装 16 件，最多 112 件。靠近木屋打开仓箱，可以存整叠，也可按背包空位取回。整叠寄售前可以取消。</p>
    <p>以上为 393 × 852 桌面 Chromium 软件 WebGPU 画面，固定起点，使用已有木屋、同行伙伴及多种物品的测试存档。<a href="windvale-{prev}.zip">回退 v{prev}</a></p>
    <h2 id="trio">风痕寻迹 · 飞行、星盘与小杏</h2>
    <p>从启程坡出发。东侧的旗旁选「逐风技巧赛」，西北的残卷旁选「星盘解谜」。给草坡上的幼鹿喂两颗红果，同行时在开阔处点它，选「默契训练」。手机点屏幕提示，键盘用 E 和 F。</p>
    <section class="roam">{trio}</section>
    <p>试试两趟不同的飞法。第一次沿金环飞，急弯前存分。第二次连续切入低处的青环，保留倍率追上一次的残影。漏环丢掉未存分，穿过至少六环才能结算。回到野外，掠地蓄满风可以平冲或拔高。</p>
    <p>星盘的三个指针按 0、1、2 循环。格图每步只走一格，不能斜走。最少步数解开机关、不看提示、第一次就挖对，可得巧解印。三种宝石可卖，也可以给小杏做坠饰。训练三趟后，出发前可选认土帮忙推理、拾果备菜或迎风练翼。</p>
    <nav><a href="./?v={tag}&amp;play=27">试飞 ↗</a><a href="./?v={tag}&amp;play=30">解星盘 ↗</a><a href="./?v={tag}&amp;play=32">找小杏 ↗</a><a href="windvale-{prev}.zip">回退 v{prev}</a></nav>
    <p>四张图来自桌面 Chromium 软件 WebGPU，视口 393 × 852。测试从已收养小杏的存档开始，固定起点，用游戏输入飞行、推演、步行试挖与吹哨。手机帧率及发热要在实际设备上验证。</p>
    <h2 id="table">山海一席 · 从鱼竿到灶台</h2>
    <p>第一次试试两味小馆。采四颗红果，钓一条鱼，在背包里做两份果酱和一份鱼汤。点「行装」里的「指路 · 食摊」，到村口选「野炊 · 开摊」。已有进度时先看菜单，三桌里可能有两桌点汤。</p>
    <section class="roam">{food}</section>
    <p>同样三份备菜，可以按顺序做，也可以先做汤，让果酱拿到配餐印。每种菜的完美、精选、配餐三枚印可分次积累。两星后可以投资菌床或果香钩，三连后能挑战主厨席。离开食摊前看一眼下轮预订，再决定去哪钓、田里种什么。</p>
    <p>以上为 393 × 852 桌面 Chromium 软件 WebGPU 实景。测试从已有木屋、扩充背包、原料和零风币的进度开始，固定移动至各地点，以游戏输入完成收获、烹饪、开摊、投资和再次营业。起步路线与后面的十章另测。<a href="windvale-{prev}.zip">下载 v{prev} 回退包</a></p>
    <h2 id="village">松帆驿的一天</h2>
    <p>沿路捡一颗红果和一份木料。在背包的「旅记」里点「村讯」，跟着罗盘去找清梨和汐生。走近交谈，把东西亲手交给他们。跟着看一次送货，或先去钓鱼，稍后到松帆驿取回礼。修过水车和鱼道再去试试。亲近达到 3 后，清梨会帮忙照料田畦，汐生会给远征避风灯添油。</p>
    <section>{village}</section>
    <p>每分钟换一次班。食摊开过张、完成过订单或交货后，晴天晚归时带两道不同的料理去聚餐。村讯可选「日光 · 跟随作息」。找齐残图或带回水下遗物后，到驿站读潮汐图，下一次远征的浓潮计时会放慢。</p>
    <p>上图为桌面 Chromium 软件 WebGPU 实景，固定机位并推进游戏时间。前两张从旧存档补给开始，后两张使用已有订单、修复和寻宝进度的存档。回礼和晚餐通过现场操作结算。<a href="windvale-{prev}.zip">下载 v{prev} 回退包</a></p>
    <p>先沿小路走。红果在身前偏右，木料和晶砂在下一个坡口。走到青岚湖岸就能拿竿，手指按提示蓄力、抛竿，沉漂后点提竿，按住收线，张力到红区前松手。前后移动或点收竿结束，鱼上钩后左右控竿。</p>
    <h2 id="roam">不打开旅记，从出发到第一条鱼</h2>
    <section class="roam">{fields}</section>
    <p>以上为 Chromium 的 393 × 852 竖屏操作实景。背包会显示品种、重量纪录、售价和可做的料理。走到村东的小院能搭屋，田边可以播种、施肥和收割。试试把金麦做成面包，和鱼汤一起带到灶边上桌。游戏进度保存在本站的浏览器里。</p>
    <p>朝坡边跳起，再点跳跃展开翼。左右连续盘旋，按住俯冲提速，放手拉起，摇杆后拉减速。启程坡东面的两面旗可直接进入计时赛。背包里的旅记保留沿途指引和旧版快捷入口。打开地图可以点选路标，滑翔时低空掠过可蓄风拔高。以下章节卡片直接打开当前版旅记，下载链接保留各阶段原文件。</p>
    <p>十章连续测试从旧主线存档出发，核对失败、重试、收益、物品消耗、刷新与清档。WebGPU 和 WebGL2 使用同一路线。测试环境为桌面 Chromium 软件渲染，不能据此判断真实玩家是否愿意反复挑战。</p>
    <h2 id="tour">十章进阶与山海接力</h2>
    <p>打开背包的「印记」页。每枚印记在村南点亮一盏灯。四盏后到灯门开跑，自选顺序经过石阵、草坡、东林与湖畔，90 秒内回到起点。七盏可以借风起跑，十盏后可以在灯门自由起飞。键盘用 E 和 F 操作主副提示，手机直接点提示。</p>
    <section><figure><a href="views/ledger-{tag}.webp"><img src="views/ledger-{tag}.webp" width="960" height="660" alt="十枚山海印记"></a><figcaption>风物印记 · 在背包查看进度</figcaption></figure><figure><a href="views/lantern-{tag}.webp"><img src="views/lantern-{tag}.webp" width="960" height="660" alt="点满十盏灯的村南灯门"></a><figcaption>村南灯门 · 十盏齐明</figcaption></figure></section>
    <p>印记与灯门、下方各章进阶画面来自同一份进阶测试存档，起始已建木屋、收养小杏、修好风门并备有物资。测试用固定起点、游戏时间和输入验证操作与结算。点击图片打开对应旅记，进度沿用你的本机存档。<a href="windvale-{prev}.zip">下载上一版 v{prev} 回退包</a></p>
    <section>{''.join(cards)}</section>
    <h2>双后端复验</h2>
    <nav><a href="./?v={tag}&amp;gpu=safe">兼容 WebGPU</a><a href="./?v={tag}&amp;backend=webgl2">手选 WebGL2</a><a href="./?v={tag}&amp;taa=1">时域抗锯齿</a><a href="./?v={tag}&amp;shoal=cave">自由潜水</a><a href="#edges">画质对照</a></nav>
    <p>如果手机出现 Metal 编译错误，游戏会自动尝试一次兼容 WebGPU。也可直接点上方兼容入口，使用顶点草地和解析水纹。兼容档暂时关闭时域、柔化和 GPU 测时。行旅设置可重试标准模式。若仍失败，请展开「技术详情」查看错误末尾。</p>
    <p>已在软件 WebGPU 中模拟编译失败，并用 Naga 检查 Metal 源码转换。v0.1.24 已有 iPhone 16 Pro 标准 WebGPU 运行反馈。新版潜水性能与发热仍待真机复验。下方本机对照使用标准模式，旧版或新版无法运行时，可直接用兼容入口。</p>
    <video style="max-width:536px;margin:auto" width="640" height="800" playsinline muted controls preload="none" poster="views/duet-{tag}.webp" src="views/trail-{tag}.mp4"></video>
    <p><a href="views/trail-{tag}.mp4">播放八秒同步对照</a>　上方为默认原画，下方加了时域抗锯齿。两边都是 WebGPU，镜头、动作和时间相同。前四秒看穿环与俯冲，后四秒看沉星任务中的穿洞和解印。实录取自游戏画布，不含界面。固定时间步长录制，隐藏操作界面，无声音。短片播放速度与设备帧率无关。</p>
    <h2>移动时的画面误差</h2>
    <p>320 × 518 固定路线，边走边转镜，再停步。用相同动作和时间的 640 × 1036 画面缩小作为参照。数值越低，越接近参照。第二列误差衡量单帧差异，第三列衡量相邻两帧误差的变化，可帮助检查闪烁。</p>
    <table><thead><tr><th>WebGPU 模式</th><th>全图误差</th><th>帧间变化</th></tr></thead><tbody><tr><td>原画</td><td>5.527</td><td>7.508</td></tr><tr><td>细边柔化</td><td>5.146</td><td>6.923</td></tr><tr><td>仅镜头重投影</td><td>5.036</td><td>6.568</td></tr><tr><td>时域含运动矢量</td><td>5.005</td><td>6.521</td></tr></tbody></table>
    <p>以上为软件渲染的 RGB 均方根误差。时域处理用深度找回上一帧的对应像素。快速转头或传送后重新采样。人物和动物使用前帧关节位置，草叶按种子匹配，花草树叶按风摆回查。相比只跟踪镜头，旅人区域的帧间误差从 9.763 降到 9.614，近草从 7.036 降到 6.977。远山从 3.860 变为 3.862。水面与透明特效仍按镜头和颜色变化处理。可在「行旅设置」中开关。</p>
    {phone}
    <h2>近草与高分辨率参照的差异</h2>
    <p>在 Chromium 软件渲染环境下，取画面下方近草区域，与宽高各两倍的 WebGPU 原画缩小后比较。RGB 三通道中最大的均方根误差越低，越接近这张参照图。结果只适用于这两个机位。</p>
    <p>按 WebGPU 原画、WebGL2、WebGPU 柔化的顺序，开场为 6.18、5.85、5.74，坡地为 6.05、5.94、5.58。柔化默认关闭，性能表使用默认原画。</p>
    <h2>在游戏里连续测一分钟</h2>
    <p>用 Safari 进入启程坡，等半分钟，打开「行旅设置」并向下滚动。点「测帧 · 60 秒」后先预热 5 秒，再开始统计。保持同一方向和画质，结束后回到设置查看首尾各 15 秒帧率、平均帧率和分辨率。支持时间戳的 WebGPU 还会显示主绘制通道的中位耗时，排除计算、倒影和后处理。P99 反映较慢的那部分帧，数值越低越好。记录只保留在当前页面。</p>
    <p>平时默认智能帧率，操作时最高 60 帧，停留四秒后最高 30 帧，二十秒后最高 20 帧。自动画质连续三次低于 43 帧时会暂限 30 帧，20 秒后恢复尝试。长时间游玩可以点两次「帧率 · 智能」，选择「上限 30」。测帧时固定当前分辨率并暂时解除限帧。此模式适合检查卡顿，评估发热请回到日常模式。</p>
    <h2>开场对照</h2>
    <p>水下使用独立图层，首次潜水才创建。开场仍用原来的地面与阴影。30 条鱼共用一次绘制，远离湖心时停止模拟。石窟与湖床合批，自由潜水保留原有 5 次绘制和 60354 个三角形。任务遗迹仅参与本次潜水。草地历史按每丛六个向量保存，满档额外缓冲为 1.84 MB。每丛草有 9 个顶点。WebGPU 沿视线检查整丛草的覆盖范围，只有确实被地形完全挡住时才额外剔除。相机位于洞口或贴地时保留更多余量。WebGL2 继续在顶点着色器中使用同一套公式。</p>
    <p>两版均为 Chromium 软件 WebGPU，393 × 852，四倍抗锯齿。批次基准版原画、本版原画、本版时域三档各启动三次，轮换顺序测试，原地和转镜各取 18 帧中位数，计时包含等待 GPU 完成。本轮云端可用算力波动明显，绝对毫秒数不能与以往验收页直接对比，亦无法代表 iPhone 的帧率、温度或功耗。</p>
    {stats}
    <p>开场、坡地、集市、湿地、湖面、洞口、林下、折返和雨天的固定画面对比均通过。单通道平均绝对误差上限为 2，均方根误差上限为 8。默认关闭细边柔化。九处 WebGPU 机位与上版对照，单通道平均绝对误差和均方根误差均在验收线内（色值范围 0 至 255）。</p>
    <p>主画面统计不含阴影和倒影。首帧总量包含离屏绘制。写入量只统计缓冲区，排除纹理。测试方法见<a href="standard.html">制作标准</a>，可下载<a href="windvale-{prev}.zip">v{prev} 基准版</a>。主线沿用旧档，十章共用单独的成长档。</p>
    <h2>十二处固定机位</h2>
    <p>点开图片查看原图，前六张复看陆地和水面，后六张检查水下照明、石窟和鱼群。</p><section>'''
    for i,(key,title,desc,_) in enumerate(r['views'],1):
        path=f'views/{key}-{tag}.webp'
        body+=f'''<figure><a href="{path}"><img src="{path}" width="960" height="660" alt="{e(title)}"></a>
        <figcaption><small>{i:02d}　</small>{e(title)}<span>{e(desc)}</span></figcaption></figure>'''
    body+='</section>'
    if r.get('panels'):
        pictures=''.join(f'<figure><a href="views/ui-{key}-{tag}.webp"><img class="handheld" src="views/ui-{key}-{tag}.webp" width="393" height="852" alt="{e(name)}"></a><figcaption>{e(name)}</figcaption></figure>' for key,name in r['panels'].items())
        body=head+f"""<h1>{e(r['title'])}</h1><small>v{ver}　/　界面更新</small>
        <nav><a href="{start}">从启程坡出发</a><a href="./?v={tag}&amp;play=28">集市</a><a href="./?v={tag}&amp;play=32">森林伙伴</a><a href="windvale-{ver}.zip">游戏包</a><a href="source-{ver}.zip">源码包</a></nav>
        <p>探索时点地图或旅册。图册顶部能在地图、旅记、背包和设置之间切换。地图里的任务页可看主线进度和当前追踪。</p>
        <section class="roam">{pictures}</section>
        <p>桌面 Chromium 软件 WebGPU，393 × 852。使用已收养小杏、已训练并备有物资的测试进度。实测标路、主线、切换分类、交易、伙伴培养、画面设置和读档。横屏及 WebGL2 另测。</p>
        <p>本期未重新采集整套性能数据与岛屿影片。<a href="compare-{prev.replace('.','')}.html">查看上一版实景和历史测试</a>　<a href="windvale-{prev}.zip">下载 v{prev}</a></p>{phone}"""
    if r.get('motion'):
        pictures=''.join(f'<figure><a href="views/motion-{key}-{tag}.webp"><img src="views/motion-{key}-{tag}.webp" width="480" height="600" alt="{e(name)}"></a><figcaption>{e(name)}</figcaption></figure>' for key,name in r['motion'].items())
        body=head+f"""<h1>{e(r['title'])}</h1><small>v{ver}　/　动作与滑翔</small>
        <nav><a href="{start}">从启程坡出发</a><a href="./?v={tag}&amp;play=27">追风者</a><a href="windvale-{ver}.zip">游戏包</a><a href="source-{ver}.zip">源码包</a></nav>
        <p>试试在坡草间疾跑后松开摇杆。空中展开风筝翼，左右盘旋，按住疾跑俯冲，松手借速度拉升，摇杆后拉可减速。</p>
        <video style="max-width:480px;margin:auto" width="480" height="600" controls playsinline muted preload="metadata" poster="views/motion-bank-{tag}.webp" src="views/movement-{tag}.mp4"></video>
        <section class="roam">{pictures}</section>
        <p>短片为软件 WebGPU 固定步长实录，依次展示走跑停步、自由滑翔俯冲与转弯。录制无声，播放速度与设备帧率无关。</p>
        <p><a href="measure-{tag}.json">开场工作量与耗时原始数据</a>　<a href="passes-{tag}.json">分段计时原始数据</a>　<a href="compare-{prev.replace('.','')}.html">上版界面</a>　<a href="windvale-{prev}.zip">下载 v{prev}</a></p>{phone}"""
    if r.get('encounters'):
        pictures=''.join(f'<figure><a href="views/coast-{key}-{tag}.webp"><img src="views/coast-{key}-{tag}.webp" width="480" height="600" alt="{e(name)}"></a><figcaption>{e(name)}</figcaption></figure>' for key,name in r['encounters'].items())
        body=head+f"""<h1>{e(r['title'])}</h1><small>v{ver}　/　沿岸偶遇</small>
        <nav><a href="{start}">从启程坡出发</a><a href="windvale-{ver}.zip">游戏包</a><a href="source-{ver}.zip">源码包</a></nav>
        <p>向启程坡东侧散步，留意藤绳里的动静和浅湾浮木。摸到线索后，可在旅记里查看沿岸见闻。想碰见自然阵雨和山雾，可在设置里选择自动天气。</p>
        <section class="roam">{pictures}</section>
        <p>实景取自桌面 Chromium 软件 WebGPU。双后端验证救助、打捞、拒绝交易、天气窗口、刻石顺序和读档。<a href="compare-{prev.replace('.','')}.html">上一版实景</a>　<a href="windvale-{prev}.zip">下载 v{prev}</a></p>{phone}"""
    if r.get('economy'):
        pictures=''.join(f'<figure><a href="views/guild-{key}-{tag}.webp"><img src="views/guild-{key}-{tag}.webp" width="393" height="852" alt="{e(name)}"></a><figcaption>{e(name)}</figcaption></figure>' for key,name in r['economy'].items())
        body=head+f"""<h1>{e(r['title'])}</h1><small>v{ver}　/　经营与成长</small>
        <nav><a href="{start}">从启程坡出发</a><a href="windvale-{ver}.zip">游戏包</a><a href="source-{ver}.zip">源码包</a></nav>
        <p>打开「旅记 → 松帆商会 → 群岛商路 → 行商」。开一条商路就能遇见岑舟。点指路，去彩旗下挑选货样。带着图纸和两地特产进工坊，把双港货印做出来。</p>
        <section class="roam">{pictures}</section>
        <p>实景取自桌面 Chromium 软件 WebGPU。使用备有材料和声望的测试存档。双后端复核四站巡行、限购、图纸制作、双港联单与旧档。<a href="compare-{prev.replace('.','')}.html">上一版实景</a>　<a href="windvale-{prev}.zip">下载 v{prev}</a></p>{phone}"""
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
