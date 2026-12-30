@echo off
setlocal
set "PORT=5000"

echo Stopping KapdaGhar server on port %PORT%...
set "FOUND=0"

for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":%PORT% " ^| findstr "LISTENING"') do (
    set "FOUND=1"
    taskkill /F /PID %%a >nul 2>&1
    echo Stopped process PID %%a
)

if "%FOUND%"=="0" (
    echo KapdaGhar server is not currently running.
) else (
    echo KapdaGhar server stopped successfully.
)

timeout /t 2 >nul 2>&1
exit /b 0
