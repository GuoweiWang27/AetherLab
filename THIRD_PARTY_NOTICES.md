# 第三方开源组件与许可声明

AetherLab v1.0.0 采用 MIT License 发布。以下列出构建与运行时使用的第三方开源依赖及其许可证（核对自 `package-lock.json`，2026-11-27）：

## 运行时依赖

| 包名 | 版本范围 | 许可证 | 用途 |
|---|---|---|---|
| `react` | `^19.3.1` | MIT | 界面组件与状态管理 |
| `react-dom` | `^19.3.1` | MIT | 浏览器 DOM 渲染 |
| `lucide-react` | `^1.79.0` | ISC | 界面矢量图标集 |
| `three` | `^0.183.0` | MIT | 3D 开放世界 WebGL 场景渲染 |

## 开发与测试工具链

| 工具 | 许可证 | 用途 |
|---|---|---|
| TypeScript (`typescript`) | Apache-2.0 | 静态类型检查 |
| Vite (`vite`, `@vitejs/plugin-react`) | MIT | 开发服务器、生产与单文件离线打包 |
| Vitest (`vitest`) | MIT | 单元测试与性能基准 |
| Playwright (`@playwright/test`) | Apache-2.0 | 真实浏览器端到端回归测试 |
| ESLint (`eslint`, `typescript-eslint`, `eslint-plugin-react-hooks`) | MIT | 代码规范与 Hooks 规则检查 |

## 全依赖树许可汇总与安全核查

- 锁文件全部 219 个直接/间接包均为宽松开源许可（MIT、Apache-2.0、ISC、BSD-2-Clause、BSD-3-Clause、MPL-2.0、BlueOak-1.0.0、0BSD、CC-BY-4.0），无 GPL/AGPL 强传染性许可。
- 运行 `npm audit --omit=dev` 结果：**0 known vulnerabilities**。
