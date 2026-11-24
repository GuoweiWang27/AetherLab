# 会话交接

v0.5.0 · Phase 5 · `develop`。用 `git log -1 --oneline` 核对最近提交。最近验收的 Phase 4 保留于 `main` 和 `v0.4.0`。

已有离线工作台、固定步长和 20 种材料。盐、水、催化晶体、相变和燃烧共用网格。反应观察提供短时格点标记及最近 96 条记录。规则见 [化学模型](CHEMISTRY.md)、[材料表](MATERIALS.md)和 [温度系统](THERMAL.md)。此电脑上的 Node.js 便携版位于 `.tools/node/`。

按用户反馈，Phase 5 已增加搅拌工具（`S`）。它会交换湿区内的局部格点状态并短时间提高溶解几率。Phase 6 保存格式设计需要决定是否保留搅拌标记的剩余步数和笔刷相位。

体验入口为项目根目录可直接双击的 `AetherLab.html`。它是构建产物，新检出时用 `npm run build:offline`、Windows 安装脚本或常规构建生成。改动应用后重建可同步离线版本。

下一会话先读 [AGENTS](../AGENTS.md)、[状态](PROJECT_STATUS.md)、[待办](TODO.md)和反馈。检查分支及工作区，重跑 `npm run check`。如涉及页面、启动或构建，按 [测试说明](TESTING.md)重跑浏览器测试。

Phase 5 正等待用户验收，Phase 6 尚未获得授权。确认后优先定义版本化的世界文件与解析边界，保留材料编号、温度、寿命和确定性状态。当前世界及事件保存在内存。
