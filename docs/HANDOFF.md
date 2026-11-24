# 会话交接

v0.3.0 · Phase 3 · `develop`。用 `git log -1 --oneline` 核对最近提交。最近的验收版本 Phase 2 保留于 `main` 和 `v0.2.0`。

已有离线工作台、固定步长和 14 种材料。燃烧、油水分层、气体移动和实时检查接入同一网格。规则见 [材料表](MATERIALS.md)和 [反应说明](REACTIONS.md)。此电脑上的 Node.js 便携版位于 `.tools/node/`。缺少依赖时可双击 `scripts/setup.bat`。

体验入口为项目根目录可直接双击的 `AetherLab.html`。它是构建产物，新检出时用 `npm run build:offline`、Windows 安装脚本或常规构建生成。改动应用后重建可同步离线版本。

下一会话先读 [AGENTS](../AGENTS.md)、[状态](PROJECT_STATUS.md)、[待办](TODO.md)和反馈。检查分支及工作区，重跑 `npm run check`。如涉及页面、启动或构建，按 [测试说明](TESTING.md)重跑浏览器测试。

Phase 3 正等待用户验收，Phase 4 尚未获得授权。确认后为单元格引入温度状态、相变及热成像；继续完整交换单元格状态，并复跑沙水、燃烧与离线基准。当前实验保存在内存。
