# 窗边小屋 v0.4.0 · 短毛、眼睑和挠下巴

[上一版同机位](https://github.com/lance-baba/fused-world/blob/1fb5f80/cat-cottage/evidence/expressions.webp) · [本版主画面](evidence/home.webp) · [三猫近照](evidence/expressions.webp) · [洗脸短片](evidence/lick.mp4)

![同机位对照，左侧为 v0.3.0，右侧为 v0.4.0](evidence/comparison.webp)

## 看猫怎样抬头

[Ueda（@megyo9）的「にゃんこ待て〜」](https://x.com/megyo9/status/2132977155051319334) 前段跟着一只白胸虎斑穿过房间。约 18 至 20 秒，镜头从上方靠近停下的猫，眼睛先望向镜头，鼻尖上转，白胸和下巴之间留有阴影。随后画面提示抚摸下巴。原帖没有说明技术实现。

本版聚焦这段近景。老玩家可在「摸摸」后直接点下巴。以栗子 4.1 秒的动作为例，前 1.2 秒抬头，眼睑稍晚合拢，头向两侧轻蹭，收尾时先睁眼再低头。三只猫有不同节奏。挠下巴共用摸摸的亲密记录，无需安家，不占原来九张照片的位置。

[挠下巴游戏渲染短片](evidence/scratch.mp4)

![栗子从看向镜头到闭眼](evidence/scratch.webp)

- 造型沿用分段前肢与尾部骨架，调整颅骨网格的眼窝、眉骨、鼻梁、须垫和下颌。去掉旧版的颈饰和脸部配饰，保留三只猫各自的毛色、五官比例与个性。
- 两张自制 WebP 毛色图由图像生成工具生成。初始化时提取毛色分区，用短毛替换眼眶区域。角膜可见曲面按上下睑缘重算顶点与采样坐标，瞳孔视线和高光单独控制。耳廓用带弧度的双面曲面。胸毛叠加固定的遮蔽渐变。
- 小屋仍为插画风格，毛发用贴图和轮廓细毛表现。当前能在固定机位近看，未做穿房追猫、全身逐根毛发或连续手势控制。没有使用原视频的帧、声音或模型作为游戏资产。

## 保留的真实猫咪动作参考

| 参考资料 | 观察 | 在游戏中的处理 |
| --- | --- | --- |
| [橘猫坐姿照](https://commons.wikimedia.org/wiki/File:Orange_tabby_cat_sitting_on_fallen_leaves-Hisashi-01A.jpg) | 猫脸比后腿外缘窄，胸口高，前爪靠近中线，后脚收在身体两侧。 | 缩头、收下颌、拉长胸和前腿，留出两腿之间的空隙。保留幼猫较大的眼睛和圆润脸颊。 |
| [灰白猫梳毛](https://commons.wikimedia.org/wiki/File:Cat_behaviour_-_self-grooming.webm) | 在 11 至 14 秒以每秒 4 帧复查，猫低头舔前爪，屈肘抹过眼侧和耳根，另一爪支撑身体。 | 先看羽毛、低头润爪，再沿脸颊向上擦，外侧回落，最后转头找羽毛。用头部局部坐标定义接触曲线，使不同脸宽都能贴合。 |
| [黑猫踩奶](https://commons.wikimedia.org/wiki/File:Amasamiento_de_un_gato.ogv) | 双爪交替受力，按下时脚趾张开，身体轻微换重心。 | 放慢交替频率，增加承重爪的宽度和肩部下沉，减小头部摇摆。 |

仅观察公开素材。动作时间按玩法压缩，使用程序化关节动画，保留心形反馈。

![从举爪到回落的九个游戏关键帧](evidence/grooming.webp)

## 验收与复现

- 在本目录用 Node.js 24 运行 `npm ci`、`npm test`、`npm run build`。25 项测试均通过，覆盖眼睑间距、下巴拾取、动作复位、旧有养成规则、实际爪尖与箱沿的位置、头身比例、方形近照中的下巴位置、支撑爪稳定性和舔爪擦脸的接触点。动作测试按 3 只猫、3 个时间相位、2 种梳毛情形和 5 个采样时刻检查。
- 使用 Chromium、Python Playwright 运行 `python3 check.py full`。完整回放和中断测试均通过。桌面 960 × 600 用 WebGL 2，竖屏 393 × 852 用 WebGPU。检查近景、触屏、手帐重演、拍照、刷新和导入，另测羽毛拖动与双猫。眼周、尾巴和口型最后微调后，使用 `python3 check.py faces webgl2` 复查桌面近景，使用 `python3 check.py closeup webgpu` 单独复查[栗子低头时的手帐照片](evidence/chestnut.webp)，并在隔离浏览器里中止一次导入事务，检查原档能否保留。软件渲染结果不代表手机真机性能。
- 运行 `python3 poses.py movie` 和 `sh evidence.sh`，用 FFmpeg 导出 12 张近照、9 个动作、9 个洗脸分解姿势，另有 108 帧洗脸和 99 帧挠下巴无声短片。短片为定步采样，按 24 帧每秒播放。输出写入临时目录。
- 横屏主视角从 147 次绘制和 176923 个三角形变为 102 次和 149143 个，保持原有预算。两张毛色图共 970788 字节。主 JS 为 898.85 kB，gzip 后 252.94 kB，Vite 会提示单块大于 500 kB。
- 仓库根运行 `python3 windvale/build.py`、`python3 windvale/build.py --check --play --reference --media`。基线 11ddcfa 的九个参考机位通过检查，最大通道平均绝对误差为 0.0137，均方根误差为 0.3635，游玩回归在风铃群岛的拍照步骤中断。其页面的镜头按钮和地图容器都使用了 `id="lens"`，导致 `windvale/check.py` 第 587 行的单元素选择失败。后续游玩步骤未完成。单独运行 `python3 windvale/build.py --check --media` 通过，解码 4 个媒体文件。本次未修改该项目。
- 发布后运行 `python3 verify_pages.py` 与 `python3 verify_pages.py --bare`，逐字节核验 GitHub Pages 上的入口、脚本、样式、毛色图与许可证。

## 存档与回退

沿用原有存档格式。导入成功提示在 IndexedDB 事务提交后显示，写入失败时保留当前进度。已经收藏的表情照片保留原样，重演相应表情可以更新为新造型。回退前从设置导出备份，只将 `cat-cottage/` 和 `docs/cat-cottage/` 两个目录恢复至 [1fb5f80](https://github.com/lance-baba/fused-world/tree/1fb5f80/cat-cottage) 再构建发布。
