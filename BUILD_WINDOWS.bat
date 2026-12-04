@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0ZaloTools-KairoDev-Source"

echo [1/2] Cai dat dependencies...
call npm.cmd install
if errorlevel 1 (
  echo Loi npm install!
  pause
  exit /b 1
)

echo [2/2] Dong goi file cai dat .exe...
call npm.cmd run build
if errorlevel 1 (
  echo Loi build!
  pause
  exit /b 1
)

echo Build thanh cong! Dang mo thu muc dist...
explorer "%~dp0ZaloTools-KairoDev-Source\dist"
pause
endlocal
