# 会话交接

v0.2.0 · Phase 2 · `develop`。用 `git log -1 --oneline` 核对最近提交。最近的验收版本 Phase 1 保留于 `main` 和 `v0.1.0`。

已有工作台和独立 512 × 288 网格，含沙、水、固定墙体、石头与空气。运行时支持绘制、连续投放、擦除、暂停、单步、变速、清空和真实读数。此电脑上的 Node.js 便携版位于 `.tools/node/`。缺少依赖时可双击 `scripts/setup.bat`。

体验入口为项目根目录可直接双击的 `AetherLab.html`。它是构建产物，新检出时用 `npm run build:offline`、Windows 安装脚本或常规构建生成。改动应用后重建可同步离线版本。

下一会话先读 [AGENTS](../AGENTS.md)、[状态](PROJECT_STATUS.md)、[待办](TODO.md)和反馈。检查分支及工作区，重跑 `npm run check`。如涉及页面、启动或构建，按 [测试说明](TESTING.md)重跑浏览器测试。

Phase 2 正等待用户验收，Phase 3 尚未获得授权。确认后沿用引擎边界扩展材料和燃烧规则，并复跑网格守恒、离线绘制和基准。当前实验保存在内存，文件协议下的视图设置持久化取决于浏览器。
