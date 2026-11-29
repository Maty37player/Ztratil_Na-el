@echo off
setlocal
cd /d "%~dp0"
where npm.cmd >nul 2>&1
if errorlevel 1 (
  echo Nainstalujte Node.js 20.9 nebo novejsi a spustte tento soubor znovu.
  pause
  exit /b 1
)
if not exist "node_modules\next\package.json" (
  call npm.cmd ci
  if errorlevel 1 (
    echo Instalace zavislosti se nezdarila.
    pause
    exit /b 1
  )
)
echo.
echo Po spusteni otevrete adresu Local vypsanou nize.
echo Toto okno nechte otevrene. Server ukoncite pomoci Ctrl+C.
echo.
call npm.cmd run dev
if errorlevel 1 pause
