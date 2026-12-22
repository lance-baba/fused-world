# 猫猫又忘了 · Kitty Forgets v1.1.0

[中文实验室](https://lance-baba.github.io/fused-world/cat-cottage/?catos=1&lang=zh&v=1.1.0) · [Play in English](https://lance-baba.github.io/fused-world/cat-cottage/?catos=1&lang=en&v=1.1.0) · [大客厅](https://lance-baba.github.io/fused-world/cat-cottage/?roam=1&v=1.1.0)

![CatOS 游戏实景](evidence/catos.webp)

## 试一试

进入实验室，等第一只猫追完羽毛棒。纸盒打断它时，看看它最后坐在哪里。再试试连续点毛线团和水碟，倒过来试一次。上方猫名旁是它偏爱的道具，点猫名能切换品种。切换到三只猫后，只放一只水碟，等后排两只猫也跟着吐舌头。

- 单个道具对应三种反应，十个道具之间有 45 种两两组合，另有五次模仿连锁。首次完成会出现编号、名字、猫咪的自述和动作顺序。图鉴提供线索、首次回放、发现次数、称号与分类。
- 实验室按 90 Hz 演算，依据路程、转角和品种控制接近与停步。已开始的动作能在分心阶段被打断。返回原目标受品种偏好、专注程度与时机影响。半速只改变时间推进。自动观察每次优先从当前模式还没遇到的条目挑选。
- 大客厅另有四个彩蛋。洗脸、打盹、坐下和猫树上的短暂停留均可触发。社交或移动中暂停这些表情。打开减少动态会暂停额外表情与实验室镜头推拉。
- 沿用 IndexedDB 原存档及导出格式。只保存首次的品种、同伴模式、道具、打断时刻和后续遇见次数。回放不会再次收录，PNG 卡片单独下载。回放重新演算动作，光照、画幅及骨骼过渡可能随设备帧率有差异。

## 复查

基线 d9279f0。只修改 cat-cottage 与 docs/cat-cottage。继续使用 Three.js 0.187.0、animaJS 0.6.0 和原有本地模型。

1. 101 项 Node 测试。新增用例核对五个品种各 80 种组合的完成、位移、离地高度变化和同伴间距，以及 45 个反向组合的延迟打断、三猫模仿时差、按帧率复算、客厅表情、存档迁移和损坏记录拒绝。
2. Chromium 软件渲染使用 WebGL 2 横屏 960 × 600 和 WebGPU 竖屏 393 × 852。检查首次收录、切换半速、两件道具、三猫连锁、卡片、英文重开与回放。逐步修正旧导航覆盖、按钮对比度、线索裁字与导出卡片底色。额外验证五种宽度（320、393、844、960、1280）的英文图鉴内容边界、960 × 964 全幅不透明 PNG 和从图鉴回客厅洗脸收录。
3. 重新安装锁定的依赖后单独构建，递归比对发布文件。主脚本 gzip 约 461 kB，Vite 仍有大文件提示。保存记录不含模型、逐帧数据或视频。
4. 同仓库独立项目继续使用既有检查，不替换参考画面或阈值。

实体手机、长时间能耗与三轮真人体验未覆盖。制作卡保留 trial。道具的接触按距离近似，未逐帧检验每种体型的爪尖接触。实验室采用预设道具位置与编排的动作片段，玩家能改变打断时间和顺序。

## 复现

使用 Node.js 24、Python Playwright、Pillow 和 Chromium，在仓库根目录执行。

```sh
cd cat-cottage
npm ci
npm test
npm run build
python3 check_catos.py
python3 check_catos.py layout webgl2
cd ..
python3 windvale/build.py
python3 windvale/build.py --check --play --reference --media
```

发布后从 cat-cottage 运行 `python3 verify_pages.py` 和 `python3 verify_pages.py --bare`，比对 GitHub Pages 入口和资源。

回退前请导出存档，只恢复 [v1.0.1 源码](https://github.com/lance-baba/fused-world/tree/e6b8fcdacbf8fd52dd777ad7ef096bcdde517372/cat-cottage) 和 [对应网页](https://github.com/lance-baba/fused-world/tree/e6b8fcdacbf8fd52dd777ad7ef096bcdde517372/docs/cat-cottage)。在旧版重新保存会丢失新增观察记录。

[中文说明](README.md) · [English guide](README.en.md) · [制作卡](quality.json) · [上版交付记录](https://github.com/lance-baba/fused-world/blob/e6b8fcdacbf8fd52dd777ad7ef096bcdde517372/cat-cottage/RELEASE.md)
