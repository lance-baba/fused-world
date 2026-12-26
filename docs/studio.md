# 在自己电脑上做一期视频

**P3.7 快速入口**　[四版中文解说、对比、盲看和换声](P3.7.md)。打开 Compare.html。

**P3.6 快速入口**　[七份旧回放的自动选材、三条竖屏试播、随机试映与本地换旁白](P3.6.md)。在本地运行 npm start 后访问 /screening，或双击 Screening.html。

这是单机工具。手机只游玩、记录、导出。台式机或笔记本负责选片、重拍和配音。个人录音、账号与电脑路径不进入录制包。把自己的文件放在 local/，不要提交到公开 Git。

## 只想玩和看回放

1. 下载 tiny-planet 分支整个 ZIP 并**解压**，用桌面 Chrome 或 Edge 打开 TinyPlanet.html。游戏不依赖 CDN。若浏览器限制本地文件，请用完整版仓库运行 `node scripts/serve.js`，打开终端显示的本机地址。同源存档才互通。
2. 手机或桌面游玩时，右上角摄像机图标打开制作室。选“导出录制包”，把 .take.json 保存到本机，例如 local/my.take.json。可通过系统文件传输在设备之间复制。
3. 换电脑后在同版本游戏的制作室点“只读回放”，选择这个文件。拖进度条，退出后回到原本的村庄。没有现成存档就用 examples/river.json，内含 175 秒演示，约第 95 秒房屋进水，约第 128 秒迁居。
4. 暂停时的真实等待不计入模拟时长，8× 的操作按正常模拟时间重放。录制包保留关键镜头，不录屏、不录麦克风、不包含 UI 或已生成的视频。场景随机种子、操作和镜头记录本身也可能反映个人行为，请勿将私人的录制包提交仓库。

## 第一次在电脑上运行工具

安装 Node.js 22 或更高版本。Windows 用 PowerShell，macOS 用终端，先进入含 package.json 的文件夹。以下命令每行单独执行。若 Windows 拦截 npm.ps1，可使用 npm.cmd。只做核验、事件表和归档不需要安装插件。

```sh
node studio/make.js verify examples/river.json
node studio/make.js archive examples/river.json local/episode01
node studio/make.js draft examples/river.json local/notes --start 90 --end 135
```

- verify 用该版本模拟规则重新计算所有事件。与记录不符时停止。该检查验证一致性，不能证明文件来源。只处理自己信任的文件。
- archive 把当期离线游戏、规则、命令行工具、锁文件和录制包一起保存。**拍摄前就做一次**，之后可在归档目录里把命令中的 examples/river.json 换为 world.take.json。规则改变后用当时的工具打开。它不包含 Node、Chrome、FFmpeg 和录音。
- draft 生成 events.csv、timeline.json、guide.srt，片内秒数从 0 起。事件表涵盖该区间的所有事实，字幕是关键事件的提示稿。可以交给撰稿人改口吻，再自行录音。没有重要事件时字幕可为空。草稿不替你编造人物的心理和台词。
- 每次用一个新目录。工具遇到已存在的目录会停止，防止覆盖人工剪辑。

## 无界面重拍

另需安装 Chrome、FFmpeg 与 ffprobe，并让终端能找到它们。第一次安装 Node 依赖需要网络。使用电脑现有的 Chrome，不下载浏览器。默认 WebGL2 离线逐帧录制，页面只在本机回环地址短暂提供。

```sh
npm ci
ffmpeg -version
ffprobe -version
node studio/make.js render examples/river.json local/test --start 94 --end 96 --width 640 --height 360 --fps 12
node studio/make.js render examples/river.json local/main --start 90 --end 135
node studio/make.js render examples/river.json local/portrait --start 90 --end 100 --width 1080 --height 1920 --person 5
```

默认 1920 × 1080、30 fps，生成 silent.mp4 及同时间轴的事件和字幕。先试两秒再决定是否长时间渲染。关掉屏幕录制软件，逐帧输出不依赖实际游玩时的设备帧率。

| 参数 | 作用 |
|---|---|
| --start / --end | 模拟时间的起止秒，左闭右开。超界拒绝 |
| --view recorded | 按游戏的镜头关键帧重演，默认方式 |
| --view valley | 重拍固定河湾全景 |
| --view orbit | 重拍星球环绕镜头 |
| --person 0 至 23 | 跟拍居民，优先于 view。跟拍不自动绕开所有树木 |
| --width / --height / --fps | 偶数边长 240 至 3840，帧率 1 至 60，量力而行 |

Chrome 没装到默认位置时，可设环境变量 CHROME_PATH 为浏览器可执行文件路径。macOS 示例为 `export CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"`。PowerShell 示例为 `$env:CHROME_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe"`。

## 自己配音或交给剪辑软件

将 silent.mp4 和 guide.srt 拖到剪辑软件时间线起点。录好人声，配上有权使用的音乐和音效。当前录制不包含游戏合成环境音，需要在本机另做声音设计。也可以导出已混好的单条 WAV，从第 0 秒开始，运行下列命令合成。

```sh
node studio/make.js mix local/main/silent.mp4 local/voice.wav local/final.mp4
```

此命令保留输入视频画质，音频转 AAC，短音轨补静音，长音轨拒绝截断。字幕仍是单独文件。不会覆盖现有视频，不调用在线语音或自动发布。当前尚未加入自动故事编排、旁白生成、分轨混音或云端服务。

## 给剪辑师的练习素材

直接把 examples/river.mp4 和 examples/river.srt 拖入同一条时间线，从零对齐。样片没有声轨，字幕是一份为这段片子另写的试读词，可以按自己的语速改。原片在 examples/river.json 里，下面四个片段都采用 recorded 镜头。用 render 分段输出时设置 `--width 768 --height 432 --fps 18`，按表中顺序衔接即可重拍。每段自动生成的 guide.srt 从该段开头起算。

| 成片位置 | 原始时间（秒） | 查证点 |
|---|---|---|
| 0–7 秒 | 0–7 | 第 1.5 秒选浅滩，需木料 3 份 |
| 7–10 秒 | 13–16 | 第 14.3 秒新屋落成 |
| 10–14 秒 | 93–97 | 第 94.8 秒进水 |
| 14–18 秒 | 126–130 | 第 128.2 秒迁居完成，高坡需木料 6 份 |

样例只用于学习剪辑。三次输入、摄像机和片段由人指定，故事的结果由世界规则计算。发布时请保留实际来源信息，区分手玩、预设输入演示和后续的智能玩家。

## P2 · 让两位新手分别跑一局

只看现成回放可以打开游戏的摄像机按钮。需要在自己的电脑批量生成时，进入完整源码目录，先执行 npm ci。以下命令会用两种性格分别试玩同一世界，生成独立录制包。无需录屏、账号或付费模型。

```sh
node studio/play.js both local/pair --seed 42 --variation 17
node studio/play.js audit local/pair/scout.take.json
node studio/make.js archive local/pair/scout.take.json local/episode02
node studio/make.js draft local/pair/scout.take.json local/voice02 --start 94 --end 110
node studio/make.js render local/pair/scout.take.json local/shot02 --view player --start 94 --end 110
```

- **both** 同时指定两种性格。也可单独选择 scout（阿野）或 keeper（予安）。默认 190 秒，`--seconds` 接受 1–420 的整数。
- **seed** 指定世界。**variation** 调整这一次的个人差异。两者都接受 1 到 4294967295 的整数。只改变前者就能观察同一玩家碰到不同天气的反应。
- **width 与 height** 是模拟时的视口，默认 960 × 540。制作竖屏节目时，建议先用 `--width 393 --height 852` 试玩，再按相近比例导出。重拍能换画幅，不能让人当时看到画面外的东西。
- **audit** 在相同代码、依赖与数值环境中重新运行玩家并比对全部记录。遇到差异先保存原件，仍可用录制时封存的页面查看。封存包含回放页和制作工具，若要复算当年的策略，请同时保留该版本源码或 Git 提交号。
- **player** 按原镜头拍摄并保留选址时的木架，默认 recorded 会隐去木架。两种模式都不烧录文字。若要复现分屏样片，分别渲染两份示例的 18–42 秒，画幅 704 × 396，15 fps，然后在剪辑软件里上下排列，保留各自来源。
- **声音和证据**　guide.srt 与 events.csv 记录实际发生的事。reactions.srt 是试玩时的主观短句，会有猜错和改口。player.json 能查当时的动作和所见，跨选段的引用在完整录制包的 pilot.decisions 里。写解说前先确认事实，不要把两次试玩剪成一人的经历。配音、混音继续按上文完成，公开视频标明 AI 试玩。

## P3 · 只讲一个人的经历

先选录制包，再选要讲的人。以下例子取岚生送花前后的 15 秒。编号从 0 开始，阿禾是 0，青棠是 1，岚生是 2，叶秋是 8。

```sh
node studio/make.js verify examples/p3/move.json
node studio/make.js draft examples/p3/move.json local/flowers-notes --start 43 --end 58 --story 2
node studio/make.js render examples/p3/move.json local/flowers-film --start 43 --end 58 --story 2 --width 768 --height 432 --fps 18
```

- **--story 2** 筛选字幕，保留岚生在场、亲手做的事，以及自己家的建成、进水。原有镜头不变。想让镜头也追着他走，用 **--person 2**。默认跟拍对象也是字幕主角。未选人时字幕按全局事件取舍。
- **people.json** 给出片段结束前的人物、亲属身份、职业、工作次数、见面次数、熟人和片内事件编号。earlier 是片前线索，可查到叶秋何时送木。世界经历和镜头里看得见的内容须分开核实。旧规则片段不补写家庭经历。
- **events.csv** 和 **timeline.json** 保留这段时间发生的所有事，包括别家的活动。**guide.srt** 是可选的事实提示。此例在片内 7.9 秒出现送花。压制视频时没有烧录字幕，能换口吻、另配声音。样片与同名字幕在 examples/p3 目录。
- **archive** 会复制相应模拟规则和制作脚本。可在离线电脑上继续核对和写稿。渲染需要本机浏览器、依赖和 FFmpeg，每次输出用新的目录。

## P3.5 · 把两次相遇剪成一段

[20 秒无声画面](../examples/p35/encounter.mp4)与[独立字幕](../examples/p35/encounter.srt)同名，建议放在同一目录。原片由同一局中的两段各十秒拼接而成，中间省去了 47.1 秒。小榆穿白衣，帽子上有绿色装饰。阿禾穿红衣，戴红色装饰。两人的左右位置在换镜头后保持不变。

先用下面两条命令核对第二幕。只用 Node.js 即可，不需要配音服务。

```sh
node studio/make.js verify examples/p35/encounter.json
node studio/make.js draft examples/p35/encounter.json local/p35-notes --start 82.5 --end 92.5 --story 0
```

看 local/p35-notes/people.json。earlier 里的 297.0 能追到第一次陪伴。relationships 中，阿禾编号为 0，小榆编号为 3。feeling 是剪辑结束前最后一步的状态。guide.srt 只在这一幕的第 4.3 秒出现提示，不会把上一次的字幕也再播一次。

重拍时保留录制包里的取景。可按需改分辨率，以下命令与样片的两个片段一致。

```sh
node studio/make.js render examples/p35/encounter.json local/wheat --start 25.4 --end 35.4 --story 0 --width 854 --height 480 --fps 20
node studio/make.js render examples/p35/encounter.json local/rain --start 82.5 --end 92.5 --story 0 --width 854 --height 480 --fps 20
ffmpeg -n -i local/wheat/silent.mp4 -i local/rain/silent.mp4 -filter_complex "[0:v][1:v]concat=n=2:v=1:a=0[out]" -map "[out]" -an -c:v libx264 -crf 21 -pix_fmt yuv420p -movflags +faststart local/encounter.mp4
```

把第二段的字幕整体向后挪十秒即可对齐。小榆在 28.8 秒先到，等了阿禾 0.9 秒。到了田埂上，阿禾在 85.4 秒先到，等了小榆 1.4 秒。如果给这两段另录解说，可以从观察者的视角开口。

> 我一开始还以为，白衣服那个就是过来歇个脚。你看，他偏偏在阿禾旁边坐下了。后来雨一下，我才发现，欸，怎么这回等人的，换成阿禾了？

这是给后期试读的旁白。人物没有讲过这段话。若需核对谁先走到田埂，把播放位置拖回第二幕开头，逐步看两人的动作。
