# 会话交接

v0.0.1 · Phase 0 · `develop`。初始化提交主题为 `chore: initialize AetherLab project`。用 `git log -1 --oneline` 核对最近提交。

已建立 React + TypeScript + Vite 启动页、基础 CSS、Windows 批处理、npm 锁文件、Vitest、Playwright 与 ESLint。此电脑上的 Node.js 便携版位于项目的 `.tools/node/`。首次运行或依赖缺失时双击 `scripts/setup.bat`。

体验入口为项目根目录可直接双击的 `AetherLab.html`。它是构建产物，新检出时用 `npm run build:offline`、Windows 安装脚本或常规构建生成。改动应用后重建可同步离线版本。

下一会话先读 [AGENTS](../AGENTS.md)、[状态](PROJECT_STATUS.md)、[待办](TODO.md)和反馈。检查分支及工作区，重跑 `npm run check`。如涉及页面、启动或构建，按 [测试说明](TESTING.md)重跑浏览器测试。

当前无已知应用缺陷。若系统限制 PowerShell 本地脚本，在 PATH 上提供 Node.js 24+ 和 npm；脚本会直接用已有环境。Phase 0 正等待用户验收，Phase 1 尚未获得授权。确认后从主布局、画布和真实的基本选择交互开始，模拟引擎按计划在 Phase 2 引入。
