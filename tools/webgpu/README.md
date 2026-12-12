# 主世界 WebGPU 着色器

日常构建直接内嵌已编译的 `src/gpu.json`，不需要下载依赖。修改着色器、宏、实例化方式或添加新材质时，先在 `capture.py` 覆盖相应场景，再更新材质库。以下命令在仓库根目录执行，需要 Chromium、Python Playwright、GNU cpp、Node 22 以上版本。

```sh
python3 build.py
root="$PWD"
work=$(mktemp -d)
cp tools/webgpu/{convert.py,spv.cjs} "$work/"
cd "$work"
npm install --no-audit --no-fund @webgpu/glslang@0.0.15 naga-wasi-cli@0.1.0
python3 "$root/tools/webgpu/capture.py"
python3 convert.py
cp gpu.json "$root/src/gpu.json"
cd "$root"
python3 build.py
python3 tools/verify-webgpu.py
python3 tools/verify-release.py --render
```

采集时用本地 WebGL2 兼容入口展开场景，拦截 draw 前的材质描述。运行时 WebGPU 直接读取 WGSL，沿用 Three.js 的场景树、相机和几何数据。每组记录包含编号、统一变量布局、采样器、顶点属性及两个阶段的 WGSL。键由 GLSL、宏和实例开关计算，缺少变体时会报告材质编号并暂停，不会偷偷切换后端。

转换脚本只覆盖本工程使用的 GLSL 子集。它把组合采样器拆开，打包 std140，分解实例矩阵，转换裁剪空间和离屏纹理坐标，并适配深度采样。新增贴图类型、数组布局或混合模式时也要检查 `src/gpu.js` 的绑定方式。WebGPU 渲染回归使用软件适配器，不能代替 iPhone 实机帧时与内存测试。
