# 融合世界 v5.1 · SDF 海岛

[手机验收页](https://lance-baba.github.io/fused-world/) · [运行海岛](https://lance-baba.github.io/fused-world/scene.html) · [测 15 秒帧率](https://lance-baba.github.io/fused-world/test.html) · [Bottle Sea · WebGPU](https://lance-baba.github.io/fused-world/scene.html#bottle-sea) · [下载两个单文件 HTML](https://github.com/lance-baba/fused-world/raw/refs/heads/main/docs/fused-world-v5.1.zip)

默认进入 v5 全景。主场景使用 WebGL2，保留原版的 NeuralSpecOcean 海洋、Golden Line 大气、草地、树木和动态阴影。Bottle Sea 的原生 WebGPU 入口独立运行，切换时会重新载入页面。

## 竖屏截图

下图来自云端浏览器的 402 × 874 竖屏布局。轻点图片查看原图。

| 默认海岸 | 可选村港 |
|:---:|:---:|
| [![海岸、林地和海面](docs/mob-panorama.png)](https://raw.githubusercontent.com/lance-baba/fused-world/refs/heads/main/docs/mob-panorama.png) | [![村港、帆船和防波堤](docs/mob-port.png)](https://raw.githubusercontent.com/lance-baba/fused-world/refs/heads/main/docs/mob-port.png) |

[西礁](docs/mob-west.png) · [群岛俯瞰](docs/mob-over.png) · [村港横屏](docs/release-port.png) · [下载全部对照截图](https://github.com/lance-baba/fused-world/raw/refs/heads/main/docs/v5.1-proof.zip)

## iPhone 验收

1. 用 Safari 打开验收页，点「进入真机测试」。第一次载入要重建地形，等画面稳定后再测。
2. 点「信息」中的「测试 15 秒」，保持页面在前台。记录平均 FPS、P95 帧时、起始与结束分辨率。测试结果仅在设备上显示。
3. 选择「村港」或「灯塔」加载村庄和船只，选择「群岛」查看扩展海域。可在相同朝向和电量模式下重复测试。点「关闭扩展并返回全景」恢复默认布局。
4. 若要检查 WebGPU，单独使用 Bottle Sea 入口。需要支持 WebGPU 的浏览器及 HTTPS 或 localhost。iOS「文件」预览可能不会运行网页脚本。

50 倍按 350 × 350 米近海的**面积**计算，扩展后相机目标范围约 2,475 × 2,475 米，包含 20 个外岛。外岛复用主岛资源，远处降细节，未逐岛重算潮浪和阴影。村港首次生成增加内存开销，两项扩展默认关闭。

v5.1 首版的单文件由 5,506,598 字节缩至 1,672,274 字节。云端 Chromium 在 448 × 280、DPR 1 下按固定顺序步进，全景、海岛、草地三个机位的画布 PNG 与 v5 逐字节相同。截图仅覆盖这三个机位和当时的模拟状态。手机布局截图来自仿真浏览器，iPhone 16 Pro 的实际帧率需真机测量。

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
- `src/three.js`、`src/golden-line.js`、`src/ocean.js`、`src/coast.js` 提供渲染器、大气、草地、水面与海岸。
- `src/bottle-sea.html` 是带返回入口的原生 WebGPU 页面。`src/phone-test.js` 只注入计时版。
- `docs/index.html` 和对照图是静态验收页。更新场景后重新构建，将源码及对应的 `docs/` 产物一起提交。GitHub Pages 从 `main` 分支的 `/docs` 发布。
- `tools/import-v5/` 存放最初从两份 HTML 移植和比对的脚本，日常构建无需原始附件。详见[移植记录和验证结果](tools/import-v5/README.md)、[v5 性能分析](tools/import-v5/v5-audit.md)和 [Bottle Sea 渲染分析](tools/import-v5/bottle.md)。

## 来源

保留原工程集成的 Three.js r170、fflate、StarKnightt/golden-line、NeuralSpecOcean、Casmo/tree.js 与 StarKnightt/bottle-sea 的代码和资源。各部分适用其原有许可，具体来源及版本线索见上述分析记录。
