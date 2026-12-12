@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js 20.19 or newer is required. & pause & exit /b 1)
if not exist backend\node_modules (
  call npm run setup
  if errorlevel 1 goto fail
)
if not exist frontend\node_modules (
  call npm run setup
  if errorlevel 1 goto fail
)
call npm run build
if errorlevel 1 goto fail
set "PORT=5050"
start "Margin demo server - close to stop" cmd /k "node backend/server.js --demo"
timeout /t 3 /nobreak >nul
start "" "http://localhost:5050"
exit /b 0
:fail
echo Margin could not start.
pause
exit /b 1
