# 会话交接

v1.0.0 · Phase 10 桌面化与正式发布准备 · `develop`。稳定分支 `main` 对应已验收并标记的 `v0.9.0`。

本阶段已完成全部本地正式发布准备：
- **许可证与合规**：根目录已添加 `LICENSE`（MIT License，版权归属 2026 王国维）与 `THIRD_PARTY_NOTICES.md`；`package.json` 升级至 `1.0.0` 并声明 `"license": "MIT"`；`npm audit --omit=dev` 报告 0 漏洞，全依赖树无 GPL/AGPL 传染性许可。
- **正式游戏图标**：新增 `public/aetherlab.svg`、零依赖生成脚本 `scripts/generate-icon.mjs` 与 Windows 图标 `public/aetherlab.ico`，并在 `index.html` 中内嵌 SVG 图标。
- **Windows 轻量级桌面启动与便携打包**：新增 `scripts/launch-desktop.bat`（独立无地址栏桌面窗口）、`scripts/install-desktop-shortcut.bat`（一键创建带正式图标的桌面快捷方式）与 `scripts/package-release.bat`（`npm run package:win` 生成 `dist/release/AetherLab-v1.0.0-win-portable/`）。

全量验证（ESLint 0 错误、TypeScript、Vitest 97/97、Edge 23/23、`package:win`）全部通过。等待用户验收 `v1.0.0` 后再决定是否合并 `main` 打 `v1.0.0` 标签及是否进行后续外部发布。
