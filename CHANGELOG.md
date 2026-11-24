# Changelog

按 Semantic Versioning 管理。用户验收后再归档版本并打标签。

## Unreleased

### Added

- Phase 0（应用版本 v0.0.1）的 React、TypeScript 与 Vite 基础和最小启动页。
- Windows 环境准备、开发启动、测试、构建和生产预览脚本。
- 项目根目录的离线入口 `AetherLab.html`，可双击在浏览器中直接打开。
- Vitest 单元测试、Playwright 生产预览冒烟测试与 ESLint 检查。
- 产品规范、分阶段计划、工程约定与项目交接文档。

### Fixed

- Windows 便携工具准备不再依赖 PowerShell 的可选模块，避免部分启动环境找不到哈希校验命令。
