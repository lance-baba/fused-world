# 猫猫又忘了 · Kitty Forgets v1.0.1

[中文入口](https://lance-baba.github.io/fused-world/cat-cottage/?lang=zh&v=1.0.1) · [Play in English](https://lance-baba.github.io/fused-world/cat-cottage/?lang=en&v=1.0.1) · [English guide](README.en.md) · [原声试听](evidence/apricot-bay.mp3)

![英文扉页、声音设置和地图](evidence/english.webp)

## 本次更新

- 在扉页右上角选择「中文 / English」，也可以从小屋齿轮或手帐里的设置随时切换。切换时保留场景、角色和进度。玩家取的昵称沿用原文，三位伙伴的默认英文名为 Mochi、Inky 和 Chestnut。
- 英文覆盖扑蝶、养成、手帐、纪念册、村庄活动、房屋标牌、照片说明及导出卡片。切换会刷新已经载入的标牌贴图，过往存档中的事件仍使用原来的标识。
- 进入后第一次操作会启动轻柔的六八拍旋律。拍照有两声快门，获得印记和完成扑蝶会听到四音提示。背景音乐和音效能分别关闭，切到后台暂停。
- 中英文偏好保存在本机浏览器。链接中的 `lang=en` 或 `lang=zh` 可指定语言。音乐和音效选择跟随游戏存档。1.0.0 旧档缺少音乐设置时沿用原来的声音开关。

## 复查记录

基线为 97ad9ec。只修改 cat-cottage 和 docs/cat-cottage，继续使用原有 Three.js、模型和渲染方案。

1. 93 项 Node 测试覆盖已有行为和本次文案、偏好、静音迁移与旋律循环。修复了中文昵称含「开」「关」时被当成设置值替换的问题。
2. Chromium 软件渲染分别使用 WebGPU 393 × 852 与 WebGL 2 960 × 600。检查默认中文、即时切换、英文直达、重开偏好、设置、纪念册、客厅、小屋、手帐、地图及首局。首轮竖屏发现英文地标超出边界，已按视口留出地名宽度，缩短了纪念册中挪威森林猫的窄屏标签。960 × 600 另复现 Wheat Hill 与 Follow 重叠，改为按工具栏和地标的实际高度计算可用范围，补测 960 × 600、393 × 852、852 × 393 的控件相交与边界。
3. 英文首局以触控和空格收花，检查初遇照片、客厅拍照、换猫和重新进入村庄。回信下载使用补齐五章的测试档，复用一张初遇照。
4. 通过 Web Audio 分析器检查实际音乐信号及两路开关。横屏初测时音效已结束，空闲通道的增益读数保持在 1，导致关断检查超时。改用仅在测试中注入的 0.0001 参考输入，同时验证增益与分析器输出，覆盖全部四种开关组合。浏览器离线渲染输出 32 秒单声道试听，24 kHz。编码前峰值 0.0909，均方根 0.0135，静音尾段为零。游戏实时合成，运行时不下载试听文件。
5. 独立临时目录全新安装后重建，递归对比发布文件。主脚本 gzip 后约 444 kB，构建仍有主脚本体积提示。

软件渲染与离线波形没有覆盖实体手机发热、真实扬声器听感或真人连续试玩。制作卡保留 trial 状态。语言词表检查可发现遗漏的中文文本，英文语气和场景是否贴切仍需玩家反馈。

## 复现

需要 Node.js 24、Python Playwright、Chromium 和 FFmpeg。在仓库根执行。

```sh
cd cat-cottage
npm ci
npm test
npm run build
python3 check_language.py
python3 check_map_labels.py
python3 check_bloom.py en webgl2
python3 check_music.py
cd ..
python3 windvale/build.py
python3 windvale/build.py --check --play --reference --media
```

在 cat-cottage 下运行 `python3 verify_pages.py` 和 `python3 verify_pages.py --bare` 比对 GitHub Pages 内容。换设备或回退前导出存档。回退只恢复 [1.0.0 源码](https://github.com/lance-baba/fused-world/tree/97ad9ec6f59c0666cf2ecbe0e9a490b583b4009b/cat-cottage) 和 [配套静态包](https://github.com/lance-baba/fused-world/tree/97ad9ec6f59c0666cf2ecbe0e9a490b583b4009b/docs/cat-cottage)，旧版不保留新音乐开关。

[中文玩法说明](README.md) · [制作卡](quality.json) · [1.0.0 发布记录](https://github.com/lance-baba/fused-world/blob/97ad9ec6f59c0666cf2ecbe0e9a490b583b4009b/cat-cottage/RELEASE.md)
