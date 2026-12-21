# 猫猫又忘了 v0.13.0 · 杏子湾的一天

[玩这一版](https://lance-baba.github.io/fused-world/cat-cottage/?village=1&v=0.13.0) · [看 16 秒游戏实拍](https://lance-baba.github.io/fused-world/cat-cottage/day.mp4?v=0.13.0) · [去河畔花铺](https://lance-baba.github.io/fused-world/cat-cottage/?village=ward2&inside=1&v=0.13.0)

## 试着跟完一封信

点「跟随」选边牧。它从松针岭的家跑去驿站，低头取信，沿西桥走到南岸。点「下一站」可以跳过路程。等信落在花铺的木台上，再点「进屋」，能在柜台上看见同一封信。出门后切换到花艺师，看看虎斑猫准备带什么去驿站。

![居民日程、交付、柜台和回家](evidence/day.webp)

### 居民时刻表

点名字直接跟随。时刻按村里的钟向下取整，进入已有存档会接着上次的时间走。

| 居民 | 离家 | 取货出发 | 完成交付 | 下班 | 到家 | 去向 |
| --- | --- | --- | --- | --- | --- | --- |
| [边牧](https://lance-baba.github.io/fused-world/cat-cottage/?village=follow0&v=0.13.0) | 06:05 | 07:08 | 09:53 | 13:22 | 14:01 | 松林驿站 → 河畔花铺，送信 |
| [母马](https://lance-baba.github.io/fused-world/cat-cottage/?village=follow1&v=0.13.0) | 06:15 | 07:18 | 10:37 | 14:40 | 15:18 | 山顶粮仓 → 麦香面包房，运粮 |
| [虎斑猫](https://lance-baba.github.io/fused-world/cat-cottage/?village=follow2&v=0.13.0) | 06:25 | 07:49 | 11:54 | 16:43 | 17:43 | 河畔花铺 → 松林驿站，送花 |
| [小鹿](https://lance-baba.github.io/fused-world/cat-cottage/?village=follow3&v=0.13.0) | 06:10 | 07:27 | 10:07 | 13:30 | 14:23 | 温室 → 西侧苗床，移栽 |
| [野兔](https://lance-baba.github.io/fused-world/cat-cottage/?village=follow4&v=0.13.0) | 06:35 | 08:09 | 11:19 | 15:13 | 16:23 | 温室 → 东侧苗床，播种 |

![五条运输路线和现场交接](evidence/shifts.webp)

全村共用一个时钟，06:00 至 21:00 对应 180 秒模拟时间。日程在村庄运行，打开菜单或切后台会暂停。跟随任一居民点「下一站」会一起快进。当天的物品和植株在换日后重置，原有「帮忙」村务和手帐印记单独保存。旧存档首次进村从清晨开始。

## 走进房子

拖动画面转向，用 WASD 或摇杆接管行走，点「自己走」也能结束跟随。到房子正门附近点「进屋」。可以绕着家具走，点「出门」或按 Esc 回到门外。四座中心老宅、四座工坊和 28 栋民居都设有入口。五位居民回家后，进它们的房子可以看见它们。原来的犬庄、牧场、猫庄、合院仍保留独立玩法入口。

![驿站、粮仓、花铺和温室](evidence/interiors.webp)

## 动作与通行

- 用弧长和地面坡度计算移动速度，入弯减速，按速度积分处理起步与刹停。信和花跟随头部，麦袋和育苗篮跟随躯干。卸货时物品移到接收点，种植后苗床逐渐长出植物。
- 边牧和猫在西桥分道。跟随镜头在墙前收近，遮住动物的近侧桥栏临时隐藏。玩家脱离跟随时会在动物旁找空位。
- 旧版直线路测发现花铺收信台挡路，已沿街挪开。半格搜索又发现八处入口受阻，田畦与林带已留出门前通道。现在从喷泉南侧可步行到达 36 处入口。
- 五条路线按每秒 60 次采样，检查行进连续性、桥面与岸线、静态障碍和居民间距。最小中心距离约 1.75 场景单位。低频取样也检查同一时刻的位置与任务。

### 落脚漂移实测

用仓库内的实际 GLB 骨架跑每只动物从出门到回家的路线。同一地形、日程和步态，以 60 Hz 取相邻两帧都标记为支撑的脚趾，排除变步态和速度低于 1 的帧。表中是平均每帧位移，单位为场景单位。

| 居民 | 关闭落脚锁定 | 开启落脚锁定 |
| --- | ---: | ---: |
| 边牧 | 0.001022 | 0.000112 |
| 母马 | 0.001858 | 0.000173 |
| 虎斑猫 | 0.000449 | < 0.000001 |
| 小鹿 | 0.000382 | < 0.000001 |
| 野兔 | 0.000379 | < 0.000001 |

这是动画求解器的支撑点读数。低速转身、步态过渡、毛发轮廓、负重和画面遮挡还要看实景。额外的起步测试检查前 50 毫秒位移，防止速度从零起步时位置却按匀速跳动。

## 试玩边界

五位居民按预设线路错峰出发，没有临时接单或动态绕路。取放物品和种植由骨骼挂点、插值和生长动画表现。室内通过门口切换场景，住宅共用基础布局和分区配色，居民到家后在室内显示休息姿态。室外门口仍可跟随到下一次出门。碰撞以简化边界和中心距离计算，不能保证每一帧都没有穿插。尚未做真人无提示三轮试玩、实体手机温升和续航测试。

## 本轮验收

- 72 项 Node 自动测试通过，含上下班循环、过桥、门口连通、旧档和加减速。五套骨架的落脚检查均通过。
- Chromium 软件渲染下，WebGPU 竖屏 393 × 852 和 WebGL 2 横屏 960 × 600 均完成选人、送信、进出花铺、换人、进粮仓、刷新恢复、下班探访流程。WebGL 2 另通过四处旧村务的答错重试、提交、刷新与彩旗检查。
- 目视检查运输、交接、回家及店内实景。17 个 WebGPU 固定机位中观测到的峰值分别为 38 次绘制和 233613 个三角形。两个峰值来自不同画面，不能当作全村最坏情况。
- 独立空目录安装并构建，包含短片的发布目录比对一致。仓库要求的风铃群岛构建、参考图、游玩和媒体回归通过。

## 复查与回退

使用 Node.js 24、Python Playwright、Chromium、ImageMagick 和 FFmpeg。实拍用游戏渲染器按指定模拟时刻逐帧取样，剪接八段，640 × 360、每秒 24 帧。它不代表设备的实时帧率。复查指令如下。

```sh
cd cat-cottage
npm ci
npm test
node shift_feet.mjs
npm run build
python3 check_shifts.py
python3 check_valley.py webgl2
python3 shift_views.py
python3 shift_views.py movie
bash shift-evidence.sh
npm run build
cd ..
python3 windvale/build.py
python3 windvale/build.py --check --play --reference --media
```

上线后在 cat-cottage 下运行 `python3 verify_pages.py` 和 `python3 verify_pages.py --bare`。需要回退时先导出存档，只从 c77ac40 恢复 cat-cottage 和 docs/cat-cottage 两个目录。旧版不会推进本版的居民时钟。

[上版发布包](https://github.com/lance-baba/fused-world/tree/91128ad49e6c4ed892d13f8c52847b543a33acd2/docs/cat-cottage) · [制作卡](quality.json) · [操作说明](README.md)
