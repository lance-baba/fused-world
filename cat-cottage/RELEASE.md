# 窗边小屋 v0.5.0 · 肩胸轮廓与窗光

[游戏入口](https://lance-baba.github.io/fused-world/cat-cottage/?v=0.5.0) · [上一版](https://github.com/lance-baba/fused-world/tree/cc93663/cat-cottage) · [本版横屏](evidence/home.webp) · [竖屏](evidence/mobile.webp) · [三猫表情](evidence/expressions.webp)

![同一横屏相机的中央区域，左为 0.4.0，右为 0.5.0](evidence/stance.webp)

## 从坐姿找差异

参考 [Ueda 的视频](https://x.com/megyo9/status/2132977155051319334) 约 18 至 20 秒。白胸虎斑停下来仰头时，肩部宽度接近脸宽，前爪并列，耳根连入颅骨。沿用上版主相机和表情机位，单独增加「摸摸 → 看全身」机位。这个视角可拍照，也可触摸额头、脸颊、鼻尖和下巴。

![三只猫全身机位，年糕、墨点、栗子](evidence/trio.webp)

| 上版观察 | 本版实现 | 复查 |
| --- | --- | --- |
| 胸口和肩部边界生硬，前腿弯折时上下两段分明 | 按高度、长短半径和前后偏移生成躯干截面。浅色胸毛与肩膀共用曲面。每条前腿沿肩肘腕曲线更新 25 圈顶点，脚掌独立旋转 | [洗脸短片](evidence/lick.mp4) |
| 脸偏宽，耳根外侧有硬边 | 调窄头宽、收进耳根，调整眼睑轮廓和角膜高光，拉开前爪间距 | [同机位脸部对照](evidence/comparison.webp) · [挠下巴](evidence/scratch.mp4) |
| 室内背景过亮，爪和道具缺少随动作变化的投影 | 远墙贴图、独立木地面和织毯，窗框在 1024 × 1024 方向光阴影图中投影。两侧伙伴在近景和全身视角中隐藏 | [竖屏全身](evidence/seated.webp) · [双猫](evidence/pair.webp) |

室内窗景和木地板为本作生成的静态纹理，合计 608408 字节。猫是独立 3D 网格，保留贴图与轮廓短毛。参考视频仅用于观察。远处庭院和柜子画在墙面上，无法走进去。当前以坐姿互动为主，尚未实现自由穿房追跑、逐根毛发或肌肉模拟。

## 保留的真实猫咪动作参考

| 参考资料 | 观察 | 在游戏中的处理 |
| --- | --- | --- |
| [橘猫坐姿照](https://commons.wikimedia.org/wiki/File:Orange_tabby_cat_sitting_on_fallen_leaves-Hisashi-01A.jpg) | 猫脸比后腿外缘窄，胸口高，前爪靠近中线，后脚收在身体两侧。 | 缩头、收下颌、拉长胸和前腿，留出两腿之间的空隙。保留幼猫较大的眼睛和圆润脸颊。 |
| [灰白猫梳毛](https://commons.wikimedia.org/wiki/File:Cat_behaviour_-_self-grooming.webm) | 在 11 至 14 秒以每秒 4 帧复查，猫低头舔前爪，屈肘抹过眼侧和耳根，另一爪支撑身体。 | 先看羽毛、低头润爪，再沿脸颊向上擦，外侧回落，最后转头找羽毛。用头部局部坐标定义接触曲线，使不同脸宽都能贴合。 |
| [黑猫踩奶](https://commons.wikimedia.org/wiki/File:Amasamiento_de_un_gato.ogv) | 双爪交替受力，按下时脚趾张开，身体轻微换重心。 | 放慢交替频率，增加承重爪的宽度和肩部下沉，减小头部摇摆。 |

仅观察公开素材。动作时间按玩法压缩，使用程序化关节动画，保留心形反馈。

![从举爪到回落的九个游戏关键帧](evidence/grooming.webp)

## 验收与复现

- 在本目录用 Node.js 24 运行 `npm ci`、`npm test`、`npm run build`。27 项测试均通过，覆盖肩胸连续曲面、投影标记、不同宽高比下的耳尖与前腿、眼睑间距、下巴拾取、动作复位、旧有养成规则、实际爪尖与箱沿的位置、头身比例、方形近照中的下巴位置、支撑爪稳定性和舔爪擦脸的接触点。动作测试按 3 只猫、3 个时间相位、2 种梳毛情形和 5 个采样时刻检查。
- 使用 Chromium、Python Playwright 运行 `python3 check.py full`，另用 `python3 check.py full webgl2` 复查最终构建。完整回放和中断测试均通过。桌面 960 × 600 用 WebGL 2，竖屏 393 × 852 用 WebGPU。检查近景、触屏、手帐重演、拍照、刷新和导入，另测羽毛拖动与双猫。使用 `python3 check.py closeup webgpu` 单独复查全身视角切换、挠下巴及[栗子低头时的手帐照片](evidence/chestnut.webp)，并在隔离浏览器里中止一次导入事务，检查原档能否保留。软件渲染结果不代表手机真机性能。
- 运行 `python3 poses.py movie` 和 `sh evidence.sh`，用 FFmpeg 导出 12 张近照、9 个动作、9 个洗脸分解姿势，另有 108 帧洗脸和 99 帧挠下巴无声短片。短片为定步采样，按 24 帧每秒播放。输出写入临时目录。
- 横屏主视角从 102 次绘制和 149143 个三角形变为 138 次和 164863 个，保持原有预算。开启阴影后的首轮为 153 次绘制。合并窗框和胡须，并关闭细胡须的投影。浏览器直接断言初始绘制不超过 150 次且三角形数不超过 180000。主 JS 为 901.71 kB，gzip 后 253.65 kB，Vite 会提示单块大于 500 kB。
- 仓库根运行 `python3 windvale/build.py`、`python3 windvale/build.py --check --play --reference --media`。基线 47e3bc1 的九个参考机位通过检查，最大通道平均绝对误差为 0，均方根误差为 0，游玩回归在风铃群岛的拍照步骤中断。其页面的镜头按钮和地图容器都使用了 `id="lens"`，导致 `windvale/check.py` 第 587 行的单元素选择失败。后续游玩步骤未完成。单独运行 `python3 windvale/build.py --check --media` 通过，解码 4 个媒体文件。本次未修改该项目。
- 发布后运行 `python3 verify_pages.py` 与 `python3 verify_pages.py --bare`，逐字节核验 GitHub Pages 上的入口、脚本、样式、四张纹理与许可证。

## 存档与回退

沿用原有存档格式。导入成功提示在 IndexedDB 事务提交后显示，写入失败时保留当前进度。已经收藏的表情照片保留原样，重演相应表情可以更新为新造型。回退前从设置导出备份，只将 `cat-cottage/` 和 `docs/cat-cottage/` 两个目录恢复至 [cc93663](https://github.com/lance-baba/fused-world/tree/cc93663/cat-cottage) 再构建发布。
