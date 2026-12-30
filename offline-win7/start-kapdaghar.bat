@echo off
setlocal EnableDelayedExpansion

REM Folder containing this script (e.g. C:\KapdaGhar\)
set "BASE_DIR=%~dp0"
set "SERVER_DIR=%BASE_DIR%server"
set "FRONTEND_DIR=%BASE_DIR%frontend"
set "DATA_DIR=%BASE_DIR%data"
set "DB_FILE=%DATA_DIR%\kapdaghar.db"
set "PORT=5000"
set "APP_URL=http://127.0.0.1:%PORT%"

if not exist "%DATA_DIR%" mkdir "%DATA_DIR%"

REM Environment variables for KapdaGhar backend (single-server offline mode)
set "NODE_ENV=production"
set "HOST=127.0.0.1"
set "PORT=%PORT%"
set "SERVE_FRONTEND=true"
set "FRONTEND_DIST=%FRONTEND_DIR%"
set "DATABASE_PATH=%DB_FILE%"
set "ENABLE_AUTO_BACKUP=true"
set "NODE_SKIP_PLATFORM_CHECK=1"

REM Check if backend is already listening on port 5000
netstat -ano | findstr ":%PORT% " | findstr "LISTENING" >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    REM Find Node.js executable
    where node >nul 2>&1
    if %ERRORLEVEL% EQU 0 (
        set "NODE_EXE=node"
    ) else if exist "%ProgramFiles%\nodejs\node.exe" (
        set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"
    ) else if exist "%ProgramFiles(x86)%\nodejs\node.exe" (
        set "NODE_EXE=%ProgramFiles(x86)%\nodejs\node.exe"
    ) else (
        echo [ERROR] Node.js not found. Please install Node.js 12.22.12 first.
        pause
        exit /b 1
    )

    REM Start Express server silently in background (appends logs to data\server.log)
    start "KapdaGhar Server" /B cmd /c ""%NODE_EXE%" "%SERVER_DIR%\src\index.js" >> "%DATA_DIR%\server.log" 2>&1"

    REM Wait up to 15 seconds for server port to start listening
    set /a TRIES=0
    :WAIT_LOOP
    set /a TRIES+=1
    netstat -ano | findstr ":%PORT% " | findstr "LISTENING" >nul 2>&1
    if %ERRORLEVEL% EQU 0 goto SERVER_READY
    if !TRIES! GEQ 15 goto SERVER_READY
    ping -n 2 127.0.0.1 >nul
    goto WAIT_LOOP
)

:SERVER_READY

REM Locate Chrome (preferred for lightweight --app mode on Windows 7)
set "CHROME_EXE="
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
    set "CHROME_EXE=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
) else if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" (
    set "CHROME_EXE=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
) else if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" (
    set "CHROME_EXE=%LocalAppData%\Google\Chrome\Application\chrome.exe"
)

if defined CHROME_EXE (
    start "" "%CHROME_EXE%" --app=%APP_URL% --window-size=1280,760 --disable-extensions --disable-sync
) else (
    REM Fallback to default browser if Chrome is not installed
    start "" "%APP_URL%"
)

exit /b 0
