# 窗边小屋 v0.3.0 · 坐姿、毛发和洗脸

[上一版同机位](https://github.com/lance-baba/fused-world/blob/6845a97/cat-cottage/evidence/home.webp) · [本版主画面](evidence/home.webp) · [三猫近照](evidence/expressions.webp) · [洗脸短片](evidence/lick.mp4)

![同机位对照，左侧为 v0.2.0，右侧为 v0.3.0](evidence/comparison.webp)

## 从真实猫咪到游戏动作

| 参考资料 | 观察 | 在游戏中的处理 |
| --- | --- | --- |
| [橘猫坐姿照](https://commons.wikimedia.org/wiki/File:Orange_tabby_cat_sitting_on_fallen_leaves-Hisashi-01A.jpg) | 猫脸比后腿外缘窄，胸口高，前爪靠近中线，后脚收在身体两侧。 | 缩头、收下颌、拉长胸和前腿，留出两腿之间的空隙。保留幼猫较大的眼睛和圆润脸颊。 |
| [灰白猫梳毛](https://commons.wikimedia.org/wiki/File:Cat_behaviour_-_self-grooming.webm) | 在 11 至 14 秒以每秒 4 帧复查，猫低头舔前爪，屈肘抹过眼侧和耳根，另一爪支撑身体。 | 先看羽毛、低头润爪，再沿脸颊向上擦，外侧回落，最后转头找羽毛。用头部局部坐标定义接触曲线，使不同脸宽都能贴合。 |
| [黑猫踩奶](https://commons.wikimedia.org/wiki/File:Amasamiento_de_un_gato.ogv) | 双爪交替受力，按下时脚趾张开，身体轻微换重心。 | 放慢交替频率，增加承重爪的宽度和肩部下沉，减小头部摇摆。 |

仅观察公开素材。发布包中的几何、动作和纹理均由游戏代码生成。动作时间按玩法压缩，使用程序化关节动画，保留夸张的表情、配饰和心形反馈。

![从举爪到回落的九个游戏关键帧](evidence/grooming.webp)

## 验收与复现

- 在本目录用 Node.js 24 运行 `npm ci`、`npm test`、`npm run build`。23 项测试均通过，覆盖旧有养成规则、实际爪尖与箱沿的位置、头身比例、方形近照中的下巴位置、支撑爪稳定性和舔爪擦脸的接触点。动作测试按 3 只猫、3 个时间相位、2 种梳毛情形和 5 个采样时刻检查。
- 使用 Chromium、Python Playwright 运行 `python3 check.py full`。完整回放和中断测试均通过。桌面 960 × 600 用 WebGL 2，竖屏 393 × 852 用 WebGPU。检查近景、触屏、手帐重演、拍照、刷新和导入，另测羽毛拖动与双猫。使用 `python3 check.py closeup webgpu` 单独复查[栗子低头时的手帐照片](evidence/chestnut.webp)，并在隔离浏览器里中止一次导入事务，检查原档能否保留。软件渲染结果不代表手机真机性能。
- 运行 `python3 poses.py movie` 和 `sh evidence.sh`，用 FFmpeg 导出 12 张近照、9 个动作、9 个洗脸分解姿势和 108 帧无声短片。短片为定步采样，按 24 帧每秒播放。输出写入临时目录。
- 横屏主视角从 135 次绘制和 171655 个三角形变为 147 次和 176923 个，保持原有预算。用定向纹理表现毛流，沿头部轮廓增加细毛，并减少毛线球圆环的细分。主 JS 为 906.24 kB，gzip 后 256.09 kB，Vite 会提示单块大于 500 kB。
- 仓库根运行 `python3 windvale/build.py`、`python3 windvale/build.py --check --play --reference --media`。基线 4289f72 的九个参考机位通过检查，最大通道平均绝对误差为 0.0137，均方根误差为 0.3635，游玩回归在风铃群岛的拍照步骤中断。其页面的镜头按钮和地图容器都使用了 `id="lens"`，导致 `windvale/check.py` 第 587 行的单元素选择失败。后续游玩步骤未完成。单独运行 `python3 windvale/build.py --check --media` 通过，解码 4 个媒体文件。本次未修改该项目。
- 发布后运行 `python3 verify_pages.py` 与 `python3 verify_pages.py --bare`，逐字节核验 GitHub Pages 上的入口、脚本、样式与许可证。

## 存档与回退

沿用原有存档格式。导入成功提示在 IndexedDB 事务提交后显示，写入失败时保留当前进度。已经收藏的表情照片保留原样，重演相应表情可以更新为新造型。回退前从设置导出备份，只将 `cat-cottage/` 和 `docs/cat-cottage/` 两个目录恢复至 [4289f72](https://github.com/lance-baba/fused-world/tree/4289f72/cat-cottage) 再构建发布。
