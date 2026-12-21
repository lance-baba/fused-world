# 猫猫又忘了 v0.11.0 · 杏子湾手帐

[进客厅](https://lance-baba.github.io/fused-world/cat-cottage/?v=0.11.0) · [翻开手帐](https://lance-baba.github.io/fused-world/cat-cottage/?journal=1&v=0.11.0) · [逛杏子湾](https://lance-baba.github.io/fused-world/cat-cottage/?village=1&v=0.11.0) · [看 14 秒游戏实拍](https://lance-baba.github.io/fused-world/cat-cottage/journey.mp4?v=0.11.0)

![沿喷泉后的小径去拜访第二排的新邻居](evidence/album-map.webp)

## 十二次相遇

从手帐里点一个空格，直接去拜访那户人家。第一次看到对应的动作，游戏会自动留影。点亮的格子里有一小段故事，也能约它们再玩一次。十二格随意挑，离开后再来，进度会留在这个浏览器里。

| 住处 | 三枚印记的拿法 |
| --- | --- |
| 花园猫庄 | 跟着三只猫追逐，等它们互相理毛、一起睡着。等不及可以点「同伴」。 |
| 苹果林合院 | 分别跟拍行走的小鹿、跳跃的野兔。打个招呼，看它们一起竖起耳朵。 |
| [松果犬庄](https://lance-baba.github.io/fused-world/cat-cottage/?village=dogs&v=0.11.0) | 分别和边牧、德牧、腊肠犬玩一次抛球。等它把球送回再换狗。 |
| [风车牧场](https://lance-baba.github.io/fused-world/cat-cottage/?village=ranch&v=0.11.0) | 分别跟拍母马和小马驹结伴跑，再分苹果给它们。 |

收集到三、六、九枚印记时，依次解锁薄荷、海盐、紫藤三款客厅花毯。第十二枚会解锁广场灯会。集齐后还能下载一张用自己拍到的十二个瞬间拼成的明信片。灯会可切回白天，所有住处继续开放。

![手帐和广场灯会，竖屏触控测试](evidence/album-evening.webp)

## 和三只猫传球

客厅点「同伴 → 毛线接力」，先看看它们围成三角形，再点一只没拿球的猫，下一传就会滚到它面前。猫转头盯着球，用前爪把球拨出去。五种外形按前腿长度分别调整触球点。放着不动也会自己传球。接力可以随时退出，且不影响手帐收集。

![三只猫围在花毯旁](evidence/album-yarn.webp)

## 新住户的动作

犬只在院里各自活动，抛球后转身追球、减速、低头再衔回。球跟随嘴部关节。母马和马驹沿弯道同行，保持前后间距。点「全景」可以看同院的伙伴，点名字切回跟拍，拖动画面换角度。

![犬庄和牧场实拍选帧](evidence/journey.webp)

短片使用游戏场地、模型和动作，以专用机位分段录制。WebGPU 输出 336 帧，704 × 396，24 帧每秒。剪辑省略了等待与操作时间。采样峰值为 17 次绘制、156912 个三角形。这些数字只覆盖短片机位。

## 验收记录

- Node.js 测试通过 64 项，含旧档迁移、错误存档、重复收集、花毯和灯会解锁、传球、不同步长的取球、结伴跑、步行路线和照片排版。
- 三猫 40 轮随机回放中，249 次家具请求全部到达。三维中心距离最小为 1.417 个场景单位。五种猫与沙发、茶几、猫树共 15 组模型接触采样通过。挪威森林猫与猫树软垫仍测到约 0.008 个场景单位的局部重叠。
- 在同一条运动轨迹上分别关闭和开启支撑脚定位，每只动物以 90 Hz 采样 15 秒，包含两次取球或结伴跑。下面列出速度至少为 1、步态相同、同一脚连续支撑时，趾端每帧移动的平均距离，单位为场景单位。数值越小，脚掌落地后越稳。

| 模型 | 关闭 | 开启 |
| --- | ---: | ---: |
| 边牧 | 0.0007204 | 0.0000964 |
| 德牧 | 0.0013922 | 0.0005801 |
| 腊肠犬 | 0.0000432 | 0.0000432 |
| 母马 | 0.0101584 | 0.0002714 |
| 小马驹 | 0.0062504 | 0.0002643 |

腊肠犬的差异在表格精度内不可见。这个指标不覆盖换步瞬间、毛尖和尾巴。急转、贴近家具、伸爪和衔球时仍可能出现滑步、接触缝隙或局部穿插。

![竖屏游玩的十二次相遇](evidence/album-card.webp)

### 构建与回归

- Chromium 软件渲染测试覆盖 WebGPU 393 × 852 竖屏、WebGL 2 960 × 600 横屏。两轮均从空档开始，指定毛线球传向、逛完四户、集齐十二格、换花毯、下载、点灯、刷新并回访。刷新后保留十二张纪念照和一张手动照片。横屏轮次早于竖拍相框调整，调整后重跑了 WebGPU 全程和 WebGL 2 直达入口。竖屏明信片为 1400 × 2292。
- 全新目录安装依赖后重新构建，与发布目录逐文件一致。单猫直达手帐，邀请同伴、收集印记，再直达牧场和犬庄，进度保留。浏览器请求记录中，客厅没有预取犬、马和宣传短片。
- 仓库根的《风铃群岛》v0.1.126 构建、双后端游玩、旧版参考对比和媒体解码通过。该项目目录无变更。

## 存档、资源与边界

- 使用原来的 IndexedDB 存档。旧档补入空手帐。纪念照独立于最近十二张手动照片。空间不足时优先保留进度，缺图的明信片会显示编号。换设备前请到小屋设置里导出存档。
- Three.js 0.187.0，默认 WebGPU，支持 WebGL 2。生产目录共 25 个文件，合计 36147136 字节，上版 24357461 字节。犬模型共 5366656 字节，马模型共 3383304 字节，各自首次进入时才加载。短片单独播放。主脚本压缩前约 1.27 MB，gzip 后约 399 kB，Vite 仍提示大文件。
- 模型和动作沿用 [animaJS 0.6.0](https://github.com/maxliebscher/animaJS/tree/bef3fd346645c4d68bac266a99fc3e52da5f2690)。犬用原生模型包，表面细节比带贴图的猫、马简单。雕塑部分沿用 Tripo 来源标注和使用限制，详见[许可](public/animajs-notices.txt)。
- 玩家可在客厅和村道行走。犬庄和牧场用全景与跟拍观察。住户在各自的场地内沿规划路线活动，离开场地后暂停。本版为可通关的试玩版，尚未做真人无提示三轮试玩、手机真机续航、温升和听感验收。

## 复查和回退

使用 Node.js 24、Python Playwright、Chromium、FFmpeg。在仓库根目录运行下列命令。浏览器测试输出到系统临时目录，短片脚本输出新的临时目录。

```sh
cd cat-cottage
npm ci
npm test
node traffic.mjs
node contact.mjs
node footwork.mjs
npm run build
python3 check_journey.py
python3 check_journey.py direct webgl2
python3 journey.py movie
sh journey-evidence.sh
cd ..
python3 windvale/build.py
python3 windvale/build.py --check --play --reference --media
python3 windvale/build.py --check --media
```

发布后在 cat-cottage 下执行 `python3 verify_pages.py` 和 `python3 verify_pages.py --bare`，逐文件比对 GitHub Pages 与本地发布包。

[上版 v0.10.0 发布包](https://github.com/lance-baba/fused-world/tree/9d02695/docs/cat-cottage) · [制作卡与模块索引](quality.json) · [操作说明](README.md)

需要回退时先备份新版存档。从基线 456215d 恢复 cat-cottage 和 docs/cat-cottage 两个目录并重新发布。旧版保存时可能丢失新增手帐字段。
