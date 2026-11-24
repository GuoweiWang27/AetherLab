# 会话交接

v0.1.0 · Phase 1 · `develop`。工作台提交主题为 `feat: build the Phase 1 workbench`。用 `git log -1 --oneline` 核对最近提交。用户已验收的 Phase 0 保留于 `main` 和 `v0.0.1`。

已有 React、TypeScript、Vite 和 Lucide 工作台，含材料目录与筛选、检查器、Canvas 2D 预览、工具半径、面板折叠、全屏和基本设置。此电脑上的 Node.js 便携版位于 `.tools/node/`。首次运行或依赖缺失时双击 `scripts/setup.bat`。

体验入口为项目根目录可直接双击的 `AetherLab.html`。它是构建产物，新检出时用 `npm run build:offline`、Windows 安装脚本或常规构建生成。改动应用后重建可同步离线版本。

下一会话先读 [AGENTS](../AGENTS.md)、[状态](PROJECT_STATUS.md)、[待办](TODO.md)和反馈。检查分支及工作区，重跑 `npm run check`。如涉及页面、启动或构建，按 [测试说明](TESTING.md)重跑浏览器测试。

当前验证范围内无已知应用缺陷。Phase 1 正等待用户验收，Phase 2 尚未获得授权。确认后先设计独立网格状态与固定步长接口，再接入材料写入、更新规则、画布渲染和真实指标。现有工作台只保存视图设置，且文件协议下的浏览器存储取决于浏览器。
