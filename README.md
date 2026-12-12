# 融合世界 v5.2 · 风车湾

[发展路线](https://lance-baba.github.io/fused-world/roadmap.html) · [完整开发框架](https://github.com/lance-baba/fused-world/blob/main/ROADMAP.md) · [手机验收页](https://lance-baba.github.io/fused-world/) · [风车湾](https://lance-baba.github.io/fused-world/scene.html?view=mill) · [海雾中的钟楼村](https://lance-baba.github.io/fused-world/scene.html?view=chapel&weather=fog) · [15 秒计时](https://lance-baba.github.io/fused-world/test.html?v=52) · [下载两个单文件 HTML](https://lance-baba.github.io/fused-world/fused-world-v5.2.zip)

[![风车、牧场与海湾](docs/windmill.webp)](https://lance-baba.github.io/fused-world/scene.html?view=mill)

主场景继续使用 WebGL2、NeuralSpecOcean 海洋和 Golden Line 大气。打开后可从「信息」选择机位、时段与天气。另有独立的 [Bottle Sea 原版 WebGPU](https://lance-baba.github.io/fused-world/scene.html#bottle-sea) 入口，切换时重新加载页面。

## 漫游

| [风车湾 · 晴天](https://lance-baba.github.io/fused-world/scene.html?view=mill) | [牧场](https://lance-baba.github.io/fused-world/scene.html?view=pasture) | [钟楼村 · 多云](https://lance-baba.github.io/fused-world/scene.html?view=chapel&weather=cloud) | [追鸥](https://lance-baba.github.io/fused-world/scene.html?view=gulls) |
|:---:|:---:|:---:|:---:|
| ![风车](docs/mobile-mill-clear.webp) | ![牧场](docs/mobile-pasture-clear.webp) | ![钟楼村](docs/mobile-chapel-cloud.webp) | ![追鸥](docs/mobile-gulls-clear.webp) |

- 沿原海岸的两片草坡增加一座帆式风车、一座带钟楼的教堂和六栋村舍。草坡上有柏树、薰衣草、虞美人和浅色野花。七只羊分成两群，三群共 33 只海鸥沿海湾飞行。追鸥时可调整距离和角度。
- 晴天、多云、海雾和阵雨分别调整云量、日照、能见度、波幅及风速。雨丝在三维空间中循环，使用深度测试。天气手动切换，时段可以自动推进。
- 默认开启海岸建筑、花草与动物。村港和 50 倍海域仍按需开启。50 倍按 350 × 350 米近海面积计算。20 个外岛复用主岛资源，远处降低细节，未逐岛重算近岸潮浪和投影。
- [进入原版布局](https://lance-baba.github.io/fused-world/scene.html?life=0) 或选择「关闭扩展、恢复晴天全景」。复位保留当前时段，原始光线可选「金色清晨」。

## iPhone 验收

用 Safari 分别打开[风车湾晴天](https://lance-baba.github.io/fused-world/test.html?view=mill)和[风车湾阵雨](https://lance-baba.github.io/fused-world/test.html?view=mill&weather=rain)。首次进入要重建地形。等画面稳定后，在「信息」中点「测试 15 秒」，保持页面在前台。比较平均 FPS、P95 帧时和起止分辨率，尽量保持相同的屏幕方向与电量模式。结果只在本机显示。iOS「文件」预览可能无法执行脚本。

下表是云端 Chromium 中，同为 576 × 356、DPR 1、固定晴天机位的主画面统计。v5.2 开启了海岸建筑、花草和动物，两个版本均关闭村港与外岛。

| 机位 | v5.1 三角形 | v5.2 三角形 | v5.1 绘制调用 | v5.2 绘制调用 |
|---|---:|---:|---:|---:|
| 全景 | 1,197,270 | 1,078,487 | 32 | 39 |
| 海岛 | 396,504 | 373,306 | 14 | 15 |
| 草地近景 | 905,810 | 821,874 | 32 | 38 |

相机裁剪使用更细的索引分组。水面和泡沫层跳过埋在干燥陆地下方的网格。建筑按街区合并，羊群使用实例化，花草按距离隐藏，建筑、风车、柏树和羊共用原有阴影贴图。402 × 874 竖屏下，风车湾晴天为 436,940 个三角形、28 次调用，阵雨增加 2,700 个三角形和 1 次调用。帧率较低时会减少雨丝。

这些统计不包含离屏阴影、波浪模拟、内存与像素着色成本。没有 iPhone 16 Pro 真机帧率结论。另在 448 × 280、DPR 1、关闭全部扩展的晴天下按固定顺序步进，三组画布 PNG 与仓库中的 v5 原版参考图逐字节相同。截图比较仅覆盖这三个机位和模拟状态。

单文件从 v5.1 的 1,672,274 字节变为 1,688,845 字节。[下载上一版](https://lance-baba.github.io/fused-world/fused-world-v5.1.zip) · [v5.1 历史对照图](https://lance-baba.github.io/fused-world/v5.1-proof.zip)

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
- `src/coastal-life.js` 负责新增建筑、牧场和动物的几何、光照与动画。`src/weather.js` 负责天气参数、海面散射与降雨。
- `src/three.js`、`src/golden-line.js`、`src/ocean.js`、`src/coast.js` 提供渲染器、大气、草地、水面与海岸。
- `src/bottle-sea.html` 是带返回入口的原生 WebGPU 页面。`src/phone-test.js` 只注入计时版。
- `docs/index.html` 和对照图是静态验收页。更新场景后重新构建，将源码及对应的 `docs/` 产物一起提交。GitHub Pages 从 `main` 分支的 `/docs` 发布。
- `tools/import-v5/` 存放最初从两份 HTML 移植和比对的脚本，日常构建无需原始附件。详见[移植记录和验证结果](tools/import-v5/README.md)、[v5 性能分析](tools/import-v5/v5-audit.md)和 [Bottle Sea 渲染分析](tools/import-v5/bottle.md)。

完整仓库在构建后可运行 `python3 tools/verify-release.py` 核对静态资源与下载包。附加 `--render` 需要 Playwright 和 Chromium，会额外检查原景截图、天气、机位和复位。逐字节截图比较依赖相同版本的 Chromium、SwiftShader 和 PNG 编码。

## 来源

保留原工程集成的 Three.js r170、fflate、StarKnightt/golden-line、NeuralSpecOcean、Casmo/tree.js 与 StarKnightt/bottle-sea 的代码和资源。各部分适用其原有许可，具体来源及版本线索见上述分析记录。
