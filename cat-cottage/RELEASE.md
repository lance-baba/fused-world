# 窗边小屋 v0.6.0 · 跟猫散步

[进入木廊](https://lance-baba.github.io/fused-world/cat-cottage/?v=0.6.0&roam=1) · [跟拍短片](https://lance-baba.github.io/fused-world/cat-cottage/roam.mp4) · [桌面界面](evidence/webgl2-gallery.webp) · [竖屏界面](evidence/webgpu-gallery.webp) · [上一版](https://github.com/lance-baba/fused-world/tree/bae6239/cat-cottage)

![散步、过门、跑跳与回望](evidence/roam.webp)

## 场景与观察

[Ueda 的「にゃんこ待て〜」](https://x.com/megyo9/status/2132977155051319334) 前半段能看到人从斜上方跟猫走过木廊，玻璃窗旁的日光带与移门后的阴影交替。猫转弯常比镜头更早，室内外也有明显的明暗差。取这些观察做了新的平面布置和两种操作方式。未使用视频帧、原模型或声音。

| 观察与目标 | 处理 | 可复查点 |
| --- | --- | --- |
| 在狭长木廊追上猫 | 木廊连接茶室和和室，两处隔扇留出通道。按视线连通关系查找绕行路径，玩家按更小的半径分步移动 | [移动视角](evidence/webgl2-manual.webp) |
| 转弯时能看见猫 | 按猫的行进方向和下一段路径挑选机位，在门洞处缩短跟随距离，跳跃段保持朝向稳定 | [矮榻视角](evidence/webgl2-perch.webp) |
| 背毛能随动作弯曲 | 后脑与脸部分开采样，截面网格连接颈、胸、脊背和骨盆。躯干、胸、四肢和尾巴共 25,364 束锥形三角短毛，根部在网格内插值，随截面切线与法线更新 | [竖屏近看](evidence/webgpu-perch.webp) |
| 降低滑步与起落僵硬 | 按行进距离更新四肢相位，走路采用四拍，奔跑前后组错相、有腾空段。前肘和后膝反向求解，后腿另设飞节。转身交替抬爪。上榻与下榻使用不同的抛物线，蓄力和着地压低肩髋 | [动作视频](https://lance-baba.github.io/fused-world/cat-cottage/roam.mp4) |

## 适用范围

- 每次带当前伙伴进入，伙伴自主选择目的地。矮榻有固定的起跳点和落点，尚不能跳上任意家具。按程序驱动的动作在急转、加减速时仍可能有滑步，细长的尾巴和耳尖没有逐点碰撞。
- 使用生成式毛色、木纹和庭院素材。窗外用远景贴图、近处草地与石块表现纵深。庭院没有开放行走。毛束有几何高度，没有独立毛发物理。与参考视频在肌肉形变、转身、光照和场景细节上仍有差距。
- 默认 Three.js 0.187.0 WebGPU，支持 WebGL 2。散步场景按需初始化，新增庭院贴图 573662 字节。切回小屋可继续养成。散步照片和原相册共用最近 12 张名额，路线与相机位置不写入存档。

## 验证与复现

在本目录使用 Node.js 24、Chromium、Playwright 和 FFmpeg。

```sh
npm ci
npm test
npm run build
python3 check.py walk
python3 check.py direct webgpu
python3 check.py full
python3 explore.py movie
sh roam-evidence.sh
```

- 32 项测试覆盖目的地间可达性、跨帧率起跳、支撑爪、腾空期、玩家碰撞、呼唤、照片请求与关节坐标，包含原有养成与存档测试。
- 浏览器回放分别使用 WebGL 2 横屏 960 × 600 和 WebGPU 竖屏 393 × 852。自动化使用 Chromium 软件渲染，未测手机硬件帧率。主场景初始 138 次绘制、164863 个三角形。新场景采用 1536 × 1536 方向光阴影贴图，300 帧跟拍中最多 68 次绘制，108831 个三角形。
- 短片来自同一跟随控制器和渲染器。固定栗子为主角，按 24 Hz 推进 300 帧，在第 65、242 帧调用跳榻指令。704 × 396，无声，时长 12.5 秒。采样帧率不表示设备能实时达到这个速度。导出脚本将审核文件写入临时目录。将短片复制到 public/roam.mp4，其余散步截图复制到 evidence/，再执行一次 npm run build。短片从独立链接打开，游戏不预加载。
- 根目录运行 `python3 windvale/build.py` 和 `python3 windvale/build.py --check --play --reference --media`。基线 f98ee08 的九个机位通过，最大通道 MAE 0.0137、RMS 0.3635。Windvale v0.1.115 的按钮和地图都使用了 `#lens`，导致其游玩回归在拍照步骤中断。单独运行 `python3 windvale/build.py --check --media` 成功，解码四个文件。此次没有改动 Windvale。
- 发布后用 `python3 verify_pages.py` 和 `python3 verify_pages.py --bare` 逐字节比对站点文件。需要回退时先在设置中导出存档，仅恢复 [bae6239](https://github.com/lance-baba/fused-world/tree/bae6239/cat-cottage) 的 cat-cottage 和 docs/cat-cottage 两个目录。

## 保留的真实猫咪动作参考

| 参考资料 | 观察 | 在游戏中的处理 |
| --- | --- | --- |
| [橘猫坐姿照](https://commons.wikimedia.org/wiki/File:Orange_tabby_cat_sitting_on_fallen_leaves-Hisashi-01A.jpg) | 猫脸比后腿外缘窄，胸口高，前爪靠近中线，后脚收在身体两侧。 | 缩头、收下颌、拉长胸和前腿，留出两腿之间的空隙。保留幼猫较大的眼睛和圆润脸颊。 |
| [灰白猫梳毛](https://commons.wikimedia.org/wiki/File:Cat_behaviour_-_self-grooming.webm) | 在 11 至 14 秒以每秒 4 帧复查，猫低头舔前爪，屈肘抹过眼侧和耳根，另一爪支撑身体。 | 先看羽毛、低头润爪，再沿脸颊向上擦，外侧回落，最后转头找羽毛。用头部局部坐标定义接触曲线，使不同脸宽都能贴合。 |
| [黑猫踩奶](https://commons.wikimedia.org/wiki/File:Amasamiento_de_un_gato.ogv) | 双爪交替受力，按下时脚趾张开，身体轻微换重心。 | 放慢交替频率，增加承重爪的宽度和肩部下沉，减小头部摇摆。 |

仅观察公开素材。动作时间按玩法压缩，使用程序化关节动画，保留心形反馈。

![从举爪到回落的九个游戏关键帧](evidence/grooming.webp)
