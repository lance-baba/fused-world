# 风有回音 · 情境乐章

七首原创配乐共 5 分 10 秒。曲谱与演奏见 moments.py，沿用下列 CC0 乐器采样。雨声 patina 由三层随机落点与共鸣合成。

# 群岛四时 · 六首原声曲

新增五首各 48 小节，曲谱及演奏见 album.py。雪线以北 1:48、晴岬面包香 1:16、雾松的回信 1:34、潮水托起白帆 1:28、月亮睡在湖心 1:54。共用下列乐器采样。

# 风停在你身旁 · Windvale

原创配乐，D 大调，6/8 拍，80 小节。弱奏立式钢琴、竖琴、长笛、大提琴和小提琴分部。演奏的音高、时值、分部、混响和母带处理见 render.py。

[VS Chamber Orchestra Community Edition](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e)，[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。Recorded by Sam Gossner & Simon Dalzell. Sample cutting by Elan Hickler / Soundemote.

环境录音取自 [Blanket 音源清单](https://github.com/rafaelmardojai/blanket/blob/0555c2f8df2c3e250279703e79cecf9c349fd7db/SOUNDS_LICENSING.md)。仅使用标记为 CC0 或公共领域的声音。经截取、均衡、交叉淡化、混音与转码。

- 鸟鸣 [kvgarlic](https://freesound.org/people/kvgarlic/sounds/156826/)，风声 [felix.blume](https://freesound.org/people/felix.blume/sounds/217506/)，Porrumentzio 编辑，CC0。
- 溪流 [gluckose](https://freesound.org/people/gluckose/sounds/333987/)，CC0。
- 夜虫 [Lisa Redfern](https://soundbible.com/2083-Crickets-Chirping-At-Night.html)，炉火 [ezwa](https://soundbible.com/1543-Fireplace.html)，人声 [stephan](https://soundbible.com/1664-Restaurant-Ambiance.html)，公共领域。

在仓库的 windvale 目录里执行以下命令可重新制作。依赖 Python、NumPy、SciPy、FFmpeg、curl。第一次下载约 104 MB 素材。网站使用已渲染的 MP3，无须下载乐器库。

    python3 score/fetch.py /tmp/windvale-samples
    python3 score/render.py /tmp/windvale-samples
    python3 score/album.py /tmp/windvale-samples
    python3 score/moments.py /tmp/windvale-samples
    python3 build.py
    python3 score/pack.py
