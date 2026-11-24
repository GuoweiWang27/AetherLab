# 测试说明

在项目根目录运行。Windows PowerShell 可将命令中的 `npm` 和 `npx` 写为 `npm.cmd` 和 `npx.cmd`。

| 命令 | 范围 |
|---|---|
| `npm run lint` | JavaScript、TypeScript 与 React Hooks 规则 |
| `npm run typecheck` | 应用、配置和测试类型检查 |
| `npm test` | Vitest 组件输出和版本显示测试 |
| `npm run build` | 类型检查、Vite 生产打包和离线 HTML |
| `npm run build:offline` | 单独生成根目录的 `AetherLab.html` |
| `npm run check` | Lint、单元测试、类型检查与构建 |
| `npm run test:e2e` | 用实际浏览器访问生产预览，并断网打开独立 HTML 文件 |

先运行 `npm run build`。安装 Playwright Chromium 用 `npx playwright install chromium`。也可使用现有 Edge，在 PowerShell 执行 `$env:AETHERLAB_BROWSER_CHANNEL = 'msedge'` 后运行浏览器测试。运行前释放 4173 端口，Playwright 会自行启动和关闭预览服务器。

当前浏览器测试覆盖 2560×1440 与 390×844、页面标题、版本、运行错误和横向溢出。模拟相关测试及基准从引擎阶段加入。每次验收记录实际执行结果。
