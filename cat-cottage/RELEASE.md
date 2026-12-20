# 猫猫又忘了 v0.8.0 · 花园大客厅

[开始玩](https://lance-baba.github.io/fused-world/cat-cottage/?v=0.8.0) · [看短片](https://lance-baba.github.io/fused-world/cat-cottage/roam.mp4?v=0.8.0) · [返回养成小屋](https://lance-baba.github.io/fused-world/cat-cottage/?roam=0) · [v0.7.0 代码与回退包](https://github.com/lance-baba/fused-world/tree/c351d12/docs/cat-cottage)

![客厅动作实拍](evidence/roam.webp)

## 在客厅里玩

1. 打开网页，点顶部猫名切换外形。按右上角相机拍照，每个品种第一次入镜会在猫册点亮一个勾。回小屋后从猫册查看照片。
2. 拖动转头，摇杆或 WASD 自由走。按 Shift 或把摇杆向前推到底可加速。点「全景」看房间布局，点「跟上猫」重新跟随。猫跑出视野后可以呼唤。
3. 点「快跑」观察换步。点「跳上榻」等猫自己找路、起跳和转身。地面可切到洗脸、打盹，再点「去玩吧」恢复巡游。
4. 点「回小屋」使用原来的玩具、布置、亲密度和导出存档。三位原伙伴各自保存一款客厅外形。五款外形可以随时选择，共用拍照收集记录。旧档进入客厅时按默认映射补齐两个新字段。

## 改了什么

| 部分 | 本版实现 | 复查 |
| --- | --- | --- |
| 3D 房间 | 平面从 22 × 24 扩到 46 × 40，面积约为上版的 3.48 倍。新增双面花园窗、横梁、吊灯、沙发、茶几、织毯、书架、猫窝和猫爬架。静态几何按材质合并，枝叶和细杆使用简化几何。 | [全景](evidence/webgpu-overview.webp) |
| 自由活动 | 房间边界与九组家具对应巡游和玩家的碰撞区。18 个巡游点，跟随镜头按墙面和家具收短视距。 | [横屏](evidence/webgl2-gallery.webp) · [竖屏](evidence/webgpu-gallery.webp) |
| 动物 | 按需载入五个带贴图 GLB，逐一建立采样器，按实际行进速度和方向提供路径切线，切换动作时插值关节位置、缩放和旋转。沿用矮榻起落点，扣除库内的抛物线高度，避免重复腾空。 | [上榻](evidence/webgpu-perch.webp) · [选猫](evidence/webgpu-breeds.webp) |
| 存档 | 保持 v1 数据结构，增加每位伙伴的外形编号和已拍品种。验证编号范围、数组长度和去重。加载失败时用旧版猫继续散步，可重新选猫重试。 | `src/save.ts`、`test.mjs`、`check.py loft` |

模型缓存限这五款，一次只展示一只。五份 GLB 合计 9,511,708 字节，首次只取选中的一份。原来的独立养成界面继续使用专门适配互动的模型。猫爬架、书架和沙发目前是家具，跳跃只接入矮榻。急转和极近视角仍可能看见滑步、毛束边缘或尾巴与家具相交。

## 来源与复现

- [animaJS](https://github.com/maxliebscher/animaJS/tree/bef3fd346645c4d68bac266a99fc3e52da5f2690) 的 0.6.0 版源代码固定在 `vendor/animajs-0.6.0.tgz`。包内保留上游 src、package.json、README、LICENSE、THIRD_PARTY 和 docs/MOTION.md，Three.js 由游戏统一提供。使用 `npm ci` 安装，本地 tar 包由锁文件验证。未引入上游站点与生态模拟场景。
- [五份雕刻模型](https://github.com/maxliebscher/animaJS/tree/bef3fd346645c4d68bac266a99fc3e52da5f2690/extras/sculpts) 原样放入 `public/sculpts`。上游说明原始网格与颜色来自 Tripo Studio，作者对其拥有权利的改编部分使用 MIT 许可。随网页提供 [完整许可和署名](public/animajs-notices.txt)，参见 [Tripo 第 5.2 节](https://www.tripo3d.ai/terms)。未复制原始 Studio 工程、研究视频或其他作者的场景。
- 执行 `npm test` 和 `npm run build`。使用 `python3 check.py walk` 检查两种后端，`python3 check.py loft webgpu` 检查换猫、全景、洗脸、打盹、拍照和刷新。用 `python3 explore.py movie` 录制，再运行 `sh roam-evidence.sh`。短片为 704 × 396、24 fps、300 帧。第 50–99 和 154–183 帧以半速播放，含为看清动作设置的侧面和近景机位。性能记录取自 Chromium 软件渲染，未测实体手机帧率或功耗。

## 本轮验证

- 41 项自动化测试通过。三位伙伴各自从 18 个巡游点出发，走向其余 17 个地点，使用三种时间步长，共验证 2,754 次地面移动。另检查了五款模型的远近细节、关节数据和旧档迁移。
- Chromium 中检查了 WebGL2 横屏和 WebGPU 竖屏的自由行走、跟随、跳上矮榻、拍照和返回小屋。修复连续换猫后可能无法切到打盹的问题，再用 WebGPU 检查直接进入客厅、呼唤、快跑、切换动作，以及刷新后的品种和照片收集记录。
- WebGPU 短片的 300 帧中，绘制调用最多 35 次，三角形最多 177,497 个，分别取峰值。挪威森林猫近景毛束密度设为默认值的 88%，以控制绘制量。
- 干净目录安装依赖、TypeScript 检查和正式构建通过。Vite 提示主脚本超过 500 kB，压缩传输约 375 kB。模型单独加载。
- 仓库根目录的 Windvale 构建和 `--check --play --reference --media` 全部通过，再次执行 `--check --media` 通过。本次改动限于 `cat-cottage/` 和 `docs/cat-cottage/`。
