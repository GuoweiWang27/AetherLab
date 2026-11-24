# 技术决策

## 2026-11-24 · Phase 0 工程基础

- **背景**　项目先运行于本地 Windows 浏览器，桌面封装在后期评估。
- **方案与选择**　采用 React + TypeScript + Vite。对比提前引入桌面运行时，这个方案可直接通过浏览器启动并保留后续包装空间。当前基础样式采用原生 CSS 变量，组件和工具栏在 Phase 1 明确后再评估 Tailwind 与 Lucide。
- **可复现性**　采用 npm 锁文件和 `npm ci`。当前环境缺少 npm，开发脚本支持带 SHA-256 校验的官方便携 Node.js，由项目本地路径加载。
- **测试**　Vitest 验证组件输出，Playwright 独立加载生产预览，ESLint 和 TypeScript 检查完整源树与测试。
- **影响与复查**　Phase 0 只保留已使用的模块。获得 Phase 1 授权后按实际组件需求复查样式方案，Phase 2 再实现模拟边界，Phase 10 结合发布目标评估桌面封装。
