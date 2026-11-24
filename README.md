# AetherLab · 以太实验室

一款计划长期开发的物理、化学与能量模拟沙盒游戏。玩家将组合材料、搭建设备并观察规则交互产生的结果。

当前版本 **v0.0.1**，处于 **Phase 0 · 工程基础**。现在可运行 React 启动页、基础检查和生产预览。工作台计划在 Phase 1 开发，网格物理从 Phase 2 开始。项目许可证尚未选定。

## 双击打开

在 AetherLab 项目根目录双击 **AetherLab.html**。它内嵌当前构建版本的脚本和样式，可单独复制到其他位置，用浏览器离线打开。打开时无需运行 Node.js、安装依赖或启动本地服务。

如需补生成这个文件，双击 `scripts/setup.bat` 或 `scripts/build.bat`。修改源代码后，重跑构建即可刷新离线版本。

## 开发与测试

1. 首次双击 [scripts/setup.bat](scripts/setup.bat)。已有 Node.js 24+ 和 npm 时会直接安装项目依赖。工具缺失时，脚本会下载并校验官方便携版 Node.js 至本项目的 `.tools/`。
2. 双击 [scripts/start-dev.bat](scripts/start-dev.bat)，访问 [http://127.0.0.1:5173](http://127.0.0.1:5173)。页面应显示 AetherLab、以太实验室和 Phase 0 的版本号。
3. 双击 [scripts/run-tests.bat](scripts/run-tests.bat)运行单元测试。双击 [scripts/build.bat](scripts/build.bat)生成生产构建和离线 HTML，再双击 [scripts/start-preview.bat](scripts/start-preview.bat)访问 [http://127.0.0.1:4173](http://127.0.0.1:4173)。

首次准备需要网络。重新安装依赖前请关闭正在运行的 AetherLab 开发或预览窗口，避免 Windows 锁住依赖文件。服务仅绑定本机，关闭命令窗口可停止服务。端口占用时脚本会报告错误，请先关闭该端口上的已有服务。PowerShell 若限制运行本地脚本，可通过 [Node.js 官方下载](https://nodejs.org/en/download)获得带 npm 的 Node.js 24，并在新终端中执行下方命令。

## 命令行

需要在当前终端能找到 Node.js 24+ 和 npm。通过脚本准备便携环境后，可在项目根目录的 PowerShell 执行 `$env:Path = "$(Join-Path $PWD '.tools/node');$env:Path"`。

```powershell
npm.cmd ci
npm.cmd run dev
npm.cmd run check
```

`check` 依次运行 Lint、单元测试和生产构建，构建前会执行 TypeScript 检查。浏览器测试需要先构建应用，并使用已安装的 Edge 或 Playwright Chromium。命令详见 [测试说明](docs/TESTING.md)。

## 项目结构

- `src/app/` 应用入口组件。
- `src/styles/` 当前主题变量与基础样式。
- `tests/` Vitest 单元测试及 Playwright 浏览器测试。
- `scripts/` Windows 环境准备、启动、测试、构建与预览入口。
- `docs/` [产品愿景](docs/PRODUCT_SPEC.md)、[阶段计划](docs/PROJECT_PLAN.md)、[路线图](docs/ROADMAP.md)、[当前状态](docs/PROJECT_STATUS.md)和[技术架构](docs/ARCHITECTURE.md)。

技术栈为 React、TypeScript、Vite 与原生 CSS。未来的物理与化学将采用面向游戏的简化模型，并在实现时注明参数和假设。实际工作台截图随 Phase 1 验收补充。
