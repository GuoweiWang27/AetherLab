@echo off
setlocal
set "ROOT=%~dp0.."
set "HTML=%ROOT%\AetherLab.html"
if not exist "%HTML%" (
  echo 未找到 AetherLab.html，请先运行 scripts\build.bat 生成离线文件。
  pause
  exit /b 1
)

for /f "delims=" %%I in ('powershell -NoProfile -Command "[System.Uri]::new('%HTML%').AbsoluteUri"') do set "APP_URL=%%I"

set "EDGE1=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
set "EDGE2=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"

if exist "%EDGE1%" (
  start "" "%EDGE1%" --app="%APP_URL%" --window-size=1440,920
  exit /b 0
)
if exist "%EDGE2%" (
  start "" "%EDGE2%" --app="%APP_URL%" --window-size=1440,920
  exit /b 0
)
if exist "%CHROME%" (
  start "" "%CHROME%" --app="%APP_URL%" --window-size=1440,920
  exit /b 0
)

start "" "%HTML%"
exit /b 0
