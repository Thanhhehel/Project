@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

echo [1/2] Khoi dong server cuc bo tai http://127.0.0.1:8787 ...
start "ZaloTools-Server" /min cmd /k "cd /d "%~dp0ZaloTools-KairoDev-Server" && node server.js"

timeout /t 2 /nobreak >nul

echo [2/2] Mo ung dung ZaloTools KairoDev (Key mac dinh: LOCAL-DEV-KEY-2026) ...
set "ZALOTOOL_SERVER=http://127.0.0.1:8787"

if exist "%~dp0ZaloTools-KairoDev-Source\dist\win-unpacked\ZaloTools KairoDev.exe" (
  start "" "%~dp0ZaloTools-KairoDev-Source\dist\win-unpacked\ZaloTools KairoDev.exe"
) else (
  cd /d "%~dp0ZaloTools-KairoDev-Source"
  if not exist "node_modules" call npm.cmd install
  start "" cmd /c "set ZALOTOOL_SERVER=http://127.0.0.1:8787 && npm.cmd start"
)

echo Hoan tat!
endlocal
