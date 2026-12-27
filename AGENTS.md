# 一粒星球 · 开发交接

- 和用户交流先用简单的话说明结果。当前路线见 [P4–P5 计划书](docs/P4-plan.md)，工程约定和测试见 [P4.0 技术契约](docs/P4.0.md)。P0 的估算与旧版河湾设计留作历史。
- P4 主线为文明求生，另有共用世界规则的创造沙盒。[P4.3 陌生的邻居](docs/P4.3.md)已接通两条过夜路线。居民互动先保留在场动作和可见回礼，暂缓复杂关系网。后续以 [P4.3.3 回眸](docs/P4.3.3.md) 的近景、表情、动作中断和绘制预算为基线。保留固定步长复算和同机位对照，人物改动运行 test/portrait.test.js。装备必须来自已完成的求生动作。新星球要同步设计居民长相与服饰、建筑轮廓和当地植物，保留同输入画面对比、竖屏触控和性能预算。P4.4 做首次无引导试玩，再决定工业和远航的细节。每轮在版本文档记录实际证据、未达项和路线变动。
- [桥西最后一车谷种](docs/P5B.md) 为当前山谷版本，使用 valley-2。classic.js 冻结 valley-1 规则，旧存档不能自动升级。改规则需复测 test/bridge.test.js、npm run check:storms、老样本和新样本，画面复测满城和加长镜头。先生成操作记录，再重建游戏、回放和 examples/p5b/Valley.zip。现场盲测和设备持续运行数据只能由实际观察填写。
- [P5 重塑世界](docs/P5.md) 使用 valley-1 独立足迹。三川谷使用代码生成场景，守城、无限材料和旧星球分开存档。修改后运行 node scripts/first-basin.js、npm run build:valley、node --test test/basin.test.js、npm run budget:valley 和 npm run check:valley。同步更新试玩包，修改画面后用 node scripts/views-basin.js 检查相同输入。修订规则不能让旧足迹悄悄改变结局。图形预算与真机表现分开报告。
- [逐潮海](docs/Shoal.md)沿用 haven-1。海上规则从 seaAt 开始，旧录像不得提前加入。扩建前检查真实玩家视角、步行到达和回程、居民与环境反馈、撤离影响、复算和手机尺寸。改四港后运行 test/sea.test.js、npm run check:sea 和 node scripts/budget-shore.js --wide --pan --sea-only。改共用镜头和遮挡时也要跑完整环视预算。
- [P4.8.1–9 第二次选择](docs/P4.8.9.md)使用 haven-1 和 havenAt。正式入口与新试玩用 npm run build:haven 重建。检查 test/haven.test.js、npm run check:haven、npm run check:vault 和环视预算。十二个试玩起点使用 tiny.sample.p489。旧版 Launch.html 和 Watch.html 是历史档案，兼容重建放在隔离目录。回溯只能裁剪已验证的操作。新建筑要避开村民旧宅、新宅和撤离路径。
- [P4.8 最后一次发射](docs/P4.8.md)连接风舟、造船、全球涨水、真实登船与五种结局。保留 grid-1，接手后用 ark-1 和 arkAt。改动主线后运行 npm run build:ark、test/ark.test.js、npm run check:ark、npm run check:launch、node scripts/check-vale-sites.js 和 node scripts/budget-shore.js --wide --pan。保持正式游戏、守灯试玩和发射试玩分开存档。后续继承只读取通过输入复算的名单与余粮。
- [P4.7.5 守灯之夜](docs/P4.7.5.md)把第四炉铁、村庄电网、运麦、停风与风舟接力接在一起。接手旧足迹用 grid-1 与 gridAt。改电量、运粮、天气或夜间避险时跑 test/grid.test.js、node scripts/check-grid.js、npm run check:grid 和环视预算。确认满仓停机、吊篮半途断电、修闸洗麦、人员返田、织娘只领一次粮。改示例先用 scripts/first-grid.js 复建公开足迹，再用 npm run build -- --land-only --watch 重建两个 HTML 并运行 npm run check:sampler。试玩版与常规续玩分开。
- [P4.7.1 地下的财富](docs/P4.7.1.md)接通地表矿脉、石炉、金属工具和铁轮。大星球接手用 iron-1 与 ironAt，旧足迹在接手前保留原规则。修改采矿、燃料、工具或动力时加跑 test/forge.test.js、npm run check:iron、node scripts/check-ore-sites.js 和环视预算。矿藏底图保持只读，核对取矿、剩余、余炭、铁锭和已制工具。保留先打镐与先换斧刃两条路线。
- [P4.7 文明的火种](docs/P4.7.md)先交付机械生产。接手大星球时用 wind-1 和 windAt，新旧足迹在接手前保持原有规则。改动作坊、生产和食物时运行 test/wind.test.js、npm run check:wind 和 node scripts/budget-shore.js --wide --pan。保护手摇路线、单轴分工、在途粮食、井水收支、收帆续作和满仓停机。游戏与制作端分别复算。电力、冶炼、气象预测和工业区仍待验证。
- [P4.6.1 两家灯火](docs/P4.6.1.md)加入木匠和织娘分户撤离、救援、分粮和安家。保留 surge-1 历史复算，接手旧版时保留 districtAt。涉及居民、背带、粮食或屋基时加跑 test/homes.test.js、npm run check:homes、node scripts/check-vale-sites.js 和 node scripts/budget-shore.js --wide --pan。
- [P4.6 第二场洪水](docs/P4.6.md)在第一批麦入仓后接上第二次涨退。保留 vale-1 逐步复算，玩家接手才记录 surgeAt。改动水位、库存、角色转移、救援和复耕时，另跑 test/surge.test.js 和 npm run check:surge。对照同一片岸的两种洪峰结果，保留湿麦和余粮的守恒检查。
- [P4.5 长成村庄](docs/P4.5.md)是首次聚落试玩。新降落的 vale-1 使用十倍参考球面积，旧足迹保留原尺寸。空间计算用 site.radius 和 p.radius，保持角色和近景的米制尺度。更改地形、碰撞、潮汐、建造或仓运时，复测 test/vale.test.js、node scripts/check-vale-sites.js、node scripts/budget-shore.js --wide --pan 和 npm run check:vale。保留 P4.4 真人无攻略试玩检查点。
- 保留 TinyPlanet.html 的旧河湾、历史录制和本机制作能力。P4 入口 LastLand.html 由 npm run build -- --land-only 单独生成。修改源文件后重建和测试，模拟规则、智能玩家观察、只读制作分开维护。
- 根据改变的范围选择 npm test、npm run check:verge、npm run check:night、npm run check:landing、npm run check:land、npm run bench:land 及相关历史回归。软件渲染结果与真机测量分开报告。个人素材、试验记录与凭据不提交。
- GitHub 使用 lance-baba/fused-world 的 tiny-planet 分支。不要改变 main 或发布到其他服务，除非用户另外指定。
