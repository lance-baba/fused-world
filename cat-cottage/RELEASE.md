# 猫猫又忘了 v0.9.0 · 杏子湾动物村

[进花园猫庄](https://lance-baba.github.io/fused-world/cat-cottage/?v=0.9.0) · [去村里](https://lance-baba.github.io/fused-world/cat-cottage/?village=1&v=0.9.0) · [13 秒动作实拍](https://lance-baba.github.io/fused-world/cat-cottage/life.mp4?v=0.9.0) · [回养成小屋](https://lance-baba.github.io/fused-world/cat-cottage/?roam=0)

![杏子湾的两座住宅与喷泉](evidence/webgl2-village.webp)

## 猫的一天

打开客厅后，猫会自己走动。普通散步和家具探索交替发生。每轮从沙发、猫树、桌底、窗边和矮榻中随机抽取地点，抽完后再开始下一轮。也能点「去哪儿」指定目的地。进入动物村或打开选择菜单会暂停客厅。

| 地点 | 可以观察到的动作 | 互动边界 |
| --- | --- | --- |
| [沙发](evidence/webgl2-sofa.webp) | 走到坐垫前，调整朝向、蓄力、跃起，落稳后转身洗脸 | 改道时先跳下来 |
| [猫树](evidence/webgl2-tree.webp) | 从下层踏板跳到上层，坐下眺望，再按原路逐级下地 | 两级跳跃，暂不支持沿柱抓爬 |
| [桌底](evidence/webgl2-table.webp) | 放慢步速，压低肩颈，从桌腿之间穿过 | 通过期间不接受横向改道，避免撞腿 |
| [窗边](evidence/webgl2-sun.webp) | 到西窗下面的暖色小毯上蜷卧休息 | 呼唤或另选地点可以打断 |

![客厅四种互动的实拍分镜](evidence/life.webp)

### 动作和碰撞

- 使用 Three.js 0.187.0 和 animaJS 0.6.0。猫的模型步态与寻路共用实时步幅。支撑期间缓存脚掌的世界坐标和朝向，离地、换步、长帧间隔及超出关节活动范围时重新取样。转弯时缩小允许横移的角度，并加入换脚。
- 每个关节根据蒙皮权重计算旋转中心。切换动作时，在该中心插值位移、旋转和缩放，并同步身体高度。小鹿和野兔也使用同一套过渡。
- 起跳点、平台中心和高度由客厅路径数据管理。跳跃按高差确定时长，在重力弧线之外为伸展的爪子增加越沿空间。落地时由前脚先接触，后脚跟进。使用每秒 90 次的运动子步，跟拍机位根据地点改变，支持拖动微调。
- 地面规划净距从 1.24 增至 1.68 个场景单位。桌下通道单独检查四条桌腿。镜头在桌下保持低位，猫树机位随高度上升。旧存档和五款外形收集记录沿用 v0.8.0。

## 杏子湾的住房

点「逛村子」后，拖动转头，用 WASD 或左下摇杆在村道和院门间移动。也能在全村直接选住宅。进入合院后可近看小鹿、野兔，点「打招呼」看它们抬头和竖耳。Esc 从院内返回全村，再按一次回客厅。

[村道](evidence/webgl2-street.webp) · [苹果林合院](evidence/webgl2-yard.webp) · [小鹿](evidence/webgpu-roe-fawn.webp) · [野兔](evidence/webgpu-brown-hare.webp)

| 住宅 | 本版居民 | 玩法 |
| --- | --- | --- |
| 花园猫庄 | 虎斑猫、橘猫幼崽、挪威森林猫、蓝波斯猫、暹罗猫 | 三位养成伙伴各自保存外形，客厅一次展示一只。点猫名切换，拍照收集 |
| 苹果林合院 | 狍幼崽、欧洲野兔 | 两只动物同时出现在前院。能观察觅食、警觉和回应，尚无独立养成或房屋内部 |

本版把可用外形数量作为分庄依据。先按可共居环境隔开，再按动物类群计数。同一环境内，同类达到三款就独立分庄，少于三款的与相容邻居共用大院。计数不依赖拍照进度。分配函数在 `src/estates.ts`，渲染、村道通行、视角和居民在 `src/village.ts`。草地里的鹿与兔归入同一环境，后续犬类可以另设环境，避免直接混住。新类群需提供模型、动作适配和场景入口。当前已开放两处住宅。

### 后续开发顺序

1. 先为合院补充步行和觅食路线、室内休息区，验证多只动物互相避让、共用设施和远近细节切换。
2. 接入犬类的步幅与体型参数、嗅闻和招呼反应。复用支撑落点、关节过渡、住宅分配和路径检查，为犬类建立独立的模型与接触测试。
3. 增加跨住宅访客记录与照片，再扩展村道和住户。每次扩容要验证旧存档、资源释放、竖屏操作和低性能设备表现。

## 验收与复现

在本目录用 Node.js 24 执行 `npm ci`、`npm test`、`node contact.mjs` 和 `npm run build`。浏览器验证使用 Chromium 和 Python Playwright。运行 `python3 check.py village` 检查从猫庄到村庄的完整流程，`python3 check.py street webgpu` 检查直达入口，`python3 life.py movie` 和 `sh life-evidence.sh` 复现短片与截图。

- 46 项自动化测试通过。包含旧有 2,754 次地面移动、三种时间步长下的自主探索、上层改道、桌下通行限制、两院通行与分庄规则。
- 在五个真实 GLB 骨架上，用 90 Hz、持续 3 秒的变速转弯和变步幅步行作对照。关闭落脚缓存时，连续支撑帧之间的平均爪尖位移为 0.007205 至 0.009778 个场景单位。开启后五款均小于 0.000001。测量限定于采样器中的连续支撑期，未涵盖换步过渡和所有游戏帧。
- `contact.mjs` 在五款模型上各测沙发、桌底、猫树，共 15 组。按 24 fps 模拟，跳跃逐帧取样，其余每五帧取样，检查每七个顶点中的一个。抽样的最大猫树软垫侵入约 0.0084 个场景单位。测试只覆盖指定几何区域和时间点，仍可能见到尾巴贴家具、毛束穿过软面或急转时的短暂滑动。
- Chromium 中通过 WebGPU 竖屏和 WebGL2 横屏检查了地图、鹿兔近景、步行、返回客厅及四处家具互动。WebGPU 另测了村庄直达链接和 Esc 返回。干净安装构建后，页面和脚本与工作区构建一致。
- 短片由 WebGPU 渲染，704 × 396，24 fps，共 312 帧。实拍中单帧最多 32 次绘制，三角形峰值 161,107。四段使用固定起点，略去从远处寻路的时间，动作按游戏时间播放。采用软件图形后端验证，未测试实体手机的帧率、发热和功耗。Vite 仍提示主脚本超过 500 kB，gzip 后约 382 kB。

## 资源和回退

[上游 animaJS 源码](https://github.com/maxliebscher/animaJS/tree/bef3fd346645c4d68bac266a99fc3e52da5f2690)固定在本地依赖包中。新增的 [roe-fawn 和 brown-hare](https://github.com/maxliebscher/animaJS/tree/bef3fd346645c4d68bac266a99fc3e52da5f2690/extras/sculpts) 共 3,422,528 字节，进入村道或合院时按需加载。模型原始网格和颜色来自 Tripo Studio，上游对其有权许可的改编部分采用 MIT。详见[第三方声明及动作资料](public/animajs-notices.txt)和 [Tripo 第 5.2 节](https://www.tripo3d.ai/terms)。

[上版说明](https://github.com/lance-baba/fused-world/blob/93f9926/cat-cottage/RELEASE.md) · [v0.8.0 发布包](https://github.com/lance-baba/fused-world/tree/663e992/docs/cat-cottage)。回退只需从 663e992 恢复 `cat-cottage/` 和 `docs/cat-cottage/`，不改动其他游戏。
