@echo off
setlocal
cd /d "%~dp0.." || exit /b 1
if not exist "package.json" (
  echo AetherLab package.json was not found.
  exit /b 1
)
set "aetherlab_portable=%CD%\.tools\node"
if exist "%aetherlab_portable%\ready" if exist "%aetherlab_portable%\npm.cmd" if exist "%aetherlab_portable%\node.exe" set "PATH=%aetherlab_portable%;%PATH%"
call :check_tools
if not errorlevel 1 goto run
if /i not "%~1"=="setup" goto missing
powershell.exe -NoProfile -File "%~dp0prepare-node.ps1"
if errorlevel 1 exit /b 1
set "PATH=%aetherlab_portable%;%PATH%"
call :check_tools
if errorlevel 1 goto missing

:run
if /i "%~1"=="setup" goto install
if not exist "node_modules\.bin\vite.cmd" (
  echo Project dependencies are missing. Run setup.bat first.
  exit /b 1
)
if /i "%~1"=="preview" (
  if not exist "dist\index.html" (
    echo Production build is missing. Run build.bat first.
    exit /b 1
  )
)
call npm.cmd run %*
exit /b %errorlevel%

:install
node --version
call npm.cmd --version
call npm.cmd ci
if not "%errorlevel%"=="0" exit /b %errorlevel%
call npm.cmd run build:offline
exit /b %errorlevel%

:check_tools
where.exe node.exe >nul 2>&1 || exit /b 1
where.exe npm.cmd >nul 2>&1 || exit /b 1
node -e "process.exit(+process.versions.node.split('.')[0] >= 24 ? 0 : 1)"
exit /b %errorlevel%

:missing
echo Node.js 24 or newer and npm are required. Run setup.bat first.
exit /b 1
