# 猫猫又忘了 v0.12.0 · 三桥四邻

[打开全村地图](https://lance-baba.github.io/fused-world/cat-cottage/?village=1&v=0.12.0) · [回客厅](https://lance-baba.github.io/fused-world/cat-cottage/?v=0.12.0) · [操作说明](README.md)

![杏子湾全村地图](evidence/valley-map.webp)

## 沿着河谷走一圈

原先只有喷泉周围的两排房子。现在四座老宅留在村心，路网向四方延伸。玩家可以步行的外边界由 31.8 × 30.3 扩至 212 × 176 个场景单位。新地形在地图外缘继续延伸成山丘。这个比例按紧凑的小村落设计，实际步行区还要扣除建筑、树林、田畦和河道。建筑采用与老宅一致的浅墙、木框、彩瓦和暖色光照。

点「逛村子」从老宅出发。拖动画面转身，按 WASD 或拖动左下角摇杆走路。左上小图北向固定，红箭头跟着玩家转向。过河请找三座木桥。也可以直接点地图上的地标，抵达居民工作地点。

| 区域 | 地形与地标 | 居民与村务 |
| --- | --- | --- |
| [松针岭](https://lance-baba.github.io/fused-world/cat-cottage/?village=ward0&v=0.12.0) | 西北松林，从钟面和瞭望台认出驿站 | 巡林邮差边牧需要能防雨的邮袋 |
| [风麦坡](https://lance-baba.github.io/fused-world/cat-cottage/?village=ward1&v=0.12.0) | 东北高坡有风车、麦田与筒仓 | 运粮母马需要平衡左右的负重 |
| [杏花渡](https://lance-baba.github.io/fused-world/cat-cottage/?village=ward2&v=0.12.0) | 西南桥头花树下的条纹雨棚 | 虎斑猫花艺师要给细口花瓶配花 |
| [青苹谷](https://lance-baba.github.io/fused-world/cat-cottage/?village=ward3&v=0.12.0) | 东南果树与两翼透光的育苗温室 | 小鹿和野兔为牧场准备来年的种子 |

![过桥、河岸、松林驿站、风车粮仓、河畔花铺和育苗温室](evidence/valley-tour.webp)

## 帮一次忙

![四处岗位的建筑和动物](evidence/valley-shops.webp)

靠近工坊，等动物出现后点「帮忙」。选错会收到提示，可以立即再试。完成后门口会摆出成品，地图上会打勾。四项村务集齐后，喷泉广场挂起彩旗。原有的十二枚手帐印记仍负责解锁灯会。村务进度可随原存档导入导出，旧档默认尚未帮过忙。

![触控版的边牧、母马、虎斑猫和鹿兔](evidence/valley-keepers.webp)

![集齐村务，开启原有灯会后的喷泉广场](evidence/valley-fair.webp)

## 规模与边界

- 新增四处工坊和 28 栋民居外景。可在门前互动，装饰住宅没有室内空间。四处岗位共用已有动物模型，只在附近加载与更新。上岗时会坐守、喘气、吃草或抬头。村务用选择和场景反馈表现分工，送信、运粮等后续情节用文字交代。动物暂时不会跨街区自主通勤。
- 进入庄园仍切换至原来的客厅或院落。地图底部四个按钮保留直达住宅的功能。坡地和房屋使用简化碰撞范围，边缘、植被和局部道具仍可能有穿插。
- Three.js 0.187.0。没有新增外部动物资源。沿用 [animaJS 0.6.0 署名与许可](public/animajs-notices.txt)。发布目录从 36147136 字节变为 36163404 字节，主脚本 gzip 后约 406 kB，仍有 Vite 大包提示。

## 质量检查

66 项 Node 测试通过。新增测试沿路网每隔约 0.1 个单位检查通行与台阶，覆盖三座桥、四条工坊入口、绕行老宅及沿河阻挡，并核验任务重试、重复提交和旧档读取。最初两座桥向南直走会遇到工坊后墙，现将工坊移至路侧，保留连续的环路。动画模型用世界坐标定位，避免居民与影子分开。

全新目录使用 npm ci 重建后，发布文件逐字节一致。Chromium 软件渲染下的 WebGPU 393 × 852 竖屏、WebGL 2 960 × 600 横屏都通过了地标跳转、四处村务答错重试、刷新、彩旗与方位图移动检查。另测原有的步行进合院、鹿兔跟拍、打招呼和返回客厅。

河岸和道路边缘采用密集网格，其余平地放宽采样间距。静态部件按街区合批。下表比较本版优化前后的 WebGPU 游戏画面，使用同一套 832 × 468 专用机位。它们不代表全村最坏情况，也不能推算实体手机帧率。

| 机位 | 绘制调用 | 三角形 |
| --- | ---: | ---: |
| 桥头 | 53 → 10 | 272117 → 150297 |
| 河岸 | 54 → 11 | 266851 → 143039 |
| 松林驿站 | 12 → 12 | 266931 → 143707 |
| 山顶粮仓 | 18 → 18 | 268263 → 145039 |
| 河畔花铺 | 105 → 25 | 292969 → 173729 |
| 育苗温室 | 114 → 34 | 325905 → 208657 |
| 灯会广场 | 149 → 26 | 275711 → 152931 |

本版仍为试玩版。尚无真人无提示三轮试玩、实体手机温升、续航和听感数据。

## 复查

在仓库根目录使用 Node.js 24、Python Playwright、Chromium 和 ImageMagick。固定机位和自动触控截图保存在临时目录，最后一条图像命令将实景整理到 evidence。

```sh
cd cat-cottage
npm ci
npm test
npm run build
python3 check_valley.py
python3 check.py street webgl2
python3 valley_views.py
sh valley-evidence.sh
cd ..
python3 windvale/build.py
python3 windvale/build.py --check --play --reference --media
```

上线后在 cat-cottage 下运行 `python3 verify_pages.py` 和 `python3 verify_pages.py --bare`。需要回退时先导出存档，仅从 cb7aa84 恢复 cat-cottage 和 docs/cat-cottage 两个目录。旧版保存时会丢失村务字段。

[上版发布包](https://github.com/lance-baba/fused-world/tree/cb7aa84/docs/cat-cottage) · [制作卡](quality.json)
