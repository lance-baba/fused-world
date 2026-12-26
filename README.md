# 一粒星球 · 第一片河湾

**P2 · 0.2.0 · 初见河湾**　给第一户人家选一块地。靠河只要三份木料，高坡要六份。等雨落下来，再看看这笔账。

![从轨道看河湾](docs/views/planet.png)

[下载整个项目](https://github.com/lance-baba/fused-world/archive/refs/heads/tiny-planet.zip) · [观看 24 秒上下分屏](https://raw.githubusercontent.com/lance-baba/fused-world/tiny-planet/examples/p2/first-look.mp4) · [本机制作指南](docs/studio.md) · [P2 试玩与验收](docs/P2.md)

## 让新手自己玩

解压下载的项目，用桌面 Chrome 或 Edge 打开 **TinyPlanet.html**。点右上角的摄像机，选 **阿野** 或 **予安**。两人各自从零开始，自己的存档单独保留。点上方人名可以收起反应文字，底部可快进或拖动。想留作剪辑素材，请在退出前点「导出」。

[对照片](examples/p2/first-look.mp4) 上面是阿野，下面是予安。想看完整经过，在「只读回放」里选 examples/p2/scout.json 或 keeper.json。独立评审可直接用 **Blind.html**，里面有十段未标明性格的无声回放。

<img src="docs/views/guests.png" width="29%" alt="选择新手"> <img src="docs/views/preview.png" width="29%" alt="试摆"> <img src="docs/views/follow.png" width="29%" alt="跟随居民">

## 先玩一局

1. 解压 ZIP，在电脑上用 Chrome 或 Edge 打开 **TinyPlanet.html**。游戏已打包，游玩无需账号、安装命令或网络。浏览器限制本地文件时，用下方的本机服务。
2. 拖动星球，点「降落河湾」。点居民跟随，看看他们取水、砍树和搬木材。滚轮或双指缩放，右键或近景双指同向拖动可以环视。
3. 点「建造新家」，选地上的 ＋ 试摆。按返回可以反悔。确认才扣材料。第一局试试浅滩 1，等雨季再决定要不要迁到高处。点左下角加速，空格或暂停按钮可以停下来细看。
4. 点右上角摄像机，选「导出录制包」。也可选「只读回放」，打开 **examples/river.json**。拖到 94.8 秒看进水，128.2 秒看迁居。退出后回到自己的村庄。

![跟随居民](docs/views/builder.png)

## 想在自己电脑上配音

**一次游玩可以拍出多条片子。** 录制包保存当时的决定、事件和镜头。可以只重拍下雨的几秒，改成竖屏，或者跟着另一个人。换旁白时连画面也不用重拍。

- 先用 [无声样片](examples/river.mp4) 和 [试读字幕](examples/river.srt) 对一次时间。这个样例由固定的三条输入生成，手动选了四段，试读词另写。
- [本机制作指南](docs/studio.md) 包含 Windows 和 macOS 操作、旧版本封存、导出 MP4、字幕和混音。私人项目放进 local/，该目录由 Git 忽略。
- 两位 AI 玩家在本机以可见线索、记忆和偏好决定操作。已支持本地批跑、原镜头重拍和反应字幕。自动选故事和生成长篇旁白仍在后续计划中。

## 取回源码

独立分支为 **tiny-planet**。请克隆到新目录，保留原有项目。运行工具用 Node.js 22 或更高版本。

```sh
git clone --single-branch --branch tiny-planet https://github.com/lance-baba/fused-world.git tiny-planet
cd tiny-planet
node studio/make.js verify examples/river.json
npm start
```

打开终端显示的本机地址。加上 /blind 打开独立盲评页。用 Ctrl+C 停止。只在修改代码或需要无界面录制时安装依赖。

```sh
npm ci
npm run build
npm test
npm run check
```

最后一项用已安装的 Chrome 检查 WebGPU 和 WebGL2。独立显卡、集成显卡与软件渲染的速度会有差别。手机表现要单独实测。

| 文件 | 从这里开始 |
|---|---|
| [制作总纲](docs/plan.md) | 立项时的路线、预算、画质与性能目标 |
| [P1 工程记录](docs/P1.md) · [架构与兼容约定](docs/architecture.md) | 世界规则、录制格式、客户端和离线制作的边界 |
| [模拟](src/core) · [渲染](src/view) · [交互](src/client) | 改源码后重新构建 TinyPlanet.html |
| [桌面制作](studio/make.js) · [测试](test) | 处理录制包和核对结果 |
| [P0 实验](experiments/basin-001) · [初期记录](docs/evidence.md) | 两种简单策略的早期对照实验，与当前河湾隔离 |
