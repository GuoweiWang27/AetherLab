# 技术架构

## Phase 0 已实现

Vite 从 `index.html` 加载 `src/main.tsx`。React 将 `App` 挂载到页面，`App` 从 `package.json` 读取版本，基础样式由 CSS 自定义属性提供。Vite 开发和生产预览服务器绑定 IPv4 回环地址。Vitest 测试组件输出，Playwright 访问生产构建。

离线构建复用同一 HTML 模板和应用入口，将 Vite 生成的脚本与样式通过 data URL 写入根目录的 `AetherLab.html`。该文件由构建生成并由 Git 忽略。Playwright 将它单独复制到另一目录，从 `file://` 在断网模式验证。

## 后续扩展边界

- Phase 1 将工作台布局、交互状态和画布接入应用层。
- Phase 2 将世界网格、材料定义和运动规则放进独立的 TypeScript 引擎。工具发送明确的编辑指令，渲染层读取世界状态并批量写 Canvas 像素，UI 读取低频汇总状态。
- 模拟按固定步长推进，渲染按显示频率调度。网格使用 Typed Arrays，更新状态随材料交换，固定种子支撑可复现测试。
- 随实际阶段加入材料与反应注册、热力、电学、装置和持久化模块。存档采用带版本和验证边界的数据，具体编码在对应阶段决定。
- 根据真实瓶颈评估 Worker、OffscreenCanvas 与 GPU。当前工程不依赖后端。

详细目标见 [产品规范](PRODUCT_SPEC.md)和[阶段计划](PROJECT_PLAN.md)。
