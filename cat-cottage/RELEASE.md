# 窗边小屋 v0.2.0 · 角色与近景互动

本次从 `db9cd2f` 开始，使用 [v0.1.0 的主视角](https://github.com/lance-baba/fused-world/blob/a0201e1/cat-cottage/evidence/home.webp) 和 [竖屏画面](https://github.com/lance-baba/fused-world/blob/a0201e1/cat-cottage/evidence/mobile.webp) 作对照。发布范围限于 `cat-cottage/` 和 `docs/cat-cottage/`。根目录 v5.4.2、《风铃群岛》和其他入口保持原样。

## 玩法验收

| 环节 | 预期表现 | 证据 |
| --- | --- | --- |
| 角色辨识 | 年糕圆脸、橘纹和铃铛，墨点高耳、绿瞳和领结，栗子灰纹、短耳和花饰 | [对照图](evidence/expressions.webp) |
| 动作节奏 | 年糕先看羽毛，再举爪洗脸，最后才回头找。墨点双爪合拢，栗子躲回箱子。 | [短片](evidence/lick.mp4)、[关键帧](evidence/actions.webp) |
| 近距离陪伴 | 额头、脸颊、鼻尖均可点选，有按钮替代。手帐按伙伴与部位去重，可重演。 | [近景](evidence/portrait.webp)、[手帐](evidence/faces.webp) |
| 收集与养成 | 12 件趣事和 9 张表情独立计数。三只猫各有安家动作。 | [规则与场景测试](test.mjs)、[双坐垫](evidence/pair.webp) |
| 迁移 | 保留 v1 键。若切到后台时尚未完成邀请，恢复时回到年糕。旧档补齐新字段，导入前允许取消。 | [存档校验](src/save.ts)、[浏览器回放](check.py) |

## 性能及视觉复查

在同一 Linux 环境用 Chromium 156 和软件渲染对照两个版本。表中是各视口初始帧的 Three.js 渲染统计。分辨率和镜头沿用旧版，WebGPU 竖屏在桌面浏览器中模拟。

| 场景 | v0.1.0 绘制调用 | v0.2.0 绘制调用 | v0.1.0 三角形 | v0.2.0 三角形 |
| --- | ---: | ---: | ---: | ---: |
| [WebGL 2 横屏 960 × 600](evidence/home.webp) | 183 | 135 | 148949 | 171655 |
| [WebGPU 竖屏 393 × 852](evidence/mobile.webp) | 176 | 135 | 147773 | 171655 |

增加了脸部曲面、眼睑、舌头、爪垫和弯曲尾巴。第一轮横屏为 269 次绘制和 196767 个三角形。将同一关节上的固定几何按材质合并，减少耳朵倒角与小物件细分。合并前将顶点转换到关节局部空间，保留镜中表情同步。初始场景树的警戒线设为 150 个可见网格和 180000 个三角形，见 `test.mjs`。该限制只覆盖初始视角。

主 JS 从 880.78 kB 增至 901.58 kB，gzip 后从 245.28 kB 增至 254.51 kB。Vite 会提示单块超过 500 kB。页面随包加载 Three.js，截图与短片只用于复查，不参加游戏加载。

## 复测记录

- 20 项规则、姿态、拾取、预算及存档测试全部通过，类型检查与生产构建通过。
- WebGPU 和 WebGL 2 的完整浏览器回放均通过。检查了主视角、近景按钮、手帐照片、双猫合照和角色关键帧。墨点揉额头和点鼻尖会分别睁开不同的眼睛。
- 仓库原有九个参考机位的通道平均绝对误差与均方根误差均为 0。

## 复测方法

环境为 Node.js 24、Python 3、Playwright、Chromium、FFmpeg 和 ffprobe。在本目录运行以下命令。测试网页只绑定回环地址，`poses.py` 在临时目录打包，发布包没有调试接口。

```sh
npm ci
npm test
npm run build
python3 check.py full
python3 poses.py movie
sh evidence.sh
```

- `check.py full` 走正式静态包。两端依次点「摸摸」、鼻尖、脸颊、手帐重演、高抛羽毛、猫册、刷新、拍照。竖屏另测邀请墨点和双坐垫。横屏另测饼干、鼠标低拖、导出、旧档取消与确认替换、再次刷新。
- `poses.py movie` 使用游戏的实际场景与模型，固定 384 × 384 机位绘制 12 张表情、9 张动作和 108 帧洗脸动画。短片按 24 帧每秒编码，无音轨，按等间隔采样，不能用来测真实帧率。系列图和视频会写入 `evidence.sh` 打印的临时目录。
- 仓库根目录另运行 `python3 windvale/build.py` 和 `python3 windvale/build.py --check --play --reference --media`。保护原有九个参考机位和发布媒体。
- GitHub Pages 更新后在本目录执行 `python3 verify_pages.py`。它将用版本参数下载入口、样式、脚本及许可证，与本地构建逐字节比对。追加 `--bare` 可复核不带参数的地址。

## 范围与回退

未在真实手机上测量持续帧率、发热、耗电及音效听感。角色和道具使用预设位置，切换伙伴时会直接换位。照片与进度只保存在本地，换设备需手动导入。尚无跨房间寻路或云同步。

回退前在设置里导出当前存档。在新的修复分支仅还原本版本改动的两个目录到 [db9cd2f](https://github.com/lance-baba/fused-world/tree/db9cd2f/cat-cottage) 并复测发布。旧版不会展示表情手帐，保留备份便于恢复新版数据。
