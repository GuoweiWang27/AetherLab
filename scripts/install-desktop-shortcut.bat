@echo off
setlocal
set "ROOT=%~dp0.."
set "TARGET=%~dp0launch-desktop.bat"
set "ICON=%ROOT%\public\aetherlab.ico"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws = New-Object -ComObject WScript.Shell; $desk = [Environment]::GetFolderPath('Desktop'); $sc = $ws.CreateShortcut((Join-Path $desk 'AetherLab.lnk')); $sc.TargetPath = (Resolve-Path '%TARGET%').Path; $sc.WorkingDirectory = (Resolve-Path '%ROOT%').Path; if (Test-Path '%ICON%') { $sc.IconLocation = (Resolve-Path '%ICON%').Path }; $sc.Description = 'AetherLab 以太实验室 (独立桌面窗口)'; $sc.Save(); Write-Output '已在桌面创建 AetherLab 快捷方式！'"
pause
