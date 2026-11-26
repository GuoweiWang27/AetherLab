# 测试说明

在项目根目录运行。Windows PowerShell 可将命令中的 `npm` 和 `npx` 写为 `npm.cmd` 和 `npx.cmd`。

| 命令 | 范围 |
|---|---|
| `npm run lint` | JavaScript、TypeScript 与 React Hooks 规则 |
| `npm run typecheck` | 应用、配置和测试类型检查 |
| `npm test` | Vitest 重力、燃烧、相变、化学、快照确定性、存档验证和有界编辑历史 |
| `npm run build` | 类型检查、Vite 生产打包和离线 HTML |
| `npm run build:offline` | 单独生成根目录的 `AetherLab.html` |
| `npm run check` | Lint、单元测试、类型检查与构建 |
| `npm run test:e2e` | 用实际浏览器访问生产预览，并断网打开独立 HTML 文件 |
| `npm run benchmark` | 测量混合、燃烧、热场与化学的网格步进平均与 p99 耗时 |

先运行 `npm run build`。安装 Playwright Chromium 用 `npx playwright install chromium`。也可使用现有 Edge，在 PowerShell 执行 `$env:AETHERLAB_BROWSER_CHANNEL = 'msedge'` 后运行浏览器测试。运行前释放 4173 端口，Playwright 会自行启动和关闭预览服务器。

浏览器测试覆盖 2560×1440、850×650 与 390×844，也验证固体下落、离线燃烧与热成像、离线溶解和真实反应标记、清空反应记录及百科搜索。Phase 6 增加几何绘制、选区复制粘贴与撤销、离线存档跨刷新恢复、文件导入导出、坏文件防护、图表和 PNG 下载。测速条件见 [性能记录](PERFORMANCE.md)。

Phase 7 的定向检查可运行 `npm run test:e2e -- adventure.spec.ts`。测试在断网 HTML 中从调查供水走到开门，并检查两次刷新后进度、图鉴解锁、自由实验室切换和 390px 宽窗口下的屏幕移动按钮。单元测试覆盖交互距离、装置依赖、真实反应事件与盐量守恒。

Phase 8 在同一组测试覆盖点击设备不会安装、拖错反馈、拖回部件架、键盘安装和浏览器触屏模拟。离线旧河谷存档能进入洞穴，完成采集、读取进度、等待铸模冷却、发现记录与轨道修复。单元测试检查任务门槛与实际铜格温度。

v0.8.1 的离线浏览器测试检查吸附区位于模拟画框内，在框内对应一侧松手可安装，安装后设备图留在画框，装齐后管路画布随状态更新。

v0.8.2 检查画框初始无安装标记、错误摆放保留位置且试运行反馈、原理提示与安装建议分别展开。完整任务回归覆盖蒸馏产物、铜质量守恒、键盘自由放置和触屏拖放。

v0.8.3 的电学单元测试覆盖串联、并联、独立连通分量、导体、绝缘体和短路。遗迹浏览器测试从旧洞穴存档进关，在离线 HTML 验证自由摆放、接线、保护、复位、读档、开门和图鉴。窄屏另测触屏放置和端子操作。
