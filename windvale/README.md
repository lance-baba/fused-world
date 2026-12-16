# 风铃群岛 Windvale · v0.1.99

[进入群岛](https://lance-baba.github.io/fused-world/windvale/?v=0199) · [实景与验收](https://lance-baba.github.io/fused-world/windvale/compare-0199.html) · [含音乐离线包](https://lance-baba.github.io/fused-world/windvale/windvale-music-0.1.99.zip) · [源码](https://lance-baba.github.io/fused-world/windvale/source-0.1.99.zip)

## 游玩入口

新存档从启程坡跟着提示做。老存档点旅册 → 玩法指南 → 重走初来群岛。沿途提示可在同一页关闭，练习不会消耗鱼饵。学过的内容可以重新练。
旅册 → 旅记 → 今天去哪儿，可以打开推荐的课程和地图。地图用双指缩放，单指拖动，点空地可留标记。选地点后点规划路线，可选风迹或自动赶路。推摇杆立即接管。没有安全步道时请手动探索，水下、滑翔和跨层移动不会自动执行。

## 初来群岛

跟小杏学会走路、环视、采果、查看背包、钓鱼、下厨和滑翔。轻点提示旁的叉可以自由探索。

## 行旅导师

在旅记中选一项练习，或在旅途中跟随现场提示。

## 群岛绘卷

缩放地图，切换地层，点选地标或在空白处留下印记。

## 风的指引

在地图选地标，沿风迹徒步或开启自动赶路。推摇杆随时接管。

## 今天去哪儿

打开旅记，挑一个心动的去处。跟着风迹走，或随时去别处看看。

## 潮灯深庭

石窟南口亮金灯，北口亮蓝灯。潜水时跟着箭头找回入水处，打开水下地图追踪两座珠庭。

## 鲸歌峡

在石窟金灯南侧潜到八米，沿荧光海草向南游。看鲸从头顶经过，跟随银鱼找到沉星仪。

## 鲸息流光

开启音效，转身听鲸鸣。游向银鱼群，看它们分流。入夜后，鲸背与海草亮起。

## 潮生百色

在鲸歌峡停留片刻看鲸靠近，再到石窟南口看鳟鱼追逐银线鲦。西岸有紫色海草，东岸有珊瑚红和琥珀色的叶尖。

## 鳞光与琉璃

从鲸歌峡看星背鲸的眼睛与星斑，在两侧珠庭寻找半透明水母，到石窟南口用旅拍观察鳟鱼和金纹鲈。

## 游息有时

留意星背鲸发力后的滑行、水母伞盖收缩和鱼鳃开合。潜到湖底寻找阔叶草、红扇藻、螺旋水草、羽叶草与星盏花。

## 瀑布之后

从北岸栈桥走进萤石回廊。听水声，留意石壁间的天光。新路能往返，原来的三音路线仍通向星环遗迹。

### 邻里一日

早市跟着汐生去看望面包房的兄妹，再到集市看他和清梨交换食物。晚归去松帆驿，看两人共进晚餐。

### 听见手艺

在风车村和赤陶岭的摊位外停步，听筛麦和陶轮。靠近打招呼，手艺人会停手。送完信再回村，听檐下的麦穗铃。

首次移动开启音乐与音效，可在设置中分别关闭。离线包内含完整声轨。轻量版和源码另取网站 audio 目录。

## 游玩

| 操作 | 触屏 | 电脑 |
| --- | --- | --- |
| 行走、游泳、攀坡 | 左下摇杆 | WASD 或方向键 |
| 观察、缩放 | 拖动、双指缩放 | 拖动、滚轮 |
| 疾跑 | 按住疾跑 | 按住 Shift |
| 下潜或上浮 | 深水中点下潜或上浮 | 空格 |
| 继续下沉 | 按住深潜 | 按住 Shift |
| 跳跃、展开或收起风筝翼 | 点跳跃，空中再点 | 空格，空中再按 |
| 玩法主操作、副操作 | 点屏幕对应提示 | E、F |
| 敲铃、交谈、乘风起飞 | 靠近后点互动按钮 | E |
| 定格旅拍 | 设置 → 定格旅拍 | P，Esc 返回 |
| 地图及目标 | 右上地图或左上进度 | M，Esc 返回 |

朝陡坡走可自动攀爬，进入深水会游泳。疾跑、攀爬、滑翔耗体力，休息可恢复。地图可传送至已唤醒的塔，在塔下互动可起飞。

进度存在本机浏览器，禁用存储时仅本次有效。设置中点两次“重新启程”会清除进度。

右上设置可调音量、天气、画质。默认 WebGPU，低帧率时可手动切换 WebGL2。手机请用新版 Safari 打开 HTTPS 链接。

## 开发

安装 esbuild 0.25.12 放到 PATH 或 windvale/node_modules/.bin/。

仓库内先运行 `python3 windvale/build.py --plan`。构建后用 `python3 windvale/build.py --check --play --reference --media --affected` 按依赖验收。里程碑追加 `--full`。适用边界见制作标准。

本篇从融合世界 v5.4.2 的提交 `70fa1ff` 起步，复用 Three.js r170、原生 WebGPU 渲染器及着色器编译工具，改编旅人骨架。地图、风铃建筑、风筝翼、探索规则、画面材质和界面独立实现。现阶段为单人探索短篇，战斗和完整剧情尚未开放。旧作的海洋、鱼群和飞行模式仍可在[原版页面](https://lance-baba.github.io/fused-world/)游玩。

在仓库或源码包根目录使用 Python 3.12 和 libdeflate 共享库（发布环境 1.23，Debian 包 libdeflate0），构建产物只写入 docs/windvale。日常构建使用随附的 WGSL 库，无需联网。

```sh
python3 windvale/build.py
python3 windvale/build.py --check
python3 -m http.server 8000 --directory docs/windvale --bind 127.0.0.1
```

打开 http://127.0.0.1:8000/ 即可。只下载单文件包时，可解压后在相同目录运行本地 HTTP 服务，打开 windvale-0.1.99.html。离线运行需要浏览器支持 DecompressionStream。

修改 shaders.js 后，使用 Node.js 22 以上版本和 GNU cpp 重新生成专用 WGSL 库。以下步骤适用于 Linux。

```sh
npm install --prefix windvale --no-save --no-package-lock @webgpu/glslang@0.0.15 naga-wasi-cli@0.1.0
python3 windvale/build.py --gpu
```

引擎笔记见仓库 windvale/ENGINE.md。

自动测试需要 Python Playwright 和 Chromium。可设置 CHROMIUM 环境变量指定浏览器路径。测试通过回环地址启动临时服务，在软件渲染器上走完两条渲染路径，验证树木数量、林下覆盖、林光索引更新、水岸高度采样、湿地载入、草丛数量和地块剔除、天气切换与保存、雨后湿度、自动天气、北岸游泳与连续攀爬、草地恢复、黄昏投影复用、交互、攀爬、游泳、滑翔、气流、鹿群反应、棉尾兔避雨、水鸭间距、海鸥避让、动物对焦、送信、存档、传送与重置。帧率请以设备实测为准。

```sh
python3 windvale/check.py
python3 windvale/street-checks.py
```

Three.js 的版权归 Three.js Authors 所有，使用 MIT 许可。代码来源及许可声明保留在 src/three.js。

[上一版下载](https://lance-baba.github.io/fused-world/windvale/windvale-0.1.84.zip) · [历版攻略](https://github.com/lance-baba/fused-world/blob/main/windvale/HISTORY.md)

背包可扩容至 112 件，木屋旁可用仓箱。小杏可从图册打开，也能靠近后轻点。
