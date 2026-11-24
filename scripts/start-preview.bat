@echo off
setlocal
call "%~dp0run-project.bat" preview -- --open
set "aetherlab_result=%errorlevel%"
if not "%aetherlab_result%"=="0" echo AetherLab command failed with exit code %aetherlab_result%.
if not defined AETHERLAB_NO_PAUSE pause
exit /b %aetherlab_result%
