# 会话交接

v0.4.0 · Phase 4 · `develop`。用 `git log -1 --oneline` 核对最近提交。最近验收的 Phase 3 保留于 `main` 和 `v0.3.0`。重力反馈独立提交为 `605a4d5`。

已有离线工作台、固定步长和 17 种材料。固体以连通形状受重力，支持温度、导热、相变和热成像。规则见 [材料表](MATERIALS.md)、[反应说明](REACTIONS.md)和 [温度系统](THERMAL.md)。此电脑上的 Node.js 便携版位于 `.tools/node/`。

体验入口为项目根目录可直接双击的 `AetherLab.html`。它是构建产物，新检出时用 `npm run build:offline`、Windows 安装脚本或常规构建生成。改动应用后重建可同步离线版本。

下一会话先读 [AGENTS](../AGENTS.md)、[状态](PROJECT_STATUS.md)、[待办](TODO.md)和反馈。检查分支及工作区，重跑 `npm run check`。如涉及页面、启动或构建，按 [测试说明](TESTING.md)重跑浏览器测试。

Phase 4 正等待用户验收，Phase 5 尚未获得授权。确认后沿用温度场和材料注册表，扩展化学与炼金规则。当前世界保存在内存，复跑重力、燃烧、相变、离线端到端及基准后再交付。
