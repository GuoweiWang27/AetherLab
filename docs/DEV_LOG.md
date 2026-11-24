# 开发日志

## 2026-11-24 · v0.0.1 · Phase 0

- 确认 Windows 11 上的桌面项目目录为空，初始化本地 `develop` 分支，使用用户提供的作者身份进行仓库级配置。
- 搭建 React、TypeScript、Vite 和 CSS 基础，完成最小启动页及项目文档。版本从 `package.json` 读取。
- Codex 自带 Node.js 缺少 npm。在项目内使用 Node.js 24.22.3 与 npm 11.19.1 的官方 Windows 便携分发，按 SHA-256 校验。锁定 npm 依赖，验证 `npm ci`。本次 npm 审计返回零已知漏洞。检查锁文件中各依赖包标注的许可证，发布所需的许可复核留至 Phase 10。
- 首次浏览器测试发现 Node ESM 的 JSON 导入问题及缺省 favicon 404。添加导入属性与页面的空站点图标声明，复测通过。
- 从批处理直接走缺少 npm 的分支时，发现嵌套 PowerShell 无法加载哈希校验命令。改用系统 .NET SHA-256 和 Windows 自带 tar，并从 `scripts/` 重新验证便携工具下载与锁定安装。
- Vitest 1/1、Edge 生产预览 2/2（2560×1440、390×844）、开发启动冒烟、TypeScript、Lint 和生产构建通过。模拟集成及性能测试等到引擎阶段执行。
- Phase 0 待用户验收，按反馈继续。本阶段暂不选择项目发布许可证。

## 2026-11-24 · v0.0.1 · Phase 0 体验反馈

- 增加生成在项目根目录的 `AetherLab.html`，复用真实应用入口。Windows 安装和常规构建会生成该文件。
- Vitest 1/1、Edge 3/3、Lint、TypeScript 与生产构建通过。离线验证将 HTML 单独复制到带空格和中文的目录，浏览器断网，页面正常渲染且无外部请求。

## 2026-11-24 · v0.1.0 · Phase 1 工作台

- 用户确认继续开发后，将 Phase 0 的验收提交保留在 `main` 并打标签 `v0.0.1`。Phase 1 继续在 `develop` 开发。
- 在 `src/workbench/` 实现双语材料目录、材料检查器、工作台设置、工具栏与高 DPI Canvas 2D 截面预览。预览坐标系统为 512 × 288，后续可与引擎网格对接。
- 完成响应式深色界面和初版标识，使用 Lucide React 1.79.0 的 ISC 图标集。离线 HTML 可使用所有已实现的工作台功能。
- Vitest 5/5、Edge 7/7、TypeScript、Lint、生产构建及 Windows 构建脚本通过。README 使用从实际离线工作台截取的 1600 × 1000 图片。
- 写入材料、网格演化和模拟性能测量按计划留到后续阶段。Phase 1 等待用户验收。
