# 猫猫又忘了 · 杏子湾 v1.0.0

[从扉页开始](https://lance-baba.github.io/fused-world/cat-cottage/?v=1.0.0) · [直接扑蝶](https://lance-baba.github.io/fused-world/cat-cottage/?bloom=1&v=1.0.0) · [三猫大客厅](https://lance-baba.github.io/fused-world/cat-cottage/?roam=1&v=1.0.0) · [操作说明](README.md)

![扑蝶、初遇和纪念册实景](evidence/bloom.webp)

## 给第一次来杏子湾的人

开场先见一只猫。点第一朵金色花，或在地毯上拖动蝴蝶，等猫转身、跟上、停下并伸爪。也可用空格引蝶。第一轮只要三朵花，慢慢点也能留下一张初遇照。想先四处走走，点「自由探索」。

纪念册里的五章都可以点。你能直接邀请伙伴互相舔毛、给喜欢的猫拍照、跟着村庄伙伴出门，或换只猫再玩。已经做过的事会从旧手帐和亲近度里找回来。五种外形各有一张固定的初遇照，和滚动保留的十二张随拍分开。集齐五章，打开伙伴回信就能把五张花笺一起存到设备。回到大客厅会有花雨，可在纪念册关闭。

## 为什么定在这里

上版把新玩家带到多个菜单同时展开的客厅，第一件想做的事常常要从菜单里找。客厅、养成小屋和村庄还分别记录着不同的相遇。这个版本把三个问题放在一起解决。

| 游玩时刻 | 设计取舍 | 玩家能带走什么 |
| --- | --- | --- |
| 第一分钟 | 点花让猫追，拖动能改变路线，随时可以返回 | 第一张初遇照 |
| 再玩一局 | 三、四、五朵花，第二关起花位随风移动。五秒内连续抓到会记连扑 | 当天及历史最好成绩。慢玩不扣分 |
| 回来看它 | 本地日期决定当天的花位。可以换猫或接着去村里认识朋友 | 五章纪念册、花雨和能下载的回信。离开不清零 |

保留原有猫咪养成、自由跟拍、结伴玩耍、动物庄园、偶发奇遇和十二枚相遇印记。村里的动物继续按习性行动。没有经营指标、签到惩罚或强制教学。

## 交付与核验

- 从 2029fff 开始，改动限于 cat-cottage 和 docs/cat-cottage。Three.js 0.187.0，WebGPU 优先，WebGL 2 兼容。沿用 animaJS 模型和原客厅骨骼驱动。
- 88 项 Node 测试。扑蝶覆盖五种体型、三档玩法、十个日期、三种步长共 450 轮组合，另测自由拖动、失误、挥爪、连续误触、跨年换日、慢玩、重复结算、旧档和照片缺失。模拟验证到达与动作触发，不能证明所有姿势都无滑步。
- Chromium 软件渲染，WebGPU 393 × 852、WebGL 2 960 × 600。扉页进入首局，触控与空格收花，查看初遇照，客厅拍照，重载、换猫、进村。回信下载用补齐进度的测试存档验证，复用同一张实拍照片占五格。另测旧手帐直达、同伴舔毛、牧场与犬庄按需加载。
- 首轮发现缩放动画让点击区域持续改变，蝴蝶被第一朵花挡住。触控区域改为固定尺寸，动画只改透明度，蝴蝶开局停在猫的侧面。封面取消低头动作，复用客厅补光。截图来自实际游戏。
- 独立临时目录按锁文件安装、重新构建，递归比对静态文件。构建仍有主脚本体积提示，压缩传输约 427 kB。模型和视频单列，所有静态文件合计约 38 MiB，浏览器按场景请求。

### 验收边界

1.0.0 固定本次代码与内容版本。制作卡的玩法体验仍标为 trial。自动测试和软件渲染截图无法替代实体手机帧率、温升、真人听测和无提示三轮回访。没有实际留存数据。没有新增毛发物理或替换全部动物模型。

存档在当前站点、设备和浏览器的 IndexedDB 中。空间不足时会尝试只写进度，照片可能无法保留。换设备或回退前先从小屋设置导出存档。下载的静态包应通过 HTTPS 或 localhost 提供，不能双击 HTML 直接运行。

### 复查命令

用 Node.js 24、Chromium 及 Python Playwright，从仓库根目录执行。

```sh
cd cat-cottage
npm ci
npm test
npm run build
python3 check_bloom.py
python3 check_journey.py direct webgl2
cd ..
python3 windvale/build.py
python3 windvale/build.py --check --play --reference --media
```

在 cat-cottage 目录执行 `python3 verify_pages.py` 和 `python3 verify_pages.py --bare`，分别核对带版本的各入口和默认发布文件。

回退只恢复 [a39e702 的游戏源码](https://github.com/lance-baba/fused-world/tree/a39e7029489310aff40c5737ebe6402c06c4a9fa/cat-cottage) 和 [同提交的静态包](https://github.com/lance-baba/fused-world/tree/a39e7029489310aff40c5737ebe6402c06c4a9fa/docs/cat-cottage)。旧版本重存后会失去新增花笺。保留 1.0 备份。

[制作卡与模块](quality.json) · [上一版交付记录](https://github.com/lance-baba/fused-world/blob/a39e7029489310aff40c5737ebe6402c06c4a9fa/cat-cottage/RELEASE.md)
