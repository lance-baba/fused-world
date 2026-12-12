# 融合世界 v5.4.2 · WebGPU 海岛

主世界默认使用 WebGPU 和 Bottle Sea。动态分辨率降到底后，若帧率持续 8 秒低于 24 FPS，页面会询问是否切换到 WebGL2。只有确认后才会重新加载。设备不支持 WebGPU 或设备中断时也可选择重试或使用兼容模式。

[打开主世界](https://lance-baba.github.io/fused-world/scene.html?view=island&v=542) · [海洋计时](https://lance-baba.github.io/fused-world/test.html?view=island&v=542)

![WebGPU 海岛](docs/gpu-sea.webp)

[发展路线](https://lance-baba.github.io/fused-world/roadmap.html) · [完整开发框架](https://github.com/lance-baba/fused-world/blob/main/ROADMAP.md) · [手机验收页](https://lance-baba.github.io/fused-world/) · [风车湾](https://lance-baba.github.io/fused-world/scene.html?view=mill) · [海雾中的钟楼村](https://lance-baba.github.io/fused-world/scene.html?view=chapel&weather=fog) · [15 秒计时](https://lance-baba.github.io/fused-world/test.html?view=flight) · [下载两个单文件 HTML](https://lance-baba.github.io/fused-world/fused-world-v5.4.2.zip)

## 从草坡到浅水 · v5.4.2

[沿岸徒步](https://lance-baba.github.io/fused-world/scene.html?view=walk&v=542) · [草地近景](https://lance-baba.github.io/fused-world/scene.html?view=grass&v=542) · [潮线](https://lance-baba.github.io/fused-world/scene.html?view=tide&v=542) · [岸边测速](https://lance-baba.github.io/fused-world/test.html?view=tide&v=542)

| 旅人 | 草坡 | 潮线 |
| --- | --- | --- |
| ![从草坡出发](docs/walk-542.webp) | ![草叶和根部](docs/grass-542.webp) | ![海浪薄层](docs/tide-542.webp) |

旅人沿用原有骨架和配色。分段曲面塑造衣领、袖口、鞋底、背包和卷毯。鞋底接触阴影跟随踝关节与地形坡度。走动时草叶从根部弯曲，根部遮光根据实际草丛分布烘焙一次。进入浅水，每只脚各留一圈逐渐消退的波纹。

「潮线」位于主岛徒步起点前方的缓坡沙滩。Bottle Sea 的水层、泡沫和沙面共用浪头高度，沙面还参考 1.15 秒前的水位模拟退水。主体海浪仍用原来的三层频谱。关闭内陆扩展保留旧海岸，NSO 的水面算法保持原样。

在 404 × 720 的 Chromium 软件 WebGPU 固定画面中，徒步起点从 25 次绘制、460,777 个三角形变为 26 次、461,927 个。草地近景两版均为 43 次、770,188 个。计数不含额外着色成本，iPhone 16 Pro 的帧时仍需真机验证。

用 `python3 tools/check-explorer.py` 和 `--compat` 分别检查脚底投影、左右落水点与离场清理。用 `python3 tools/check-motion.py` 检查俯拍稳定性和近岸 5 秒变化。加 `--shots 已有目录` 可保存每半秒采样的原图。

## 小丑鱼与海葵

[潜入珊瑚礁](https://lance-baba.github.io/fused-world/scene.html?view=reef&v=542) · [8 秒动作预览](https://lance-baba.github.io/fused-world/reef-541.mp4) · [手机计时](https://lance-baba.github.io/fused-world/test.html?view=reef&v=542)

从「下海游泳」起点向下潜也能到这片礁区。第一人称靠近小丑鱼时自动对焦。想看整片珊瑚，向后游或切换到跟随视角。预览使用 Chromium 软件 WebGPU 按固定时间步长导出，24 帧每秒是播放速度。手机实测请在计时版「设置」里选择「测试 15 秒」。

### 水下近景质量基准 · v5.4.1

| 侧面 · 观察鳞列和鳍根 | 转向 · 观察尾柄和鳍膜 | 迎面 · 观察眼睛和双侧胸鳍 |
| --- | --- | --- |
| ![小丑鱼侧面](docs/fish-reef.png) | ![小丑鱼转向](docs/reef-541-turn.png) | ![小丑鱼迎面游来](docs/reef-541-face.png) |

后续近景鱼种以这组画面和连续动作作为最低参照。每种鱼应有符合自身解剖的体型、口眼比例、鳍位和推进方式。侧看能见到鳞片随光线改变明暗，转身时鳍根连续，减速和悬停时有细小的姿态修正。逆光下仍能分辨薄鳍、眼球和身体的材质。连续看完整段，检查侧滑、突然掉头、鳞片闪烁、景深跳动以及与环境的穿插。新增鱼种单独留同等景别的三视图及动作片段。

在完整仓库中构建后运行以下检查。画面测试使用 Chromium、Playwright 和 Pillow，另存视频时需要 FFmpeg。源代码压缩包不含参考媒体，可从仓库的 `docs/` 取得三张 PNG。

```sh
node tools/check-patrol.cjs
python3 tools/check-reef.py
python3 tools/check-reef.py --compat
python3 tools/check-reef.py --video /tmp/reef.mp4
```

固定 540 × 960 竖屏、DPR 1，在第 0、40、134 帧检查同一场景。每通道平均绝对色差须低于全图 3、鱼体区域 5（满值 255）。参考图取自软件 WebGPU，WebGL2 复用同一套。仅在明确升级基准、审阅新旧画面和动作后使用 `--record`，同时审查并更新 `tools/verify-release.py` 中的参考图摘要。自动比对用于发现同场景回退，新增物种按上述标准独立审阅。

v5.4.1 的参考帧含微距合成，共 17 次绘制、168,342 个三角形。守住现有上限 20 次绘制、少于 175,000 个三角形。运动测试以每秒 60 步模拟一小时，检查速度、转向、俯仰和鳍的相位，另测受惊避让与复位。真机帧时按[验收标准](ROADMAP.md)单列。

## 海岛旅人

[徒步](https://lance-baba.github.io/fused-world/scene.html?view=walk&v=542) · [游泳](https://lance-baba.github.io/fused-world/scene.html?view=swim&v=542) · [石桥](https://lance-baba.github.io/fused-world/scene.html?view=trail&v=542) · [湖畔](https://lance-baba.github.io/fused-world/scene.html?view=lakeside&v=542)

在「设置 → 更多徒步起点」选择「海中观鱼」或「湖底观鱼」，以第一人称从水下约 2.6 米开始，拖动环视。海湾的海葵旁住着一条小丑鱼。先停在原地观察，慢慢靠近它会向海葵躲避。海里还有沙丁鱼、金纹海鲷、白海鲷、鲭鱼、海鲈、隆头鱼和石斑鱼，湖里有锦鲤、鲫鱼、草鱼和河鲈。

从「设置 → 更多徒步起点」选择探望小猫、花径寻兔、浅滩看鸭或山寺参道。靠近时动物会留意你，点「打招呼」挥手。选择「栈桥小坐」，点「坐看海湾」垂足休息，点「起身」或移动即可离开。电脑按 F 互动。经过锦鲤或海湾鱼群时，游动和涉水会惊动附近的鱼。

也可前往风车花径、葡萄园、山寺参道、古堡南门或码头街。点「第一人称」切换到旅人视角，点「跟随」切回，键盘可按 V。左侧摇杆移动，拖动画面转向，双指缩放。电脑按 WASD 移动、Shift 跑步、空格跳跃、Q 下潜、E 上浮、Esc 退出。陆地上点「动作」可切换姿势，移动后恢复。进入深水自动游泳，按住下潜或上浮。可在「设置」分别开启音乐和音效，调整总音量。

主角使用合并的关节网格与投影。地形采样覆盖主海岸、内陆与部分桥面、水乡台阶。主要房屋、树干和桥栏共用空间索引，镜头遇阻缩短距离。小型陈设与外岛的碰撞尚未全覆盖。运行 `node tools/check-paths.cjs` 检查碰撞和镜头。潜水使用局部海床、鱼群和水下光照，拾取为姿态演示。音乐和音效由 Web Audio 实时合成，初始关闭。运行 `python3 tools/check-explorer.py` 测试移动、动作、声音和入水流程，加 `--compat` 验证 WebGL2。

## 海岸与湖泊

Bottle Sea 的近岸几何起伏随网格间距衰减，远景按像素覆盖范围过滤水底、反光与泡沫。内陆远近两档网格沿水线保留相同三角形。生成地形时沿八个方向估计连续水面长度，写入地形纹理的透明通道，供波浪和泡沫共用。湖泊保留细纹，窄湾降低浪幅，外海保持原有三层波谱。

`node tools/check-shore.cjs` 检查湖心、桥下与外海的遮蔽差异，以及两档地形的水线三角形。`python3 tools/check-motion.py` 用 Chromium 软件 WebGPU 固定浪形后移动俯拍机位，统计相邻帧对齐后西岸区域的平均绝对色差。该指标只用于比较镜头移动时的稳定性，不能代表实际设备帧率。

## 各地风物

[![花田背后的风车与砖屋](docs/polder.webp)](https://lance-baba.github.io/fused-world/scene.html?view=polder)

| 地点 | 建筑和植物 | 近距离观察 |
| --- | --- | --- |
| [中国江南](https://lance-baba.github.io/fused-world/scene.html?view=jiangnan) | 马头墙、木格窗、沿湖水亭、垂柳与荷花 | [白鹭](https://lance-baba.github.io/fused-world/scene.html?view=egret) · [锦鲤](https://lance-baba.github.io/fused-world/scene.html?view=koi) |
| [日本奈良风格山寺](https://lance-baba.github.io/fused-world/scene.html?view=pagoda) | 三重塔、山门、参道石灯与樱花 | [梅花鹿](https://lance-baba.github.io/fused-world/scene.html?view=deer) |
| [荷兰花田](https://lance-baba.github.io/fused-world/scene.html?view=polder) | 八角木风车、阶梯山墙与花垄 | [奶牛](https://lance-baba.github.io/fused-world/scene.html?view=cows) · [郁金香](https://lance-baba.github.io/fused-world/scene.html?view=tulips) |

三处聚落取材自各地的建筑与自然景观，坐落在同一座虚构岛屿。打开「设置 → 各地风物」切换九个机位。轻点动物，它会转头看你。轻点锦鲤池或[海湾鱼群](https://lance-baba.github.io/fused-world/scene.html?view=shoal)附近的水面，鱼群会随波纹散开，再慢慢聚拢。

[![沿着海湾飞向山顶古堡](docs/overland.webp)](https://lance-baba.github.io/fused-world/scene.html?view=overland)

## 内陆漫游

[丘陵全景](https://lance-baba.github.io/fused-world/scene.html?view=valley) · [葡萄庄园](https://lance-baba.github.io/fused-world/scene.html?view=manor) · [七孔石桥](https://lance-baba.github.io/fused-world/scene.html?view=bridge) · [帆船小镇](https://lance-baba.github.io/fused-world/scene.html?view=quay) · [山顶古堡](https://lance-baba.github.io/fused-world/scene.html?view=fort) · [飞越山谷](https://lance-baba.github.io/fused-world/scene.html?view=overland)

风车湾后方长出一片丘陵。石桥横跨东侧潮汐水道，两岸是葡萄园和小镇。沿山路往上看，可以认出带圆塔和红旗的古堡。点「设置 → 内陆漫游」切换位置，拖动画面环视，双指缩放或平移。这里以观察和飞行为主，暂未开放地面步行或室内探索。

| [桥下的海湾](docs/bridge.webp) | [山顶古堡](docs/fort.webp) |
|:---:|:---:|
| ![石桥与水道](docs/bridge.webp) | ![古堡的塔楼](docs/fort.webp) |

- 按 2 米网格，在平均海平面上从风车湾向四邻连通区域采样。连片陆地投影面积从约 78,408 平方米增至 522,812 平方米，约为原来的 6.67 倍。该估算不计对面的 SDF 海岛、外岛和水面。
- 新增的坡地种有 869 株松树、936 株橄榄树和低灌木、68 株柏树和 798 株葡萄藤。近景复用 Golden Line 的枝叶图集。远处使用简化树冠，背向陆地时跳过整片丘陵的绘制。山谷单独缓存静态阴影，日照方向变化时更新。
- 默认开启扩展陆地，潮汐水道使用主世界的 Bottle Sea 海面。选择 NSO 时隐藏内陆，重新选内陆机位会切回 Bottle Sea。通过 [关闭内陆的入口](https://lance-baba.github.io/fused-world/scene.html?land=0) 可跳过地形生成，保留上一版的海岸和 15 航点巡航。

[![山谷全景](docs/valley.webp)](https://lance-baba.github.io/fused-world/scene.html?view=valley)

## 环岛飞行

[直接登机](https://lance-baba.github.io/fused-world/scene.html?view=flight) 后从村港外的空中出发，自动沿 21 个航点游览外岛、山谷和风车湾，一圈约三分钟。进入飞行时载入村港和 50 倍海域，退出后恢复进入前的两项开关，回到全景。

- 手机长按左右箭头转弯，按上下箭头升降。电脑用方向键或 WASD。操作任一方向就接管驾驶，点「自动巡航」从附近的航点继续。
- 拖动环视，跟飞时可双指或滚轮缩放。点「观景」看机头前方，再点「跟飞」看整架飞机。「暂停」只停飞机，海浪和天气会继续。手动高度最高 190 米，最低高度按区域从 52 米升至 96 米，接近场景边界会自动转回。当前只支持空中游览。

## 海面和草地

- 主世界用 WebGPU 和 Golden Line 大气。[海岛](https://lance-baba.github.io/fused-world/scene.html?view=island) 与[水边](https://lance-baba.github.io/fused-world/scene.html?view=shore) 默认使用从后发 Bottle Sea 移植的三层频谱、GPU 逆 FFT、白沫历史与水面着色。海岸场适配本场景的 SDF 主岛与滩地，倒影、浅水与风浪随光照和天气变化。原项目的船尾流、特写飞沫未接入。Bottle Sea 和 NSO 共用主世界渲染器。
- 在「设置 → 海洋」切换到[原海洋 NSO](https://lance-baba.github.io/fused-world/scene.html?view=island&sea=nso)。长波原先一直混入启动时的纹理，现按实际采样间隔轮换前后两帧，远海与近海共享纹理。两套海洋只更新当前显示的一套。
- [牧场](https://lance-baba.github.io/fused-world/scene.html?view=pasture) 与[近景](https://lance-baba.github.io/fused-world/scene.html?view=grass) 使用 Golden Line 的草叶、草穗、图集和风场。花径留出走道，新增草丛按距离渐隐，飞行时跳过近景草叶。原有树木模型和光照轨道保留。

## 轻点一只小动物

| [农舍小猫](https://lance-baba.github.io/fused-world/scene.html?view=kittens) | [花径小兔](https://lance-baba.github.io/fused-world/scene.html?view=rabbits) | [沙滩小鸭](https://lance-baba.github.io/fused-world/scene.html?view=ducks) |
|:---:|:---:|:---:|
| ![木箱上的两只猫](docs/mobile-kittens.webp) | ![花径上的三只兔子](docs/mobile-rabbits.webp) | ![母鸭和四只小鸭](docs/mobile-ducks.webp) |
| 歪头、眨眼、摆尾 | 抽鼻子、蹲下、跳起 | 踏步、抬头、拍翅 |

点「设置」切换机位。近处轻点某一只，看它回应。拖动环视，双指或滚轮缩放。三张截图来自云端 Chromium 的 402 × 874 竖屏画布。主画面依次为 395,642、538,255、354,796 个三角形，绘制调用依次为 21、29、13 次。[用手机测试近景](https://lance-baba.github.io/fused-world/test.html?view=rabbits)。

## 漫游

| [风车湾 · 晴天](https://lance-baba.github.io/fused-world/scene.html?view=mill) | [牧场](https://lance-baba.github.io/fused-world/scene.html?view=pasture) | [钟楼村 · 多云](https://lance-baba.github.io/fused-world/scene.html?view=chapel&weather=cloud) | [追鸥](https://lance-baba.github.io/fused-world/scene.html?view=gulls) |
|:---:|:---:|:---:|:---:|
| ![风车](docs/mobile-mill-clear.webp) | ![牧场](docs/mobile-pasture-clear.webp) | ![钟楼村](docs/mobile-chapel-cloud.webp) | ![追鸥](docs/mobile-gulls-clear.webp) |

- 沿原海岸的两片草坡增加一座帆式风车、一座带钟楼的教堂和六栋村舍。草坡上有柏树、薰衣草、虞美人和浅色野花。七只羊分成两群，三群共 33 只海鸥沿海湾飞行。追鸥时可调整距离和角度。
- 晴天、多云、海雾和阵雨分别调整云量、日照、能见度、波幅及风速。雨丝在三维空间中循环，使用深度测试。天气手动切换，时段可以自动推进。
- 默认开启内陆、海岸建筑、花草与动物。村港和 50 倍海域仍按需开启。50 倍按 350 × 350 米近海面积计算。20 个外岛复用主岛资源，远处降低细节，未逐岛重算近岸潮浪和投影。
- [进入原版布局](https://lance-baba.github.io/fused-world/scene.html?life=0) 或选择「关闭扩展、恢复晴天全景」。复位保留当前时段，原始光线可选「金色清晨」。

## iPhone 验收

用 Safari 打开[内陆计时](https://lance-baba.github.io/fused-world/test.html?view=overland)、[飞行计时](https://lance-baba.github.io/fused-world/test.html?view=flight)或[海岛计时](https://lance-baba.github.io/fused-world/test.html?view=island)。也可比较[风车湾晴天](https://lance-baba.github.io/fused-world/test.html?view=mill)和[风车湾阵雨](https://lance-baba.github.io/fused-world/test.html?view=mill&weather=rain)。首次进入要重建地形。等画面稳定后，在「设置」中点「测试 15 秒」，保持页面在前台。比较平均 FPS、P95 帧时和起止分辨率，尽量保持相同的屏幕方向与电量模式。结果只在本机显示。iOS「文件」预览可能无法执行脚本。

历史数据如下。云端 Chromium 中，同为 576 × 356、DPR 1、固定晴天机位的主画面统计。v5.2 开启了海岸建筑、花草和动物，两个版本均关闭村港与外岛。

| 机位 | v5.1 三角形 | v5.2 三角形 | v5.1 绘制调用 | v5.2 绘制调用 |
|---|---:|---:|---:|---:|
| 全景 | 1,197,270 | 1,078,487 | 32 | 39 |
| 海岛 | 396,504 | 373,306 | 14 | 15 |
| 草地近景 | 905,810 | 821,874 | 32 | 38 |

相机裁剪使用更细的索引分组。水面和泡沫层跳过埋在干燥陆地下方的网格。建筑按街区合并，羊群使用实例化，花草按距离隐藏，建筑、风车、柏树和羊共用原有阴影贴图。帧率较低时会减少雨丝。

v5.2.4 的云端 Chromium 竖屏截图帧为 402 × 874，DPR 1。飞行起始帧 759,095 个三角形、26 次主画面调用，海岛 268,768 个、8 次，草地 687,918 个、40 次。内陆飞行起始帧为 325,979 个、13 次，七孔石桥 317,149 个、12 次。几何统计不包含离屏阴影、波浪模拟、内存与像素着色成本。新海面每帧另有 19 次离屏绘制。鱼群进入视野且相距不足 18 米时，另绘制一张 512 × 512 局部贴图。尚无 iPhone 16 Pro 真机帧率结论。

验收页保留 v5 原始参考图。在 448 × 280 晴天的同一组三个机位，新版开启海岸扩展和 Bottle Sea，页面展示实际像素差异。自动化回归保留 v5 原图哈希，并校验 WebGL2 兼容模式开启和关闭内陆时的 v5.4.2 画面。

主 HTML 从 v5.2.4 的 1.76 MB 缩减到 1.67 MB。[下载上一版](https://lance-baba.github.io/fused-world/fused-world-v5.4.1.zip)

## 开发

用 Python 3.10 或更新版本，构建使用标准库。仓库已包含运行所需的代码和模型。

```sh
python3 build.py
python3 build.py --check
python3 -m http.server 3000 --bind 127.0.0.1 --directory docs
```

浏览器打开 <http://127.0.0.1:3000/>。单独下载场景源码 ZIP 时，仅生成运行页、计时页和下载包，可打开 <http://127.0.0.1:3000/scene.html>。包含验收首页和截图的完整工程请使用 Git 仓库。

- `src/shell.html` 控制面板、解压与渲染入口。五段 JavaScript 按 `build.py` 中的顺序拼接。
- `src/world.js` 场景、岛体、相机、植被、可见性和扩展。树木数据在 `src/trees.bin`。
- `src/regions.js` 包含三个地区的建筑、植被和动物。窗格和枝叶按距离隐藏，郁金香按花垄实例化，动物靠近后才建立关节模型。
- `src/reef.js` 生成一条独立的小丑鱼、海葵和固定礁群。鱼鳞和鳍条由着色器生成，胸鳍与尾部独立驱动。近景通过一个可复用的 RGBA8 目标按距离柔化背景。潜水时暂停水面与岸上植被等更新，离开礁区后跳过绘制。
- `src/fish.js` 驱动淡水与海湾两组鱼，根据速度、邻鱼和惊扰方向调整转弯、滑行和尾摆。鱼的颜色和轮廓在俯视相机下合批绘制，水面沿折射方向采样，叠加吸收、焦散、反射和泡沫。水下按水域加载鱼群，使用相同的鱼体和游姿逻辑，水面与潜水视角分别模拟个体。
- `src/inland.js` 用同一套地形采样生成岸距、道路、地表、植被与建筑基座。`tools/check-inland.js` 校验大陆连通面积、水道和桥头高程。
- `src/bottle-water.js` 负责海浪频谱、GPU 逆变换、主岛岸距与海面材质。`src/flight.js` 包含飞机模型、驾驶、航点和镜头。
- `src/coastal-life.js` 负责新增建筑、牧场和动物的几何、光照与动画。`src/weather.js` 负责天气参数、海面散射与降雨。
- `src/wildlife.js` 生成三组小动物，复用场景光照和阴影贴图。每组用一份关节矩阵驱动模型和投影，另画接触阴影。12 米外或离开视野时跳过绘制，6 米内启用高细节，退到 8 米外切回简化模型。各档首次使用时生成，随后复用。
- `src/three.js`、`src/golden-line.js`、`src/ocean.js`、`src/coast.js` 提供渲染器、大气、草地、水面与海岸。
- `src/gpu.js` 负责原生 WebGPU 管线，`src/gpu.json` 包含预编译 WGSL。[重建材质库](tools/webgpu/README.md)。历史 Bottle Sea 源文件仅作移植参考。运行 `python3 tools/verify-webgpu.py` 检查默认渲染、海洋切换和兼容提示。
- `docs/index.html` 和对照图是静态验收页。更新场景后重新构建，将源码及对应的 `docs/` 产物一起提交。GitHub Pages 从 `main` 分支的 `/docs` 发布。
- `tools/import-v5/` 存放最初从两份 HTML 移植和比对的脚本，日常构建无需原始附件。详见[移植记录和验证结果](tools/import-v5/README.md)、[v5 性能分析](tools/import-v5/v5-audit.md)和 [Bottle Sea 渲染分析](tools/import-v5/bottle.md)。

完整仓库在构建后可运行 `python3 tools/verify-release.py` 核对静态资源与下载包。附加 `--render` 需要 Playwright 和 Chromium，会额外检查新版截图、三频带波高、旧海洋纹理轮换、飞行操控、天气、触控和复位。`tools/check-water.js` 用独立的傅里叶求和核对 8 个不等间隔时刻的 GPU 输出，再取同一机位连续 10 帧检查水面变化。逐字节截图比较依赖相同版本的 Chromium、SwiftShader 和 PNG 编码。

## 来源

保留原工程集成的 Three.js r170、fflate、StarKnightt/golden-line、NeuralSpecOcean、Casmo/tree.js 与 StarKnightt/bottle-sea 的代码和资源。各部分适用其原有许可，具体来源及版本线索见上述分析记录。
