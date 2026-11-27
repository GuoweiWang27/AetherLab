import { log } from 'node:console'
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath, URL } from 'node:url'

const root = new URL('../', import.meta.url)
const pkg = JSON.parse(await readFile(new URL('package.json', root), 'utf8'))
const outDir = new URL(`dist/release/AetherLab-v${pkg.version}-win-portable/`, root)

await rm(outDir, { recursive: true, force: true })
await mkdir(outDir, { recursive: true })

await copyFile(new URL('AetherLab.html', root), new URL('AetherLab.html', outDir))
await copyFile(new URL('public/aetherlab.ico', root), new URL('AetherLab.ico', outDir))
await copyFile(new URL('LICENSE', root), new URL('LICENSE', outDir))
await copyFile(new URL('THIRD_PARTY_NOTICES.md', root), new URL('THIRD_PARTY_NOTICES.md', outDir))

const portableLauncher = `@echo off
setlocal
set "HTML=%~dp0AetherLab.html"
for /f "delims=" %%I in ('powershell -NoProfile -Command "[System.Uri]::new('%HTML%').AbsoluteUri"') do set "APP_URL=%%I"
set "EDGE1=%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe"
set "EDGE2=%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe"
set "CHROME=%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe"
if exist "%EDGE1%" (start "" "%EDGE1%" --app="%APP_URL%" --window-size=1440,920 & exit /b 0)
if exist "%EDGE2%" (start "" "%EDGE2%" --app="%APP_URL%" --window-size=1440,920 & exit /b 0)
if exist "%CHROME%" (start "" "%CHROME%" --app="%APP_URL%" --window-size=1440,920 & exit /b 0)
start "" "%HTML%"
`

const portableShortcut = `@echo off
setlocal
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws = New-Object -ComObject WScript.Shell; $desk = [Environment]::GetFolderPath('Desktop'); $sc = $ws.CreateShortcut((Join-Path $desk 'AetherLab.lnk')); $sc.TargetPath = (Join-Path '%~dp0' '启动 AetherLab.bat'); $sc.WorkingDirectory = '%~dp0'; $sc.IconLocation = (Join-Path '%~dp0' 'AetherLab.ico'); $sc.Description = 'AetherLab 以太实验室 v${pkg.version}'; $sc.Save(); Write-Output '已在桌面创建 AetherLab 快捷方式！'"
pause
`

const quickStart = `AetherLab · 以太实验室 v${pkg.version} (Windows 便携桌面版)
=======================================================

1. 双击「启动 AetherLab.bat」即可在独立桌面应用窗口中离线游玩（无地址栏，无需 Node.js 或联网）。
2. 双击「安装桌面快捷方式.bat」可在 Windows 桌面创建带正式图标的快捷方式。
3. 也可以直接用任意现代浏览器离线打开 AetherLab.html。

许可证：MIT License（详见 LICENSE 与 THIRD_PARTY_NOTICES.md）
`

await writeFile(new URL('启动 AetherLab.bat', outDir), portableLauncher, 'utf8')
await writeFile(new URL('安装桌面快捷方式.bat', outDir), portableShortcut, 'utf8')
await writeFile(new URL('快速上手.txt', outDir), quickStart, 'utf8')

log(`Packaged Windows portable release at: ${fileURLToPath(outDir)}`)
