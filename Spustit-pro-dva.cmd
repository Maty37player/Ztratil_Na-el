@echo off
setlocal
cd /d "%~dp0"
if not exist node_modules\next\package.json (
  call npm.cmd install
  if errorlevel 1 goto error
)
call npm.cmd run setup:lan
if errorlevel 1 goto error
call npm.cmd run build
if errorlevel 1 goto error
call npm.cmd run start:lan
if errorlevel 1 goto error
exit /b 0
:error
pause
exit /b 1
